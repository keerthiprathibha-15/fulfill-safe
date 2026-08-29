import requests
import io
import os

base_url = "http://localhost:8000"

print("Testing AI Integration (without credentials)...")

# Get orders
orders_response = requests.get(f"{base_url}/orders")
orders = orders_response.json()
order = orders[0] if orders else None

if order:
    print(f"Using order: {order['order_number']} - {order['customer_name']}")
    
    print(f"Environment check:")
    print(f"OPENAI_API_KEY set: {bool(os.getenv('OPENAI_API_KEY'))}")
    
    # Test with demo case
    test_content = b"fake image content"
    files = {'screenshot': ('test.png', io.BytesIO(test_content), 'image/png')}
    data = {
        'order_id': str(order['id']),
        'use_mock_payment': 'true',
        'use_mock_ocr': 'true',
        'demo_case': 'case2'  # Payment Failed case
    }
    
    try:
        response = requests.post(f"{base_url}/verify", files=files, data=data)
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            result = response.json()
            ai_data_source = result.get('ai_data_source', 'unknown')
            ai_explanation = result['ai_explanation']
            
            print(f"AI Data Source: {ai_data_source}")
            print(f"AI Explanation: {ai_explanation}")
            
            if ai_data_source == 'rule_based':
                print("PASS: Correctly using rule-based AI (no API key)")
            elif ai_data_source == 'openai_api':
                print("PASS: Using real OpenAI API (credentials configured)")
            else:
                print(f"FAIL: Unexpected AI data source: {ai_data_source}")
        else:
            print(f"Error: {response.text}")
    except Exception as e:
        print(f"Exception: {e}")
else:
    print("No orders found")

print("\nTest completed!")