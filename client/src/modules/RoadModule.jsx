import { AlertOctagon, MapPin } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ComplaintCard } from '../components/complaints/ComplaintCard.jsx';
import { ComplaintForm } from '../components/complaints/ComplaintForm.jsx';
import { EmptyState, LoadingState } from '../components/common/States.jsx';
import { CivicMap } from '../components/map/CivicMap.jsx';
import { VoiceAssistant } from '../components/voice/VoiceAssistant.jsx';
import { complaintService } from '../services/domainServices.js';

export function RoadModule() {
  const [nearbyRoads, setNearbyRoads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [includeDemo, setIncludeDemo] = useState(true);
  const [voiceDraft, setVoiceDraft] = useState(null);

  const loadNearby = useCallback(async () => {
    setLoading(true);
    try {
      const data = await complaintService.getNearby({
        category: 'ROAD',
        includeDemo: includeDemo ? 'true' : 'false',
      });
      setNearbyRoads(data.complaints || []);
    } finally {
      setLoading(false);
    }
  }, [includeDemo]);

  useEffect(() => {
    loadNearby();
  }, [loadNearby]);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div className="rounded-3xl bg-navy-900 p-6 text-white sm:p-8">
        <div className="flex items-center gap-2 text-amber-300 text-sm font-bold uppercase">
          <AlertOctagon className="h-4 w-4" aria-hidden="true" />
          <span>Service Module 1 — Road Infrastructure</span>
        </div>
        <h1 className="mt-2 text-3xl font-extrabold">
          Report Potholes, Damaged Roads & Open Manholes
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-200">
          Speak in Telugu, Hindi, or English to report road hazards, attach photos, pin the spot on OpenStreetMap, and inspect nearby active road reports.
        </p>
      </div>

      <VoiceAssistant compact onComplaintSubmitted={loadNearby} onSpeechParsed={setVoiceDraft} />

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <ComplaintForm defaultCategory="ROAD" externalVoiceDraft={voiceDraft} onSuccess={loadNearby} />
        </div>

        <div className="space-y-4 lg:col-span-6">
          <div className="civic-card p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-navy-900">
                <MapPin className="h-5 w-5 text-civic-teal" aria-hidden="true" />
                <span>Nearby Road Reports</span>
              </h2>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-navy-800">
                <input
                  type="checkbox"
                  checked={includeDemo}
                  onChange={(e) => setIncludeDemo(e.target.checked)}
                />
                <span>Show Demo Seed Pins</span>
              </label>
            </div>

            <CivicMap
              heightClass="h-64"
              markers={nearbyRoads.map((c) => ({
                id: c.complaintId,
                coordinates: c.coordinates,
                title: `${c.complaintId}: ${c.title}`,
                subtitle: c.addressText,
                badge: `${c.status}${c.isDemo ? ' • DEMO' : ''}`,
              }))}
            />
          </div>

          {loading ? (
            <LoadingState message="Loading nearby road issues…" />
          ) : nearbyRoads.length === 0 ? (
            <EmptyState
              title="No nearby road hazards reported"
              description="Reports submitted by citizens with map coordinates appear here."
            />
          ) : (
            <div className="space-y-3">
              {nearbyRoads.slice(0, 5).map((item) => (
                <ComplaintCard key={item.complaintId} complaint={item} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
