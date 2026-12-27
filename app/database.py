from pathlib import Path
import sqlite3
from typing import Generator

BASE_DIR = Path(__file__).resolve().parent.parent
DATABASE_PATH = BASE_DIR / "library.db"


def get_connection() -> sqlite3.Connection:
    connection = sqlite3.connect(DATABASE_PATH, check_same_thread=False, timeout=10)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def get_db() -> Generator[sqlite3.Connection, None, None]:
    db = get_connection()
    try:
        yield db
    finally:
        db.close()


def initialize_database() -> None:
    db = get_connection()
    try:
        db.executescript("""
            CREATE TABLE IF NOT EXISTS books (
                isbn TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                author TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS members (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS loans (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                isbn TEXT NOT NULL,
                member_id TEXT NOT NULL,
                borrowed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                returned_at TEXT,
                FOREIGN KEY (isbn) REFERENCES books(isbn) ON DELETE RESTRICT,
                FOREIGN KEY (member_id) REFERENCES members(id) ON DELETE RESTRICT
            );

            CREATE UNIQUE INDEX IF NOT EXISTS one_active_loan_per_book
            ON loans(isbn) WHERE returned_at IS NULL;

            CREATE UNIQUE INDEX IF NOT EXISTS one_active_loan_per_member
            ON loans(member_id) WHERE returned_at IS NULL;
        """)
        db.commit()
    finally:
        db.close()
