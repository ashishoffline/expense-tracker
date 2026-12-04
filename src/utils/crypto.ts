/**
 * Checks whether an SMS already contains a date, time, reference/UTR, or balance marker
 * that uniquely distinguishes transactions across different days/months.
 */
export function hasUniqueMessageMarker(message: string): boolean {
  const numericDate = /\b(?:\d{2}[-/]\d{2}(?:[-/]\d{2,4})?|\d{4}[-/]\d{2}[-/]\d{2})\b/;
  const monthNameDate =
    /\b\d{2}[-/ ](?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[-/ ]\d{2,4}\b/i;
  const timePattern = /\b\d{2}:\d{2}(?::\d{2})?\b/;
  const refOrBalancePattern =
    /\b(?:Ref(?:\s*No)?|UTR|Txn\s*(?:ID|No)|Avl\s*(?:Bal|Lmt|Limit)|New\s*Bal(?:ance)?)\s*[:.#-]?\s*(?:Rs\.?|INR)?\s*[\d,]{3,}/i;

  return (
    numericDate.test(message) ||
    monthNameDate.test(message) ||
    timePattern.test(message) ||
    refOrBalancePattern.test(message)
  );
}

/**
 * Generates a deterministic SHA-256 fingerprint from sender and normalized message.
 * For dateless/refless messages (e.g., HDFC NEFT alerts), appends the IST calendar date (YYYY-MM-DD)
 * so recurring monthly/daily transfers on different days do not collide while same-day retries still deduplicate.
 */
export async function generateDedupId(
  sender: string,
  message: string,
  receivedAtIST?: string
): Promise<string> {
  const cleanSender = sender.trim().toUpperCase();
  const cleanMessage = message.trim();
  const dateSuffix =
    !hasUniqueMessageMarker(cleanMessage) && receivedAtIST
      ? `:${receivedAtIST.slice(0, 10)}`
      : "";
  const normalized = `${cleanSender}:${cleanMessage}${dateSuffix}`;
  const msgUint8 = new TextEncoder().encode(normalized);
  const hashBuffer = await crypto.subtle.digest("SHA-256", msgUint8);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

