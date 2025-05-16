from db import engine
from application.models import Base

Base.metadata.create_all(engine)
print("tables created")
