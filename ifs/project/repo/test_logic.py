import asyncio
import json
from decimal import Decimal
from pathlib import Path

import httpx
import pytest

from app import app
from logic import compare


ROOT = Path(__file__).parent
SAMPLES = json.loads((ROOT / "sample_cases.json").read_text())


def post_json(path, payload):
    async def send():
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
            return await client.post(path, json=payload)

    return asyncio.run(send())


@pytest.mark.parametrize(
    ("earnings", "received", "expected", "shortfall", "flagged"),
    [
        ("9600.00", "0.00", "1152.00", "1152.00", True),
        ("7800.00", "750.00", "936.00", "186.00", True),
        ("12000.00", "1440.00", "1440.00", "0.00", False),
        ("100.01", "12.00", "12.00", "0.00", False),
    ],
)
def test_compare_calculates_reference_and_floors_shortfall(
    earnings, received, expected, shortfall, flagged
):
    result = compare(earnings, received)
    assert result["expected_sg"] == Decimal(expected)
    assert result["apparent_shortfall"] == Decimal(shortfall)
    assert result["flagged"] is flagged


def test_every_sample_case_matches_the_frontend_fixture():
    expected_results = [
        (Decimal("1152.00"), Decimal("1152.00"), True),
        (Decimal("936.00"), Decimal("186.00"), True),
        (Decimal("1440.00"), Decimal("0.00"), False),
    ]
    actual_results = [
        (
            compare(case["ordinary_time_earnings"], case["contribution_received"])["expected_sg"],
            compare(case["ordinary_time_earnings"], case["contribution_received"])["apparent_shortfall"],
            compare(case["ordinary_time_earnings"], case["contribution_received"])["flagged"],
        )
        for case in SAMPLES["cases"]
    ]
    assert actual_results == expected_results


@pytest.mark.parametrize("bad_amount", ["-0.01", "NaN", "Infinity"])
def test_invalid_amounts_are_rejected(bad_amount):
    with pytest.raises((ValueError, ArithmeticError)):
        compare(bad_amount, "0")


def test_api_returns_the_same_flagging_result():
    response = post_json(
        "/compare",
        {
            "member_ref": "Member M-208 (sample)",
            "employer_ref": "Employer B (sample)",
            "quarter": "2025-26 Q1",
            "ordinary_time_earnings": "7800.00",
            "contribution_received": "750.00",
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["expected_sg"] == 936
    assert body["apparent_shortfall"] == 186
    assert body["flagged"] is True


def test_api_rejects_negative_values():
    response = post_json(
        "/compare",
        {
            "member_ref": "Member M-208 (sample)",
            "employer_ref": "Employer B (sample)",
            "quarter": "2025-26 Q1",
            "ordinary_time_earnings": "-1.00",
            "contribution_received": "0.00",
        },
    )
    assert response.status_code == 422
