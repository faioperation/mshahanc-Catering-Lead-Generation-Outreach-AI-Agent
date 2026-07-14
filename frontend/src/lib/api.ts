import { ApiError } from "@/types";

/**
 * API base URL strategy:
 * - Browser (client): use "" (empty string) → requests go to /api/v1/... on localhost:3000
 *   which Next.js rewrites proxy to localhost:8000.  This avoids all browser CORS issues.
 * - Server (SSR): use the full backend URL for server-side fetches.
 */
const API_BASE =
  typeof window === "undefined"
    ? (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000")
    : "";

// ─── Core fetch wrapper ───────────────────────────────────────────────────────

async function apiFetch<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const url = `${API_BASE}/api/v1${path}`;

  const headers = new Headers(options?.headers);
  if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  // Attach access token if present
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("accessToken");
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15_000); // 15s timeout

  let response: Response;
  try {
    response = await fetch(url, {
      ...options,
      headers,
      signal: controller.signal,
    });
  } catch (err: unknown) {
    clearTimeout(timeoutId);
    const isAbort = err instanceof DOMException && err.name === "AbortError";
    const error: ApiError = {
      message: isAbort
        ? "Request timed out. Is the backend running on port 8000?"
        : `Network error: ${(err as Error)?.message ?? "Failed to fetch"}. Is the backend running?`,
      status: 0,
    };
    throw error;
  }

  clearTimeout(timeoutId);

  // Auto token refresh on 401 Unauthorized
  if (response.status === 401 && path !== "/auth/login" && path !== "/auth/refresh" && typeof window !== "undefined") {
    const refreshToken = localStorage.getItem("refreshToken");
    if (refreshToken) {
      try {
        const refreshResponse = await window.fetch(`${API_BASE}/api/v1/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refresh_token: refreshToken }),
        });

        if (refreshResponse.ok) {
          const tokenData = await refreshResponse.json();
          localStorage.setItem("accessToken", tokenData.access_token);
          localStorage.setItem("refreshToken", tokenData.refresh_token);

          // Retry the request with the new token
          headers.set("Authorization", `Bearer ${tokenData.access_token}`);
          const retryController = new AbortController();
          const retryTimeoutId = setTimeout(() => retryController.abort(), 15_000);
          
          try {
            response = await fetch(url, {
              ...options,
              headers,
              signal: retryController.signal,
            });
          } finally {
            clearTimeout(retryTimeoutId);
          }
        } else {
          // Refresh failed - clean up session and redirect to login
          localStorage.removeItem("accessToken");
          localStorage.removeItem("refreshToken");
          window.location.href = "/login";
          const error: ApiError = {
            message: "Session expired. Please log in again.",
            status: 401,
          };
          throw error;
        }
      } catch (refreshErr) {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        window.location.href = "/login";
        throw refreshErr;
      }
    } else {
      window.location.href = "/login";
    }
  }

  if (!response.ok) {
    let detail = "";
    try {
      const body = await response.json();
      detail = body?.detail ?? JSON.stringify(body);
    } catch {
      detail = response.statusText;
    }
    const error: ApiError = {
      message: `API error ${response.status}: ${detail}`,
      status: response.status,
      detail,
    };
    throw error;
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return undefined as unknown as T;
  }

  return response.json() as Promise<T>;
}

// ─── Exported helpers ─────────────────────────────────────────────────────────

export const apiGet = <T>(path: string) => apiFetch<T>(path);

export const apiPatch = <T>(path: string, body: unknown) =>
  apiFetch<T>(path, {
    method: "PATCH",
    body: JSON.stringify(body),
  });

export const apiPost = <T>(path: string, body: unknown) =>
  apiFetch<T>(path, {
    method: "POST",
    body: JSON.stringify(body),
  });

export const apiDelete = <T>(path: string) =>
  apiFetch<T>(path, { method: "DELETE" });
