const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ??
  '/api/v1';

export function getApiUrl(path: string): string {
  return `${API_BASE_URL}${path}`;
}

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
  error: { message?: string } | null;
}

function getErrorMessage(body: unknown): string {
  if (typeof body !== 'object' || body === null) {
    return 'The server returned an unexpected response.';
  }

  const response = body as Record<string, unknown>;

  if (
    typeof response.error === 'object' &&
    response.error !== null &&
    'message' in response.error &&
    typeof response.error.message === 'string'
  ) {
    return response.error.message;
  }

  if (typeof response.detail === 'string') {
    return response.detail;
  }

  if (Array.isArray(response.detail)) {
    return response.detail
      .map((item) => {
        if (
          typeof item === 'object' &&
          item !== null &&
          'msg' in item &&
          typeof item.msg === 'string'
        ) {
          return item.msg;
        }

        return 'Invalid request data.';
      })
      .join(' ');
  }

  return 'The request could not be completed.';
}

export async function requestJson<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(getApiUrl(path), options);
  } catch {
    throw new Error(
      'Cannot connect to the Sentinel backend. Check that the backend is running.',
    );
  }

  const body: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(getErrorMessage(body));
  }

  if (
    typeof body !== 'object' ||
    body === null ||
    !('success' in body)
  ) {
    throw new Error('The server returned an invalid response.');
  }

  const envelope = body as ApiEnvelope<T>;

  if (!envelope.success) {
    throw new Error(getErrorMessage(body));
  }

  return envelope.data;
}