from pydantic import BaseModel, EmailStr, Field, field_validator

from settings import PASSWORD_MIN_LENGTH


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=PASSWORD_MIN_LENGTH, max_length=256)
    name: str | None = Field(default=None, max_length=255)

    @field_validator("name")
    @classmethod
    def blank_name_is_none(cls, value: str | None) -> str | None:
        return value.strip() or None if value else None


class VerifyRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=256)
