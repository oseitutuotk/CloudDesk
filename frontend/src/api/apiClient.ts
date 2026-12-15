import { fetchAuthSession } from "aws-amplify/auth";
import { env } from "@/lib/env";

/**
 * The single place that calls fetch(). It attaches the Cognito ID token,
 * turns ProblemDetails error bodies into ApiError, and reports 401/403 to
 * handlers the AuthProvider registers (sign out, redirect).
 */

export class ApiError extends Error {
  readonly status: number;
  readonly title: string;
  readonly detail: string | null;
  /** Validation errors keyed by field name, e.g. { Title: ["..."] } */
  readonly errors: Record<string, string[]> | null;

  constructor(init: { status: number; title: string; detail?: string | null; errors?: Record<string, string[]> | null }) {
    super(init.detail || init.title);
    this.name = "ApiError";
    this.status = init.status;
    this.title = init.title;
    this.detail = init.detail ?? null;
    this.errors = init.errors ?? null;
  }

  /** 0 means the request never got a response (offline, DNS, CORS). */
  get isNetworkError() {
    return this.status === 0;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

interface ApiHandlers {
  onUnauthorized?: () => void;
  onForbidden?: () => void;
}

let handlers: ApiHandlers = {};

export function setApiHandlers(next: ApiHandlers) {
  handlers = next;
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PATCH";
  body?: unknown;
  query?: Record<string, string | number | undefined | null>;
  signal?: AbortSignal;
}

type DevApi = (path: string, options: RequestOptions) => Promise<unknown>;
let devApi: DevApi | null = null;

/**
 * Development only: the /_shell preview answers requests with sample data
 * instead of calling the backend. Production builds drop this branch.
 */
export function setDevApi(next: DevApi | null) {
  if (import.meta.env.DEV) devApi = next;
}

async function getIdToken(): Promise<string | undefined> {
  try {
    // Returns cached tokens, refreshing them first if they have expired.
    const session = await fetchAuthSession();
    return session.tokens?.idToken?.toString();
  } catch {
    return undefined;
  }
}

function buildUrl(path: string, query: RequestOptions["query"]) {
  const url = new URL(`${env!.VITE_API_URL}${path}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== "") url.searchParams.set(key, String(value));
  }
  return url.toString();
}

async function parseError(res: Response): Promise<ApiError> {
  let body: { title?: string; detail?: string; errors?: Record<string, string[]> } = {};
  if (res.headers.get("content-type")?.includes("json")) {
    body = await res.json().catch(() => ({}));
  }
  return new ApiError({
    status: res.status,
    title: body.title ?? res.statusText ?? "Request failed",
    detail: body.detail ?? null,
    errors: body.errors ?? null,
  });
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (import.meta.env.DEV && devApi) return (await devApi(path, options)) as T;

  const { method = "GET", body, query, signal } = options;

  const token = await getIdToken();
  if (!token) {
    handlers.onUnauthorized?.();
    throw new ApiError({ status: 401, title: "Unauthorized", detail: "Your session expired." });
  }

  let res: Response;
  try {
    res = await fetch(buildUrl(path, query), {
      method,
      signal,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError({
      status: 0,
      title: "Network error",
      detail: "Couldn't reach the server. Check your connection and try again.",
    });
  }

  if (!res.ok) {
    if (res.status === 401) handlers.onUnauthorized?.();
    if (res.status === 403) handlers.onForbidden?.();
    throw await parseError(res);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}
