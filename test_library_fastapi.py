from fastapi.testclient import TestClient
from app import main

client = TestClient(main.app)

def test_home():
    response = client.get("/")
    assert response.status_code == 200
def test_get_allbooks():
    response = client.get("/books")
    assert response.status_code == 200
def test_get_book_by_id():
    response = client.get("/books/4")
    assert response.status_code == 404