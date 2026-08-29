from PIL import Image
import pytesseract
import re
from typing import Dict, Any, Optional
import io

class OCRService:
    """Extract payment information from screenshots using OCR"""
    
    def __init__(self):
        # Configure tesseract path if needed (Windows)
        # pytesseract.pytesseract.tesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'
        pass

    def extract_payment_info(self, image_path: str) -> Dict[str, Any]:
        """Extract payment information from screenshot"""
        try:
            # Open image
            image = Image.open(image_path)
            
            # Perform OCR
            text = pytesseract.image_to_string(image)
            
            # Extract information using regex patterns
            result = {
                "amount": self._extract_amount(text),
                "transaction_id": self._extract_transaction_id(text),
                "status": self._extract_status(text),
                "date": self._extract_date(text),
                "currency": self._extract_currency(text),
                "raw_text": text
            }
            
            return result
            
        except Exception as e:
            print(f"OCR Error: {e}")
            return {
                "amount": None,
                "transaction_id": None,
                "status": None,
                "date": None,
                "currency": None,
                "raw_text": None,
                "error": str(e)
            }
    
    def _extract_amount(self, text: str) -> Optional[float]:
        """Extract amount from text"""
        # Look for patterns like ₹4,999 or 4999.00
        patterns = [
            r'[₹$€£]\s*([\d,]+\.?\d*)',  # Currency symbol followed by amount
            r'([\d,]+\.?\d*)\s*(?:INR|Rs|rupees)',  # Amount followed by currency
            r'Amount[:\s]*([\d,]+\.?\d*)',  # Amount: followed by value
            r'Paid[:\s]*([\d,]+\.?\d*)',  # Paid: followed by value
        ]
        
        for pattern in patterns:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                amount_str = match.group(1).replace(',', '')
                try:
                    return float(amount_str)
                except ValueError:
                    continue
        
        return None
    
    def _extract_transaction_id(self, text: str) -> Optional[str]:
        """Extract transaction ID from text"""
        # Look for patterns like pay_DEMO001, TXN12345, etc.
        patterns = [
            r'pay_[A-Z0-9]+',  # Razorpay pattern
            r'TXN[A-Z0-9]+',  # General transaction pattern
            r'Transaction\s*ID[:\s]*([A-Z0-9]+)',  # Transaction ID: followed by value
            r'ID[:\s]*([A-Z0-9]+)',  # ID: followed by value
        ]
        
        for pattern in patterns:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                if match.groups():
                    return match.group(1)
                else:
                    return match.group(0)
        
        return None
    
    def _extract_status(self, text: str) -> Optional[str]:
        """Extract payment status from text"""
        # Look for status keywords
        status_keywords = ['SUCCESS', 'FAILED', 'PENDING', 'AUTHORIZED', 'CAPTURED', 'REFUNDED']
        
        text_upper = text.upper()
        for keyword in status_keywords:
            if keyword in text_upper:
                return keyword.lower()
        
        return None
    
    def _extract_date(self, text: str) -> Optional[str]:
        """Extract date from text"""
        # Look for date patterns
        patterns = [
            r'\d{2}/\d{2}/\d{4}',  # DD/MM/YYYY
            r'\d{4}-\d{2}-\d{2}',  # YYYY-MM-DD
            r'\d{2}-\d{2}-\d{4}',  # DD-MM-YYYY
        ]
        
        for pattern in patterns:
            match = re.search(pattern, text)
            if match:
                return match.group(0)
        
        return None
    
    def _extract_currency(self, text: str) -> Optional[str]:
        """Extract currency from text"""
        # Look for currency symbols or codes
        if '₹' in text or 'INR' in text.upper() or 'Rs' in text:
            return 'INR'
        elif '$' in text or 'USD' in text.upper():
            return 'USD'
        elif '€' in text or 'EUR' in text.upper():
            return 'EUR'
        elif '£' in text or 'GBP' in text.upper():
            return 'GBP'
        
        return None

class MockOCRService:
    """Mock OCR service for demo mode - returns predefined data"""
    
    def __init__(self):
        # Demo data for the 5 test cases
        self.demo_cases = {
            "case1": {  # Valid payment
                "amount": 4999.0,
                "transaction_id": "pay_DEMO001",
                "status": "success",
                "date": "28/08/2026",
                "currency": "INR"
            },
            "case2": {  # Payment failed
                "amount": 4999.0,
                "transaction_id": "pay_DEMO002",
                "status": "success",  # Screenshot claims success
                "date": "28/08/2026",
                "currency": "INR"
            },
            "case3": {  # Amount mismatch
                "amount": 4999.0,  # Screenshot claims 4999
                "transaction_id": "pay_DEMO003",
                "status": "success",
                "date": "28/08/2026",
                "currency": "INR"
            },
            "case4": {  # Transaction doesn't exist
                "amount": 2499.0,
                "transaction_id": "pay_FAKE999",
                "status": "success",
                "date": "28/08/2026",
                "currency": "INR"
            },
            "case5": {  # Authorized but not captured
                "amount": 1999.0,
                "transaction_id": "pay_DEMO005",
                "status": "success",
                "date": "28/08/2026",
                "currency": "INR"
            }
        }
    
    def extract_payment_info(self, image_path: str, demo_case: str = None) -> Dict[str, Any]:
        """Extract payment info from demo case or use real OCR"""
        if demo_case and demo_case in self.demo_cases:
            return self.demo_cases[demo_case]
        
        # Fall back to real OCR
        return OCRService().extract_payment_info(image_path)
