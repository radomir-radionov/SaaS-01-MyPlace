import { NextRequest } from "next/server";

export function nextJsonRequest(
  path: string,
  method: string,
  body?: unknown,
): NextRequest {
  return new NextRequest(`https://myplace.test${path}`, {
    method,
    headers: {
      "content-type": "application/json",
      origin: "https://myplace.test",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export async function readJson<T>(response: Response): Promise<T> {
  return (await response.json()) as T;
}

export function mockRouteContext<T extends Record<string, string>>(
  params: T,
): { params: Promise<T> } {
  return { params: Promise.resolve(params) };
}
