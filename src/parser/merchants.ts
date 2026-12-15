export interface MerchantRule {
  pattern: RegExp;
  merchant: string;
  category: string;
}

export interface ResolvedMerchant {
  merchant: string;
  category: string;
}

/**
 * Unified list of merchant recognition rules.
 * To add a new merchant: simply add { pattern: /keyword|vpa/i, merchant: "Name", category: "slug" }.
 */
export const MERCHANT_RULES: MerchantRule[] = [
  // Pocket Money / Personal Allowance
  { pattern: /\bprerna\s+thakur\b/i, merchant: "Prerna Thakur", category: "pocket_money" },

  // 1. Food & Dining
  { pattern: /swiggy/i, merchant: "Swiggy", category: "dining" },
  { pattern: /zomato/i, merchant: "Zomato", category: "dining" },
  { pattern: /starbucks/i, merchant: "Starbucks", category: "dining" },
  { pattern: /mcdonald/i, merchant: "McDonald's", category: "dining" },
  { pattern: /domino/i, merchant: "Domino's", category: "dining" },
  { pattern: /pizza\s*hut/i, merchant: "Pizza Hut", category: "dining" },
  { pattern: /kfc/i, merchant: "KFC", category: "dining" },
  { pattern: /subway/i, merchant: "Subway", category: "dining" },
  { pattern: /burger\s*king/i, merchant: "Burger King", category: "dining" },
  { pattern: /haldiram/i, merchant: "Haldiram", category: "dining" },
  { pattern: /crush\s*corner/i, merchant: "Crush Corner", category: "dining" },
  { pattern: /samosa\s*party/i, merchant: "Samosa Party", category: "dining" },
  { pattern: /hottey\s*smokey/i, merchant: "Hottey Smokey", category: "dining" },
  { pattern: /dhaba/i, merchant: "Dhaba Square", category: "dining" },
  { pattern: /paytmqr63wqx9|chai\s*bhagaan/i, merchant: "Chai Bhagaan Cafe", category: "dining" },
  { pattern: /q855608779/i, merchant: "Momo Corner", category: "dining" },
  { pattern: /paytmqr63wr8x/i, merchant: "Golgappa Corner", category: "dining" },
  { pattern: /q524801717/i, merchant: "Kolkata Kathi Roll", category: "dining" },
  { pattern: /q321269231|udupi/i, merchant: "Sri Udupi Food Hub", category: "dining" },
  { pattern: /\*+6993@ybl|q832196993|\bjanarul\s+mollick\b|\bbengali\s*food\s*cafe\b/i, merchant: "Bengali Food Cafe", category: "dining" },
  { pattern: /\bhappy\s*hours\b/i, merchant: "Happy Hours", category: "dining" },
  { pattern: /cafe|restaurant|bakery|biryani/i, merchant: "Food & Dining", category: "dining" },

  // 2. Groceries & Quick Commerce
  { pattern: /instamart/i, merchant: "Instamart", category: "groceries" },
  { pattern: /blinkit|blink\s*commerce/i, merchant: "Blinkit", category: "groceries" },
  { pattern: /zepto/i, merchant: "Zepto", category: "groceries" },
  { pattern: /bigbasket/i, merchant: "BigBasket", category: "groceries" },
  { pattern: /dmart/i, merchant: "DMart", category: "groceries" },
  { pattern: /natures\s*basket/i, merchant: "Nature's Basket", category: "groceries" },
  { pattern: /country\s*delight/i, merchant: "Country Delight", category: "groceries" },
  { pattern: /carry\s*mart/i, merchant: "Carry Mart", category: "groceries" },
  { pattern: /first\s*club/i, merchant: "FirstClub", category: "groceries" },

  // 3. Clothing & Fashion
  { pattern: /lifestyle\s*internation|max\s*fashion|lifestyle/i, merchant: "Lifestyle / Max", category: "clothing" },
  { pattern: /myntra/i, merchant: "Myntra", category: "clothing" },
  { pattern: /ajio/i, merchant: "Ajio", category: "clothing" },
  { pattern: /firstcry/i, merchant: "FirstCry", category: "clothing" },
  { pattern: /zara/i, merchant: "Zara", category: "clothing" },
  { pattern: /h&m/i, merchant: "H&M", category: "clothing" },
  { pattern: /uniqlo/i, merchant: "Uniqlo", category: "clothing" },
  { pattern: /westside/i, merchant: "Westside", category: "clothing" },
  { pattern: /snitch/i, merchant: "Snitch", category: "clothing" },

  // 4. Shopping & General E-Commerce
  { pattern: /flipkart|fkrt/i, merchant: "Flipkart", category: "shopping" },
  { pattern: /amazon|amzn/i, merchant: "Amazon", category: "shopping" },
  { pattern: /croma/i, merchant: "Croma", category: "shopping" },
  { pattern: /reliance/i, merchant: "Reliance", category: "shopping" },
  { pattern: /tata\s*cliq/i, merchant: "Tata CLiQ", category: "shopping" },
  { pattern: /decathlon/i, merchant: "Decathlon", category: "shopping" },

  // 5. Personal Care & Beauty
  { pattern: /nykaa/i, merchant: "Nykaa", category: "personal_care" },
  { pattern: /urban\s*clap|urbanclap|urban\s*company|urbancompany/i, merchant: "Urban Company", category: "personal_care" },
  { pattern: /s1u0sbf|lakundinni/i, merchant: "Lakundinni Sumangala", category: "personal_care" },
  { pattern: /enrich|salon|spa|haircut/i, merchant: "Salon & Spa", category: "personal_care" },

  // 6. Bills & Utilities
  { pattern: /\blic\b|licnew/i, merchant: "LIC", category: "utilities" },
  { pattern: /axis\s*max\s*life/i, merchant: "Axis Max Life Insurance", category: "utilities" },
  { pattern: /nobrokerhood|nobroker\s*hood/i, merchant: "NoBrokerHood", category: "utilities" },
  { pattern: /tata\s*payments|tata\s*pay/i, merchant: "Tata Pay", category: "utilities" },
  { pattern: /bescom/i, merchant: "BESCOM", category: "utilities" },
  { pattern: /airtel/i, merchant: "Airtel", category: "utilities" },
  { pattern: /jio/i, merchant: "Jio", category: "utilities" },
  { pattern: /vodafone|\bvi\b/i, merchant: "Vi", category: "utilities" },
  { pattern: /act\s*fibernet/i, merchant: "ACT Fibernet", category: "utilities" },
  { pattern: /tatapower|tata\s*power/i, merchant: "Tata Power", category: "utilities" },
  { pattern: /billdesk/i, merchant: "BillDesk", category: "utilities" },

  // 7. Travel & Transit
  { pattern: /uber/i, merchant: "Uber", category: "travel" },
  { pattern: /ola|\bani\s*tech\b/i, merchant: "Ola", category: "travel" },
  { pattern: /rapido/i, merchant: "Rapido", category: "travel" },
  { pattern: /irctc|indian\s*railways?(?:\s*catering|\s*service)?/i, merchant: "IRCTC", category: "travel" },
  { pattern: /\byatra\b/i, merchant: "Yatra", category: "travel" },
  { pattern: /92g2@ybl|\bsuresh\s+kumar\s+yadav\b/i, merchant: "Suresh Kumar Yadav", category: "travel" },
  { pattern: /indigo/i, merchant: "IndiGo", category: "travel" },
  { pattern: /air\s*india/i, merchant: "Air India", category: "travel" },
  { pattern: /makemytrip/i, merchant: "MakeMyTrip", category: "travel" },
  { pattern: /cleartrip/i, merchant: "Cleartrip", category: "travel" },
  { pattern: /fastag|metro/i, merchant: "Transit & Toll", category: "travel" },

  // 7. Fuel
  { pattern: /petrol|fuel|hpcl|bpcl|iocl|shell/i, merchant: "Fuel", category: "fuel" },

  // 8. Health & Medical
  { pattern: /apollo/i, merchant: "Apollo Pharmacy", category: "healthcare" },
  { pattern: /sehat\s*hub/i, merchant: "SehatHub Pharmacy", category: "healthcare" },
  { pattern: /1mg/i, merchant: "1mg", category: "healthcare" },
  { pattern: /pharmeasy/i, merchant: "PharmEasy", category: "healthcare" },
  { pattern: /practo/i, merchant: "Practo", category: "healthcare" },
  { pattern: /medplus/i, merchant: "MedPlus", category: "healthcare" },

  // 9. Entertainment
  { pattern: /netflix/i, merchant: "Netflix", category: "entertainment" },
  { pattern: /spotify/i, merchant: "Spotify", category: "entertainment" },
  { pattern: /pvr|inox/i, merchant: "PVR INOX", category: "entertainment" },
  { pattern: /bookmyshow/i, merchant: "BookMyShow", category: "entertainment" },
  { pattern: /apple/i, merchant: "Apple", category: "entertainment" },
  { pattern: /hotstar/i, merchant: "Hotstar", category: "entertainment" },
  { pattern: /prime\s*video/i, merchant: "Prime Video", category: "entertainment" },

  // 10. Investments
  { pattern: /zerodha/i, merchant: "Zerodha", category: "investments" },
  { pattern: /groww/i, merchant: "Groww", category: "investments" },
  { pattern: /indmoney/i, merchant: "INDmoney", category: "investments" },

  // 11. Rent
  { pattern: /nobroker/i, merchant: "NoBroker", category: "rent" },
  { pattern: /elv\s*marvel\s*owner/i, merchant: "Rent (ELV Marvel Owner)", category: "rent" },

  // 12. Credit Card Bill
  { pattern: /cred/i, merchant: "CRED", category: "cc_bill" },
  { pattern: /cheq/i, merchant: "Cheq", category: "cc_bill" },

  // 13. Education
  { pattern: /coursera/i, merchant: "Coursera", category: "education" },
];

/**
 * Resolves merchant and category from the extracted raw merchant string.
 * Matches against MERCHANT_RULES; if unmapped, keeps raw merchant name and sets category to 'others'.
 */
export function resolveMerchant(rawMerchant: string | null): ResolvedMerchant {
  const raw = rawMerchant?.trim();
  if (!raw) {
    return { merchant: "Unknown", category: "others" };
  }

  const strippedUpi = raw.replace(/^upi[-:]\s*/i, "").trim() || raw;
  // When a bank alert masks a UPI VPA (e.g. "*************92g2@ybl (SURESH KUMAR YADAV)"), keep only the payee name.
  const maskedUpiMatch = strippedUpi.match(/^[*xX]{2,}[^\s@]*@[^\s(]+\s*\(([^)]+)\)$/);
  const name = maskedUpiMatch?.[1]?.trim() || strippedUpi;

  for (const rule of MERCHANT_RULES) {
    if (rule.pattern.test(name)) {
      return {
        merchant: rule.merchant,
        category: rule.category,
      };
    }
  }

  return {
    merchant: name,
    category: "others",
  };
}

