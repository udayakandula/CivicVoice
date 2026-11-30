import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { v2 as cloudinary } from 'cloudinary';
import { env } from '../../config/env.js';
import { AppError } from '../../middleware/errorHandler.js';
import { verifyImageMagicBytes } from '../../middleware/upload.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS_DIR = path.resolve(__dirname, '../../../uploads');

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

function isCloudinaryConfigured() {
  return Boolean(
    env.uploadProvider === 'cloudinary' &&
      env.cloudinary.cloudName &&
      env.cloudinary.apiKey &&
      env.cloudinary.apiSecret
  );
}

export function getStorageStatus() {
  if (isCloudinaryConfigured()) {
    return { provider: 'cloudinary', configured: true };
  }
  return {
    provider: 'local',
    configured: true,
    note: env.uploadProvider === 'cloudinary'
      ? 'UPLOAD_PROVIDER=cloudinary set without complete credentials; using local disk storage'
      : 'Using local server disk storage (/uploads)',
  };
}

export async function storeValidatedImage(file) {
  if (!file || !file.buffer) {
    throw new AppError(400, 'MISSING_FILE', 'Image file buffer is required');
  }

  const detectedMime = verifyImageMagicBytes(file.buffer);
  if (!detectedMime || !MIME_TO_EXT[detectedMime]) {
    throw new AppError(
      400,
      'INVALID_IMAGE_CONTENT',
      'File contents do not match a valid JPEG, PNG, or WebP image'
    );
  }

  if (isCloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: env.cloudinary.cloudName,
      api_key: env.cloudinary.apiKey,
      api_secret: env.cloudinary.apiSecret,
      secure: true,
    });

    const uploadResult = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'civicvoice/complaints',
          resource_type: 'image',
          allowed_formats: ['jpg', 'png', 'webp'],
        },
        (err, result) => {
          if (err) return reject(err);
          return resolve(result);
        }
      );
      stream.end(file.buffer);
    });

    return {
      url: uploadResult.secure_url,
      provider: 'cloudinary',
      mimeType: detectedMime,
      bytes: file.buffer.length,
    };
  }

  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  const filename = `${crypto.randomUUID()}${MIME_TO_EXT[detectedMime]}`;
  const targetPath = path.join(UPLOADS_DIR, filename);
  await fs.writeFile(targetPath, file.buffer);

  return {
    url: `/uploads/${filename}`,
    provider: 'local',
    mimeType: detectedMime,
    bytes: file.buffer.length,
  };
}
