from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.db.session import get_db
from app.models.delivery import Delivery
from app.models.order import Order
from app.models.user import User
from app.schemas.schemas import DeliveryCreate, DeliveryOut, DeliveryStatusUpdate
from app.core.security import get_current_user, get_current_admin
from app.services.notification_service import create_notification

router = APIRouter(prefix="/deliveries", tags=["Deliveries"])


@router.post("", response_model=DeliveryOut, status_code=201)
async def create_delivery(
    data: DeliveryCreate,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    d = Delivery(**data.model_dump())
    db.add(d)
    await db.commit()
    await db.refresh(d)

    # notify customer
    order_res = await db.execute(select(Order).where(Order.id == data.order_id))
    order = order_res.scalar_one_or_none()
    if order:
        await create_notification(
            db, order.user_id,
            "Delivery Scheduled",
            f"Your order #{order.id} is on its way! ETA: {data.estimated_time}",
            "DELIVERY"
        )
    return d


@router.get("/order/{order_id}", response_model=DeliveryOut)
async def get_delivery(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Delivery).where(Delivery.order_id == order_id))
    d = result.scalar_one_or_none()
    if not d:
        raise HTTPException(status_code=404, detail="Delivery not found")
    return d


@router.put("/{delivery_id}/status", response_model=DeliveryOut)
async def update_delivery_status(
    delivery_id: int,
    data: DeliveryStatusUpdate,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    result = await db.execute(select(Delivery).where(Delivery.id == delivery_id))
    d = result.scalar_one_or_none()
    if not d:
        raise HTTPException(status_code=404, detail="Delivery not found")
    d.delivery_status = data.delivery_status
    await db.commit()
    await db.refresh(d)

    order_res = await db.execute(select(Order).where(Order.id == d.order_id))
    order = order_res.scalar_one_or_none()
    if order:
        await create_notification(
            db, order.user_id,
            "Delivery Update",
            f"Your delivery for order #{order.id} is now: {data.delivery_status.value}",
            "DELIVERY"
        )
    return d
