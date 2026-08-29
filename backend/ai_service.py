from typing import Dict, Any, Optional
import os
from dotenv import load_dotenv

load_dotenv()

class AIService:
    """AI service for generating merchant-friendly explanations"""
    
    def __init__(self):
        self.api_key = os.getenv("OPENAI_API_KEY")
        self.use_mock = not self.api_key
        self.data_source = "rule_based" if self.use_mock else "openai_api"
    
    async def generate_explanation(self, verification_result: Dict[str, Any]) -> tuple[str, str]:
        """
        Generate a merchant-friendly explanation of the verification result.
        
        Args:
            verification_result: The verification result from the engine
        
        Returns:
            A tuple of (explanation, data_source)
        """
        # If no API key, use rule-based explanations
        if self.use_mock:
            return self._generate_rule_based_explanation(verification_result), self.data_source
        
        try:
            import openai
            client = openai.AsyncOpenAI(api_key=self.api_key)
            
            # Build prompt
            prompt = self._build_prompt(verification_result)
            
            response = await client.chat.completions.create(
                model="gpt-3.5-turbo",
                messages=[
                    {
                        "role": "system",
                        "content": "You are a helpful payment verification assistant for merchants. Explain payment verification results in clear, simple language. Never accuse customers of fraud or use terms like 'fake', 'fraudulent', 'scam'. Use terms like 'unverified', 'mismatch', 'pending', 'manual review'. AI should only explain the structured verification evidence and recommend the next merchant action. Never invent payment information. Keep explanations under 2 sentences."
                    },
                    {
                        "role": "user",
                        "content": prompt
                    }
                ],
                max_tokens=150,
                temperature=0.7
            )
            
            return response.choices[0].message.content.strip(), self.data_source
            
        except Exception as e:
            print(f"AI API Error: {e}")
            # Fall back to rule-based explanation
            return self._generate_rule_based_explanation(verification_result), "rule_based_fallback"
    
    def _build_prompt(self, verification_result: Dict[str, Any]) -> str:
        """Build prompt for AI explanation"""
        decision = verification_result.get("decision", "UNKNOWN")
        verification_status = verification_result.get("verification_status", "UNKNOWN")
        reason = verification_result.get("details", {}).get("reason", "")
        evidence = verification_result.get("evidence", {})
        details = verification_result.get("details", {})
        
        # Check if this was a search result
        is_search_result = details.get("search_match", False)
        
        prompt = f"""
Payment Verification Result:
- Decision: {decision}
- Status: {verification_status}
- Reason: {reason}
- Search Result: {"Yes - matched by amount" if is_search_result else "No - direct match"}

Evidence:
- Transaction ID match: {evidence.get('transaction_id_match')}
- Amount match: {evidence.get('amount_match')}
- Status match: {evidence.get('status_match')}
- Transaction exists: {evidence.get('transaction_exists')}

Details:
- Screenshot amount: INR {details.get('extracted_amount')}
- Actual amount: INR {details.get('razorpay_amount')}
- Screenshot transaction ID: {details.get('extracted_transaction_id')}
- Actual transaction ID: {details.get('razorpay_transaction_id')}
- Screenshot status: {details.get('extracted_status')}
- Actual status: {details.get('razorpay_status')}

Please explain this verification result in simple, merchant-friendly language. What should the merchant do?
"""
        return prompt.strip()
    
    def _generate_rule_based_explanation(self, verification_result: Dict[str, Any]) -> str:
        """Generate rule-based explanation without AI"""
        decision = verification_result.get("decision", "UNKNOWN")
        verification_status = verification_result.get("verification_status", "UNKNOWN")
        reason = verification_result.get("details", {}).get("reason", "")
        evidence = verification_result.get("evidence", {})
        details = verification_result.get("details", {})
        
        # Check if this was a search result
        is_search_result = details.get("search_match", False)
        
        explanations = {
            "RELEASE": "The payment screenshot matches the actual Razorpay transaction. You can safely release the order.",
            "HOLD": "Do not release the order. The payment verification has failed. Please ask the customer to verify or retry the payment.",
            "WAIT": "The payment is authorized but not yet captured. Wait for the payment to complete before releasing the order.",
            "REVIEW": "The payment requires manual review. Please check the details carefully before making a decision."
        }
        
        base_explanation = explanations.get(decision, "Manual review required.")
        
        # Add specific details
        if verification_status == "NOT_FOUND":
            if is_search_result:
                return "The transaction ID from the screenshot was not found, but a payment with matching amount was located. Please verify the transaction ID with the customer."
            return "The transaction ID from the screenshot does not match any payment in Razorpay. Please ask the customer to provide the correct transaction ID or verify the payment details."
        
        if verification_status == "MISMATCH":
            if not evidence.get("amount_match"):
                return f"The amount in the screenshot (INR {details.get('extracted_amount')}) does not match the actual payment (INR {details.get('razorpay_amount')}). Please ask the customer to verify the correct amount."
            if not evidence.get("status_match"):
                return f"The screenshot shows payment as '{details.get('extracted_status')}' but the actual payment status is '{details.get('razorpay_status')}'. Please ask the customer to retry the payment."
        
        if is_search_result:
            return f"{base_explanation} This match was found by searching payments with similar amounts. Please verify the transaction ID with the customer."
        
        return base_explanation
