import { Layout } from '@/components/layout/Layout';
import { Button } from '@/components/common/Button';
import { Plus, Edit, Trash2, Save } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Modal } from '@/components/common/Modal';
import { hrAPI, unwrapResults } from '@/services/api';

type ShiftRow = {
  id: number;
  name: string;
  start_time: string;
  end_time: string;
  working_hours: string | number;
  grace_minutes: number;
};

function toIsoTime(hhmm: string): string {
  if (!hhmm) return '00:00:00';
  return hhmm.length === 5 ? `${hhmm}:00` : hhmm;
}

function formatTimeLabel(t: string | null | undefined): string {
  if (!t) return '';
  const s = String(t).slice(0, 5);
  const [hh, mm] = s.split(':').map((x) => Number(x));
  if (Number.isNaN(hh) || Number.isNaN(mm)) return String(t);
  const d = new Date(2000, 0, 1, hh, mm, 0, 0);
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

function computeWorkingHours(startHHMM: string, endHHMM: string): string {
  const p = (s: string) => {
    const [h, m] = s.split(':').map((x) => Number(x) || 0);
    return h * 60 + m;
  };
  if (!startHHMM || !endHHMM) return '0';
  let a = p(startHHMM.length === 5 ? startHHMM : startHHMM.slice(0, 5));
  let b = p(endHHMM.length === 5 ? endHHMM : endHHMM.slice(0, 5));
  let mins = b - a;
  if (mins < 0) mins += 24 * 60;
  return (mins / 60).toFixed(2);
}

function timeInputValue(t: string | null | undefined): string {
  if (!t) return '';
  return String(t).slice(0, 5);
}

export default function ShiftOvertimeSetup() {
  const [shifts, setShifts] = useState<ShiftRow[]>([]);
  const [loadingShifts, setLoadingShifts] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedShift, setSelectedShift] = useState<ShiftRow | null>(null);
  const [newShift, setNewShift] = useState({
    name: '',
    startTime: '',
    endTime: '',
    graceMinutes: 15,
  });

  const [overtimeSettings, setOvertimeSettings] = useState({
    overtimeRate: 1.5,
    minHours: 1,
    weekendRate: 2,
    autoApprove: false,
  });
  const [loadingOvertime, setLoadingOvertime] = useState(true);

  const loadShifts = useCallback(async () => {
    setLoadingShifts(true);
    setLoadError(null);
    try {
      const { data } = await hrAPI.shifts();
      setShifts(unwrapResults(data) as ShiftRow[]);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Failed to load shifts';
      setLoadError(msg);
      setShifts([]);
    } finally {
      setLoadingShifts(false);
    }
  }, []);

  const loadOvertime = useCallback(async () => {
    setLoadingOvertime(true);
    try {
      const { data } = await hrAPI.overtimeSettings();
      const d = data as {
        overtime_rate?: string | number;
        min_overtime_hours?: number;
        weekend_rate?: string | number;
        auto_approve_under_2h?: boolean;
      };
      setOvertimeSettings({
        overtimeRate: Number(d.overtime_rate ?? 1.5),
        minHours: Number(d.min_overtime_hours ?? 1),
        weekendRate: Number(d.weekend_rate ?? 2),
        autoApprove: Boolean(d.auto_approve_under_2h),
      });
    } catch {
      setOvertimeSettings({
        overtimeRate: 1.5,
        minHours: 1,
        weekendRate: 2,
        autoApprove: false,
      });
    } finally {
      setLoadingOvertime(false);
    }
  }, []);

  useEffect(() => {
    void loadShifts();
    void loadOvertime();
  }, [loadShifts, loadOvertime]);

  const handleAddShift = async () => {
    if (!newShift.name.trim() || !newShift.startTime || !newShift.endTime) {
      alert('Please fill shift name, start time, and end time.');
      return;
    }
    const wh = computeWorkingHours(newShift.startTime, newShift.endTime);
    try {
      await hrAPI.createShift({
        name: newShift.name.trim(),
        start_time: toIsoTime(newShift.startTime),
        end_time: toIsoTime(newShift.endTime),
        working_hours: wh,
        grace_minutes: newShift.graceMinutes || 15,
      });
      setShowAddModal(false);
      setNewShift({ name: '', startTime: '', endTime: '', graceMinutes: 15 });
      await loadShifts();
      alert('Shift added successfully!');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Failed to add shift';
      alert(msg);
    }
  };

  const handleEditShift = (shift: ShiftRow) => {
    setSelectedShift(shift);
    setNewShift({
      name: shift.name,
      startTime: timeInputValue(shift.start_time),
      endTime: timeInputValue(shift.end_time),
      graceMinutes: shift.grace_minutes ?? 15,
    });
    setShowEditModal(true);
  };

  const handleUpdateShift = async () => {
    if (!selectedShift) return;
    if (!newShift.name.trim() || !newShift.startTime || !newShift.endTime) {
      alert('Please fill shift name, start time, and end time.');
      return;
    }
    const wh = computeWorkingHours(newShift.startTime, newShift.endTime);
    try {
      await hrAPI.updateShift(selectedShift.id, {
        name: newShift.name.trim(),
        start_time: toIsoTime(newShift.startTime),
        end_time: toIsoTime(newShift.endTime),
        working_hours: wh,
        grace_minutes: newShift.graceMinutes || 15,
      });
      setShowEditModal(false);
      setNewShift({ name: '', startTime: '', endTime: '', graceMinutes: 15 });
      setSelectedShift(null);
      await loadShifts();
      alert('Shift updated successfully!');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Failed to update shift';
      alert(msg);
    }
  };

  const handleDeleteShift = async (id: number) => {
    if (!confirm('Are you sure you want to delete this shift?')) return;
    try {
      await hrAPI.deleteShift(id);
      await loadShifts();
      alert('Shift deleted successfully!');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Failed to delete shift';
      alert(msg);
    }
  };

  const handleSaveOvertimeSettings = async () => {
    try {
      await hrAPI.patchOvertimeSettings({
        overtime_rate: overtimeSettings.overtimeRate,
        min_overtime_hours: overtimeSettings.minHours,
        weekend_rate: overtimeSettings.weekendRate,
        auto_approve_under_2h: overtimeSettings.autoApprove,
      });
      await loadOvertime();
      alert('Overtime settings saved successfully!');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Failed to save overtime settings';
      alert(msg);
    }
  };

  return (
    <Layout userRole="hr">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-gray-900 mb-1">Shift & Overtime Setup</h1>
            <p className="text-gray-600">Configure shift timings and overtime rules</p>
          </div>
          <Button variant="primary" icon={Plus} onClick={() => setShowAddModal(true)}>Add Shift</Button>
        </div>

        {loadError && (
          <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">{loadError}</p>
        )}

        {/* Shifts */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-gray-900 mb-4">Shifts</h2>
          {loadingShifts ? (
            <p className="text-sm text-gray-600">Loading shifts…</p>
          ) : shifts.length === 0 ? (
            <p className="text-sm text-gray-600">No shifts configured yet. Add a shift to get started.</p>
          ) : (
            <div className="space-y-3">
              {shifts.map((shift) => (
                <div key={shift.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                  <div>
                    <p className="text-gray-900">{shift.name}</p>
                    <p className="text-sm text-gray-600">
                      {formatTimeLabel(shift.start_time)} - {formatTimeLabel(shift.end_time)} ·{' '}
                      {Number(shift.working_hours)}h work · {shift.grace_minutes ?? 15}m grace
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                      onClick={() => handleEditShift(shift)}
                      title="Edit Shift"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                      onClick={() => handleDeleteShift(shift.id)}
                      title="Delete Shift"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Overtime Rules */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-gray-900 mb-4">Overtime Rules</h2>
          {loadingOvertime ? (
            <p className="text-sm text-gray-600">Loading overtime policy…</p>
          ) : (
            <div className="space-y-4 max-w-2xl">
              <div>
                <label className="block text-sm text-gray-700 mb-2">Overtime Rate Multiplier</label>
                <input
                  type="number"
                  value={overtimeSettings.overtimeRate}
                  onChange={(e) =>
                    setOvertimeSettings({ ...overtimeSettings, overtimeRate: parseFloat(e.target.value) || 0 })
                  }
                  step="0.1"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">e.g., 1.5 means 150% of hourly rate</p>
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-2">Minimum Overtime Hours</label>
                <input
                  type="number"
                  value={overtimeSettings.minHours}
                  onChange={(e) =>
                    setOvertimeSettings({ ...overtimeSettings, minHours: parseInt(e.target.value, 10) || 0 })
                  }
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-2">Weekend Overtime Rate</label>
                <input
                  type="number"
                  value={overtimeSettings.weekendRate}
                  onChange={(e) =>
                    setOvertimeSettings({ ...overtimeSettings, weekendRate: parseFloat(e.target.value) || 0 })
                  }
                  step="0.1"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="auto-approve"
                  checked={overtimeSettings.autoApprove}
                  onChange={(e) => setOvertimeSettings({ ...overtimeSettings, autoApprove: e.target.checked })}
                  className="w-4 h-4 text-blue-600"
                />
                <label htmlFor="auto-approve" className="text-sm text-gray-700">
                  Auto-approve overtime under 2 hours
                </label>
              </div>
            </div>
          )}
        </div>

        <Button variant="primary" icon={Save} onClick={() => void handleSaveOvertimeSettings()}>Save Changes</Button>

        {/* Add Shift Modal */}
        <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Add New Shift">
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-700 mb-2">Shift Name *</label>
              <input
                type="text"
                value={newShift.name}
                onChange={(e) => setNewShift({ ...newShift, name: e.target.value })}
                placeholder="e.g., Morning Shift"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">Start Time *</label>
              <input
                type="time"
                value={newShift.startTime}
                onChange={(e) => setNewShift({ ...newShift, startTime: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">End Time *</label>
              <input
                type="time"
                value={newShift.endTime}
                onChange={(e) => setNewShift({ ...newShift, endTime: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">Grace period (minutes)</label>
              <input
                type="number"
                min={0}
                value={newShift.graceMinutes}
                onChange={(e) =>
                  setNewShift({ ...newShift, graceMinutes: parseInt(e.target.value, 10) || 0 })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="flex gap-3 justify-end">
              <Button variant="secondary" onClick={() => setShowAddModal(false)}>Cancel</Button>
              <Button variant="primary" onClick={() => void handleAddShift()}>Add Shift</Button>
            </div>
          </div>
        </Modal>

        {/* Edit Shift Modal */}
        <Modal isOpen={showEditModal} onClose={() => setShowEditModal(false)} title="Edit Shift">
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-700 mb-2">Shift Name *</label>
              <input
                type="text"
                value={newShift.name}
                onChange={(e) => setNewShift({ ...newShift, name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">Start Time *</label>
              <input
                type="time"
                value={newShift.startTime}
                onChange={(e) => setNewShift({ ...newShift, startTime: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">End Time *</label>
              <input
                type="time"
                value={newShift.endTime}
                onChange={(e) => setNewShift({ ...newShift, endTime: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-2">Grace period (minutes)</label>
              <input
                type="number"
                min={0}
                value={newShift.graceMinutes}
                onChange={(e) =>
                  setNewShift({ ...newShift, graceMinutes: parseInt(e.target.value, 10) || 0 })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div className="flex gap-3 justify-end">
              <Button variant="secondary" onClick={() => setShowEditModal(false)}>Cancel</Button>
              <Button variant="primary" onClick={() => void handleUpdateShift()}>Update Shift</Button>
            </div>
          </div>
        </Modal>
      </div>
    </Layout>
  );
}
