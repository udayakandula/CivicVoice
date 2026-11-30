import { Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { DemoBadge } from '../../components/common/StatusBadge.jsx';
import { ErrorState, LoadingState, SuccessBanner } from '../../components/common/States.jsx';
import { adminService, civicDataService } from '../../services/domainServices.js';

export function AdminDatasetsPage() {
  const [tab, setTab] = useState('water');
  const [schedules, setSchedules] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [waterForm, setWaterForm] = useState({
    wardCode: '',
    areaName: '',
    zone: '',
    supplyDays: 'Monday, Wednesday, Friday',
    startTime: '06:00 AM',
    endTime: '08:00 AM',
    verifiedSource: 'Municipal Water Board Admin Entry',
  });

  const [facilityForm, setFacilityForm] = useState({
    name: '',
    type: 'PUBLIC_TOILET',
    addressText: '',
    ward: '',
    lat: 17.44,
    lng: 78.39,
    verifiedSource: 'Municipal Amenities Registry',
  });

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [wRes, fRes, tRes] = await Promise.all([
        civicDataService.getWaterSchedules(),
        civicDataService.getFacilities(),
        civicDataService.getTransportRoutes(),
      ]);
      setSchedules(wRes.schedules || []);
      setFacilities(fRes.facilities || []);
      setRoutes(tRes.routes || []);
    } catch (err) {
      setError(err.message || 'Failed to load verified datasets');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleAddWater = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await adminService.createWaterSchedule({
        ...waterForm,
        supplyDays: waterForm.supplyDays
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setSuccess('Verified water supply schedule published.');
      setWaterForm((f) => ({ ...f, wardCode: '', areaName: '', zone: '' }));
      loadAll();
    } catch (err) {
      setError(err.message || 'Could not add water schedule');
    }
  };

  const handleAddFacility = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await adminService.createFacility({
        name: facilityForm.name,
        type: facilityForm.type,
        addressText: facilityForm.addressText,
        ward: facilityForm.ward,
        coordinates: [Number(facilityForm.lng), Number(facilityForm.lat)],
        verifiedSource: facilityForm.verifiedSource,
      });
      setSuccess('Verified public facility added.');
      setFacilityForm((f) => ({ ...f, name: '', addressText: '', ward: '' }));
      loadAll();
    } catch (err) {
      setError(err.message || 'Could not add facility');
    }
  };

  if (loading) return <LoadingState message="Loading verified civic datasets…" />;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-navy-900">Verified Datasets Manager</h2>
        <p className="text-sm text-slate-600">
          Maintain verified water supply schedules, public facilities, and public transport routes.
        </p>
      </div>

      {success && <SuccessBanner title={success} />}
      {error && <ErrorState message={error} />}

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'water', label: `Water Schedules (${schedules.length})` },
          { id: 'facilities', label: `Public Facilities (${facilities.length})` },
          { id: 'transport', label: `Bus Routes (${routes.length})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-xl px-4 py-2 text-sm font-bold ${
              tab === item.id ? 'bg-navy-900 text-white' : 'border border-slate-300 bg-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'water' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            {schedules.map((s) => (
              <div key={s._id} className="civic-card flex items-start justify-between gap-3 p-4 text-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-navy-900">
                      {s.areaName} ({s.wardCode})
                    </span>
                    {s.isDemo && <DemoBadge />}
                  </div>
                  <p className="text-xs text-slate-600">
                    {s.supplyDays.join(', ')} &bull; {s.startTime} – {s.endTime} &bull; {s.verifiedSource}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => adminService.deleteWaterSchedule(s._id).then(loadAll)}
                  aria-label="Delete schedule"
                  className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddWater} className="civic-card space-y-3 p-5 lg:col-span-5">
            <h3 className="font-bold text-navy-900">Publish Verified Water Schedule</h3>
            <input
              type="text"
              required
              placeholder="Ward Code (e.g. WARD-108)"
              value={waterForm.wardCode}
              onChange={(e) => setWaterForm((f) => ({ ...f, wardCode: e.target.value }))}
              className="civic-input text-sm"
            />
            <input
              type="text"
              required
              placeholder="Area Name (e.g. Miyapur)"
              value={waterForm.areaName}
              onChange={(e) => setWaterForm((f) => ({ ...f, areaName: e.target.value }))}
              className="civic-input text-sm"
            />
            <input
              type="text"
              required
              placeholder="Zone"
              value={waterForm.zone}
              onChange={(e) => setWaterForm((f) => ({ ...f, zone: e.target.value }))}
              className="civic-input text-sm"
            />
            <input
              type="text"
              required
              placeholder="Supply Days (comma-separated)"
              value={waterForm.supplyDays}
              onChange={(e) => setWaterForm((f) => ({ ...f, supplyDays: e.target.value }))}
              className="civic-input text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={waterForm.startTime}
                onChange={(e) => setWaterForm((f) => ({ ...f, startTime: e.target.value }))}
                className="civic-input text-sm"
              />
              <input
                type="text"
                required
                value={waterForm.endTime}
                onChange={(e) => setWaterForm((f) => ({ ...f, endTime: e.target.value }))}
                className="civic-input text-sm"
              />
            </div>
            <button type="submit" className="civic-btn-primary w-full text-sm">
              <Plus className="h-4 w-4" />
              <span>Save Water Schedule</span>
            </button>
          </form>
        </div>
      )}

      {tab === 'facilities' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            {facilities.map((f) => (
              <div key={f._id} className="civic-card flex items-start justify-between gap-3 p-4 text-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-navy-900">{f.name}</span>
                    {f.isDemo && <DemoBadge />}
                  </div>
                  <p className="text-xs text-slate-600">
                    {f.type} &bull; {f.operationalStatus} &bull; {f.addressText}
                  </p>
                </div>
                <select
                  aria-label={`Status for ${f.name}`}
                  value={f.operationalStatus}
                  onChange={(e) =>
                    adminService.updateFacility(f._id, { operationalStatus: e.target.value }).then(loadAll)
                  }
                  className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold"
                >
                  <option value="Operational">Operational</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddFacility} className="civic-card space-y-3 p-5 lg:col-span-5">
            <h3 className="font-bold text-navy-900">Add Verified Public Facility</h3>
            <input
              type="text"
              required
              placeholder="Facility Name"
              value={facilityForm.name}
              onChange={(e) => setFacilityForm((f) => ({ ...f, name: e.target.value }))}
              className="civic-input text-sm"
            />
            <select
              value={facilityForm.type}
              onChange={(e) => setFacilityForm((f) => ({ ...f, type: e.target.value }))}
              className="civic-input text-sm"
            >
              <option value="PUBLIC_TOILET">Public Toilet</option>
              <option value="PARK">Park</option>
              <option value="WATER_KIOSK">Water Kiosk</option>
              <option value="HEALTH_CENTER">Health Center</option>
              <option value="COMMUNITY_HALL">Community Hall</option>
            </select>
            <input
              type="text"
              required
              placeholder="Address"
              value={facilityForm.addressText}
              onChange={(e) => setFacilityForm((f) => ({ ...f, addressText: e.target.value }))}
              className="civic-input text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="0.0001"
                required
                value={facilityForm.lat}
                onChange={(e) => setFacilityForm((f) => ({ ...f, lat: e.target.value }))}
                className="civic-input text-sm"
              />
              <input
                type="number"
                step="0.0001"
                required
                value={facilityForm.lng}
                onChange={(e) => setFacilityForm((f) => ({ ...f, lng: e.target.value }))}
                className="civic-input text-sm"
              />
            </div>
            <button type="submit" className="civic-btn-primary w-full text-sm">
              <Plus className="h-4 w-4" />
              <span>Add Facility</span>
            </button>
          </form>
        </div>
      )}

      {tab === 'transport' && (
        <div className="space-y-3">
          {routes.map((r) => (
            <div key={r._id} className="civic-card flex items-center justify-between gap-3 p-4 text-sm">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-navy-900">{r.routeNumber}</span>
                  <span className="font-bold">{r.routeName}</span>
                  {r.isDemo && <DemoBadge />}
                </div>
                <p className="text-xs text-slate-600">
                  {r.origin} → {r.destination} &bull; {r.stops.length} stops &bull; {r.verifiedSource}
                </p>
              </div>
              <button
                type="button"
                onClick={() => adminService.deleteTransportRoute(r._id).then(loadAll)}
                aria-label={`Delete route ${r.routeNumber}`}
                className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
