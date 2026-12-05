import { resolveMerchant } from "./merchants";
import { parseTransactionDate } from "./dates";
import { SMS_REGISTRY } from "./sms";
import { EMAIL_REGISTRY } from "./email";

export type ParseChannel = "SMS" | "EMAIL";

export interface ParsedTransaction {
  amount: number;
  type: "DEBIT" | "CREDIT";
  merchant: string;
  last4: string | null;
  method: "CARD" | "UPI" | "NETBANKING";
  category: string;
  transactionDate: string;
  templateName: string;
}

export interface TemplateDefinition {
  name: string;
  type: "DEBIT" | "CREDIT";
  method: "CARD" | "UPI" | "NETBANKING";
  // Regex with named capture groups: amount, last4, merchant, date
  regex: RegExp;
  defaultMerchant?: string;
  defaultCategory?: string;
}

export interface BankTemplateGroup {
  bank: string;
  senderMatch: RegExp;
  templates: TemplateDefinition[];
}

function matchTemplates(
  templates: TemplateDefinition[],
  cleanMsg: string,
  fallbackDate: string,
  templatePrefix = ""
): ParsedTransaction | null {
  for (const t of templates) {
    const match = cleanMsg.match(t.regex);
    if (match && match.groups) {
      const { amount: amtStr, last4, merchant: rawMerchant, date: rawDate } = match.groups;
      const amount = amtStr ? Math.round(parseFloat(amtStr.replace(/,/g, "")) * 100) / 100 : null;
      if (amount !== null && !isNaN(amount)) {
        const resolved = t.defaultMerchant && t.defaultCategory
          ? { merchant: t.defaultMerchant, category: t.defaultCategory }
          : resolveMerchant(rawMerchant || (t.type === "CREDIT" ? "Refund" : null));
        const transactionDate = parseTransactionDate(rawDate, fallbackDate);

        return {
          amount,
          type: t.type,
          merchant: resolved.merchant,
          last4: last4 || null,
          method: t.method,
          category: resolved.category,
          transactionDate,
          templateName: `${templatePrefix}${t.name}`,
        };
      }
    }
  }
  return null;
}

/**
 * Parses a bank SMS or Email alert using the channel-specific template registry.
 */
export function parseTransaction(
  message: string,
  sender: string,
  fallbackDate: string,
  channel: ParseChannel
): ParsedTransaction | null {
  const cleanMsg = message.trim();
  const cleanSender = sender.trim();
  const registry = channel === "EMAIL" ? EMAIL_REGISTRY : SMS_REGISTRY;

  // STEP 1: Sender-Keyed Template Matching
  const group = registry.find((g) => g.senderMatch.test(cleanSender));
  if (group) {
    const matched = matchTemplates(group.templates, cleanMsg, fallbackDate);
    if (matched) return matched;
  }

  // STEP 2: Fallback Generic Matcher (if sender didn't match a specific bank group)
  for (const candidateGroup of registry) {
    const matched = matchTemplates(candidateGroup.templates, cleanMsg, fallbackDate, "Fallback:");
    if (matched) return matched;
  }

  // STEP 3: Return null if no template matched
  return null;
}
