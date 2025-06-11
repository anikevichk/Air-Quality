from __future__ import annotations
import os
import pathlib
import uuid
import psycopg2
import pytest
from dotenv import load_dotenv

BASE_DIR = pathlib.Path(__file__).resolve().parents[1]
load_dotenv(BASE_DIR / ".env.local")

def _conn() -> psycopg2.extensions.connection:
    return psycopg2.connect(
        dbname=os.getenv("DB_NAME", "air_quality"),
        user=os.getenv("DB_USER", "mivashch"),
        password=os.getenv("DB_PASSWORD", "Athlone360"),
        host=os.getenv("DB_HOST", "localhost"),
        port=os.getenv("DB_PORT", 5432),
    )

@pytest.fixture(scope="session")
def pg_connection():
    conn = _conn()
    conn.autocommit = False
    yield conn
    conn.close()

@pytest.fixture(autouse=True)
def sandbox(pg_connection):
    cur = pg_connection.cursor()
    cur.execute("SAVEPOINT pytest_sp;")
    yield cur
    pg_connection.rollback()
    cur.close()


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


def test_all_tables_created(sandbox):
    sandbox.execute(
        "SELECT tablename FROM pg_catalog.pg_tables WHERE schemaname = current_schema();"
    )
    found = {r[0] for r in sandbox.fetchall()}
    assert TABLES <= found, f"Missing tables: {TABLES - found}"

def test_primary_keys_exist(sandbox):
    sandbox.execute(
        """
        SELECT tc.table_name
        FROM information_schema.table_constraints tc
        WHERE tc.constraint_type='PRIMARY KEY'
          AND tc.table_schema = current_schema();
        """
    )
    tables_with_pk = {r[0] for r in sandbox.fetchall()}
    missing = TABLES - tables_with_pk
    assert not missing, f"No primary key on: {missing}"

def test_trigger_functions_exist(sandbox):
    sandbox.execute(
        """
        SELECT p.proname
        FROM pg_proc p
                 JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE n.nspname = current_schema();
        """
    )
    funcs = {r[0] for r in sandbox.fetchall()}
    missing = TRIGGER_FUNCS - funcs
    assert not missing, f"Missing trigger functions: {missing}"

def test_triggers_exist(sandbox):
    sandbox.execute(
        """
        SELECT c.relname AS table_name, t.tgname
        FROM pg_trigger t
                 JOIN pg_class  c ON c.oid = t.tgrelid
                 JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE NOT t.tgisinternal
          AND n.nspname = current_schema();
        """
    )
    present = {(row[0], row[1]) for row in sandbox.fetchall()}
    missing = {tbl: trg for tbl, trg in TRIGGERS.items() if (tbl, trg) not in present}
    assert not missing, f"Missing trigger(s): {missing}"


def _ensure_pollutant(cur, code="X", name="EXAMPLE"):
    cur.execute(
        """
        INSERT INTO pollutant_types (code, full_name)
        VALUES (%s,%s)
            ON CONFLICT (code) DO UPDATE SET full_name=EXCLUDED.full_name
                                      RETURNING type_id;
        """,
        (code, name),
    )
    return cur.fetchone()[0]

def _ensure_location(cur):
    cur.execute(
        """
        INSERT INTO locations (city, street, geom)
        VALUES ('AUTO','AUTO',
                ST_SetSRID(ST_MakePoint(19,52),4326))
            RETURNING location_id;
        """
    )
    return cur.fetchone()[0]

def _ensure_sensor(cur, pollutant_id, location_id):
    cur.execute(
        """
        INSERT INTO sensors (type_id, location_id, status, info)
        VALUES (%s,%s,'active','auto')
            RETURNING sensor_id;
        """,
        (pollutant_id, location_id),
    )
    return cur.fetchone()[0]


def test_measurement_insert_causes_aggregate_and_alert(pg_connection, sandbox):
    p_id = _ensure_pollutant(sandbox)
    l_id = _ensure_location(sandbox)
    s_id = _ensure_sensor(sandbox, p_id, l_id)

    sandbox.execute(
        """
        INSERT INTO measurements (sensor_id, pollutant_id, timestamp, value, unit)
        VALUES (%s,%s, now(), 50, 'μg/m³');
        """,
        (s_id, p_id),
    )

    sandbox.execute("SELECT calculate_daily_aggregates();")

    sandbox.execute(
        """
        SELECT 1 FROM daily_aggregates
        WHERE sensor_id=%s AND pollutant_id=%s;
        """,
        (s_id, p_id),
    )
    assert sandbox.fetchone(), "W daily_aggregates nie pojawił się wiersz"

def test_fill_measurement_denorm_runs(sandbox):
    p_id = _ensure_pollutant(sandbox)
    l_id = _ensure_location(sandbox)
    s_id = _ensure_sensor(sandbox, p_id, l_id)

    sandbox.execute(
        "INSERT INTO measurements (sensor_id,pollutant_id,timestamp,value,unit)"
        "VALUES (%s,%s, now(), 1,'u');",
        (s_id, p_id),
    )

def test_check_pollutant_threshold_inserts_alert(sandbox):
    p_id = _ensure_pollutant(sandbox)
    l_id = _ensure_location(sandbox)
    s_id = _ensure_sensor(sandbox, p_id, l_id)

    sandbox.execute(
        "INSERT INTO pollutant_thresholds(pollutant_id, good_limit)"
        "VALUES (%s,5) ON CONFLICT(pollutant_id) DO UPDATE SET good_limit=5;",
        (p_id,),
    )

    sandbox.execute(
        "INSERT INTO measurements(sensor_id,pollutant_id,timestamp,value,unit)"
        "VALUES (%s,%s, now(), 9,'u');",
        (s_id, p_id),
    )

    sandbox.execute(
        "SELECT 1 FROM alerts WHERE sensor_id=%s AND pollutant_id=%s;",
        (s_id, p_id),
    )
    assert sandbox.fetchone(), "Alert nie został utworzony"

def test_prevent_duplicate_measurement(sandbox):
    p_id = _ensure_pollutant(sandbox)
    l_id = _ensure_location(sandbox)
    s_id = _ensure_sensor(sandbox, p_id, l_id)

    tstamp = "2025-01-01 12:00"
    sandbox.execute(
        "INSERT INTO measurements(sensor_id,pollutant_id,timestamp,value,unit)"
        "VALUES (%s,%s,%s,11,'u');",
        (s_id, p_id, tstamp),
    )
    with pytest.raises(psycopg2.Error):
        sandbox.execute(
            "INSERT INTO measurements(sensor_id,pollutant_id,timestamp,value,unit)"
            "VALUES (%s,%s,%s,11,'u');",
            (s_id, p_id, tstamp),
        )

def test_prevent_low_alerts(sandbox):
    sandbox.execute(
        "INSERT INTO alerts(sensor_id,pollutant_id,timestamp,value,threshold,message)"
        "VALUES (1,1,now(),100,90,'ok');"
    )
    with pytest.raises(psycopg2.Error):
        sandbox.execute(
            "INSERT INTO alerts(sensor_id,pollutant_id,timestamp,value,threshold,message)"
            "VALUES (1,1,now(),50,90,'low');"
        )