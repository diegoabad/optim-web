/**
 * Cliente API y manejo del token de autenticación.
 * Base URL: VITE_API_URL o http://localhost:4000
 */

const STORAGE_KEY = "optim_token";

export function getApiUrl(): string {
  const base = import.meta.env.VITE_API_URL;
  if (base && typeof base === "string") {
    return base.replace(/\/$/, "");
  }
  return "http://localhost:4000";
}

export function getToken(): string | null {
  return localStorage.getItem(STORAGE_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(STORAGE_KEY, token);
}

export function removeToken(): void {
  localStorage.removeItem(STORAGE_KEY);
}

export interface ApiError {
  error: string;
  fields?: Record<string, boolean>;
}

/**
 * fetch con Authorization: Bearer si hay token.
 * Lanza si la respuesta no es ok (res.json() con { error } o mensaje genérico).
 */
export async function fetchApi(
  path: string,
  options: RequestInit = {}
): Promise<Response> {
  const url = `${getApiUrl()}${path.startsWith("/") ? path : `/${path}`}`;
  const token = getToken();
  const headers: HeadersInit = {
    ...(options.headers as Record<string, string>),
  };
  if (!(options.body instanceof FormData)) {
    (headers as Record<string, string>)["Content-Type"] = "application/json";
  }
  if (token) {
    (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
  }
  const res = await fetch(url, { ...options, headers });
  return res;
}

/**
 * fetchApi + parse JSON. Si !res.ok lanza Error con mensaje del body o status.
 */
export async function fetchJson<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetchApi(path, options);
  const data = (await res.json().catch(() => ({}))) as T & ApiError;
  if (!res.ok) {
    const msg = data?.error || res.statusText || "Error en la solicitud";
    throw new Error(msg);
  }
  return data as T;
}
