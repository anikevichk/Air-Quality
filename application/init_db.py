from db import engine
from models.sensor import Sensor
from models.sensor import Base

Base.metadata.create_all(engine)
print("tables created")
