from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List

from app.db.session import get_db
from app.models.inventory import Inventory
from app.models.product import Product
from app.models.user import User
from app.schemas.schemas import InventoryOut
from app.core.security import get_current_admin

router = APIRouter(prefix="/inventory", tags=["Inventory"])


@router.get("", response_model=List[InventoryOut])
async def get_inventory(
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    result = await db.execute(select(Inventory))
    items = result.scalars().all()
    out = []
    for inv in items:
        p_res = await db.execute(select(Product).where(Product.id == inv.product_id))
        p = p_res.scalar_one_or_none()
        io = InventoryOut.model_validate(inv)
        io.product_name = p.name if p else None
        out.append(io)
    return out


@router.get("/low-stock", response_model=List[InventoryOut])
async def low_stock(
    threshold: int = 10,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    result = await db.execute(select(Inventory).where(Inventory.available_stock <= threshold))
    items = result.scalars().all()
    out = []
    for inv in items:
        p_res = await db.execute(select(Product).where(Product.id == inv.product_id))
        p = p_res.scalar_one_or_none()
        io = InventoryOut.model_validate(inv)
        io.product_name = p.name if p else None
        out.append(io)
    return out
