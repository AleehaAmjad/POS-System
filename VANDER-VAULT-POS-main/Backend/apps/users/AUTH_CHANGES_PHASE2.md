# Phase 2 authentication changes

Backups of modified shared files (pre-change):

- `tokens.py.phase2-backup`
- `views.py.phase2-backup`
- `urls.py.phase2-backup`

## `tokens.py`

Re-exports `CustomTokenObtainPairSerializer` from `auth_serializers.py` (no logic in this file).

## `auth_serializers.py` (new)

- **`CustomTokenObtainPairSerializer`**: Resolves user by normalized email or username; uses `check_password()` before issuing JWT; returns distinct error codes: `email_not_found`, `invalid_password`, `inactive`.
- **`PasswordResetRequestSerializer`**: Normalizes email via `email_utils.normalize_email`.
- **`PasswordResetConfirmSerializer`**: Validates Django `uid` + `token`, sets new password with `set_password()`.

## `auth_views.py` (new)

- **`POST /api/users/password-reset/`**: Sends reset link email to registered active users only; always returns generic success message.
- **`POST /api/users/password-reset/confirm/`**: Accepts `uid`, `token`, `new_password`.

## `urls.py`

Added routes for password reset request and confirm.

## `email_utils.py` (new)

Shared `normalize_email()` used by contact form and auth flows.

## `views.py`

Unchanged except imports still use `CustomTokenObtainPairSerializer` via `tokens.py`.

## Settings (`core/settings.py`)

- `FRONTEND_URL`, `EMAIL_BACKEND` (console by default), `DEFAULT_FROM_EMAIL`.

## Frontend counterpart

Backup: `Frontend/src/services/authService.ts.phase2-backup`

Updated:

- `authService.ts` — login error parsing, `requestPasswordReset`, `confirmPasswordReset`
- `LoginForm.tsx` — removed Quick Demo; specific error messages
- `ForgotPasswordForm.tsx` — API-backed reset request
- `ResetPasswordForm.tsx` — new; confirms reset from email link (`?uid=&token=`)
- `routes/App.tsx` — detects reset query params, shows `ResetPasswordForm`
