import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/common/Button';
import { Save, Plus, Edit, Trash2, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router';
import { Modal } from '@/components/common/Modal';
import { getTaxTemplateById } from '@/constants/taxTemplates';
import { taxAPI, taxV1API, unwrapResults } from '@/services/api';

type TaxSlabRow = { id: number; from: number; to: number | null; rate: number; fiscalYear?: string };
type TaxRateRow = { id: number; code: string; name: string; rate: number; status: string };

export default function TaxConfiguration() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const isSetupMode = searchParams.get('setup') === 'true';
  const templateId = searchParams.get('template');
  const isScratchMode = searchParams.get('mode') === 'scratch';

  const [taxSlabs, setTaxSlabs] = useState<TaxSlabRow[]>(
    isScratchMode ? [] : [
      { id: 1, from: 0, to: 600000, rate: 0 },
      { id: 2, from: 600001, to: 1200000, rate: 5 },
      { id: 3, from: 1200001, to: 2400000, rate: 10 },
      { id: 4, from: 2400001, to: 3600000, rate: 15 },
      { id: 5, from: 3600001, to: 6000000, rate: 20 },
      { id: 6, from: 6000001, to: null, rate: 25 }
    ]
  );

  const [gstRates, setGstRates] = useState({
    standard: 18,
    reduced: 12,
    zero: 0
  });

  const [otherSettings, setOtherSettings] = useState({
    providentFund: 10,
    eobi: 1500,
    professionalTax: 200,
    autoCalculate: true,
    applyAnnual: false
  });

  // Load template data if template ID is provided
  useEffect(() => {
    if (templateId) {
      const template = getTaxTemplateById(templateId);
      if (template) {
        // Load tax slabs from template
        const slabsWithIds = template.slabs.map((slab, index) => ({
          id: index + 1,
          from: slab.from,
          to: slab.to,
          rate: slab.rate
        }));
        setTaxSlabs(slabsWithIds);

        // Load GST rates
        setGstRates({
          standard: template.settings.gstStandard,
          reduced: template.settings.gstReduced || 12,
          zero: template.settings.gstZero || 0
        });

        // Load other settings
        setOtherSettings({
          providentFund: template.settings.providentFund,
          eobi: template.settings.eobi,
          professionalTax: template.settings.professionalTax,
          autoCalculate: template.settings.autoCalculate,
          applyAnnual: template.settings.applyAnnualRebate
        });
      }
    }
  }, [templateId]);

  const [showAddRateModal, setShowAddRateModal] = useState(false);
  const [showAddSlabModal, setShowAddSlabModal] = useState(false);
  const [showEditSlabModal, setShowEditSlabModal] = useState(false);
  const [selectedSlab, setSelectedSlab] = useState<any>(null);
  const [newSlab, setNewSlab] = useState({ from: 0, to: 0, rate: 0 });
  const [taxRates, setTaxRates] = useState<TaxRateRow[]>([]);
  const [newRate, setNewRate] = useState({ name: '', rate: 0 });
  const [showEditRateModal, setShowEditRateModal] = useState(false);
  const [selectedRate, setSelectedRate] = useState<TaxRateRow | null>(null);
  const [editRate, setEditRate] = useState({ name: '', rate: 0, status: 'active' });

  const loadTaxConfiguration = async () => {
    const fy = String(new Date().getFullYear());

    // 1. Load Slabs
    try {
      const slabsRes = await taxAPI.slabs({ fiscal_year: fy, page_size: 500 });
      const slabs = unwrapResults(slabsRes.data) as Record<string, unknown>[];
      if (slabs.length > 0) {
        setTaxSlabs(
          slabs.map((s) => ({
            id: Number(s.id),
            from: Number(s.income_from ?? 0),
            to: s.income_to == null ? null : Number(s.income_to),
            rate: Number(s.rate_percent ?? 0),
            fiscalYear: String(s.fiscal_year ?? fy),
          }))
        );
      }
    } catch (e) {
      console.error('Error loading tax slabs:', e);
    }

    // 2. Load Tax Rates
    try {
      const ratesRes = await taxV1API.taxes({ page_size: 500 });
      const rates = unwrapResults(ratesRes.data) as Record<string, unknown>[];
      setTaxRates(
        rates.map((r) => ({
          id: Number(r.id),
          code: String(r.code ?? ''),
          name: String(r.name ?? ''),
          rate: Number(r.rate_percent ?? 0),
          status: r.is_active === false ? 'inactive' : 'active',
        }))
      );
    } catch (e) {
      console.error('Error loading tax rates:', e);
    }

    // 3. Load Configurations
    try {
      const configRes = await taxAPI.configuration({ fiscal_year: fy, page_size: 500 });
      const configs = unwrapResults(configRes.data) as Record<string, unknown>[];
      if (configs.length > 0) {
        const byKey = new Map(configs.map((c) => [String(c.config_key), c]));
        const num = (key: string, fallback: number) =>
          Number(byKey.get(key)?.config_value ?? fallback);
        const bool = (key: string, fallback: boolean) => {
          const v = byKey.get(key)?.config_value;
          if (v == null) return fallback;
          return String(v).toLowerCase() === 'true' || String(v) === '1';
        };
        setGstRates({
          standard: num('gst_standard', 18),
          reduced: num('gst_reduced', 12),
          zero: num('gst_zero', 0),
        });
        setOtherSettings({
          providentFund: num('provident_fund', 10),
          eobi: num('eobi', 1500),
          professionalTax: num('professional_tax', 200),
          autoCalculate: bool('auto_calculate', true),
          applyAnnual: bool('apply_annual', false),
        });
      }
    } catch (e) {
      console.error('Error loading tax configuration:', e);
    }
  };

  useEffect(() => {
    if (!templateId && !isScratchMode) {
      void loadTaxConfiguration();
    }
  }, [templateId, isScratchMode]);

  const handleSaveChanges = async () => {
    try {
      const fy = String(new Date().getFullYear());
      await taxAPI.saveConfigurationBulk({
        fiscal_year: fy,
        entries: [
          { config_key: 'gst_standard', config_value: String(gstRates.standard), tax_type: 'gst', description: 'Standard GST rate' },
          { config_key: 'gst_reduced', config_value: String(gstRates.reduced), tax_type: 'gst', description: 'Reduced GST rate' },
          { config_key: 'gst_zero', config_value: String(gstRates.zero), tax_type: 'gst', description: 'Zero GST rate' },
          { config_key: 'provident_fund', config_value: String(otherSettings.providentFund), tax_type: 'payroll', description: 'Provident fund %' },
          { config_key: 'eobi', config_value: String(otherSettings.eobi), tax_type: 'payroll', description: 'EOBI amount' },
          { config_key: 'professional_tax', config_value: String(otherSettings.professionalTax), tax_type: 'payroll', description: 'Professional tax' },
          { config_key: 'auto_calculate', config_value: String(otherSettings.autoCalculate), tax_type: 'general', description: 'Auto calculate tax' },
          { config_key: 'apply_annual', config_value: String(otherSettings.applyAnnual), tax_type: 'general', description: 'Apply annual rebate' },
        ],
      });
      const gstCodes = [
        { code: 'GST-STANDARD', name: 'GST Standard', rate: gstRates.standard },
        { code: 'GST-REDUCED', name: 'GST Reduced', rate: gstRates.reduced },
        { code: 'GST-ZERO', name: 'GST Zero', rate: gstRates.zero },
      ];
      for (const gst of gstCodes) {
        const existing = taxRates.find((r) => r.code === gst.code);
        const payload = {
          code: gst.code,
          name: gst.name,
          tax_type: 'percentage',
          application: 'exclusive',
          compound: false,
          rate_percent: String(gst.rate),
          fixed_amount: '0.00',
          currency_code: 'PKR',
          is_active: true,
        };
        try {
          if (existing) {
            await taxV1API.updateTax(existing.id, payload);
          } else {
            await taxV1API.createTax(payload);
          }
        } catch (err) {
          try {
            const freshRatesRes = await taxV1API.taxes({ page_size: 500 });
            const freshRates = unwrapResults(freshRatesRes.data) as any[];
            const matching = freshRates.find((r) => r.code === gst.code);
            if (matching) {
              await taxV1API.updateTax(matching.id, payload);
            } else {
              throw err;
            }
          } catch {
            throw err;
          }
        }
      }
      await loadTaxConfiguration();
      alert('Tax configuration saved successfully!');
    } catch (e: unknown) {
      console.error('Save configuration error details:', e);
      alert('Could not save tax configuration. Check your permissions and try again.');
    }
  };

  const handleAddRate = () => {
    setShowAddRateModal(true);
  };

  const handleEditRate = (rate: TaxRateRow) => {
    setSelectedRate(rate);
    setEditRate({
      name: rate.name,
      rate: rate.rate,
      status: rate.status
    });
    setShowEditRateModal(true);
  };

  const handleUpdateRate = async () => {
    if (!selectedRate) return;
    if (!editRate.name.trim()) {
      alert('Enter a tax rate name.');
      return;
    }
    try {
      await taxV1API.updateTax(selectedRate.id, {
        code: selectedRate.code,
        name: editRate.name.trim(),
        tax_type: 'percentage',
        application: 'exclusive',
        compound: false,
        rate_percent: String(editRate.rate),
        fixed_amount: '0.00',
        currency_code: 'PKR',
        is_active: editRate.status === 'active',
      });
      setTaxRates(taxRates.map(r =>
        r.id === selectedRate.id
          ? { ...r, name: editRate.name.trim(), rate: editRate.rate, status: editRate.status }
          : r
      ));
      setShowEditRateModal(false);
      setSelectedRate(null);
      alert('Tax rate updated successfully!');
    } catch {
      alert('Could not update tax rate.');
    }
  };

  const handleDeleteRate = async (id: number) => {
    if (!confirm('Are you sure you want to delete this tax rate?')) return;
    try {
      await taxV1API.deleteTax(id);
      setTaxRates(taxRates.filter(r => r.id !== id));
      alert('Tax rate deleted successfully!');
    } catch {
      alert('Could not delete tax rate.');
    }
  };

  const handleAddSlab = async () => {
    try {
      const { data } = await taxAPI.createSlab({
        fiscal_year: String(new Date().getFullYear()),
        income_from: String(newSlab.from),
        income_to: newSlab.to ? String(newSlab.to) : null,
        fixed_tax: '0.00',
        rate_percent: String(newSlab.rate),
        is_active: true,
      });
      const slab = {
        id: Number(data.id),
        from: Number(data.income_from ?? newSlab.from),
        to: data.income_to == null ? null : Number(data.income_to),
        rate: Number(data.rate_percent ?? newSlab.rate),
      };
      setTaxSlabs([...taxSlabs, slab]);
      setShowAddSlabModal(false);
      setNewSlab({ from: 0, to: 0, rate: 0 });
      alert('Tax slab added successfully!');
    } catch {
      alert('Could not save tax slab to database.');
    }
  };

  const handleEditSlab = (slab: any) => {
    setSelectedSlab(slab);
    setNewSlab({
      from: slab.from,
      to: slab.to || 0,
      rate: slab.rate
    });
    setShowEditSlabModal(true);
  };

  const handleUpdateSlab = async () => {
    try {
      await taxAPI.updateSlab(selectedSlab.id, {
        income_from: String(newSlab.from),
        income_to: newSlab.to ? String(newSlab.to) : null,
        rate_percent: String(newSlab.rate),
      });
      setTaxSlabs(taxSlabs.map(s =>
        s.id === selectedSlab.id
          ? { ...s, from: newSlab.from, to: newSlab.to || null, rate: newSlab.rate }
          : s
      ));
      setShowEditSlabModal(false);
      setNewSlab({ from: 0, to: 0, rate: 0 });
      alert('Tax slab updated successfully!');
    } catch {
      alert('Could not update tax slab.');
    }
  };

  const handleDeleteSlab = async (id: number) => {
    if (!confirm('Are you sure you want to delete this tax slab?')) return;
    try {
      await taxAPI.deleteSlab(id);
      setTaxSlabs(taxSlabs.filter(s => s.id !== id));
      alert('Tax slab deleted successfully!');
    } catch {
      alert('Could not delete tax slab from database.');
    }
  };

  const handleCreateRate = async () => {
    if (!newRate.name.trim()) {
      alert('Enter a tax rate name.');
      return;
    }
    try {
      const code = newRate.name
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 40) || `TAX-${Date.now()}`;
      const { data } = await taxV1API.createTax({
        code,
        name: newRate.name.trim(),
        tax_type: 'percentage',
        application: 'exclusive',
        compound: false,
        rate_percent: String(newRate.rate),
        fixed_amount: '0.00',
        currency_code: 'PKR',
        is_active: true,
      });
      setTaxRates((prev) => [
        ...prev,
        {
          id: Number(data.id),
          code: String(data.code ?? code),
          name: String(data.name ?? newRate.name),
          rate: Number(data.rate_percent ?? newRate.rate),
          status: 'active',
        },
      ]);
      setNewRate({ name: '', rate: 0 });
      setShowAddRateModal(false);
      await loadTaxConfiguration();
      alert('New tax rate added successfully!');
    } catch (err: unknown) {
      const e = err as { response?: { data?: unknown } };
      alert(`Could not save tax rate. ${JSON.stringify(e.response?.data ?? 'Code/name may already exist.')}`);
    }
  };

  const handleContinueSetup = () => {
    if (taxSlabs.length === 0) {
      alert('Please add at least one tax slab before continuing.');
      return;
    }
    alert('Tax configuration saved successfully!');
    navigate('/setup?step=5');
  };

  const handleBackToWelcome = () => {
    navigate('/setup/tax-welcome');
  };

  return (
    <Layout userRole="accountant">
      <div className="space-y-6">
        {/* Setup Mode Banner */}
        {isSetupMode && (
          <div className="bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-lg p-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <h3 className="text-xl">Setup Mode: Tax Configuration</h3>
                </div>
                <p className="text-blue-100 mb-4">
                  {templateId 
                    ? `Configuring tax settings using "${getTaxTemplateById(templateId)?.name}" template. You can customize any values below.`
                    : isScratchMode
                    ? 'Starting from scratch. Add your custom tax slabs and settings below.'
                    : 'Configure your tax rules, slabs, and compliance settings for payroll processing.'}
                </p>
                <div className="flex items-center gap-3">
                  <Button 
                    variant="secondary" 
                    onClick={handleBackToWelcome}
                    className="bg-white/20 hover:bg-white/30 text-white border-white/40"
                  >
                    ← Back to Template Selection
                  </Button>
                  <Button 
                    variant="primary" 
                    onClick={handleContinueSetup}
                    className="bg-white text-blue-600 hover:bg-blue-50"
                  >
                    Save & Continue to Payroll Policies
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Empty State for Scratch Mode */}
        {isScratchMode && taxSlabs.length === 0 && (
          <div className="bg-amber-50 border-l-4 border-amber-500 p-6 rounded-lg">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-6 h-6 text-amber-600 flex-shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-medium text-amber-900 mb-1">
                  No Tax Slabs Configured
                </h4>
                <p className="text-sm text-amber-800 mb-3">
                  You're starting from scratch. Add your first tax slab to begin configuring your tax structure.
                </p>
                <Button 
                  variant="primary" 
                  size="sm" 
                  icon={Plus}
                  onClick={() => setShowAddSlabModal(true)}
                >
                  Add Your First Tax Slab
                </Button>
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-gray-900 mb-1">Tax Configuration</h1>
            <p className="text-gray-600">Configure tax rates and slabs</p>
          </div>
          <Button variant="primary" icon={Save} onClick={handleSaveChanges}>Save Changes</Button>
        </div>

        {/* GST/VAT Configuration */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-gray-900">GST/VAT Rates</h2>
            <Button variant="secondary" size="sm" icon={Plus} onClick={handleAddRate}>Add Rate</Button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm text-gray-700 mb-2">Standard Rate (%)</label>
              <input
                type="number"
                value={gstRates.standard}
                onChange={(e) => setGstRates({ ...gstRates, standard: parseFloat(e.target.value) || 0 })}
                step="0.1"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">Reduced Rate (%)</label>
              <input
                type="number"
                value={gstRates.reduced}
                onChange={(e) => setGstRates({ ...gstRates, reduced: parseFloat(e.target.value) || 0 })}
                step="0.1"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">Zero Rate (%)</label>
              <input
                type="number"
                value={gstRates.zero}
                onChange={(e) => setGstRates({ ...gstRates, zero: parseFloat(e.target.value) || 0 })}
                step="0.1"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Saved Tax Rates */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-gray-900">Saved Tax Rates</h2>
            <span className="text-sm text-gray-500">{taxRates.length} rate(s)</span>
          </div>
          {taxRates.length === 0 ? (
            <p className="text-sm text-gray-600">No saved tax rates yet. Use Add Rate to create one.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left px-4 py-3 text-sm text-gray-600">Code</th>
                    <th className="text-left px-4 py-3 text-sm text-gray-600">Name</th>
                    <th className="text-left px-4 py-3 text-sm text-gray-600">Rate</th>
                    <th className="text-left px-4 py-3 text-sm text-gray-600">Status</th>
                    <th className="text-left px-4 py-3 text-sm text-gray-600">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {taxRates.map((rate) => (
                    <tr key={rate.id} className="border-b border-gray-100">
                      <td className="px-4 py-3 text-sm text-gray-900">{rate.code}</td>
                      <td className="px-4 py-3 text-sm text-gray-900">{rate.name}</td>
                      <td className="px-4 py-3 text-sm text-gray-900">{rate.rate}%</td>
                      <td className="px-4 py-3 text-sm text-gray-900">{rate.status}</td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <button 
                            className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                            onClick={() => handleEditRate(rate)}
                            title="Edit Rate"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button 
                            className="p-1 text-red-600 hover:bg-red-50 rounded"
                            onClick={() => handleDeleteRate(rate.id)}
                            title="Delete Rate"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Income Tax Slabs */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-gray-900">Income Tax Slabs</h2>
            <Button variant="secondary" size="sm" icon={Plus} onClick={() => setShowAddSlabModal(true)}>Add Slab</Button>
          </div>
          {taxSlabs.length === 0 ? (
            <div className="text-center py-12">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-gray-100 rounded-full mb-4">
                <AlertCircle className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-gray-900 mb-2">No Tax Slabs Configured</h3>
              <p className="text-gray-600 mb-4">
                Add tax slabs to define income tax rates for different income brackets.
              </p>
              <Button 
                variant="primary" 
                icon={Plus}
                onClick={() => setShowAddSlabModal(true)}
              >
                Add Your First Tax Slab
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left px-4 py-3 text-sm text-gray-600">From (PKR)</th>
                    <th className="text-left px-4 py-3 text-sm text-gray-600">To (PKR)</th>
                    <th className="text-left px-4 py-3 text-sm text-gray-600">Tax Rate (%)</th>
                    <th className="text-left px-4 py-3 text-sm text-gray-600">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {taxSlabs.map((slab) => (
                    <tr key={slab.id} className="border-b border-gray-100">
                      <td className="px-4 py-3 text-sm text-gray-900">{slab.from.toLocaleString()}</td>
                      <td className="px-4 py-3 text-sm text-gray-900">{slab.to ? slab.to.toLocaleString() : 'Above'}</td>
                      <td className="px-4 py-3 text-sm text-gray-900">{slab.rate}%</td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <button 
                            className="p-1 text-blue-600 hover:bg-blue-50 rounded"
                            onClick={() => handleEditSlab(slab)}
                            title="Edit Slab"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button 
                            className="p-1 text-red-600 hover:bg-red-50 rounded"
                            onClick={() => handleDeleteSlab(slab.id)}
                            title="Delete Slab"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Other Tax Settings */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-gray-900 mb-4">Other Tax Settings</h2>
          <div className="space-y-4 max-w-2xl">
            <div>
              <label className="block text-sm text-gray-700 mb-2">Provident Fund Rate (%)</label>
              <input
                type="number"
                value={otherSettings.providentFund}
                onChange={(e) => setOtherSettings({ ...otherSettings, providentFund: parseFloat(e.target.value) || 0 })}
                step="0.1"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">EOBI Contribution (PKR)</label>
              <input
                type="number"
                value={otherSettings.eobi}
                onChange={(e) => setOtherSettings({ ...otherSettings, eobi: parseInt(e.target.value) || 0 })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">Professional Tax (PKR/Month)</label>
              <input
                type="number"
                value={otherSettings.professionalTax}
                onChange={(e) => setOtherSettings({ ...otherSettings, professionalTax: parseInt(e.target.value) || 0 })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="flex items-center gap-2">
              <input 
                type="checkbox" 
                id="auto-calculate" 
                checked={otherSettings.autoCalculate}
                onChange={(e) => setOtherSettings({ ...otherSettings, autoCalculate: e.target.checked })}
                className="w-4 h-4 text-blue-600" 
              />
              <label htmlFor="auto-calculate" className="text-sm text-gray-700">Auto-calculate tax on salary changes</label>
            </div>
            <div className="flex items-center gap-2">
              <input 
                type="checkbox" 
                id="apply-annual" 
                checked={otherSettings.applyAnnual}
                onChange={(e) => setOtherSettings({ ...otherSettings, applyAnnual: e.target.checked })}
                className="w-4 h-4 text-blue-600" 
              />
              <label htmlFor="apply-annual" className="text-sm text-gray-700">Apply annual tax rebate automatically</label>
            </div>
          </div>
        </div>

        <Button variant="primary" icon={Save} onClick={handleSaveChanges}>Save All Changes</Button>

        {/* Add Rate Modal */}
        <Modal isOpen={showAddRateModal} onClose={() => setShowAddRateModal(false)} title="Add GST/VAT Rate">
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-700 mb-2">Rate Name</label>
              <input
                type="text"
                placeholder="e.g., Luxury Tax"
                value={newRate.name}
                onChange={(e) => setNewRate({ ...newRate, name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">Rate Percentage (%)</label>
              <input
                type="number"
                placeholder="e.g., 25"
                step="0.1"
                value={newRate.rate}
                onChange={(e) => setNewRate({ ...newRate, rate: parseFloat(e.target.value) || 0 })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="flex gap-3 justify-end">
              <Button variant="secondary" onClick={() => setShowAddRateModal(false)}>Cancel</Button>
              <Button variant="primary" onClick={handleCreateRate}>Add Rate</Button>
            </div>
          </div>
        </Modal>

        {/* Edit Rate Modal */}
        <Modal isOpen={showEditRateModal} onClose={() => setShowEditRateModal(false)} title="Edit Tax Rate">
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-700 mb-2">Rate Name</label>
              <input
                type="text"
                placeholder="e.g., Luxury Tax"
                value={editRate.name}
                onChange={(e) => setEditRate({ ...editRate, name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">Rate Percentage (%)</label>
              <input
                type="number"
                placeholder="e.g., 25"
                step="0.1"
                value={editRate.rate}
                onChange={(e) => setEditRate({ ...editRate, rate: parseFloat(e.target.value) || 0 })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">Status</label>
              <select
                value={editRate.status}
                onChange={(e) => setEditRate({ ...editRate, status: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div className="flex gap-3 justify-end">
              <Button variant="secondary" onClick={() => setShowEditRateModal(false)}>Cancel</Button>
              <Button variant="primary" onClick={handleUpdateRate}>Update Rate</Button>
            </div>
          </div>
        </Modal>

        {/* Add Slab Modal */}
        <Modal isOpen={showAddSlabModal} onClose={() => setShowAddSlabModal(false)} title="Add Tax Slab">
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-700 mb-2">From Amount (PKR)</label>
              <input
                type="number"
                value={newSlab.from}
                onChange={(e) => setNewSlab({ ...newSlab, from: parseInt(e.target.value) || 0 })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">To Amount (PKR) - Leave 0 for "Above"</label>
              <input
                type="number"
                value={newSlab.to}
                onChange={(e) => setNewSlab({ ...newSlab, to: parseInt(e.target.value) || 0 })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">Tax Rate (%)</label>
              <input
                type="number"
                value={newSlab.rate}
                onChange={(e) => setNewSlab({ ...newSlab, rate: parseFloat(e.target.value) || 0 })}
                step="0.1"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="flex gap-3 justify-end">
              <Button variant="secondary" onClick={() => setShowAddSlabModal(false)}>Cancel</Button>
              <Button variant="primary" onClick={handleAddSlab}>Add Slab</Button>
            </div>
          </div>
        </Modal>

        {/* Edit Slab Modal */}
        <Modal isOpen={showEditSlabModal} onClose={() => setShowEditSlabModal(false)} title="Edit Tax Slab">
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-700 mb-2">From Amount (PKR)</label>
              <input
                type="number"
                value={newSlab.from}
                onChange={(e) => setNewSlab({ ...newSlab, from: parseInt(e.target.value) || 0 })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">To Amount (PKR) - Leave 0 for "Above"</label>
              <input
                type="number"
                value={newSlab.to}
                onChange={(e) => setNewSlab({ ...newSlab, to: parseInt(e.target.value) || 0 })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">Tax Rate (%)</label>
              <input
                type="number"
                value={newSlab.rate}
                onChange={(e) => setNewSlab({ ...newSlab, rate: parseFloat(e.target.value) || 0 })}
                step="0.1"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="flex gap-3 justify-end">
              <Button variant="secondary" onClick={() => setShowEditSlabModal(false)}>Cancel</Button>
              <Button variant="primary" onClick={handleUpdateSlab}>Update Slab</Button>
            </div>
          </div>
        </Modal>
      </div>
    </Layout>
  );
}
