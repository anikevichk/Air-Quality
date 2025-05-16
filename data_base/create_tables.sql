CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE sensor_models (
  model_id   SERIAL PRIMARY KEY,
  name       TEXT NOT NULL,
  brand      TEXT,
  accuracy   REAL,
  min_range  REAL,
  max_range  REAL
);

CREATE TABLE sensors (
  sensor_id   SERIAL         PRIMARY KEY,
  name        TEXT           NOT NULL,
  location    GEOGRAPHY(POINT,4326) NOT NULL,
  installation_date DATE,
  sensor_type TEXT,
  status      TEXT           CHECK (status IN ('active','inactive')) DEFAULT 'active',
  model_id INT REFERENCES sensor_models(model_id),
  info        TEXT
);


CREATE TABLE pollutants (
  pollutant_id SERIAL   PRIMARY KEY,
  name         TEXT     UNIQUE NOT NULL,
  unit         TEXT     NOT NULL,
  description  TEXT
);

CREATE TABLE measurements (
  measurement_id SERIAL      PRIMARY KEY,
  sensor_id      INT         NOT NULL REFERENCES sensors(sensor_id),
  pollutant_id   INT         NOT NULL REFERENCES pollutants(pollutant_id),
  unit           TEXT,  
  timestamp      TIMESTAMPTZ NOT NULL,
  value          REAL        NOT NULL
);


CREATE TABLE weather_conditions (
  weather_id  SERIAL      PRIMARY KEY,
  sensor_id   INT         NOT NULL REFERENCES sensors(sensor_id),
  timestamp   TIMESTAMPTZ NOT NULL,
  temperature REAL,
  humidity    REAL,
  pressure    REAL,
  wind_speed  REAL,
  wind_dir    TEXT
);

CREATE TABLE alerts (
  alert_id       SERIAL      PRIMARY KEY,
  sensor_id      INT         NOT NULL REFERENCES sensors(sensor_id),
  pollutant_id   INT         NOT NULL REFERENCES pollutants(pollutant_id),
  pollutant_name TEXT, 
  timestamp      TIMESTAMPTZ NOT NULL,
  value          REAL        NOT NULL,
  threshold      REAL        NOT NULL,
  message        TEXT
);

CREATE TABLE locations (
  location_id SERIAL           PRIMARY KEY,
  name        TEXT             NOT NULL,
  region      TEXT,
  geom        GEOGRAPHY(POLYGON,4326) NOT NULL
);

CREATE TABLE sensor_location_history (
  history_id  SERIAL      PRIMARY KEY,
  sensor_id   INT         NOT NULL REFERENCES sensors(sensor_id),
  location_id INT         NOT NULL REFERENCES locations(location_id),
  from_date   DATE        NOT NULL,
  to_date     DATE
);

CREATE TABLE users (
  user_id    SERIAL      PRIMARY KEY,
  username   TEXT        UNIQUE NOT NULL,
  email      TEXT        UNIQUE NOT NULL,
  role       TEXT        CHECK (role IN ('admin','viewer')) DEFAULT 'viewer',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE user_favorites (
  user_id   INT NOT NULL REFERENCES users(user_id),
  sensor_id INT NOT NULL REFERENCES sensors(sensor_id),
  PRIMARY KEY (user_id, sensor_id)
);

CREATE TABLE pollution_sources (
  source_id   SERIAL PRIMARY KEY,
  name        TEXT NOT NULL,
  type        TEXT, 
  location    GEOGRAPHY(POINT,4326),
  description TEXT
);

CREATE TABLE pollutant_thresholds (
  pollutant_id INT PRIMARY KEY REFERENCES pollutants(pollutant_id),
  safe_limit   REAL NOT NULL,
  warning_limit REAL,
  danger_limit REAL
);

CREATE TABLE daily_aggregates (
  id             SERIAL PRIMARY KEY,
  sensor_id      INT REFERENCES sensors(sensor_id),
  pollutant_id   INT REFERENCES pollutants(pollutant_id),
  pollutant_name TEXT,  
  date           DATE NOT NULL,
  avg_value      REAL,
  max_value      REAL,
  min_value      REAL
);

CREATE TABLE sensor_groups (
  group_id SERIAL PRIMARY KEY,
  name     TEXT NOT NULL
);

CREATE TABLE sensor_group_membership (
  sensor_id INT NOT NULL REFERENCES sensors(sensor_id),
  group_id  INT NOT NULL REFERENCES sensor_groups(group_id),
  PRIMARY KEY (sensor_id, group_id)
);
