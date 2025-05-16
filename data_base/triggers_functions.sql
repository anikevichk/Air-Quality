CREATE OR REPLACE FUNCTION fill_measurement_denorm()
RETURNS TRIGGER AS $$
BEGIN
  SELECT p.unit, s.name, p.name
    INTO NEW.unit, NEW.sensor_name, NEW.pollutant_name
  FROM pollutants p
  JOIN sensors   s ON s.sensor_id = NEW.sensor_id
  WHERE p.pollutant_id = NEW.pollutant_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_measurements_denorm
BEFORE INSERT ON measurements
FOR EACH ROW
EXECUTE FUNCTION fill_measurement_denorm();

CREATE OR REPLACE FUNCTION fill_alert_denorm()
RETURNS TRIGGER AS $$
BEGIN
  SELECT p.name, s.name, l.region
    INTO NEW.pollutant_name, NEW.sensor_name, NEW.region
  FROM pollutants p
  JOIN sensors   s ON s.sensor_id = NEW.sensor_id
  JOIN locations l ON l.location_id = (
    SELECT location_id
      FROM sensor_location_history h
     WHERE h.sensor_id = NEW.sensor_id
     ORDER BY from_date DESC
     LIMIT 1
  )
  WHERE p.pollutant_id = NEW.pollutant_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_alerts_denorm
BEFORE INSERT ON alerts
FOR EACH ROW
EXECUTE FUNCTION fill_alert_denorm();

CREATE OR REPLACE FUNCTION fill_daily_agg_denorm()
RETURNS TRIGGER AS $$
BEGIN
  SELECT p.name, s.name, l.region
    INTO NEW.pollutant_name, NEW.sensor_name, NEW.region
  FROM pollutants p
  JOIN sensors   s ON s.sensor_id = NEW.sensor_id
  JOIN locations l ON l.location_id = (
    SELECT location_id
      FROM sensor_location_history h
     WHERE h.sensor_id = NEW.sensor_id
     ORDER BY from_date DESC
     LIMIT 1
  )
  WHERE p.pollutant_id = NEW.pollutant_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_daily_agg_denorm
BEFORE INSERT ON daily_aggregates
FOR EACH ROW
EXECUTE FUNCTION fill_daily_agg_denorm();

