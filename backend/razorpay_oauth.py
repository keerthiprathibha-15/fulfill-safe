import os
from urllib.parse import urlencode

import httpx
from dotenv import load_dotenv

load_dotenv()


class RazorpayOAuthService:

    def __init__(self):
        self.client_id = os.getenv(
            "RAZORPAY_OAUTH_CLIENT_ID"
        )

        self.client_secret = os.getenv(
            "RAZORPAY_OAUTH_CLIENT_SECRET"
        )

        self.redirect_uri = os.getenv(
            "RAZORPAY_OAUTH_REDIRECT_URI"
        )

        self.authorize_url = (
            "https://auth.razorpay.com/authorize"
        )

        self.token_url = (
            "https://auth.razorpay.com/token"
        )

    def get_authorization_url(self, state: str) -> str:

        params = {
            "response_type": "code",
            "client_id": self.client_id,
            "redirect_uri": self.redirect_uri,
            "state": state,
        }

        return (
            f"{self.authorize_url}?"
            f"{urlencode(params)}"
        )

    async def exchange_code_for_token(
        self,
        code: str
    ):

        data = {
            "grant_type": "authorization_code",
            "code": code,
            "redirect_uri": self.redirect_uri,
        }

        async with httpx.AsyncClient() as client:

            response = await client.post(
                self.token_url,
                data=data,
                auth=(
                    self.client_id,
                    self.client_secret
                ),
                timeout=30
            )

            response.raise_for_status()

            return response.json()