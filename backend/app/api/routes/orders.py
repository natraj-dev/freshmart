from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List

from app.db.session import get_db
from app.models.order import Order, OrderItem, OrderStatus
from app.models.cart import Cart, CartItem
from app.models.product import Product
from app.models.inventory import Inventory
from app.models.user import User
from app.schemas.schemas import OrderOut, OrderItemOut, OrderStatusUpdate
from app.core.security import get_current_user, get_current_admin
from app.services.notification_service import create_notification

router = APIRouter(prefix="/orders", tags=["Orders"])


async def build_order_out(order: Order, db: AsyncSession) -> OrderOut:
    items_res = await db.execute(select(OrderItem).where(OrderItem.order_id == order.id))
    items = items_res.scalars().all()
    out_items = []
    for item in items:
        p_res = await db.execute(select(Product).where(Product.id == item.product_id))
        p = p_res.scalar_one_or_none()
        out_items.append(OrderItemOut(
            id=item.id,
            product_id=item.product_id,
            quantity=item.quantity,
            price=item.price,
            product_name=p.name if p else None
        ))
    return OrderOut(
        id=order.id,
        user_id=order.user_id,
        total_amount=order.total_amount,
        order_status=order.order_status,
        created_at=order.created_at,
        items=out_items
    )


@router.post("/place", response_model=OrderOut, status_code=201)
async def place_order(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Get cart
    cart_res = await db.execute(select(Cart).where(Cart.user_id == current_user.id))
    cart = cart_res.scalar_one_or_none()
    if not cart:
        raise HTTPException(status_code=400, detail="Cart is empty")

    items_res = await db.execute(select(CartItem).where(CartItem.cart_id == cart.id))
    cart_items = items_res.scalars().all()
    if not cart_items:
        raise HTTPException(status_code=400, detail="Cart is empty")

    total = 0.0
    order_items_data = []

    for ci in cart_items:
        p_res = await db.execute(select(Product).where(Product.id == ci.product_id))
        p = p_res.scalar_one_or_none()
        if not p:
            raise HTTPException(status_code=400, detail=f"Product {ci.product_id} not found")
        if p.stock_quantity < ci.quantity:
            raise HTTPException(status_code=400, detail=f"Insufficient stock for {p.name}")
        total += p.price * ci.quantity
        order_items_data.append({"product": p, "quantity": ci.quantity, "price": p.price})

    # Create order
    order = Order(user_id=current_user.id, total_amount=round(total, 2), order_status=OrderStatus.PENDING)
    db.add(order)
    await db.flush()

    for oid in order_items_data:
        oi = OrderItem(
            order_id=order.id,
            product_id=oid["product"].id,
            quantity=oid["quantity"],
            price=oid["price"]
        )
        db.add(oi)
        # Reduce stock
        oid["product"].stock_quantity -= oid["quantity"]
        inv_res = await db.execute(select(Inventory).where(Inventory.product_id == oid["product"].id))
        inv = inv_res.scalar_one_or_none()
        if inv:
            inv.available_stock = max(0, inv.available_stock - oid["quantity"])

    # Clear cart
    for ci in cart_items:
        await db.delete(ci)

    await db.commit()
    await db.refresh(order)

    await create_notification(
        db, current_user.id,
        "Order Placed!",
        f"Your order #{order.id} has been placed successfully. Total: ₹{order.total_amount}",
        "ORDER"
    )

    return await build_order_out(order, db)


@router.get("/my", response_model=List[OrderOut])
async def my_orders(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Order).where(Order.user_id == current_user.id).order_by(Order.created_at.desc())
    )
    orders = result.scalars().all()
    return [await build_order_out(o, db) for o in orders]


@router.get("/all", response_model=List[OrderOut])
async def all_orders(
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    result = await db.execute(select(Order).order_by(Order.created_at.desc()))
    orders = result.scalars().all()
    return [await build_order_out(o, db) for o in orders]


@router.get("/{order_id}", response_model=OrderOut)
async def get_order(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Order).where(Order.id == order_id))
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.user_id != current_user.id and current_user.role.value != "ADMIN":
        raise HTTPException(status_code=403, detail="Access denied")
    return await build_order_out(order, db)


@router.put("/{order_id}/status", response_model=OrderOut)
async def update_order_status(
    order_id: int,
    data: OrderStatusUpdate,
    db: AsyncSession = Depends(get_db),
    admin: User = Depends(get_current_admin)
):
    result = await db.execute(select(Order).where(Order.id == order_id))
    order = result.scalar_one_or_none()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    order.order_status = data.order_status
    await db.commit()
    await db.refresh(order)

    await create_notification(
        db, order.user_id,
        "Order Status Updated",
        f"Your order #{order.id} status changed to {data.order_status.value}",
        "ORDER"
    )
    return await build_order_out(order, db)
