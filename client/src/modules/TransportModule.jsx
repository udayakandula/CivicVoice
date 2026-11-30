import { Bus, Clock, MapPin, Navigation, Search } from 'lucide-react';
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

export function TransportModule() {
  const [origin, setOrigin] = useState('');
  const [destination, setDestination] = useState('');
  const [routeNumber, setRouteNumber] = useState('');
  const [routes, setRoutes] = useState([]);
  const [stops, setStops] = useState([]);
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [voiceDraft, setVoiceDraft] = useState(null);

  const searchRoutes = useCallback(async (params = {}) => {
    setLoading(true);
    setError('');
    try {
      const [routesData, stopsData] = await Promise.all([
        civicDataService.getTransportRoutes(params),
        civicDataService.getTransportStops(),
      ]);
      const found = routesData.routes || [];
      setRoutes(found);
      setNotice(routesData.dataNotice || '');
      setStops(stopsData.stops || []);
      setSelectedRoute(found[0] || null);
    } catch (err) {
      setError(err.message || 'Unable to load verified transport data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    searchRoutes();
  }, [searchRoutes]);

  const handleSubmit = (e) => {
    e.preventDefault();
    searchRoutes({
      origin: origin.trim() || undefined,
      destination: destination.trim() || undefined,
      routeNumber: routeNumber.trim() || undefined,
    });
  };

  const mapMarkers = selectedRoute
    ? selectedRoute.stops.map((s) => ({
        id: s.stopCode,
        coordinates: s.location?.coordinates,
        title: `${s.order}. ${s.name} (${s.stopCode})`,
        subtitle: s.timings?.length ? `Timings: ${s.timings.slice(0, 3).join(', ')}` : '',
        badge: `Route ${selectedRoute.routeNumber}`,
        kind: 'stop',
      }))
    : stops.map((s) => ({
        id: s.stopCode,
        coordinates: s.coordinates,
        title: `${s.name} (${s.stopCode})`,
        subtitle: `Routes: ${s.routes.map((r) => r.routeNumber).join(', ')}`,
        kind: 'stop',
      }));

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
      <div className="rounded-3xl bg-navy-900 p-6 text-white sm:p-8">
        <div className="flex items-center gap-2 text-teal-300 text-sm font-bold uppercase">
          <Bus className="h-4 w-4" aria-hidden="true" />
          <span>Service Module 5 — Public Transport Discovery</span>
        </div>
        <h1 className="mt-2 text-3xl font-extrabold">
          Voice & Map Bus Route, Stop & Schedule Finder
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-200">
          Say “Bus from Secunderabad to Kondapur” or search below. CivicVoice displays strictly verified transport datasets and never fabricates bus timings.
        </p>
      </div>

      <VoiceAssistant compact onSpeechParsed={setVoiceDraft} />

      {/* Search Form */}
      <form onSubmit={handleSubmit} className="civic-card grid gap-4 p-5 sm:grid-cols-4">
        <div>
          <label htmlFor="tr-origin" className="block text-xs font-bold uppercase text-slate-600">
            Origin Stop
          </label>
          <input
            id="tr-origin"
            type="text"
            value={origin}
            onChange={(e) => setOrigin(e.target.value)}
            placeholder="e.g. Secunderabad"
            className="civic-input mt-1 text-sm"
          />
        </div>
        <div>
          <label htmlFor="tr-dest" className="block text-xs font-bold uppercase text-slate-600">
            Destination Stop
          </label>
          <input
            id="tr-dest"
            type="text"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            placeholder="e.g. Kondapur"
            className="civic-input mt-1 text-sm"
          />
        </div>
        <div>
          <label htmlFor="tr-num" className="block text-xs font-bold uppercase text-slate-600">
            Route Number
          </label>
          <input
            id="tr-num"
            type="text"
            value={routeNumber}
            onChange={(e) => setRouteNumber(e.target.value)}
            placeholder="e.g. 10H, 218D"
            className="civic-input mt-1 text-sm"
          />
        </div>
        <div className="flex items-end gap-2">
          <button type="submit" className="civic-btn-primary w-full text-sm">
            <Search className="h-4 w-4" aria-hidden="true" />
            <span>Find Routes</span>
          </button>
        </div>
      </form>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          {loading ? (
            <LoadingState message="Querying verified bus routes…" />
          ) : error ? (
            <ErrorState message={error} onRetry={() => searchRoutes()} />
          ) : routes.length === 0 ? (
            <EmptyState
              title="No matching verified routes found"
              description={notice}
              action={
                <button
                  type="button"
                  onClick={() => {
                    setOrigin('');
                    setDestination('');
                    setRouteNumber('');
                    searchRoutes();
                  }}
                  className="civic-btn-secondary text-sm"
                >
                  Reset & Show All Verified Routes
                </button>
              }
            />
          ) : (
            <div className="space-y-4">
              {routes.map((route) => {
                const isSelected = selectedRoute?._id === route._id;
                return (
                  <article
                    key={route._id}
                    className={`civic-card p-5 transition ${
                      isSelected ? 'border-2 border-civic-teal' : ''
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-lg bg-navy-900 px-3 py-1 font-mono text-sm font-extrabold text-white">
                            {route.routeNumber}
                          </span>
                          <span className="text-xs font-semibold text-civic-teal">
                            {route.serviceType}
                          </span>
                          {route.isDemo && <DemoBadge />}
                        </div>
                        <h2 className="mt-2 text-lg font-extrabold text-navy-900">
                          {route.routeName}
                        </h2>
                        <p className="text-sm text-slate-600">
                          <Navigation className="mr-1 inline h-3.5 w-3.5 text-civic-teal" />
                          {route.origin} → {route.destination}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedRoute(route)}
                        className="civic-btn-secondary text-xs min-h-[38px]"
                      >
                        {isSelected ? 'Viewing on Map' : 'Show Stops on Map'}
                      </button>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-4 text-xs font-medium text-navy-800">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-civic-teal" />
                        Every {route.frequencyMinutes} mins ({route.firstBus} – {route.lastBus})
                      </span>
                      <span>Fare: {route.fareRange}</span>
                    </div>

                    <div className="mt-3 border-t border-slate-100 pt-3">
                      <p className="mb-2 text-xs font-bold uppercase text-slate-500">
                        Verified Stops & Scheduled Timings
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {route.stops.map((stop) => (
                          <div
                            key={stop.stopCode}
                            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs"
                          >
                            <p className="font-bold text-navy-900">
                              {stop.order}. {stop.name}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {stop.timings?.slice(0, 2).join(', ') || `+${stop.scheduledOffsetMinutes}m`}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <p className="mt-3 text-[11px] text-slate-500">
                      Source: {route.verifiedSource}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        <div className="space-y-6 lg:col-span-5">
          <div className="civic-card p-5">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold text-navy-900">
              <MapPin className="h-5 w-5 text-civic-teal" aria-hidden="true" />
              <span>
                {selectedRoute ? `Route ${selectedRoute.routeNumber} Stops` : 'Verified Bus Stops'}
              </span>
            </h2>
            <CivicMap heightClass="h-72" markers={mapMarkers} />
          </div>

          <ComplaintForm defaultCategory="TRANSPORT" externalVoiceDraft={voiceDraft} />
        </div>
      </div>
    </div>
  );
}
