// Client for the end-user auth API (POST/GET /api/auth/user/*). This is a
// separate system from the admin session (AuthGate / useLogin) — it drives
// the multi-tenant user account flow. We use plain fetch here rather than the
// Orval-generated client because these endpoints are hand-written and not
// part of the OpenAPI spec.
export type AuthUser = { id: string; email: string; role: "admin" | "user" };

// import.meta.env.BASE_URL carries a trailing slash (e.g. "/"), so this
// resolves to "/api/auth/user" and rides the Vite dev proxy to the API.
const BASE = `${import.meta.env.BASE_URL}api/auth/user`;

export class UserAuthError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "UserAuthError";
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { credentials: "include", ...init });
  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  if (!res.ok) {
    throw new UserAuthError(res.status, data?.error ?? "Something went wrong. Please try again.");
  }
  return data as T;
}

function jsonPost<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function registerUser(email: string, password: string): Promise<{ user: AuthUser }> {
  return jsonPost<{ user: AuthUser }>("/register", { email, password });
}

export function loginUser(email: string, password: string): Promise<{ user: AuthUser }> {
  return jsonPost<{ user: AuthUser }>("/login", { email, password });
}

export function logoutUser(): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>("/logout", { method: "POST" });
}

export function requestLoginLink(email: string): Promise<{ ok: boolean; message: string }> {
  return jsonPost<{ ok: boolean; message: string }>("/request-login-link", { email });
}

export function requestPasswordReset(email: string): Promise<{ ok: boolean; message: string }> {
  return jsonPost<{ ok: boolean; message: string }>("/request-password-reset", { email });
}

export function resetPassword(token: string, password: string): Promise<{ user: AuthUser }> {
  return jsonPost<{ user: AuthUser }>("/reset-password", { token, password });
}

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  try {
    const data = await request<{ user: AuthUser }>("/me", { method: "GET" });
    return data.user;
  } catch (err) {
    if (err instanceof UserAuthError && err.status === 401) return null;
    throw err;
  }
}
