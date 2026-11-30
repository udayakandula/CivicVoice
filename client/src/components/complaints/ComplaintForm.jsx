import {
  CheckCircle2,
  ImagePlus,
  Loader2,
  Mic,
  MicOff,
  Send,
  Square,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useVoiceAssistant } from '../../hooks/useVoiceAssistant.js';
import { complaintService, uploadService } from '../../services/domainServices.js';
import { SERVICE_MODULES } from '../../utils/constants.js';
import { CivicMap } from '../map/CivicMap.jsx';
import { ErrorState, SuccessBanner } from '../common/States.jsx';

const VOICE_BADGE_COLORS = {
  idle: 'bg-slate-200 text-slate-800',
  listening: 'bg-teal-100 text-teal-900 border border-teal-300',
  processing: 'bg-sky-100 text-sky-900 border border-sky-300',
  recognized: 'bg-emerald-100 text-emerald-900 border border-emerald-300',
  failed: 'bg-rose-100 text-rose-900 border border-rose-300',
};

export function ComplaintForm({
  defaultCategory = 'ROAD',
  defaultIssueType = '',
  facilityRef = null,
  defaultAddress = '',
  externalVoiceDraft = null,
  onSuccess = null,
}) {
  const { isAuthenticated } = useAuth();
  const { language, languages, setLanguage, t } = useLanguage();

  const moduleCfg =
    SERVICE_MODULES.find((m) => m.key === defaultCategory) || SERVICE_MODULES[0];

  const [category, setCategory] = useState(defaultCategory);
  const [issueType, setIssueType] = useState(
    defaultIssueType || moduleCfg.issueTypes[0]?.value || 'OTHER'
  );
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [addressText, setAddressText] = useState(defaultAddress);
  const [ward, setWard] = useState('');
  const [priority, setPriority] = useState('Medium');
  const [coordinates, setCoordinates] = useState(null);
  const [photoUrls, setPhotoUrls] = useState([]);

  const [recognizedSpeech, setRecognizedSpeech] = useState('');
  const [detectedAiSummary, setDetectedAiSummary] = useState(null);
  const [inputMode, setInputMode] = useState('manual');
  const [voiceConfidence, setVoiceConfidence] = useState(null);

  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState(null);

  const applyRecognizedVoice = useCallback((parsed) => {
    if (!parsed) return;
    if (parsed.transcript) {
      setRecognizedSpeech(parsed.transcript);
    }
    if (parsed.description) {
      setDescription(parsed.description);
    }
    if (parsed.category) {
      setCategory(parsed.category);
      const matchedMod = SERVICE_MODULES.find((m) => m.key === parsed.category);
      if (parsed.issueType) {
        setIssueType(parsed.issueType);
      } else if (matchedMod?.issueTypes[0]) {
        setIssueType(matchedMod.issueTypes[0].value);
      }
    }
    if (parsed.title) {
      setTitle(parsed.title);
    }
    if (parsed.addressText) {
      setAddressText(parsed.addressText);
    }
    if (parsed.priority) {
      setPriority(parsed.priority);
    }
    if (parsed.aiResult) {
      setDetectedAiSummary(parsed.aiResult);
    }
    setVoiceConfidence(parsed.confidence ?? null);
    setInputMode(parsed.inputMode === 'voice' ? 'voice' : 'text');
  }, []);

  const formVoice = useVoiceAssistant({ onSpeechParsed: applyRecognizedVoice });

  useEffect(() => {
    if (externalVoiceDraft) {
      applyRecognizedVoice(externalVoiceDraft);
    }
  }, [externalVoiceDraft, applyRecognizedVoice]);

  const activeModule =
    SERVICE_MODULES.find((m) => m.key === category) || SERVICE_MODULES[0];

  const handleCategoryChange = (nextCategory) => {
    setCategory(nextCategory);
    const mod = SERVICE_MODULES.find((m) => m.key === nextCategory);
    if (mod?.issueTypes[0]) {
      setIssueType(mod.issueTypes[0].value);
    }
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Only JPEG, PNG, and WebP images are supported.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must not exceed 5 MB.');
      return;
    }

    setUploading(true);
    try {
      const res = await uploadService.uploadImage(file);
      setPhotoUrls((prev) => [...prev, res.url].slice(0, 3));
    } catch (err) {
      setError(err.message || 'Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!isAuthenticated) {
      setError('Please sign in first to submit a civic report.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await complaintService.create({
        category,
        issueType,
        title: title.trim(),
        description: description.trim(),
        language,
        addressText: addressText.trim(),
        ward: ward.trim(),
        priority,
        coordinates: coordinates || undefined,
        photoUrls,
        facilityRef: facilityRef || undefined,
        aiSummary: detectedAiSummary
          ? {
              intent: detectedAiSummary.intent || '',
              confidence: detectedAiSummary.confidence ?? null,
              provider: formVoice.aiProvider || 'rule-fallback',
              summaryText: detectedAiSummary.spokenResponse || '',
            }
          : undefined,
        voiceMetadata: {
          inputMode,
          transcript: recognizedSpeech || description.trim(),
          confidence: voiceConfidence,
          confirmedByUser: true,
        },
      });
      setCreated(data.complaint);
      setTitle('');
      setDescription('');
      setRecognizedSpeech('');
      setDetectedAiSummary(null);
      setInputMode('manual');
      setPhotoUrls([]);
      onSuccess?.(data.complaint);
    } catch (err) {
      setError(err.message || 'Could not submit complaint');
    } finally {
      setSubmitting(false);
    }
  };

  if (created) {
    return (
      <SuccessBanner
        title={`Report Submitted — ${created.complaintId}`}
        message={`Your ${created.category} complaint has been registered.`}
        action={
          <div className="flex gap-2">
            <Link to={`/complaints/${created.complaintId}`} className="civic-btn-primary text-sm">
              Track Complaint
            </Link>
            <button
              type="button"
              onClick={() => setCreated(null)}
              className="civic-btn-secondary text-sm"
            >
              Submit Another
            </button>
          </div>
        }
      />
    );
  }

  return (
    <form onSubmit={handleSubmit} className="civic-card space-y-4 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-bold text-navy-900">Complaint Submission Form</h3>
        {!isAuthenticated && (
          <Link to="/login" className="text-sm font-semibold text-civic-teal hover:underline">
            Sign in required to submit →
          </Link>
        )}
      </div>

      {/* Integrated Voice-to-Form Speech Recognition Bar */}
      <div className="space-y-3 rounded-2xl border border-teal-200 bg-slate-50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-navy-900">Voice Fill (Optional)</span>
            <span
              data-testid="form-voice-status"
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold ${
                VOICE_BADGE_COLORS[formVoice.voiceStatusBadge.key] || VOICE_BADGE_COLORS.idle
              }`}
            >
              {formVoice.voiceStatusBadge.label}
            </span>
          </div>

          <select
            aria-label="Form voice language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-navy-900"
          >
            {languages.map((l) => (
              <option key={l.code} value={l.code}>
                {l.nativeLabel}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {formVoice.state === 'listening' ? (
            <>
              <button
                type="button"
                onClick={formVoice.stopListening}
                className="inline-flex items-center gap-1.5 rounded-xl bg-civic-teal px-3.5 py-2 text-xs font-bold text-white hover:bg-civic-tealDark min-h-[40px]"
              >
                <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>Stop Listening</span>
              </button>
              <button
                type="button"
                onClick={formVoice.cancelListening}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-navy-900 min-h-[40px]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Cancel</span>
              </button>
              <span className="text-xs font-medium text-teal-900" aria-live="polite">
                {formVoice.interimTranscript ? `“${formVoice.interimTranscript}”` : t.voice.listening}
              </span>
            </>
          ) : formVoice.state === 'processing' ? (
            <span className="inline-flex items-center gap-2 text-xs font-bold text-sky-900">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Processing recognized speech…</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={formVoice.beginListening}
              className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2 text-xs font-bold text-white hover:bg-navy-800 min-h-[40px]"
            >
              {formVoice.browserSupport.browserSttSupported ||
              formVoice.serverCapabilities.speech?.cloudConfigured ? (
                <Mic className="h-4 w-4 text-teal-300" aria-hidden="true" />
              ) : (
                <MicOff className="h-4 w-4 text-amber-300" aria-hidden="true" />
              )}
              <span>Speak to Auto-Fill Form</span>
            </button>
          )}
        </div>

        {formVoice.showConsentPrompt && (
          <div className="rounded-xl border border-civic-teal bg-teal-50 p-3 text-xs text-navy-900">
            <p className="font-bold">Allow Microphone for Voice Dictation</p>
            <p className="mt-0.5">{t.voice.consentNotice}</p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                onClick={formVoice.confirmMicConsentAndListen}
                className="rounded-lg bg-civic-teal px-3 py-1.5 font-bold text-white"
              >
                {t.voice.allowMic}
              </button>
              <button
                type="button"
                onClick={() => formVoice.setShowConsentPrompt(false)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        )}

        {formVoice.errorMessage && formVoice.errorMessage !== 'AUTH_REQUIRED' && (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-2.5 text-xs font-medium text-rose-900">
            <strong>Recognition failed:</strong> {formVoice.errorMessage}
          </div>
        )}

        {recognizedSpeech && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950">
            <div className="flex items-center gap-1.5 font-bold">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              <span>Recognized Speech ({detectedAiSummary?.category || category}):</span>
            </div>
            <p className="mt-1 font-medium text-navy-900">“{recognizedSpeech}”</p>
          </div>
        )}
      </div>

      {error && <ErrorState message={error} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="cf-category" className="block text-sm font-semibold text-navy-800">
            Service Category
          </label>
          <select
            id="cf-category"
            value={category}
            onChange={(e) => handleCategoryChange(e.target.value)}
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
          <label htmlFor="cf-issueType" className="block text-sm font-semibold text-navy-800">
            Issue Type
          </label>
          <select
            id="cf-issueType"
            value={issueType}
            onChange={(e) => setIssueType(e.target.value)}
            className="civic-input mt-1"
          >
            {activeModule.issueTypes.map((it) => (
              <option key={it.value} value={it.value}>
                {it.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="cf-title" className="block text-sm font-semibold text-navy-800">
          Short Summary Title *
        </label>
        <input
          id="cf-title"
          type="text"
          required
          minLength={4}
          maxLength={160}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g., Large pothole near Jubilee Hills Road 36"
          className="civic-input mt-1"
        />
      </div>

      <div>
        <label htmlFor="cf-description" className="block text-sm font-semibold text-navy-800">
          Detailed Description *
        </label>
        <textarea
          id="cf-description"
          required
          minLength={8}
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe how severe the issue is and any safety risks..."
          className="civic-input mt-1 min-h-[96px]"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <label htmlFor="cf-address" className="block text-sm font-semibold text-navy-800">
            Address / Nearby Landmark *
          </label>
          <input
            id="cf-address"
            type="text"
            required
            minLength={3}
            value={addressText}
            onChange={(e) => setAddressText(e.target.value)}
            placeholder="Street name, metro pillar, or landmark"
            className="civic-input mt-1"
          />
        </div>

        <div>
          <label htmlFor="cf-priority" className="block text-sm font-semibold text-navy-800">
            Urgency
          </label>
          <select
            id="cf-priority"
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="civic-input mt-1"
          >
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Critical">Critical (Safety Hazard)</option>
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="cf-ward" className="block text-sm font-semibold text-navy-800">
          Ward / Area (optional)
        </label>
        <input
          id="cf-ward"
          type="text"
          value={ward}
          onChange={(e) => setWard(e.target.value)}
          placeholder="e.g., Ward 104 - Madhapur"
          className="civic-input mt-1"
        />
      </div>

      <div>
        <span className="mb-1 block text-sm font-semibold text-navy-800">
          Pin Location on Map (Optional)
        </span>
        <CivicMap
          selectedCoordinates={coordinates}
          onSelectCoordinates={setCoordinates}
          heightClass="h-56"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="civic-btn-secondary cursor-pointer text-sm">
          <ImagePlus className="h-4 w-4" aria-hidden="true" />
          <span>{uploading ? 'Uploading photo…' : 'Attach Photo (JPEG/PNG/WebP)'}</span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handlePhotoUpload}
            className="sr-only"
          />
        </label>
        {photoUrls.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {photoUrls.map((url) => (
              <img
                key={url}
                src={url}
                alt="Uploaded complaint evidence"
                className="h-12 w-12 rounded-lg border border-slate-200 object-cover"
              />
            ))}
          </div>
        )}
      </div>

      <button type="submit" disabled={submitting} className="civic-btn-primary w-full sm:w-auto">
        {submitting ? (
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
        ) : (
          <Send className="h-5 w-5" aria-hidden="true" />
        )}
        <span>{submitting ? 'Submitting Report…' : 'Submit Civic Report'}</span>
      </button>
    </form>
  );
}
