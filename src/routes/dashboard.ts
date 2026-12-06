import type { Context } from "hono";
import type { Env } from "../types";
import {
  getTransactions,
  getAllCategories,
  type TransactionDetail,
} from "../services/transaction.service";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const MONTH_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

const INR_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
});

function formatINR(amt: number): string {
  return INR_FORMATTER.format(amt);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatCompactDate(rawDate: string | null): string {
  if (!rawDate) return "-";
  const match = rawDate.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}:\d{2})/);
  if (!match) return rawDate.substring(0, 16);
  const mon = MONTH_SHORT[parseInt(match[2], 10) - 1] || match[2];
  return `${match[3]} ${mon} · ${match[4]}`;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function aggregateMonthlyStats(transactions: TransactionDetail[]) {
  let totalDebit = 0;
  let totalCredit = 0;
  const categoryMap = new Map<
    string,
    { name: string; icon: string; count: number; totalAmount: number; txns: TransactionDetail[] }
  >();
  const merchantMap = new Map<
    string,
    { name: string; count: number; totalAmount: number; txns: TransactionDetail[] }
  >();

  for (const t of transactions) {
    const amt = t.amount ?? 0;
    if (t.type === "CREDIT") {
      totalCredit += amt;
      continue;
    }
    if (t.type !== "DEBIT") continue;

    totalDebit += amt;

    const catEntry = categoryMap.get(t.category);
    if (catEntry) {
      catEntry.count += 1;
      catEntry.totalAmount += amt;
      catEntry.txns.push(t);
    } else {
      categoryMap.set(t.category, {
        name: t.categoryName,
        icon: t.categoryIcon || "📦",
        count: 1,
        totalAmount: amt,
        txns: [t],
      });
    }

    const merchantEntry = merchantMap.get(t.merchant);
    if (merchantEntry) {
      merchantEntry.count += 1;
      merchantEntry.totalAmount += amt;
      merchantEntry.txns.push(t);
    } else {
      merchantMap.set(t.merchant, { name: t.merchant, count: 1, totalAmount: amt, txns: [t] });
    }
  }

  const categories = Array.from(categoryMap.values())
    .map((cat) => ({ ...cat, totalAmount: round2(cat.totalAmount) }))
    .sort((a, b) => b.totalAmount - a.totalAmount);

  const merchants = Array.from(merchantMap.values())
    .map((m) => ({ ...m, totalAmount: round2(m.totalAmount) }))
    .sort((a, b) => b.totalAmount - a.totalAmount);

  return {
    kpi: {
      totalCount: transactions.length,
      totalDebit: round2(totalDebit),
      totalCredit: round2(totalCredit),
    },
    categories,
    merchants,
  };
}

function renderDrillDownRows(txns: TransactionDetail[], showMerchant: boolean): string {
  if (txns.length === 0) {
    return `<p class="text-xs text-slate-500 py-1">No transactions.</p>`;
  }
  return txns
    .map((t) =>
      showMerchant
        ? `<div class="flex items-center justify-between gap-3 py-1 text-xs">
            <div class="min-w-0">
              <div class="text-slate-200 truncate">${escapeHtml(t.merchant)}</div>
              <div class="text-[11px] text-slate-500 font-mono">${formatCompactDate(t.transactionDate)}</div>
            </div>
            <span class="font-medium text-slate-200 whitespace-nowrap">${formatINR(t.amount || 0)}</span>
          </div>`
        : `<div class="flex items-center justify-between gap-3 py-1 text-xs">
            <span class="text-slate-400 font-mono whitespace-nowrap">${formatCompactDate(t.transactionDate)}</span>
            <span class="font-medium text-slate-200 whitespace-nowrap">${formatINR(t.amount || 0)}</span>
          </div>`
    )
    .join("");
}

const FAVICON_LINK = `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ctext y='.9em' font-size='90'%3E💳%3C/text%3E%3C/svg%3E">`;

export async function renderDashboardHtml(c: Context<{ Bindings: Env }>): Promise<Response> {
  const now = new Date();
  const selectedYear = c.req.query("year") || now.getFullYear().toString();
  const selectedMonth = (c.req.query("month") || (now.getMonth() + 1).toString()).padStart(2, "0");
  const monthPrefix = `${selectedYear}-${selectedMonth}`;
  const apiKey = c.req.query("apiKey") || "";

  try {
    // Fetch monthly transactions and categories in 2 D1 queries; compute KPIs and rollups in memory
    const [transactions, allCategories] = await Promise.all([
      getTransactions(c.env.DB, monthPrefix),
      getAllCategories(c.env.DB),
    ]);

    const { kpi, categories, merchants } = aggregateMonthlyStats(transactions);

    const monthOptions = MONTH_NAMES.map((name, i) => {
      const val = (i + 1).toString().padStart(2, "0");
      const sel = val === selectedMonth ? "selected" : "";
      return `<option value="${val}" ${sel}>${name}</option>`;
    }).join("");

    const yearNum = parseInt(selectedYear, 10);
    const years = [yearNum - 1, yearNum, yearNum + 1];
    const yearOptions = years.map((y) => {
      const sel = y.toString() === selectedYear ? "selected" : "";
      return `<option value="${y}" ${sel}>${y}</option>`;
    }).join("");

    const categoryRowsHtml = categories.length === 0
      ? `<p class="text-sm text-slate-400 py-4">No category spending recorded for this month.</p>`
      : categories.map((cat) => {
        const pct = Math.min(100, Math.round((cat.totalAmount / (kpi.totalDebit || 1)) * 100));

        return `
            <details class="group py-2.5 border-b border-slate-800 last:border-0">
              <summary class="cursor-pointer select-none list-none">
                <div class="flex items-center justify-between text-sm mb-1.5">
                  <span class="flex items-center gap-2 text-slate-200">
                    <span class="row-chevron inline-block text-[10px] text-slate-500 transition-transform duration-150">▶</span>
                    <span class="text-base">${cat.icon || "📦"}</span>
                    <span class="font-medium">${escapeHtml(cat.name)}</span>
                    <span class="text-xs text-slate-500">(${cat.count})</span>
                  </span>
                  <span class="flex items-center gap-2">
                    <span class="text-xs text-slate-400">${pct}%</span>
                    <span class="font-semibold text-slate-100">${formatINR(cat.totalAmount)}</span>
                  </span>
                </div>
                <div class="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                  <div class="bg-indigo-500 h-1.5 rounded-full" style="width: ${pct}%"></div>
                </div>
              </summary>
              <div class="mt-2.5 ml-4 pl-3 border-l border-slate-800 divide-y divide-slate-800/60">
                ${renderDrillDownRows(cat.txns, true)}
              </div>
            </details>
          `;
      }).join("");

    const merchantRowsHtml = merchants.length === 0
      ? `<p class="text-sm text-slate-400 py-4">No merchant transactions for this month.</p>`
      : merchants.map((m) => {
        return `
            <details class="group py-2 border-b border-slate-800 last:border-0">
              <summary class="cursor-pointer select-none list-none flex items-center justify-between gap-3 text-sm">
                <div class="flex items-center gap-2 min-w-0">
                  <span class="row-chevron inline-block text-[10px] text-slate-500 transition-transform duration-150">▶</span>
                  <span class="font-medium text-slate-200 truncate">${escapeHtml(m.name)}</span>
                  <span class="text-xs text-slate-500 whitespace-nowrap">(${m.count})</span>
                </div>
                <span class="font-semibold text-slate-100 whitespace-nowrap">${formatINR(m.totalAmount)}</span>
              </summary>
              <div class="mt-2 ml-4 pl-3 border-l border-slate-800 divide-y divide-slate-800/60">
                ${renderDrillDownRows(m.txns, false)}
              </div>
            </details>
          `;
      }).join("");

    const transactionRowsHtml = transactions.length === 0
      ? `<tr><td colspan="6" class="text-center py-8 text-slate-400">No transactions recorded for ${MONTH_NAMES[parseInt(selectedMonth, 10) - 1]} ${selectedYear}.</td></tr>`
      : transactions.map((t) => {
        const isDebit = t.type !== "CREDIT";
        const amtClass = isDebit ? "text-slate-100" : "text-emerald-400";
        const amtPrefix = isDebit ? "-" : "+";
        const dateStr = t.transactionDate ? t.transactionDate.replace("T", " ").substring(0, 16) : "-";
        const userBadge = t.sourceUser
          ? `<span class="px-2 py-0.5 rounded text-xs bg-slate-800 text-slate-300 font-mono">${t.sourceUser}</span>`
          : "";

        return `
            <tr class="border-b border-slate-800 hover:bg-slate-800/40 transition">
              <td class="py-3 px-4 text-xs text-slate-400 whitespace-nowrap font-mono">${dateStr}</td>
              <td class="py-3 px-4 text-sm font-medium text-slate-100">
                ${t.merchant}
                <div class="text-xs text-slate-500">${t.sender}</div>
              </td>
              <td class="py-3 px-4 text-xs whitespace-nowrap">
                <select
                  data-prev="${t.category}"
                  onchange="updateCategory('${t.id}', this)"
                  class="bg-slate-800/90 hover:bg-slate-700/80 text-slate-200 text-xs rounded-full px-2.5 py-1 border border-slate-700/80 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer transition appearance-none pr-6 font-medium"
                  style="background-image: url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2210%22%20height%3D%2210%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%2394a3b8%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpolyline%20points%3D%226%209%2012%2015%2018%209%22%3E%3C%2Fpolyline%3E%3C%2Fsvg%3E'); background-repeat: no-repeat; background-position: right 0.5rem center; background-size: 0.65rem;"
                >
                  ${allCategories.map(cat => `
                    <option value="${cat.id}" ${cat.id === t.category ? "selected" : ""}>
                      ${cat.icon || "📦"} ${cat.name}
                    </option>
                  `).join("")}
                </select>
              </td>
              <td class="py-3 px-4 text-xs text-slate-400 whitespace-nowrap">
                ${t.accountName || '<span class="text-slate-600">-</span>'}
              </td>
              <td class="py-3 px-4 text-xs text-center">${userBadge}</td>
              <td class="py-3 px-4 text-sm font-semibold text-right ${amtClass} whitespace-nowrap">
                ${amtPrefix}${formatINR(t.amount || 0)}
              </td>
            </tr>
          `;
      }).join("");

    const html = `<!DOCTYPE html>
<html lang="en" class="dark">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Expense Tracker</title>
  ${FAVICON_LINK}
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    details > summary::-webkit-details-marker { display: none; }
    details[open] .row-chevron { transform: rotate(90deg); }
    .custom-scroll { scrollbar-width: thin; scrollbar-color: #334155 transparent; }
  </style>
</head>
<body class="bg-slate-950 text-slate-100 min-h-screen">
  <!-- Top Navigation -->
  <header class="border-b border-slate-800 bg-slate-900/60 backdrop-blur sticky top-0 z-10">
    <div class="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-4">
      <div class="flex items-center gap-3">
        <span class="text-2xl">💳</span>
        <div>
          <h1 class="font-bold text-lg leading-tight text-white">Expense Tracker</h1>
          <p class="text-xs text-slate-400">Personal & Shared Finances</p>
        </div>
      </div>

      <!-- Month & Year Filter Form -->
      <form method="GET" action="/" class="flex items-center gap-2">
        ${apiKey ? `<input type="hidden" name="apiKey" value="${apiKey}" />` : ""}
        <select name="month" onchange="this.form.submit()" class="bg-slate-800 text-slate-200 text-sm rounded-lg px-3 py-1.5 border border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500">
          ${monthOptions}
        </select>
        <select name="year" onchange="this.form.submit()" class="bg-slate-800 text-slate-200 text-sm rounded-lg px-3 py-1.5 border border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500">
          ${yearOptions}
        </select>
      </form>

      <div class="flex items-center gap-3 text-xs">
        <a href="/health" class="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition">Health</a>
      </div>
    </div>
  </header>

  <main class="max-w-6xl mx-auto px-4 py-6 space-y-6">
    <!-- KPI Summary Cards -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div class="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <div class="text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">Total Spent (Debits)</div>
        <div class="text-2xl font-bold text-white">${formatINR(kpi.totalDebit)}</div>
        <div class="text-xs text-slate-500 mt-2">${kpi.totalCount} transactions recorded</div>
      </div>

      <div class="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <div class="text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">Total Received (Credits)</div>
        <div class="text-2xl font-bold text-emerald-400">${formatINR(kpi.totalCredit)}</div>
        <div class="text-xs text-slate-500 mt-2">Refunds & Cashback</div>
      </div>

      <div class="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <div class="text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">Active Month</div>
        <div class="text-2xl font-bold text-indigo-400">${MONTH_NAMES[parseInt(selectedMonth, 10) - 1]} ${selectedYear}</div>
        <div class="text-xs text-slate-500 mt-2">Instant edge calculation via D1</div>
      </div>
    </div>

    <!-- Category & Merchant Breakdowns -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <!-- Category Breakdown -->
      <div class="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col">
        <h2 class="text-base font-semibold text-white mb-3 flex items-center justify-between">
          <span>Spend by Category</span>
          <span class="text-xs text-slate-500 font-normal">${categories.length} categories</span>
        </h2>
        <div class="h-96 overflow-y-auto pr-2 custom-scroll">${categoryRowsHtml}</div>
      </div>

      <!-- Merchant Breakdown -->
      <div class="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col">
        <h2 class="text-base font-semibold text-white mb-3 flex items-center justify-between">
          <span>Spend by Merchant</span>
          <span class="text-xs text-slate-500 font-normal">${merchants.length} payees</span>
        </h2>
        <div class="h-96 overflow-y-auto pr-2 custom-scroll">${merchantRowsHtml}</div>
      </div>
    </div>

    <!-- Individual Transactions Feed -->
    <div class="bg-slate-900 border border-slate-800 rounded-xl p-5">
      <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
        <div>
          <h2 class="text-base font-semibold text-white">Individual Transactions</h2>
          <p class="text-xs text-slate-400">All parsed expenses for ${MONTH_NAMES[parseInt(selectedMonth, 10) - 1]} ${selectedYear}</p>
        </div>
        <input 
          type="text" 
          id="searchInput" 
          placeholder="Filter by merchant or category..." 
          class="bg-slate-800 border border-slate-700 text-xs text-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full sm:w-64"
          onkeyup="filterTable()"
        />
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left" id="txnTable">
          <thead>
            <tr class="border-b border-slate-800 text-xs font-semibold text-slate-400 uppercase tracking-wider">
              <th class="py-3 px-4">Date</th>
              <th class="py-3 px-4">Merchant / Sender</th>
              <th class="py-3 px-4">Category</th>
              <th class="py-3 px-4">Account / Card</th>
              <th class="py-3 px-4 text-center">User</th>
              <th class="py-3 px-4 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${transactionRowsHtml}
          </tbody>
        </table>
      </div>
    </div>
  </main>

  <script>
    function filterTable() {
      const q = document.getElementById('searchInput').value.toLowerCase();
      const rows = document.querySelectorAll('#txnTable tbody tr');
      rows.forEach(r => {
        const text = r.innerText.toLowerCase();
        r.style.display = text.includes(q) ? '' : 'none';
      });
    }

    async function updateCategory(id, selectEl) {
      const originalValue = selectEl.getAttribute('data-prev') || selectEl.value;
      const newCategory = selectEl.value;
      if (newCategory === originalValue) return;

      selectEl.disabled = true;
      selectEl.style.opacity = '0.5';
      try {
        const res = await fetch('/transactions/' + id, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ category: newCategory })
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(data.error || ('HTTP ' + res.status));
        }
        selectEl.setAttribute('data-prev', newCategory);
        // Refresh page briefly or show visual confirmation
        selectEl.classList.add('ring-2', 'ring-emerald-500');
        setTimeout(() => {
          selectEl.classList.remove('ring-2', 'ring-emerald-500');
        }, 1200);
      } catch (err) {
        alert('Failed to update category: ' + (err.message || err));
        selectEl.value = originalValue;
      } finally {
        selectEl.disabled = false;
        selectEl.style.opacity = '1';
      }
    }
  </script>
</body>
</html>`;

    return c.html(html);
  } catch (error) {
    return c.html(`
      <div style="font-family: sans-serif; padding: 2rem; background: #0f172a; color: #f87171; min-height: 100vh;">
        <h2>Failed to load dashboard</h2>
        <p>${error instanceof Error ? error.message : "Unknown error"}</p>
      </div>
    `, 500);
  }
}

/**
 * Renders a clean access-denied view matching the dashboard dark theme.
 */
export function renderAccessDeniedHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Access Denied - Expense Tracker</title>
  ${FAVICON_LINK}
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-slate-950 text-slate-100 min-h-screen flex items-center justify-center p-4">
  <div class="bg-slate-900 border border-slate-800 rounded-2xl p-8 max-w-sm w-full text-center shadow-2xl">
    <div class="text-4xl mb-4">🔒</div>
    <h1 class="text-xl font-bold text-white mb-2">Access Denied</h1>
    <p class="text-xs text-slate-400 leading-relaxed">
      Please provide a valid <code class="text-indigo-400 bg-slate-800 px-1.5 py-0.5 rounded font-mono">apiKey</code> in your bookmark or URL to view the dashboard.
    </p>
  </div>
</body>
</html>`;
}

