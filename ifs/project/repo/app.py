"""FastAPI wrapper around the sample quarterly comparison."""

from decimal import Decimal

from fastapi import FastAPI
from pydantic import BaseModel, Field

from logic import compare

app = FastAPI(
    title="Member Contribution Review API",
    description="Illustrative 12% quarterly comparison for fictional sample records.",
    version="1.0.0",
)


class CompareRequest(BaseModel):
    member_ref: str = Field(min_length=1, max_length=80)
    employer_ref: str = Field(min_length=1, max_length=80)
    quarter: str = Field(min_length=1, max_length=30)
    ordinary_time_earnings: Decimal = Field(ge=0)
    contribution_received: Decimal = Field(ge=0)


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/compare")
def compare_case(request: CompareRequest):
    result = compare(request.ordinary_time_earnings, request.contribution_received)
    return {
        "member_ref": request.member_ref,
        "employer_ref": request.employer_ref,
        "quarter": request.quarter,
        **result,
    }
