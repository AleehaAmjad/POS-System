import { useState, useEffect } from 'react';
import { Layout } from '@/components/layout/Layout';
import { Table } from '@/components/common/Table';
import { Button } from '@/components/common/Button';
import { Download, Filter, FileText, Search } from 'lucide-react';
import { taxAPI, unwrapResults } from '@/services/api';

type LogRow = {
  id: number;
  timestamp: string;
  user: string;
  action: string;
  module: string;
  details: string;
  ipAddress: string;
};

export default function TaxAuditLogs() {
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterModule, setFilterModule] = useState('all');

  useEffect(() => {
    let c = false;
    (async () => {
      try {
        const { data } = await taxAPI.auditLogs({ page_size: 500 });
        if (c) return;
        const raw = unwrapResults(data) as {
          id: number;
          timestamp?: string;
          user_name?: string;
          action?: string;
          model_name?: string;
          new_value?: unknown;
          ip_address?: string | null;
          module?: string;
        }[];
        setLogs(
          raw.map((l) => ({
            id: l.id,
            timestamp: l.timestamp ? new Date(l.timestamp).toLocaleString() : '',
            user: l.user_name || '—',
            action: l.action || '—',
            module: l.module || 'tax',
            details:
              typeof l.new_value === 'object' && l.new_value != null
                ? JSON.stringify(l.new_value).slice(0, 200)
                : String(l.new_value ?? ''),
            ipAddress: l.ip_address || '—',
          }))
        );
      } catch {
        if (!c) setLogs([]);
      }
    })();
    return () => {
      c = true;
    };
  }, []);

  const modules = Array.from(new Set(logs.map((log) => log.module)));

  const filteredLogs = logs.filter(log => {
    const searchMatch = 
      log.user.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.details.toLowerCase().includes(searchTerm.toLowerCase());
    const moduleMatch = filterModule === 'all' || log.module === filterModule;
    return searchMatch && moduleMatch;
  });

  const handleExport = () => {
    const csvContent = [
      ['Timestamp', 'User', 'Action', 'Module', 'Details', 'IP Address'].join(','),
      ...filteredLogs.map(log => 
        [log.timestamp, log.user, log.action, log.module, log.details, log.ipAddress].join(',')
      )
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tax-audit-logs-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const columns = [
    { header: 'Log ID', accessor: 'id' },
    { header: 'Timestamp', accessor: 'timestamp' },
    { header: 'User', accessor: 'user' },
    { header: 'Action', accessor: 'action' },
    { header: 'Module', accessor: 'module' },
    { 
      header: 'Details', 
      accessor: 'details',
      cell: (value: string) => (
        <span className="text-sm text-gray-700">{value}</span>
      )
    },
    { 
      header: 'IP Address', 
      accessor: 'ipAddress',
      cell: (value: string) => (
        <span className="text-xs text-gray-500 font-mono">{value}</span>
      )
    }
  ];

  return (
    <Layout userRole="accountant">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-gray-900 mb-1">Tax Audit Logs</h1>
            <p className="text-gray-600">Track all tax-related system activities and changes</p>
          </div>
          <Button
            variant="secondary"
            icon={Download}
            onClick={handleExport}
          >
            Export Logs
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Logs</p>
                <p className="text-gray-900">{logs.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Unique Users</p>
                <p className="text-gray-900">
                  {Array.from(new Set(logs.map(log => log.user))).length}
                </p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Modules Accessed</p>
                <p className="text-gray-900">{modules.length}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                <FileText className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Today's Logs</p>
                <p className="text-gray-900">
                  {logs.filter((log) => {
                    const today = new Date().toISOString().slice(0, 10);
                    try {
                      const d = new Date(log.timestamp);
                      return d.toISOString().slice(0, 10) === today;
                    } catch {
                      return false;
                    }
                  }).length}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center gap-4 mb-4">
            <Filter className="w-5 h-5 text-gray-500" />
            <h3 className="text-gray-900">Search & Filters</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-700 mb-2">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by user, action, or details..."
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">Filter by Module</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={filterModule}
                onChange={(e) => setFilterModule(e.target.value)}
              >
                <option value="all">All Modules</option>
                {modules.map(module => (
                  <option key={module} value={module}>{module}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Audit Logs Table */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-gray-900 mb-4">Audit Trail</h3>
          {filteredLogs.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-600">No audit logs found matching the search criteria</p>
            </div>
          ) : (
            <Table 
              columns={columns} 
              data={filteredLogs}
            />
          )}
        </div>

        {/* Activity Timeline */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-gray-900 mb-4">Recent Activity Timeline</h3>
          <div className="space-y-4">
            {filteredLogs.slice(0, 10).map((log, index) => (
              <div key={index} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div className="w-3 h-3 bg-blue-600 rounded-full"></div>
                  {index < filteredLogs.slice(0, 10).length - 1 && (
                    <div className="w-0.5 h-full bg-gray-200 mt-2"></div>
                  )}
                </div>
                <div className="flex-1 pb-8">
                  <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="text-sm text-gray-900">{log.action}</p>
                        <p className="text-xs text-gray-500 mt-1">{log.timestamp}</p>
                      </div>
                      <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs">
                        {log.module}
                      </span>
                    </div>
                    <p className="text-sm text-gray-700 mb-2">{log.details}</p>
                    <div className="flex items-center gap-4 text-xs text-gray-500">
                      <span>User: {log.user}</span>
                      <span>•</span>
                      <span>IP: {log.ipAddress}</span>
                      <span>•</span>
                      <span>ID: {log.id}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Activity Summary by Module */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-gray-900 mb-4">Activity Summary by Module</h3>
          <div className="space-y-3">
            {modules.map((module, index) => {
              const moduleCount = logs.filter(log => log.module === module).length;
              const percentage = ((moduleCount / logs.length) * 100).toFixed(1);
              
              return (
                <div key={index}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-gray-700">{module}</span>
                    <span className="text-sm text-gray-900">{moduleCount} logs ({percentage}%)</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-blue-600 h-2 rounded-full transition-all"
                      style={{ width: `${percentage}%` }}
                    ></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* User Activity Summary */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-gray-900 mb-4">User Activity Summary</h3>
          <div className="space-y-3">
            {Array.from(new Set(logs.map(log => log.user))).map((user, index) => {
              const userLogs = logs.filter(log => log.user === user);
              const actions = Array.from(new Set(userLogs.map(log => log.action)));
              
              return (
                <div key={index} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-blue-300 transition-colors">
                  <div>
                    <p className="text-sm text-gray-900">{user}</p>
                    <p className="text-xs text-gray-500">{userLogs.length} actions • {actions.length} unique actions</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-600">Last Activity</p>
                    <p className="text-xs text-gray-900">{userLogs[0].timestamp}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </Layout>
  );
}
