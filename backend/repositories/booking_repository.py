import mysql.connector
from backend.database import get_db_connection

class BookingRepository:
    def get_showtime_by_id(self, showtime_id: int):
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM showtimes WHERE id = %s", (showtime_id,))
        result = cursor.fetchone()
        cursor.close()
        conn.close()
        return result

    def get_seats_by_ids(self, seat_ids: list[int]):
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        placeholders = ",".join(["%s"] * len(seat_ids))
        query = f"SELECT * FROM seats WHERE id IN ({placeholders})"
        cursor.execute(query, tuple(seat_ids))
        result = cursor.fetchall()
        cursor.close()
        conn.close()
        return result

    def get_seats_status_by_showtime(self, showtime_id: int):
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("""
            DELETE t FROM tickets t
            JOIN bookings b ON t.booking_id = b.id
            WHERE t.showtime_id = %s AND b.status = 'PENDING' AND b.hold_expires_at < NOW()
        """, (showtime_id,))
        cursor.execute("""
            UPDATE bookings
            SET status = 'CANCELLED'
            WHERE showtime_id = %s AND status = 'PENDING' AND hold_expires_at < NOW()
        """, (showtime_id,))
        conn.commit()

        query = """
            SELECT s.id, s.seat_row, s.seat_number, s.seat_type,
                   CASE
                       WHEN b.status = 'PAID' THEN 'BOOKED'
                       WHEN b.status = 'PENDING' THEN 'HOLDING'
                       ELSE 'AVAILABLE'
                   END AS status
            FROM showtimes st
            JOIN seats s ON st.room_id = s.room_id
            LEFT JOIN tickets t ON t.seat_id = s.id AND t.showtime_id = st.id
            LEFT JOIN bookings b ON t.booking_id = b.id
            WHERE st.id = %s
            ORDER BY s.seat_row ASC, s.seat_number ASC
        """
        cursor.execute(query, (showtime_id,))
        seats = cursor.fetchall()
        cursor.close()
        conn.close()
        return seats

    def create_booking_with_lock(self, user_id: int, showtime_id: int, seat_ids: list[int], total_amount: float, discount_code: str, seat_prices: dict):
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        try:
            conn.start_transaction()
            cursor.execute("""
                DELETE t FROM tickets t
                JOIN bookings b ON t.booking_id = b.id
                WHERE t.showtime_id = %s AND b.status = 'PENDING' AND b.hold_expires_at < NOW()
            """, (showtime_id,))

            placeholders = ",".join(["%s"] * len(seat_ids))
            cursor.execute(f"SELECT id FROM seats WHERE id IN ({placeholders}) FOR UPDATE", tuple(seat_ids))
            cursor.fetchall()

            check_query = f"SELECT seat_id FROM tickets WHERE showtime_id = %s AND seat_id IN ({placeholders})"
            cursor.execute(check_query, (showtime_id, *seat_ids))
            existing = cursor.fetchall()
            if existing:
                conn.rollback()
                raise ValueError("Ghe da co nguoi dat hoac dang duoc giu cho")

            cursor.execute("""
                INSERT INTO bookings (user_id, showtime_id, total_amount, discount_code, status, hold_expires_at)
                VALUES (%s, %s, %s, %s, 'PENDING', DATE_ADD(NOW(), INTERVAL 10 MINUTE))
            """, (user_id, showtime_id, total_amount, discount_code))
            booking_id = cursor.lastrowid

            for seat_id in seat_ids:
                cursor.execute("""
                    INSERT INTO tickets (booking_id, showtime_id, seat_id, price)
                    VALUES (%s, %s, %s, %s)
                """, (booking_id, showtime_id, seat_id, seat_prices[seat_id]))

            conn.commit()
            return booking_id
        except mysql.connector.IntegrityError:
            conn.rollback()
            raise ValueError("Ghe vua co nguoi khac dat truoc")
        except Exception as e:
            conn.rollback()
            raise e
        finally:
            cursor.close()
            conn.close()

    def confirm_payment(self, booking_id: int, simulate_fail: bool = False):
        conn = get_db_connection()
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM bookings WHERE id = %s", (booking_id,))
        booking = cursor.fetchone()
        if not booking:
            cursor.close()
            conn.close()
            raise ValueError("Khong tim thay don dat ve")

        if simulate_fail:
            cursor.execute("UPDATE bookings SET status = 'FAILED' WHERE id = %s", (booking_id,))
            conn.commit()
            cursor.close()
            conn.close()
            return {"booking_id": booking_id, "status": "FAILED", "message": "Giao dich loi: da tru tien nhung chua xuat ve"}

        cursor.execute("""
            UPDATE bookings
            SET status = 'PAID'
            WHERE id = %s AND status = 'PENDING' AND hold_expires_at >= NOW()
        """, (booking_id,))
        if cursor.rowcount == 0:
            conn.rollback()
            cursor.close()
            conn.close()
            raise ValueError("Don dat ve da het han giu cho hoac da thanh toan")

        conn.commit()
        cursor.execute("SELECT * FROM tickets WHERE booking_id = %s", (booking_id,))
        tickets = cursor.fetchall()
        cursor.close()
        conn.close()
        return {"booking_id": booking_id, "status": "PAID", "tickets": tickets}