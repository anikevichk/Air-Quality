CREATE EXTENSION IF NOT EXISTS unaccent;
CREATE OR REPLACE FUNCTION fill_measurement_denorm()
    RETURNS trigger AS $$
DECLARE
    pollutant_name TEXT;
    sensor_info TEXT;
    city TEXT;
    street TEXT;
BEGIN
    SELECT pt.full_name
    INTO pollutant_name
    FROM pollutant_types pt
    WHERE pt.type_id = NEW.pollutant_id;

    SELECT s.info, l.city, l.street
    INTO sensor_info, city, street
    FROM sensors s
             JOIN locations l ON s.location_id = l.location_id
    WHERE s.sensor_id = NEW.sensor_id;

    RAISE NOTICE 'Pomiar: %, Sensor info: %, Miasto: %, Ulica: %',
        pollutant_name, sensor_info, city, street;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_measurements_denorm ON measurements;

CREATE TRIGGER trg_measurements_denorm
    BEFORE INSERT ON measurements
    FOR EACH ROW
EXECUTE FUNCTION fill_measurement_denorm();

CREATE OR REPLACE FUNCTION check_pollutant_threshold()
    RETURNS TRIGGER AS $$
DECLARE
    threshold REAL;
BEGIN
    SELECT
        COALESCE(hazardous_limit, unhealthy_limit, unhealthy_sensitive_limit, moderate_limit, good_limit)
    INTO threshold
    FROM pollutant_thresholds
    WHERE pollutant_id = NEW.pollutant_id;

    IF threshold IS NOT NULL AND NEW.value > threshold THEN
        INSERT INTO alerts (sensor_id, pollutant_id, timestamp, value, threshold, message)
        VALUES (
                   NEW.sensor_id,
                   NEW.pollutant_id,
                   NEW.timestamp,
                   NEW.value,
                   threshold,
                   'Przekroczono dopuszczalny poziom zanieczyszczenia'
               );
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_check_pollutant_threshold ON measurements;

CREATE TRIGGER trigger_check_pollutant_threshold
    BEFORE INSERT ON measurements
    FOR EACH ROW
EXECUTE FUNCTION check_pollutant_threshold();

CREATE UNIQUE INDEX IF NOT EXISTS idx_daily_aggregates_unique
    ON daily_aggregates(sensor_id, pollutant_id, date);

CREATE OR REPLACE FUNCTION calculate_daily_aggregates()
    RETURNS void AS $$
BEGIN
    INSERT INTO daily_aggregates (sensor_id, pollutant_id, date, avg_value, max_value, min_value)
    SELECT
        m.sensor_id,
        m.pollutant_id,
        date_trunc('day', m.timestamp)::date AS date,
        AVG(m.value),
        MAX(m.value),
        MIN(m.value)
    FROM measurements m
    GROUP BY m.sensor_id, m.pollutant_id, date_trunc('day', m.timestamp)::date
    ON CONFLICT (sensor_id, pollutant_id, date)
        DO UPDATE
        SET
            avg_value = EXCLUDED.avg_value,
            max_value = EXCLUDED.max_value,
            min_value = EXCLUDED.min_value;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION prevent_duplicate_measurement()
RETURNS TRIGGER AS $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM measurements
        WHERE sensor_id = NEW.sensor_id
          AND pollutant_id = NEW.pollutant_id
          AND timestamp = NEW.timestamp
          AND value = NEW.value
    ) THEN
        RAISE EXCEPTION 'Duplicate measurement detected for sensor_id %, pollutant_id %, timestamp %, value %.',
            NEW.sensor_id, NEW.pollutant_id, NEW.timestamp, NEW.value;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_prevent_duplicate_measurement ON measurements;

CREATE TRIGGER trigger_prevent_duplicate_measurement
BEFORE INSERT ON measurements
FOR EACH ROW
EXECUTE FUNCTION prevent_duplicate_measurement();

CREATE OR REPLACE FUNCTION prevent_low_alerts()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.value < NEW.threshold THEN
        RAISE EXCEPTION 'Cannot insert alert: value (%) is less than threshold (%)', NEW.value, NEW.threshold;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_prevent_low_alerts ON alerts;

CREATE TRIGGER trg_prevent_low_alerts
BEFORE INSERT ON alerts
FOR EACH ROW
EXECUTE FUNCTION prevent_low_alerts();