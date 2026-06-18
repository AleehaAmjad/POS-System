import os
import django
from django.utils import timezone

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from apps.users.models import User, Store

def run_seed():
    print("Seeding mock data for HR, Tax, and Employee users...")
    
    # Get or create default store
    store, created = Store.objects.get_or_create(
        name="Main Store",
        defaults={'legal_name': 'Main Store LLC'}
    )
    if created:
        print(f"Created new store: {store.name}")

    users_to_create = [
        {'username': 'superadmin', 'email': 'superadmin@company.com', 'role': User.ROLE_SUPER_ADMIN},
        {'username': 'admin', 'email': 'admin@company.com', 'role': User.ROLE_ADMIN},
        {'username': 'cashier', 'email': 'cashier@company.com', 'role': User.ROLE_CASHIER},
        {'username': 'hr', 'email': 'hr@company.com', 'role': User.ROLE_HR_MANAGER},
        {'username': 'tax', 'email': 'tax@company.com', 'role': User.ROLE_TAX_HANDLER},
        {'username': 'employee', 'email': 'employee@company.com', 'role': User.ROLE_EMPLOYEE},
    ]

    for user_data in users_to_create:
        try:
            # Check if user exists
            user = User.objects.filter(email=user_data['email']).first()
            if not user:
                user = User.objects.create_user(
                    username=user_data['email'],
                    email=user_data['email'],
                    password='demo123',
                    store=store,
                    role=user_data['role']
                )
                print(f"Created user: {user.email} with role {user.role}")
            else:
                user.username = user_data['email']
                user.role = user_data['role']
                user.set_password('demo123')
                user.store = store
                user.save()
                print(f"Updated user: {user.email} with role {user.role}")
        except Exception as e:
            print(f"Error processing user {user_data['email']}: {str(e)}")

    print("Seeding complete!")

if __name__ == '__main__':
    run_seed()
