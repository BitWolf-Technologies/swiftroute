export const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export async function api<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API}/api${path}`, {
    credentials: 'include',
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  const data = await res.json();
  if (!res.ok)
    throw new ApiError(
      res.status,
      data.issues?.length
        ? data.issues.map((i: any) => `${i.path}: ${i.message}`).join('; ')
        : data.error || 'The request failed.',
    );
  return data;
}
export const post = (path: string, data: unknown = {}) =>
  api(path, { method: 'POST', body: JSON.stringify(data) });
export const patch = (path: string, data: unknown) =>
  api(path, { method: 'PATCH', body: JSON.stringify(data) });
