import os
import pathlib
import psycopg2
import pytest
from psycopg2 import sql
from dotenv import load_dotenv


BASE_DIR = pathlib.Path(__file__).resolve().parents[1]
load_dotenv(BASE_DIR / ".env.local")

def _conn():
    return psycopg2.connect(
        dbname=os.getenv("DB_NAME", "testing"), #delete before commit
        user=os.getenv("DB_USER", "postgres"), #delete before commit
        password=os.getenv("DB_PASSWORD", "1111"), #delete before commit
        host=os.getenv("DB_HOST", "localhost"),
        port=os.getenv("DB_PORT", 5432),
    )

@pytest.fixture(scope="module")
def ddl_db():
    conn = _conn()
    conn.autocommit = True
    with conn.cursor() as cur:
        cur.execute("DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;")
    conn.autocommit = False

    with open(BASE_DIR / "create_tables.sql", encoding="utf-8") as ddl:
        with conn.cursor() as cur:
            cur.execute(ddl.read())

    with open(BASE_DIR / "triggers_functions.sql", encoding="utf-8") as ddl:
        with conn.cursor() as cur:
            cur.execute(ddl.read())

    yield conn
    conn.rollback()
    conn.close()

TABLES = {
    "locations",
    "pollutant_types",
    "sensors",
    "measurements",
    "daily_aggregates",
    "alerts",
}

TRIGGER_FUNCS = {
    "fill_measurement_denorm",
    "check_pollutant_threshold",
    "calculate_daily_aggregates",
    "prevent_duplicate_measurement",
    "prevent_low_alerts",
}

TRIGGERS = {
    "measurements": "trg_measurements_denorm",
    "measurements": "trigger_check_pollutant_threshold",
    "measurements": "trigger_prevent_duplicate_measurement",
    "alerts":       "trg_prevent_low_alerts",
}

def test_all_tables_created(ddl_db):
    with ddl_db.cursor() as cur:
        cur.execute(
            """
            SELECT tablename
              FROM pg_catalog.pg_tables
             WHERE schemaname = 'public';
            """
        )
        found = {r[0] for r in cur.fetchall()}
    assert TABLES <= found, f"Missing tables: {TABLES - found}"


def test_primary_keys_exist(ddl_db):
    with ddl_db.cursor() as cur:
        cur.execute(
            """
            SELECT tc.table_name
            FROM information_schema.table_constraints tc
            WHERE tc.constraint_type = 'PRIMARY KEY'
              AND tc.table_schema = 'public';
            """
        )
        tables_with_pk = {r[0] for r in cur.fetchall()}
    for tbl in TABLES:
        assert tbl in tables_with_pk, f"No primary key on {tbl}"


def test_trigger_functions_exist(ddl_db):
    with ddl_db.cursor() as cur:
        cur.execute(
            """
            SELECT proname
            FROM pg_proc
            WHERE pronamespace = 'public'::regnamespace;
            """
        )
        funcs = {r[0] for r in cur.fetchall()}
    assert TRIGGER_FUNCS <= funcs, f"Missing trigger func(s): {TRIGGER_FUNCS - funcs}"


def test_triggers_exist(ddl_db):
    with ddl_db.cursor() as cur:
        cur.execute(
            """
            SELECT tgname, relname
            FROM pg_trigger
            JOIN pg_class ON tgrelid = pg_class.oid
            WHERE NOT tgisinternal;
            """
        )
        present = {(row[1], row[0]) for row in cur.fetchall()}
    missing = {tbl: trg for tbl, trg in TRIGGERS.items() if (tbl, trg) not in present}
    assert not missing, f"Missing trigger(s): {missing}"


def test_measurement_insert_causes_aggregate_and_alert(ddl_db):

    with ddl_db.cursor() as cur:
        cur.execute(
            "INSERT INTO pollutant_types (code, full_name) VALUES ('X','EXAMPLE') "
            "ON CONFLICT (code) DO NOTHING RETURNING type_id;"
        )
        pollutant_id = cur.fetchone()[0] if cur.rowcount else 1

        cur.execute(
            """
            INSERT INTO locations (city, street, geom)
            VALUES ('TestCity','TestStreet',
                    ST_SetSRID(ST_MakePoint(21.0, 52.0), 4326))
            RETURNING location_id;
            """
        )
        loc_id = cur.fetchone()[0]

        cur.execute(
            """
            INSERT INTO sensors (type_id, location_id, status, info)
            VALUES (%s, %s, 'active', 'sensor-info')
            RETURNING sensor_id;
            """,
            (pollutant_id, loc_id),
        )
        sensor_id = cur.fetchone()[0]

        cur.execute(
            """
            INSERT INTO measurements (sensor_id, pollutant_id, timestamp, value, unit)
            VALUES (%s, %s, current_timestamp, 50, 'μg/m³')
            RETURNING measurement_id;
            """,
            (sensor_id, pollutant_id),
        )
        assert cur.fetchone()

        ddl_db.commit()

        cur.execute("SELECT calculate_daily_aggregates();")
        ddl_db.commit()

        cur.execute(
            """
            SELECT 1
            FROM daily_aggregates
            WHERE sensor_id = %s
              AND pollutant_id = %s;
            """,
            (sensor_id, pollutant_id),
        )
        assert cur.fetchone(), "Funkcja nie wstawiła wiersza do daily_aggregates"


def test_fill_measurement_denorm_runs(ddl_db):
    with ddl_db.cursor() as cur:
        p_id = _ensure_pollutant(cur)
        l_id = _ensure_location(cur)
        s_id = _ensure_sensor(cur, p_id, l_id)

        cur.execute(
            """INSERT INTO measurements (sensor_id, pollutant_id,
                       timestamp, value, unit)
               VALUES (%s,%s, now(), 1.1, 'u');""",
            (s_id, p_id),
        )
    ddl_db.rollback()


def test_check_pollutant_threshold_inserts_alert(ddl_db):
    with ddl_db.cursor() as cur:
        p_id = _ensure_pollutant(cur)
        l_id = _ensure_location(cur)
        s_id = _ensure_sensor(cur, p_id, l_id)

        cur.execute(
            """INSERT INTO pollutant_thresholds
                   (pollutant_id, good_limit)
               VALUES (%s, 5)
               ON CONFLICT (pollutant_id) DO UPDATE
                 SET good_limit = 5;""",
            (p_id,),
        )

        cur.execute(
            """INSERT INTO measurements (sensor_id, pollutant_id,
                       timestamp, value, unit)
               VALUES (%s,%s, now(), 9, 'u');""",
            (s_id, p_id),
        )
        cur.execute("SELECT 1 FROM alerts WHERE sensor_id=%s AND pollutant_id=%s",
                    (s_id, p_id))
        assert cur.fetchone(), "Alert nie został utworzony"
    ddl_db.rollback()


def test_prevent_duplicate_measurement(ddl_db):
    with ddl_db.cursor() as cur:
        p_id = _ensure_pollutant(cur)
        l_id = _ensure_location(cur)
        s_id = _ensure_sensor(cur, p_id, l_id)

        iso_time = "2025-01-01 12:00"
        cur.execute("""INSERT INTO measurements
                       (sensor_id,pollutant_id,timestamp,value,unit)
                       VALUES (%s,%s,%s,11,'u');""",
                    (s_id, p_id, iso_time))
        with pytest.raises(psycopg2.Error):
            cur.execute("""INSERT INTO measurements
                           (sensor_id,pollutant_id,timestamp,value,unit)
                           VALUES (%s,%s,%s,11,'u');""",
                        (s_id, p_id, iso_time))
    ddl_db.rollback()


def test_prevent_low_alerts(ddl_db):
    with ddl_db.cursor() as cur:
        cur.execute("""INSERT INTO alerts
                       (sensor_id,pollutant_id,timestamp,value,threshold,message)
                       VALUES (1,1,now(),100,90,'x');""")

        with pytest.raises(psycopg2.Error):
            cur.execute("""INSERT INTO alerts
                           (sensor_id,pollutant_id,timestamp,value,threshold,message)
                           VALUES (1,1,now(),50,90,'low');""")
    ddl_db.rollback()


def _ensure_pollutant(cur, code='X', name='EXAMPLE'):
    cur.execute("""INSERT INTO pollutant_types (code, full_name)
                   VALUES (%s,%s)
                   ON CONFLICT (code) DO UPDATE SET full_name=EXCLUDED.full_name
                   RETURNING type_id;""", (code, name))
    return cur.fetchone()[0]

def _ensure_location(cur):
    cur.execute("""INSERT INTO locations (city, street, geom)
                   VALUES ('AUTO','AUTO',
                     ST_SetSRID(ST_MakePoint(19,52),4326))
                   RETURNING location_id;""")
    return cur.fetchone()[0]

def _ensure_sensor(cur, pollutant_id, location_id):
    cur.execute("""INSERT INTO sensors (type_id, location_id, status, info)
                   VALUES (%s,%s,'active','auto') RETURNING sensor_id;""",
                (pollutant_id, location_id))
    return cur.fetchone()[0]
