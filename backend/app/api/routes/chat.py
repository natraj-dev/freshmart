from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

import anthropic

from app.db.session import get_db
from app.models.user import User
from app.models.product import Product, Category
from app.models.order import Order
from app.schemas.schemas import ChatMessage, ChatResponse
from app.core.security import get_current_user
from app.core.config import settings

router = APIRouter(prefix="/chat", tags=["AI Chat"])


@router.post("", response_model=ChatResponse)
async def chat(
    data: ChatMessage,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if not settings.ANTHROPIC_API_KEY:
        raise HTTPException(status_code=503, detail="AI service not configured")

    # Gather context
    products_res = await db.execute(select(Product).limit(20))
    products = products_res.scalars().all()
    product_list = ", ".join([f"{p.name} (₹{p.price})" for p in products])

    orders_res = await db.execute(
        select(Order).where(Order.user_id == current_user.id).order_by(Order.created_at.desc()).limit(5)
    )
    orders = orders_res.scalars().all()
    order_summary = ", ".join([f"Order #{o.id}: {o.order_status.value} (₹{o.total_amount})" for o in orders])

    system_prompt = f"""You are FreshMart's helpful AI grocery assistant. 
You help customers find products, track orders, and answer grocery-related questions.
Be friendly, concise, and helpful.

Store context:
- Available products (sample): {product_list}
- Customer's recent orders: {order_summary if order_summary else 'No orders yet'}
- Customer name: {current_user.username}

Only answer questions related to groceries, products, orders, and shopping. 
For unrelated topics, politely redirect back to shopping assistance."""

    client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)
    response = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=500,
        system=system_prompt,
        messages=[{"role": "user", "content": data.message}]
    )
    return ChatResponse(response=response.content[0].text)
