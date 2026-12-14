import React, { useMemo, useState } from "react";
import { PiggyBank, TrendingDown, TrendingUp, ChevronLeft, ChevronRight } from "lucide-react";
import PageHeader from "../components/PageHeader";
import StatCard from "../components/StatCard";
import PanelHeader from "../components/PanelHeader";
import { SavingLossChart } from "../components/Charts";
import { useFinance } from "../context/FinanceContext";
import { calculateSummary, monthlyData, formatMoney, isExpenseTransaction } from "../utils/finance";

function CalendarExpenseView({ transactions, selectedMonth, setSelectedMonth }) { // component recieving the props seprate component for displaying expense calender
  const [calendarYear, calendarMonth] = selectedMonth.split("-").map(Number);//here map is to convert string into numbers
  const monthStart = new Date(calendarYear, calendarMonth - 1, 1); //data object creating monthstart
  const daysInMonth = new Date(calendarYear, calendarMonth, 0).getDate();
  const firstDay = monthStart.getDay();

  const expenseByDay = useMemo(() => {
    const map = {};
    transactions
      .filter(t => isExpenseTransaction(t) && t.date.startsWith(selectedMonth)) // filter the array and finding the expense type 
      .forEach(t => {
        const day = Number(t.date.slice(8, 10));
        if (!map[day]) map[day] = [];
        map[day].push(t);
      });
    return map;
  }, [transactions, selectedMonth]);

  const previousMonth = () => {
    const d = new Date(calendarYear, calendarMonth - 2, 1);
    setSelectedMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  };

  const nextMonth = () => {
    const d = new Date(calendarYear, calendarMonth, 1);
    setSelectedMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  };

  const monthExpenses = Object.values(expenseByDay).flat();
  const monthTotal = monthExpenses.reduce((sum, t) => sum + Number(t.amount), 0);
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) cells.push(day);
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <section className="panel calendar-panel">
      <div className="calendar-heading">
        <div>
          <span className="eyebrow">DAILY EXPENSE TRACKER</span>
          <h2>{monthStart.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</h2>
          <p>{monthExpenses.length} expense transactions • {formatMoney(monthTotal)} spent this month</p>
        </div>
        <div className="calendar-controls">
          <button onClick={previousMonth} aria-label="Previous month"><ChevronLeft size={18} /></button>
          <button onClick={() => setSelectedMonth(new Date().toISOString().slice(0, 7))}>Today</button>
          <button onClick={nextMonth} aria-label="Next month"><ChevronRight size={18} /></button>
        </div>
      </div>

      <div className="calendar-weekdays">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => <span key={day}>{day}</span>)}
      </div>

      <div className="expense-calendar">
        {cells.map((day, index) => {
          const expenses = day ? (expenseByDay[day] || []) : [];
          const total = expenses.reduce((sum, t) => sum + Number(t.amount), 0);
          const today = new Date();
          const isToday = day === today.getDate() && calendarMonth === today.getMonth() + 1 && calendarYear === today.getFullYear();

          return (
            <div className={`calendar-day ${!day ? "empty-day" : ""} ${isToday ? "today" : ""}`} key={`${selectedMonth}-${index}`}>
              {day && <>
                <div className="calendar-day-number">{day}</div>
                {expenses.length > 0 ? (
                  <div className="calendar-expenses">
                    {expenses.map(t => (
                      <div className="calendar-expense" key={t.id} title={`${t.title}: ${formatMoney(t.amount)}`}>
                        <span>{formatMoney(t.amount)}</span>
                        <strong>{t.category || t.title}</strong>
                      </div>
                    ))}
                    <div className="calendar-day-total">Day total: {formatMoney(total)}</div>
                  </div>
                ) : <span className="no-spend">No expense</span>}
              </>}
            </div>
          );
        })}
      </div>

      <div className="calendar-legend">
        <span><i className="legend-dot expense-dot" /> Expense recorded</span>
        <span><i className="legend-dot today-dot" /> Today</span>
      </div>
    </section>
  );
}

export default function SavingsHistory() {
  const { transactions, manualIncome } = useFinance();
  const year = new Date().getFullYear();
  const currentMonth = new Date().toISOString().slice(0, 7);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const data = useMemo(() => monthlyData(transactions, year, manualIncome), [transactions, year, manualIncome]);
  const yearTransactions = transactions.filter(t => new Date(t.date).getFullYear() === year);
  const summary = calculateSummary(yearTransactions, manualIncome);

  return (
    <>
      <PageHeader title="Savings History" subtitle="Track monthly saving/loss and see exactly when your money was spent." />

      <section className="cards">
        <StatCard title="Year Income" value={formatMoney(summary.income)} icon={<TrendingUp />} tone="income" />
        <StatCard title="Year Expense" value={formatMoney(summary.expense)} icon={<TrendingDown />} tone="expense" />
        <StatCard title={summary.saving >= 0 ? "Net Saving" : "Net Loss"} value={formatMoney(Math.abs(summary.saving))} icon={<PiggyBank />} tone={summary.saving >= 0 ? "saving" : "loss"} />
      </section>

      <section className="panel">
        <PanelHeader title="Monthly Saving & Loss" subtitle="Click a month to open its daily expense calendar." />
        <div className="month-grid">
          {data.map(m => (
            <button
              className={`month-card month-card-button ${m.saving >= 0 ? "positive" : "negative"} ${selectedMonth === m.key ? "selected" : ""}`}
              key={m.key}
              onClick={() => setSelectedMonth(m.key)}
            >
              <div><strong>{m.month}</strong><span>{year}</span></div>
              <div className="month-number">{m.saving >= 0 ? "+" : "-"}{formatMoney(Math.abs(m.saving))}</div>
              <small>{m.saving >= 0 ? "Saved this month" : "Loss this month"}</small>
              <b>View expenses →</b>
            </button>
          ))}
        </div>
      </section>

      <CalendarExpenseView transactions={transactions} selectedMonth={selectedMonth} setSelectedMonth={setSelectedMonth} />

      <section className="panel">
        <PanelHeader title="Saving / Loss Trend" subtitle="12-month view" />
        <SavingLossChart data={data} />
      </section>
    </>
  );
}
