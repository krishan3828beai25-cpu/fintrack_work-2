export function formatMoney(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(Number(value) || 0);
}

export function monthKey(date) {
  return date.slice(0, 7);
}

// Treat income/credit as money coming in and expense/debit as money going out.
export function isIncomeTransaction(transaction) {
  return ["income", "credit"].includes(String(transaction.type || "").toLowerCase());
}

export function isExpenseTransaction(transaction) {
  return ["expense", "debit"].includes(String(transaction.type || "").toLowerCase());
}

export function calculateSummary(transactions, baseIncome = 0) {
  const transactionIncome = transactions
    .filter(isIncomeTransaction)
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const expense = transactions
    .filter(isExpenseTransaction)
    .reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const income = (Number(baseIncome) || 0) + transactionIncome;
  return { income, transactionIncome, expense, saving: income - expense };
}

export function monthlyData(transactions, year = new Date().getFullYear(), baseIncome = 0) {
  const data = Array.from({ length: 12 }, (_, i) => ({
    key: `${year}-${String(i + 1).padStart(2, "0")}`,
    month: new Date(year, i, 1).toLocaleDateString("en-IN", { month: "short" }),
    income: 0,
    expense: 0,
    saving: 0
  }));

  transactions
    .filter(t => new Date(t.date).getFullYear() === year)
    .forEach(t => {
      const item = data.find(m => m.key === monthKey(t.date));
      if (!item) return;
      if (isIncomeTransaction(t)) item.income += Number(t.amount || 0);
      else if (isExpenseTransaction(t)) item.expense += Number(t.amount || 0);
    });

  // Manual/base income is included in the current month so all charts and
  // month calculations reconcile with the Total Income shown on the dashboard.
  if ((Number(baseIncome) || 0) > 0 && year === new Date().getFullYear()) {
    const currentKey = new Date().toISOString().slice(0, 7);
    const current = data.find(m => m.key === currentKey);
    if (current) current.income += Number(baseIncome) || 0;
  }

  data.forEach(m => m.saving = m.income - m.expense);
  return data;
}
