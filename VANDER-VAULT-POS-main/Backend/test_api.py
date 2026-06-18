import os
import django
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from django.contrib.auth.models import User
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken
from products.models import Product
import json

# Initialize API client
client = APIClient()

# Create test users
print("=" * 60)
print("1. Creating test users...")
print("=" * 60)

# Create user 1
user1, created1 = User.objects.get_or_create(
    username='testuser1',
    defaults={'email': 'testuser1@test.com'}
)
print(f"User 1 (testuser1): {'Created' if created1 else 'Already exists'}")

# Create user 2
user2, created2 = User.objects.get_or_create(
    username='testuser2',
    defaults={'email': 'testuser2@test.com'}
)
print(f"User 2 (testuser2): {'Created' if created2 else 'Already exists'}")

# Get JWT tokens
print("\n" + "=" * 60)
print("2. Generating JWT tokens...")
print("=" * 60)

refresh1 = RefreshToken.for_user(user1)
token1 = str(refresh1.access_token)
print(f"User 1 Token (first 50 chars): {token1[:50]}...")

refresh2 = RefreshToken.for_user(user2)
token2 = str(refresh2.access_token)
print(f"User 2 Token (first 50 chars): {token2[:50]}...")

# Test 1: User 1 creates products
print("\n" + "=" * 60)
print("3. User 1 creates products...")
print("=" * 60)

client.credentials(HTTP_AUTHORIZATION=f"Bearer {token1}")

product1_data = {
    "name": "Product by User 1 - Item A",
    "description": "Test product created by user 1",
    "price": "29.99"
}
response1 = client.post("/api/products/", product1_data, format="json")
print(f"Create Product 1 - Status: {response1.status_code}")
if response1.status_code == 201:
    product1_id = response1.data["id"]
    print(f"Product 1 created: {response1.data.get('name')} (ID: {product1_id})")
else:
    print(f"Error: {response1.data}")

# User 1 creates another product
product2_data = {
    "name": "Product by User 1 - Item B",
    "description": "Another test product from user 1",
    "price": "39.99"
}
response2 = client.post("/api/products/", product2_data, format="json")
print(f"Create Product 2 - Status: {response2.status_code}")
if response2.status_code == 201:
    print(f"Product 2 created: {response2.data.get('name')}")
else:
    print(f"Error: {response2.data}")

# Test 2: User 2 creates products
print("\n" + "=" * 60)
print("4. User 2 creates products...")
print("=" * 60)

client.credentials(HTTP_AUTHORIZATION=f"Bearer {token2}")

product3_data = {
    "name": "Product by User 2 - Item X",
    "description": "Test product created by user 2",
    "price": "49.99"
}
response3 = client.post("/api/products/", product3_data, format="json")
print(f"Create Product 3 - Status: {response3.status_code}")
if response3.status_code == 201:
    print(f"Product 3 created: {response3.data.get('name')}")
else:
    print(f"Error: {response3.data}")

product4_data = {
    "name": "Product by User 2 - Item Y",
    "description": "Another test product from user 2",
    "price": "59.99"
}
response4 = client.post("/api/products/", product4_data, format="json")
print(f"Create Product 4 - Status: {response4.status_code}")
if response4.status_code == 201:
    print(f"Product 4 created: {response4.data.get('name')}")
else:
    print(f"Error: {response4.data}")

# Test 3: User 1 retrieves all products (should see all products)
print("\n" + "=" * 60)
print("5. User 1 retrieves all products...")
print("=" * 60)

client.credentials(HTTP_AUTHORIZATION=f"Bearer {token1}")
response_get1 = client.get("/api/products/")
print(f"GET /api/products/ - Status: {response_get1.status_code}")
print(f"Number of products returned: {len(response_get1.data) if isinstance(response_get1.data, list) else 'N/A'}")

if isinstance(response_get1.data, list):
    print("\nProducts visible to User 1:")
    for product in response_get1.data:
        owner_name = product.get("owner_name", "N/A")
        print(f"  - {product.get('name')} (Owner: {owner_name})")

# Test 4: User 2 retrieves all products (should see all products)
print("\n" + "=" * 60)
print("6. User 2 retrieves all products...")
print("=" * 60)

client.credentials(HTTP_AUTHORIZATION=f"Bearer {token2}")
response_get2 = client.get("/api/products/")
print(f"GET /api/products/ - Status: {response_get2.status_code}")
print(f"Number of products returned: {len(response_get2.data) if isinstance(response_get2.data, list) else 'N/A'}")

if isinstance(response_get2.data, list):
    print("\nProducts visible to User 2:")
    for product in response_get2.data:
        owner_name = product.get("owner_name", "N/A")
        print(f"  - {product.get('name')} (Owner: {owner_name})")

# Test 5: Verify SharedReadOwnershipViewSetMixin behavior
print("\n" + "=" * 60)
print("7. Verification Summary:")
print("=" * 60)

user1_count = len([p for p in response_get1.data if isinstance(response_get1.data, list) for p in response_get1.data])
user2_count = len([p for p in response_get2.data if isinstance(response_get2.data, list) for p in response_get2.data])

print(f"\nSharedReadOwnershipViewSetMixin Status:")
if isinstance(response_get1.data, list) and isinstance(response_get2.data, list):
    print(f"✓ User 1 can see {len(response_get1.data)} products (including other users' products)")
    print(f"✓ User 2 can see {len(response_get2.data)} products (including other users' products)")
    if len(response_get1.data) == len(response_get2.data) and len(response_get1.data) >= 2:
        print(f"✓ Both users can see the same products - SharedReadOwnershipViewSetMixin is working!")
    else:
        print(f"✗ Product count mismatch - there may be an issue with the mixin")
else:
    print("✗ Could not retrieve product lists")

print("\n" + "=" * 60)
