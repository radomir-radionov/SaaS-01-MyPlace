const API_BASE = "/api";

export class ChatApiError extends Error {
  readonly code: string | undefined;

  constructor(message: string, code?: string) {
    super(message);
    this.name = "ChatApiError";
    this.code = code;
  }
}

export async function fetchChatAPI<T>(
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

  const errorData = await res.json().catch(() => ({ error: "Request failed" }));

  if (!res.ok) {
    const message =
      typeof errorData.error === "string" ? errorData.error : "Request failed";
    const code =
      typeof errorData.code === "string" ? errorData.code : undefined;
    throw new ChatApiError(message, code);
  }

  return errorData as T;
}
