from typing import Dict, Any, Optional
from enum import Enum

class Decision(Enum):
    RELEASE = "RELEASE"
    HOLD = "HOLD"
    WAIT = "WAIT"
    REVIEW = "REVIEW"

class VerificationStatus(Enum):
    VERIFIED = "VERIFIED"
    NOT_VERIFIED = "NOT_VERIFIED"
    PENDING = "PENDING"
    MISMATCH = "MISMATCH"
    NOT_FOUND = "NOT_FOUND"

class VerificationEngine:
    """Deterministic verification engine - compares customer claim vs Razorpay transaction vs order"""
    
    def verify_payment(
        self,
        extracted_data: Dict[str, Any],
        razorpay_payment: Optional[Dict[str, Any]],
        order_amount: Optional[float] = None  # Made optional for screenshot-only verification
    ) -> Dict[str, Any]:
        """
        Verify payment using deterministic rules.
        
        Args:
            extracted_data: Payment info extracted from screenshot
            razorpay_payment: Actual payment data from Razorpay (or None if not found)
            order_amount: Optional order amount for additional validation
        
        Returns:
            Verification result with decision and evidence
        """
        # Extract data
        extracted_amount = extracted_data.get("amount")
        extracted_transaction_id = extracted_data.get("transaction_id")
        extracted_status = extracted_data.get("status")
        
        # Initialize result
        result = {
            "decision": None,
            "verification_status": None,
            "evidence": {
                "amount_match": None,
                "transaction_id_match": None,
                "status_match": None,
                "transaction_exists": razorpay_payment is not None
            },
            "details": {}
        }
        
        # CASE 4: Transaction doesn't exist
        if razorpay_payment is None:
            result["decision"] = Decision.REVIEW.value
            result["verification_status"] = VerificationStatus.NOT_FOUND.value
            result["details"]["reason"] = "Transaction not found in Razorpay"
            result["details"]["explanation"] = "The transaction ID from the screenshot does not match any payment in Razorpay. Please verify the transaction ID with the customer."
            return result
        
        # Extract Razorpay data
        razorpay_amount = razorpay_payment.get("amount", 0) / 100  # Convert from paise to rupees
        razorpay_transaction_id = razorpay_payment.get("id")
        razorpay_status = razorpay_payment.get("status")
        
        # Store for evidence
        result["details"]["extracted_amount"] = extracted_amount
        result["details"]["razorpay_amount"] = razorpay_amount
        result["details"]["extracted_transaction_id"] = extracted_transaction_id
        result["details"]["razorpay_transaction_id"] = razorpay_transaction_id
        result["details"]["extracted_status"] = extracted_status
        result["details"]["razorpay_status"] = razorpay_status
        
        # Compare transaction IDs
        transaction_id_match = (
            extracted_transaction_id is not None and
            extracted_transaction_id == razorpay_transaction_id
        )
        result["evidence"]["transaction_id_match"] = transaction_id_match
        
        # Compare amounts
        amount_match = (
            extracted_amount is not None and
            abs(extracted_amount - razorpay_amount) < 0.01  # Allow small floating point differences
        )
        result["evidence"]["amount_match"] = amount_match
        
        # Compare with order amount (if provided)
        if order_amount is not None:
            order_amount_match = (
                extracted_amount is not None and
                abs(extracted_amount - order_amount) < 0.01
            )
            result["evidence"]["order_amount_match"] = order_amount_match
        
        # Compare statuses
        status_match = self._compare_statuses(extracted_status, razorpay_status)
        result["evidence"]["status_match"] = status_match
        
        # CASE 5: Payment authorized but not captured (check this before status mismatch)
        if razorpay_status == "authorized":
            result["decision"] = Decision.WAIT.value
            result["verification_status"] = VerificationStatus.PENDING.value
            result["details"]["reason"] = "Payment not completed"
            result["details"]["explanation"] = "The payment is authorized but not yet captured. Wait for the payment to be completed before releasing the order."
            return result
        
        # CASE 3: Amount mismatch (screenshot vs Razorpay)
        if not amount_match:
            result["decision"] = Decision.HOLD.value
            result["verification_status"] = VerificationStatus.MISMATCH.value
            result["details"]["reason"] = "Amount mismatch"
            result["details"]["explanation"] = f"The amount in the screenshot (₹{extracted_amount}) does not match the actual Razorpay payment amount (₹{razorpay_amount}). Please verify the correct amount with the customer."
            return result
        
        # CASE 2: Payment status mismatch
        if not status_match:
            result["decision"] = Decision.HOLD.value
            result["verification_status"] = VerificationStatus.NOT_VERIFIED.value
            result["details"]["reason"] = "Payment status mismatch"
            result["details"]["explanation"] = f"The screenshot shows payment as '{extracted_status}' but the actual Razorpay payment status is '{razorpay_status}'."
            return result
        
        # CASE 1: Valid payment - all checks pass
        if transaction_id_match and amount_match and status_match:
            result["decision"] = Decision.RELEASE.value
            result["verification_status"] = VerificationStatus.VERIFIED.value
            result["details"]["reason"] = "Payment verified"
            result["details"]["explanation"] = "The payment screenshot matches the actual Razorpay transaction. The amount, transaction ID, and status all match."
            return result
        
        # Fallback: Manual review if something unexpected
        result["decision"] = Decision.REVIEW.value
        result["verification_status"] = VerificationStatus.MISMATCH.value
        result["details"]["reason"] = "Manual review required"
        result["details"]["explanation"] = "The payment could not be automatically verified. Please review manually."
        return result
    
    def _compare_statuses(self, extracted_status: Optional[str], razorpay_status: str) -> bool:
        """Compare extracted status with Razorpay status"""
        if extracted_status is None:
            return False
        
        # Normalize statuses
        extracted_normalized = extracted_status.lower().strip()
        razorpay_normalized = razorpay_status.lower().strip()
        
        # Map common status variations
        status_mapping = {
            "success": ["captured", "success"],
            "captured": ["captured", "success"],
            "failed": ["failed"],
            "pending": ["pending", "authorized"],
            "authorized": ["authorized", "pending"]
        }
        
        # Special case: success vs authorized should not match (will trigger WAIT decision)
        if extracted_normalized == "success" and razorpay_normalized == "authorized":
            return False
        
        # Check if statuses match
        for key, variations in status_mapping.items():
            if extracted_normalized == key and razorpay_normalized in variations:
                return True
            if razorpay_normalized == key and extracted_normalized in variations:
                return True
        
        # Direct comparison
        return extracted_normalized == razorpay_normalized
