# FulfillSafe - Payment Verification System

**Tagline:** "Verify before you fulfill."

A merchant payment verification system for the Razorpay Buildathon (Track 02: AI Risk Manager). FulfillSafe helps merchants verify customer payment claims against actual Razorpay transactions before releasing orders.

## 🎯 Problem

A customer places an order and sends the merchant a payment screenshot saying: *"I have paid. Please ship my order."*

The merchant cannot safely trust the screenshot alone. They need to know whether the payment actually exists and whether the amount matches the order.

## ✨ Solution

FulfillSafe takes the customer's payment screenshot and verifies the information against the actual Razorpay payment transaction, answering the critical question:

**"Can I safely fulfill this order?"**

## 🚀 New Product Direction

FulfillSafe is now an **AI payment-verification assistant for Instagram/WhatsApp merchants**. The flow is simple:

1. **Merchant connects** their Razorpay Test Mode account once
2. **Customer pays** separately through the merchant's Razorpay account
3. **Merchant uploads** the customer's payment screenshot
4. **FulfillSafe automatically** analyzes, verifies, and provides a decision

## 🔄 Updated Verification Flow

### **Screenshot-First Verification**
- **No order creation required** - merchants don't create orders in FulfillSafe
- **Direct screenshot upload** - customer pays via Razorpay, merchant uploads screenshot
- **Automatic OCR/AI extraction** - extracts amount, payment ID, status, date, currency
- **Razorpay integration** - queries merchant's connected Razorpay account
- **Smart payment search** - if payment ID not found, searches recent payments by amount
- **Deterministic comparison** - compares screenshot data vs actual Razorpay data
- **AI explanations** - generates merchant-friendly recommendations

### **Decision Types**
- ✅ **RELEASE** - VERIFIED / SAFE TO FULFILL
- 🚨 **HOLD** - Payment not verified (amount mismatch, failed payment, not found)
- 🟡 **WAIT** - Payment authorized but not captured
- ⚠️ **REVIEW** - Manual review required (ambiguous matches)

## 🏗️ Tech Stack

- **Frontend**: React + Vite + TypeScript + Tailwind CSS
- **Backend**: Python + FastAPI
- **Database**: SQLite
- **OCR**: Tesseract OCR
- **AI**: OpenAI GPT (optional, falls back to rule-based)
- **Payments**: Razorpay Test Mode API

## 📋 Key Changes from Original

### **Removed Dependencies**
- ✅ **No order creation required** - verification works without FulfillSafe orders
- ✅ **No Razorpay order creation** - customer pays directly via merchant's Razorpay
- ✅ **Optional order selection** - orders are now optional for additional validation

### **New Features**
- ✅ **Screenshot-only verification** - main flow requires only screenshot upload
- ✅ **Razorpay configuration** - secure backend credential management
- ✅ **Smart payment search** - finds payments by amount when ID not found
- ✅ **Search result indicators** - shows when payment was found via search
- ✅ **Flexible verification** - works with or without order context

## 📋 Prerequisites

- Python 3.8+
- Node.js 16+
- Tesseract OCR (for production OCR)
- Razorpay Test Mode credentials (for real verification)

## 🛠️ Installation

### 1. Clone the Repository

```bash
cd fulfill-safe
```

### 2. Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows:
venv\Scripts\activate
# On Mac/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Copy environment file
copy .env.example .env

# Edit .env and add your credentials (optional for demo)
# RAZORPAY_KEY_ID=your_key_id
# RAZORPAY_KEY_SECRET=your_key_secret
# OPENAI_API_KEY=your_openai_key (optional)
```

### 3. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Build tailwind
npm run build
```

### 4. Tesseract OCR Installation (Optional)

For production OCR functionality, install Tesseract OCR:

- **Windows**: Download from [UB Mannheim](https://github.com/UB-Mannheim/tesseract/wiki)
- **Mac**: `brew install tesseract`
- **Linux**: `sudo apt-get install tesseract-ocr`

Note: The demo mode uses mock OCR and doesn't require Tesseract.

## 🚀 Running the Application

### Start Backend

```bash
cd backend
python main.py
```

The backend will start on `http://localhost:8000`

### Start Frontend

```bash
cd frontend
npm run dev
```

The frontend will start on `http://localhost:3000`

## 📖 Usage Guide

### 1. Configure Razorpay (First Time)
1. Open `http://localhost:3000`
2. Click **"Configure Razorpay"**
3. Enter your Razorpay Test Mode Key ID and Key Secret
4. Credentials are stored securely in environment variables

### 2. Verify Payment Screenshot
1. Click **"Verify Payment Screenshot"**
2. **Skip order selection** (or select one for additional validation)
3. Upload the customer's payment screenshot
4. Click **"Verify Payment"**
5. View the verification result and decision

### 3. Demo Mode
1. Click **"Try Demo"** to test with 5 pre-configured cases
2. Explore different verification scenarios

### 4. Dashboard
1. Click **"Dashboard"** to view verification metrics and history
2. Track risk overview and performance

### 5. Order Management (Optional)
1. Click **"Orders"** to manage orders for additional validation
2. Create, view, and delete orders

## 🧪 Demo Cases

### Case 1: Valid Payment (✅ RELEASE)
- **Customer claims**: ₹4,999 SUCCESS pay_DEMO001
- **Razorpay actual**: ₹4,999 CAPTURED pay_DEMO001
- **Result**: All details match → RELEASE

### Case 2: Payment Failed (🚨 HOLD) - **CRITICAL DEMO**
- **Customer claims**: ₹4,999 SUCCESS pay_DEMO002
- **Razorpay actual**: ₹4,999 FAILED pay_DEMO002
- **Result**: Status mismatch → HOLD
- **Importance**: Shows how FulfillSafe prevents releasing orders for failed payments

### Case 3: Amount Mismatch (🚨 HOLD)
- **Customer claims**: ₹4,999 SUCCESS pay_DEMO003
- **Razorpay actual**: ₹999 CAPTURED pay_DEMO003
- **Result**: Amount mismatch → HOLD

### Case 4: Transaction Not Found (🚨 HOLD)
- **Customer claims**: ₹2,499 SUCCESS pay_FAKE999
- **Razorpay actual**: No matching transaction
- **Result**: Transaction not found → HOLD

### Case 5: Payment Not Completed (🟡 WAIT)
- **Customer claims**: ₹1,999 SUCCESS pay_DEMO005
- **Razorpay actual**: ₹1,999 AUTHORIZED pay_DEMO005
- **Result**: Payment not captured → WAIT

## 🔒 Security

- Razorpay secret stays server-side
- Environment variables for sensitive data
- Never exposes secrets in frontend
- Image upload validation
- Graceful failure handling
- No unnecessary storage of sensitive screenshots

## 📊 API Endpoints

### Configuration
- `POST /config/razorpay` - Configure Razorpay Test Mode credentials
- `GET /config/razorpay` - Get current Razorpay configuration status

### Orders (Optional)
- `GET /orders` - Get all orders
- `GET /orders/{order_id}` - Get specific order
- `POST /orders` - Create new order
- `DELETE /orders/{order_id}` - Delete order

### Verification
- `POST /verify` - Verify payment screenshot (order_id is optional)
  - Parameters: `order_id` (optional), `screenshot`, `use_mock_payment`, `use_mock_ocr`, `demo_case`

### Demo
- `GET /demo/cases` - Get available demo cases

### Dashboard
- `GET /dashboard/metrics` - Get dashboard metrics
- `GET /verifications` - Get verification history

## 🎨 UI Design

The application features a modern fintech design with:
- Dark theme with blue accents
- Gradient backgrounds
- Glassmorphism effects
- Clear decision cards with color-coded statuses
- Responsive layout for all screen sizes
- Intuitive navigation

## 🤖 AI Integration

The AI service provides merchant-friendly explanations of verification results. It:
- Explains why a decision was made
- Recommends next actions
- Never accuses customers of fraud
- Falls back to rule-based explanations if API fails
- Handles search results and ambiguous matches

## 📈 Evaluation Metrics

The system tracks:
- **Precision**: True Positives / (True Positives + False Positives)
- **Recall**: True Positives / (True Positives + False Negatives)
- **Accuracy**: (True Positives + True Negatives) / Total Cases
- **Confusion Matrix**: TP, TN, FP, FN counts

## 🏆 Hackathon Submission

This project is built for:
- **Razorpay Buildathon Track 02: AI Risk Manager**
- Focuses on payment risk prevention for merchants
- Demonstrates deterministic verification with AI augmentation
- Complete MVP with screenshot-first verification flow

## 📝 Notes

- The demo mode works entirely without Razorpay credentials
- For production use, configure Razorpay Test Mode credentials
- Tesseract OCR is optional; demo uses mock OCR
- AI explanation is optional; falls back to rule-based
- Database is SQLite (fulfillsafe.db) - auto-created on first run
- Order creation is now optional - main flow works without orders
- Payment search automatically finds transactions by amount when ID not found

## 🐛 Troubleshooting

### Backend Issues
- Ensure Python 3.8+ is installed
- Check all dependencies are installed: `pip install -r requirements.txt`
- Verify port 8000 is not in use

### Frontend Issues
- Ensure Node.js 16+ is installed
- Check all dependencies are installed: `npm install`
- Verify port 3000 is not in use

### OCR Issues
- Tesseract is optional for demo mode
- For production, ensure Tesseract is properly installed
- Check Tesseract path in OCR service if needed

### API Connection Issues
- Ensure backend is running on port 8000
- Check CORS configuration in backend
- Verify API URL in frontend components
- Configure Razorpay credentials for real verification

### Razorpay Configuration
- Ensure you're using Test Mode credentials (not Live Mode)
- Verify Key ID and Key Secret are correct
- Check environment variables are set properly
- Backend must be restarted after changing credentials

## 📄 License

This project is built for the Razorpay Buildathon.

## 🙏 Acknowledgments

- Razorpay Buildathon Team
- OpenAI for GPT API
- Tesseract OCR team
- React and FastAPI communities

---

**Built with ❤️ for Razorpay Buildathon 2026**
