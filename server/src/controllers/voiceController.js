import { AppError } from '../middleware/errorHandler.js';
import { getAiProviderStatus, processVoiceIntent } from '../services/ai/intentService.js';
import {
  getSpeechProviderStatus,
  synthesizeSpeechText,
  transcribeAudioBuffer,
} from '../services/speech/speechService.js';

export async function processVoice(req, res, next) {
  try {
    const { transcript, language, speechConfidence, conversationContext } = req.body;
    const processed = await processVoiceIntent({
      transcript,
      language,
      speechConfidence,
      conversationContext,
    });

    return res.json({
      success: true,
      data: processed,
    });
  } catch (err) {
    return next(err);
  }
}

export async function transcribeAudio(req, res, next) {
  try {
    if (!req.file || !req.file.buffer) {
      return next(new AppError(400, 'MISSING_AUDIO', 'Audio recording file is required'));
    }
    const language = req.body.language || 'en-IN';
    const result = await transcribeAudioBuffer({
      buffer: req.file.buffer,
      mimeType: req.file.mimetype,
      language,
    });

    // Audio buffer is held only in memory and discarded immediately after transcription
    return res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

export async function speakText(req, res, next) {
  try {
    const { text, language } = req.body;
    const result = await synthesizeSpeechText({ text, language });
    return res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getVoiceCapabilities(_req, res) {
  return res.json({
    success: true,
    data: {
      ai: getAiProviderStatus(),
      speech: getSpeechProviderStatus(),
    },
  });
}
