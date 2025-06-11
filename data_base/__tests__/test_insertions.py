import json
import unittest
from types import SimpleNamespace
from unittest.mock import MagicMock
from data_base import insertions


def fake_response(obj, status: int = 200):
    """Return a minimal object that behaves like requests.Response."""
    return SimpleNamespace(
        status_code=status,
        content=json.dumps(obj).encode(),
        json=lambda: obj,
    )


def _fake_conn():
    conn = MagicMock(name="connection")
    cursor = MagicMock(name="cursor")
    conn.cursor.return_value.__enter__.return_value = cursor
    return conn, cursor


def _cursor_with_thresholds(threshold_tuple):
    cur = MagicMock()
    cur.fetchone.side_effect = [threshold_tuple]
    return cur


def test_fetch_stations(monkeypatch):
    mock_get = MagicMock(return_value=fake_response([{"id": 1}]))
    monkeypatch.setattr(insertions.requests, "get", mock_get)

    result = insertions.fetch_stations()

    mock_get.assert_called_with("https://api.gios.gov.pl/pjp-api/rest/station/findAll")
    assert result == [{"id": 1}]


def test_fetch_station_sensors(monkeypatch):
    mock_get = MagicMock(return_value=fake_response([{"id": 11}]))
    monkeypatch.setattr(insertions.requests, "get", mock_get)

    res = insertions.fetch_station_sensors(1)
    mock_get.assert_called_with("https://api.gios.gov.pl/pjp-api/rest/station/sensors/1")
    assert res == [{"id": 11}]



def test_fetch_measurements_success(monkeypatch):
    mock_get = MagicMock(return_value=fake_response({"key": "x", "values": []}, status=200))
    monkeypatch.setattr(insertions.requests, "get", mock_get)

    res = insertions.fetch_measurements(99)
    mock_get.assert_called_with("https://api.gios.gov.pl/pjp-api/rest/data/getData/99")
    assert res == {"key": "x", "values": []}



def test_fetch_measurements_fail(monkeypatch):
    mock_get = MagicMock(return_value=fake_response({}, status=404))
    monkeypatch.setattr(insertions.requests, "get", mock_get)

    res = insertions.fetch_measurements(123)
    mock_get.assert_called_with("https://api.gios.gov.pl/pjp-api/rest/data/getData/123")
    assert res is None


def test_get_or_create_pollutant_existing():
    conn, cur = _fake_conn()
    cur.fetchone.side_effect = [(7,)]
    res = insertions.get_or_create_pollutant_type(conn, "NO2", "Nitrogen")
    cur.execute.assert_called_once_with(
        "SELECT type_id FROM pollutant_types WHERE code = %s", ("NO2",)
    )
    assert res == 7


def test_get_or_create_pollutant_insert():
    conn, cur = _fake_conn()
    cur.fetchone.side_effect = [None, (9,)]
    res = insertions.get_or_create_pollutant_type(conn, "O3", "Ozone")
    assert cur.execute.call_count == 2
    assert res == 9


def test_get_or_create_location_existing():
    conn, cur = _fake_conn()
    cur.fetchone.side_effect = [(5,)]
    res = insertions.get_or_create_location(conn, "Warsaw", "Marszałkowska", 52.1, 21.0)
    assert res == 5
    cur.execute.assert_called_once()


def test_get_or_create_location_insert():
    conn, cur = _fake_conn()
    cur.fetchone.side_effect = [None, (8,)]
    res = insertions.get_or_create_location(conn, "Kraków", "Rynek", 50.0, 19.9)
    assert res == 8
    assert cur.execute.call_count == 2


def test_alert_is_inserted_when_over_limit():
    thresholds = (10, 20, 30, 40, 50)
    cur = _cursor_with_thresholds(thresholds)

    insertions.check_threshold_and_insert_alert(
        cur, sensor_id=1, pollutant_id=2,
        timestamp="2025-06-10 12:00", value=55   # 55 > hazardous_limit (50)
    )

    cur.execute.assert_any_call(unittest.mock.ANY, (2,))

    insert_call = None
    for call in cur.execute.call_args_list:
        sql_text, params = call[0]
        if sql_text.lstrip().startswith("INSERT INTO alerts"):
            insert_call = call
            break

    assert insert_call, "INSERT INTO alerts not executed"

    sql_text, params = insert_call[0]
    assert params == (
        1, 2, "2025-06-10 12:00", 55, 55,
        "Exceeded Hazardous threshold (55) at sensor 1"
    )



def test_no_alert_when_value_below_good():
    cur = _cursor_with_thresholds((15, 25, 35, 45, 55))
    insertions.check_threshold_and_insert_alert(cur, 1, 2, 't', value=10)
    assert cur.execute.call_count == 1


def test_returns_if_no_threshold_row():
    cur = MagicMock()
    cur.fetchone.return_value = None
    insertions.check_threshold_and_insert_alert(cur, 1, 2, 't', value=999)
    cur.execute.assert_called_once()
