from backend.repositories.booking_repository import BookingRepository
from backend.services.pricing_service import calculate_seat_price, apply_discount

class BookingService:
    def __init__(self, repo=None):
        self.repo = repo or BookingRepository()

    def get_seat_map(self, showtime_id: int):
        return self.repo.get_seats_status_by_showtime(showtime_id)

    def hold_seats(self, user_id: int, showtime_id: int, seat_ids: list[int], discount_code: str = None):
        if not seat_ids:
            raise ValueError("Vui long chon it nhat 1 ghe")
        if len(seat_ids) != len(set(seat_ids)):
            raise ValueError("Danh sach ghe chon bi trung lap")

        showtime = self.repo.get_showtime_by_id(showtime_id)
        if not showtime:
            raise ValueError("Suat chieu khong ton tai")

        seats = self.repo.get_seats_by_ids(seat_ids)
        if len(seats) != len(seat_ids):
            raise ValueError("Co ghe khong hop le")

        seat_prices = {}
        total_amount = 0.0
        for seat in seats:
            price = calculate_seat_price(float(showtime["base_price"]), seat["seat_type"])
            seat_prices[seat["id"]] = price
            total_amount += price

        if discount_code:
            total_amount = apply_discount(total_amount, discount_code, 150000)

        booking_id = self.repo.create_booking_with_lock(
            user_id=user_id,
            showtime_id=showtime_id,
            seat_ids=seat_ids,
            total_amount=total_amount,
            discount_code=discount_code,
            seat_prices=seat_prices
        )
        return {
            "booking_id": booking_id,
            "status": "PENDING",
            "total_amount": total_amount,
            "seat_count": len(seat_ids)
        }

    def process_payment(self, booking_id: int, simulate_fail: bool = False):
        return self.repo.confirm_payment(booking_id, simulate_fail)