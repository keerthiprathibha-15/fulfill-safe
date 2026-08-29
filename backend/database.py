from sqlalchemy import (
    create_engine,
    Column,
    Integer,
    String,
    Float,
    DateTime,
    Text,
    Boolean
)
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime
import os
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "sqlite:///./fulfillsafe.db"
)

engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
    echo=False
)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()


class Order(Base):
    __tablename__ = "orders"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    order_number = Column(
        String,
        unique=True,
        index=True
    )

    customer_name = Column(String)

    product_name = Column(String)

    amount = Column(Float)

    currency = Column(
        String,
        default="INR"
    )

    created_at = Column(
        DateTime,
        default=datetime.utcnow
    )

    razorpay_order_id = Column(
        String,
        nullable=True,
        index=True
    )

    payment_id = Column(
        String,
        nullable=True,
        index=True
    )

    payment_status = Column(
        String,
        nullable=True
    )

    status = Column(
        String,
        default="pending"
    )

class MerchantRazorpayConnection(Base):
    __tablename__ = "merchant_razorpay_connections"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )


    merchant_id = Column(
        String,
        unique=True,
        index=True,
        nullable=False
    )

    
    razorpay_account_id = Column(
        String,
        nullable=True,
        index=True
    )

    
    access_token = Column(
        Text,
        nullable=True
    )

    refresh_token = Column(
        Text,
        nullable=True
    )

    connected = Column(
        Boolean,
        default=False
    )

    created_at = Column(
        DateTime,
        default=datetime.utcnow
    )

    updated_at = Column(
        DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow
    )




class Verification(Base):
    __tablename__ = "verifications"

    id = Column(
        Integer,
        primary_key=True,
        index=True
    )

    

    order_id = Column(
        Integer,
        index=True,
        nullable=True
    )

    order_number = Column(
        String,
        nullable=True
    )

    customer_name = Column(
        String,
        nullable=True
    )

    

    screenshot_path = Column(
        String,
        nullable=True
    )

    extracted_amount = Column(
        Float,
        nullable=True
    )

    extracted_transaction_id = Column(
        String,
        nullable=True
    )

    extracted_status = Column(
        String,
        nullable=True
    )

    extracted_date = Column(
        String,
        nullable=True
    )

    extracted_currency = Column(
        String,
        nullable=True
    )

    razorpay_amount = Column(
        Float,
        nullable=True
    )

    razorpay_transaction_id = Column(
        String,
        nullable=True
    )

    razorpay_status = Column(
        String,
        nullable=True
    )

    razorpay_payment_created_at = Column(
        String,
        nullable=True
    )

    razorpay_data_source = Column(
        String,
        nullable=True
    )

    decision = Column(
        String
    )
    # RELEASE / HOLD / WAIT / REVIEW

    verification_status = Column(
        String
    )
    
    amount_match = Column(
        Boolean,
        nullable=True
    )

    transaction_id_match = Column(
        Boolean,
        nullable=True
    )

    status_match = Column(
        Boolean,
        nullable=True
    )

    transaction_exists = Column(
        Boolean,
        nullable=True
    )

    ai_explanation = Column(
        Text,
        nullable=True
    )

    created_at = Column(
        DateTime,
        default=datetime.utcnow
    )

def init_db():
    Base.metadata.create_all(
        bind=engine
    )

def get_db():
    db = SessionLocal()

    try:
        yield db

    finally:
        db.close()