"""Request-scoped store id for ORM-level tenant filtering (see TenantScopedManager)."""

from contextvars import ContextVar, Token

_current_store_id: ContextVar[int | None] = ContextVar('current_store_id', default=None)


def set_current_store_id(store_id: int | None) -> Token | None:
    """Returns a token for reset(); call reset(token) in finally block."""
    return _current_store_id.set(store_id)


def reset_current_store_id(token: Token | None) -> None:
    if token is not None:
        _current_store_id.reset(token)


def get_current_store_id() -> int | None:
    return _current_store_id.get()
