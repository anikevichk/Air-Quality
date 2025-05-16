from sqlalchemy import Column, Integer, String, Text, Float, Date, DateTime, ForeignKey, CheckConstraint
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import relationship
from geoalchemy2 import Geography

Base = declarative_base()

class SensorModel(Base):
    __tablename__ = 'sensor_models'
    model_id = Column(Integer, primary_key=True)
    name = Column(Text, nullable=False)
    brand = Column(Text)
    accuracy = Column(Float)
    min_range = Column(Float)
    max_range = Column(Float)

class Sensor(Base):
    __tablename__ = 'sensors'
    sensor_id = Column(Integer, primary_key=True)
    name = Column(Text, nullable=False)
    location = Column(Geography(geometry_type='POINT', srid=4326), nullable=False)
    installation_date = Column(Date)
    sensor_type = Column(Text)
    status = Column(Text, CheckConstraint("status IN ('active','inactive')"), default='active')
    model_id = Column(Integer, ForeignKey('sensor_models.model_id'))
    info = Column(Text)

class Pollutant(Base):
    __tablename__ = 'pollutants'
    pollutant_id = Column(Integer, primary_key=True)
    name = Column(Text, unique=True, nullable=False)
    unit = Column(Text, nullable=False)
    description = Column(Text)

class Measurement(Base):
    __tablename__ = 'measurements'
    measurement_id = Column(Integer, primary_key=True)
    sensor_id = Column(Integer, ForeignKey('sensors.sensor_id'), nullable=False)
    pollutant_id = Column(Integer, ForeignKey('pollutants.pollutant_id'), nullable=False)
    timestamp = Column(DateTime, nullable=False)
    value = Column(Float, nullable=False)

class WeatherCondition(Base):
    __tablename__ = 'weather_conditions'
    weather_id = Column(Integer, primary_key=True)
    sensor_id = Column(Integer, ForeignKey('sensors.sensor_id'), nullable=False)
    timestamp = Column(DateTime, nullable=False)
    temperature = Column(Float)
    humidity = Column(Float)
    pressure = Column(Float)
    wind_speed = Column(Float)
    wind_dir = Column(Text)

class Alert(Base):
    __tablename__ = 'alerts'
    alert_id = Column(Integer, primary_key=True)
    sensor_id = Column(Integer, ForeignKey('sensors.sensor_id'), nullable=False)
    pollutant_id = Column(Integer, ForeignKey('pollutants.pollutant_id'), nullable=False)
    timestamp = Column(DateTime, nullable=False)
    value = Column(Float, nullable=False)
    threshold = Column(Float, nullable=False)
    message = Column(Text)

class Location(Base):
    __tablename__ = 'locations'
    location_id = Column(Integer, primary_key=True)
    name = Column(Text, nullable=False)
    region = Column(Text)
    geom = Column(Geography(geometry_type='POLYGON', srid=4326), nullable=False)

class SensorLocationHistory(Base):
    __tablename__ = 'sensor_location_history'
    history_id = Column(Integer, primary_key=True)
    sensor_id = Column(Integer, ForeignKey('sensors.sensor_id'), nullable=False)
    location_id = Column(Integer, ForeignKey('locations.location_id'), nullable=False)
    from_date = Column(Date, nullable=False)
    to_date = Column(Date)

class User(Base):
    __tablename__ = 'users'
    user_id = Column(Integer, primary_key=True)
    username = Column(Text, unique=True, nullable=False)
    email = Column(Text, unique=True, nullable=False)
    role = Column(Text, CheckConstraint("role IN ('admin','viewer')"), default='viewer')
    created_at = Column(DateTime)

class UserFavorite(Base):
    __tablename__ = 'user_favorites'
    user_id = Column(Integer, ForeignKey('users.user_id'), primary_key=True)
    sensor_id = Column(Integer, ForeignKey('sensors.sensor_id'), primary_key=True)

class PollutionSource(Base):
    __tablename__ = 'pollution_sources'
    source_id = Column(Integer, primary_key=True)
    name = Column(Text, nullable=False)
    type = Column(Text)
    location = Column(Geography(geometry_type='POINT', srid=4326))
    description = Column(Text)

class PollutantThreshold(Base):
    __tablename__ = 'pollutant_thresholds'
    pollutant_id = Column(Integer, ForeignKey('pollutants.pollutant_id'), primary_key=True)
    safe_limit = Column(Float, nullable=False)
    warning_limit = Column(Float)
    danger_limit = Column(Float)

class DailyAggregate(Base):
    __tablename__ = 'daily_aggregates'
    id = Column(Integer, primary_key=True)
    sensor_id = Column(Integer, ForeignKey('sensors.sensor_id'))
    pollutant_id = Column(Integer, ForeignKey('pollutants.pollutant_id'))
    date = Column(Date, nullable=False)
    avg_value = Column(Float)
    max_value = Column(Float)
    min_value = Column(Float)

class SensorGroup(Base):
    __tablename__ = 'sensor_groups'
    group_id = Column(Integer, primary_key=True)
    name = Column(Text, nullable=False)

class SensorGroupMembership(Base):
    __tablename__ = 'sensor_group_membership'
    sensor_id = Column(Integer, ForeignKey('sensors.sensor_id'), primary_key=True)
    group_id = Column(Integer, ForeignKey('sensor_groups.group_id'), primary_key=True)
