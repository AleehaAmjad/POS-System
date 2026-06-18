import { useState, useEffect } from 'react';
import { Layout } from '@/components/layout/Layout';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { AlertTriangle, Bell, CheckCircle, Clock, Filter } from 'lucide-react';
import api, { taxAPI, unwrapResults } from '@/services/api';

type AlertRow = {
  id: number;
  title: string;
  description: string;
  priority: 'high' | 'medium' | 'low';
  status: 'active' | 'resolved';
  type: 'deadline' | 'compliance' | 'calculation';
  date: string;
};

export default function TaxAlerts() {
  const [alerts, setAlerts] = useState<AlertRow[]>([]);
  const [filterPriority, setFilterPriority] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'resolved'>('all');
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [alertSettings, setAlertSettings] = useState({
    emailNotifications: true,
    smsNotifications: false,
    deadlineReminders: true,
    complianceAlerts: true,
    daysBeforeDeadline: 7,
    alertFrequency: 'daily'
  });

  useEffect(() => {
    let c = false;
    (async () => {
      try {
        const { data } = await taxAPI.alerts({ page_size: 200 });
        if (c) return;
        const raw = unwrapResults(data) as {
          id: number;
          title: string;
          message: string;
          severity: string;
          is_resolved: boolean;
          due_date?: string | null;
          created_at?: string;
        }[];
        setAlerts(
          raw.map((a) => ({
            id: a.id,
            title: a.title,
            description: a.message,
            priority: (a.severity === 'high' ? 'high' : a.severity === 'low' ? 'low' : 'medium') as
              | 'high'
              | 'medium'
              | 'low',
            status: a.is_resolved ? ('resolved' as const) : ('active' as const),
            type: 'deadline' as const,
            date: (a.due_date as string) || (a.created_at ? String(a.created_at).slice(0, 10) : ''),
          }))
        );
      } catch {
        if (!c) setAlerts([]);
      }
    })();
    return () => {
      c = true;
    };
  }, []);

  const filteredAlerts = alerts.filter((alert) => {
    const priorityMatch = filterPriority === 'all' || alert.priority === filterPriority;
    const statusMatch = filterStatus === 'all' || alert.status === filterStatus;
    return priorityMatch && statusMatch;
  });

  const activeAlerts = alerts.filter(a => a.status === 'active').length;
  const highPriorityAlerts = alerts.filter(a => a.priority === 'high' && a.status === 'active').length;
  const resolvedAlerts = alerts.filter(a => a.status === 'resolved').length;

  const handleResolve = async (id: number) => {
    try {
      await api.patch(`tax/alerts/${id}/`, { is_resolved: true });
      setAlerts((prev) => prev.map((alert) => (alert.id === id ? { ...alert, status: 'resolved' as const } : alert)));
    } catch {
      /* ignore */
    }
  };

  const handleReactivate = async (id: number) => {
    try {
      await api.patch(`tax/alerts/${id}/`, { is_resolved: false });
      setAlerts((prev) => prev.map((alert) => (alert.id === id ? { ...alert, status: 'active' as const } : alert)));
    } catch {
      /* ignore */
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'high':
        return <AlertTriangle className="w-5 h-5 text-red-600" />;
      case 'medium':
        return <Bell className="w-5 h-5 text-yellow-600" />;
      case 'low':
        return <Clock className="w-5 h-5 text-blue-600" />;
      default:
        return <Bell className="w-5 h-5 text-gray-600" />;
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'deadline':
        return 'bg-red-100 text-red-700';
      case 'compliance':
        return 'bg-blue-100 text-blue-700';
      case 'calculation':
        return 'bg-purple-100 text-purple-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <Layout userRole="accountant">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-gray-900 mb-1">Tax Alerts</h1>
            <p className="text-gray-600">Monitor tax deadlines and compliance alerts</p>
          </div>
          <Button
            variant="primary"
            icon={Bell}
            onClick={() => setShowSettingsModal(true)}
          >
            Alert Settings
          </Button>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                <Bell className="w-5 h-5 text-orange-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Active Alerts</p>
                <p className="text-gray-900">{activeAlerts}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">High Priority</p>
                <p className="text-gray-900">{highPriorityAlerts}</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-600">Resolved</p>
                <p className="text-gray-900">{resolvedAlerts}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center gap-4 mb-4">
            <Filter className="w-5 h-5 text-gray-500" />
            <h3 className="text-gray-900">Filters</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-700 mb-2">Priority</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value as any)}
              >
                <option value="all">All Priorities</option>
                <option value="high">High Priority</option>
                <option value="medium">Medium Priority</option>
                <option value="low">Low Priority</option>
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">Status</label>
              <select
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as any)}
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>
          </div>
        </div>

        {/* Alerts List */}
        <div className="space-y-4">
          {filteredAlerts.length === 0 ? (
            <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
              <CheckCircle className="w-12 h-12 text-gray-400 mx-auto mb-3" />
              <p className="text-gray-600">No alerts found matching the selected filters</p>
            </div>
          ) : (
            filteredAlerts.map((alert) => (
              <div
                key={alert.id}
                className={`bg-white rounded-lg border-2 p-6 transition-all ${
                  alert.status === 'active' 
                    ? alert.priority === 'high'
                      ? 'border-red-200 bg-red-50'
                      : alert.priority === 'medium'
                      ? 'border-yellow-200 bg-yellow-50'
                      : 'border-blue-200 bg-blue-50'
                    : 'border-gray-200'
                }`}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4 flex-1">
                    <div className={`p-3 rounded-lg ${
                      alert.priority === 'high' ? 'bg-red-100' :
                      alert.priority === 'medium' ? 'bg-yellow-100' :
                      'bg-blue-100'
                    }`}>
                      {getPriorityIcon(alert.priority)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-gray-900">{alert.title}</h3>
                        <Badge variant={
                          alert.priority === 'high' ? 'danger' :
                          alert.priority === 'medium' ? 'warning' :
                          'info'
                        }>
                          {alert.priority.toUpperCase()}
                        </Badge>
                        <span className={`px-2 py-1 rounded text-xs ${getTypeColor(alert.type)}`}>
                          {alert.type.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700 mb-3">{alert.description}</p>
                      <div className="flex items-center gap-4 text-xs text-gray-500">
                        <span>Alert ID: {alert.id}</span>
                        <span>•</span>
                        <span>Date: {alert.date}</span>
                        <span>•</span>
                        <Badge variant={alert.status === 'active' ? 'warning' : 'success'}>
                          {alert.status.toUpperCase()}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 ml-4">
                    {alert.status === 'active' ? (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleResolve(alert.id)}
                      >
                        Mark Resolved
                      </Button>
                    ) : (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleReactivate(alert.id)}
                      >
                        Reactivate
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Alert Statistics */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-gray-900 mb-4">Alert Statistics</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-sm text-gray-600 mb-2">By Priority</p>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">High Priority</span>
                  <span className="text-sm text-gray-900">
                    {alerts.filter(a => a.priority === 'high').length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Medium Priority</span>
                  <span className="text-sm text-gray-900">
                    {alerts.filter(a => a.priority === 'medium').length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Low Priority</span>
                  <span className="text-sm text-gray-900">
                    {alerts.filter(a => a.priority === 'low').length}
                  </span>
                </div>
              </div>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-2">By Type</p>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Deadline</span>
                  <span className="text-sm text-gray-900">
                    {alerts.filter(a => a.type === 'deadline').length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Compliance</span>
                  <span className="text-sm text-gray-900">
                    {alerts.filter(a => a.type === 'compliance').length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Calculation</span>
                  <span className="text-sm text-gray-900">
                    {alerts.filter(a => a.type === 'calculation').length}
                  </span>
                </div>
              </div>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-2">By Status</p>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Active</span>
                  <span className="text-sm text-orange-600">
                    {activeAlerts}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Resolved</span>
                  <span className="text-sm text-green-600">
                    {resolvedAlerts}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Total</span>
                  <span className="text-sm text-gray-900">
                    {alerts.length}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Alert Settings Modal */}
      <Modal
        isOpen={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        title="Alert Settings"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-4">
            <input
              type="checkbox"
              checked={alertSettings.emailNotifications}
              onChange={(e) => setAlertSettings({ ...alertSettings, emailNotifications: e.target.checked })}
            />
            <label className="text-sm text-gray-700">Email Notifications</label>
          </div>
          <div className="flex items-center gap-4">
            <input
              type="checkbox"
              checked={alertSettings.smsNotifications}
              onChange={(e) => setAlertSettings({ ...alertSettings, smsNotifications: e.target.checked })}
            />
            <label className="text-sm text-gray-700">SMS Notifications</label>
          </div>
          <div className="flex items-center gap-4">
            <input
              type="checkbox"
              checked={alertSettings.deadlineReminders}
              onChange={(e) => setAlertSettings({ ...alertSettings, deadlineReminders: e.target.checked })}
            />
            <label className="text-sm text-gray-700">Deadline Reminders</label>
          </div>
          <div className="flex items-center gap-4">
            <input
              type="checkbox"
              checked={alertSettings.complianceAlerts}
              onChange={(e) => setAlertSettings({ ...alertSettings, complianceAlerts: e.target.checked })}
            />
            <label className="text-sm text-gray-700">Compliance Alerts</label>
          </div>
          <div className="flex items-center gap-4">
            <label className="text-sm text-gray-700">Days Before Deadline</label>
            <input
              type="number"
              value={alertSettings.daysBeforeDeadline}
              onChange={(e) => setAlertSettings({ ...alertSettings, daysBeforeDeadline: parseInt(e.target.value) })}
              className="w-20 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex items-center gap-4">
            <label className="text-sm text-gray-700">Alert Frequency</label>
            <select
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={alertSettings.alertFrequency}
              onChange={(e) => setAlertSettings({ ...alertSettings, alertFrequency: e.target.value })}
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
        </div>
      </Modal>
    </Layout>
  );
}