import type { CapturePayload } from "../services/transaction.service";

export interface ZohoEmailWebhookPayload {
  sender: string;
  subject: string;
  receivedTime: string | number;
  sentDateInGMT: string | number;
  messageId: string | number;
  messageIdString: string;
  fromAddress: string;
  toAddress: string;
  html: string;
}

const NAMED_ENTITIES: Record<string, string> = {
  nbsp: " ",
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  "#39": "'",
  rsquo: "'",
  lsquo: "'",
  ldquo: '"',
  rdquo: '"',
  ndash: "-",
  mdash: "-",
};

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&([a-zA-Z]+|#39);/g, (match, name) => NAMED_ENTITIES[name.toLowerCase()] ?? match)
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

/**
 * Strips styles, scripts, comments, and HTML tags from an email body into compact plain text.
 */
export function htmlToText(html: string): string {
  const withoutBlocks = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<head\b[^>]*>[\s\S]*?<\/head>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ");

  const withLineBreaks = withoutBlocks
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|tr|li|h[1-6]|table|blockquote)>/gi, "\n")
    .replace(/<\/(?:td|th)>/gi, " ");

  const stripped = decodeHtmlEntities(withLineBreaks.replace(/<[^>]+>/g, " "));

  return stripped
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter((line) => line.length > 0)
    .join("\n");
}

/**
 * Combines email subject and extracted plain-text body into a single compact message string.
 */
export function buildEmailMessage(subject: string, plainBody: string): string {
  const cleanSubject = subject.trim();
  const cleanBody = plainBody.trim();
  if (cleanSubject && cleanBody) {
    return `Subject: ${cleanSubject}\n${cleanBody}`;
  }
  return cleanSubject || cleanBody;
}

/**
 * Converts a Zoho Mail Outgoing Webhook payload into the 4-field CapturePayload
 * (`sender`, `message`, `receivedAt`, `source`), or returns null for verification pings / empty payloads.
 */
export function extractCaptureFromZohoEmail(
  payload: ZohoEmailWebhookPayload,
  source?: string
): CapturePayload | null {
  if (
    payload.fromAddress === "sample@zylker.com" ||
    payload.messageIdString === "1234567890"
  ) {
    return null;
  }

  const sender = payload.fromAddress?.trim() || payload.sender?.trim() || "";
  const subject = payload.subject?.trim() || "";
  const plainBody = payload.html ? htmlToText(payload.html) : "";
  const message = buildEmailMessage(subject, plainBody);

  if (!sender || !message) {
    return null;
  }

  // Use Zoho's receivedTime (true UTC epoch); sentDateInGMT has a -05:30 offset bug.
  // If unavailable, leave undefined so captureTransaction falls back to current server IST time (when body has no time).
  const epochMs = Number(payload.receivedTime);
  const receivedAt =
    Number.isFinite(epochMs) && epochMs > 0 ? new Date(epochMs).toISOString() : undefined;

  return {
    sender,
    message,
    channel: "EMAIL",
    source: source?.trim() || undefined,
    receivedAt,
  };
}
