import { Accessibility, Building, Clock, Flag, MapPin, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ComplaintForm } from '../components/complaints/ComplaintForm.jsx';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/common/States.jsx';
import { DemoBadge } from '../components/common/StatusBadge.jsx';
import { CivicMap } from '../components/map/CivicMap.jsx';
import { VoiceAssistant } from '../components/voice/VoiceAssistant.jsx';
import { civicDataService } from '../services/domainServices.js';

const FACILITY_TYPE_LABELS = {
  '': 'All Facilities',
  PUBLIC_TOILET: 'Public Toilets',
  PARK: 'Public Parks',
  WATER_KIOSK: 'Drinking Water Kiosks',
  HEALTH_CENTER: 'Health Centers',
  COMMUNITY_HALL: 'Community Halls',
};

export function FacilitiesModule() {
  const [typeFilter, setTypeFilter] = useState('');
  const [search, setSearch] = useState('');
  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedFacility, setSelectedFacility] = useState(null);
  const [voiceDraft, setVoiceDraft] = useState(null);

  const loadFacilities = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await civicDataService.getFacilities({
        type: typeFilter || undefined,
        search: search.trim() || undefined,
      });
      setFacilities(data.facilities || []);
    } catch (err) {
      setError(err.message || 'Unable to load public facilities');
    } finally {
      setLoading(false);
    }
  }, [typeFilter, search]);

  useEffect(() => {
    loadFacilities();
  }, [loadFacilities]);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div className="rounded-3xl bg-navy-900 p-6 text-white sm:p-8">
        <div className="flex items-center gap-2 text-purple-300 text-sm font-bold uppercase">
          <Building className="h-4 w-4" aria-hidden="true" />
          <span>Service Module 6 — Public Facilities</span>
        </div>
        <h1 className="mt-2 text-3xl font-extrabold">
          Locate Public Toilets, Parks & Water Kiosks or Report Damage
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-200">
          Browse verified public amenities with accessibility details and operational status, or report unhygienic or damaged facilities.
        </p>
      </div>

      <VoiceAssistant compact onSpeechParsed={setVoiceDraft} />

      <div className="civic-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap gap-2">
          {Object.entries(FACILITY_TYPE_LABELS).map(([val, label]) => (
            <button
              key={val || 'ALL'}
              type="button"
              onClick={() => setTypeFilter(val)}
              className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition min-h-[42px] ${
                typeFilter === val
                  ? 'bg-navy-900 text-white'
                  : 'border border-slate-300 bg-white text-navy-800 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            aria-label="Search facilities"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search area or facility…"
            className="civic-input pl-9 text-sm"
          />
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <CivicMap
            heightClass="h-72"
            markers={facilities.map((f) => ({
              id: f._id,
              coordinates: f.location?.coordinates,
              title: f.name,
              subtitle: f.addressText,
              badge: `${f.operationalStatus} • ${f.openingHours}`,
              kind: 'facility',
            }))}
          />

          {loading ? (
            <LoadingState message="Loading verified public facilities…" />
          ) : error ? (
            <ErrorState message={error} onRetry={loadFacilities} />
          ) : facilities.length === 0 ? (
            <EmptyState title="No public facilities match this filter" />
          ) : (
            <div className="space-y-3">
              {facilities.map((f) => (
                <article key={f._id} className="civic-card space-y-2 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-purple-50 px-2.5 py-0.5 text-xs font-bold text-purple-900">
                          {FACILITY_TYPE_LABELS[f.type] || f.type}
                        </span>
                        <span
                          className={`rounded-md px-2.5 py-0.5 text-xs font-bold ${
                            f.operationalStatus === 'Operational'
                              ? 'bg-emerald-50 text-emerald-800'
                              : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {f.operationalStatus}
                        </span>
                        {f.isDemo && <DemoBadge />}
                      </div>
                      <h2 className="mt-1.5 text-lg font-extrabold text-navy-900">{f.name}</h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedFacility(f)}
                      className="civic-btn-secondary text-xs min-h-[38px]"
                    >
                      <Flag className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
                      <span>Report Issue Here</span>
                    </button>
                  </div>

                  <p className="text-sm text-slate-600">{f.description}</p>
                  <div className="flex flex-wrap gap-4 text-xs text-slate-700">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-civic-teal" />
                      {f.addressText}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-civic-teal" />
                      {f.openingHours}
                    </span>
                  </div>

                  {f.accessibilityFeatures?.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <Accessibility className="h-4 w-4 text-civic-teal" aria-hidden="true" />
                      {f.accessibilityFeatures.map((feat) => (
                        <span
                          key={feat}
                          className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-900"
                        >
                          {feat}
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="text-[11px] text-slate-500">Source: {f.verifiedSource}</p>
                </article>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5">
          {selectedFacility && (
            <div className="mb-3 rounded-xl border border-purple-200 bg-purple-50 px-4 py-2.5 text-sm text-purple-950">
              Reporting issue for: <strong>{selectedFacility.name}</strong>
            </div>
          )}
          <ComplaintForm
            key={selectedFacility?._id || 'facility-default'}
            defaultCategory="FACILITY"
            defaultIssueType="FACILITY_DAMAGE"
            facilityRef={selectedFacility?._id || null}
            defaultAddress={selectedFacility?.addressText || ''}
            externalVoiceDraft={voiceDraft}
          />
        </div>
      </div>
    </div>
  );
}
