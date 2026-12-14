import React, { useMemo } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  HeartPulse,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import PageHeader from "../components/PageHeader";
import PanelHeader from "../components/PanelHeader";
import StatCard from "../components/StatCard";
import { useFinance } from "../context/FinanceContext";
import {
  calculateSummary,
  formatMoney,
  isExpenseTransaction,
  monthlyData,
} from "../utils/finance";

const NON_ESSENTIAL_CATEGORIES = new Set([
  "Entertainment",
  "Shopping",
  "Food Delivery",
  "Gaming",
]);

function clampScore(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function getStatusInfo(score) {
  if (score >= 80) return { label: "Excellent", cls: "excellent", color: "#16a34a" };
  if (score >= 65) return { label: "Good", cls: "good", color: "#2563eb" };
  if (score >= 45) return { label: "Average", cls: "average", color: "#d97706" };
  return { label: "Needs Improvement", cls: "needs-improvement", color: "#dc2626" };
}

export default function FinanceHealthScore() {
  const { transactions, manualIncome, budget, financialGoals, challenges } = useFinance();
  const year = new Date().getFullYear();

  const hasSufficientData = transactions.length >= 2 || (Number(manualIncome) > 0 && transactions.length >= 1);

  const analysis = useMemo(() => {
    if (!hasSufficientData) return null;

    const summary = calculateSummary(transactions, manualIncome);
    const months = monthlyData(transactions, year, manualIncome);
    const activeMonths = months.filter(m => m.income > 0 || m.expense > 0);

    // 1. Savings Health (0-100): 30%+ savings rate -> 100
    let savingsHealth = 0;
    const savingsRate = summary.income > 0 ? (summary.saving / summary.income) * 100 : 0;
    if (summary.income > 0) {
      savingsHealth = savingsRate >= 30 ? 100 : clampScore((savingsRate / 30) * 100);
    }

    // 2. Spending Control (0-100): lower non-essential share -> higher score
    const expenseTx = transactions.filter(isExpenseTransaction);
    const nonEssentialSpend = expenseTx
      .filter(t => NON_ESSENTIAL_CATEGORIES.has(t.category))
      .reduce((sum, t) => sum + Number(t.amount || 0), 0);
    const nonEssentialRatio = summary.expense > 0 ? nonEssentialSpend / summary.expense : 0;
    const spendingControl = summary.expense === 0
      ? 100
      : clampScore(100 - nonEssentialRatio * 120);

    // 3. Budget Management (0-100): compare avg monthly expense vs user's budget
    const avgMonthlyExpense = activeMonths.length > 0
      ? activeMonths.reduce((s, m) => s + m.expense, 0) / activeMonths.length
      : summary.expense;
    const safeBudget = Math.max(1, Number(budget) || 20000);
    const budgetRatio = avgMonthlyExpense / safeBudget;
    const budgetManagement = budgetRatio <= 0.85
      ? 100
      : budgetRatio <= 1
        ? clampScore(100 - (budgetRatio - 0.85) * 133)
        : clampScore(80 - (budgetRatio - 1) * 100);

    // 4. Expense Consistency (0-100): lower variance across months -> higher score
    let expenseConsistency = 75;
    const expenseMonths = activeMonths.filter(m => m.expense > 0);
    if (expenseMonths.length >= 2) {
      const mean = expenseMonths.reduce((s, m) => s + m.expense, 0) / expenseMonths.length;
      const variance = expenseMonths.reduce((s, m) => s + (m.expense - mean) ** 2, 0) / expenseMonths.length;
      const cv = mean > 0 ? Math.sqrt(variance) / mean : 0;
      expenseConsistency = clampScore(100 - cv * 100);
    }

    // 5. Financial Discipline (0-100): surplus months + goals/challenges engagement
    const positiveMonths = activeMonths.filter(m => m.saving >= 0).length;
    const surplusRatio = activeMonths.length > 0 ? positiveMonths / activeMonths.length : 0;
    const goalBonus = financialGoals.length > 0 ? 10 : 0;
    const challengeBonus = challenges.some(c => (c.checkIns || []).some(ci => ci.status === "success")) ? 10 : 0;
    const financialDiscipline = clampScore(surplusRatio * 80 + goalBonus + challengeBonus);

    const categories = [
      { name: "Savings Health", score: savingsHealth, detail: `${savingsRate.toFixed(1)}% savings rate` },
      { name: "Spending Control", score: spendingControl, detail: `${(nonEssentialRatio * 100).toFixed(0)}% non-essential spend` },
      { name: "Budget Management", score: budgetManagement, detail: `${formatMoney(avgMonthlyExpense)} avg vs ${formatMoney(safeBudget)} budget` },
      { name: "Expense Consistency", score: expenseConsistency, detail: `${expenseMonths.length} active spending month(s)` },
      { name: "Financial Discipline", score: financialDiscipline, detail: `${positiveMonths}/${Math.max(1, activeMonths.length)} surplus months` },
    ];

    const overall = clampScore(
      categories.reduce((sum, c) => sum + c.score, 0) / categories.length
    );

    const history = months.map(m => {
      if (m.income === 0 && m.expense === 0) {
        return { month: m.month, score: null };
      }
      const mSaveRate = m.income > 0 ? ((m.income - m.expense) / m.income) * 100 : 0;
      const mSaveScore = m.income > 0 ? clampScore((Math.max(0, mSaveRate) / 30) * 100) : 20;
      const mBudgetScore = m.expense <= safeBudget ? 100 : clampScore(100 - ((m.expense - safeBudget) / safeBudget) * 100);
      return {
        month: m.month,
        score: clampScore((mSaveScore + mBudgetScore) / 2),
      };
    }).filter(h => h.score !== null);

    const habits = [];
    const improvements = [];
    const suggestions = [];

    if (savingsHealth >= 70) {
      habits.push(`Strong savings habit: keeping ${savingsRate.toFixed(1)}% of your total income.`);
    } else {
      improvements.push("Savings rate is below the recommended 20–30% target.");
      suggestions.push("Automate a fixed transfer to savings right after receiving income.");
    }

    if (budgetManagement >= 75) {
      habits.push(`Good budget adherence: average monthly expenses stay within ${formatMoney(safeBudget)}.`);
    } else {
      improvements.push("Monthly expenses are exceeding your configured budget.");
      suggestions.push("Review your top expense categories or adjust your monthly budget target in Money Planner.");
    }

    if (spendingControl >= 75) {
      habits.push("Discretionary spending on non-essential categories is well controlled.");
    } else {
      improvements.push("High share of expenses in non-essential categories (Shopping, Entertainment, Food Delivery).");
      suggestions.push("Try a 7-Day No Spend Challenge on non-essential categories to reset spending habits.");
    }

    if (expenseConsistency >= 75) {
      habits.push("Steady month-to-month spending pattern without sharp spikes.");
    } else {
      improvements.push("Monthly expenses fluctuate noticeably between months.");
      suggestions.push("Plan large or irregular purchases in advance using Financial Goals.");
    }

    if (habits.length === 0) {
      habits.push("You are actively tracking your finances, which is the first step to improvement.");
    }

    return {
      overall,
      status: getStatusInfo(overall),
      categories,
      history,
      habits,
      improvements,
      suggestions,
      summary,
      savingsRate,
    };
  }, [hasSufficientData, transactions, manualIncome, budget, financialGoals, challenges, year]);

  const radius = 72;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = analysis
    ? circumference - (analysis.overall / 100) * circumference
    : circumference;

  return (
    <>
      <PageHeader
        title="Finance Health Score"
        subtitle="Dynamic score calculated from your real transactions, income, budget, and goals."
      />

      {!analysis ? (
        <section className="panel empty-state">
          <HeartPulse size={36} />
          <h3>Insufficient financial data</h3>
          <p>
            Add at least 2 transactions (or set your income and add 1 transaction) on the Dashboard or Transactions page so we can calculate an accurate Finance Health Score.
          </p>
        </section>
      ) : (
        <>
          <section className="panel health-hero">
            <div className="score-ring-wrap" aria-label={`Overall Finance Health Score ${analysis.overall} out of 100`}>
              <svg className="score-ring" width="176" height="176" viewBox="0 0 176 176">
                <circle
                  cx="88"
                  cy="88"
                  r={radius}
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="14"
                />
                <circle
                  cx="88"
                  cy="88"
                  r={radius}
                  fill="none"
                  stroke={analysis.status.color}
                  strokeWidth="14"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeOffset}
                />
              </svg>
              <div className="score-ring-center">
                <strong>{analysis.overall}</strong>
                <span>/ 100</span>
              </div>
            </div>

            <div>
              <span className={`health-status-badge ${analysis.status.cls}`}>
                {analysis.status.label}
              </span>
              <h2 style={{ margin: "0 0 8px" }}>Your Financial Health Overview</h2>
              <p className="muted" style={{ margin: "0 0 14px", lineHeight: 1.6 }}>
                Based on {transactions.length} recorded transaction(s), total income of {formatMoney(analysis.summary.income)}, and total expenses of {formatMoney(analysis.summary.expense)}.
              </p>
              <div className="cards" style={{ marginBottom: 0 }}>
                <StatCard title="Savings Rate" value={`${analysis.savingsRate.toFixed(1)}%`} icon={<TrendingUp />} tone="saving" />
                <StatCard title="Net Savings" value={formatMoney(analysis.summary.saving)} icon={<ShieldCheck />} tone={analysis.summary.saving >= 0 ? "income" : "loss"} />
              </div>
            </div>
          </section>

          <section className="grid-two">
            <div className="panel">
              <PanelHeader title="Health Category Breakdown" subtitle="Individual scores across 5 key financial pillars" />
              <div className="health-categories">
                {analysis.categories.map(cat => {
                  const st = getStatusInfo(cat.score);
                  return (
                    <div className="health-cat-row" key={cat.name}>
                      <div className="health-cat-head">
                        <strong>{cat.name}</strong>
                        <span>{cat.score}/100 • <small className="muted">{cat.detail}</small></span>
                      </div>
                      <div className="large-progress">
                        <span style={{ width: `${cat.score}%`, background: st.color }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="panel">
              <PanelHeader title="Monthly Score History" subtitle={`Calculated monthly score trend for ${year}`} />
              {analysis.history.length > 0 ? (
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={analysis.history}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="month" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip formatter={v => `${v} / 100`} />
                    <Line type="monotone" dataKey="score" name="Health Score" stroke="#2563eb" strokeWidth={3} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="empty">No monthly score history for {year} yet.</div>
              )}
            </div>
          </section>

          <section className="grid-two">
            <div className="panel">
              <PanelHeader title="Positive Financial Habits" subtitle="What you are doing well" />
              <ul className="habit-list">
                {analysis.habits.map((item, idx) => (
                  <li key={idx}>
                    <CheckCircle2 size={18} color="#16a34a" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="panel">
              <PanelHeader title="Areas to Improve & Suggestions" subtitle="Actionable next steps based on your data" />
              <ul className="habit-list">
                {analysis.improvements.map((item, idx) => (
                  <li key={`imp-${idx}`}>
                    <AlertTriangle size={18} color="#d97706" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{item}</span>
                  </li>
                ))}
                {analysis.suggestions.map((item, idx) => (
                  <li key={`sug-${idx}`}>
                    <Sparkles size={18} color="#2563eb" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{item}</span>
                  </li>
                ))}
                {analysis.improvements.length === 0 && (
                  <li>
                    <Activity size={18} color="#16a34a" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>All 5 categories are in great shape. Keep maintaining your current discipline!</span>
                  </li>
                )}
              </ul>
            </div>
          </section>
        </>
      )}
    </>
  );
}
