"""Small illustrative comparison for historical quarterly sample records."""

from decimal import Decimal, ROUND_HALF_UP

SG_RATE = Decimal("0.12")
CENT = Decimal("0.01")
ZERO = Decimal("0.00")


def as_money(value):
    amount = Decimal(str(value))
    if not amount.is_finite() or amount < 0:
        raise ValueError("Amounts must be finite and non-negative.")
    return amount.quantize(CENT, rounding=ROUND_HALF_UP)


def compare(ordinary_time_earnings, contribution_received):
    """Return a possible shortfall calculation, not an eligibility decision."""
    earnings = as_money(ordinary_time_earnings)
    received = as_money(contribution_received)
    expected = (earnings * SG_RATE).quantize(CENT, rounding=ROUND_HALF_UP)
    shortfall = max(ZERO, expected - received).quantize(CENT, rounding=ROUND_HALF_UP)
    return {
        "sg_rate": SG_RATE,
        "ordinary_time_earnings": earnings,
        "expected_sg": expected,
        "contribution_received": received,
        "apparent_shortfall": shortfall,
        "flagged": shortfall > ZERO,
    }
