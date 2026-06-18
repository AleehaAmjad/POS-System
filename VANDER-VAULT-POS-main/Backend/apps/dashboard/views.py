from calendar import month_abbr
from datetime import timedelta
from decimal import Decimal

from django.db import connection
from collections import defaultdict

from django.db.models import Count, F, Sum
from django.db.models.functions import TruncMonth
from django.utils import timezone
from rest_framework import permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from core.mixins import OrmTenantContextMixin
from apps.inventory.models import Product
from apps.manufacturing.models import ProductionOrder
from apps.procurement.models import PurchaseOrder
from apps.sales.models import Sale, SaleItem
from apps.users.models import User


class DashboardSummaryView(OrmTenantContextMixin, APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        store = request.user.store
        now = timezone.now()

        sales_qs = Sale.objects.filter(store=store, status='completed')
        revenue = sales_qs.aggregate(v=Sum('total_amount'))['v'] or Decimal('0')
        expenses = PurchaseOrder.objects.filter(store=store, status='received').aggregate(
            v=Sum('total_amount')
        )['v'] or Decimal('0')
        profit = revenue - expenses

        user_count = User.objects.filter(store=store).count()

        try:
            connection.ensure_connection()
            db_ok = True
        except Exception:
            db_ok = False
        system_health = Decimal('99.5') if db_ok else Decimal('72.0')

        six_months_start = (now.replace(day=1) - timedelta(days=180)).replace(day=1)
        trend_raw = (
            sales_qs.filter(created_at__gte=six_months_start)
            .annotate(m=TruncMonth('created_at'))
            .values('m')
            .annotate(
                sales=Sum('total_amount'),
                purchases=Sum('subtotal_amount'),
            )
            .order_by('m')
        )
        revenue_trend = []
        for row in trend_raw:
            s_amt = float(row['sales'] or 0)
            p_amt = float(row['purchases'] or 0)
            revenue_trend.append(
                {
                    'month': month_abbr[row['m'].month][:3] if row['m'] else '',
                    'sales': s_amt,
                    'purchases': p_amt,
                    'profit': max(s_amt - p_amt * 0.3, 0.0),
                }
            )
        if not revenue_trend:
            revenue_trend = [
                {'month': 'Jan', 'sales': 0.0, 'purchases': 0.0, 'profit': 0.0},
                {'month': 'Feb', 'sales': 0.0, 'purchases': 0.0, 'profit': 0.0},
            ]

        branch_performance = [
            {
                'name': store.name,
                'revenue': float(revenue),
                'profit': float(profit),
            }
        ]

        growth_raw = (
            User.objects.filter(store=store)
            .annotate(m=TruncMonth('date_joined'))
            .values('m')
            .annotate(users=Count('id'))
            .order_by('m')
        )
        user_growth = [
            {'month': month_abbr[row['m'].month][:3] if row['m'] else '', 'users': row['users']}
            for row in growth_raw
        ][-6:]
        if not user_growth:
            user_growth = [{'month': 'Jan', 'users': user_count}]

        recent_sales = list(sales_qs.order_by('-created_at')[:8])
        recent_activity = [
            {
                'id': str(s.id),
                'type': 'sale',
                'message': f'Sale #{s.id} completed — {s.customer_name}',
                'at': s.created_at.isoformat(),
            }
            for s in recent_sales
        ]

        tx_today = sales_qs.filter(created_at__date=now.date()).count()
        today_total = sales_qs.filter(created_at__date=now.date()).aggregate(v=Sum('total_amount'))['v'] or Decimal('0')

        top_products_today = list(
            SaleItem.objects.filter(
                sale__store=store,
                sale__status='completed',
                sale__created_at__date=now.date(),
            )
            .values('product__name')
            .annotate(qty=Sum('quantity'))
            .order_by('-qty')[:5]
        )

        products = Product.objects.filter(store=store)
        low_stock = products.filter(quantity__lt=F('reorder_level')).count()
        stock_value = sum((p.quantity * p.price) for p in products) if products.exists() else Decimal('0')

        mfg_active = ProductionOrder.objects.filter(store=store).exclude(status='completed').count()
        mfg_done_today = ProductionOrder.objects.filter(
            store=store, status='completed', updated_at__date=now.date()
        ).count()

        stock_movement = []
        for i in range(6, -1, -1):
            d = now.date() - timedelta(days=i)
            stock_movement.append(
                {
                    'date': d.strftime('%b %d'),
                    'inbound': 0,
                    'outbound': 0,
                }
            )

        cat_map: dict[str, dict] = defaultdict(lambda: {'items': 0, 'value': Decimal('0')})
        for p in products.select_related('category'):
            cname = p.category.name if p.category else '—'
            cat_map[cname]['items'] += 1
            cat_map[cname]['value'] += Decimal(p.quantity) * Decimal(p.price)
        cat_rows = sorted(
            [{'category__name': k, 'items': v['items'], 'value': v['value']} for k, v in cat_map.items()],
            key=lambda r: r['value'],
            reverse=True,
        )[:12]
        if not cat_rows:
            cat_rows = [{'category__name': None, 'items': 0, 'value': Decimal('0')}]

        payload = {
            'super_admin': {
                'totalRevenue': float(revenue),
                'totalProfit': float(profit),
                'totalUsers': user_count,
                'systemHealth': float(system_health),
                'activeBranches': 1,
                'totalTransactions': sales_qs.count(),
            },
            'admin': {
                'branchRevenue': float(revenue),
                'branchProfit': float(profit),
                'activeUsers': user_count,
                'pendingApprovals': 0,
                'todaySales': float(today_total),
            },
            'cashier': {
                'todaySales': float(today_total),
                'transactionsToday': tx_today,
                'pendingPayments': Sale.objects.filter(store=store, status='pending').count(),
                'averageTicket': float(today_total / tx_today) if tx_today else 0.0,
            },
            'inventory_officer': {
                'totalItems': products.count(),
                'lowStockItems': low_stock,
                'pendingTransfers': 0,
                'stockValue': float(stock_value),
            },
            'manufacturing_manager': {
                'activeOrders': mfg_active,
                'completedToday': mfg_done_today,
                'wipValue': 0.0,
                'efficiency': (
                    round(100.0 * ProductionOrder.objects.filter(store=store, status='completed').count() / max(ProductionOrder.objects.filter(store=store).count(), 1), 1)
                ),
            },
            'revenue_trend': revenue_trend,
            'branch_performance': branch_performance,
            'user_growth': user_growth,
            'recent_activity': recent_activity,
            'system_components': [
                {'name': 'API', 'value': float(system_health), 'color': '#10b981'},
                {'name': 'Database', 'value': 98.5 if db_ok else 60.0, 'color': '#3b82f6'},
                {'name': 'Storage', 'value': 97.8, 'color': '#8b5cf6'},
                {'name': 'Network', 'value': 99.8, 'color': '#f59e0b'},
            ],
            'recent_transactions': [
                {
                    'id': f'TXN-{s.id}',
                    'date': s.created_at.date().isoformat(),
                    'customer': s.customer_name,
                    'amount': float(s.total_amount),
                    'status': s.status,
                    'items': s.items.count(),
                    'paymentMethod': s.payment_method,
                }
                for s in recent_sales[:5]
            ],
            'top_products_today': [
                {'name': row['product__name'] or '—', 'qty': int(row['qty'] or 0)}
                for row in top_products_today
            ],
            'stock_movement': stock_movement,
            'category_distribution': [
                {
                    'category': row.get('category__name') or '—',
                    'items': row['items'],
                    'value': float(row['value'] or 0),
                }
                for row in cat_rows
            ],
        }
        return Response(payload)
