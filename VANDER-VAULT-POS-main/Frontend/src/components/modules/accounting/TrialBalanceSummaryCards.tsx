import React, { useEffect, useState } from 'react';
import { Card } from '@/app/components/ui/card';
import { fetchTrialBalance } from '@/services/accountingService';

export const TrialBalanceSummaryCards: React.FC = () => {
  const [totals, setTotals] = useState<{ debit: number; credit: number; balanced: boolean } | null>(
    null,
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const tb = await fetchTrialBalance();
        if (!cancelled) setTotals(tb.totals);
      } catch {
        if (!cancelled) setTotals(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!totals) {
    return <p className="text-sm text-slate-500">Loading period summary...</p>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <Card className="p-6 border-slate-200">
        <p className="text-sm text-slate-600">Trial balance - total debit</p>
        <h3 className="text-3xl font-bold text-slate-900 mt-2">{totals.debit.toFixed(2)}</h3>
      </Card>
      <Card className="p-6 border-slate-200">
        <p className="text-sm text-slate-600">Trial balance - total credit</p>
        <h3 className="text-3xl font-bold text-slate-900 mt-2">{totals.credit.toFixed(2)}</h3>
      </Card>
      <Card className="p-6 border-slate-200">
        <p className="text-sm text-slate-600">Double-entry status</p>
        <h3 className="text-3xl font-bold text-slate-900 mt-2">{totals.balanced ? 'Balanced' : 'Review'}</h3>
      </Card>
    </div>
  );
};
