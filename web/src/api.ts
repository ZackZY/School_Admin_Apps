import { useEffect, useState } from 'react';

export class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

async function request(path: string, options?: RequestInit) {
  const response = await fetch('/api/' + path, options);
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new ApiError(body.error ?? 'Unable to complete the request.', response.status);
  }
  return response;
}

export async function createRecord(path: string, record: unknown) {
  await request(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(record) });
}

export function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : 'Could not reach the server. Please try again.';
}

export function useRecords<T>(path: string) {
  const [items, setItems] = useState<T[] | null>(null);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setItems(null);
    setError('');
    void request(path, { signal: controller.signal }).then(async response => {
      const body = await response.json() as { data: T[] };
      if (!controller.signal.aborted) setItems(body.data);
    }).catch(cause => {
      if (!controller.signal.aborted) setError(errorMessage(cause));
    });
    return () => controller.abort();
  }, [path, version]);
  return { items, error, retry: () => setVersion(value => value + 1) };
}
