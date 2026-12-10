import os
import psycopg2
from dotenv import load_dotenv
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BASE_DIR / ".env", override=True)


def get_db_connection():
    try:
        database_url = os.getenv("DATABASE_URL")

        if not database_url:
            raise ValueError("DATABASE_URL not found in .env")

        connection = psycopg2.connect(database_url)
        return connection

    except Exception as error:
        print("Database connection error:", error)
        return None


# Alias so modules importing get_db_conn work seamlessly
get_db_conn = get_db_connection