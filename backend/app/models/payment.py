import enum
from datetime import datetime
from sqlalchemy import Column, Integer, Float, ForeignKey, DateTime, Enum, String
from app.db.session import Base


class PaymentStatus(str, enum.Enum):
    PENDING = "PENDING"
    SUCCESS = "SUCCESS"
    FAILED = "FAILED"


class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False)
    payment_method = Column(String(50), nullable=False)
    payment_status = Column(Enum(PaymentStatus), default=PaymentStatus.PENDING)
    amount = Column(Float, nullable=False)
    transaction_id = Column(String(200), nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)
