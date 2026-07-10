import { getSessionUser } from "@/domains/auth/server/get-session-user";
import {
  SUPPORT_CONTACT_MAX_FILE_BYTES,
  SUPPORT_CONTACT_MAX_FILES,
  inferredSupportAttachmentMime,
} from "@/domains/marketing/constants/support-contact-attachments";
import type {
  SupportContactBody,
  SupportContactSubmit,
} from "@/domains/marketing/schemas/contact";
import { supportContactSubmitSchema } from "@/domains/marketing/schemas/contact";
import {
  insertSupportMessage,
  patchSupportMessageAttachments,
} from "@/domains/marketing/server/support-messages";
import { sendSupportContactNotification } from "@/domains/marketing/server/support-contact-notify";
import {
  isAllowedSupportContactMime,
  uploadSupportContactFiles,
  type SupportContactValidatedFile,
} from "@/domains/marketing/server/support-contact-upload";
import { assertTurnstileToken } from "@/shared/lib/abuse/turnstile";
import { getSupabaseAdmin } from "@/shared/lib/supabase/supabase-server";
import {
  INVALID_ATTACHMENT_BYTES_ERROR,
  INVALID_IMAGE_BYTES_ERROR,
  assertSafeSupportAttachmentBuffer,
} from "@/shared/lib/uploads/image-bytes";

export const runtime = "nodejs";

function requireAccountEmail(sessionUser: Awaited<ReturnType<typeof getSessionUser>>) {
  const email = sessionUser?.email?.trim();
  if (!email) return null;
  return email;
}

async function parseJsonContact(request: Request): Promise<
  SupportContactSubmit | Response
> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = supportContactSubmitSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 },
    );
  }

  return parsed.data;
}

async function parseMultipartContact(request: Request): Promise<
  | { fields: SupportContactSubmit; files: SupportContactValidatedFile[] }
  | Response
> {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json(
      { error: "Expected multipart form data" },
      { status: 400 },
    );
  }

  const messageField = formData.get("message");
  const localeField = formData.get("locale");
  const turnstileField = formData.get("turnstileToken");

  const message = typeof messageField === "string" ? messageField : "";
  const locale =
    typeof localeField === "string" && localeField.trim().length > 0
      ? localeField.trim().slice(0, 8)
      : undefined;
  const turnstileToken =
    typeof turnstileField === "string" && turnstileField.trim().length > 0
      ? turnstileField.trim()
      : undefined;

  const parsed = supportContactSubmitSchema.safeParse({
    message,
    ...(locale !== undefined ? { locale } : {}),
    ...(turnstileToken !== undefined ? { turnstileToken } : {}),
  });

  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 },
    );
  }

  const rawFiles = formData
    .getAll("files")
    .filter(
      (entry): entry is File =>
        typeof entry !== "string" &&
        typeof (entry as File).arrayBuffer === "function",
    );

  if (rawFiles.length > SUPPORT_CONTACT_MAX_FILES) {
    return Response.json(
      {
        error: `Attach at most ${SUPPORT_CONTACT_MAX_FILES} files.`,
      },
      { status: 400 },
    );
  }

  const validatedFiles: SupportContactValidatedFile[] = [];

  for (const file of rawFiles) {
    if (file.size === 0) {
      return Response.json(
        { error: "Attachments must not be empty files." },
        { status: 400 },
      );
    }

    if (file.size > SUPPORT_CONTACT_MAX_FILE_BYTES) {
      return Response.json(
        {
          error: `Each file must be ${SUPPORT_CONTACT_MAX_FILE_BYTES / (1024 * 1024)} MB or smaller.`,
        },
        { status: 400 },
      );
    }

    const rawMime =
      typeof file.type === "string" ? file.type : "";
    const contentType = inferredSupportAttachmentMime(
      typeof file.name === "string" ? file.name : "file",
      rawMime,
    );

    if (!isAllowedSupportContactMime(contentType)) {
      return Response.json(
        {
          error:
            "That file type is not allowed. Use images, PDF, plain text, or Word documents.",
        },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    try {
      assertSafeSupportAttachmentBuffer(buffer, contentType);
    } catch (error) {
      if (
        error instanceof Error &&
        (error.message === INVALID_ATTACHMENT_BYTES_ERROR ||
          error.message === INVALID_IMAGE_BYTES_ERROR)
      ) {
        return Response.json(
          {
            error:
              "That file content does not match a safe attachment type. Scripts and disguised files are blocked.",
          },
          { status: 400 },
        );
      }
      throw error;
    }

    validatedFiles.push({
      buffer,
      originalFilename: typeof file.name === "string" ? file.name : "file",
      contentType,
      size: file.size,
    });
  }

  return { fields: parsed.data, files: validatedFiles };
}

function submissionFailureResponse(message: string) {
  const isSchema =
    message.includes("support_messages") ||
    message.includes("does not exist");
  return Response.json(
    {
      error: isSchema
        ? "Contact form is not available yet. Please try again later."
        : "Failed to submit message",
    },
    { status: isSchema ? 503 : 500 },
  );
}

async function persistContact(
  fields: SupportContactBody,
  validatedFiles: readonly SupportContactValidatedFile[],
  userId: string,
): Promise<Response> {
  try {
    const { id } = await insertSupportMessage({
      ...fields,
      userId,
    });

    let storedAttachments: Awaited<
      ReturnType<typeof uploadSupportContactFiles>
    > = [];

    if (validatedFiles.length > 0) {
      const supabase = getSupabaseAdmin();
      if (!supabase) {
        throw new Error("support_messages table is not available");
      }

      storedAttachments = await uploadSupportContactFiles(
        supabase,
        id,
        validatedFiles,
      );
      await patchSupportMessageAttachments(id, storedAttachments);
    }

    try {
      await sendSupportContactNotification({
        messageId: id,
        fromEmail: fields.email,
        message: fields.message,
        locale: fields.locale,
        attachments: storedAttachments,
      });
    } catch (notifyError) {
      console.error("[marketing/contact] email notification failed", notifyError);
    }

    return Response.json({ ok: true, id });
  } catch (err) {
    console.error("[marketing/contact]", err);
    const message =
      err instanceof Error ? err.message : "Failed to submit message";
    return submissionFailureResponse(message);
  }
}

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  const sessionUser = await getSessionUser();
  const accountEmail = requireAccountEmail(sessionUser);

  if (!sessionUser || !accountEmail) {
    return Response.json(
      { error: "Sign in to send a message." },
      { status: 401 },
    );
  }

  const userId = sessionUser.id;

  if (contentType.includes("multipart/form-data")) {
    const parsed = await parseMultipartContact(request);
    if (parsed instanceof Response) return parsed;

    const turnstileResponse = await assertTurnstileToken(
      request,
      parsed.fields.turnstileToken,
    );
    if (turnstileResponse) return turnstileResponse;

    return persistContact(
      { ...parsed.fields, email: accountEmail },
      parsed.files,
      userId,
    );
  }

  const fields = await parseJsonContact(request);
  if (fields instanceof Response) return fields;

  const turnstileResponse = await assertTurnstileToken(
    request,
    fields.turnstileToken,
  );
  if (turnstileResponse) return turnstileResponse;

  return persistContact({ ...fields, email: accountEmail }, [], userId);
}
