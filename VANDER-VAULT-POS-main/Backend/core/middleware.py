from .tenant_context import reset_current_store_id, set_current_store_id


class TenantContextMiddleware:
    """
    Binds authenticated user's store to a contextvar for the request lifecycle.
    TenantScopedManager on tenant models filters by this id (strict: no id => empty queryset).
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        token = None
        user = getattr(request, 'user', None)
        if user is not None and user.is_authenticated and getattr(user, 'store_id', None):
            token = set_current_store_id(user.store_id)
        else:
            # Always bind context (clears stale ContextVar); strict ORM yields empty qs when None.
            token = set_current_store_id(None)
        try:
            return self.get_response(request)
        finally:
            if token is not None:
                reset_current_store_id(token)
