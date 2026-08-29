import requests
import io
from PIL import Image, ImageDraw, ImageFont

# Test the demo verification process
base_url = "http://localhost:8000"

print("Testing Demo Verification Process...")

# Create a simple test image
def create_test_image(text):
    img = Image.new('RGB', (400, 200), color='white')
    draw = ImageDraw.Draw(img)
    draw.text((10, 10), text, fill='black')
    return img

# Test each demo case
demo_cases = ["case1", "case2", "case3", "case4", "case5"]

for case_id in demo_cases:
    print(f"\nTesting {case_id}...")
    
    # Get demo cases to find the order
    cases_response = requests.get(f"{base_url}/demo/cases")
    cases = cases_response.json()['cases']
    case_data = next((c for c in cases if c['id'] == case_id), None)
    
    if not case_data:
        print(f"Case {case_id} not found")
        continue
    
    # Get orders
    orders_response = requests.get(f"{base_url}/orders")
    orders = orders_response.json()
    if not orders:
        print("No orders available")
        continue
    
    # Use first order for demo
    order = orders[0]
    
    # Create test image
    test_image = create_test_image(f"Demo {case_id}")
    img_byte_arr = io.BytesIO()
    test_image.save(img_byte_arr, format='PNG')
    img_byte_arr.seek(0)
    
    # Send verification request
    files = {'screenshot': ('test.png', img_byte_arr, 'image/png')}
    data = {
        'order_id': order['id'],
        'use_mock_payment': 'true',
        'use_mock_ocr': 'true',
        'demo_case': case_id
    }
    
    try:
        response = requests.post(f"{base_url}/verify", files=files, data=data)
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            result = response.json()
            decision = result['verification_result']['decision']
            expected = case_data['expected_decision']
            data_source = result.get('data_source', 'unknown')
            
            print(f"Decision: {decision}")
            print(f"Expected: {expected}")
            print(f"Data Source: {data_source}")
            print(f"Match: {'✓' if decision == expected else '✗'}")
            
            # Print verification evidence
            evidence = result['verification_result']['evidence']
            print(f"Evidence: ID={evidence['transaction_id_match']}, Amount={evidence['amount_match']}, Status={evidence['status_match']}")
        else:
            print(f"Error: {response.text}")
    except Exception as e:
        print(f"Exception: {e}")

print("\nDemo verification tests completed!")