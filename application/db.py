from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

engine = create_engine("postgresql+psycopg2://postgres:Apopik123@localhost:5432/postgres")
Session = sessionmaker(bind=engine)
session = Session()
