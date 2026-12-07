import pytest
from backend.services.booking_service import BookingService

class FakeBookingRepo:
    def __init__(self):
        self.booked_seats = {(1, 6)}

    def get_showtime_by_id(self, showtime_id: int):
        if showtime_id == 1:
            return {"id": 1, "base_price": 75000}
        return None

    def get_seats_by_ids(self, seat_ids: list[int]):
        seat_db = {
            1: {"id": 1, "seat_type": "STANDARD"},
            6: {"id": 6, "seat_type": "VIP"},
            7: {"id": 7, "seat_type": "VIP"}
        }
        return [seat_db[sid] for sid in seat_ids if sid in seat_db]

    def create_booking_with_lock(self, user_id, showtime_id, seat_ids, total_amount, discount_code, seat_prices):
        for sid in seat_ids:
            if (showtime_id, sid) in self.booked_seats:
                raise ValueError("Ghe da co nguoi dat hoac dang duoc giu cho")
        for sid in seat_ids:
            self.booked_seats.add((showtime_id, sid))
        return 101

def test_hold_seats_success():
    service = BookingService(repo=FakeBookingRepo())
    result = service.hold_seats(user_id=2, showtime_id=1, seat_ids=[1, 7], discount_code="GIAM20")
    assert result["booking_id"] == 101
    assert result["total_amount"] == 140000

def test_hold_duplicate_seat_raises_error():
    service = BookingService(repo=FakeBookingRepo())
    with pytest.raises(ValueError, match="Ghe da co nguoi dat"):
        service.hold_seats(user_id=2, showtime_id=1, seat_ids=[6])

def test_hold_empty_seat_list_raises_error():
    service = BookingService(repo=FakeBookingRepo())
    with pytest.raises(ValueError, match="Vui long chon it nhat 1 ghe"):
        service.hold_seats(user_id=2, showtime_id=1, seat_ids=[])