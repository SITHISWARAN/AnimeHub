export class ApiError extends Error {
  constructor(message, { status = 500, code = 'API_ERROR', details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function defaultMessageForStatus(status) {
  if (status === 401) {
    return 'Please sign in to continue.';
  }
  if (status === 403) {
    return 'You do not have permission to perform this action.';
  }
  if (status === 404) {
    return 'The requested resource was not found.';
  }
  if (status === 429) {
    return 'Too many requests right now. Please wait a moment and try again.';
  }
  if (status === 504) {
    return 'The service timed out while loading data. Please try again.';
  }
  if (status >= 500) {
    return 'The service is temporarily unavailable. Please try again shortly.';
  }
  return 'The request could not be completed. Please try again.';
}

/**
 * Returns a visitor-safe error message without leaking raw JavaScript
 * runtime exceptions (TypeError, SyntaxError, etc.) into the interface.
 */
export function getUserSafeErrorMessage(error, fallbackMessage = 'Something went wrong. Please try again.') {
  if (error instanceof ApiError && typeof error.message === 'string' && error.message.trim()) {
    return error.message.trim();
  }

  if (error?.name === 'TypeError' && /fetch|network/i.test(String(error.message || ''))) {
    return 'Unable to reach the server right now. Check your connection and try again.';
  }

  return fallbackMessage;
}

export async function apiRequest(path, options = {}) {
  const { method = 'GET', body, headers = {}, signal } = options;

  const requestHeaders = {
    Accept: 'application/json',
    ...headers,
  };

  const fetchOptions = {
    method,
    credentials: 'same-origin',
    headers: requestHeaders,
    signal,
  };

  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
    fetchOptions.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(path, fetchOptions);
  } catch (networkError) {
    if (networkError?.name === 'AbortError') {
      throw networkError;
    }
    throw new ApiError(
      'Unable to reach the server right now. Please check your connection and try again.',
      {
        status: 0,
        code: 'NETWORK_ERROR',
      }
    );
  }

  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  let payload = null;
  let parseFailed = false;

  if (contentType.includes('application/json')) {
    try {
      payload = await response.json();
    } catch {
      parseFailed = true;
      payload = null;
    }
  }

  const isPlainObject = payload !== null && typeof payload === 'object' && !Array.isArray(payload);

  if (!response.ok || (isPlainObject && payload.success === false)) {
    const errorInfo = isPlainObject && payload.error && typeof payload.error === 'object' ? payload.error : {};
    const safeMessage =
      typeof errorInfo.message === 'string' && errorInfo.message.trim()
        ? errorInfo.message.trim()
        : defaultMessageForStatus(response.status);

    throw new ApiError(safeMessage, {
      status: response.status || 500,
      code: typeof errorInfo.code === 'string' ? errorInfo.code : 'HTTP_ERROR',
      details: errorInfo.details || null,
    });
  }

  if (parseFailed || !isPlainObject || payload.data === undefined || payload.data === null) {
    throw new ApiError(
      'Received an unexpected response from the server. Please try again shortly.',
      {
        status: response.status || 502,
        code: 'INVALID_API_RESPONSE',
      }
    );
  }

  return payload;
}
