import { useEffect, useState } from 'react';
import { fetchTaxOverview, type TaxOverview } from '@/services/taxService';

export function useTaxOverview(year: number) {
  const [overview, setOverview] = useState<TaxOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetchTaxOverview(year)
      .then((o) => {
        if (!cancelled) setOverview(o);
      })
      .catch((e: Error) => {
        if (!cancelled) {
          setOverview(null);
          setError(e);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [year]);

  return { overview, loading, error };
}
