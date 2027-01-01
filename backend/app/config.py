from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from backend/.env."""

    ENVIRONMENT: str = "development"
    PORT: int = 8000
    DEBUG: bool = True
    API_V1_STR: str = "/api/v1"

    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
<<<<<<< HEAD
    ACCESS_COOKIE_NAME: str = "rk_access_token"
    REFRESH_COOKIE_NAME: str = "rk_refresh_token"
    COOKIE_SAMESITE: str = "lax"
    GOOGLE_CLIENT_ID: str = ""

    @property
    def cookie_secure(self) -> bool:
        return self.ENVIRONMENT.lower() == "production"

=======
    GOOGLE_CLIENT_ID: str = ""

>>>>>>> upstream/main
    DATABASE_URL: str
    REDIS_URL: str = "redis://localhost:6379/0"
    FRONTEND_URL: str = "http://localhost:3000"

<<<<<<< HEAD
    SUPER_ADMIN_EMAIL: str = ""
    SUPER_ADMIN_PASSWORD: str = ""
    SUPER_ADMIN_NAME: str = "Super Admin"

=======
>>>>>>> upstream/main
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


settings = Settings()
