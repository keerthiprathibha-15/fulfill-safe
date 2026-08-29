import requests
import io

base_url = "http://localhost:8000"

print("Testing Real Razorpay API Call...")

# Get orders
orders_response = requests.get(f"{base_url}/orders")
orders = orders_response.json()
order = orders[0] if orders else None

if order:
    print(f"Using order: {order['order_number']} - {order['customer_name']}")
    
    # Test WITHOUT mock payment (should try real Razorpay)
    test_content = b"fake image content"
    files = {'screenshot': ('test.png', io.BytesIO(test_content), 'image/png')}
    data = {
        'order_id': str(order['id']),
        'use_mock_payment': 'false',  # Try to use real Razorpay
        'use_mock_ocr': 'true',
        'demo_case': 'case1'
    }
    
    try:
        response = requests.post(f"{base_url}/verify", files=files, data=data)
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            result = response.json()
            decision = result['verification_result']['decision']
            data_source = result.get('data_source', 'unknown')
            
            print(f"Decision: {decision}")
            print(f"Data Source: {data_source}")
            
            if data_source == 'razorpay_test_api':
                print("SUCCESS: Using real Razorpay API (credentials configured)")
            elif data_source == 'mock_data':
                print("FALLBACK: Using mock data (credentials not working)")
            elif data_source == 'razorpay_test_api_not_found':
                print("ATTEMPTED: Tried real Razorpay API but payment not found")
            else:
                print(f"Unexpected: {data_source}")
                
            # Print payment details
            if result.get('razorpay_payment'):
                print(f"Razorpay Payment: {result['razorpay_payment']}")
        else:
            print(f"Error: {response.text}")
    except Exception as e:
        print(f"Exception: {e}")
else:
    print("No orders found")

print("\nTest completed!")