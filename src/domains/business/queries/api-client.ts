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

export async function fetchAPI<T>(
  endpoint: string,
  options?: RequestInit,
): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (!res.ok) {
    const errorData = await res
      .json()
      .catch(() => ({ error: "Request failed" }));
    throw new ApiError(errorData.error || "Request failed", res.status, {
      code: typeof errorData.code === "string" ? errorData.code : undefined,
      limit: typeof errorData.limit === "number" ? errorData.limit : undefined,
      current:
        typeof errorData.current === "number" ? errorData.current : undefined,
    });
  }

  return res.json();
}
