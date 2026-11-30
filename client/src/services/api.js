const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

let cachedCsrfToken = '';

export function setCsrfToken(token) {
  if (token) cachedCsrfToken = token;
}

export function getCsrfToken() {
  if (typeof document !== 'undefined') {
    const match = document.cookie
      .split('; ')
      .find((row) => row.startsWith('cv_csrf='));
    if (match) {
      return decodeURIComponent(match.split('=')[1]);
    }
  }
  return cachedCsrfToken;
}

export class ApiError extends Error {
  constructor(status, code, message, details = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export async function apiRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  };

  if (method !== 'GET' && method !== 'HEAD') {
    const csrf = getCsrfToken();
    if (csrf) {
      headers['x-csrf-token'] = csrf;
    }
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      credentials: 'include',
      headers,
      body:
        options.body === undefined
          ? undefined
          : isFormData
          ? options.body
          : JSON.stringify(options.body),
    });
  } catch {
    throw new ApiError(
      0,
      'NETWORK_UNAVAILABLE',
      'Unable to reach CivicVoice server. Please check your connection and try again.'
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || !payload?.success) {
    const err = payload?.error || {};
    throw new ApiError(
      response.status,
      err.code || 'API_ERROR',
      err.message || `Request failed (${response.status})`,
      err.details || null
    );
  }

  if (payload?.data?.csrfToken) {
    setCsrfToken(payload.data.csrfToken);
  }

  return payload.data;
}
