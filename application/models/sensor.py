from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy import Column, Integer, String, Date
from geoalchemy2 import Geography

Base = declarative_base()

class Sensor(Base):
    __tablename__ = 'sensors'

    sensor_id = Column(Integer, primary_key=True)
    name = Column(String)
    location = Column(Geography(geometry_type='POINT', srid=4326))
    installation_date = Column(Date)
    status = Column(String)
