from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from typing import List

from app.db.session import get_db
from app.models.user import User
from app.models.order import Order, OrderItem
from app.models.product import Product
from app.models.inventory import Inventory
from app.schemas.schemas import DashboardStats, OrderOut, ProductOut
from app.core.security import get_current_admin
from app.api.routes.orders import build_order_out

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/dashboard", response_model=DashboardStats)
async def dashboard(
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    total_orders = await db.execute(select(func.count(Order.id)))
    total_revenue = await db.execute(select(func.sum(Order.total_amount)))
    total_customers = await db.execute(select(func.count(User.id)).where(User.role == "CUSTOMER"))
    total_products = await db.execute(select(func.count(Product.id)))

    recent_orders_res = await db.execute(
        select(Order).order_by(Order.created_at.desc()).limit(10)
    )
    recent_orders = [await build_order_out(o, db) for o in recent_orders_res.scalars().all()]

    low_stock_res = await db.execute(
        select(Product).where(Product.stock_quantity <= 10)
    )
    low_stock = [ProductOut.model_validate(p) for p in low_stock_res.scalars().all()]

    return DashboardStats(
        total_orders=total_orders.scalar() or 0,
        total_revenue=round(total_revenue.scalar() or 0.0, 2),
        total_customers=total_customers.scalar() or 0,
        total_products=total_products.scalar() or 0,
        recent_orders=recent_orders,
        low_stock_products=low_stock
    )


@router.get("/users", response_model=List[dict])
async def list_users(
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    result = await db.execute(select(User))
    users = result.scalars().all()
    return [
        {"id": u.id, "username": u.username, "email": u.email, "role": u.role.value, "created_at": str(u.created_at)}
        for u in users
    ]
