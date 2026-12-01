import os
from urllib.parse import quote_plus


class Config:
    FLASK_DB_HOST: str = os.getenv("FLASK_DB_HOST", "localhost")
    FLASK_DB_PORT: str = os.getenv("FLASK_DB_PORT", "3306")
    FLASK_DB_NAME: str = os.getenv("FLASK_DB_NAME", "test_database")
    FLASK_DB_USER: str = os.getenv("FLASK_DB_USER", "root")
    FLASK_DB_PASSWORD: str = os.getenv("FLASK_DB_PASSWORD", "")
    CORS_ORIGINS: list[str] = os.getenv(
        "CORS_ORIGINS", "http://localhost:3001"
    ).split(",")
    # DATABASE_URL lets tests/local runs point at another DB (e.g. sqlite).
    SQLALCHEMY_DATABASE_URI: str = os.getenv("DATABASE_URL") or (
        f"mysql+pymysql://{FLASK_DB_USER}:{quote_plus(FLASK_DB_PASSWORD)}"
        f"@{FLASK_DB_HOST}:{FLASK_DB_PORT}/{FLASK_DB_NAME}"
    )
    SQLALCHEMY_TRACK_MODIFICATIONS: bool = False
