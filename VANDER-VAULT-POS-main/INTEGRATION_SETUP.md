# POS / ERP Enterprise Integration

Integrated codebase location: `c:\Users\DELL\Downloads\POS\POS(1)`

This package merges **POS operational modules** (inventory, sales, procurement, accounting, RBAC) with **HR, payroll, attendance, and tax compliance** capabilities from the VendorVault HR/Tax stack—without changing frontend routes, UI files, or existing API contracts.

## Architecture

| Layer | Path |
|-------|------|
| Backend | `Backend/` (Django REST + PostgreSQL) |
| Frontend (unchanged UI) | `Frontend/` (Vite + React) |

### Cross-module integration (`apps/integration`)

- **Sales → Inventory**: completed sales decrement `Product.quantity` per line item.
- **Purchases → Inventory**: optional `receipt_lines` on purchase orders (write-only) increment stock when status is `received`.
- **Sales tax**: product `gst_rate` / `sales_tax_rate` drive automatic tax on completed sales.
- **Payroll → Tax**: FBR slab withholding (per store) when slabs exist; falls back to 5% default.
- **Tax overview**: aggregates sales tax + payroll withholdings for dashboards.

### API surfaces (additive)

Existing POS paths are preserved (`api/users/`, `api/inventory/`, `api/sales/`, `api/hr/employees/`, `api/tax/overview/`, etc.).

Additional compatibility routes for enterprise HR/Tax UI:

- `POST /api/login/`
- `GET /api/auth/me/`
- `GET/POST /api/employees/`
- `GET /api/hr/dashboard/stats/`, branches, departments, salary structures, …
- `GET/POST /api/attendance/logs/`
- `GET /api/tax/dashboard/stats/`, slabs, filings, alerts, …
- `GET/POST /api/v1/tax/product-mappings/`
- `GET /api/payroll/draft/`, `POST /api/payroll/runs/create/`, …

## Prerequisites

- Python 3.11+
- Node.js 18+ and pnpm (or npm)
- PostgreSQL 14+

## Backend setup

```powershell
cd "c:\Users\DELL\Downloads\POS\POS(1)\Backend"
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Configure `.env` (example):

```env
SECRET_KEY=your-secret-key
DEBUG=True
ALLOWED_HOSTS=*
DB_ENGINE=django.db.backends.postgresql
DB_NAME=POSsystem
DB_USER=postgres
DB_PASSWORD=your-password
DB_HOST=localhost
DB_PORT=5432
```

Run migrations:

```powershell
python manage.py migrate
python manage.py check
```

Create superuser (optional):

```powershell
python manage.py createsuperuser
```

Start API:

```powershell
python manage.py runserver 0.0.0.0:8000
```

## Frontend setup

```powershell
cd "c:\Users\DELL\Downloads\POS\POS(1)\Frontend"
pnpm install
pnpm dev
```

Default API base: `http://127.0.0.1:8000/api/` (`Frontend/src/api/apiClient.ts`).

For the extended HR/Tax frontend bundle (same Figma UI, `api.js` client), set:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000/api/
```

## Purchase stock receipt (optional)

When marking a PO as `received`, send write-only `receipt_lines`:

```json
{
  "status": "received",
  "receipt_lines": [
    { "product_id": 1, "quantity": 50, "unit_cost": 120.00 }
  ]
}
```

## Validation checklist

1. Login via `POST /api/users/login/` or `POST /api/login/`
2. Create sale → inventory quantities decrease
3. Receive PO with `receipt_lines` → inventory increases
4. Run payroll calculate → lines reflect attendance + FBR slabs
5. `GET /api/tax/overview/?year=2026` returns sales + payroll tax data
6. `python manage.py check` passes

## Source projects merged

- `c:\Users\DELL\Downloads\POS` — operational POS/ERP backend + frontend
- `c:\Users\DELL\Downloads\aleehassystem (3)` — HR/Tax compliance reference (VendorVault backend patterns)
