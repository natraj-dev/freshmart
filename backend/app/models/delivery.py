import enum
from datetime import datetime
from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, Enum
from app.db.session import Base


class DeliveryStatus(str, enum.Enum):
    PREPARING = "PREPARING"
    OUT_FOR_DELIVERY = "OUT_FOR_DELIVERY"
    DELIVERED = "DELIVERED"
    FAILED = "FAILED"


class Delivery(Base):
    __tablename__ = "deliveries"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), unique=True, nullable=False)
    delivery_address = Column(String(500), nullable=False)
    delivery_status = Column(Enum(DeliveryStatus), default=DeliveryStatus.PREPARING)
    estimated_time = Column(String(100), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
