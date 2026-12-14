import React, { useCallback, useMemo, useState } from "react";
import { CalendarDays, PiggyBank, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import PageHeader from "../components/PageHeader";
import StatCard from "../components/StatCard";
import PanelHeader from "../components/PanelHeader";
import TransactionList from "../components/TransactionList";
import TransactionForm from "../components/TransactionForm";
import { IncomeExpenseChart, SavingLossChart } from "../components/Charts";
import { useFinance } from "../context/FinanceContext";
import { calculateSummary, monthlyData, monthKey, formatMoney } from "../utils/finance";

export default function Dashboard() {
  const { transactions, manualIncome, setManualIncome, addTransaction, deleteTransaction } = useFinance();
  const [showForm, setShowForm] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState("all");
  const [incomeInput, setIncomeInput] = useState(manualIncome || "");
  const [incomeError, setIncomeError] = useState("");

  const year = new Date().getFullYear();

  const chartData = useMemo(() => monthlyData(transactions, year, manualIncome), [transactions, year, manualIncome]);

  const visible = useMemo(() => {
    let list = transactions.filter(t => new Date(t.date).getFullYear() === year);
    if (selectedMonth !== "all") {
      list = list.filter(t => monthKey(t.date) === selectedMonth);
    }
    return list.sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, selectedMonth, year]);

  const visibleSummary = useMemo(
    () => calculateSummary(visible, selectedMonth === "all" ? manualIncome : 0),
    [visible, selectedMonth, manualIncome]
  );
  const expenseTotal = visibleSummary.expense;
  const totalIncome = visibleSummary.income;
  const saving = visibleSummary.saving;

  const recentTransactions = useMemo(() => visible.slice(0, 8), [visible]);
  const activeMonths = useMemo(() => chartData.filter(m => m.income || m.expense), [chartData]);

  const openForm = useCallback(() => setShowForm(true), []);
  const closeForm = useCallback(() => setShowForm(false), []);

  const saveIncome = useCallback(e => {
    e.preventDefault();
    const value = Number(incomeInput);
    if (incomeInput === "" || value < 0 || Number.isNaN(value)) {
      setIncomeError("Please enter a valid non-negative income amount.");
      return;
    }
    setIncomeError("");
    setManualIncome(value);
  }, [incomeInput, setManualIncome]);

  return (
    <>
      <PageHeader title="Dashboard" onAdd={openForm} />

      <div className="income-control panel">
        <div className="income-control-copy">
          <div className="income-icon"><Wallet /></div>
          <div>
            <h3>Set Your Total Income</h3>
            <p>Enter your starting income manually. Every Credit/Income transaction is added to it, and every Debit/Expense transaction is subtracted.</p>
          </div>
        </div>
        <form className="income-form" onSubmit={saveIncome} noValidate>
          <span>₹</span>
          <input
            type="number"
            min="0"
            value={incomeInput}
            onChange={e => { setIncomeError(""); setIncomeInput(e.target.value); }}
            placeholder="e.g. 30000"
            aria-label="Total income"
          />
          <button type="submit" className="submit-btn income-btn">Save Income</button>
        </form>
      </div>
      {incomeError && <p className="form-error" role="alert" style={{ color: "#dc2626", fontSize: "13px", margin: "4px 0 12px" }}>{incomeError}</p>}

      <div className="page-filter">
        <span>Current year</span>
        <select aria-label="Filter by month" value={selectedMonth} onChange={e => setSelectedMonth(e.target.value)}>
          <option value="all">All months</option>
          {activeMonths.map(m => (
            <option key={m.key} value={m.key}>
              {new Date(`${m.key}-01`).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
            </option>
          ))}
        </select>
      </div>

      <section className="cards">
        <StatCard title="Total Income" value={formatMoney(totalIncome)} icon={<TrendingUp />} tone="income" />
        <StatCard title="Total Expense" value={formatMoney(expenseTotal)} icon={<TrendingDown />} tone="expense" />
        <StatCard title={saving >= 0 ? "Savings" : "Loss"} value={formatMoney(Math.abs(saving))} icon={<PiggyBank />} tone={saving >= 0 ? "saving" : "loss"} />
        <StatCard title="Transactions" value={visible.length} icon={<CalendarDays />} tone="count" />
      </section>

      <p className="dashboard-note">
        Savings = Total Income + Credits − Total Expenses. Income/Credit transactions increase your balance and Expense/Debit transactions reduce it everywhere.
      </p>

      <section className="grid-two">
        <div className="panel">
          <PanelHeader title="Income vs Expense" subtitle={`Monthly transaction view for ${year}`} />
          <IncomeExpenseChart data={chartData} />
        </div>

        <div className="panel">
          <PanelHeader title="Saving / Loss Trend" subtitle="Based on recorded transactions" />
          <SavingLossChart data={chartData} />
        </div>
      </section>

      <section className="panel transaction-panel">
        <PanelHeader
          title="Recent Transactions"
          subtitle={`${visible.length} records • Add expenses to update your balance`}
        />
        {visible.length > 0 ? (
          <TransactionList transactions={recentTransactions} onDelete={deleteTransaction} />
        ) : (
          <div className="empty-state">
            <h3>No transactions yet</h3>
            <p>Add an expense using “Add Transaction”. The expense will automatically reduce your available savings.</p>
          </div>
        )}
      </section>

      {showForm && (
        <TransactionForm
          onClose={closeForm}
          onAdd={addTransaction}
          source="Dashboard"
        />
      )}
    </>
  );
}
