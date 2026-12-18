import type { DemoErrorInfo } from "./demoTypes";

/**
 * Centralised API configuration and fetch client for the guest demo.
 *
 * Authentication is an HttpOnly cookie set by the backend. It is never read or
 * written from JavaScript; `credentials: "include"` makes the browser attach it.
 */
export const DEFAULT_API_BASE_URL = "http://localhost:8000/api";

/**
 * Backend base URL. Override with NEXT_PUBLIC_API_BASE_URL. Otherwise the API is
 * assumed to run on port 8000 of whatever host served this page, so opening the
 * app through a LAN address (for example 192.168.x.x) still reaches the backend
 * and keeps the session cookie same-site.
 */
export function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (configured) return configured;
  if (typeof window !== "undefined" && window.location.hostname) {
    return `${window.location.protocol}//${window.location.hostname}:8000/api`;
  }
  return DEFAULT_API_BASE_URL;
}

const DEFAULT_TIMEOUT_MS = 30_000;

export class ApiError extends Error {
  readonly status: number | null;
  readonly detail: string | null;

  constructor(message: string, status: number | null, detail: string | null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
  }

  get retryable(): boolean {
    return this.status === null || this.status >= 500;
  }
}

interface RequestOptions {
  method?: "GET" | "POST";
  json?: unknown;
  formData?: FormData;
  timeoutMs?: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** FastAPI sends `{ "detail": string }`, or a list of validation issues on 422. */
function extractDetail(body: unknown): string | null {
  if (!isRecord(body)) return null;
  const detail = body.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    const parts = detail
      .map((item) => {
        if (!isRecord(item) || typeof item.msg !== "string") return null;
        const loc = Array.isArray(item.loc)
          ? item.loc.filter((p) => p !== "body").join(".")
          : "";
        return loc ? `${loc}: ${item.msg}` : item.msg;
      })
      .filter((part): part is string => part !== null);
    return parts.length > 0 ? parts.join("; ") : null;
  }
  return null;
}

function messageFor(status: number, detail: string | null): string {
  if (status === 401) return "Your demo session has expired.";
  if (status >= 500) {
    return "The demo service hit a problem while processing this request. Please try again.";
  }
  if (status === 403) return detail ?? "You've reached a limit of this demo workspace.";
  if (status === 404) return detail ?? "The requested item could not be found.";
  if (status === 400 || status === 422) {
    return detail ?? "The request was not valid. Check your input and try again.";
  }
  return detail ?? `The request failed (HTTP ${status}).`;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const headers = new Headers({ Accept: "application/json" });
  let body: BodyInit | undefined;

  if (options.formData) {
    // Let the browser set the multipart boundary; never set Content-Type here.
    body = options.formData;
  } else if (options.json !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(options.json);
  }

  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, {
      method: options.method ?? "GET",
      headers,
      body,
      credentials: "include",
      signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut =
      error instanceof DOMException &&
      (error.name === "TimeoutError" || error.name === "AbortError");
    throw new ApiError(
      timedOut
        ? `The request to ${getApiBaseUrl()} took too long. Check that the backend is reachable from this browser and try again.`
        : `Can't reach the ClauseSphere server at ${getApiBaseUrl()}. Check that the backend is running and allows this origin (CORS), then try again.`,
      null,
      null,
    );
  }

  let parsed: unknown = null;
  const text = await response.text().catch(() => "");
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    const detail = extractDetail(parsed);
    throw new ApiError(messageFor(response.status, detail), response.status, detail);
  }

  return parsed as T;
}

export function toErrorInfo(error: unknown): DemoErrorInfo {
  if (error instanceof ApiError) {
    return {
      message: error.message,
      status: error.status,
      retryable: error.retryable,
    };
  }
  return {
    message: "Something went wrong. Please try again.",
    status: null,
    retryable: true,
  };
}