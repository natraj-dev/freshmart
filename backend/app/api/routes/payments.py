import uuid
import random
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from app.db.session import get_db
from app.models.payment import Payment, PaymentStatus
from app.models.order import Order, OrderStatus
from app.models.user import User
from app.schemas.schemas import PaymentCreate, PaymentOut
from app.core.security import get_current_user
from app.services.notification_service import create_notification

router = APIRouter(prefix="/payments", tags=["Payments"])


@router.post("/process", response_model=PaymentOut, status_code=201)
async def process_payment(
    data: PaymentCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    order_res = await db.execute(select(Order).where(Order.id == data.order_id))
    order = order_res.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")

    # Simulate payment (90% success rate)
    success = random.random() < 0.9
    status = PaymentStatus.SUCCESS if success else PaymentStatus.FAILED
    transaction_id = str(uuid.uuid4()) if success else None

    payment = Payment(
        order_id=data.order_id,
        payment_method=data.payment_method,
        payment_status=status,
        amount=data.amount,
        transaction_id=transaction_id
    )
    db.add(payment)

    if success:
        order.order_status = OrderStatus.CONFIRMED
        msg = f"Payment of ₹{data.amount} received. Transaction ID: {transaction_id}"
        notif_title = "Payment Successful"
    else:
        order.order_status = OrderStatus.CANCELLED
        msg = f"Payment of ₹{data.amount} failed. Please try again."
        notif_title = "Payment Failed"

    await db.commit()
    await db.refresh(payment)

    await create_notification(db, current_user.id, notif_title, msg, "PAYMENT")
    return payment


@router.get("/order/{order_id}", response_model=PaymentOut)
async def get_payment_by_order(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Payment).where(Payment.order_id == order_id))
    payment = result.scalar_one_or_none()
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    return payment
