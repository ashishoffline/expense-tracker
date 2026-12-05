import type { BankTemplateGroup } from "./index";

/**
 * SMS-only bank templates (used by POST /capture).
 * Can be retired or removed independently once banks migrate to email alerts.
 */
export const SMS_REGISTRY: BankTemplateGroup[] = [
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
      {
        name: "HDFC UPI Sent",
        type: "DEBIT",
        method: "UPI",
        regex: /^(?:UPI\s+Mandate:\s*\n+)?Sent\s+Rs\.?\s*(?<amount>[\d,.]+)\s*\n+[fF]rom\s+HDFC\s+Bank\s+A\/[cC]\s+[*xX]?(?<last4>\d{4})\s*\n+To\s+(?<merchant>[^\r\n]+)\s*\n+(?:On\s+)?(?<date>\d{2}\/\d{2}\/\d{2,4})/im,
      },
      {
        name: "HDFC Card Spend",
        type: "DEBIT",
        method: "CARD",
        regex: /^Spent\s+Rs\.?\s*(?<amount>[\d,.]+)\s+on\s+HDFC\s+Bank\s+Card\s+(?<last4>\d{4})\s+at\s+(?<merchant>.+?)\s+on\s+(?<date>\d{4}-\d{2}-\d{2}:\d{2}:\d{2}:\d{2}|\d{2}-[A-Za-z]{3}-\d{2}(?:\s+at\s+\d{2}:\d{2}:\d{2})?)/i,
      },
      {
        name: "HDFC RuPay Card on UPI",
        type: "DEBIT",
        method: "UPI",
        regex: /^Txn\s+Rs\.?\s*(?<amount>[\d,.]+)\s*\n+On\s+HDFC\s+Bank\s+Card\s+(?<last4>\d{4})\s*\n+At\s+(?<merchant>[^\r\n]+)\s*\n+by\s+UPI\s+[\w]+\s*\n+On\s+(?<date>\d{2}-\d{2})/im,
      },
      {
        name: "HDFC Refund",
        type: "CREDIT",
        method: "CARD",
        regex: /^Refund\s+of\s+Rs\.?\s*(?<amount>[\d,.]+)\s+credited\s+to\s+your\s+HDFC\s+Bank\s+Card\s+(?<last4>\d{4})\s+from\s+(?<merchant>.+?)\s+on\s+(?<date>\d{2}-[A-Za-z]{3}-\d{2}(?:\s+at\s+\d{2}:\d{2}:\d{2})?)/i,
      },
      {
        name: "HDFC Merchant Refund",
        type: "CREDIT",
        method: "CARD",
        regex: /^Alert!\s+Rs\.?\s*(?<amount>[\d,.]+)\s+refunded\s+by\s+(?<merchant>.+?)\s+on\s+(?<date>\d{2}\/[A-Za-z]{3}\/\d{4})\s+&\s+adjusted\s+against\s+HDFC\s+Bank\s+Credit\s+Card\s+(?<last4>\d{4})/i,
      },
      {
        name: "HDFC SmartPay Bill Paid",
        type: "DEBIT",
        method: "CARD",
        regex: /^Bill\s+Paid:\s*(?<merchant>.+?)(?:\s+Bill(?:\s+[\w\d]+)?)?\s+of\s+Rs\.?\s*(?<amount>[\d,.]+)\s+paid\s+on\s+(?<date>\d{2}-[A-Za-z]{3}-\d{2,4})\s+from\s+HDFC\s+Bank\s+Credit\s+Card\s+[xX*]+(?<last4>\d{4})/i,
      },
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
      {
        name: "SBI Credit Card E-Mandate",
        type: "DEBIT",
        method: "CARD",
        regex: /^Transaction\s+Successful!\s*Rs\.?\s*(?<amount>[\d,.]+)\s+has\s+been\s+debited\s+to\s+your\s+SBI\s+Credit\s+Card\s+[xX*]+(?<last4>\d{4})\s+against\s+recurring\s+e-mandate[\s\S]*?Merchant:\s*(?<merchant>.+?)\s+(?:SiHub\s+ID|Trxn\.?\s*Ref|Date:)[\s\S]*?Date:\s*(?<date>\d{2}-[A-Za-z]{3}-\d{4}\.?\s+Time:\s*\d{2}:\d{2}:\d{2})/i,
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
      {
        name: "Axis Bank Card Inline Spend",
        type: "DEBIT",
        method: "CARD",
        regex: /^Spent\s+INR\s+(?<amount>[\d,.]+)\s+using\s+Axis\s+Bank\s+(?:Credit\s+)?Card\s+no\.\s+[xX*]+(?<last4>\d{4})\s+on\s+(?<date>\d{2}-\d{2}-\d{2}(?:\s+\d{2}:\d{2}:\d{2}(?:\s+IST)?)?)\s+at\s+(?<merchant>[^.\r\n]+?)\.\s*\n*Avl\s+limit/im,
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

  // INDUSIND BANK
  {
    bank: "INDUSIND",
    senderMatch: /INDUS/i,
    templates: [
      {
        name: "IndusInd Credit Card Spend",
        type: "DEBIT",
        method: "CARD",
        regex: /^(?:INR|Rs\.?)\s*(?<amount>[\d,.]+)\s+spent\s+on\s+IndusInd\s+(?:Bank\s+)?(?:Credit\s+)?Card\s+[xX*]+(?<last4>\d{4})\s+on\s+(?<date>\d{2}-\d{2}-\d{4}\s+\d{1,2}:\d{2}:\d{2}\s*(?:am|pm))\s+at\s+(?<merchant>.+?)\.\s+Avl\s+(?:Lmt|Limit)/i,
      },
    ],
  },
];
