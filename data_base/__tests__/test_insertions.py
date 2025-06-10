from unittest.mock import MagicMock
import insertions

#@patch("insertions.requests.get")
def test_fetch_stations(mock_get):
    mock_get.return_value.content = b'[{"id": 1}]'
    result = insertions.fetch_stations()
    mock_get.assert_called_with(
        "https://api.gios.gov.pl/pjp-api/rest/station/findAll"
    )
    assert result == [{"id": 1}]

#@patch("insertions.requests.get")
def test_fetch_station_sensors(mock_get):
    mock_get.return_value.content = b'[{"id": 11}]'
    res = insertions.fetch_station_sensors(1)
    mock_get.assert_called_with(
        "https://api.gios.gov.pl/pjp-api/rest/station/sensors/1"
    )
    assert res == [{"id": 11}]

#@patch("insertions.requests.get")
def test_fetch_measurements_success(mock_get):
    mock_get.return_value.status_code = 200
    mock_get.return_value.json.return_value = {"key": "x", "values": []}
    res = insertions.fetch_measurements(99)
    mock_get.assert_called_with(
        "https://api.gios.gov.pl/pjp-api/rest/data/getData/99"
    )
    assert res == {"key": "x", "values": []}

#@patch("insertions.requests.get")
def test_fetch_measurements_fail(mock_get):
    mock_get.return_value.status_code = 404
    res = insertions.fetch_measurements(123)
    assert res is None


def _fake_conn():
    conn = MagicMock(name="connection")
    cur  = MagicMock(name="cursor")
    conn.cursor.return_value.__enter__.return_value = cur
    return conn, cur


def test_get_or_create_pollutant_existing():
    conn, cur = _fake_conn()
    cur.fetchone.side_effect = [(7,)]   # first SELECT returns an id
    res = insertions.get_or_create_pollutant_type(conn, "NO2", "Nitrogen")
    cur.execute.assert_called_once_with(
        "SELECT type_id FROM pollutant_types WHERE code = %s", ("NO2",)
    )
    assert res == 7


def test_get_or_create_pollutant_insert():
    conn, cur = _fake_conn()
    # first SELECT finds nothing
    cur.fetchone.side_effect = [None, (9,)]
    res = insertions.get_or_create_pollutant_type(conn, "O3", "Ozone")
    # second execute is INSERT … RETURNING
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


def _cursor_with_thresholds(threshold_tuple):
    cur = MagicMock()
    cur.fetchone.side_effect = [threshold_tuple]
    return cur


def test_alert_is_inserted_when_over_limit():
    thresholds = (10, 20, 30, 40, 50)
    cur = _cursor_with_thresholds(thresholds)

    insertions.check_threshold_and_insert_alert(
        cur, sensor_id=1, pollutant_id=2,
        timestamp="2025-06-10 12:00", value=25
    )

    cur.execute.assert_called_with(
        """
                INSERT INTO alerts (sensor_id, pollutant_id, timestamp, value, threshold, message)
                VALUES (%s, %s, %s, %s, %s, %s)
            """,
        (1, 2, "2025-06-10 12:00", 25, 30,
         'Exceeded Unhealthy for Sensitive Groups threshold (30) at sensor 1')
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


