import { ZodError } from "zod";

/**
 * Standard Zod failure body for mutating APIs: message + issue details.
 */
export function zodErrorResponse(
  error: ZodError,
  fallbackMessage = "Invalid request",
): Response {
  return Response.json(
    {
      error: error.issues[0]?.message ?? fallbackMessage,
      details: error.issues,
    },
    { status: 400 },
  );
}

/** First-issue-only body for simple public forms that do not surface `details`. */
export function zodFirstIssueResponse(
  error: ZodError,
  fallbackMessage = "Invalid request",
): Response {
  return Response.json(
    { error: error.issues[0]?.message ?? fallbackMessage },
    { status: 400 },
  );
}
