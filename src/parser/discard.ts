import type { ParseChannel } from "./index";

export type DiscardReason = "OTP" | "SELF_TRANSFER" | "CC_BILL";

export interface DiscardMatch {
  reason: DiscardReason;
  rule: string;
}

interface DiscardRuleDefinition {
  name: string;
  reason: DiscardReason;
  regex: RegExp;
  channels: ParseChannel[];
}

/**
 * Universal Ingestion Discard Registry.
 * High-confidence non-spend patterns (OTPs, self-transfers, CC bill payments).
 * All other messages proceed to the bank parser; if unmatched, they land in unparsed_transactions.
 */
const DISCARD_RULES: DiscardRuleDefinition[] = [
  {
    name: "One-Time Password",
    reason: "OTP",
    channels: ["SMS"],
    regex: /\bOTP\b|One-Time Password/i,
  },
  {
    name: "Kotak Bank Add Money",
    reason: "SELF_TRANSFER",
    channels: ["SMS", "EMAIL"],
    regex: /(?:(?:^Sent|^Spent)\s+Rs\.?[\s\S]*\b(?:To|at)|is\s+debited[\s\S]*?\btowards|has\s+been\s+debited[\s\S]*?\bPaid\s+to)\s+[^\r\n]*\bKotak\s+Mahindra\s+Bank\s+Ltd\b/i,
  },
  {
    name: "Self UPI Transfer (Ashish)",
    reason: "SELF_TRANSFER",
    channels: ["SMS", "EMAIL"],
    regex: /(?:(?:^Sent|^Spent)\s+Rs\.?[\s\S]*\b(?:To|at)|is\s+debited[\s\S]*?\btowards|has\s+been\s+debited[\s\S]*?\bPaid\s+to)\s+[^\r\n]*\b(?:UPI-)?ASHISH\s+(?:KUMAR\s+)?JHA\b/i,
  },
  {
    name: "Credit Card Bill Payment",
    reason: "CC_BILL",
    channels: ["SMS", "EMAIL"],
    regex: /(?:(?:^Sent|^Spent)\s+Rs\.?[\s\S]*\b(?:To|at)|is\s+debited[\s\S]*?\btowards|has\s+been\s+debited[\s\S]*?\bPaid\s+to|Paid\s+To:)\s+[^\r\n]*(?:\bCRED\s*Club|\bRAZPCREDCLUB|\b(?:BILLDK|RAZP)?(?:HDFC|SBI|ICICI|AXIS|HSBC|INDUSIND|IDFC(?:\s+FIRST)?|BOB)\s*(?:BANK\s*)?(?:CREDIT(?:\s*CA(?:R(?:D(?:S)?)?)?)?|CARDS?))\b/i,
  },
];

/**
 * Evaluates an incoming SMS or Email against the discard rules.
 * Returns { reason, rule } if matched, or null if it should proceed to parser.
 */
export function matchDiscardRule(
  message: string,
  channel: ParseChannel
): DiscardMatch | null {
  const cleanMsg = message.trim();
  for (const rule of DISCARD_RULES) {
    if (!rule.channels.includes(channel)) {
      continue;
    }
    if (rule.regex.test(cleanMsg)) {
      return {
        reason: rule.reason,
        rule: rule.name,
      };
    }
  }
  return null;
}
