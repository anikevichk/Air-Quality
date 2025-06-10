import requests
import psycopg2
import json
import os
from pathlib import Path
from dotenv import load_dotenv

env_path = Path(__file__).resolve().parents[1] / "air-quality-monitor" / ".env.local"
load_dotenv(dotenv_path=env_path)

DB_CONFIG = {
    'dbname': os.getenv('DB_NAME'),
    'user': os.getenv('DB_USER'),
    'password': os.getenv('DB_PASSWORD'),
    'host': os.getenv('DB_HOST'),
    'port': os.getenv('DB_PORT')
}

def fetch_stations():
    url = "https://api.gios.gov.pl/pjp-api/rest/station/findAll"
    response = requests.get(url)
    return json.loads(response.content.decode('utf-8', errors='replace'))

def fetch_station_sensors(station_id):
    url = f"https://api.gios.gov.pl/pjp-api/rest/station/sensors/{station_id}"
    response = requests.get(url)
    return json.loads(response.content.decode('utf-8', errors='replace'))

def get_or_create_pollutant_type(connection, code, full_name):
    with connection.cursor() as cursor:
        cursor.execute("SELECT type_id FROM pollutant_types WHERE code = %s", (code,))
        result = cursor.fetchone()
        if result:
            return result[0]
        cursor.execute("""
            INSERT INTO pollutant_types (code, full_name)
            VALUES (%s, %s)
            RETURNING type_id
        """, (code, full_name))
        return cursor.fetchone()[0]

def get_or_create_location(connection, city, street, lat, lon):
    with connection.cursor() as cursor:
        cursor.execute("""
        
            SELECT location_id FROM locations
            WHERE city = %s AND street = %s
              AND ST_DWithin(
                    geom::geometry,
                    ST_SetSRID(ST_MakePoint(%s, %s), 4326)::geometry,
                    0.0001
                )
        """, (city, street, lon, lat))
        result = cursor.fetchone()
        if result:
            return result[0]
        cursor.execute("""
            INSERT INTO locations (city, street, geom)
            VALUES (%s, %s, ST_SetSRID(ST_MakePoint(%s, %s), 4326))
            RETURNING location_id
        """, (city, street, lon, lat))
        return cursor.fetchone()[0]


def insert_all_sensors(connection, stations):
    print(f"Ładowanie {len(stations)} stacji...")
    count = 0
    for station in stations:
        try:
            station_id = station["id"]
            lat = float(station["gegrLat"])
            lon = float(station["gegrLon"])
            city = station.get("city", {}).get("name", "Nieznane")
            street = station.get("addressStreet") or "Nie podano"

            location_id = get_or_create_location(connection, city, street, lat, lon)
            sensors = fetch_station_sensors(station_id)
            if not sensors:
                print(f"Stacja {station_id}: brak czujników")
                continue

            with connection.cursor() as cursor:
                for sensor in sensors:
                    param = sensor.get("param", {})
                    pollutant_code = param.get("paramCode")
                    pollutant_name = param.get("paramName")
                    if not pollutant_code or not pollutant_name:
                        continue

                    type_id = get_or_create_pollutant_type(connection, pollutant_code, pollutant_name)
                    sensor_id_external = sensor.get("id")
                    info = f"Miasto: {city}, Ulica: {street}, sensorId={sensor_id_external}"

                    data = fetch_measurements(sensor_id_external)
                    if not data or not data.get("values"):
                        print(f"Sensor {sensor_id_external} — brak danych, pomijam.")
                        continue

                    cursor.execute("""
                        INSERT INTO sensors (status, info, type_id, location_id)
                        VALUES (%s, %s, %s, %s)
                        ON CONFLICT DO NOTHING
                    """, ('active', info, type_id, location_id))
                    count += 1

            connection.commit()

        except Exception as e:
            connection.rollback()
            print(f"Błąd przy stacji {station.get('id', '?')}: {e}")
            continue

    print(f"Dodano łącznie {count} aktywnych czujników z danymi")


def fetch_measurements(sensor_external_id):
    url = f"https://api.gios.gov.pl/pjp-api/rest/data/getData/{sensor_external_id}"
    response = requests.get(url)
    if response.status_code == 200:
        return response.json()
    return None

def calculate_daily_aggregates():
    conn = psycopg2.connect(**DB_CONFIG)
    cur = conn.cursor()
    cur.execute("SELECT calculate_daily_aggregates()")
    conn.commit()
    cur.close()
    conn.close()
    print("Agregaty dzienne zostały obliczone.")

def check_threshold_and_insert_alert(cur, sensor_id, pollutant_id, timestamp, value):
    print(f"[DEBUG] Проверка порога: sensor_id={sensor_id}, pollutant_id={pollutant_id}, "
          f"timestamp={timestamp}, value={value}")

    try:
        cur.execute("""
            SELECT good_limit, moderate_limit, unhealthy_sensitive_limit,
                   unhealthy_limit, hazardous_limit
            FROM pollutant_thresholds
            WHERE pollutant_id = %s
        """, (pollutant_id,))
        result = cur.fetchone()

        if not result:
            print(f"Brak progów dla pollutant_id={pollutant_id}")
            return

        good, moderate, sens, unhealthy, hazardous = result
        print(f"[DEBUG] Progi: good={good}, moderate={moderate}, sensitive={sens}, "
              f"unhealthy={unhealthy}, hazardous={hazardous}")

        if value <= good:
            return  # wszystko w normie, nie wysyłamy alertu

        # Dopasuj alert — tylko jeśli wartość >= limitu
        if good < value <= moderate:
            level = "Moderate"
            threshold = moderate
        elif moderate < value <= sens:
            level = "Unhealthy for Sensitive Groups"
            threshold = sens
        elif sens < value <= unhealthy:
            level = "Unhealthy"
            threshold = unhealthy
        elif unhealthy < value <= hazardous:
            level = "Very Unhealthy"
            threshold = hazardous
        else:
            level = "Hazardous"
            threshold = value  # przekracza wszystko

        if value >= threshold:
            cur.execute("""
                INSERT INTO alerts (sensor_id, pollutant_id, timestamp, value, threshold, message)
                VALUES (%s, %s, %s, %s, %s, %s)
            """, (
                sensor_id,
                pollutant_id,
                timestamp,
                value,
                threshold,
                f"Exceeded {level} threshold ({threshold}) at sensor {sensor_id}"
            ))

            print(f"[ALERT] {level}: value={value}, threshold={threshold}")

    except Exception as e:
        print(f"Błąd w check_threshold_and_insert_alert: {e}")


def insert_measurements():
    conn = psycopg2.connect(**DB_CONFIG)
    cur = conn.cursor()

    cur.execute("""
        SELECT s.sensor_id, pt.code, s.info
        FROM sensors s
        JOIN pollutant_types pt ON s.type_id = pt.type_id
        WHERE s.info IS NOT NULL
    """)
    sensors = cur.fetchall()

    total_inserted = 0

    for sensor_id, code, info in sensors:
        try:
            if "sensorId=" not in info:
                print(f"sensor_id={sensor_id} — brak sensorId w info")
                continue

            ext_sensor_id = int(info.split("sensorId=")[-1].split(",")[0].strip())
            print(f"\nsensor_id={sensor_id} → GIOS sensorId={ext_sensor_id}, zanieczyszczenie={code}")

            data = fetch_measurements(ext_sensor_id)
            if not data:
                print(f"sensor_id={sensor_id} — brak danych z API")
                continue

            values = data.get("values", [])
            print(f"Znaleziono {len(values)} pomiarów")

            inserted = 0
            unit = data.get("key", "μg/m³")

            for row in values:
                timestamp = row.get("date")
                value = row.get("value")
                if value is None:
                    continue

                cur.execute("""
                    INSERT INTO measurements (sensor_id, pollutant_id, unit, timestamp, value)
                    VALUES (
                        %s,
                        (SELECT type_id FROM pollutant_types WHERE code = %s),
                        %s,
                        %s,
                        %s
                    )
                    ON CONFLICT DO NOTHING;
                """, (sensor_id, code, unit, timestamp, value))
                inserted += 1

                cur.execute("""
                    SELECT type_id FROM pollutant_types WHERE code = %s
                """, (code,))
                pollutant_id = cur.fetchone()[0]

                check_threshold_and_insert_alert(cur, sensor_id, pollutant_id, timestamp, value)


            conn.commit()
            total_inserted += inserted
            print(f"Wstawiono: {inserted} pomiarów")

        except Exception as e:
            conn.rollback()
            print(f"Błąd przy sensor_id={sensor_id}: {e}")
            continue

    cur.close()
    conn.close()
    print(f"\n Łącznie wstawiono {total_inserted} rekordów")

def insert_default_thresholds(connection):
    thresholds = {
        "NO2": (40, 100, 150, 230, 400),
        "O3": (70, 120, 150, 180, 240),
        "PM10": (20, 50, 80, 110, 150),
        "PM2.5": (13, 35, 55, 75, 110),
        "C6H6": (5, 10, 15, 20, 30),
        "CO": (200, 400, 600, 800, 1000),
        "SO2": (50, 100, 200, 350, 500),
    }

    with connection.cursor() as cursor:
        for code, (good, moderate, sens, unhealthy, very_unhealthy) in thresholds.items():
            cursor.execute("""
                INSERT INTO pollutant_thresholds (
                    pollutant_id, good_limit, moderate_limit, unhealthy_sensitive_limit, unhealthy_limit, hazardous_limit
                )
                SELECT pt.type_id, %s, %s, %s, %s, %s
                FROM pollutant_types pt
                WHERE pt.code = %s
                  AND pt.type_id NOT IN (
                      SELECT pollutant_id FROM pollutant_thresholds
                  )
            """, (good, moderate, sens, unhealthy, very_unhealthy, code))

    connection.commit()
    print("Wstawiono progi dla typów zanieczyszczeń")



def main():
    conn = None
    try:
        print("Rozpoczęcie ładowania...")
        stations = fetch_stations()
        conn = psycopg2.connect(**DB_CONFIG)
        insert_all_sensors(conn, stations)
        insert_default_thresholds(conn)
        insert_measurements()
        calculate_daily_aggregates()

    except Exception as e:
        print(f"Błąd: {e}")
    finally:
        if conn:
            conn.close()


if __name__ == "__main__":
    main()
