import requests
import io

base_url = "http://localhost:8000"

print("Simple API Test...")

# Test demo case 1 (valid payment)
print("\nTesting Case 1: Valid Payment")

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
        'demo_case': 'case1'
    }
    
    try:
        response = requests.post(f"{base_url}/verify", files=files, data=data)
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            result = response.json()
            print(f"Decision: {result['verification_result']['decision']}")
            print(f"Data Source: {result.get('data_source', 'unknown')}")
            print(f"AI Data Source: {result.get('ai_data_source', 'unknown')}")
            print(f"AI Explanation: {result['ai_explanation']}")
        else:
            print(f"Error: {response.text}")
    except Exception as e:
        print(f"Exception: {e}")
else:
    print("No orders found")

print("\nTest completed!")