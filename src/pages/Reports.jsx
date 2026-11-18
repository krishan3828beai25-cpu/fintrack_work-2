import React, { useMemo } from "react";
import { FileText, PiggyBank, TrendingDown, TrendingUp } from "lucide-react";
import PageHeader from "../components/PageHeader";
import StatCard from "../components/StatCard";
import PanelHeader from "../components/PanelHeader";
import { IncomeExpenseChart, ExpenseCategoryChart, TransactionTypePieChart } from "../components/Charts";
import { useFinance } from "../context/FinanceContext";
import { calculateSummary, monthlyData, formatMoney } from "../utils/finance";

export default function Reports() {
  const { transactions, manualIncome } = useFinance();
  const year = new Date().getFullYear();

  const yearTransactions = useMemo(() => transactions.filter(t => new Date(t.date).getFullYear() === year), [transactions, year]);
  const summary = useMemo(() => calculateSummary(yearTransactions, manualIncome), [yearTransactions, manualIncome]);
  const chartData = useMemo(() => monthlyData(transactions, year, manualIncome), [transactions, year, manualIncome]);

  // Category breakdown of every transaction, not just expenses.
  const transactionCategoryData = useMemo(() => {
    const categories = {};
    transactions.forEach(t => {
      const category = t.category || "Other";
      categories[category] = (categories[category] || 0) + Number(t.amount || 0);
    });
    return Object.entries(categories)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [transactions]);

  const typeData = useMemo(() => [
    { name: "Income", value: summary.income },
    { name: "Expense", value: summary.expense }
  ].filter(item => item.value > 0), [summary]);

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle="Income/Credit is added and Expense/Debit is subtracted across your complete report."
      />

      <section className="cards">
        <StatCard title="Total Income" value={formatMoney(summary.income)} icon={<TrendingUp />} tone="income" />
        <StatCard title="Total Expense" value={formatMoney(summary.expense)} icon={<TrendingDown />} tone="expense" />
        <StatCard
          title={summary.saving >= 0 ? "Net Saving" : "Net Loss"}
          value={formatMoney(Math.abs(summary.saving))}
          icon={<PiggyBank />}
          tone={summary.saving >= 0 ? "saving" : "loss"}
        />
        <StatCard title="Total Transactions" value={yearTransactions.length} icon={<FileText />} tone="count" />
      </section>

      {!yearTransactions.length && !(Number(manualIncome) > 0) ? (
        <section className="panel report-empty-panel">
          <div className="empty">
            <h3>No transactions to report yet</h3>
            <p>Add Credit/Income or Debit/Expense transactions to update your totals and charts automatically.</p>
          </div>
        </section>
      ) : (
        <>
          <section className="grid-two">
            <div className="panel">
              <PanelHeader title="Income vs Expense" subtitle="Total income versus total expenses" />
              <TransactionTypePieChart data={typeData} />
            </div>

            <div className="panel">
              <PanelHeader title="All Transactions by Category" subtitle="Every saved transaction is included" />
              <ExpenseCategoryChart data={transactionCategoryData} />
            </div>
          </section>

          <section className="panel report-wide-panel">
            <PanelHeader title="Monthly Performance" subtitle={`Income/Credit and Expense/Debit totals for ${year}`} />
            <IncomeExpenseChart data={chartData} />
          </section>
        </>
      )}
    </>
  );
}
