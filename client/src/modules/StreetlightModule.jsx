import { Lightbulb } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { ComplaintCard } from '../components/complaints/ComplaintCard.jsx';
import { ComplaintForm } from '../components/complaints/ComplaintForm.jsx';
import { EmptyState, LoadingState } from '../components/common/States.jsx';
import { CivicMap } from '../components/map/CivicMap.jsx';
import { VoiceAssistant } from '../components/voice/VoiceAssistant.jsx';
import { complaintService } from '../services/domainServices.js';

export function StreetlightModule() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [voiceDraft, setVoiceDraft] = useState(null);

  const loadReports = useCallback(async () => {
    setLoading(true);
    try {
      const data = await complaintService.getNearby({ category: 'STREETLIGHT' });
      setReports(data.complaints || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div className="rounded-3xl bg-navy-900 p-6 text-white sm:p-8">
        <div className="flex items-center gap-2 text-indigo-300 text-sm font-bold uppercase">
          <Lightbulb className="h-4 w-4" aria-hidden="true" />
          <span>Service Module 4 — Streetlights & Public Lighting</span>
        </div>
        <h1 className="mt-2 text-3xl font-extrabold">
          Report Non-Working Streetlights & Dark Public Areas
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-200">
          Improve night-time pedestrian and road safety by reporting faulty poles, flickering lamps, or unlit stretches.
        </p>
      </div>

      <VoiceAssistant compact onComplaintSubmitted={loadReports} onSpeechParsed={setVoiceDraft} />

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <ComplaintForm defaultCategory="STREETLIGHT" externalVoiceDraft={voiceDraft} onSuccess={loadReports} />
        </div>

        <div className="space-y-4 lg:col-span-6">
          <div className="civic-card p-5">
            <h2 className="mb-3 text-lg font-extrabold text-navy-900">
              Nearby Streetlight & Dark Zone Reports
            </h2>
            <CivicMap
              heightClass="h-64"
              markers={reports.map((c) => ({
                id: c.complaintId,
                coordinates: c.coordinates,
                title: `${c.complaintId}: ${c.title}`,
                subtitle: c.addressText,
                badge: c.status,
              }))}
            />
          </div>

          {loading ? (
            <LoadingState message="Loading streetlight reports…" />
          ) : reports.length === 0 ? (
            <EmptyState title="No nearby streetlight reports" />
          ) : (
            <div className="space-y-3">
              {reports.slice(0, 5).map((item) => (
                <ComplaintCard key={item.complaintId} complaint={item} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
