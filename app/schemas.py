from pydantic import BaseModel, Field, field_validator


class UserCreate(BaseModel):
    username: str = Field(min_length=3, max_length=50)
    password: str = Field(min_length=8, max_length=128)

class UserLogin(BaseModel):
    username: str
    password: str

class BookCreate(BaseModel):
    isbn: str
    title: str = Field(min_length=1, max_length=150)
    author: str = Field(min_length=1, max_length=100)

    @field_validator("title", "author")
    @classmethod
    def clean_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be empty")
        return value
    @field_validator("isbn")
    @classmethod
    def check_isbn(cls, isbn: str):
        isbn = isbn.strip()
        if not isbn.isdigit():
            raise ValueError("The ISBN must be a number")
        elif(len(isbn)!= 4):
            raise ValueError("The ISBN length should be 4")
        return isbn



class BookUpdate(BaseModel):
    title: str = Field(min_length=1, max_length=150)
    author: str = Field(min_length=1, max_length=100)

    @field_validator("title", "author")
    @classmethod
    def clean_text(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be empty")
        return value


class MemberCreate(BaseModel):
    id: str
    name: str = Field(min_length=1, max_length=100)

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("Name cannot be empty")
        return value
    @field_validator("id")
    @classmethod
    def check_id(cls, id: str):
        id = id.strip()
        if not id.isdigit():
            raise ValueError("The ISBN must be a number")
        elif(len(id)!= 4):
            raise ValueError("The ISBN length should be 4")
        return id    


class BorrowRequest(BaseModel):
    isbn: str
    member_id: str = Field()
    @field_validator("isbn", "member_id")
    @classmethod
    def check_value(cls, value: str):
        value = value.strip()
        if not value.isdigit():
            raise ValueError("The ISBN must be a number")
        elif(len(value)!= 4):
            raise ValueError("The ISBN length should be 4")
        return value
