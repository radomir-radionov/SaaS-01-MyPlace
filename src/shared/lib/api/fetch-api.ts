const API_BASE = "/api";

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;
  readonly limit?: number;
  readonly current?: number;

  constructor(
    message: string,
    status: number,
    options?: { code?: string; limit?: number; current?: number },
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = options?.code;
    this.limit = options?.limit;
    this.current = options?.current;
  }
}

function isFormDataBody(body: BodyInit | null | undefined): body is FormData {
  return typeof FormData !== "undefined" && body instanceof FormData;
}

/**
 * Same-origin `/api/*` fetch with credentials and typed `ApiError` on failure.
 * Skips JSON Content-Type when `body` is `FormData` so the browser sets the boundary.
 */
export async function fetchAPI<T>(
  endpoint: string,
  options?: RequestInit,
): Promise<T> {
  const headers = new Headers(options?.headers);
  if (!isFormDataBody(options?.body) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    credentials: "include",
    headers,
  });

  const errorData = await res.json().catch(() => ({ error: "Request failed" }));

  if (!res.ok) {
    throw new ApiError(
      typeof errorData.error === "string" ? errorData.error : "Request failed",
      res.status,
      {
        code: typeof errorData.code === "string" ? errorData.code : undefined,
        limit: typeof errorData.limit === "number" ? errorData.limit : undefined,
        current:
          typeof errorData.current === "number" ? errorData.current : undefined,
      },
    );
  }

  return errorData as T;
}
