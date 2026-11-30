import { Router } from 'express';
import {
  getVoiceCapabilities,
  processVoice,
  speakText,
  transcribeAudio,
} from '../controllers/voiceController.js';
import { voiceLimiter } from '../middleware/rateLimit.js';
import { audioUploadMiddleware } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  processVoiceRequestSchema,
  speakRequestSchema,
} from '../validators/voiceValidator.js';

const router = Router();

router.get('/capabilities', getVoiceCapabilities);
router.post('/process', voiceLimiter, validate(processVoiceRequestSchema), processVoice);
router.post('/transcribe', voiceLimiter, audioUploadMiddleware.single('audio'), transcribeAudio);
router.post('/speak', voiceLimiter, validate(speakRequestSchema), speakText);

export default router;
