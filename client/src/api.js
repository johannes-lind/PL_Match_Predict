/**
 * @file Small fetch wrapper for the backend API.
 */
/**
 * @param {string} path Path after /api, e.g. "/auth/me"
 * @param {object} [body] Sent as JSON
 * @param {string} [method] Defaults to POST with a body, otherwise GET
 * @returns {Promise<object|null>} Parsed response, null for 204
 * @throws {Error} With the server message and, for HTTP errors, a status
 */
export async function api(path, body, method = body ? 'POST' : 'GET') {
  const res = await fetch(`/api${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const error = new Error(data?.error ?? 'Could not reach the server');
    error.status = res.status;
    throw error;
  }
  return data;
}
