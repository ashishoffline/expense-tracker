import { resolveMerchant } from "./merchants";
import { parseTransactionDate } from "./dates";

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

interface TemplateDefinition {
  name: string;
  type: "DEBIT" | "CREDIT";
  method: "CARD" | "UPI" | "NETBANKING";
  // Regex with named capture groups: amount, last4, merchant, date
  regex: RegExp;
  defaultMerchant?: string;
  defaultCategory?: string;
}

interface BankTemplateGroup {
  bank: string;
  senderMatch: RegExp;
  templates: TemplateDefinition[];
}

// ============================================================================
// 1. SENDER-KEYED TEMPLATE REGISTRY
// ============================================================================
const BANK_REGISTRY: BankTemplateGroup[] = [
  // KOTAK BANK
  {
    bank: "KOTAK",
    senderMatch: /KOTAK/i,
    templates: [
      {
        name: "Kotak Debit Card Spend",
        type: "DEBIT",
        method: "CARD",
        regex: /^Rs\.(?<amount>[\d,.]+)\s+spent\s+via\s+Kotak\s+Debit\s+Card\s+[xX*]+(?<last4>\d{4})\s+at\s+(?<merchant>.+?)\s+on\s+(?<date>\d{2}\/\d{2}\/\d{4})/i,
      },
      {
        name: "Kotak Account Refund",
        type: "CREDIT",
        method: "CARD",
        regex: /^Dear\s+Customer,\s*refund\s+of\s+Rs\.?\s*(?<amount>[\d,.]+)\s+is\s+credited\s+to\s+your\s+Kotak\s+Bank\s+A\/[cC]\s+no\.?\s*[xX*]+(?<last4>\d{4})/i,
      },
    ],
  },

  // HDFC BANK
  {
    bank: "HDFC",
    senderMatch: /HDFC/i,
    templates: [
      // Template A: HDFC UPI Sent / Mandate (Multi-line)
      {
        name: "HDFC UPI Sent",
        type: "DEBIT",
        method: "UPI",
        regex: /^(?:UPI\s+Mandate:\s*\n+)?Sent\s+Rs\.?\s*(?<amount>[\d,.]+)\s*\n+[fF]rom\s+HDFC\s+Bank\s+A\/[cC]\s+[*xX]?(?<last4>\d{4})\s*\n+To\s+(?<merchant>[^\r\n]+)\s*\n+(?:On\s+)?(?<date>\d{2}\/\d{2}\/\d{2,4})/im,
      },
      // Template B: HDFC Credit Card Spend (Single-line, handles both YYYY-MM-DD:HH:MM:SS and DD-Mon-YY)
      {
        name: "HDFC Card Spend",
        type: "DEBIT",
        method: "CARD",
        regex: /^Spent\s+Rs\.?\s*(?<amount>[\d,.]+)\s+on\s+HDFC\s+Bank\s+Card\s+(?<last4>\d{4})\s+at\s+(?<merchant>.+?)\s+on\s+(?<date>\d{4}-\d{2}-\d{2}:\d{2}:\d{2}:\d{2}|\d{2}-[A-Za-z]{3}-\d{2}(?:\s+at\s+\d{2}:\d{2}:\d{2})?)/i,
      },
      // Template C: HDFC RuPay Card on UPI (Multi-line)
      {
        name: "HDFC RuPay Card on UPI",
        type: "DEBIT",
        method: "UPI",
        regex: /^Txn\s+Rs\.?\s*(?<amount>[\d,.]+)\s*\n+On\s+HDFC\s+Bank\s+Card\s+(?<last4>\d{4})\s*\n+At\s+(?<merchant>[^\r\n]+)\s*\n+by\s+UPI\s+[\w]+\s*\n+On\s+(?<date>\d{2}-\d{2})/im,
      },
      // Template D: HDFC Refund
      {
        name: "HDFC Refund",
        type: "CREDIT",
        method: "CARD",
        regex: /^Refund\s+of\s+Rs\.?\s*(?<amount>[\d,.]+)\s+credited\s+to\s+your\s+HDFC\s+Bank\s+Card\s+(?<last4>\d{4})\s+from\s+(?<merchant>.+?)\s+on\s+(?<date>\d{2}-[A-Za-z]{3}-\d{2}(?:\s+at\s+\d{2}:\d{2}:\d{2})?)/i,
      },
      // Template E: HDFC Merchant Refund
      {
        name: "HDFC Merchant Refund",
        type: "CREDIT",
        method: "CARD",
        regex: /^Alert!\s+Rs\.?\s*(?<amount>[\d,.]+)\s+refunded\s+by\s+(?<merchant>.+?)\s+on\s+(?<date>\d{2}\/[A-Za-z]{3}\/\d{4})\s+&\s+adjusted\s+against\s+HDFC\s+Bank\s+Credit\s+Card\s+(?<last4>\d{4})/i,
      },
      // Template F: HDFC SmartPay Bill Paid
      {
        name: "HDFC SmartPay Bill Paid",
        type: "DEBIT",
        method: "CARD",
        regex: /^Bill\s+Paid:\s*(?<merchant>.+?)(?:\s+Bill(?:\s+[\w\d]+)?)?\s+of\s+Rs\.?\s*(?<amount>[\d,.]+)\s+paid\s+on\s+(?<date>\d{2}-[A-Za-z]{3}-\d{2,4})\s+from\s+HDFC\s+Bank\s+Credit\s+Card\s+[xX*]+(?<last4>\d{4})/i,
      },
      // Template G: HDFC NEFT Monthly Rent (exact fixed amount 46,000; other NEFTs stay unparsed)
      {
        name: "HDFC NEFT Rent",
        type: "DEBIT",
        method: "NETBANKING",
        regex: /^Amt\s+Deducted!\s*Rs\.?\s*(?<amount>46,?000(?:\.00)?)\s+from\s+your\s+HDFC\s+Bank\s+A\/[cC]\s+[xX*]+(?<last4>\d{4})\s+for\s+NEFT\s+(?:txn|transaction)\s+via\s+HDFC\s+Bank\s+Online\s+Banking/i,
        defaultMerchant: "Rent (Landlord)",
        defaultCategory: "rent",
      },
    ],
  },

  // ICICI BANK
  {
    bank: "ICICI",
    senderMatch: /ICICI/i,
    templates: [
      {
        name: "ICICI Card Spend",
        type: "DEBIT",
        method: "CARD",
        regex: /^(?:INR|Rs\.?)\s*(?<amount>[\d,.]+)\s+spent\s+(?:on|using)\s+ICICI\s+Bank\s+Card\s+[xX*]+(?<last4>\d{4})\s+on\s+(?<date>\d{2}-[A-Za-z]{3}-\d{2})\s+(?:at|on)\s+(?<merchant>[^.]+?)\.\s+Avl\s+(?:Limit|Lmt)/i,
      },
      {
        name: "ICICI Card Refund",
        type: "CREDIT",
        method: "CARD",
        regex: /^(?<merchant>.+?)\s+refund\s+of\s+Rs\.?\s*(?<amount>[\d,.]+)\s+credited\s+to\s+ICICI\s+Bank\s+Credit\s+Card\s+[xX*]+(?<last4>\d{4})\s+on\s+(?<date>\d{2}-[A-Za-z]{3}-\d{2})/i,
      },
    ],
  },

  // SBI CARD & BANK
  {
    bank: "SBI",
    senderMatch: /SBI/i,
    templates: [
      {
        name: "SBI Credit Card Spend",
        type: "DEBIT",
        method: "CARD",
        regex: /^Rs\.(?<amount>[\d,.]+)\s+spent\s+on\s+your\s+SBI\s+Credit\s+Card\s+ending\s+(?<last4>\d{4})\s+at\s+(?<merchant>[^.]+?)\s+on\s+(?<date>\d{2}\/\d{2}\/\d{2})/i,
      },
    ],
  },

  // BANK OF BARODA / SCAPIA
  {
    bank: "BOB",
    senderMatch: /BOB|SCAPIA/i,
    templates: [
      {
        name: "BOBCARD Scapia Txn Successful",
        type: "DEBIT",
        method: "CARD",
        regex: /^Your\s+txn\s+of\s+INR(?<amount>[\d,.]+)\s+AT\s+(?<merchant>.+?)\s+WAS\s+SUCCESSFUL\s+ON\s+YOUR\s+BOBCARD\s+SCAPIA.*?ending\s+with\s+(?<last4>\d{4})/i,
      },
    ],
  },

  // AXIS BANK
  {
    bank: "AXIS",
    senderMatch: /AXIS/i,
    templates: [
      {
        name: "Axis Bank Card Multi-line Spend",
        type: "DEBIT",
        method: "CARD",
        regex: /^Spent\s+INR\s+(?<amount>[\d,.]+)\s*\n+Axis\s+Bank\s+Card\s+no\.\s+[xX*]+(?<last4>\d{4})\s*\n+(?<date>\d{2}-\d{2}-\d{2}(?:\s+\d{2}:\d{2}:\d{2}(?:\s+IST)?)?)\s*\n+(?<merchant>[^\r\n]+)\s*\n+Avl\s+Limit/im,
      },
    ],
  },

  // HSBC
  {
    bank: "HSBC",
    senderMatch: /HSBC/i,
    templates: [
      {
        name: "HSBC Credit Card Used At",
        type: "DEBIT",
        method: "CARD",
        regex: /^HSBC\s+Credit\s+Card\s+[xX*]+(?<last4>\d{4})\s+used\s+at\s+(?<merchant>.+?)\s+for\s+INR\s+(?<amount>[\d,.]+)\s+on\s+(?<date>\d{2}\/\d{2}\/\d{2})/i,
      },
      {
        name: "HSBC Credit Card Email Alert",
        type: "DEBIT",
        method: "CARD",
        regex: /HSBC\s+Credit\s+Card\s+[xX*]+(?<last4>\d{4})\s+was\s+used\s+for\s+a\s+transaction\s+of\s+INR\s+(?<amount>[\d,.]+)\s+at\s+(?<merchant>.+?)\s+on\s+(?<date>\d{2}\/\d{2}\/\d{2,4})/i,
      },
    ],
  },

  // IDFC FIRST BANK
  {
    bank: "IDFC",
    senderMatch: /IDFC/i,
    templates: [
      {
        name: "IDFC Bank Account Spend",
        type: "DEBIT",
        method: "CARD",
        regex: /^Spent\s+Rs\.?\s*(?<amount>[\d,.]+)\s+from\s+A\/[cC]\s+[xX*]+(?<last4>\d{4})\s+at\s+(?<merchant>.+?)\s+on\s+(?<date>\d{2}\/\d{2}\/\d{2,4})/i,
      },
    ],
  },
];
// ============================================================================
// 2. MAIN PARSER ENTRYPOINT
// ============================================================================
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

export function parseBankSms(
  message: string,
  sender: string,
  fallbackDate: string
): ParsedTransaction | null {
  const cleanMsg = message.trim();
  const cleanSender = sender.trim();

  // STEP 1: Sender-Keyed Template Matching
  const group = BANK_REGISTRY.find((g) => g.senderMatch.test(cleanSender));
  if (group) {
    const matched = matchTemplates(group.templates, cleanMsg, fallbackDate);
    if (matched) return matched;
  }

  // STEP 2: Fallback Generic Matcher (if sender didn't match a specific bank group)
  for (const candidateGroup of BANK_REGISTRY) {
    const matched = matchTemplates(candidateGroup.templates, cleanMsg, fallbackDate, "Fallback:");
    if (matched) return matched;
  }

  // STEP 3: Return null if no template matched
  return null;
}
