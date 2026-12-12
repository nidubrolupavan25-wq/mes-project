import os
from typing import Any, Dict, List, Optional
from dotenv import load_dotenv
import psycopg
from psycopg.rows import dict_row

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")


class UserManagementModel:
    @staticmethod
    def get_conn():
        if not DATABASE_URL:
            raise RuntimeError("DATABASE_URL is not configured")
        return psycopg.connect(DATABASE_URL, row_factory=dict_row)

    def ensure_table(self) -> None:
        with self.get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    CREATE TABLE IF NOT EXISTS users (
                        id SERIAL PRIMARY KEY,
                        username VARCHAR(100) UNIQUE NOT NULL,
                        email VARCHAR(150),
                        phone VARCHAR(20),
                        access_level VARCHAR(50) NOT NULL,
                        password VARCHAR(255) NOT NULL
                    )
                    """
                )
                conn.commit()

    def fetch_all_users(self) -> List[Dict[str, Any]]:
        with self.get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT id, username, email, phone, access_level
                    FROM users
                    ORDER BY id ASC
                    """
                )
                return cur.fetchall()

    def fetch_user_by_username(self, username: str) -> Optional[Dict[str, Any]]:
        with self.get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT id, username, email, phone, access_level
                    FROM users
                    WHERE username = %s
                    """,
                    (username,),
                )
                return cur.fetchone()

    def user_exists(self, username: str) -> bool:
        with self.get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "SELECT 1 FROM users WHERE username = %s",
                    (username,),
                )
                return cur.fetchone() is not None

    def insert_user(
        self,
        username: str,
        email: Optional[str],
        phone: Optional[str],
        access_level: str,
        password: str,
    ) -> Dict[str, Any]:
        with self.get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO users (username, email, phone, access_level, password)
                    VALUES (%s, %s, %s, %s, %s)
                    RETURNING id, username, email, phone, access_level
                    """,
                    (username, email, phone, access_level, password),
                )
                row = cur.fetchone()
                conn.commit()
                return row

    def update_user_by_username(
        self,
        username: str,
        email: Optional[str],
        phone: Optional[str],
        access_level: str,
        password: Optional[str] = None,
    ) -> Optional[Dict[str, Any]]:
        with self.get_conn() as conn:
            with conn.cursor() as cur:
                if password is not None:
                    cur.execute(
                        """
                        UPDATE users
                        SET email = %s, phone = %s, access_level = %s, password = %s
                        WHERE username = %s
                        RETURNING id, username, email, phone, access_level
                        """,
                        (email, phone, access_level, password, username),
                    )
                else:
                    cur.execute(
                        """
                        UPDATE users
                        SET email = %s, phone = %s, access_level = %s
                        WHERE username = %s
                        RETURNING id, username, email, phone, access_level
                        """,
                        (email, phone, access_level, username),
                    )
                row = cur.fetchone()
                conn.commit()
                return row

    def delete_user_by_username(self, username: str) -> bool:
        with self.get_conn() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    "DELETE FROM users WHERE username = %s",
                    (username,),
                )
                deleted = cur.rowcount > 0
                conn.commit()
                return deleted