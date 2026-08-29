import requests
import io

base_url = "http://localhost:8000"

print("Testing Case 3: Amount Mismatch")

# Get orders
orders_response = requests.get(f"{base_url}/orders")
orders = orders_response.json()
order = orders[0] if orders else None

if order:
    print(f"Using order: {order['order_number']} - {order['customer_name']}")
    
    # Create a simple test file
    test_content = b"fake image content"
    files = {'screenshot': ('test.png', io.BytesIO(test_content), 'image/png')}
    data = {
        'order_id': str(order['id']),
        'use_mock_payment': 'true',
        'use_mock_ocr': 'true',
        'demo_case': 'case3'  # Amount mismatch case
    }
    
    try:
        response = requests.post(f"{base_url}/verify", files=files, data=data)
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            result = response.json()
            decision = result['verification_result']['decision']
            expected = "HOLD"
            
            print(f"Decision: {decision}")
            print(f"Expected: {expected}")
            print(f"Match: {'PASS' if decision == expected else 'FAIL'}")
            print(f"Data Source: {result.get('data_source', 'unknown')}")
            
            # Print extracted vs actual
            extracted = result['extracted_data']
            razorpay = result['razorpay_payment']
            
            print(f"\nExtracted (Screenshot):")
            print(f"  Amount: {extracted.get('amount')}")
            print(f"  Status: {extracted.get('status')}")
            print(f"  Transaction ID: {extracted.get('transaction_id')}")
            
            print(f"\nActual (Razorpay):")
            if razorpay:
                print(f"  Amount: {razorpay.get('amount') / 100}")
                print(f"  Status: {razorpay.get('status')}")
                print(f"  Transaction ID: {razorpay.get('id')}")
            else:
                print("  Not found")
            
            try:
                print(f"\nAI Explanation: {result['ai_explanation']}")
            except UnicodeEncodeError:
                print(f"\nAI Explanation: (encoding issue)")
        else:
            print(f"Error: {response.text}")
    except Exception as e:
        print(f"Exception: {e}")
else:
    print("No orders found")

print("\nTest completed!")