import {
  formatMoney,
  isIncomeTransaction,
  isExpenseTransaction,
  calculateSummary,
  monthlyData,
  monthKey,
} from "../utils/finance";

describe("finance utilities", () => {
  test("formatMoney formats INR currency without decimals and handles falsy values", () => {
    expect(formatMoney(5000)).toBe("₹5,000");
    expect(formatMoney(0)).toBe("₹0");
    expect(formatMoney(null)).toBe("₹0");
    expect(formatMoney(undefined)).toBe("₹0");
  });

  test("monthKey extracts YYYY-MM from ISO date string", () => {
    expect(monthKey("2026-04-15")).toBe("2026-04");
  });

  test("isIncomeTransaction and isExpenseTransaction classify types case-insensitively", () => {
    expect(isIncomeTransaction({ type: "income" })).toBe(true);
    expect(isIncomeTransaction({ type: "Credit" })).toBe(true);
    expect(isIncomeTransaction({ type: "expense" })).toBe(false);

    expect(isExpenseTransaction({ type: "expense" })).toBe(true);
    expect(isExpenseTransaction({ type: "DEBIT" })).toBe(true);
    expect(isExpenseTransaction({ type: "income" })).toBe(false);
  });

  test("calculateSummary computes income, expense, and net saving", () => {
    const transactions = [
      { type: "income", amount: 5000 },
      { type: "credit", amount: 2000 },
      { type: "expense", amount: 3000 },
      { type: "debit", amount: 500 },
    ];
    const summary = calculateSummary(transactions, 10000);
    expect(summary).toEqual({
      income: 17000,
      transactionIncome: 7000,
      expense: 3500,
      saving: 13500,
    });
  });

  test("calculateSummary handles empty transactions and negative saving (loss)", () => {
    expect(calculateSummary([], 0)).toEqual({
      income: 0,
      transactionIncome: 0,
      expense: 0,
      saving: 0,
    });

    const lossSummary = calculateSummary([{ type: "expense", amount: 1500 }], 500);
    expect(lossSummary.saving).toBe(-1000);
  });

  test("monthlyData aggregates transactions across 12 months for the given year", () => {
    const year = new Date().getFullYear();
    const transactions = [
      { date: `${year}-01-10`, type: "income", amount: 12000 },
      { date: `${year}-01-15`, type: "expense", amount: 4000 },
      { date: `${year - 1}-01-15`, type: "expense", amount: 9999 },
    ];
    const result = monthlyData(transactions, year, 0);
    expect(result).toHaveLength(12);
    expect(result[0].income).toBe(12000);
    expect(result[0].expense).toBe(4000);
    expect(result[0].saving).toBe(8000);
  });
});
