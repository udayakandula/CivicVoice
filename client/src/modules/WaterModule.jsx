import { Clock, Droplets, PhoneCall, Search } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ComplaintForm } from '../components/complaints/ComplaintForm.jsx';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/common/States.jsx';
import { DemoBadge } from '../components/common/StatusBadge.jsx';
import { VoiceAssistant } from '../components/voice/VoiceAssistant.jsx';
import { civicDataService } from '../services/domainServices.js';

export function WaterModule() {
  const [areaQuery, setAreaQuery] = useState('');
  const [schedules, setSchedules] = useState([]);
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [issuePreset, setIssuePreset] = useState('WATER_LEAKAGE');
  const [voiceDraft, setVoiceDraft] = useState(null);

  const fetchSchedules = useCallback(async (area = '') => {
    setLoading(true);
    setError('');
    try {
      const data = await civicDataService.getWaterSchedules(area ? { area } : {});
      setSchedules(data.schedules || []);
      setNotice(data.dataNotice || '');
    } catch (err) {
      setError(err.message || 'Unable to load verified water schedules');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSchedules();
  }, [fetchSchedules]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchSchedules(areaQuery);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div className="rounded-3xl bg-navy-900 p-6 text-white sm:p-8">
        <div className="flex items-center gap-2 text-sky-300 text-sm font-bold uppercase">
          <Droplets className="h-4 w-4" aria-hidden="true" />
          <span>Service Module 2 — Water Services</span>
        </div>
        <h1 className="mt-2 text-3xl font-extrabold">
          Water Supply Schedules, Leaks & Tanker Requests
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-200">
          Inspect verified municipal water supply schedules by ward or area, report pipe leakages or shortages, or submit a tanker assistance request.
        </p>
      </div>

      <VoiceAssistant compact onSpeechParsed={setVoiceDraft} />

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Verified Water Supply Schedules */}
        <section className="space-y-4 lg:col-span-6">
          <div className="civic-card p-5">
            <h2 className="text-xl font-extrabold text-navy-900">
              Verified Water Supply Schedules
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              All timings come directly from configured verified water board datasets — never estimated or invented.
            </p>

            <form onSubmit={handleSearch} className="mt-4 flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="search"
                  aria-label="Search ward or area water schedule"
                  value={areaQuery}
                  onChange={(e) => setAreaQuery(e.target.value)}
                  placeholder="Search area or ward (e.g. Madhapur, WARD-104)…"
                  className="civic-input pl-9 text-sm"
                />
              </div>
              <button type="submit" className="civic-btn-navy text-sm shrink-0">
                Search
              </button>
            </form>
          </div>

          {loading ? (
            <LoadingState message="Loading verified water schedules…" />
          ) : error ? (
            <ErrorState message={error} onRetry={() => fetchSchedules(areaQuery)} />
          ) : schedules.length === 0 ? (
            <EmptyState
              title="No verified water schedule found for that area"
              description={notice}
            />
          ) : (
            <div className="space-y-3">
              {schedules.map((s) => (
                <article key={s._id} className="civic-card p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-extrabold text-navy-900">
                        {s.areaName}{' '}
                        <span className="text-sm font-semibold text-civic-teal">
                          ({s.wardCode})
                        </span>
                      </h3>
                      <p className="text-xs text-slate-500">{s.zone}</p>
                    </div>
                    {s.isDemo && <DemoBadge />}
                  </div>

                  <div className="flex flex-wrap gap-3 pt-1 text-sm text-navy-900">
                    <span className="inline-flex items-center gap-1.5 font-semibold">
                      <Clock className="h-4 w-4 text-sky-600" aria-hidden="true" />
                      {s.startTime} – {s.endTime}
                    </span>
                    <span className="rounded-md bg-sky-50 px-2 py-0.5 text-xs font-semibold text-sky-800">
                      Pressure: {s.pressureLevel}
                    </span>
                  </div>

                  <p className="text-sm text-slate-700">
                    <strong>Supply Days:</strong> {s.supplyDays.join(', ')}
                  </p>
                  {s.notes && <p className="text-xs text-slate-600">{s.notes}</p>}

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2 text-xs text-slate-500">
                    <span>Source: {s.verifiedSource}</span>
                    <span className="inline-flex items-center gap-1 font-semibold text-navy-800">
                      <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
                      Helpline: {s.tankerHelpline}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Water Complaint & Tanker Assistance Form */}
        <section className="space-y-3 lg:col-span-6">
          <div className="flex flex-wrap gap-2">
            {[
              { value: 'WATER_LEAKAGE', label: 'Report Leakage' },
              { value: 'WATER_SHORTAGE', label: 'Water Shortage' },
              { value: 'TANKER_REQUEST', label: 'Request Tanker Assistance' },
            ].map((btn) => (
              <button
                key={btn.value}
                type="button"
                onClick={() => setIssuePreset(btn.value)}
                className={`rounded-xl px-4 py-2 text-sm font-bold transition min-h-[42px] ${
                  issuePreset === btn.value
                    ? 'bg-civic-teal text-white'
                    : 'border border-slate-300 bg-white text-navy-800 hover:bg-slate-50'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <ComplaintForm
            key={issuePreset}
            defaultCategory="WATER"
            defaultIssueType={issuePreset}
            externalVoiceDraft={voiceDraft}
          />
        </section>
      </div>
    </div>
  );
}
