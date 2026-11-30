import { Building2, Plus, Users } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { DemoBadge } from '../../components/common/StatusBadge.jsx';
import { ErrorState, LoadingState, SuccessBanner } from '../../components/common/States.jsx';
import { adminService, civicDataService } from '../../services/domainServices.js';
import { SERVICE_MODULES } from '../../utils/constants.js';

export function AdminOrganizationPage() {
  const [departments, setDepartments] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [deptForm, setDeptForm] = useState({
    code: '',
    name: '',
    supportedCategories: ['ROAD'],
    helplineNumber: '',
    slaHours: 48,
  });

  const [staffForm, setStaffForm] = useState({
    employeeId: '',
    name: '',
    email: '',
    department: '',
    roleTitle: '',
    assignedZone: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [deptRes, staffRes] = await Promise.all([
        civicDataService.getDepartments(),
        adminService.listStaff(),
      ]);
      const depts = deptRes.departments || [];
      setDepartments(depts);
      setStaff(staffRes.staff || []);
      if (depts.length > 0 && !staffForm.department) {
        setStaffForm((f) => ({ ...f, department: depts[0]._id }));
      }
    } catch (err) {
      setError(err.message || 'Failed to load organization directory');
    } finally {
      setLoading(false);
    }
  }, [staffForm.department]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateDept = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await adminService.createDepartment(deptForm);
      setDeptForm({ code: '', name: '', supportedCategories: ['ROAD'], helplineNumber: '', slaHours: 48 });
      setSuccess('Department created.');
      loadData();
    } catch (err) {
      setError(err.message || 'Could not create department (Super Admin required)');
    }
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await adminService.createStaff(staffForm);
      setStaffForm({
        employeeId: '',
        name: '',
        email: '',
        department: departments[0]?._id || '',
        roleTitle: '',
        assignedZone: '',
      });
      setSuccess('Staff officer added.');
      loadData();
    } catch (err) {
      setError(err.message || 'Could not create staff record');
    }
  };

  if (loading) return <LoadingState message="Loading departments and staff…" />;

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-extrabold text-navy-900">Departments & Authorized Staff</h2>
      {success && <SuccessBanner title={success} />}
      {error && <ErrorState message={error} />}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Departments */}
        <section className="civic-card space-y-4 p-5">
          <h3 className="flex items-center gap-2 text-lg font-extrabold text-navy-900">
            <Building2 className="h-5 w-5 text-civic-teal" />
            <span>Civic Departments ({departments.length})</span>
          </h3>

          <div className="space-y-2 max-h-72 overflow-y-auto">
            {departments.map((d) => (
              <div key={d._id} className="rounded-xl border border-slate-200 p-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-navy-900">
                    {d.name} ({d.code})
                  </span>
                  {d.isDemo && <DemoBadge />}
                </div>
                <p className="text-xs text-slate-600">
                  Categories: {d.supportedCategories?.join(', ')} &bull; SLA: {d.slaHours}h
                </p>
              </div>
            ))}
          </div>

          <form onSubmit={handleCreateDept} className="space-y-3 border-t border-slate-100 pt-4">
            <p className="text-xs font-bold uppercase text-slate-500">Add Department (Super Admin)</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Code (e.g. DRAINAGE)"
                value={deptForm.code}
                onChange={(e) => setDeptForm((f) => ({ ...f, code: e.target.value }))}
                className="civic-input text-sm min-h-[42px]"
              />
              <input
                type="text"
                required
                placeholder="Department Name"
                value={deptForm.name}
                onChange={(e) => setDeptForm((f) => ({ ...f, name: e.target.value }))}
                className="civic-input text-sm min-h-[42px]"
              />
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <select
                value={deptForm.supportedCategories[0]}
                onChange={(e) =>
                  setDeptForm((f) => ({ ...f, supportedCategories: [e.target.value] }))
                }
                className="civic-input text-sm min-h-[42px]"
              >
                {SERVICE_MODULES.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.key}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                value={deptForm.slaHours}
                onChange={(e) => setDeptForm((f) => ({ ...f, slaHours: Number(e.target.value) }))}
                placeholder="SLA hours"
                className="civic-input text-sm min-h-[42px]"
              />
            </div>
            <button type="submit" className="civic-btn-primary text-sm">
              <Plus className="h-4 w-4" />
              <span>Add Department</span>
            </button>
          </form>
        </section>

        {/* Staff */}
        <section className="civic-card space-y-4 p-5">
          <h3 className="flex items-center gap-2 text-lg font-extrabold text-navy-900">
            <Users className="h-5 w-5 text-civic-teal" />
            <span>Field Staff Directory ({staff.length})</span>
          </h3>

          <div className="space-y-2 max-h-72 overflow-y-auto">
            {staff.map((s) => (
              <div key={s._id} className="rounded-xl border border-slate-200 p-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-navy-900">
                    {s.name} ({s.employeeId})
                  </span>
                  {s.isDemo && <DemoBadge />}
                </div>
                <p className="text-xs text-slate-600">
                  {s.roleTitle} &bull; {s.department?.name || '—'} &bull; {s.assignedZone || 'All zones'}
                </p>
              </div>
            ))}
          </div>

          <form onSubmit={handleCreateStaff} className="space-y-3 border-t border-slate-100 pt-4">
            <p className="text-xs font-bold uppercase text-slate-500">Add Field Staff Officer</p>
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Employee ID (EMP-RD-105)"
                value={staffForm.employeeId}
                onChange={(e) => setStaffForm((f) => ({ ...f, employeeId: e.target.value }))}
                className="civic-input text-sm min-h-[42px]"
              />
              <input
                type="text"
                required
                placeholder="Officer Full Name"
                value={staffForm.name}
                onChange={(e) => setStaffForm((f) => ({ ...f, name: e.target.value }))}
                className="civic-input text-sm min-h-[42px]"
              />
              <input
                type="email"
                required
                placeholder="Official Email"
                value={staffForm.email}
                onChange={(e) => setStaffForm((f) => ({ ...f, email: e.target.value }))}
                className="civic-input text-sm min-h-[42px]"
              />
              <select
                required
                value={staffForm.department}
                onChange={(e) => setStaffForm((f) => ({ ...f, department: e.target.value }))}
                className="civic-input text-sm min-h-[42px]"
              >
                {departments.map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="Role Title (e.g. Field Engineer)"
                value={staffForm.roleTitle}
                onChange={(e) => setStaffForm((f) => ({ ...f, roleTitle: e.target.value }))}
                className="civic-input text-sm min-h-[42px]"
              />
              <input
                type="text"
                placeholder="Assigned Zone"
                value={staffForm.assignedZone}
                onChange={(e) => setStaffForm((f) => ({ ...f, assignedZone: e.target.value }))}
                className="civic-input text-sm min-h-[42px]"
              />
            </div>
            <button type="submit" className="civic-btn-primary text-sm">
              <Plus className="h-4 w-4" />
              <span>Add Staff Officer</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
