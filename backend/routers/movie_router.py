from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from backend.services.movie_service import MovieService

router = APIRouter(prefix="/api", tags=["Movies & Showtimes"])
service = MovieService()

class MovieCreate(BaseModel):
    title: str
    genre: str
    duration_minutes: int
    release_date: str
    poster_url: Optional[str] = ""
    description: Optional[str] = ""

class ShowtimeCreate(BaseModel):
    movie_id: int
    room_id: int
    start_time: str
    base_price: float

@router.get("/movies")
def get_movies(genre: Optional[str] = None):
    return service.list_movies(genre)

@router.post("/movies")
def create_movie(movie: MovieCreate):
    try:
        return service.add_movie(movie.model_dump())
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/movies/{movie_id}/showtimes")
def get_showtimes(movie_id: int):
    return service.list_showtimes(movie_id)

@router.post("/showtimes")
def create_showtime(showtime: ShowtimeCreate):
    try:
        return service.add_showtime(showtime.model_dump())
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))