import { env } from '../../config/env.js';
import { AppError } from '../../middleware/errorHandler.js';

const GOOGLE_TTS_VOICES = {
  'en-IN': { languageCode: 'en-IN', name: 'en-IN-Standard-A', ssmlGender: 'FEMALE' },
  'hi-IN': { languageCode: 'hi-IN', name: 'hi-IN-Standard-A', ssmlGender: 'FEMALE' },
  'te-IN': { languageCode: 'te-IN', name: 'te-IN-Standard-A', ssmlGender: 'FEMALE' },
};

const AUDIO_ENCODING_MAP = {
  'audio/webm': 'WEBM_OPUS',
  'audio/ogg': 'OGG_OPUS',
  'audio/wav': 'LINEAR16',
  'audio/x-wav': 'LINEAR16',
  'audio/mpeg': 'MP3',
};

export function getSpeechProviderStatus() {
  const googleReady = env.speechProvider === 'google' && Boolean(env.googleSpeechApiKey);
  return {
    cloudConfigured: googleReady,
    provider: googleReady ? 'google-cloud-speech' : 'none',
    supportedLanguages: ['en-IN', 'te-IN', 'hi-IN'],
    message: googleReady
      ? 'Google Cloud Speech-to-Text and Text-to-Speech active'
      : 'No cloud speech credentials configured. Browser Web Speech API or typed fallback will be used where supported.',
  };
}

export async function transcribeAudioBuffer({ buffer, mimeType, language = 'en-IN' }) {
  if (env.speechProvider !== 'google' || !env.googleSpeechApiKey) {
    throw new AppError(
      501,
      'CLOUD_SPEECH_NOT_CONFIGURED',
      'Cloud speech-to-text is not configured on this server. Set SPEECH_PROVIDER=google and GOOGLE_SPEECH_API_KEY, or use browser Web Speech / typed input.'
    );
  }

  const baseMime = (mimeType || 'audio/webm').split(';')[0].trim().toLowerCase();
  const encoding = AUDIO_ENCODING_MAP[baseMime] || 'ENCODING_UNSPECIFIED';

  const endpoint = `https://speech.googleapis.com/v1/speech:recognize?key=${encodeURIComponent(
    env.googleSpeechApiKey
  )}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      config: {
        encoding,
        languageCode: language,
        enableAutomaticPunctuation: true,
        model: 'default',
      },
      audio: {
        content: buffer.toString('base64'),
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new AppError(
      502,
      'SPEECH_PROVIDER_ERROR',
      `Cloud speech recognition request failed (${response.status})${errText ? ': ' + errText.slice(0, 120) : ''}`
    );
  }

  const data = await response.json();
  const firstResult = data.results?.[0]?.alternatives?.[0];

  if (!firstResult || !firstResult.transcript) {
    return {
      transcript: '',
      confidence: 0,
      language,
      provider: 'google-cloud-speech',
      lowConfidence: true,
    };
  }

  const confidence = typeof firstResult.confidence === 'number' ? firstResult.confidence : 0.75;
  return {
    transcript: firstResult.transcript.trim(),
    confidence,
    language,
    provider: 'google-cloud-speech',
    lowConfidence: confidence < 0.55,
  };
}

export async function synthesizeSpeechText({ text, language = 'en-IN' }) {
  if (env.speechProvider !== 'google' || !env.googleSpeechApiKey) {
    throw new AppError(
      501,
      'CLOUD_TTS_NOT_CONFIGURED',
      'Cloud text-to-speech is not configured on this server. Browser speechSynthesis fallback will be used if available.'
    );
  }

  const voiceConfig = GOOGLE_TTS_VOICES[language] || GOOGLE_TTS_VOICES['en-IN'];
  const endpoint = `https://texttospeech.googleapis.com/v1/text:synthesize?key=${encodeURIComponent(
    env.googleSpeechApiKey
  )}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      input: { text },
      voice: voiceConfig,
      audioConfig: {
        audioEncoding: 'MP3',
        speakingRate: 0.96,
      },
    }),
  });

  if (!response.ok) {
    throw new AppError(
      502,
      'TTS_PROVIDER_ERROR',
      `Cloud text-to-speech request failed (${response.status})`
    );
  }

  const data = await response.json();
  return {
    audioBase64: data.audioContent,
    mimeType: 'audio/mpeg',
    language,
    provider: 'google-cloud-speech',
  };
}
