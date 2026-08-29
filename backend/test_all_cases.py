import requests
import io

base_url = "http://localhost:8000"

print("Testing All Demo Cases...")

# Get orders
orders_response = requests.get(f"{base_url}/orders")
orders = orders_response.json()
order = orders[0] if orders else None

if not order:
    print("No orders found")
    exit()

# Test each demo case
demo_cases = ["case1", "case2", "case3", "case4", "case5"]
case_names = {
    "case1": "Valid Payment",
    "case2": "Payment Failed", 
    "case3": "Amount Mismatch",
    "case4": "Transaction Not Found",
    "case5": "Payment Not Completed"
}

expected_decisions = {
    "case1": "RELEASE",
    "case2": "HOLD",
    "case3": "HOLD", 
    "case4": "REVIEW",
    "case5": "WAIT"
}

for case_id in demo_cases:
    print(f"\n{'='*50}")
    print(f"Testing {case_names[case_id]} ({case_id})")
    print(f"Expected Decision: {expected_decisions[case_id]}")
    print(f"{'='*50}")
    
    # Create a simple test file
    test_content = b"fake image content"
    files = {'screenshot': ('test.png', io.BytesIO(test_content), 'image/png')}
    data = {
        'order_id': str(order['id']),
        'use_mock_payment': 'true',
        'use_mock_ocr': 'true',
        'demo_case': case_id
    }
    
    try:
        response = requests.post(f"{base_url}/verify", files=files, data=data)
        
        if response.status_code == 200:
            result = response.json()
            decision = result['verification_result']['decision']
            data_source = result.get('data_source', 'unknown')
            ai_data_source = result.get('ai_data_source', 'unknown')
            
            print(f"Actual Decision: {decision}")
            print(f"Data Source: {data_source}")
            print(f"AI Data Source: {ai_data_source}")
            print(f"Match: {'PASS' if decision == expected_decisions[case_id] else 'FAIL'}")
            
            # Print evidence
            evidence = result['verification_result']['evidence']
            print(f"Evidence: ID={evidence['transaction_id_match']}, Amount={evidence['amount_match']}, Status={evidence['status_match']}, Exists={evidence['transaction_exists']}")
            
            # Print AI explanation
            print(f"AI Explanation: {result['ai_explanation']}")
        else:
            print(f"Error: {response.text}")
    except Exception as e:
        print(f"Exception: {e}")

print(f"\n{'='*50}")
print("All tests completed!")
print(f"{'='*50}")