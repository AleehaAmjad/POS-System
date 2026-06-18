from django.db.models.signals import post_save
from django.dispatch import receiver

from apps.users.models import Store

from .services import bootstrap_store_roles


@receiver(post_save, sender=Store)
def on_store_created(sender, instance, created, **kwargs):
    if created:
        bootstrap_store_roles(instance)
        from apps.accounting.services import ensure_default_accounts

        ensure_default_accounts(instance)
