from backend.database import get_db_connection

class MovieRepository:
    def get_all_movies(self, genre: str = None):
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        if genre:
            cursor.execute("SELECT * FROM movies WHERE genre = %s", (genre,))
        else:
            cursor.execute("SELECT * FROM movies")
        result = cursor.fetchall()
        cursor.close()
        conn.close()
        return result

    def create_movie(self, title: str, genre: str, duration_minutes: int, release_date: str, poster_url: str, description: str):
        conn = get_db_connection()
        cursor = conn.cursor()
        query = """
            INSERT INTO movies (title, genre, duration_minutes, release_date, poster_url, description)
            VALUES (%s, %s, %s, %s, %s, %s)
        """
        cursor.execute(query, (title, genre, duration_minutes, release_date, poster_url, description))
        conn.commit()
        movie_id = cursor.lastrowid
        cursor.close()
        conn.close()
        return movie_id

    def get_showtimes_by_movie(self, movie_id: int):
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        query = """
            SELECT s.id, s.movie_id, s.room_id, r.name AS room_name, s.start_time, s.base_price
            FROM showtimes s
            JOIN rooms r ON s.room_id = r.id
            WHERE s.movie_id = %s
            ORDER BY s.start_time ASC
        """
        cursor.execute(query, (movie_id,))
        result = cursor.fetchall()
        cursor.close()
        conn.close()
        return result

    def create_showtime(self, movie_id: int, room_id: int, start_time: str, base_price: float):
        conn = get_db_connection()
        cursor = conn.cursor()
        query = """
            INSERT INTO showtimes (movie_id, room_id, start_time, base_price)
            VALUES (%s, %s, %s, %s)
        """
        cursor.execute(query, (movie_id, room_id, start_time, base_price))
        conn.commit()
        showtime_id = cursor.lastrowid
        cursor.close()
        conn.close()
        return showtime_id