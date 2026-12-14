import type { Context } from "hono";
import type { Env } from "../types";
import {
  getMonthlyDashboardData,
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

function formatINR(amt: number): string {
  const val = Number.isFinite(amt) ? amt : 0;
  const [intPart, decPart] = Math.abs(val).toFixed(2).split(".");
  let grouped = intPart;
  if (intPart.length > 3) {
    const last3 = intPart.slice(-3);
    const rest = intPart.slice(0, -3);
    let prefix = "";
    for (let i = rest.length; i > 0; i -= 2) {
      const start = Math.max(0, i - 2);
      prefix = (start > 0 ? "," : "") + rest.slice(start, i) + prefix;
    }
    grouped = `${prefix},${last3}`;
  }
  const sign = val < 0 && (intPart !== "0" || decPart !== "00") ? "-₹" : "₹";
  return `${sign}${grouped}.${decPart}`;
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
  const rawYear = parseInt(c.req.query("year") || "", 10);
  const rawMonth = parseInt(c.req.query("month") || "", 10);
  const yearInt = Number.isInteger(rawYear) && rawYear >= 2000 && rawYear <= 2100 ? rawYear : now.getFullYear();
  const monthInt = Number.isInteger(rawMonth) && rawMonth >= 1 && rawMonth <= 12 ? rawMonth : now.getMonth() + 1;
  const selectedYear = yearInt.toString();
  const selectedMonth = String(monthInt).padStart(2, "0");
  const apiKey = c.req.query("apiKey") || "";

  try {
    const { transactions, allCategories, kpi, categories, merchants } = await getMonthlyDashboardData(
      c.env.DB,
      yearInt,
      monthInt
    );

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

    const categoryOptionsHtml = allCategories
      .map((cat) => `<option value="${cat.id}">${cat.icon || "📦"} ${escapeHtml(cat.name)}</option>`)
      .join("");

    const transactionRowsHtml = transactions.length === 0
      ? `<tr><td colspan="7" class="text-center py-8 text-slate-400">No transactions recorded for ${MONTH_NAMES[parseInt(selectedMonth, 10) - 1]} ${selectedYear}.</td></tr>`
      : transactions.map((t) => {
        const isDebit = t.type !== "CREDIT";
        const amtClass = isDebit ? "text-slate-100" : "text-emerald-400";
        const amtPrefix = isDebit ? "-" : "+";
        const dateStr = t.transactionDate ? t.transactionDate.replace("T", " ").substring(0, 16) : "-";
        const userBadge = t.sourceUser
          ? `<span class="px-2 py-0.5 rounded text-xs bg-slate-800 text-slate-300 font-mono">${escapeHtml(t.sourceUser)}</span>`
          : "";
        const rowClass = t.exclude ? "opacity-50" : "";
        const strikeClass = t.exclude ? "line-through" : "";

        return `
            <tr class="border-b border-slate-800 hover:bg-slate-800/40 transition ${rowClass}">
              <td class="py-3 px-4 text-xs text-slate-400 whitespace-nowrap font-mono">${dateStr}</td>
              <td class="py-3 px-4 text-sm font-medium text-slate-100">
                ${escapeHtml(t.merchant)}
                <div class="text-xs text-slate-500">${escapeHtml(t.sender)}</div>
              </td>
              <td class="py-3 px-4 text-xs whitespace-nowrap">
                <select
                  data-prev="${t.category}"
                  onfocus="hydrateCatSelect(this)"
                  onpointerdown="hydrateCatSelect(this)"
                  onchange="updateCategory('${t.id}', this)"
                  class="cat-select bg-slate-800/90 hover:bg-slate-700/80 text-slate-200 text-xs rounded-full px-2.5 py-1 border border-slate-700/80 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer transition appearance-none pr-6 font-medium"
                >
                  <option value="${t.category}" selected>${t.categoryIcon || "📦"} ${escapeHtml(t.categoryName)}</option>
                </select>
              </td>
              <td class="py-3 px-4 text-xs text-slate-400 whitespace-nowrap">
                ${t.accountName || '<span class="text-slate-600">-</span>'}
              </td>
              <td class="py-3 px-4 text-xs text-center">${userBadge}</td>
              <td class="py-3 px-4 text-center">
                <input
                  type="checkbox"
                  ${t.exclude ? "checked" : ""}
                  onchange="toggleExclude('${t.id}', this)"
                  aria-label="Exclude transaction"
                  class="h-4 w-4 rounded border-slate-600 bg-slate-800 accent-indigo-500 cursor-pointer"
                />
              </td>
              <td class="py-3 px-4 text-sm font-semibold text-right ${amtClass} ${strikeClass} whitespace-nowrap">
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
    .cat-select {
      width: 12rem;
      overflow: hidden;
      text-overflow: ellipsis;
      background-image: url("data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2210%22%20height%3D%2210%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%2394a3b8%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpolyline%20points%3D%226%209%2012%2015%2018%209%22%3E%3C%2Fpolyline%3E%3C%2Fsvg%3E");
      background-repeat: no-repeat;
      background-position: right 0.5rem center;
      background-size: 0.65rem;
    }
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
    <div class="grid grid-cols-12 gap-3 sm:gap-4">
      <div class="col-span-7 sm:col-span-8 bg-slate-900 border border-slate-800 rounded-xl p-3.5 sm:p-5">
        <div class="text-[11px] sm:text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">Total Spent</div>
        <div class="text-lg sm:text-2xl font-bold text-white truncate">${formatINR(kpi.totalDebit)}</div>
        <div class="text-[11px] sm:text-xs text-slate-500 mt-1 sm:mt-2">${kpi.totalCount} txns recorded</div>
      </div>

      <div class="col-span-5 sm:col-span-4 bg-slate-900 border border-slate-800 rounded-xl p-3.5 sm:p-5">
        <div class="text-[11px] sm:text-xs font-medium text-slate-400 uppercase tracking-wider mb-1">Credits</div>
        <div class="text-base sm:text-2xl font-bold text-emerald-400 truncate">${formatINR(kpi.totalCredit)}</div>
        <div class="text-[11px] sm:text-xs text-slate-500 mt-1 sm:mt-2">Refunds</div>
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
        <div class="flex items-center gap-2 w-full sm:w-auto">
          <button
            id="refreshTotalsBtn"
            type="button"
            onclick="window.location.reload()"
            class="hidden px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium whitespace-nowrap transition"
          >↻ Refresh totals</button>
          <input 
            type="text" 
            id="searchInput" 
            placeholder="Filter by merchant or category..." 
            class="bg-slate-800 border border-slate-700 text-xs text-slate-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 w-full sm:w-64"
            onkeyup="filterTable()"
          />
        </div>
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
              <th class="py-3 px-4 text-center">Exclude</th>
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

  <template id="catOptions">${categoryOptionsHtml}</template>
  <script>
    function hydrateCatSelect(el) {
      if (el.dataset.hydrated) return;
      const val = el.value;
      el.innerHTML = document.getElementById('catOptions').innerHTML;
      el.value = val;
      el.dataset.hydrated = '1';
    }

    function filterTable() {
      const q = document.getElementById('searchInput').value.toLowerCase();
      const rows = document.querySelectorAll('#txnTable tbody tr');
      rows.forEach(r => {
        const sel = r.querySelector('select');
        const catText = sel && sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex].text : '';
        const cells = r.cells;
        const rowText = cells.length >= 2
          ? (cells[0].innerText + ' ' + cells[1].innerText + ' ' + catText + ' ' + (cells[3]?.innerText || '')).toLowerCase()
          : r.innerText.toLowerCase();
        r.style.display = rowText.includes(q) ? '' : 'none';
      });
    }

    async function patchTransaction(id, payload) {
      const res = await fetch('/transactions/' + id, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || ('HTTP ' + res.status));
      }
      document.getElementById('refreshTotalsBtn')?.classList.remove('hidden');
    }

    async function updateCategory(id, selectEl) {
      const originalValue = selectEl.getAttribute('data-prev') || selectEl.value;
      const newCategory = selectEl.value;
      if (newCategory === originalValue) return;

      selectEl.disabled = true;
      selectEl.style.opacity = '0.5';
      try {
        await patchTransaction(id, { category: newCategory });
        selectEl.setAttribute('data-prev', newCategory);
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

    async function toggleExclude(id, checkboxEl) {
      const excluded = checkboxEl.checked;
      const row = checkboxEl.closest('tr');
      const amtCell = row?.cells?.[row.cells.length - 1];
      checkboxEl.disabled = true;
      try {
        await patchTransaction(id, { exclude: excluded });
        row?.classList.toggle('opacity-50', excluded);
        amtCell?.classList.toggle('line-through', excluded);
      } catch (err) {
        alert('Failed to update exclude flag: ' + (err.message || err));
        checkboxEl.checked = !excluded;
      } finally {
        checkboxEl.disabled = false;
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

