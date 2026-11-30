import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useNotifications } from '../context/NotificationContext.jsx';
import {
  civicDataService,
  complaintService,
  uploadService,
  voiceService,
} from '../services/domainServices.js';
import {
  detectBrowserSpeechSupport,
  recordCloudAudioSession,
  speakResponse,
  startBrowserRecognition,
  stopAllSpeechPlayback,
} from '../services/speechProvider.js';
import { INTENT_TO_ISSUE_MAP, SERVICE_MODULES } from '../utils/constants.js';

export function useVoiceAssistant({ onComplaintSubmitted, onSpeechParsed } = {}) {
  const { language, t } = useLanguage();
  const { isAuthenticated, pendingVoiceDraft, savePendingVoiceDraft } = useAuth();
  const { fetchNotifications } = useNotifications();

  const [state, setState] = useState('idle');
  const [micConsentGiven, setMicConsentGiven] = useState(false);
  const [showConsentPrompt, setShowConsentPrompt] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [confidence, setConfidence] = useState(null);
  const [assistantMessage, setAssistantMessage] = useState('');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [aiResult, setAiResult] = useState(null);
  const [aiProvider, setAiProvider] = useState('');
  const [serverCapabilities, setServerCapabilities] = useState({
    ai: { geminiConfigured: false, provider: 'rule-fallback' },
    speech: { cloudConfigured: false, provider: 'none' },
  });
  const [browserSupport, setBrowserSupport] = useState(() => detectBrowserSpeechSupport(language));

  const [draft, setDraft] = useState({
    category: '',
    issueType: '',
    title: '',
    description: '',
    addressText: '',
    coordinates: null,
    photoUrls: [],
    priority: 'Medium',
    inputMode: 'text',
  });
  const [serviceLookupResult, setServiceLookupResult] = useState(null);
  const [submittedComplaint, setSubmittedComplaint] = useState(null);

  const recognitionRef = useRef(null);
  const cloudRecorderRef = useRef(null);

  useEffect(() => {
    setBrowserSupport(detectBrowserSpeechSupport(language));
  }, [language]);

  useEffect(() => {
    voiceService
      .getCapabilities()
      .then((caps) => setServerCapabilities(caps))
      .catch(() => {
        // Keep honest defaults on network unavailability
      });
  }, []);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort?.();
      cloudRecorderRef.current?.cancel?.();
    };
  }, []);

  // Restore draft if user logged in right after preparing a voice report
  useEffect(() => {
    if (isAuthenticated && pendingVoiceDraft && state === 'idle') {
      setDraft(pendingVoiceDraft.draft);
      setAiResult(pendingVoiceDraft.aiResult);
      setTranscript(pendingVoiceDraft.transcript || '');
      setAssistantMessage(t.voice.confirmBanner);
      setState('confirming');
      savePendingVoiceDraft(null);
    }
  }, [isAuthenticated, pendingVoiceDraft, savePendingVoiceDraft, state, t.voice.confirmBanner]);

  const speak = useCallback(
    async (textToSpeak) => {
      if (!textToSpeak) return;
      await speakResponse({
        text: textToSpeak,
        language,
        cloudConfigured: serverCapabilities.speech?.cloudConfigured,
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
      });
    },
    [language, serverCapabilities.speech?.cloudConfigured]
  );

  const stopSpeaking = useCallback(() => {
    stopAllSpeechPlayback();
    setIsSpeaking(false);
  }, []);

  const handleServiceLookup = useCallback(
    async (result) => {
      const { intent, extractedEntities } = result;
      try {
        if (intent === 'TRACK_COMPLAINT') {
          const cid = extractedEntities?.complaintId;
          if (!cid) {
            setState('clarifying');
            return;
          }
          if (!isAuthenticated) {
            const msg = `Please sign in first to view private status updates for complaint ${cid}.`;
            setAssistantMessage(msg);
            setServiceLookupResult({ type: 'AUTH_REQUIRED', complaintId: cid });
            setState('service_result');
            speak(msg);
            return;
          }
          const data = await complaintService.getById(cid);
          const c = data.complaint;
          const latestNote = c.statusHistory?.[c.statusHistory.length - 1]?.note || '';
          const msg = `Complaint ${c.complaintId} is currently ${c.status}.${
            c.department?.name ? ` Department: ${c.department.name}.` : ''
          }${latestNote ? ` Latest update: ${latestNote}` : ''}`;
          setAssistantMessage(msg);
          setServiceLookupResult({ type: 'TRACK_COMPLAINT', complaint: c });
          setState('service_result');
          speak(msg);
          return;
        }

        if (intent === 'WATER_SCHEDULE') {
          const area = extractedEntities?.wardOrArea || extractedEntities?.locationText || '';
          const data = await civicDataService.getWaterSchedules(area ? { area } : {});
          const schedules = data.schedules || [];
          const msg =
            schedules.length > 0
              ? `Found ${schedules.length} verified water supply schedule(s): ${schedules
                  .slice(0, 2)
                  .map((s) => `${s.areaName} (${s.supplyDays.join(', ')} ${s.startTime} to ${s.endTime})`)
                  .join('; ')}.`
              : data.dataNotice;
          setAssistantMessage(msg);
          setServiceLookupResult({ type: 'WATER_SCHEDULE', schedules, notice: data.dataNotice });
          setState('service_result');
          speak(msg);
          return;
        }

        if (intent === 'BUS_ROUTE_SEARCH' || intent === 'BUS_STOP_SEARCH') {
          const { origin, destination, locationText } = extractedEntities || {};
          const params = {};
          if (origin) params.origin = origin;
          if (destination) params.destination = destination;
          if (!origin && !destination && locationText) params.query = locationText;

          const data = await civicDataService.getTransportRoutes(params);
          const routes = data.routes || [];
          const msg =
            routes.length > 0
              ? `Found ${routes.length} verified bus route(s): ${routes
                  .slice(0, 3)
                  .map((r) => `Route ${r.routeNumber} from ${r.origin} to ${r.destination} every ${r.frequencyMinutes} minutes`)
                  .join('. ')}.`
              : data.dataNotice;
          setAssistantMessage(msg);
          setServiceLookupResult({ type: 'TRANSPORT', routes, notice: data.dataNotice });
          setState('service_result');
          speak(msg);
          return;
        }

        if (intent === 'PUBLIC_FACILITY_SEARCH') {
          const params = {};
          if (extractedEntities?.facilityType) params.type = extractedEntities.facilityType;
          if (extractedEntities?.locationText) params.search = extractedEntities.locationText;
          const data = await civicDataService.getFacilities(params);
          const facilities = data.facilities || [];
          const msg =
            facilities.length > 0
              ? `Found ${facilities.length} verified public facilities: ${facilities
                  .slice(0, 3)
                  .map((f) => `${f.name} (${f.operationalStatus}) at ${f.addressText}`)
                  .join('. ')}.`
              : 'No matching verified public facilities were found for that filter.';
          setAssistantMessage(msg);
          setServiceLookupResult({ type: 'FACILITY', facilities });
          setState('service_result');
          speak(msg);
        }
      } catch (err) {
        setErrorMessage(err.message || 'Lookup failed');
        setState('error');
      }
    },
    [isAuthenticated, speak]
  );

  const processTranscript = useCallback(
    async (textInput, speechConf = null, inputMode = 'text') => {
      const cleaned = textInput.trim();
      if (!cleaned) return;

      setTranscript(cleaned);
      setConfidence(speechConf);
      setErrorMessage('');
      setServiceLookupResult(null);
      setState('processing');

      try {
        const res = await voiceService.processIntent({
          transcript: cleaned,
          language,
          speechConfidence: speechConf,
          conversationContext: aiResult
            ? {
                previousIntent: aiResult.intent,
                collectedEntities: aiResult.extractedEntities,
                step: state,
              }
            : undefined,
        });

        setAiProvider(res.provider);
        setAiResult(res.result);

        if (res.lowConfidence || res.result.intent === 'UNKNOWN') {
          setAssistantMessage(res.result.spokenResponse);
          // Still share transcript & description so form callers can preserve recognized words
          onSpeechParsed?.({
            transcript: cleaned,
            confidence: speechConf,
            category: '',
            issueType: '',
            title: '',
            description: cleaned,
            addressText: '',
            aiResult: res.result,
            inputMode,
          });
          setState('low_confidence');
          speak(res.result.spokenResponse);
          return;
        }

        const mapped = INTENT_TO_ISSUE_MAP[res.result.intent];
        const fallbackCategory = SERVICE_MODULES.some((m) => m.key === res.result.category)
          ? res.result.category
          : '';
        const resolvedCategory = mapped?.category || fallbackCategory;
        const resolvedIssueType =
          mapped?.issueType ||
          (resolvedCategory === 'TRANSPORT'
            ? 'TRANSPORT_ISSUE'
            : resolvedCategory === 'FACILITY'
            ? 'FACILITY_DAMAGE'
            : '');

        const locationText =
          res.result.extractedEntities?.locationText || draft.addressText || '';
        const titlePrefix = res.result.intent.replace(/_/g, ' ').toLowerCase();
        const generatedTitle = `${titlePrefix.charAt(0).toUpperCase() + titlePrefix.slice(1)}${
          locationText ? ` near ${locationText}` : ''
        }`.slice(0, 140);

        const nextDraft = {
          category: resolvedCategory || draft.category,
          issueType: resolvedIssueType || draft.issueType,
          title: generatedTitle,
          description: res.result.description || cleaned,
          addressText: locationText,
          priority: res.result.intent === 'OPEN_MANHOLE' ? 'Critical' : draft.priority,
          inputMode,
        };

        if (resolvedCategory) {
          setDraft((prev) => ({
            ...prev,
            ...nextDraft,
          }));
        }

        onSpeechParsed?.({
          transcript: cleaned,
          confidence: speechConf,
          ...nextDraft,
          aiResult: res.result,
        });

        if (mapped) {
          setAssistantMessage(res.result.spokenResponse);
          if (!locationText) {
            setState('clarifying');
          } else {
            setState('confirming');
          }
          speak(res.result.spokenResponse);
          return;
        }

        setAssistantMessage(res.result.spokenResponse);
        if (res.result.intent === 'GENERAL_HELP') {
          setState('service_result');
          setServiceLookupResult({ type: 'HELP' });
          speak(res.result.spokenResponse);
          return;
        }

        await handleServiceLookup(res.result);
      } catch (err) {
        setErrorMessage(err.message || 'Unable to process request right now.');
        setState('error');
      }
    },
    [aiResult, draft.addressText, draft.category, draft.issueType, draft.priority, handleServiceLookup, language, onSpeechParsed, speak, state]
  );

  // Must be invoked directly inside click handler (no setTimeout) so browser preserves user gesture
  const startListeningNow = useCallback(() => {
    const support = detectBrowserSpeechSupport(language);
    setBrowserSupport(support);

    if (support.browserSttSupported) {
      setState('listening');
      setInterimTranscript('');
      setErrorMessage('');
      recognitionRef.current = startBrowserRecognition({
        language,
        onStart: () => {
          setState('listening');
        },
        onInterim: (text) => {
          setInterimTranscript(text);
        },
        onFinal: ({ transcript: finalText, confidence: conf }) => {
          setInterimTranscript('');
          recognitionRef.current = null;
          processTranscript(finalText, conf, 'voice');
        },
        onError: (err) => {
          setInterimTranscript('');
          recognitionRef.current = null;
          setErrorMessage(err.message);
          setState('error');
        },
        onEnd: ({ finalized, errored, aborted }) => {
          recognitionRef.current = null;
          if (aborted) {
            setState('idle');
            return;
          }
          if (!finalized && !errored) {
            setErrorMessage(
              'No speech was captured before listening ended. Tap the microphone and speak clearly, or type below.'
            );
            setState('error');
          }
        },
      });
      return;
    }

    if (serverCapabilities.speech?.cloudConfigured && support.mediaRecorderSupported) {
      setState('listening');
      recordCloudAudioSession({
        language,
        onError: (err) => {
          setErrorMessage(err.message);
          setState('error');
        },
      })
        .then((rec) => {
          cloudRecorderRef.current = rec;
        })
        .catch((err) => {
          setErrorMessage(
            err.message || 'Microphone access failed. Please allow mic access or type below.'
          );
          setState('error');
        });
      return;
    }

    setErrorMessage(
      support.isSecureContext === false
        ? 'Microphone and browser speech recognition require HTTPS or http://localhost.'
        : 'Speech recognition is not supported in this browser and no cloud speech provider is configured. Please type your complaint below.'
    );
    setState('error');
  }, [language, processTranscript, serverCapabilities.speech?.cloudConfigured]);

  const beginListening = useCallback(() => {
    setErrorMessage('');
    stopSpeaking();

    if (!micConsentGiven) {
      setShowConsentPrompt(true);
      return;
    }

    startListeningNow();
  }, [micConsentGiven, startListeningNow, stopSpeaking]);

  const confirmMicConsentAndListen = useCallback(() => {
    setMicConsentGiven(true);
    setShowConsentPrompt(false);
    startListeningNow();
  }, [startListeningNow]);

  const stopListening = useCallback(async () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      return;
    }
    if (cloudRecorderRef.current) {
      setState('processing');
      try {
        const res = await cloudRecorderRef.current.stopAndTranscribe();
        cloudRecorderRef.current = null;
        await processTranscript(res.transcript || '', res.confidence, 'voice');
      } catch (err) {
        setErrorMessage(err.message || 'Cloud transcription failed');
        setState('error');
      }
    }
  }, [processTranscript]);

  const cancelListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.abort();
      recognitionRef.current = null;
    }
    if (cloudRecorderRef.current) {
      cloudRecorderRef.current.cancel();
      cloudRecorderRef.current = null;
    }
    setInterimTranscript('');
    setState('idle');
  }, []);

  const attachDraftPhoto = useCallback(async (file) => {
    const uploaded = await uploadService.uploadImage(file);
    setDraft((prev) => ({
      ...prev,
      photoUrls: [...prev.photoUrls, uploaded.url].slice(0, 3),
    }));
    return uploaded;
  }, []);

  const proceedToConfirmation = useCallback(() => {
    if (!draft.addressText || draft.addressText.trim().length < 3) {
      setErrorMessage('Please enter an address/landmark or pick a location on the map.');
      return;
    }
    setErrorMessage('');
    setState('confirming');
    const summaryText =
      language === 'te-IN'
        ? `${draft.addressText} వద్ద ${draft.title} ఫిర్యాదును సమర్పించడానికి సిద్ధంగా ఉన్నాను. దయచేసి నిర్ధారించండి.`
        : language === 'hi-IN'
        ? `${draft.addressText} पर ${draft.title} की शिकायत दर्ज करने के लिए सारांश तैयार है। कृपया पुष्टि करें।`
        : `Ready to submit ${draft.title} at ${draft.addressText}. Please review and press Confirm to submit.`;
    setAssistantMessage(summaryText);
    speak(summaryText);
  }, [draft.addressText, draft.title, language, speak]);

  const submitConfirmedComplaint = useCallback(async () => {
    if (!isAuthenticated) {
      savePendingVoiceDraft({ draft, aiResult, transcript });
      setErrorMessage('AUTH_REQUIRED');
      return { requiresAuth: true };
    }

    setState('submitting');
    setErrorMessage('');

    try {
      const payload = {
        category: draft.category,
        issueType: draft.issueType,
        title: draft.title.trim().length >= 4 ? draft.title.trim() : `${draft.issueType} report`,
        description: draft.description,
        language,
        addressText: draft.addressText,
        coordinates: draft.coordinates || undefined,
        photoUrls: draft.photoUrls,
        priority: draft.priority,
        aiSummary: aiResult
          ? {
              intent: aiResult.intent,
              confidence: aiResult.confidence,
              provider: aiProvider || 'rule-fallback',
              summaryText: aiResult.spokenResponse,
            }
          : undefined,
        voiceMetadata: {
          inputMode: draft.inputMode === 'voice' ? 'voice' : 'text',
          transcript: transcript || draft.description,
          confidence,
          confirmedByUser: true,
        },
      };

      const data = await complaintService.create(payload);
      const created = data.complaint;
      setSubmittedComplaint(created);
      setState('completed');
      fetchNotifications();
      onComplaintSubmitted?.(created);

      const spokenDone =
        language === 'te-IN'
          ? `మీ ఫిర్యాదు నమోదు చేయబడింది. మీ ఫిర్యాదు ఐడి ${created.complaintId}.`
          : language === 'hi-IN'
          ? `आपकी शिकायत दर्ज हो गई है। आपका शिकायत आईडी ${created.complaintId} है।`
          : `Your complaint has been submitted. Your tracking ID is ${created.complaintId}.`;
      setAssistantMessage(spokenDone);
      speak(spokenDone);
      return { complaint: created };
    } catch (err) {
      setErrorMessage(err.message || 'Submission failed');
      setState('confirming');
      return { error: err };
    }
  }, [
    aiProvider,
    aiResult,
    confidence,
    draft,
    fetchNotifications,
    isAuthenticated,
    language,
    onComplaintSubmitted,
    savePendingVoiceDraft,
    speak,
    transcript,
  ]);

  const resetAssistant = useCallback(() => {
    stopAllSpeechPlayback();
    setState('idle');
    setTranscript('');
    setInterimTranscript('');
    setConfidence(null);
    setAssistantMessage('');
    setErrorMessage('');
    setAiResult(null);
    setServiceLookupResult(null);
    setSubmittedComplaint(null);
    setDraft({
      category: '',
      issueType: '',
      title: '',
      description: '',
      addressText: '',
      coordinates: null,
      photoUrls: [],
      priority: 'Medium',
      inputMode: 'text',
    });
  }, []);

  const voiceStatusBadge = (() => {
    if (state === 'listening') return { key: 'listening', label: 'Listening' };
    if (state === 'processing' || state === 'submitting') {
      return { key: 'processing', label: 'Processing' };
    }
    if (state === 'error' || state === 'low_confidence') {
      return { key: 'failed', label: 'Recognition failed' };
    }
    if (
      ['clarifying', 'confirming', 'completed', 'service_result'].includes(state) &&
      transcript
    ) {
      return { key: 'recognized', label: 'Speech recognized' };
    }
    return { key: 'idle', label: 'Ready' };
  })();

  return {
    state,
    setState,
    voiceStatusBadge,
    transcript,
    setTranscript,
    interimTranscript,
    confidence,
    assistantMessage,
    isSpeaking,
    errorMessage,
    setErrorMessage,
    aiResult,
    aiProvider,
    serverCapabilities,
    browserSupport,
    showConsentPrompt,
    setShowConsentPrompt,
    micConsentGiven,
    draft,
    setDraft,
    serviceLookupResult,
    submittedComplaint,
    beginListening,
    confirmMicConsentAndListen,
    stopListening,
    cancelListening,
    processTranscript,
    attachDraftPhoto,
    proceedToConfirmation,
    submitConfirmedComplaint,
    stopSpeaking,
    resetAssistant,
  };
}
