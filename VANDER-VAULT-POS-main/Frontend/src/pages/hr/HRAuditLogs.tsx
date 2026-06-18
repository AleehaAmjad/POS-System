import { Layout } from '@/components/layout/Layout';
import { Table } from '@/components/common/Table';
import { Badge } from '@/components/common/Badge';
import { Search, Download } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { useState, useEffect, useMemo } from 'react';
import { hrAPI, unwrapResults } from '@/services/api';

type LogRow = {
  id: number;
  user: string;
  action: string;
  module: string;
  model_name: string;
  timestamp: string;
  ip: string;
  status: string;
};

export default function HRAuditLogs() {
  const [auditLogs, setAuditLogs] = useState<LogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedModule, setSelectedModule] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    let c = false;
    (async () => {
      setLoading(true);
      try {
        const { data } = await hrAPI.auditLogs({ page_size: 500 });
        if (c) return;
        const raw = unwrapResults(data) as {
          id: number;
          user_name?: string | null;
          action?: string;
          module?: string;
          model_name?: string;
          timestamp?: string;
          ip_address?: string | null;
        }[];
        setAuditLogs(
          raw.map((l) => ({
            id: l.id,
            user: l.user_name || '—',
            action: l.action || '—',
            module: l.module || 'hr',
            model_name: l.model_name || '',
            timestamp: l.timestamp ? new Date(l.timestamp).toLocaleString() : '',
            ip: l.ip_address || '—',
            status: String(l.action || '').toLowerCase().includes('fail') ? 'failed' : 'success',
          }))
        );
      } catch {
        if (!c) setAuditLogs([]);
      } finally {
        if (!c) setLoading(false);
      }
    })();
    return () => {
      c = true;
    };
  }, []);

  const modules = useMemo(() => Array.from(new Set(auditLogs.map((l) => l.module))).sort(), [auditLogs]);

  const filteredLogs = useMemo(() => {
    return auditLogs.filter((log) => {
      const q = searchTerm.toLowerCase();
      const searchMatch =
        !q ||
        log.user.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.model_name.toLowerCase().includes(q);
      const moduleMatch = selectedModule === 'all' || log.module === selectedModule;
      const statusMatch = selectedStatus === 'all' || log.status === selectedStatus;
      let dateOk = true;
      if (selectedDate) {
        try {
          dateOk = new Date(log.timestamp).toISOString().slice(0, 10) === selectedDate;
        } catch {
          dateOk = false;
        }
      }
      return searchMatch && moduleMatch && statusMatch && dateOk;
    });
  }, [auditLogs, searchTerm, selectedModule, selectedStatus, selectedDate]);

  const todayStr = new Date().toISOString().slice(0, 10);
  const stats = useMemo(() => {
    const todayCount = auditLogs.filter((l) => {
      try {
        return new Date(l.timestamp).toISOString().slice(0, 10) === todayStr;
      } catch {
        return false;
      }
    }).length;
    return {
      total: filteredLogs.length,
      success: filteredLogs.filter((l) => l.status === 'success').length,
      failed: filteredLogs.filter((l) => l.status === 'failed').length,
      today: todayCount,
    };
  }, [filteredLogs, auditLogs, todayStr]);

  const handleExport = () => {
    const csvContent = [
      ['User', 'Action', 'Module', 'Model', 'Timestamp', 'IP', 'Status'].join(','),
      ...filteredLogs.map((log) =>
        [log.user, log.action, log.module, log.model_name, log.timestamp, log.ip, log.status].join(',')
      ),
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hr-audit-logs-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const columns = [
    { header: 'User', accessor: 'user' },
    { header: 'Action', accessor: 'action' },
    { header: 'Module', accessor: 'module' },
    { header: 'Model', accessor: 'model_name' },
    { header: 'Timestamp', accessor: 'timestamp' },
    { header: 'IP', accessor: 'ip' },
    {
      header: 'Status',
      accessor: 'status',
      cell: (value: string) => (
        <Badge variant={value === 'success' ? 'success' : 'danger'}>{value}</Badge>
      ),
    },
  ];

  return (
    <Layout userRole="hr">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-gray-900 mb-1">HR audit logs</h1>
            <p className="text-gray-600">Activities recorded in the HR audit log table</p>
          </div>
          <Button variant="secondary" icon={Download} onClick={handleExport}>
            Export logs
          </Button>
        </div>

        {loading && <p className="text-sm text-gray-500">Loading…</p>}

        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search logs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <select
              value={selectedModule}
              onChange={(e) => setSelectedModule(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All modules</option>
              {modules.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All status</option>
              <option value="success">Success</option>
              <option value="failed">Failed</option>
            </select>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200">
          <Table columns={columns} data={filteredLogs} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-600 mb-1">Matching rows</p>
            <p className="text-2xl text-blue-600">{stats.total}</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-600 mb-1">Success (filtered)</p>
            <p className="text-2xl text-green-600">{stats.success}</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-600 mb-1">Failed (filtered)</p>
            <p className="text-2xl text-red-600">{stats.failed}</p>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-sm text-gray-600 mb-1">Today ({todayStr})</p>
            <p className="text-2xl text-purple-600">{stats.today}</p>
          </div>
        </div>
      </div>
    </Layout>
  );
}
