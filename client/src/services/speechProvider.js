import { voiceService } from './domainServices.js';

export function detectBrowserSpeechSupport(language = 'en-IN') {
  if (typeof window === 'undefined') {
    return {
      browserSttSupported: false,
      browserTtsSupported: false,
      hasLocaleTtsVoice: false,
      mediaRecorderSupported: false,
      isSecureContext: false,
    };
  }

  const SpeechRecognitionCtor =
    window.SpeechRecognition || window.webkitSpeechRecognition || null;
  const isSecureContext = window.isSecureContext !== false;
  const browserSttSupported = Boolean(SpeechRecognitionCtor && isSecureContext);
  const browserTtsSupported = Boolean(window.speechSynthesis);
  const mediaRecorderSupported = Boolean(
    window.MediaRecorder && navigator.mediaDevices?.getUserMedia
  );

  let hasLocaleTtsVoice = false;
  if (browserTtsSupported) {
    const voices = window.speechSynthesis.getVoices?.() || [];
    const prefix = language.split('-')[0].toLowerCase();
    hasLocaleTtsVoice = voices.some(
      (v) =>
        v.lang?.toLowerCase() === language.toLowerCase() ||
        v.lang?.toLowerCase().startsWith(prefix)
    );
  }

  return {
    browserSttSupported,
    browserTtsSupported,
    hasLocaleTtsVoice,
    mediaRecorderSupported,
    isSecureContext,
  };
}

export function startBrowserRecognition({
  language = 'en-IN',
  onStart,
  onInterim,
  onFinal,
  onError,
  onEnd,
}) {
  if (typeof window !== 'undefined' && window.isSecureContext === false) {
    onError?.({
      code: 'INSECURE_CONTEXT',
      message:
        'Browser microphone and speech recognition require HTTPS or http://localhost. Please open http://localhost:3000 or type below.',
    });
    return null;
  }

  const SpeechRecognitionCtor =
    typeof window !== 'undefined' &&
    (window.SpeechRecognition || window.webkitSpeechRecognition);

  if (!SpeechRecognitionCtor) {
    onError?.({
      code: 'WEB_SPEECH_UNSUPPORTED',
      message:
        'Web Speech recognition is not supported in this browser (try Chrome or Edge on desktop/Android), or type your complaint below.',
    });
    return null;
  }

  const recognition = new SpeechRecognitionCtor();
  recognition.lang = language;
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 3;

  let finalized = false;
  let errored = false;
  let userAborted = false;
  let latestTranscript = '';
  let latestConfidence = 0.82;

  recognition.onstart = () => {
    onStart?.();
  };

  recognition.onresult = (event) => {
    let finalText = '';
    let interimText = '';
    let bestConfidence = null;

    for (let i = 0; i < event.results.length; i += 1) {
      const res = event.results[i];
      const alt = res[0];
      const text = alt?.transcript || '';
      if (typeof alt?.confidence === 'number' && alt.confidence > 0) {
        bestConfidence = alt.confidence;
      }
      if (res.isFinal) {
        finalText += `${text} `;
      } else {
        interimText += `${text} `;
      }
    }

    const combined = `${finalText}${interimText}`.trim();
    if (combined) {
      latestTranscript = combined;
      if (bestConfidence !== null) {
        latestConfidence = bestConfidence;
      }
    }

    const cleanedFinal = finalText.trim();
    if (cleanedFinal && !finalized) {
      finalized = true;
      onFinal?.({
        transcript: cleanedFinal,
        confidence: bestConfidence !== null ? bestConfidence : latestConfidence,
      });
      return;
    }

    if (combined) {
      onInterim?.(combined);
    }
  };

  recognition.onerror = (event) => {
    if (userAborted && event.error === 'aborted') {
      return;
    }
    errored = true;
    const map = {
      'not-allowed': {
        code: 'MIC_PERMISSION_DENIED',
        message:
          'Microphone permission was denied. Allow microphone access in your browser address bar and try again, or type below.',
      },
      'service-not-allowed': {
        code: 'SPEECH_SERVICE_BLOCKED',
        message:
          'Browser speech recognition service is blocked in this browser/profile. You can type your issue below.',
      },
      'audio-capture': {
        code: 'NO_MICROPHONE_FOUND',
        message:
          'No active microphone device was detected. Check your microphone connection or type your issue below.',
      },
      'no-speech': {
        code: 'NO_SPEECH_DETECTED',
        message:
          'No speech was detected. Tap Speak, wait for "Listening", and speak clearly into your microphone.',
      },
      network: {
        code: 'SPEECH_NETWORK_ERROR',
        message:
          'Browser speech recognition failed to reach the speech server (network error). Check internet connection or type below.',
      },
      'language-not-supported': {
        code: 'LANGUAGE_NOT_SUPPORTED',
        message: `Selected language (${language}) is not supported by this browser speech engine. Switch language or type below.`,
      },
    };

    const err = map[event.error] || {
      code: 'SPEECH_ERROR',
      message: `Speech recognition failed (${event.error}). Please try again or type below.`,
    };
    onError?.(err);
  };

  recognition.onend = () => {
    if (userAborted) {
      onEnd?.({ finalized: false, aborted: true });
      return;
    }
    // Promote captured interim speech if browser ended before marking isFinal
    if (!finalized && !errored && latestTranscript.trim()) {
      finalized = true;
      onFinal?.({
        transcript: latestTranscript.trim(),
        confidence: latestConfidence,
      });
      onEnd?.({ finalized: true });
      return;
    }
    onEnd?.({ finalized, errored });
  };

  try {
    recognition.start();
  } catch (err) {
    onError?.({
      code: 'RECOGNITION_START_FAILED',
      message:
        err?.message || 'Could not start speech recognition. Please try again or type below.',
    });
    return null;
  }

  return {
    stop: () => {
      try {
        recognition.stop();
      } catch {
        // ignore stop errors when already inactive
      }
    },
    abort: () => {
      userAborted = true;
      try {
        recognition.abort();
      } catch {
        // ignore abort errors
      }
    },
  };
}

export async function recordCloudAudioSession({ language = 'en-IN', onReady, onError }) {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    throw new Error('Audio recording is unavailable in this browser');
  }

  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const chunks = [];
  const recorder = new MediaRecorder(stream);

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const cleanup = () => {
    stream.getTracks().forEach((track) => track.stop());
  };

  const stopAndTranscribe = () =>
    new Promise((resolve, reject) => {
      recorder.onstop = async () => {
        cleanup();
        try {
          const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
          const fd = new FormData();
          fd.append('audio', blob, 'recording.webm');
          fd.append('language', language);
          const result = await voiceService.transcribeAudio(fd);
          resolve(result);
        } catch (err) {
          onError?.(err);
          reject(err);
        }
      };
      recorder.stop();
    });

  recorder.start();
  onReady?.();

  return {
    stopAndTranscribe,
    cancel: () => {
      try {
        recorder.stop();
      } catch {
        // ignore
      }
      cleanup();
    },
  };
}

let activeAudio = null;

export function stopAllSpeechPlayback() {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio = null;
  }
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

export async function speakResponse({
  text,
  language = 'en-IN',
  cloudConfigured = false,
  onStart,
  onEnd,
}) {
  if (!text) return { spoken: false, provider: 'none' };
  stopAllSpeechPlayback();

  if (cloudConfigured) {
    try {
      const data = await voiceService.speakText({ text, language });
      if (data?.audioBase64) {
        const audio = new Audio(`data:${data.mimeType || 'audio/mpeg'};base64,${data.audioBase64}`);
        activeAudio = audio;
        onStart?.();
        await new Promise((resolve) => {
          audio.onended = resolve;
          audio.onerror = resolve;
          audio.play().catch(resolve);
        });
        onEnd?.();
        return { spoken: true, provider: 'cloud' };
      }
    } catch {
      // Fall back to browser speechSynthesis if available
    }
  }

  if (typeof window !== 'undefined' && window.speechSynthesis) {
    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language;
      utterance.rate = 0.96;
      const voices = window.speechSynthesis.getVoices?.() || [];
      const prefix = language.split('-')[0].toLowerCase();
      const matchedVoice =
        voices.find((v) => v.lang?.toLowerCase() === language.toLowerCase()) ||
        voices.find((v) => v.lang?.toLowerCase().startsWith(prefix));
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }

      onStart?.();
      utterance.onend = () => onEnd?.();
      utterance.onerror = () => onEnd?.();
      window.speechSynthesis.speak(utterance);
      return { spoken: true, provider: 'browser-tts' };
    } catch {
      onEnd?.();
      return { spoken: false, provider: 'none' };
    }
  }

  onEnd?.();
  return { spoken: false, provider: 'none' };
}
