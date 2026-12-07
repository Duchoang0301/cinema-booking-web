import pytest
from backend.services.pricing_service import calculate_seat_price, apply_discount

def test_standard_seat_price():
    assert calculate_seat_price(75000, "STANDARD") == 75000

def test_vip_seat_price():
    assert calculate_seat_price(75000, "VIP") == 100000

def test_apply_valid_discount():
    assert apply_discount(200000, "GIAM20", 150000) == 160000

def test_apply_discount_below_minimum():
    with pytest.raises(ValueError):
        apply_discount(100000, "GIAM20", 150000)

def test_invalid_discount_code():
    assert apply_discount(200000, "SAI_MA", 150000) == 200000