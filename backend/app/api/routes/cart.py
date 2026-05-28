from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List

from app.db.session import get_db
from app.models.cart import Cart, CartItem
from app.models.product import Product
from app.models.user import User
from app.schemas.schemas import CartItemAdd, CartItemUpdate, CartOut, CartItemOut, ProductOut
from app.core.security import get_current_user

router = APIRouter(prefix="/cart", tags=["Cart"])


async def get_or_create_cart(user_id: int, db: AsyncSession) -> Cart:
    result = await db.execute(select(Cart).where(Cart.user_id == user_id))
    cart = result.scalar_one_or_none()
    if not cart:
        cart = Cart(user_id=user_id)
        db.add(cart)
        await db.commit()
        await db.refresh(cart)
    return cart


@router.get("", response_model=CartOut)
async def get_cart(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    cart = await get_or_create_cart(current_user.id, db)
    items_res = await db.execute(select(CartItem).where(CartItem.cart_id == cart.id))
    items = items_res.scalars().all()

    total = 0.0
    out_items = []
    for item in items:
        p_res = await db.execute(select(Product).where(Product.id == item.product_id))
        p = p_res.scalar_one_or_none()
        if p:
            total += p.price * item.quantity
            ci = CartItemOut(
                id=item.id,
                cart_id=item.cart_id,
                product_id=item.product_id,
                quantity=item.quantity,
                product=ProductOut.model_validate(p)
            )
            out_items.append(ci)

    return CartOut(id=cart.id, user_id=cart.user_id, items=out_items, total=round(total, 2))


@router.post("/add", response_model=CartOut)
async def add_to_cart(
    data: CartItemAdd,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Check product exists & in stock
    p_res = await db.execute(select(Product).where(Product.id == data.product_id))
    p = p_res.scalar_one_or_none()
    if not p:
        raise HTTPException(status_code=404, detail="Product not found")
    if p.stock_quantity < data.quantity:
        raise HTTPException(status_code=400, detail="Insufficient stock")

    cart = await get_or_create_cart(current_user.id, db)

    # Check if already in cart
    existing = await db.execute(
        select(CartItem).where(CartItem.cart_id == cart.id, CartItem.product_id == data.product_id)
    )
    item = existing.scalar_one_or_none()
    if item:
        item.quantity += data.quantity
    else:
        item = CartItem(cart_id=cart.id, product_id=data.product_id, quantity=data.quantity)
        db.add(item)
    await db.commit()

    # Return updated cart
    return await get_cart(current_user, db)


@router.put("/item/{item_id}", response_model=CartOut)
async def update_cart_item(
    item_id: int,
    data: CartItemUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    cart = await get_or_create_cart(current_user.id, db)
    result = await db.execute(
        select(CartItem).where(CartItem.id == item_id, CartItem.cart_id == cart.id)
    )
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Cart item not found")

    if data.quantity <= 0:
        await db.delete(item)
    else:
        item.quantity = data.quantity
    await db.commit()
    return await get_cart(current_user, db)


@router.delete("/item/{item_id}", response_model=CartOut)
async def remove_cart_item(
    item_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    cart = await get_or_create_cart(current_user.id, db)
    result = await db.execute(
        select(CartItem).where(CartItem.id == item_id, CartItem.cart_id == cart.id)
    )
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Cart item not found")
    await db.delete(item)
    await db.commit()
    return await get_cart(current_user, db)


@router.delete("/clear", status_code=204)
async def clear_cart(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    cart = await get_or_create_cart(current_user.id, db)
    items = await db.execute(select(CartItem).where(CartItem.cart_id == cart.id))
    for item in items.scalars().all():
        await db.delete(item)
    await db.commit()
