// Tax Templates for Quick Setup
// Users can choose a template based on jurisdiction and business type

export interface TaxSlab {
  from: number;
  to: number | null;
  rate: number;
}

export interface TaxSettings {
  providentFund: number;
  eobi: number;
  professionalTax: number;
  gstStandard: number;
  gstReduced?: number;
  gstZero?: number;
  autoCalculate: boolean;
  applyAnnualRebate: boolean;
}

export interface TaxTemplate {
  id: string;
  name: string;
  jurisdiction: string;
  description: string;
  taxYear: number;
  slabs: TaxSlab[];
  settings: TaxSettings;
}

export const taxTemplates: TaxTemplate[] = [
  // Pakistan Standard (FBR 2024)
  {
    id: 'pakistan-standard',
    name: 'Pakistan - Standard (FBR 2024)',
    jurisdiction: 'Pakistan',
    description: 'Standard Pakistan tax rates for Tax Year 2024 as per FBR guidelines',
    taxYear: 2024,
    slabs: [
      { from: 0, to: 600000, rate: 0 },
      { from: 600001, to: 1200000, rate: 5 },
      { from: 1200001, to: 2400000, rate: 10 },
      { from: 2400001, to: 3600000, rate: 15 },
      { from: 3600001, to: 6000000, rate: 20 },
      { from: 6000001, to: null, rate: 25 }
    ],
    settings: {
      providentFund: 10,
      eobi: 1500,
      professionalTax: 200,
      gstStandard: 18,
      gstReduced: 12,
      gstZero: 0,
      autoCalculate: true,
      applyAnnualRebate: false
    }
  },

  // Pakistan Government Sector
  {
    id: 'pakistan-government',
    name: 'Pakistan - Government/Public Sector',
    jurisdiction: 'Pakistan - Government',
    description: 'Government employees with GP Fund (General Provident Fund) instead of EOBI',
    taxYear: 2024,
    slabs: [
      { from: 0, to: 600000, rate: 0 },
      { from: 600001, to: 1200000, rate: 5 },
      { from: 1200001, to: 2400000, rate: 10 },
      { from: 2400001, to: 3600000, rate: 15 },
      { from: 3600001, to: 6000000, rate: 20 },
      { from: 6000001, to: null, rate: 25 }
    ],
    settings: {
      providentFund: 10, // GP Fund
      eobi: 0, // Government employees don't contribute to EOBI
      professionalTax: 0,
      gstStandard: 18,
      gstReduced: 12,
      gstZero: 0,
      autoCalculate: true,
      applyAnnualRebate: false
    }
  },

  // Pakistan IT/Software Export (Reduced Rates)
  {
    id: 'pakistan-it-export',
    name: 'Pakistan - IT/Software Export',
    jurisdiction: 'Pakistan - IT Sector',
    description: 'Reduced tax rates for IT and IT-enabled services (0.25% to 1% on exports)',
    taxYear: 2024,
    slabs: [
      { from: 0, to: 600000, rate: 0 },
      { from: 600001, to: 1200000, rate: 0.75 }, // Reduced for IT sector
      { from: 1200001, to: 2400000, rate: 1.5 },
      { from: 2400001, to: 3600000, rate: 2.5 },
      { from: 3600001, to: 6000000, rate: 3.5 },
      { from: 6000001, to: null, rate: 4 }
    ],
    settings: {
      providentFund: 10,
      eobi: 1500,
      professionalTax: 0,
      gstStandard: 0, // IT exports are generally GST exempt
      gstReduced: 0,
      gstZero: 0,
      autoCalculate: true,
      applyAnnualRebate: false
    }
  },

  // Pakistan Manufacturing/Industrial
  {
    id: 'pakistan-manufacturing',
    name: 'Pakistan - Manufacturing/Industrial',
    jurisdiction: 'Pakistan - Manufacturing',
    description: 'Manufacturing sector with standard rates, EOBI, and industrial tax compliance',
    taxYear: 2024,
    slabs: [
      { from: 0, to: 600000, rate: 0 },
      { from: 600001, to: 1200000, rate: 5 },
      { from: 1200001, to: 2400000, rate: 10 },
      { from: 2400001, to: 3600000, rate: 15 },
      { from: 3600001, to: 6000000, rate: 20 },
      { from: 6000001, to: null, rate: 25 }
    ],
    settings: {
      providentFund: 10,
      eobi: 1500,
      professionalTax: 200,
      gstStandard: 18,
      gstReduced: 12,
      gstZero: 0,
      autoCalculate: true,
      applyAnnualRebate: false
    }
  },

  // Pakistan Retail/Trading
  {
    id: 'pakistan-retail',
    name: 'Pakistan - Retail/Trading',
    jurisdiction: 'Pakistan - Retail',
    description: 'Retail businesses with sales tax collection and standard income tax rates',
    taxYear: 2024,
    slabs: [
      { from: 0, to: 600000, rate: 0 },
      { from: 600001, to: 1200000, rate: 5 },
      { from: 1200001, to: 2400000, rate: 10 },
      { from: 2400001, to: 3600000, rate: 15 },
      { from: 3600001, to: 6000000, rate: 20 },
      { from: 6000001, to: null, rate: 25 }
    ],
    settings: {
      providentFund: 8, // Often lower in retail sector
      eobi: 1500,
      professionalTax: 200,
      gstStandard: 18,
      gstReduced: 12,
      gstZero: 0,
      autoCalculate: true,
      applyAnnualRebate: false
    }
  },

  // Pakistan SME/Small Business
  {
    id: 'pakistan-sme',
    name: 'Pakistan - SME/Small Business',
    jurisdiction: 'Pakistan - SME',
    description: 'Simplified tax structure for small and medium enterprises',
    taxYear: 2024,
    slabs: [
      { from: 0, to: 600000, rate: 0 },
      { from: 600001, to: 1200000, rate: 5 },
      { from: 1200001, to: 2400000, rate: 10 },
      { from: 2400001, to: 3600000, rate: 15 },
      { from: 3600001, to: 6000000, rate: 20 },
      { from: 6000001, to: null, rate: 25 }
    ],
    settings: {
      providentFund: 0, // Optional for small businesses
      eobi: 1500, // Mandatory if 10+ employees
      professionalTax: 0,
      gstStandard: 18,
      gstReduced: 12,
      gstZero: 0,
      autoCalculate: true,
      applyAnnualRebate: false
    }
  },
];

// Helper function to get template by ID
export const getTaxTemplateById = (id: string): TaxTemplate | undefined => {
  return taxTemplates.find(template => template.id === id);
};

// Helper function to calculate tax for a given annual income using a template
export const calculateTaxFromTemplate = (
  templateId: string,
  annualIncome: number
): number => {
  const template = getTaxTemplateById(templateId);
  if (!template) return 0;

  let totalTax = 0;
  let previousSlabMax = 0;

  for (const slab of template.slabs) {
    if (annualIncome <= previousSlabMax) break;

    const slabMin = slab.from;
    const slabMax = slab.to || Infinity;
    
    if (annualIncome > slabMin) {
      const taxableInSlab = Math.min(annualIncome, slabMax) - slabMin;
      const taxInSlab = (taxableInSlab * slab.rate) / 100;
      totalTax += taxInSlab;
    }

    previousSlabMax = slabMax;
  }

  return Math.round(totalTax);
};
