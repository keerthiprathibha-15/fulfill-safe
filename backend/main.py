from fastapi import (
    FastAPI,
    File,
    UploadFile,
    HTTPException,
    Depends,
    Form
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy.orm import Session
from typing import Optional
from contextlib import asynccontextmanager
import os
import shutil
import secrets
from datetime import datetime
from urllib.parse import urlencode

from dotenv import load_dotenv
import httpx

from database import (
    init_db,
    get_db,
    Order,
    Verification,
    MerchantRazorpayConnection
)

from payment_service import get_payment_service
from ocr_service import OCRService, MockOCRService
from verification_engine import VerificationEngine
from ai_service import AIService


# ============================================================
# ENVIRONMENT
# ============================================================

load_dotenv()


# ============================================================
# APPLICATION STARTUP
# ============================================================

@asynccontextmanager
async def lifespan(app: FastAPI):

    init_db()

    db = next(get_db())

    # Keep existing demo orders for compatibility.
    if db.query(Order).count() == 0:

        demo_orders = [

            Order(
                order_number="DEMO-001",
                customer_name="Rahul",
                product_name="Wireless Headphones",
                amount=4999.0
            ),

            Order(
                order_number="DEMO-002",
                customer_name="Priya",
                product_name="Smart Watch",
                amount=2499.0
            ),

            Order(
                order_number="DEMO-003",
                customer_name="Amit",
                product_name="Bluetooth Speaker",
                amount=1999.0
            ),

            Order(
                order_number="DEMO-004",
                customer_name="Sneha",
                product_name="Laptop Stand",
                amount=999.0
            ),

            Order(
                order_number="DEMO-005",
                customer_name="Vikram",
                product_name="USB-C Hub",
                amount=1499.0
            )
        ]

        for order in demo_orders:
            db.add(order)

        db.commit()

        print("Created demo orders for first-time setup")

    db.close()

    yield


# ============================================================
# FASTAPI APP
# ============================================================

app = FastAPI(
    title="FulfillSafe API",
    version="2.0.0",
    lifespan=lifespan
)


# ============================================================
# CORS
# ============================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================
# UPLOAD DIRECTORY
# ============================================================

UPLOAD_DIR = "uploads"

os.makedirs(
    UPLOAD_DIR,
    exist_ok=True
)


# ============================================================
# SERVICES
# ============================================================

verification_engine = VerificationEngine()

ai_service = AIService()


# ============================================================
# RAZORPAY OAUTH CONFIGURATION
# ============================================================

RAZORPAY_OAUTH_CLIENT_ID = os.getenv(
    "RAZORPAY_OAUTH_CLIENT_ID"
)

RAZORPAY_OAUTH_CLIENT_SECRET = os.getenv(
    "RAZORPAY_OAUTH_CLIENT_SECRET"
)

RAZORPAY_OAUTH_REDIRECT_URI = os.getenv(
    "RAZORPAY_OAUTH_REDIRECT_URI",
    "http://localhost:8000/razorpay/oauth/callback"
)

RAZORPAY_AUTHORIZE_URL = (
    "https://auth.razorpay.com/authorize"
)

RAZORPAY_TOKEN_URL = (
    "https://auth.razorpay.com/token"
)


# ============================================================
# TEMPORARY DEMO MERCHANT
# ============================================================
#
# Until real authentication is implemented, we use one
# development merchant ID.
#
# Later this will come from the logged-in merchant.
#

DEMO_MERCHANT_ID = "demo_merchant_001"


# ============================================================
# ROOT
# ============================================================

@app.get("/")
async def root():

    return {
        "message": "FulfillSafe API - Verify before you fulfill",
        "version": "2.0.0"
    }


# ============================================================
# RAZORPAY OAUTH - CONNECT
# ============================================================

@app.get("/razorpay/connect")
async def connect_razorpay():

    """
    Start Razorpay OAuth authorization.

    The merchant is redirected to Razorpay where they
    authorize FulfillSafe.

    The merchant's Razorpay API key/secret is NOT collected.
    """

    if not RAZORPAY_OAUTH_CLIENT_ID:

        raise HTTPException(
            status_code=503,
            detail=(
                "Razorpay OAuth is not configured yet. "
                "Add RAZORPAY_OAUTH_CLIENT_ID to .env"
            )
        )

    # Generate CSRF protection state.
    state = secrets.token_urlsafe(32)

    # For the current development version we keep the state
    # in an environment-independent in-memory variable.
    #
    # This should later be replaced with a session-backed
    # state when merchant authentication is added.
    app.state.oauth_state = state

    params = {
        "response_type": "code",
        "client_id": RAZORPAY_OAUTH_CLIENT_ID,
        "redirect_uri": RAZORPAY_OAUTH_REDIRECT_URI,
        "state": state
    }

    authorization_url = (
        f"{RAZORPAY_AUTHORIZE_URL}"
        f"?{urlencode(params)}"
    )

    return {
        "authorization_url": authorization_url
    }


# ============================================================
# RAZORPAY OAUTH - CALLBACK
# ============================================================

@app.get("/razorpay/oauth/callback")
async def razorpay_oauth_callback(
    code: Optional[str] = None,
    state: Optional[str] = None,
    error: Optional[str] = None,
    db: Session = Depends(get_db)
):

    """
    Razorpay redirects the merchant here after authorization.
    """

    if error:

        raise HTTPException(
            status_code=400,
            detail=f"Razorpay authorization failed: {error}"
        )

    if not code:

        raise HTTPException(
            status_code=400,
            detail="Authorization code was not provided"
        )

    expected_state = getattr(
        app.state,
        "oauth_state",
        None
    )

    if expected_state and state != expected_state:

        raise HTTPException(
            status_code=400,
            detail="Invalid OAuth state"
        )

    if not RAZORPAY_OAUTH_CLIENT_ID:

        raise HTTPException(
            status_code=503,
            detail="Razorpay OAuth client ID is not configured"
        )

    if not RAZORPAY_OAUTH_CLIENT_SECRET:

        raise HTTPException(
            status_code=503,
            detail="Razorpay OAuth client secret is not configured"
        )

    # --------------------------------------------------------
    # Exchange authorization code for access token
    # --------------------------------------------------------

    token_data = {
        "grant_type": "authorization_code",
        "code": code,
        "redirect_uri": RAZORPAY_OAUTH_REDIRECT_URI
    }

    try:

        async with httpx.AsyncClient() as client:

            response = await client.post(

                RAZORPAY_TOKEN_URL,

                data=token_data,

                auth=(
                    RAZORPAY_OAUTH_CLIENT_ID,
                    RAZORPAY_OAUTH_CLIENT_SECRET
                ),

                timeout=30
            )

            if response.status_code >= 400:

                raise HTTPException(
                    status_code=502,
                    detail=(
                        "Razorpay OAuth token exchange failed: "
                        f"{response.text}"
                    )
                )

            token_response = response.json()

    except HTTPException:
        raise

    except Exception as e:

        raise HTTPException(
            status_code=502,
            detail=f"Could not connect to Razorpay: {str(e)}"
        )

    # --------------------------------------------------------
    # Extract OAuth information
    # --------------------------------------------------------

    access_token = token_response.get(
        "access_token"
    )

    refresh_token = token_response.get(
        "refresh_token"
    )

    razorpay_account_id = token_response.get(
        "razorpay_account_id"
    )

    if not access_token:

        raise HTTPException(
            status_code=502,
            detail=(
                "Razorpay did not return an access token"
            )
        )

    # --------------------------------------------------------
    # Save merchant connection
    # --------------------------------------------------------

    connection = (
        db.query(
            MerchantRazorpayConnection
        )
        .filter(
            MerchantRazorpayConnection.merchant_id
            == DEMO_MERCHANT_ID
        )
        .first()
    )

    if connection:

        connection.access_token = access_token

        connection.refresh_token = refresh_token

        connection.razorpay_account_id = (
            razorpay_account_id
        )

        connection.connected = True

        connection.updated_at = datetime.utcnow()

    else:

        connection = MerchantRazorpayConnection(

            merchant_id=DEMO_MERCHANT_ID,

            razorpay_account_id=(
                razorpay_account_id
            ),

            access_token=access_token,

            refresh_token=refresh_token,

            connected=True
        )

        db.add(connection)

    db.commit()

    # Remove stored state after successful callback.
    app.state.oauth_state = None

    return {
        "message": "Razorpay account connected successfully",
        "connected": True,
        "razorpay_account_id": razorpay_account_id
    }


# ============================================================
# RAZORPAY CONNECTION STATUS
# ============================================================

@app.get("/razorpay/status")
async def razorpay_status(
    db: Session = Depends(get_db)
):

    connection = (
        db.query(
            MerchantRazorpayConnection
        )
        .filter(
            MerchantRazorpayConnection.merchant_id
            == DEMO_MERCHANT_ID
        )
        .first()
    )

    if not connection:

        return {
            "connected": False,
            "razorpay_account_id": None
        }

    return {
        "connected": bool(
            connection.connected
        ),
        "razorpay_account_id": (
            connection.razorpay_account_id
        )
    }


# ============================================================
# RAZORPAY DISCONNECT
# ============================================================

@app.delete("/razorpay/disconnect")
async def disconnect_razorpay(
    db: Session = Depends(get_db)
):

    connection = (
        db.query(
            MerchantRazorpayConnection
        )
        .filter(
            MerchantRazorpayConnection.merchant_id
            == DEMO_MERCHANT_ID
        )
        .first()
    )

    if not connection:

        return {
            "connected": False,
            "message": "No Razorpay account connected"
        }

    connection.access_token = None

    connection.refresh_token = None

    connection.razorpay_account_id = None

    connection.connected = False

    connection.updated_at = datetime.utcnow()

    db.commit()

    return {
        "connected": False,
        "message": "Razorpay account disconnected"
    }


# ============================================================
# CREATE ORDER
# ============================================================
#
# KEPT FOR COMPATIBILITY WITH THE EXISTING PROJECT.
#
# This is NO LONGER part of the new FulfillSafe verification
# flow.
#
# The frontend should eventually stop calling this endpoint.
#

@app.post("/orders")
async def create_order(
    order_number: str = Form(...),
    customer_name: str = Form(...),
    product_name: str = Form(...),
    amount: float = Form(...),
    currency: str = Form("INR"),
    db: Session = Depends(get_db)
):

    existing_order = (
        db.query(Order)
        .filter(
            Order.order_number == order_number
        )
        .first()
    )

    if existing_order:

        raise HTTPException(
            status_code=400,
            detail="Order number already exists"
        )

    payment_service = get_payment_service(
        use_mock=False
    )

    razorpay_order = await payment_service.create_order(
        amount=amount,
        currency=currency,
        receipt=order_number
    )

    if not razorpay_order:

        raise HTTPException(
            status_code=502,
            detail=(
                "Could not create Razorpay order. "
                "Check Razorpay credentials and try again."
            )
        )

    new_order = Order(

        order_number=order_number,

        customer_name=customer_name,

        product_name=product_name,

        amount=amount,

        currency=currency,

        razorpay_order_id=(
            razorpay_order.get("id")
        ),

        payment_id=None,

        payment_status=None,

        status="pending"
    )

    db.add(new_order)

    db.commit()

    db.refresh(new_order)

    return {

        "id": new_order.id,

        "order_number":
            new_order.order_number,

        "customer_name":
            new_order.customer_name,

        "product_name":
            new_order.product_name,

        "amount":
            new_order.amount,

        "currency":
            new_order.currency,

        "status":
            new_order.status,

        "razorpay_order_id":
            new_order.razorpay_order_id,

        "payment_id":
            new_order.payment_id,

        "payment_status":
            new_order.payment_status,

        "razorpay_data_source":
            razorpay_order.get(
                "data_source",
                "unknown"
            ),

        "created_at":
            (
                new_order.created_at.isoformat()
                if new_order.created_at
                else None
            )
    }


# ============================================================
# GET ALL ORDERS
# ============================================================

@app.get("/orders")
async def get_orders(
    db: Session = Depends(get_db)
):

    orders = (
        db.query(Order)
        .order_by(Order.id.desc())
        .all()
    )

    return [

        {
            "id": order.id,

            "order_number":
                order.order_number,

            "customer_name":
                order.customer_name,

            "product_name":
                order.product_name,

            "amount":
                order.amount,

            "currency":
                order.currency,

            "status":
                order.status,

            "razorpay_order_id":
                order.razorpay_order_id,

            "payment_id":
                order.payment_id,

            "payment_status":
                order.payment_status,

            "created_at":
                (
                    order.created_at.isoformat()
                    if order.created_at
                    else None
                )
        }

        for order in orders
    ]


# ============================================================
# GET SINGLE ORDER
# ============================================================

@app.get("/orders/{order_id}")
async def get_order(
    order_id: int,
    db: Session = Depends(get_db)
):

    order = (
        db.query(Order)
        .filter(Order.id == order_id)
        .first()
    )

    if not order:

        raise HTTPException(
            status_code=404,
            detail="Order not found"
        )

    return {

        "id": order.id,

        "order_number":
            order.order_number,

        "customer_name":
            order.customer_name,

        "product_name":
            order.product_name,

        "amount":
            order.amount,

        "currency":
            order.currency,

        "status":
            order.status,

        "razorpay_order_id":
            order.razorpay_order_id,

        "payment_id":
            order.payment_id,

        "payment_status":
            order.payment_status,

        "created_at":
            (
                order.created_at.isoformat()
                if order.created_at
                else None
            )
    }


# ============================================================
# DELETE ORDER
# ============================================================

@app.delete("/orders/{order_id}")
async def delete_order(
    order_id: int,
    db: Session = Depends(get_db)
):

    order = (
        db.query(Order)
        .filter(Order.id == order_id)
        .first()
    )

    if not order:

        raise HTTPException(
            status_code=404,
            detail="Order not found"
        )

    db.delete(order)

    db.commit()

    return {
        "message":
            "Order deleted successfully"
    }


# ============================================================
# VERIFY PAYMENT
# ============================================================

@app.post("/verify")
async def verify_payment(
    order_id: Optional[int] = Form(None),
    screenshot: UploadFile = File(...),
    use_mock_payment: bool = Form(False),
    use_mock_ocr: bool = Form(False),
    demo_case: Optional[str] = Form(None),
    db: Session = Depends(get_db)
):

    """
    Verify a customer payment screenshot.

    New production flow:

        Screenshot
            ↓
        OCR extraction
            ↓
        Merchant Razorpay account
            ↓
        Payment lookup
            ↓
        Verification
            ↓
        AI explanation

    order_id is optional and retained only for backwards
    compatibility with the existing application.
    """

    # --------------------------------------------------------
    # 1. Optional old order lookup
    # --------------------------------------------------------

    order = None

    if order_id:

        order = (
            db.query(Order)
            .filter(Order.id == order_id)
            .first()
        )

        if not order:

            raise HTTPException(
                status_code=404,
                detail="Order not found"
            )

    # --------------------------------------------------------
    # 2. Save screenshot
    # --------------------------------------------------------

    timestamp = datetime.now().strftime(
        "%Y%m%d_%H%M%S"
    )

    order_prefix = (
        order.order_number
        if order
        else "screenshot"
    )

    original_filename = (
        screenshot.filename
        or "payment.png"
    )

    filename = (
        f"{order_prefix}_"
        f"{timestamp}_"
        f"{original_filename}"
    )

    filepath = os.path.join(
        UPLOAD_DIR,
        filename
    )

    with open(
        filepath,
        "wb"
    ) as buffer:

        shutil.copyfileobj(
            screenshot.file,
            buffer
        )

    # --------------------------------------------------------
    # 3. OCR
    # --------------------------------------------------------

    if use_mock_ocr:

        ocr_service = MockOCRService()

        extracted_data = (
            ocr_service.extract_payment_info(
                filepath,
                demo_case
            )
        )

    else:

        ocr_service = OCRService()

        extracted_data = (
            ocr_service.extract_payment_info(
                filepath
            )
        )

    # --------------------------------------------------------
    # 4. Get the merchant's connected Razorpay account
    # --------------------------------------------------------
    #
    # New production flow:
    #
    # Screenshot
    #     ↓
    # OCR
    #     ↓
    # Connected merchant
    #     ↓
    # OAuth access token
    #     ↓
    # Merchant's Razorpay payments
    #
    # order_id is NOT required for the new flow.
    #

    merchant_connection = (
        db.query(
            MerchantRazorpayConnection
        )
        .filter(
            MerchantRazorpayConnection.merchant_id
            == DEMO_MERCHANT_ID
        )
        .first()
    )

    if use_mock_payment:
        # Demo/test mode intentionally uses mock payments.
        payment_service = get_payment_service(
            use_mock=True
        )

    else:
        if not merchant_connection:
            raise HTTPException(
                status_code=400,
                detail=(
                    "Razorpay account is not connected. "
                    "Please connect your Razorpay merchant account first."
                )
            )

        if not merchant_connection.connected:
            raise HTTPException(
                status_code=400,
                detail=(
                    "Razorpay account is not connected. "
                    "Please connect your Razorpay merchant account first."
                )
            )

        if not merchant_connection.access_token:
            raise HTTPException(
                status_code=400,
                detail=(
                    "Razorpay OAuth access token is missing. "
                    "Please reconnect your Razorpay account."
                )
            )

        # IMPORTANT:
        # Use the access token belonging to THIS merchant.
        payment_service = get_payment_service(
            use_mock=False,
            access_token=merchant_connection.access_token
        )

    transaction_id = extracted_data.get(
        "transaction_id"
    )

    extracted_amount = extracted_data.get(
        "amount"
    )

    razorpay_payment = None

    data_source = "unknown"

    search_performed = False

    if transaction_id:

        razorpay_payment = (
            await payment_service.get_payment(
                transaction_id
            )
        )

        if razorpay_payment:

            data_source = (
                razorpay_payment.get(
                    "data_source",
                    "unknown"
                )
            )

        elif not use_mock_payment:

            data_source = (
                "razorpay_test_api_not_found"
            )

        else:

            data_source = "mock_data"

    # --------------------------------------------------------
    # 5. Search by amount if payment ID not found
    # --------------------------------------------------------

    if (
        not razorpay_payment
        and extracted_amount
    ):

        search_performed = True

        matching_payments = (
            await payment_service.search_payments(
                extracted_amount,
                count=5
            )
        )

        if matching_payments:

            razorpay_payment = (
                matching_payments[0]
            )

            data_source = (
                razorpay_payment.get(
                    "data_source",
                    "razorpay_search"
                )
            )

            razorpay_payment[
                "search_match"
            ] = True

    # --------------------------------------------------------
    # 6. Verification engine
    # --------------------------------------------------------

    verification_result = (
        verification_engine.verify_payment(

            order_amount=(
                order.amount
                if order
                else None
            ),

            extracted_data=extracted_data,

            razorpay_payment=razorpay_payment
        )
    )

    # --------------------------------------------------------
    # 7. AI explanation
    # --------------------------------------------------------

    ai_explanation, ai_data_source = (
        await ai_service.generate_explanation(
            verification_result
        )
    )

    # --------------------------------------------------------
    # 8. Save verification
    # --------------------------------------------------------

    verification = Verification(

        order_id=(
            order.id
            if order
            else None
        ),

        order_number=(
            order.order_number
            if order
            else None
        ),

        customer_name=(
            order.customer_name
            if order
            else None
        ),

        screenshot_path=filepath,

        extracted_amount=(
            extracted_data.get("amount")
        ),

        extracted_transaction_id=(
            extracted_data.get(
                "transaction_id"
            )
        ),

        extracted_status=(
            extracted_data.get("status")
        ),

        extracted_date=(
            extracted_data.get("date")
        ),

        extracted_currency=(
            extracted_data.get("currency")
        ),

        razorpay_amount=(
            razorpay_payment.get("amount") / 100
            if razorpay_payment
            else None
        ),

        razorpay_transaction_id=(
            razorpay_payment.get("id")
            if razorpay_payment
            else None
        ),

        razorpay_status=(
            razorpay_payment.get("status")
            if razorpay_payment
            else None
        ),

        razorpay_payment_created_at=(
            str(
                razorpay_payment.get(
                    "created_at"
                )
            )
            if razorpay_payment
            else None
        ),

        razorpay_data_source=data_source,

        decision=(
            verification_result[
                "decision"
            ]
        ),

        verification_status=(
            verification_result[
                "verification_status"
            ]
        ),

        amount_match=(
            verification_result[
                "evidence"
            ].get("amount_match")
        ),

        transaction_id_match=(
            verification_result[
                "evidence"
            ].get("transaction_id_match")
        ),

        status_match=(
            verification_result[
                "evidence"
            ].get("status_match")
        ),

        transaction_exists=(
            verification_result[
                "evidence"
            ].get("transaction_exists")
        ),

        ai_explanation=ai_explanation
    )

    db.add(verification)

    db.commit()

    db.refresh(verification)

    # --------------------------------------------------------
    # 9. Return result
    # --------------------------------------------------------

    return {

        "verification_id":
            verification.id,

        "order": {

            "id":
                order.id
                if order
                else None,

            "order_number":
                order.order_number
                if order
                else None,

            "customer_name":
                order.customer_name
                if order
                else None,

            "product_name":
                order.product_name
                if order
                else None,

            "amount":
                order.amount
                if order
                else None,

            "currency":
                order.currency
                if order
                else None

        } if order else None,

        "extracted_data":
            extracted_data,

        "razorpay_payment":
            razorpay_payment,

        "verification_result":
            verification_result,

        "ai_explanation":
            ai_explanation,

        "data_source":
            data_source,

        "ai_data_source":
            ai_data_source,

        "search_performed":
            search_performed
    }


# ============================================================
# GET VERIFICATIONS
# ============================================================

@app.get("/verifications")
async def get_verifications(
    db: Session = Depends(get_db)
):

    verifications = (
        db.query(Verification)
        .order_by(
            Verification.created_at.desc()
        )
        .all()
    )

    return [

        {

            "id": v.id,

            "order_number":
                v.order_number,

            "customer_name":
                v.customer_name,

            "extracted_amount":
                v.extracted_amount,

            "extracted_transaction_id":
                v.extracted_transaction_id,

            "extracted_status":
                v.extracted_status,

            "razorpay_amount":
                v.razorpay_amount,

            "razorpay_transaction_id":
                v.razorpay_transaction_id,

            "razorpay_status":
                v.razorpay_status,

            "razorpay_data_source":
                v.razorpay_data_source,

            "decision":
                v.decision,

            "verification_status":
                v.verification_status,

            "amount_match":
                v.amount_match,

            "transaction_id_match":
                v.transaction_id_match,

            "status_match":
                v.status_match,

            "transaction_exists":
                v.transaction_exists,

            "ai_explanation":
                v.ai_explanation,

            "created_at":
                (
                    v.created_at.isoformat()
                    if v.created_at
                    else None
                )
        }

        for v in verifications
    ]


# ============================================================
# OLD RAZORPAY CONFIGURATION
# ============================================================
#
# KEPT TEMPORARILY FOR BACKWARD COMPATIBILITY.
#
# The NEW product should NOT use this.
# We will remove the frontend dependency on these endpoints
# when we update the React application.
#

@app.post("/config/razorpay")
async def configure_razorpay(
    key_id: str = Form(...),
    key_secret: str = Form(...),
    db: Session = Depends(get_db)
):

    from dotenv import set_key

    env_path = ".env"

    set_key(
        env_path,
        "RAZORPAY_KEY_ID",
        key_id
    )

    set_key(
        env_path,
        "RAZORPAY_KEY_SECRET",
        key_secret
    )

    load_dotenv(
        override=True
    )

    return {

        "message":
            "Razorpay credentials configured successfully",

        "key_id":
            key_id[:8] + "..."
            if len(key_id) > 8
            else key_id
    }


@app.get("/config/razorpay")
async def get_razorpay_config():

    key_id = os.getenv(
        "RAZORPAY_KEY_ID"
    )

    return {

        "configured":
            bool(key_id),

        "key_id":
            (
                key_id[:8] + "..."
                if key_id
                and len(key_id) > 8
                else key_id
                if key_id
                else None
            )
    }


# ============================================================
# DEMO CASES
# ============================================================

@app.get("/demo/cases")
async def get_demo_cases():

    return {

        "cases": [

            {

                "id": "case1",

                "name":
                    "Valid Payment",

                "description":
                    "Screenshot matches Razorpay transaction perfectly",

                "expected_decision":
                    "RELEASE",

                "extracted_data": {

                    "amount":
                        4999.0,

                    "transaction_id":
                        "pay_DEMO001",

                    "status":
                        "success"
                },

                "razorpay_data": {

                    "amount":
                        4999.0,

                    "transaction_id":
                        "pay_DEMO001",

                    "status":
                        "captured"
                }
            },

            {

                "id": "case2",

                "name":
                    "Payment Failed",

                "description":
                    "Screenshot shows success but Razorpay shows failed",

                "expected_decision":
                    "HOLD",

                "extracted_data": {

                    "amount":
                        4999.0,

                    "transaction_id":
                        "pay_DEMO002",

                    "status":
                        "success"
                },

                "razorpay_data": {

                    "amount":
                        4999.0,

                    "transaction_id":
                        "pay_DEMO002",

                    "status":
                        "failed"
                }
            },

            {

                "id": "case3",

                "name":
                    "Amount Mismatch",

                "description":
                    "Screenshot amount doesn't match Razorpay amount",

                "expected_decision":
                    "HOLD",

                "extracted_data": {

                    "amount":
                        4999.0,

                    "transaction_id":
                        "pay_DEMO003",

                    "status":
                        "success"
                },

                "razorpay_data": {

                    "amount":
                        999.0,

                    "transaction_id":
                        "pay_DEMO003",

                    "status":
                        "captured"
                }
            },

            {

                "id": "case4",

                "name":
                    "Transaction Not Found",

                "description":
                    "Transaction ID doesn't exist in Razorpay",

                "expected_decision":
                    "REVIEW",

                "extracted_data": {

                    "amount":
                        2499.0,

                    "transaction_id":
                        "pay_FAKE999",

                    "status":
                        "success"
                },

                "razorpay_data":
                    None
            },

            {

                "id": "case5",

                "name":
                    "Payment Not Completed",

                "description":
                    "Payment is authorized but not captured",

                "expected_decision":
                    "WAIT",

                "extracted_data": {

                    "amount":
                        1999.0,

                    "transaction_id":
                        "pay_DEMO005",

                    "status":
                        "success"
                },

                "razorpay_data": {

                    "amount":
                        1999.0,

                    "transaction_id":
                        "pay_DEMO005",

                    "status":
                        "authorized"
                }
            }
        ]
    }


# ============================================================
# DASHBOARD METRICS
# ============================================================

@app.get("/dashboard/metrics")
async def get_dashboard_metrics(
    db: Session = Depends(get_db)
):

    verifications = (
        db.query(Verification)
        .all()
    )

    total = len(
        verifications
    )

    verified = len([
        v
        for v in verifications
        if v.decision == "RELEASE"
    ])

    flagged = len([
        v
        for v in verifications
        if v.decision == "HOLD"
    ])

    pending = len([
        v
        for v in verifications
        if v.decision == "WAIT"
    ])

    review = len([
        v
        for v in verifications
        if v.decision == "REVIEW"
    ])

    verified_amount = sum([

        v.extracted_amount or 0

        for v in verifications

        if v.decision == "RELEASE"

    ])

    at_risk_amount = sum([

        v.extracted_amount or 0

        for v in verifications

        if v.decision == "HOLD"

    ])

    return {

        "total_verifications":
            total,

        "verified_payments":
            verified,

        "flagged_payments":
            flagged,

        "pending_payments":
            pending,

        "review_payments":
            review,

        "amount_verified":
            verified_amount,

        "amount_at_risk":
            at_risk_amount
    }


# ============================================================
# RUN DIRECTLY
# ============================================================

if __name__ == "__main__":

    import uvicorn

    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8000
    )