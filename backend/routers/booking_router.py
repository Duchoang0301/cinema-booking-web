from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from backend.services.booking_service import BookingService

router = APIRouter(prefix="/api", tags=["Bookings & Seats"])
service = BookingService()

class HoldSeatRequest(BaseModel):
    user_id: int
    showtime_id: int
    seat_ids: list[int]
    discount_code: Optional[str] = None

class PaymentRequest(BaseModel):
    simulate_fail: bool = False

@router.get("/showtimes/{showtime_id}/seats")
def get_seats(showtime_id: int):
    return service.get_seat_map(showtime_id)

@router.post("/bookings/hold")
def hold_seats(req: HoldSeatRequest):
    try:
        return service.hold_seats(req.user_id, req.showtime_id, req.seat_ids, req.discount_code)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/bookings/{booking_id}/pay")
def pay_booking(booking_id: int, req: PaymentRequest):
    try:
        return service.process_payment(booking_id, req.simulate_fail)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))