from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import (
    AccountViewSet,
    AccountingDocumentViewSet,
    BalanceSheetView,
    BankAccountViewSet,
    CashFlowSummaryView,
    JournalEntryViewSet,
    LedgerView,
    ProfitLossView,
    TrialBalanceView,
)

router = DefaultRouter()
router.register(r'accounts', AccountViewSet, basename='acct-accounts')
router.register(r'journal-entries', JournalEntryViewSet, basename='acct-journals')
router.register(r'bank-accounts', BankAccountViewSet, basename='acct-banks')
router.register(r'documents', AccountingDocumentViewSet, basename='acct-documents')

urlpatterns = [
    path('trial-balance/', TrialBalanceView.as_view(), name='acct-trial-balance'),
    path('ledger/', LedgerView.as_view(), name='acct-ledger'),
    path('reports/profit-loss/', ProfitLossView.as_view(), name='acct-profit-loss'),
    path('reports/balance-sheet/', BalanceSheetView.as_view(), name='acct-balance-sheet'),
    path('reports/cash-flow/', CashFlowSummaryView.as_view(), name='acct-cash-flow'),
    path('', include(router.urls)),
]
