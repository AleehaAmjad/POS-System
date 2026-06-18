import { compensationTemplates, type CompensationStructure } from './compensationTemplates';

/** Flattened catalog for HR compensation UI (no mock file). */
export const compensationStructures: CompensationStructure[] = compensationTemplates.flatMap((t) =>
  t.structures.map((s, i) => ({
    ...s,
    id: `${t.id}-${i}`,
    effectiveDate: new Date().toISOString().slice(0, 10),
    status: 'active' as const,
  }))
);

export type { CompensationStructure };
