/** Browser-side fetch for the JSON API. A status of 0 means the server was unreachable. */
export async function apiFetch(url: string, method: "GET" | "POST" | "PATCH" | "DELETE", body?: unknown) {
  const response = await fetch(url, {
    method,
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    // Without a limit a hung request leaves its button spinning for good.
    signal: AbortSignal.timeout(20_000),
  }).catch(() => null);
  if (!response) return { ok: false, status: 0, data: null, error: "Could not reach the server." };

  // Expired or stale session: the logout route clears the cookie and shows login.
  // A full load is intended: the target is a route handler, not a page.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  if (response.status === 401) window.location.assign("/api/auth/logout");

  const data: unknown = await response.json().catch(() => null);
  const error = (data as { error?: string } | null)?.error ?? "Something went wrong.";
  return { ok: response.ok, status: response.status, data, error };
}
