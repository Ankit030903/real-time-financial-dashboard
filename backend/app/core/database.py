from app.core.config import settings
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

DATABASE_URL = "postgresql+psycopg2://finance_user:finance123@localhost:5432/finance_db"
TIMESCALE_DATABASE_URL = "postgresql://postgres:postgres@localhost:5433/finance_db"

engine = create_engine(DATABASE_URL)
timescale_engine = create_engine(TIMESCALE_DATABASE_URL)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
TimescaleSession = sessionmaker(autocommit=False, autoflush=False, bind=timescale_engine)

Base = declarative_base()
TimescaleBase = declarative_base()
