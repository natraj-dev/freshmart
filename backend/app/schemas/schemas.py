from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import datetime
from app.models.user import UserRole
from app.models.order import OrderStatus
from app.models.payment import PaymentStatus
from app.models.delivery import DeliveryStatus


# ── Auth ──────────────────────────────────────────────────────────────────────
class UserRegister(BaseModel):
    username: str
    email: EmailStr
    password: str
    role: Optional[UserRole] = UserRole.CUSTOMER


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    username: str
    email: str
    role: UserRole
    created_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserOut


# ── Category ──────────────────────────────────────────────────────────────────
class CategoryCreate(BaseModel):
    category_name: str


class CategoryOut(BaseModel):
    id: int
    category_name: str

    class Config:
        from_attributes = True


# ── Product ───────────────────────────────────────────────────────────────────
class ProductCreate(BaseModel):
    name: str
    description: Optional[str] = None
    category_id: Optional[int] = None
    price: float
    stock_quantity: int = 0
    image: Optional[str] = None


class ProductUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    category_id: Optional[int] = None
    price: Optional[float] = None
    stock_quantity: Optional[int] = None
    image: Optional[str] = None


class ProductOut(BaseModel):
    id: int
    name: str
    description: Optional[str]
    category_id: Optional[int]
    price: float
    stock_quantity: int
    image: Optional[str]
    created_at: datetime
    average_rating: Optional[float] = None
    category_name: Optional[str] = None

    class Config:
        from_attributes = True


# ── Cart ──────────────────────────────────────────────────────────────────────
class CartItemAdd(BaseModel):
    product_id: int
    quantity: int = 1


class CartItemUpdate(BaseModel):
    quantity: int


class CartItemOut(BaseModel):
    id: int
    cart_id: int
    product_id: int
    quantity: int
    product: Optional[ProductOut] = None

    class Config:
        from_attributes = True


class CartOut(BaseModel):
    id: int
    user_id: int
    items: List[CartItemOut] = []
    total: float = 0.0

    class Config:
        from_attributes = True


# ── Order ─────────────────────────────────────────────────────────────────────
class OrderItemOut(BaseModel):
    id: int
    product_id: int
    quantity: int
    price: float
    product_name: Optional[str] = None

    class Config:
        from_attributes = True


class OrderOut(BaseModel):
    id: int
    user_id: int
    total_amount: float
    order_status: OrderStatus
    created_at: datetime
    items: List[OrderItemOut] = []

    class Config:
        from_attributes = True


class OrderStatusUpdate(BaseModel):
    order_status: OrderStatus


# ── Payment ───────────────────────────────────────────────────────────────────
class PaymentCreate(BaseModel):
    order_id: int
    payment_method: str
    amount: float


class PaymentOut(BaseModel):
    id: int
    order_id: int
    payment_method: str
    payment_status: PaymentStatus
    amount: float
    transaction_id: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


# ── Delivery ──────────────────────────────────────────────────────────────────
class DeliveryCreate(BaseModel):
    order_id: int
    delivery_address: str
    estimated_time: Optional[str] = "30-45 minutes"


class DeliveryOut(BaseModel):
    id: int
    order_id: int
    delivery_address: str
    delivery_status: DeliveryStatus
    estimated_time: Optional[str]
    created_at: datetime

    class Config:
        from_attributes = True


class DeliveryStatusUpdate(BaseModel):
    delivery_status: DeliveryStatus


# ── Review ────────────────────────────────────────────────────────────────────
class ReviewCreate(BaseModel):
    product_id: int
    rating: float
    review_text: Optional[str] = None


class ReviewOut(BaseModel):
    id: int
    user_id: int
    product_id: int
    rating: float
    review_text: Optional[str]
    created_at: datetime
    username: Optional[str] = None

    class Config:
        from_attributes = True


# ── Notification ──────────────────────────────────────────────────────────────
class NotificationOut(BaseModel):
    id: int
    user_id: int
    title: str
    message: str
    type: str
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True


# ── AI Chat ───────────────────────────────────────────────────────────────────
class ChatMessage(BaseModel):
    message: str


class ChatResponse(BaseModel):
    response: str


# ── Inventory ─────────────────────────────────────────────────────────────────
class InventoryOut(BaseModel):
    id: int
    product_id: int
    available_stock: int
    updated_at: datetime
    product_name: Optional[str] = None

    class Config:
        from_attributes = True


# ── Analytics ─────────────────────────────────────────────────────────────────
class DashboardStats(BaseModel):
    total_orders: int
    total_revenue: float
    total_customers: int
    total_products: int
    recent_orders: List[OrderOut] = []
    low_stock_products: List[ProductOut] = []
