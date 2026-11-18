import React from "react";
import { PiggyBank, Target } from "lucide-react";import PageHeader from "../components/PageHeader";
import { useFinance } from "../context/FinanceContext";
import { calculateSummary, formatMoney } from "../utils/finance";

export default function BudgetGoals() {
  const { transactions, manualIncome, budget, goal, setBudget, setGoal } = useFinance();
  const summary = calculateSummary(transactions, manualIncome);

  const budgetPercent = budget ? Math.min(100, Math.round(summary.expense / budget * 100)) : 0;
  const saved = Math.max(0, summary.saving);
  const goalPercent = goal ? Math.min(100, Math.round(saved / goal * 100)) : 0;

  return (
    <>
      <PageHeader title="Budget & Goals" />

      <div className="budget-grid">
        <section className="panel budget-card">
          <div className="big-icon"><Target /></div>
          <h2>Expense Budget</h2>
          <p>Set your spending limit and monitor your expenses.</p>

          <label>Monthly Budget (₹)
            <input type="number" value={budget} onChange={e => setBudget(Number(e.target.value))} />
          </label>

          <div className="progress-label">
            <span>{formatMoney(summary.expense)} spent</span>
            <strong>{budgetPercent}%</strong>
          </div>

          <div className="large-progress">
            <span style={{ width: `${budgetPercent}%` }} />
          </div>

          <p className={budgetPercent >= 100 ? "danger" : "muted"}>
            {budgetPercent >= 100 ? "Budget limit reached." : `${formatMoney(budget - summary.expense)} remaining.`}
          </p>
        </section>

        <section className="panel budget-card">
          <div className="big-icon green"><PiggyBank /></div>
          <h2>Savings Goal</h2>
          <p>Set a target for your savings.</p>

          <label>Savings Goal (₹)
            <input type="number" value={goal} onChange={e => setGoal(Number(e.target.value))} />
          </label>

          <div className="progress-label">
            <span>{formatMoney(saved)} saved</span>
            <strong>{goalPercent}%</strong>
          </div>

          <div className="large-progress greenbar">
            <span style={{ width: `${goalPercent}%` }} />
          </div>

          <p className="muted">{formatMoney(Math.max(0, goal - saved))} left to reach goal.</p>
        </section>
      </div>
    </>
  );
}