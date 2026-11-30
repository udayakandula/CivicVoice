import {
  AlertTriangle,
  Bus,
  CheckCircle2,
  Droplets,
  Edit3,
  ImagePlus,
  Loader2,
  MapPin,
  Mic,
  MicOff,
  Send,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useVoiceAssistant } from '../../hooks/useVoiceAssistant.js';
import { CivicMap } from '../map/CivicMap.jsx';
import { StatusBadge } from '../common/StatusBadge.jsx';
import { SERVICE_MODULES } from '../../utils/constants.js';

const BADGE_STYLES = {
  idle: 'bg-slate-200 text-slate-800',
  listening: 'bg-teal-100 text-teal-900 border border-teal-300',
  processing: 'bg-sky-100 text-sky-900 border border-sky-300',
  recognized: 'bg-emerald-100 text-emerald-900 border border-emerald-300',
  failed: 'bg-rose-100 text-rose-900 border border-rose-300',
};

export function VoiceAssistant({
  onComplaintSubmitted = null,
  onSpeechParsed = null,
  compact = false,
}) {
  const { language, setLanguage, languages, t } = useLanguage();
  const voice = useVoiceAssistant({ onComplaintSubmitted, onSpeechParsed });
  const [textInput, setTextInput] = useState('');
  const [uploadErr, setUploadErr] = useState('');
  const [uploading, setUploading] = useState(false);

  const handleTextSubmit = async (e) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    await voice.processTranscript(textInput, null, 'text');
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadErr('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setUploadErr('Only JPEG, PNG, and WebP photos are allowed.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadErr('Photo must be 5 MB or smaller.');
      return;
    }
    setUploading(true);
    try {
      await voice.attachDraftPhoto(file);
    } catch (err) {
      setUploadErr(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleConfirmSubmit = async () => {
    const res = await voice.submitConfirmedComplaint();
    if (res?.requiresAuth) {
      setUploadErr('');
    }
  };

  const speechStatusText = voice.browserSupport.browserSttSupported
    ? 'Browser Voice Input Ready'
    : voice.serverCapabilities.speech?.cloudConfigured
    ? 'Cloud Speech Ready'
    : 'Browser Voice Unavailable — Use Typed Input Below';

  return (
    <section
      aria-label={t.voice.heading}
      className={`civic-card overflow-hidden border-2 border-navy-200 ${
        compact ? 'p-4 sm:p-6' : 'p-5 sm:p-8'
      }`}
    >
      {/* Top Language & Provider Status Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-xl font-extrabold text-navy-900 sm:text-2xl">
            {t.voice.heading}
          </h2>
          <p className="text-sm text-slate-600">{t.voice.subheading}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Voice language selector">
          {languages.map((lang) => (
            <button
              key={lang.code}
              type="button"
              onClick={() => setLanguage(lang.code)}
              aria-pressed={language === lang.code}
              className={`rounded-xl px-3.5 py-2 text-sm font-bold transition min-h-[42px] ${
                language === lang.code
                  ? 'bg-navy-900 text-white shadow-sm'
                  : 'border border-slate-300 bg-white text-navy-800 hover:bg-slate-50'
              }`}
            >
              {lang.nativeLabel}
            </button>
          ))}
        </div>
      </div>

      {/* Honest Capability Banner + Explicit Voice State Pill */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2 text-xs text-slate-700">
        <div className="flex flex-wrap items-center gap-2">
          <span
            data-testid="voice-status-badge"
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
              BADGE_STYLES[voice.voiceStatusBadge.key] || BADGE_STYLES.idle
            }`}
          >
            {voice.voiceStatusBadge.label}
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            {voice.browserSupport.browserSttSupported || voice.serverCapabilities.speech?.cloudConfigured ? (
              <Mic className="h-3.5 w-3.5 text-civic-teal" aria-hidden="true" />
            ) : (
              <MicOff className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
            )}
            {speechStatusText}
          </span>
        </div>
        <span className="text-slate-500">
          AI Triage:{' '}
          <strong className="text-navy-800">
            {voice.serverCapabilities.ai?.geminiConfigured
              ? 'Gemini Server-Side'
              : 'Local Rule Engine (Set GEMINI_API_KEY for Gemini)'}
          </strong>
        </span>
      </div>

      {/* Microphone Permission Consent Modal / Inline Card */}
      {voice.showConsentPrompt && (
        <div
          role="dialog"
          aria-label="Microphone permission consent"
          className="mt-4 rounded-2xl border-2 border-civic-teal bg-teal-50 p-4 text-navy-900"
        >
          <p className="font-bold text-navy-900">Microphone Permission & Privacy Notice</p>
          <p className="mt-1 text-sm text-navy-800">{t.voice.consentNotice}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={voice.confirmMicConsentAndListen}
              className="civic-btn-primary text-sm"
            >
              <Mic className="h-4 w-4" aria-hidden="true" />
              <span>{t.voice.allowMic}</span>
            </button>
            <button
              type="button"
              onClick={() => voice.setShowConsentPrompt(false)}
              className="civic-btn-secondary text-sm"
            >
              Use Text Instead
            </button>
          </div>
        </div>
      )}

      {/* Main Microphone CTA & Live State */}
      <div className="mt-5 flex flex-col items-center gap-4 rounded-2xl bg-gradient-to-br from-navy-900 to-navy-800 p-6 text-center text-white">
        {voice.state === 'listening' ? (
          <>
            <div className="relative flex h-24 w-24 items-center justify-center">
              <span className="absolute inset-0 animate-ping rounded-full bg-teal-400/40" />
              <div className="relative flex h-20 w-20 items-center justify-center rounded-full bg-civic-teal text-white shadow-lg">
                <Mic className="h-9 w-9" aria-hidden="true" />
              </div>
            </div>
            <p className="text-lg font-bold text-teal-200" aria-live="polite">
              {t.voice.listening}
            </p>
            {voice.interimTranscript && (
              <p className="max-w-xl rounded-xl bg-navy-950/70 px-4 py-2 text-base italic text-white">
                “{voice.interimTranscript}”
              </p>
            )}
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={voice.stopListening}
                className="inline-flex items-center gap-2 rounded-xl bg-civic-teal px-5 py-3 font-semibold text-white hover:bg-civic-tealDark min-h-[48px]"
              >
                <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                <span>{t.voice.stopListening}</span>
              </button>
              <button
                type="button"
                onClick={voice.cancelListening}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-400 px-4 py-3 font-semibold text-white hover:bg-navy-700 min-h-[48px]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>{t.voice.cancel}</span>
              </button>
            </div>
          </>
        ) : voice.state === 'processing' || voice.state === 'submitting' ? (
          <div className="flex flex-col items-center gap-3 py-4" aria-live="polite">
            <Loader2 className="h-12 w-12 animate-spin text-teal-300" aria-hidden="true" />
            <p className="text-lg font-bold">
              {voice.state === 'submitting' ? 'Submitting confirmed complaint…' : t.voice.processing}
            </p>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={voice.beginListening}
              aria-label={t.voice.tapToSpeak}
              className="group flex h-24 w-24 items-center justify-center rounded-full bg-civic-teal text-white shadow-xl ring-4 ring-teal-300/30 transition hover:scale-105 hover:bg-teal-500 focus-visible:ring-4 focus-visible:ring-white"
            >
              <Mic className="h-10 w-10" aria-hidden="true" />
            </button>
            <div>
              <p className="text-lg font-bold">{t.voice.tapToSpeak}</p>
              <p className="text-xs text-slate-300 mt-0.5">
                {language === 'te-IN'
                  ? 'తెలుగులో మాట్లాడటానికి మైక్ నొక్కండి'
                  : language === 'hi-IN'
                  ? 'हिंदी में बोलने के लिए माइक दबाएं'
                  : 'Press microphone to speak or type your issue below'}
              </p>
            </div>
          </>
        )}

        {voice.isSpeaking && (
          <button
            type="button"
            onClick={voice.stopSpeaking}
            className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold text-teal-100 hover:bg-white/25"
          >
            <VolumeX className="h-4 w-4" aria-hidden="true" />
            <span>{t.voice.stopSpeaking}</span>
          </button>
        )}
      </div>

      {/* Accessible Typed Input / Transcript Correction Bar */}
      <form onSubmit={handleTextSubmit} className="mt-4 space-y-2">
        <label htmlFor="voice-text-input" className="block text-sm font-semibold text-navy-800">
          {t.voice.typeFallbackLabel}
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="voice-text-input"
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder={t.voice.typePlaceholder}
            className="civic-input flex-1"
          />
          <button type="submit" className="civic-btn-navy shrink-0">
            <Send className="h-4 w-4" aria-hidden="true" />
            <span>{t.voice.sendText}</span>
          </button>
        </div>
      </form>

      {/* Quick Examples */}
      {voice.state === 'idle' && (
        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            {t.voice.quickExamplesTitle}
          </p>
          <div className="flex flex-wrap gap-2">
            {t.voice.examples.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => {
                  setTextInput(ex);
                  voice.processTranscript(ex, null, 'text');
                }}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-navy-800 transition hover:border-civic-teal hover:bg-teal-50"
              >
                {ex}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Transcript & Assistant Reply Display */}
      {(voice.transcript || voice.assistantMessage) && (
        <div className="mt-5 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4" aria-live="polite">
          {voice.transcript && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <div>
                <span className="font-bold text-navy-800">Captured Input: </span>
                <span className="text-navy-900">“{voice.transcript}”</span>
              </div>
              {voice.confidence !== null && (
                <span className="rounded-md bg-white px-2 py-0.5 text-xs font-semibold text-slate-600 border border-slate-200">
                  Confidence: {Math.round(voice.confidence * 100)}%
                </span>
              )}
            </div>
          )}

          {voice.assistantMessage && (
            <div className="flex items-start gap-2.5 rounded-xl bg-white p-3.5 border border-teal-100">
              <Volume2 className="mt-0.5 h-5 w-5 shrink-0 text-civic-teal" aria-hidden="true" />
              <div className="flex-1 text-sm font-medium text-navy-900">
                {voice.assistantMessage}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Low Confidence / Retry Prompt */}
      {voice.state === 'low_confidence' && (
        <div className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950">
          <div className="flex items-center gap-2 font-bold">
            <AlertTriangle className="h-5 w-5 text-amber-700" aria-hidden="true" />
            <span>{t.voice.lowConfidenceTitle}</span>
          </div>
          <p className="mt-1 text-sm">{t.voice.lowConfidenceHint}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setTextInput(voice.transcript);
                voice.beginListening();
              }}
              className="civic-btn-primary text-sm"
            >
              Speak Again
            </button>
            <button
              type="button"
              onClick={() => setTextInput(voice.transcript)}
              className="civic-btn-secondary text-sm"
            >
              <Edit3 className="h-4 w-4" aria-hidden="true" />
              <span>Edit in Text Box</span>
            </button>
          </div>
        </div>
      )}

      {/* Error State */}
      {voice.errorMessage && voice.errorMessage !== 'AUTH_REQUIRED' && (
        <div role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-900">
          <span className="font-bold">Recognition failed: </span>
          {voice.errorMessage}
        </div>
      )}

      {/* Clarifying / Editable Complaint Form Fields */}
      {voice.state === 'clarifying' && voice.draft.category && (
        <div className="mt-5 space-y-4 rounded-2xl border-2 border-civic-teal bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-bold text-navy-900">
              Complete Details ({voice.draft.category})
            </h3>
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
              Speech recognized
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="voice-category-select" className="block text-sm font-semibold text-navy-800">
                Detected Category
              </label>
              <select
                id="voice-category-select"
                value={voice.draft.category}
                onChange={(e) => {
                  const nextCat = e.target.value;
                  const mod = SERVICE_MODULES.find((m) => m.key === nextCat);
                  voice.setDraft((d) => ({
                    ...d,
                    category: nextCat,
                    issueType: mod?.issueTypes[0]?.value || d.issueType,
                  }));
                }}
                className="civic-input mt-1"
              >
                {SERVICE_MODULES.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.title['en-IN']}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="voice-title-input" className="block text-sm font-semibold text-navy-800">
                Complaint Title
              </label>
              <input
                id="voice-title-input"
                type="text"
                value={voice.draft.title}
                onChange={(e) =>
                  voice.setDraft((d) => ({ ...d, title: e.target.value }))
                }
                className="civic-input mt-1"
              />
            </div>
          </div>

          <div>
            <label htmlFor="voice-description-input" className="block text-sm font-semibold text-navy-800">
              Complaint Description (Recognized Speech)
            </label>
            <textarea
              id="voice-description-input"
              rows={2}
              value={voice.draft.description}
              onChange={(e) =>
                voice.setDraft((d) => ({ ...d, description: e.target.value }))
              }
              className="civic-input mt-1 min-h-[76px]"
            />
          </div>

          <div>
            <label htmlFor="voice-location-text" className="block text-sm font-semibold text-navy-800">
              Location / Landmark *
            </label>
            <input
              id="voice-location-text"
              type="text"
              value={voice.draft.addressText}
              onChange={(e) =>
                voice.setDraft((d) => ({ ...d, addressText: e.target.value }))
              }
              placeholder="Enter street, metro pillar, or landmark"
              className="civic-input mt-1"
            />
          </div>

          <CivicMap
            selectedCoordinates={voice.draft.coordinates}
            onSelectCoordinates={(coords) =>
              voice.setDraft((d) => ({ ...d, coordinates: coords }))
            }
            heightClass="h-56"
          />

          <div className="flex flex-wrap items-center gap-3">
            <label className="civic-btn-secondary cursor-pointer text-sm">
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
              <span>{uploading ? 'Uploading…' : 'Attach Optional Photo'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoChange}
                className="sr-only"
              />
            </label>
            {voice.draft.photoUrls.length > 0 && (
              <span className="text-xs font-semibold text-emerald-700">
                {voice.draft.photoUrls.length} photo(s) attached
              </span>
            )}
            {uploadErr && <span className="text-xs font-semibold text-rose-700">{uploadErr}</span>}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={voice.proceedToConfirmation}
              className="civic-btn-primary"
            >
              Review Summary
            </button>
            <button
              type="button"
              onClick={voice.resetAssistant}
              className="civic-btn-secondary"
            >
              {t.voice.discard}
            </button>
          </div>
        </div>
      )}

      {/* Explicit Confirmation Step (NEVER auto-submits!) */}
      {voice.state === 'confirming' && (
        <div className="mt-5 space-y-4 rounded-2xl border-2 border-navy-900 bg-teal-50/40 p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-lg font-extrabold text-navy-900">{t.voice.confirmBanner}</h3>
            <span className="rounded-lg bg-navy-900 px-2.5 py-1 text-xs font-bold text-white">
              {voice.draft.category}
            </span>
          </div>

          <dl className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold uppercase text-slate-500">Issue Type</dt>
              <dd className="font-bold text-navy-900">{voice.draft.issueType}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase text-slate-500">Location</dt>
              <dd className="font-bold text-navy-900 flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-civic-teal shrink-0" aria-hidden="true" />
                {voice.draft.addressText}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs font-semibold uppercase text-slate-500">Description</dt>
              <dd className="text-navy-900">{voice.draft.description}</dd>
            </div>
          </dl>

          {!voice.draft.coordinates && (
            <div>
              <p className="mb-2 text-xs font-semibold text-slate-600">
                Optional: Pin exact coordinates on the map before confirming
              </p>
              <CivicMap
                selectedCoordinates={voice.draft.coordinates}
                onSelectCoordinates={(coords) =>
                  voice.setDraft((d) => ({ ...d, coordinates: coords }))
                }
                heightClass="h-48"
              />
            </div>
          )}

          {voice.errorMessage === 'AUTH_REQUIRED' && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
              <p className="font-bold">Sign in to submit your confirmed complaint</p>
              <p className="mt-1">
                Your voice summary is saved. Sign in or create an account and you will return straight to this confirmation screen.
              </p>
              <div className="mt-3 flex gap-2">
                <Link to="/login" className="civic-btn-primary text-sm">
                  Sign In
                </Link>
                <Link to="/register" className="civic-btn-secondary text-sm">
                  Register
                </Link>
              </div>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleConfirmSubmit}
              className="civic-btn-primary"
            >
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              <span>{t.voice.confirmAndSubmit}</span>
            </button>
            <button
              type="button"
              onClick={() => voice.setState('clarifying')}
              className="civic-btn-secondary"
            >
              {t.voice.editDetails}
            </button>
            <button
              type="button"
              onClick={voice.resetAssistant}
              className="civic-btn-secondary text-rose-700"
            >
              {t.voice.discard}
            </button>
          </div>
        </div>
      )}

      {/* Completed Submission Card */}
      {voice.state === 'completed' && voice.submittedComplaint && (
        <div className="mt-5 rounded-2xl border-2 border-emerald-400 bg-emerald-50 p-5 text-emerald-950">
          <div className="flex items-center gap-2 text-lg font-extrabold">
            <CheckCircle2 className="h-6 w-6 text-emerald-700" aria-hidden="true" />
            <span>Complaint Submitted: {voice.submittedComplaint.complaintId}</span>
          </div>
          <p className="mt-1 text-sm">
            Save this tracking ID to check progress anytime by voice or on your Citizen Dashboard.
          </p>
          {voice.submittedComplaint.potentialDuplicates?.length > 0 && (
            <p className="mt-2 rounded-lg bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-950">
              Note: A similar nearby complaint ({voice.submittedComplaint.potentialDuplicates[0].complaintId}) was flagged for admin verification. Your report was preserved separately.
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-3">
            <Link
              to={`/complaints/${voice.submittedComplaint.complaintId}`}
              className="civic-btn-primary text-sm"
            >
              View Complaint Details
            </Link>
            <button
              type="button"
              onClick={voice.resetAssistant}
              className="civic-btn-secondary text-sm"
            >
              Start Another Request
            </button>
          </div>
        </div>
      )}

      {/* Service Lookup Results (Tracking / Water Schedule / Transport / Facilities) */}
      {voice.state === 'service_result' && voice.serviceLookupResult && (
        <div className="mt-5 space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
          {voice.serviceLookupResult.type === 'TRACK_COMPLAINT' && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-navy-900">
                  {voice.serviceLookupResult.complaint.complaintId} —{' '}
                  {voice.serviceLookupResult.complaint.title}
                </span>
                <StatusBadge status={voice.serviceLookupResult.complaint.status} />
              </div>
              <p className="text-xs text-slate-600">
                Location: {voice.serviceLookupResult.complaint.addressText}
              </p>
              <Link
                to={`/complaints/${voice.serviceLookupResult.complaint.complaintId}`}
                className="inline-block text-sm font-semibold text-civic-teal hover:underline"
              >
                Open Full Status Timeline →
              </Link>
            </div>
          )}

          {voice.serviceLookupResult.type === 'AUTH_REQUIRED' && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-medium text-navy-900">
                Sign in to securely inspect complaint {voice.serviceLookupResult.complaintId}.
              </span>
              <Link to="/login" className="civic-btn-primary text-sm">
                Sign In
              </Link>
            </div>
          )}

          {voice.serviceLookupResult.type === 'WATER_SCHEDULE' && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 font-bold text-navy-900">
                <Droplets className="h-4 w-4 text-sky-600" aria-hidden="true" />
                <span>Verified Water Supply Schedules</span>
              </div>
              {voice.serviceLookupResult.schedules.length === 0 ? (
                <p className="text-sm text-slate-600">{voice.serviceLookupResult.notice}</p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {voice.serviceLookupResult.schedules.map((s) => (
                    <div key={s._id} className="rounded-xl border border-sky-100 bg-sky-50/50 p-3 text-sm">
                      <p className="font-bold text-navy-900">
                        {s.areaName} ({s.wardCode})
                      </p>
                      <p className="text-xs text-slate-700">
                        {s.supplyDays.join(', ')} &bull; {s.startTime} – {s.endTime}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500">Source: {s.verifiedSource}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {voice.serviceLookupResult.type === 'TRANSPORT' && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 font-bold text-navy-900">
                <Bus className="h-4 w-4 text-civic-teal" aria-hidden="true" />
                <span>Verified Bus Routes</span>
              </div>
              {voice.serviceLookupResult.routes.length === 0 ? (
                <p className="text-sm text-slate-600">{voice.serviceLookupResult.notice}</p>
              ) : (
                <div className="space-y-2">
                  {voice.serviceLookupResult.routes.map((r) => (
                    <div key={r._id} className="rounded-xl border border-teal-100 bg-teal-50/40 p-3 text-sm">
                      <p className="font-bold text-navy-900">
                        Route {r.routeNumber}: {r.routeName}
                      </p>
                      <p className="text-xs text-slate-700">
                        {r.origin} → {r.destination} &bull; Every {r.frequencyMinutes} mins ({r.firstBus} – {r.lastBus})
                      </p>
                      <p className="mt-1 text-xs text-slate-600">
                        Stops: {r.stops.map((s) => s.name).join(' → ')}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {voice.serviceLookupResult.type === 'FACILITY' && (
            <div className="space-y-2">
              <p className="font-bold text-navy-900">Verified Public Facilities</p>
              {voice.serviceLookupResult.facilities.map((f) => (
                <div key={f._id} className="rounded-xl border border-slate-200 p-3 text-sm">
                  <p className="font-bold text-navy-900">
                    {f.name} ({f.operationalStatus})
                  </p>
                  <p className="text-xs text-slate-600">{f.addressText}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
