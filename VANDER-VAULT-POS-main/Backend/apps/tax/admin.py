from django.contrib import admin

from .models import FBRTaxSlab, TaxAlert, TaxAuditLog, TaxConfiguration, TaxFiling

admin.site.register(FBRTaxSlab)
admin.site.register(TaxConfiguration)
admin.site.register(TaxFiling)
admin.site.register(TaxAlert)
admin.site.register(TaxAuditLog)
