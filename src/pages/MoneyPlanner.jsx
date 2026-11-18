import React, { useMemo, useState } from "react";
import { CalendarDays, GraduationCap, PiggyBank, ShieldCheck, Sparkles, Target, Wallet, TrendingUp } from "lucide-react";
import { useFinance } from "../context/FinanceContext";

const CURRENCY = "₹";

const categories = [
  ["Food", 25],
  ["Travel", 10],
  ["Education", 15],
  ["Personal", 10],
  ["Entertainment", 10],
  ["Emergency", 10],
  ["Savings", 20],
];

const money = n => `${CURRENCY}${Math.max(0, Number(n) || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

function daysBetween(start, end) {
  const a = new Date(`${start}T00:00:00`);
  const b = new Date(`${end}T00:00:00`);
  return Math.max(1, Math.ceil((b - a) / 86400000) + 1);
}

export default function MoneyPlanner() { //create moneyplaner react component
  const { planner, setPlanner, transactions } = useFinance();
  const today = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({
    mode: planner.mode || "student",//Use planner.mode if it exists; otherwise use "student".
    amount: planner.amount || 10000,//Use the previously saved amount. If there isn't one, start with 10000
    start: planner.start || today,
    end: planner.end || new Date(Date.now() + 29 * 86400000).toISOString().slice(0, 10),
    savingsPercent: planner.savingsPercent ?? 20,
    futureGoal: planner.futureGoal || "Laptop / education",
    futureTarget: planner.futureTarget || 30000,
    savedMoney: planner.savedMoney ?? 0,
  });

  const update = (key, value) => setForm(f => ({ ...f, [key]: value }));

  const plan = useMemo(() => {
    const amount = Number(form.amount) || 0;
    const savePercent = Math.min(80, Math.max(0, Number(form.savingsPercent) || 0));
    const saving = amount * savePercent / 100;
    const spendable = Math.max(0, amount - saving);
    const days = daysBetween(form.start, form.end);
    const weekly = spendable / Math.max(1, days / 7);
    const daily = spendable / days;
    const futureTarget = Number(form.futureTarget) || 0;
    const savedMoney = Math.max(0, Number(form.savedMoney) || 0);
    const goalGap = Math.max(0, futureTarget - savedMoney);
    const goalProgress = futureTarget > 0 ? Math.min(100, (savedMoney / futureTarget) * 100) : 0;
    return {
      amount, savePercent, saving, spendable, days, daily, weekly, futureTarget, savedMoney, goalGap, goalProgress,
      monthsToGoal: saving > 0 ? goalGap / saving : Infinity
    };
  }, [form]);

  const categoryRows = useMemo(() => {
    const base = categories.filter(([name]) => name !== "Savings");
    const total = base.reduce((sum, [, pct]) => sum + pct, 0);
    return base.map(([name, pct]) => {
      const budget = plan.spendable * pct / total;
      const spent = transactions
        .filter(t => t.type === "expense" && t.category === name && t.date >= form.start && t.date <= form.end)
        .reduce((sum, t) => sum + Number(t.amount || 0), 0);
      const percentUsed = budget > 0 ? (spent / budget) * 100 : 0;
      let status = "safe";
      if (spent > budget) status = "exceeded";
      else if (spent >= budget) status = "reached";
      else if (percentUsed >= 80) status = "warning";
      return { name, budget, spent, percentUsed, status, remaining: Math.max(0, budget - spent), exceededBy: Math.max(0, spent - budget) };
    });
  }, [plan.spendable, transactions, form.start, form.end]);

  const budgetWarnings = useMemo(() => categoryRows.filter(row => row.status !== "safe"), [categoryRows]);

  const savePlan = () => {
    setPlanner({ ...form, amount: Number(form.amount), savingsPercent: Number(form.savingsPercent), futureTarget: Number(form.futureTarget), savedMoney: Number(form.savedMoney) });
  };

  return (
    <div>
      <div className="topbar">
        <div>
          <div className="eyebrow">SMART MONEY</div>
          <h1>Money Planner</h1>
        </div>
        <button className="add-btn" onClick={savePlan}><Sparkles size={17} /> Save my plan</button>
      </div>

      <div className="planner-hero">
        <div>
          <span className="planner-kicker"><GraduationCap size={16} /> {form.mode === "student" ? "College Student Mode" : "Personal Mode"}</span>
          <h2>Give every rupee a job.</h2>
          <p>Set the money you have and the time you want it to last. FinTrack separates spending from savings and turns your savings into a future plan.</p>
        </div>
        <div className="planner-hero-icon"><PiggyBank size={50} /></div>
      </div>

      <div className="planner-layout">
        <section className="panel">
          <div className="panel-head">
            <h2>1. Set your money & time</h2>
            <p>For pocket money, use the amount you receive for the chosen period.</p>
          </div>

          <div className="form-row">
            <label className="planner-label">Plan type
              <select value={form.mode} onChange={e => update("mode", e.target.value)}>
                <option value="student">College Student</option>
                <option value="personal">Personal Budget</option>
              </select>
            </label>
            <label className="planner-label">Money available (₹)
              <input type="number" min="0" value={form.amount} onChange={e => update("amount", e.target.value)} />
            </label>
          </div>

          <div className="form-row">
            <label className="planner-label">Start date
              <input type="date" value={form.start} onChange={e => update("start", e.target.value)} />
            </label>
            <label className="planner-label">End date
              <input type="date" min={form.start} value={form.end} onChange={e => update("end", e.target.value)} />
            </label>
          </div>

          <label className="planner-label">How much should be saved? <strong>{form.savingsPercent}%</strong>
            <input type="range" min="0" max="80" value={form.savingsPercent} onChange={e => update("savingsPercent", e.target.value)} />
          </label>

          <div className="planner-tip"><ShieldCheck size={18} /><span><strong>Rule of thumb:</strong> Save first, then spend what remains. For students, 20% is a useful starting point; increase it when your essentials are covered.</span></div>
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>2. Your future goal</h2>
            <p>Give your savings a purpose instead of treating them as leftover money.</p>
          </div>
          <label className="planner-label">What are you saving for?
            <input value={form.futureGoal} onChange={e => update("futureGoal", e.target.value)} placeholder="Laptop, trip, emergency fund..." />
          </label>
          <label className="planner-label">Future amount needed (₹)
            <input type="number" min="0" value={form.futureTarget} onChange={e => update("futureTarget", e.target.value)} />
          </label>
          <label className="planner-label">How much have you already saved? (₹)
            <input type="number" min="0" value={form.savedMoney} onChange={e => update("savedMoney", e.target.value)} placeholder="Enter your current savings" />
          </label>
          <div className={`goal-status ${plan.savedMoney >= plan.futureTarget && plan.futureTarget > 0 ? "completed" : "pending"}`}>
            <div className="goal-status-icon"><Target size={22} /></div>
            <div className="goal-status-content">
              <strong>{plan.futureTarget > 0 && plan.savedMoney >= plan.futureTarget ? "🎉 Goal Completed!" : "Goal in Progress"}</strong>
              <span>{plan.futureTarget > 0 && plan.savedMoney >= plan.futureTarget
                ? `You have enough savings to buy ${form.futureGoal || "your goal"}.`
                : `You need ${money(plan.goalGap)} more to reach your goal.`}</span>
              <div className="large-progress greenbar"><span style={{ width: `${plan.goalProgress}%` }} /></div>
              <div className="goal-status-meta"><span>{money(plan.savedMoney)} saved</span><strong>{Math.round(plan.goalProgress)}%</strong></div>
            </div>
          </div>
        </section>
      </div>

      <div className="cards">
        <div className="stat"><div className="stat-icon income"><Wallet size={20} /></div><div><span>Total available</span><strong>{money(plan.amount)}</strong></div></div>
        <div className="stat"><div className="stat-icon saving"><PiggyBank size={20} /></div><div><span>Save first ({plan.savePercent}%)</span><strong>{money(plan.saving)}</strong></div></div>
        <div className="stat"><div className="stat-icon expense"><TrendingUp size={20} /></div><div><span>Safe spending</span><strong>{money(plan.spendable)}</strong></div></div>
        <div className="stat"><div className="stat-icon count"><CalendarDays size={20} /></div><div><span>Daily spending limit</span><strong>{money(plan.daily)}</strong></div></div>
      </div>

      <div className="grid-two">
        <section className="panel">
          <div className="panel-head"><h2>Systematic spending plan</h2><p>{plan.days} days · Never spend more than your daily limit unless you intentionally adjust the plan.</p></div>
          <div className="planner-budget">
            <div><span>Daily</span><strong>{money(plan.daily)}</strong></div>
            <div><span>Weekly</span><strong>{money(plan.weekly)}</strong></div>
            <div><span>Period</span><strong>{money(plan.spendable)}</strong></div>
          </div>
          <div className="category-list">
            {categoryRows.map(row => (
              <div className="category-row" key={row.name}>
                <div className="category-row-top"><strong>{row.name}</strong><span>Budget {money(row.budget)}</span></div>
                <div className="category-track"><i style={{ width: `${Math.min(100, row.budget > 0 ? (row.spent / row.budget) * 100 : 0)}%` }} /></div>
                <div className="category-row-meta"><span>Spent: {money(row.spent)}</span><span>{Math.round(row.percentUsed)}% used</span></div>
              </div>
            ))}
          </div>

          <div className="budget-warning-section">
            <div className="budget-warning-title">
              <div><h3>Budget Warning System</h3><p>FinTrack checks your actual transactions against each planned category budget.</p></div>
              <span className={`warning-count ${budgetWarnings.length ? "has-warnings" : "all-good"}`}>{budgetWarnings.length ? `${budgetWarnings.length} alert${budgetWarnings.length > 1 ? "s" : ""}` : "All budgets safe"}</span>
            </div>
            {budgetWarnings.length ? (
              <div className="budget-warning-list">
                {budgetWarnings.map(row => (
                  <div className={`budget-warning ${row.status}`} key={row.name}>
                    <div className="budget-warning-symbol">{row.status === "exceeded" ? "🚨" : row.status === "reached" ? "🔴" : "⚠️"}</div>
                    <div>
                      <strong>{row.status === "exceeded" ? `${row.name} spending exceeded your budget by ${money(row.exceededBy)}.` : row.status === "reached" ? `${row.name} budget reached.` : `You've used ${Math.round(row.percentUsed)}% of your ${row.name} budget.`}</strong>
                      <span>Spent {money(row.spent)} of {money(row.budget)}{row.status === "warning" ? ` · ${money(row.remaining)} remaining` : ""}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="budget-all-good">✅ No category is close to its limit yet. Keep tracking your spending.</div>
            )}
          </div>
        </section>

        <section className="panel">
          <div className="panel-head"><h2>How your savings can fund the future</h2><p>Move the saved amount into a separate goal account/envelope and avoid using it for everyday spending.</p></div>
          <div className="future-card">
            <div className="future-number">{money(plan.saving)}</div>
            <span>saved from this period</span>
            <div className="large-progress greenbar"><span style={{ width: `${Math.min(100, plan.futureTarget ? (plan.saving / plan.futureTarget) * 100 : 0)}%` }} /></div>
            <div className="future-row"><span>Goal progress</span><strong>{plan.futureTarget ? Math.round((plan.saving / plan.futureTarget) * 100) : 0}%</strong></div>
            <p>{plan.futureTarget && plan.savedMoney >= plan.futureTarget
              ? `Goal completed! Your current savings are enough for ${form.futureGoal || "your goal"}.`
              : `You need ${money(plan.goalGap)} more. At ${money(plan.saving)} saved per period, that is about ${Number.isFinite(plan.monthsToGoal) ? Math.ceil(plan.monthsToGoal) : "—"} more periods.`}</p>
          </div>
          <div className="future-uses">
            <strong>Good future uses for savings</strong>
            <span>🎓 Tuition, books or certifications</span>
            <span>💻 Laptop / phone replacement</span>
            <span>🚑 Emergency reserve</span>
            <span>✈️ Planned travel or a major purchase</span>
          </div>
        </section>
      </div>

      <section className="panel planner-rules">
        <div className="panel-head"><h2>Student money rules</h2><p>A simple system you can repeat every time pocket money arrives.</p></div>
        <div className="rule-grid">
          <div><b>1 · Save first</b><span>Transfer {plan.savePercent}% immediately so it cannot disappear through small purchases.</span></div>
          <div><b>2 · Set a weekly cap</b><span>Keep daily spending around {money(plan.daily)} and weekly spending around {money(plan.weekly)}.</span></div>
          <div><b>3 · Protect essentials</b><span>Pay education, food and travel needs before entertainment or shopping.</span></div>
          <div><b>4 · Review weekly</b><span>If you underspend, move the extra to savings. If you overspend, reduce optional spending next week.</span></div>
        </div>
      </section>
    </div>
  );
}
