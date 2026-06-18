import { useState, useEffect, useCallback } from 'react';
import { Layout } from '@/components/layout/Layout';
import { Table } from '@/components/common/Table';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { Plus, Edit, Trash2 } from 'lucide-react';
import { taxV1API, unwrapResults } from '@/services/api';

type Row = {
  id: string;
  productCode: string;
  productName: string;
  category: string;
  gstRate: number;
  salesTaxRate: number;
  status: 'active' | 'inactive';
};

function mapApiToRow(m: {
  id: number;
  product_code: string;
  product_name: string;
  category?: string;
  status: string;
  taxes_detail?: { rate_percent?: string | number }[];
}): Row {
  const pctSum = (m.taxes_detail || []).reduce(
    (s, t) => s + Number(t.rate_percent ?? 0),
    0
  );
  return {
    id: String(m.id),
    productCode: m.product_code,
    productName: m.product_name,
    category: m.category || '',
    gstRate: pctSum,
    salesTaxRate: 0,
    status: m.status === 'inactive' ? 'inactive' : 'active',
  };
}

export default function ProductTaxMapping() {
  const [mappings, setMappings] = useState<Row[]>([]);

  const loadMappings = useCallback(async () => {
    try {
      const { data } = await taxV1API.productMappings({ page_size: 500 });
      const raw = unwrapResults(data) as Parameters<typeof mapApiToRow>[0][];
      setMappings(raw.map(mapApiToRow));
    } catch {
      setMappings([]);
    }
  }, []);

  useEffect(() => {
    loadMappings();
  }, [loadMappings]);
  const [showModal, setShowModal] = useState(false);
  const [editingMapping, setEditingMapping] = useState<any>(null);
  const [formData, setFormData] = useState({
    productCode: '',
    productName: '',
    category: '',
    gstRate: 18,
    salesTaxRate: 0,
    status: 'active' as 'active' | 'inactive'
  });

  const handleAdd = () => {
    setEditingMapping(null);
    setFormData({
      productCode: '',
      productName: '',
      category: '',
      gstRate: 18,
      salesTaxRate: 0,
      status: 'active'
    });
    setShowModal(true);
  };

  const handleEdit = (mapping: any) => {
    setEditingMapping(mapping);
    setFormData({
      productCode: mapping.productCode,
      productName: mapping.productName,
      category: mapping.category,
      gstRate: mapping.gstRate,
      salesTaxRate: mapping.salesTaxRate,
      status: mapping.status
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this product tax mapping?')) return;
    try {
      await taxV1API.deleteProductMapping(id);
      await loadMappings();
    } catch {
      alert('Delete failed.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      product_code: formData.productCode,
      product_name: formData.productName,
      category: formData.category,
      status: formData.status,
    };
    try {
      if (editingMapping) {
        await taxV1API.updateProductMapping(editingMapping.id, payload);
      } else {
        await taxV1API.createProductMapping(payload);
      }
      await loadMappings();
      setShowModal(false);
    } catch {
      alert('Save failed. Check fields and permissions.');
    }
  };

  const columns = [
    { header: 'Product Code', accessor: 'productCode' },
    { header: 'Product Name', accessor: 'productName' },
    { header: 'Category', accessor: 'category' },
    { 
      header: 'GST Rate', 
      accessor: 'gstRate',
      cell: (value: number) => `${value}%`
    },
    { 
      header: 'Sales Tax Rate', 
      accessor: 'salesTaxRate',
      cell: (value: number) => `${value}%`
    },
    {
      header: 'Status',
      accessor: 'status',
      cell: (value: string) => (
        <Badge variant={value === 'active' ? 'success' : 'default'}>
          {value.toUpperCase()}
        </Badge>
      )
    },
    {
      header: 'Actions',
      accessor: 'id',
      cell: (value: string, row: any) => (
        <div className="flex gap-2">
          <button
            onClick={() => handleEdit(row)}
            className="text-blue-600 hover:text-blue-800"
          >
            <Edit className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleDelete(value)}
            className="text-red-600 hover:text-red-800"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )
    }
  ];

  return (
    <Layout userRole="accountant">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-gray-900 mb-1">Product Tax Mapping</h1>
            <p className="text-gray-600">Manage tax rates for products and services</p>
          </div>
          <Button
            variant="primary"
            icon={Plus}
            onClick={handleAdd}
          >
            Add Product
          </Button>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <Table 
            columns={columns} 
            data={mappings}
          />
        </div>
      </div>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingMapping ? 'Edit Product Tax Mapping' : 'Add Product Tax Mapping'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-700 mb-1">Product Code</label>
            <input
              type="text"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={formData.productCode}
              onChange={(e) => setFormData({ ...formData, productCode: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="block text-sm text-gray-700 mb-1">Product Name</label>
            <input
              type="text"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={formData.productName}
              onChange={(e) => setFormData({ ...formData, productName: e.target.value })}
              required
            />
          </div>

          <div>
            <label className="block text-sm text-gray-700 mb-1">Category</label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={formData.category}
              onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              required
            >
              <option value="">Select Category</option>
              <option value="Services">Services</option>
              <option value="Goods">Goods</option>
            </select>
          </div>

          <div>
            <label className="block text-sm text-gray-700 mb-1">GST Rate (%)</label>
            <input
              type="number"
              step="0.01"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={formData.gstRate}
              onChange={(e) => setFormData({ ...formData, gstRate: parseFloat(e.target.value) || 0 })}
              required
            />
          </div>

          <div>
            <label className="block text-sm text-gray-700 mb-1">Sales Tax Rate (%)</label>
            <input
              type="number"
              step="0.01"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={formData.salesTaxRate}
              onChange={(e) => setFormData({ ...formData, salesTaxRate: parseFloat(e.target.value) || 0 })}
              required
            />
          </div>

          <div>
            <label className="block text-sm text-gray-700 mb-1">Status</label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as 'active' | 'inactive' })}
            >
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              type="submit"
              variant="primary"
              fullWidth
            >
              {editingMapping ? 'Update' : 'Add'} Product
            </Button>
            <Button
              type="button"
              variant="secondary"
              fullWidth
              onClick={() => setShowModal(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}