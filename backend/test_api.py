import requests
import json

# Test the API endpoints
base_url = "http://localhost:8000"

print("Testing FulfillSafe API...")

# Test 1: Get orders
print("\n1. Testing GET /orders")
try:
    response = requests.get(f"{base_url}/orders")
    print(f"Status: {response.status_code}")
    if response.status_code == 200:
        orders = response.json()
        print(f"Found {len(orders)} orders")
        print(f"First order: {orders[0] if orders else 'None'}")
    else:
        print(f"Error: {response.text}")
except Exception as e:
    print(f"Exception: {e}")

# Test 2: Get demo cases
print("\n2. Testing GET /demo/cases")
try:
    response = requests.get(f"{base_url}/demo/cases")
    print(f"Status: {response.status_code}")
    if response.status_code == 200:
        cases = response.json()
        print(f"Found {len(cases['cases'])} demo cases")
        print(f"Case names: {[case['name'] for case in cases['cases']]}")
    else:
        print(f"Error: {response.text}")
except Exception as e:
    print(f"Exception: {e}")

# Test 3: Get dashboard metrics
print("\n3. Testing GET /dashboard/metrics")
try:
    response = requests.get(f"{base_url}/dashboard/metrics")
    print(f"Status: {response.status_code}")
    if response.status_code == 200:
        metrics = response.json()
        print(f"Metrics: {json.dumps(metrics, indent=2)}")
    else:
        print(f"Error: {response.text}")
except Exception as e:
    print(f"Exception: {e}")

print("\nAPI tests completed successfully!")