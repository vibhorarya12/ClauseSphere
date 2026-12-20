/**
 * Authenticated fetch client for the ClauseSphere backend.
 *
 * - Token comes from Clerk's `getToken()`; it is never stored by us.
 * - A 401 whose detail is "Token has expired." is retried exactly once with a
 *   fresh token. Any other 401 is surfaced, not retried.
 */

export type TokenGetter = (options?: { skipCache?: boolean }) => Promise<string | null>;

export interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  json?: unknown;
  formData?: FormData;
  timeoutMs?: number;
}

/** What services receive: an already-authenticated request function. */
export type ApiRequest = <T>(path: string, options?: RequestOptions) => Promise<T>;

export const DEFAULT_TIMEOUT_MS = 30_000;
/** Analysis and comparison can run for a while. */
export const LONG_TIMEOUT_MS = 120_000;

const EXPIRED_TOKEN_DETAIL = "Token has expired.";

export type ApiErrorCode = "no-token" | "unauthorized" | "http" | "network" | "timeout";

export class ApiError extends Error {
  readonly status: number | null;
  readonly code: ApiErrorCode;

  constructor(message: string, status: number | null, code: ApiErrorCode) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }

  /** Server-side or transport problems are worth retrying. */
  get retryable(): boolean {
    return (
      this.code === "network" ||
      this.code === "timeout" ||
      (this.status !== null && this.status >= 500)
    );
  }
}

/** Backend origin. Set NEXT_PUBLIC_API_BASE_URL, e.g. http://localhost:8000. */
export function getApiOrigin(): string {
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (configured) return configured.replace(/\/+$/, "").replace(/\/api$/, "");
  if (typeof window !== "undefined" && window.location.hostname) {
    return `${window.location.protocol}//${window.location.hostname}:8000`;
  }
  return "http://localhost:8000";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** FastAPI sends `{ detail: string }`, or a list of validation issues on 422. */
function extractDetail(body: unknown): string | null {
  if (!isRecord(body)) return null;
  const detail = body.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    const parts = detail
      .map((item) => {
        if (!isRecord(item) || typeof item.msg !== "string") return null;
        const where = Array.isArray(item.loc)
          ? item.loc.filter((part) => part !== "body").join(".")
          : "";
        return where ? `${where}: ${item.msg}` : item.msg;
      })
      .filter((part): part is string => part !== null);
    return parts.length > 0 ? parts.join("; ") : null;
  }
  return null;
}

function messageFor(status: number, detail: string | null): string {
  if (status === 401) return "The server could not verify your sign-in.";
  if (status === 403) return detail ?? "You don't have permission to do that.";
  if (status === 404) return detail ?? "That item could not be found.";
  if (status === 400 || status === 422) {
    return detail ?? "The request was not valid. Check your input and try again.";
  }
  if (status >= 500) return "Something went wrong on our side. Please try again.";
  return detail ?? `The request failed (HTTP ${status}).`;
}

interface RawResponse {
  response: Response;
  body: unknown;
}

async function send(
  path: string,
  token: string,
  options: RequestOptions,
): Promise<RawResponse> {
  const headers = new Headers({
    Accept: "application/json",
    Authorization: `Bearer ${token}`,
  });
  let body: BodyInit | undefined;
  if (options.formData) {
    // Never set Content-Type for multipart; the browser adds the boundary.
    body = options.formData;
  } else if (options.json !== undefined) {
    headers.set("Content-Type", "application/json");
    body = JSON.stringify(options.json);
  }

  let response: Response;
  try {
    response = await fetch(`${getApiOrigin()}${path}`, {
      method: options.method ?? "GET",
      headers,
      body,
      signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut =
      error instanceof DOMException &&
      (error.name === "TimeoutError" || error.name === "AbortError");
    if (timedOut) {
      throw new ApiError(
        "The request took too long. Please try again.",
        null,
        "timeout",
      );
    }
    throw new ApiError(
      `Can't reach the ClauseSphere server at ${getApiOrigin()}. Check that it is running and allows this origin (CORS).`,
      null,
      "network",
    );
  }

  // 204 No Content (for example DELETE member) has no body.
  let parsed: unknown = null;
  if (response.status !== 204) {
    const text = await response.text().catch(() => "");
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = null;
      }
    }
  }
  return { response, body: parsed };
}

export async function apiRequest<T>(
  path: string,
  getToken: TokenGetter,
  options: RequestOptions = {},
): Promise<T> {
  const first = await getToken();
  if (!first) {
    throw new ApiError("Your session has ended. Please sign in again.", 401, "no-token");
  }

  let result = await send(path, first, options);

  if (
    result.response.status === 401 &&
    extractDetail(result.body) === EXPIRED_TOKEN_DETAIL
  ) {
    const fresh = await getToken({ skipCache: true });
    if (!fresh) {
      throw new ApiError("Your session has ended. Please sign in again.", 401, "no-token");
    }
    result = await send(path, fresh, options); // one retry only
  }

  const { response, body } = result;
  if (!response.ok) {
    const detail = extractDetail(body);
    throw new ApiError(
      messageFor(response.status, detail),
      response.status,
      response.status === 401 ? "unauthorized" : "http",
    );
  }
  return body as T;
}

export interface ErrorInfo {
  message: string;
  retryable: boolean;
  status: number | null;
}

/** Turns anything thrown into text that is safe to show. No stack traces. */
export function describeError(error: unknown): ErrorInfo {
  if (error instanceof ApiError) {
    return { message: error.message, retryable: error.retryable, status: error.status };
  }
  return {
    message: "Something unexpected went wrong. Please try again.",
    retryable: true,
    status: null,
  };
}