from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List

from app.db.session import get_db
from app.models.review import Review
from app.models.user import User
from app.schemas.schemas import ReviewCreate, ReviewOut
from app.core.security import get_current_user

router = APIRouter(prefix="/reviews", tags=["Reviews"])


@router.post("", response_model=ReviewOut, status_code=201)
async def submit_review(
    data: ReviewCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if not (1 <= data.rating <= 5):
        raise HTTPException(status_code=400, detail="Rating must be between 1 and 5")

    # Prevent duplicate reviews
    existing = await db.execute(
        select(Review).where(Review.user_id == current_user.id, Review.product_id == data.product_id)
    )
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="You have already reviewed this product")

    review = Review(user_id=current_user.id, **data.model_dump())
    db.add(review)
    await db.commit()
    await db.refresh(review)

    ro = ReviewOut.model_validate(review)
    ro.username = current_user.username
    return ro


@router.get("/product/{product_id}", response_model=List[ReviewOut])
async def get_product_reviews(
    product_id: int,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Review).where(Review.product_id == product_id))
    reviews = result.scalars().all()
    out = []
    for r in reviews:
        u_res = await db.execute(select(User).where(User.id == r.user_id))
        u = u_res.scalar_one_or_none()
        ro = ReviewOut.model_validate(r)
        ro.username = u.username if u else "Unknown"
        out.append(ro)
    return out
