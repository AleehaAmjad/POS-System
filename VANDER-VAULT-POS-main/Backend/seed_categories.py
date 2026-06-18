import os
import sys
import django

sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from apps.inventory.models import Category
from apps.users.models import User


def seed():
    user = User.objects.first()
    if not user:
        print('No user found. Creating default super admin user...')
        user = User.objects.create_superuser(
            username='superadmin',
            email='superadmin@company.com',
            password='admin123',
        )
        print('Created default super admin: superadmin@company.com / admin123')

    categories = ['Electronics', 'Accessories', 'Groceries', 'Clothing', 'Furniture']
    for cat_name in categories:
        Category.objects.get_or_create(
            store=user.store,
            name=cat_name,
            defaults={'description': ''},
        )
    print('Categories seeded successfully.')


if __name__ == '__main__':
    seed()
