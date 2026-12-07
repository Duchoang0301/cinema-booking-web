def calculate_seat_price(base_price: float, seat_type: str) -> float:
    if seat_type == "VIP":
        return base_price + 25000
    return base_price

def apply_discount(total_amount: float, code: str, min_order: float) -> float:
    if total_amount < min_order:
        raise ValueError("Don hang chua dat gia tri toi thieu")
    if code == "GIAM20":
        return total_amount * 0.8
    if code == "GIAM50K":
        return max(0.0, total_amount - 50000)
    return total_amount