-- Расширение для географии

CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE pollutant_types (
                                 type_id SERIAL PRIMARY KEY,
                                 code TEXT UNIQUE NOT NULL,
                                 full_name TEXT,
                                 description TEXT
);

CREATE TABLE locations (
                                location_id SERIAL PRIMARY KEY,
                                city TEXT NOT NULL,
                                street TEXT NOT NULL,
                                geom GEOGRAPHY(POINT, 4326) NOT NULL
);


CREATE TABLE sensors (
                         sensor_id SERIAL PRIMARY KEY,
                         type_id INT REFERENCES pollutant_types(type_id),
                         location_id INT REFERENCES locations(location_id),
                         status TEXT CHECK (status IN ('active','inactive')) DEFAULT 'active',
                         info TEXT
);

CREATE TABLE measurements (
                              measurement_id SERIAL PRIMARY KEY,
                              sensor_id INT NOT NULL REFERENCES sensors(sensor_id),
                              pollutant_id INT NOT NULL REFERENCES pollutant_types(type_id),
                              unit TEXT,
                              timestamp TIMESTAMPTZ NOT NULL,
                              value REAL NOT NULL
);

CREATE TABLE alerts (
                        alert_id SERIAL PRIMARY KEY,
                        sensor_id INT NOT NULL REFERENCES sensors(sensor_id),
                        pollutant_id INT NOT NULL REFERENCES pollutant_types(type_id),
                        timestamp TIMESTAMPTZ NOT NULL,
                        value REAL NOT NULL,
                        threshold REAL NOT NULL,
                        message TEXT
);


CREATE TABLE pollutant_thresholds (
                                      pollutant_id INT PRIMARY KEY REFERENCES pollutant_types(type_id),
                                      safe_limit REAL NOT NULL,
                                      warning_limit REAL,
                                      danger_limit REAL
);


CREATE TABLE daily_aggregates (
                                  id SERIAL PRIMARY KEY,
                                  sensor_id INT REFERENCES sensors(sensor_id),
                                  pollutant_id INT REFERENCES pollutant_types(type_id),
                                  date DATE NOT NULL,
                                  avg_value REAL,
                                  max_value REAL,
                                  min_value REAL
);

CREATE INDEX idx_measurements_timestamp ON measurements (timestamp);
CREATE INDEX idx_measurements_sensor_id ON measurements (sensor_id);
CREATE INDEX idx_measurements_pollutant_id ON measurements (pollutant_id);

INSERT INTO pollutant_thresholds (pollutant_id, safe_limit, warning_limit, danger_limit)
SELECT
    pt.type_id,
    10,   -- safe_limit
    20,   -- warning_limit
    30    -- danger_limit
FROM pollutant_types pt
WHERE pt.type_id NOT IN (
    SELECT pollutant_id FROM pollutant_thresholds
);


