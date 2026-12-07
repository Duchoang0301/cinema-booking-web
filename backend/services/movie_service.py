from backend.repositories.movie_repository import MovieRepository

class MovieService:
    def __init__(self):
        self.repo = MovieRepository()

    def list_movies(self, genre: str = None):
        return self.repo.get_all_movies(genre)

    def add_movie(self, data: dict):
        if data["duration_minutes"] <= 0:
            raise ValueError("Thoi luong phim phai lon hon 0")
        movie_id = self.repo.create_movie(
            data["title"],
            data["genre"],
            data["duration_minutes"],
            data["release_date"],
            data.get("poster_url", ""),
            data.get("description", "")
        )
        return {"id": movie_id, **data}

    def list_showtimes(self, movie_id: int):
        return self.repo.get_showtimes_by_movie(movie_id)

    def add_showtime(self, data: dict):
        if data["base_price"] <= 0:
            raise ValueError("Gia ve co ban phai lon hon 0")
        showtime_id = self.repo.create_showtime(
            data["movie_id"],
            data["room_id"],
            data["start_time"],
            data["base_price"]
        )
        return {"id": showtime_id, **data}