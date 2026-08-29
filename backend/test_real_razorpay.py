import requests
import io
import os

base_url = "http://localhost:8000"

print("Testing Real Razorpay Integration (without credentials)...")

# Get orders
orders_response = requests.get(f"{base_url}/orders")
orders = orders_response.json()
order = orders[0] if orders else None

if order:
    print(f"Using order: {order['order_number']} - {order['customer_name']}")
    
    # Test without mock payment (should fall back to mock if no credentials)
    test_content = b"fake image content"
    files = {'screenshot': ('test.png', io.BytesIO(test_content), 'image/png')}
    data = {
        'order_id': str(order['id']),
        'use_mock_payment': 'false',  # Try to use real Razorpay
        'use_mock_ocr': 'true',
        'demo_case': 'case1'
    }
    
    print(f"Environment check:")
    print(f"RAZORPAY_KEY_ID set: {bool(os.getenv('RAZORPAY_KEY_ID'))}")
    print(f"RAZORPAY_KEY_SECRET set: {bool(os.getenv('RAZORPAY_KEY_SECRET'))}")
    
    try:
        response = requests.post(f"{base_url}/verify", files=files, data=data)
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            result = response.json()
            decision = result['verification_result']['decision']
            data_source = result.get('data_source', 'unknown')
            
            print(f"Decision: {decision}")
            print(f"Data Source: {data_source}")
            
            if data_source == 'mock_data':
                print("PASS: Correctly fell back to mock data (no credentials)")
            elif data_source == 'razorpay_test_api':
                print("PASS: Using real Razorpay API (credentials configured)")
            else:
                print(f"FAIL: Unexpected data source: {data_source}")
        else:
            print(f"Error: {response.text}")
    except Exception as e:
        print(f"Exception: {e}")
else:
    print("No orders found")

print("\nTest completed!")