import type { BankTemplateGroup } from "./index";

/**
 * Email-only bank templates (used by POST /capture/email via Zoho Mail webhook).
 */
export const EMAIL_REGISTRY: BankTemplateGroup[] = [
  // KOTAK BANK
  {
    bank: "KOTAK",
    senderMatch: /KOTAK/i,
    templates: [
      {
        name: "Kotak Debit Card Email Alert",
        type: "DEBIT",
        method: "CARD",
        regex: /Your\s+transaction\s+of\s+Rs\.?\s*(?<amount>[\d,.]+)\s+(?:at|on)\s+(?<merchant>.+?)\s+using\s+Kotak\s+Bank\s+Debit\s+Card\s+[xX*]+(?<last4>\d{4})\s+on\s+(?<date>\d{2}\/\d{2}\/\d{4}\s+\d{2}:\d{2}:\d{2})/i,
      },
      {
        name: "Kotak Payment Gateway Email Alert",
        type: "DEBIT",
        method: "NETBANKING",
        regex: /Rs\.?\s*(?<amount>[\d,.]+)\s+has\s+been\s+debited\s+from\s+your\s+Account\s+No\.?\s+[xX*]+(?<last4>\d{4})\s+on\s+.+?\s+through\s+Kotak\s+Mahindra\s+Payment\s+Gateway\s+vide\s+Ref\s+No\.?\s*[\w\d]+\s+against\s+merchant\s+(?<merchant>.+?)(?:\s*\.|\r|\n|$)/i,
      },
    ],
  },

  // HDFC BANK
  {
    bank: "HDFC",
    senderMatch: /HDFC/i,
    templates: [
      {
        name: "HDFC BillPay Email Alert",
        type: "DEBIT",
        method: "NETBANKING",
        regex: /has\s+been\s+processed\s+successfully[\s\S]*?Biller\s+Name:\s*(?<merchant>[^\r\n]+)[\s\S]*?Bill\s+Amount\s*\(Rs\.?\):\s*(?<amount>[\d,.]+)[\s\S]*?Payment\s+Date:\s*(?<date>\d{2}-[A-Za-z]{3}-\d{4})/i,
      },
      {
        name: "HDFC Credit Card Email Alert",
        type: "DEBIT",
        method: "CARD",
        regex: /Rs\.?\s*(?<amount>[\d,.]+)\s+has\s+been\s+debited\s+from\s+your\s+HDFC\s+Bank\s+Credit\s+Card\s+ending\s+(?<last4>\d{4})\s+towards\s+(?<merchant>.+?)\s+on\s+(?<date>\d{2}\s+[A-Za-z]{3},?\s+\d{4}\s+at\s+\d{2}:\d{2}:\d{2})/i,
      },
      {
        name: "HDFC Credit Card Usage Email Alert",
        type: "DEBIT",
        method: "CARD",
        regex: /HDFC\s+Bank\s+Credit\s+Card\s+ending\s+(?:in\s+)?(?<last4>\d{4})\s*\.?\s*You\s+made\s+a\s+transaction\s+of\s+(?:Rs\.?|INR)\s*(?<amount>[\d,.]+)\s+at\s+(?<merchant>.+?)\s+on\s+(?<date>\d{2}[-/]\d{2}[-/]\d{2,4}(?:,?\s+\d{2}:\d{2}:\d{2})?)/i,
      },
      {
        name: "HDFC RuPay UPI Email Alert",
        type: "DEBIT",
        method: "UPI",
        regex: /Rs\.?\s*(?<amount>[\d,.]+)\s+has\s+been\s+debited\s+from\s+your\s+RuPay\s+Credit\s+Card\s*\(ending\s+(?<last4>\d{4})\)\s*\n+Paid\s+to\s+(?<merchant>[^\r\n]+)\s*\n+Date:\s*(?<date>\d{2}-\d{2}-\d{2,4})/i,
      },
      {
        name: "HDFC Account UPI Email Alert",
        type: "DEBIT",
        method: "UPI",
        regex: /Rs\.?\s*(?<amount>[\d,.]+)\s+is\s+debited\s+from\s+your\s+account\s+ending\s+(?<last4>\d{4})\s+towards\s+VPA\s+(?<merchant>.+?)\s+on\s+(?<date>\d{2}-\d{2}-\d{2,4})\./i,
      },
      {
        name: "HDFC NEFT Rent Email Alert",
        type: "DEBIT",
        method: "NETBANKING",
        regex: /Rs\.?\s*(?<amount>[\d,.]+)\s+has\s+been\s+deducted\s+from\s+your\s+HDFC\s+Bank\s+account\s+ending\s+in\s+[xX*]+(?<last4>\d{4})\s+for\s+a\s+transfer\s+to\s+payee\s+(?<merchant>ELV\s+Marvel\s+Owner)\s+via\s+(?:NEFT|IMPS|RTGS)/i,
      },
      {
        name: "HDFC NetBanking Email Alert",
        type: "DEBIT",
        method: "NETBANKING",
        regex: /HDFC\s+Bank\s+NetBanking[\s\S]*?Amount:\s*(?:Rs\.?|INR)\s*(?<amount>[\d,.]+)[\s\S]*?From\s+Account:\s*[xX*]+(?<last4>\d{4})[\s\S]*?Paid\s+To:\s*(?<merchant>[^\r\n]+)/i,
      },
    ],
  },

  // ICICI BANK
  {
    bank: "ICICI",
    senderMatch: /ICICI/i,
    templates: [
      {
        name: "ICICI Card Email Alert",
        type: "DEBIT",
        method: "CARD",
        regex: /Your\s+ICICI\s+Bank\s+Credit\s+Card\s+[xX*]+(?<last4>\d{4})\s+has\s+been\s+used\s+for\s+a\s+transaction\s+of\s+(?:INR|Rs\.?)\s*(?<amount>[\d,.]+)\s+on\s+(?<date>[A-Za-z]{3}\s+\d{1,2},\s+\d{4}\s+at\s+\d{2}:\d{2}:\d{2})\.\s*Info:\s*(?<merchant>[^.\r\n]+)/i,
      },
    ],
  },

  // SBI CARD & BANK
  {
    bank: "SBI",
    senderMatch: /SBI/i,
    templates: [
      {
        name: "SBI Credit Card Email Alert",
        type: "DEBIT",
        method: "CARD",
        regex: /Rs\.?\s*(?<amount>[\d,.]+)\s+spent\s+on\s+your\s+SBI\s+Credit\s+Card\s+ending\s+(?<last4>\d{4})\s+at\s+(?<merchant>[^.\r\n]+?)\s+on\s+(?<date>\d{2}\/\d{2}\/\d{2,4})/i,
      },
      {
        name: "SBI Credit Card E-Mandate Email Alert",
        type: "DEBIT",
        method: "CARD",
        regex: /Recurring\s+E-mandate[\s\S]*?SBI\s+Credit\s+Card\s+(?:[xX*]+\s*)?ending\s+with\s+(?<last4>\d{4})[\s\S]*?Amount:\s*(?:Rs\.?|INR)\s*(?<amount>[\d,.]+)[\s\S]*?Merchant:\s*(?<merchant>[^\r\n]+)[\s\S]*?Date:\s*(?<date>\d{2}-[A-Za-z]{3}-\d{4}\s*\n*\s*Time:\s*\d{2}:\d{2}:\d{2})/i,
      },
    ],
  },

  // BANK OF BARODA / SCAPIA
  {
    bank: "BOB",
    senderMatch: /BOB|SCAPIA/i,
    templates: [
      {
        name: "BOBCARD Email Alert",
        type: "DEBIT",
        method: "UPI",
        regex: /using\s+your\s+BOBCARD\s+[xX*]+(?<last4>\d{4})\s+for\s+a\s+transaction\s+of\s+(?:INR|Rs\.?)\s*(?<amount>[\d,.]+)\s+at\s+(?<merchant>.+?)\s+on\s+(?<date>\d{2}-\d{2}-\d{4})\./i,
      },
    ],
  },

  // AXIS BANK
  {
    bank: "AXIS",
    senderMatch: /AXIS/i,
    templates: [
      {
        name: "Axis Bank Credit Card Email Alert",
        type: "DEBIT",
        method: "CARD",
        regex: /Transaction\s+Amount:\s*\n+(?:INR|Rs\.?)\s*(?<amount>[\d,.]+)\s*\n+Merchant\s+Name:\s*\n+(?<merchant>[^\r\n]+)\s*\n+Axis\s+Bank\s+Credit\s+Card\s+No\.?\s*\n+[xX*]+(?<last4>\d{4})\s*\n+Date\s*&\s*Time:\s*\n+(?<date>\d{2}-\d{2}-\d{4},?\s+\d{2}:\d{2}:\d{2}(?:\s*IST)?)/i,
      },
    ],
  },

  // HSBC
  {
    bank: "HSBC",
    senderMatch: /HSBC/i,
    templates: [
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
        name: "IDFC Credit Card Email Alert",
        type: "DEBIT",
        method: "CARD",
        regex: /(?:INR|Rs\.?)\s*(?<amount>[\d,.]+)\s+spent\s+on\s+your\s+IDFC\s+FIRST\s+BANK\s+Credit\s+Card\s+ending\s+[xX*]*(?<last4>\d{4})\s+at\s+(?<merchant>.+?)\s+on\s+(?<date>\d{2}\s+[A-Za-z]{3}\s+\d{4})\./i,
      },
    ],
  },

  // INDUSIND BANK
  {
    bank: "INDUSIND",
    senderMatch: /INDUSIND/i,
    templates: [
      {
        name: "IndusInd Credit Card Email Alert",
        type: "DEBIT",
        method: "CARD",
        regex: /The\s+transaction\s+on\s+your\s+IndusInd\s+Bank\s+Credit\s+Card\s+ending\s+(?<last4>\d{4})\s+for\s+(?:INR|Rs\.?)\s*(?<amount>[\d,.]+)\s+on\s+(?<date>\d{2}-\d{2}-\d{4}\s+\d{1,2}:\d{2}:\d{2}\s*(?:am|pm))\s+at\s+(?<merchant>.+?)\s+is\s+Approved/i,
      },
    ],
  },

  // SLICE SMALL FINANCE BANK
  {
    bank: "SLICE",
    senderMatch: /SLICE/i,
    templates: [
      {
        name: "Slice Credit Card UPI Email Alert",
        type: "DEBIT",
        method: "UPI",
        regex: /(?:₹|Rs\.?|INR)\s*(?<amount>[\d,.]+)\s+spent\s+on\s+your\s+slice\s+credit\s+card\s+[xX*]*(?<last4>\d{4})\s+via\s+UPI\.?\s+Transaction\s+date\s+(?<date>\d{2}-[A-Za-z]{3}-\d{2,4})\s+To\s+(?<merchant>[^\r\n]+?)(?=\s+RRN\b|\r|\n|$)/i,
      },
    ],
  },
];
