from abc import ABC, abstractmethod
from typing import Optional, Dict, Any
import os

import httpx
from dotenv import load_dotenv

load_dotenv()


# ============================================================
# BASE PAYMENT SERVICE
# ============================================================

class PaymentService(ABC):

    @abstractmethod
    async def get_payment(
        self,
        transaction_id: str
    ) -> Optional[Dict[str, Any]]:
        pass

    @abstractmethod
    async def search_payments(
        self,
        amount: float,
        count: int = 10
    ) -> list:
        pass

    @abstractmethod
    async def create_order(
        self,
        amount: float,
        currency: str,
        receipt: str
    ) -> Optional[Dict[str, Any]]:
        pass


# ============================================================
# MOCK PAYMENT SERVICE
# ============================================================

class MockPaymentService(PaymentService):
    """
    Mock payment service used for Demo Mode.

    This is kept so your existing demo cases continue to work.
    """

    def __init__(self):

        self.payments = {

            "pay_DEMO001": {
                "id": "pay_DEMO001",
                "amount": 499900,
                "currency": "INR",
                "status": "captured",
                "created_at": 1693200000,
                "data_source": "mock_data"
            },

            "pay_DEMO002": {
                "id": "pay_DEMO002",
                "amount": 499900,
                "currency": "INR",
                "status": "failed",
                "created_at": 1693200000,
                "data_source": "mock_data"
            },

            "pay_DEMO003": {
                "id": "pay_DEMO003",
                "amount": 99900,
                "currency": "INR",
                "status": "captured",
                "created_at": 1693200000,
                "data_source": "mock_data"
            },

            "pay_DEMO005": {
                "id": "pay_DEMO005",
                "amount": 199900,
                "currency": "INR",
                "status": "authorized",
                "created_at": 1693200000,
                "data_source": "mock_data"
            }
        }

    async def get_payment(
        self,
        transaction_id: str
    ) -> Optional[Dict[str, Any]]:

        return self.payments.get(transaction_id)

    async def search_payments(
        self,
        amount: float,
        count: int = 10
    ) -> list:

        amount_paise = int(amount * 100)

        matches = []

        for payment in self.payments.values():

            if payment["amount"] == amount_paise:
                matches.append(payment)

        return matches[:count]

    async def create_order(
        self,
        amount: float,
        currency: str,
        receipt: str
    ) -> Optional[Dict[str, Any]]:

        return {
            "id": f"order_DEMO_{receipt}",
            "amount": int(amount * 100),
            "currency": currency,
            "receipt": receipt,
            "status": "created",
            "data_source": "mock_data"
        }


# ============================================================
# RAZORPAY OAUTH PAYMENT SERVICE
# ============================================================

class RazorpayOAuthPaymentService(PaymentService):
    """
    Razorpay payment service using the merchant's OAuth
    access token.

    IMPORTANT:

    The merchant does NOT provide:

        RAZORPAY_KEY_ID
        RAZORPAY_KEY_SECRET

    Instead, FulfillSafe uses the OAuth access token obtained
    when the merchant connects their Razorpay account.
    """

    BASE_URL = "https://api.razorpay.com/v1"

    def __init__(
        self,
        access_token: str
    ):

        self.access_token = access_token

    def _headers(self) -> Dict[str, str]:

        return {
            "Authorization":
                f"Bearer {self.access_token}",

            "Content-Type":
                "application/json"
        }

    # --------------------------------------------------------
    # GET PAYMENT BY TRANSACTION ID
    # --------------------------------------------------------

    async def get_payment(
        self,
        transaction_id: str
    ) -> Optional[Dict[str, Any]]:

        if not transaction_id:
            return None

        url = (
            f"{self.BASE_URL}/payments/"
            f"{transaction_id}"
        )

        try:

            async with httpx.AsyncClient() as client:

                response = await client.get(
                    url,
                    headers=self._headers(),
                    timeout=30
                )

            if response.status_code == 404:

                return None

            if response.status_code >= 400:

                print(
                    "Razorpay payment request failed:",
                    response.status_code,
                    response.text
                )

                return None

            payment = response.json()

            return self._normalize_payment(
                payment
            )

        except Exception as e:

            print(
                "Error fetching Razorpay payment:",
                e
            )

            return None

    # --------------------------------------------------------
    # SEARCH PAYMENTS
    # --------------------------------------------------------

    async def search_payments(
        self,
        amount: float,
        count: int = 10
    ) -> list:

        """
        Search recent payments in the merchant's
        Razorpay account and filter by amount.

        Razorpay stores amounts in paise.
        """

        target_amount = int(
            round(amount * 100)
        )

        url = (
            f"{self.BASE_URL}/payments"
        )

        params = {
            "count": min(count, 100)
        }

        try:

            async with httpx.AsyncClient() as client:

                response = await client.get(

                    url,

                    headers=self._headers(),

                    params=params,

                    timeout=30
                )

            if response.status_code >= 400:

                print(
                    "Razorpay payment search failed:",
                    response.status_code,
                    response.text
                )

                return []

            data = response.json()

            items = data.get(
                "items",
                []
            )

            matches = []

            for payment in items:

                if payment.get(
                    "amount"
                ) == target_amount:

                    normalized = (
                        self._normalize_payment(
                            payment
                        )
                    )

                    normalized[
                        "search_match"
                    ] = True

                    matches.append(
                        normalized
                    )

            return matches

        except Exception as e:

            print(
                "Error searching Razorpay payments:",
                e
            )

            return []

    # --------------------------------------------------------
    # CREATE ORDER
    # --------------------------------------------------------

    async def create_order(
        self,
        amount: float,
        currency: str,
        receipt: str
    ) -> Optional[Dict[str, Any]]:

        """
        Kept only for backward compatibility.

        The new FulfillSafe flow does NOT require merchants
        to create an order inside FulfillSafe.
        """

        url = (
            f"{self.BASE_URL}/orders"
        )

        payload = {
            "amount": int(
                round(amount * 100)
            ),
            "currency": currency,
            "receipt": receipt
        }

        try:

            async with httpx.AsyncClient() as client:

                response = await client.post(

                    url,

                    headers=self._headers(),

                    json=payload,

                    timeout=30
                )

            if response.status_code >= 400:

                print(
                    "Razorpay order creation failed:",
                    response.status_code,
                    response.text
                )

                return None

            order = response.json()

            return {
                "id":
                    order.get("id"),

                "amount":
                    order.get("amount"),

                "currency":
                    order.get("currency"),

                "receipt":
                    order.get("receipt"),

                "status":
                    order.get("status"),

                "data_source":
                    "razorpay_oauth_api"
            }

        except Exception as e:

            print(
                "Error creating Razorpay order:",
                e
            )

            return None

    # --------------------------------------------------------
    # NORMALIZE PAYMENT
    # --------------------------------------------------------

    def _normalize_payment(
        self,
        payment: Dict[str, Any]
    ) -> Dict[str, Any]:

        return {

            "id":
                payment.get("id"),

            "amount":
                payment.get("amount"),

            "currency":
                payment.get("currency"),

            "status":
                payment.get("status"),

            "created_at":
                payment.get("created_at"),

            "order_id":
                payment.get("order_id"),

            "method":
                payment.get("method"),

            "email":
                payment.get("email"),

            "contact":
                payment.get("contact"),

            "description":
                payment.get("description"),

            "data_source":
                "razorpay_oauth_api"
        }


# ============================================================
# OLD KEY/SECRET SERVICE
# ============================================================

class RazorpayKeyPaymentService(PaymentService):
    """
    Legacy Razorpay service.

    Kept temporarily so the existing project doesn't break.

    The new merchant flow should use
    RazorpayOAuthPaymentService instead.
    """

    def __init__(
        self,
        key_id: str,
        key_secret: str
    ):

        self.key_id = key_id
        self.key_secret = key_secret

    async def get_payment(
        self,
        transaction_id: str
    ) -> Optional[Dict[str, Any]]:

        try:

            import razorpay

            client = razorpay.Client(
                auth=(
                    self.key_id,
                    self.key_secret
                )
            )

            payment = client.payment.fetch(
                transaction_id
            )

            return {
                "id":
                    payment.get("id"),

                "amount":
                    payment.get("amount"),

                "currency":
                    payment.get("currency"),

                "status":
                    payment.get("status"),

                "created_at":
                    payment.get("created_at"),

                "order_id":
                    payment.get("order_id"),

                "data_source":
                    "razorpay_test_api"
            }

        except Exception as e:

            print(
                "Error fetching payment from Razorpay:",
                e
            )

            return None

    async def search_payments(
        self,
        amount: float,
        count: int = 10
    ) -> list:

        try:

            import razorpay

            client = razorpay.Client(
                auth=(
                    self.key_id,
                    self.key_secret
                )
            )

            payments = client.payment.all({
                "count": min(count, 100)
            })

            target_amount = int(
                round(amount * 100)
            )

            matches = []

            for payment in payments.get(
                "items",
                []
            ):

                if payment.get(
                    "amount"
                ) == target_amount:

                    matches.append({
                        "id":
                            payment.get("id"),

                        "amount":
                            payment.get("amount"),

                        "currency":
                            payment.get("currency"),

                        "status":
                            payment.get("status"),

                        "created_at":
                            payment.get("created_at"),

                        "order_id":
                            payment.get("order_id"),

                        "data_source":
                            "razorpay_test_api"
                    })

            return matches

        except Exception as e:

            print(
                "Error searching Razorpay payments:",
                e
            )

            return []

    async def create_order(
        self,
        amount: float,
        currency: str,
        receipt: str
    ) -> Optional[Dict[str, Any]]:

        try:

            import razorpay

            client = razorpay.Client(
                auth=(
                    self.key_id,
                    self.key_secret
                )
            )

            order = client.order.create({

                "amount":
                    int(amount * 100),

                "currency":
                    currency,

                "receipt":
                    receipt
            })

            return {

                "id":
                    order.get("id"),

                "amount":
                    order.get("amount"),

                "currency":
                    order.get("currency"),

                "receipt":
                    order.get("receipt"),

                "status":
                    order.get("status"),

                "data_source":
                    "razorpay_test_api"
            }

        except Exception as e:

            print(
                "Error creating Razorpay order:",
                e
            )

            return None


# ============================================================
# GET PAYMENT SERVICE
# ============================================================

def get_payment_service(
    use_mock: bool = False,
    access_token: Optional[str] = None
) -> PaymentService:

    """
    Select the payment service.

    Priority:

    1. Explicit mock mode
    2. Merchant OAuth access token
    3. Legacy Key ID + Key Secret
    4. Mock fallback
    """

    # --------------------------------------------------------
    # DEMO MODE
    # --------------------------------------------------------

    if use_mock:

        return MockPaymentService()

    # --------------------------------------------------------
    # NEW FLOW: OAUTH
    # --------------------------------------------------------

    if access_token:

        return RazorpayOAuthPaymentService(
            access_token=access_token
        )

    # --------------------------------------------------------
    # LEGACY FLOW
    # --------------------------------------------------------

    key_id = os.getenv(
        "RAZORPAY_KEY_ID"
    )

    key_secret = os.getenv(
        "RAZORPAY_KEY_SECRET"
    )

    if key_id and key_secret:

        return RazorpayKeyPaymentService(
            key_id=key_id,
            key_secret=key_secret
        )

    # --------------------------------------------------------
    # FALLBACK
    # --------------------------------------------------------

    print(
        "Warning: No Razorpay OAuth connection or "
        "legacy credentials found. Using mock service."
    )

    return MockPaymentService()