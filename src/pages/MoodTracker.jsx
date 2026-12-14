import React, { useCallback, useMemo, useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Smile,
  Sparkles,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import PageHeader from "../components/PageHeader";
import PanelHeader from "../components/PanelHeader";
import StatCard from "../components/StatCard";
import { useFinance } from "../context/FinanceContext";
import { formatMoney } from "../utils/finance";

const MOODS = [
  { name: "Happy", color: "#16a34a", bg: "#dcfce7" },
  { name: "Excited", color: "#2563eb", bg: "#dbeafe" },
  { name: "Neutral", color: "#64748b", bg: "#f1f5f9" },
  { name: "Stressed", color: "#d97706", bg: "#fef3c7" },
  { name: "Sad", color: "#7c3aed", bg: "#ede9fe" },
  { name: "Anxious", color: "#dc2626", bg: "#fee2e2" },
];

const CATEGORIES = ["Food", "Shopping", "Entertainment", "Travel", "Education", "Health", "Other"];

const MOOD_MAP = Object.fromEntries(MOODS.map(m => [m.name, m]));

export default function MoodTracker() {
  const { moodEntries, addMoodEntry, updateMoodEntry, deleteMoodEntry } = useFinance();

  const [selectedMonth, setSelectedMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [form, setForm] = useState(null);
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");

  const showNotice = useCallback(msg => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 2800);
  }, []);

  const openModal = useCallback((existing = null) => {
    setFormError("");
    if (existing) {
      setForm({
        ...existing,
        amount: existing.amount ? String(existing.amount) : "",
        plannedType: existing.plannedType || "planned",
      });
    } else {
      setForm({
        date: new Date().toISOString().slice(0, 10),
        mood: "Happy",
        amount: "",
        category: "Food",
        plannedType: "planned",
        note: "",
      });
    }
  }, []);

  const saveEntry = useCallback(e => {
    e.preventDefault();
    if (!form) return;
    if (!form.date) {
      setFormError("Please select a date.");
      return;
    }
    if (form.amount !== "" && (Number(form.amount) < 0 || Number.isNaN(Number(form.amount)))) {
      setFormError("Spending amount cannot be negative.");
      return;
    }
    const payload = {
      date: form.date,
      mood: form.mood,
      amount: form.amount === "" ? 0 : Number(form.amount),
      category: form.category,
      plannedType: form.plannedType,
      note: form.note.trim(),
    };
    if (form.id) {
      updateMoodEntry(form.id, payload);
      showNotice("Mood entry updated.");
    } else {
      addMoodEntry(payload);
      showNotice("Mood entry logged.");
    }
    setForm(null);
  }, [form, updateMoodEntry, addMoodEntry, showNotice]);

  const handleDelete = useCallback(entry => {
    if (window.confirm(`Delete mood entry from ${entry.date}?`)) {
      deleteMoodEntry(entry.id);
      showNotice("Mood entry deleted.");
    }
  }, [deleteMoodEntry, showNotice]);

  const monthEntries = useMemo(
    () => moodEntries.filter(m => m.date.startsWith(selectedMonth)).sort((a, b) => b.date.localeCompare(a.date)),
    [moodEntries, selectedMonth]
  );

  const moodStats = useMemo(() => {
    const byMood = MOODS.map(m => {
      const items = moodEntries.filter(e => e.mood === m.name);
      const totalSpent = items.reduce((s, e) => s + Number(e.amount || 0), 0);
      const avgSpent = items.length > 0 ? totalSpent / items.length : 0;
      return {
        name: m.name,
        color: m.color,
        count: items.length,
        totalSpent,
        avgSpent: Math.round(avgSpent),
      };
    });

    const distribution = byMood.filter(m => m.count > 0);
    const spendingChart = byMood.filter(m => m.totalSpent > 0 || m.count > 0);

    const plannedItems = moodEntries.filter(e => e.plannedType === "planned" && Number(e.amount) > 0);
    const unplannedItems = moodEntries.filter(e => e.plannedType === "unplanned" && Number(e.amount) > 0);
    const plannedTotal = plannedItems.reduce((s, e) => s + Number(e.amount || 0), 0);
    const unplannedTotal = unplannedItems.reduce((s, e) => s + Number(e.amount || 0), 0);

    const insights = [];
    if (moodEntries.length > 0) {
      const topSpendMood = [...byMood].sort((a, b) => b.avgSpent - a.avgSpent)[0];
      if (topSpendMood && topSpendMood.avgSpent > 0) {
        insights.push(
          `Your highest average recorded spending (${formatMoney(topSpendMood.avgSpent)}) occurred on days marked as ${topSpendMood.name}.`
        );
      }
      if (plannedItems.length > 0 || unplannedItems.length > 0) {
        insights.push(
          `Planned spending entries (${plannedItems.length}) totaled ${formatMoney(plannedTotal)}, while unplanned entries (${unplannedItems.length}) totaled ${formatMoney(unplannedTotal)}.`
        );
      }
      if (monthEntries.length > 0) {
        insights.push(
          `You logged ${monthEntries.length} mood entry(ies) in ${selectedMonth}, showing how your spending varies across different days.`
        );
      }
    }

    const totalLoggedSpend = moodEntries.reduce((s, e) => s + Number(e.amount || 0), 0);

    return {
      byMood,
      distribution,
      spendingChart,
      plannedTotal,
      unplannedTotal,
      totalLoggedSpend,
      insights,
    };
  }, [moodEntries, monthEntries, selectedMonth]);

  // Monthly calendar cells
  const calendar = useMemo(() => {
    const [yr, mo] = selectedMonth.split("-").map(Number);
    const start = new Date(yr, mo - 1, 1);
    const daysInMonth = new Date(yr, mo, 0).getDate();
    const firstDay = start.getDay();
    const byDay = {};
    monthEntries.forEach(e => {
      const day = Number(e.date.slice(8, 10));
      if (!byDay[day]) byDay[day] = [];
      byDay[day].push(e);
    });
    const cells = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    return {
      title: start.toLocaleDateString("en-IN", { month: "long", year: "numeric" }),
      cells,
      byDay,
      yr,
      mo,
    };
  }, [selectedMonth, monthEntries]);

  const shiftMonth = useCallback(delta => {
    const d = new Date(calendar.yr, calendar.mo - 1 + delta, 1);
    setSelectedMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  }, [calendar.yr, calendar.mo]);

  return (
    <>
      <PageHeader
        title="Spending Mood Tracker"
        subtitle="Explore correlations between your daily mood, planned vs unplanned purchases, and spending."
        onAdd={() => openModal(null)}
        actionLabel="Log Mood"
      />

      {notice && <div className="notice"><Check size={17} />{notice}</div>}

      <div className="cards">
        <StatCard title="Mood Entries" value={moodEntries.length} icon={<Smile />} tone="count" />
        <StatCard title="Tracked Spend" value={formatMoney(moodStats.totalLoggedSpend)} icon={<TrendingUp />} tone="expense" />
        <StatCard title="Planned Spend" value={formatMoney(moodStats.plannedTotal)} icon={<Check />} tone="saving" />
        <StatCard title="Unplanned Spend" value={formatMoney(moodStats.unplannedTotal)} icon={<CalendarDays />} tone="loss" />
      </div>

      {moodEntries.length === 0 ? (
        <section className="panel empty-state">
          <Smile size={36} />
          <h3>No mood entries yet</h3>
          <p>Log your daily mood along with optional spending amounts to discover patterns over time.</p>
          <button className="add-btn" onClick={() => openModal(null)}><Plus size={16} /> Log Your First Mood</button>
        </section>
      ) : (
        <>
          <section className="grid-two">
            <div className="panel">
              <PanelHeader title="Mood Distribution" subtitle="Share of logged entries by mood" />
              <ResponsiveContainer width="100%" height={260}>
                <PieChart>
                  <Pie data={moodStats.distribution} dataKey="count" nameKey="name" outerRadius={90} label>
                    {moodStats.distribution.map(item => (
                      <Cell key={item.name} fill={item.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="panel">
              <PanelHeader title="Spending by Mood" subtitle="Total vs average spending per mood" />
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={moodStats.spendingChart}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip formatter={v => formatMoney(v)} />
                  <Legend />
                  <Bar dataKey="totalSpent" name="Total Spent" fill="#2563eb" />
                  <Bar dataKey="avgSpent" name="Average Spent" fill="#f97316" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="panel" style={{ marginBottom: 20 }}>
            <div className="calendar-heading">
              <div>
                <span className="eyebrow">MONTHLY MOOD CALENDAR</span>
                <h2>{calendar.title}</h2>
              </div>
              <div className="calendar-controls">
                <button type="button" aria-label="Previous mood month" onClick={() => shiftMonth(-1)}><ChevronLeft size={18} /></button>
                <button type="button" aria-label="Next mood month" onClick={() => shiftMonth(1)}><ChevronRight size={18} /></button>
              </div>
            </div>
            <div className="calendar-weekdays">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(d => <span key={d}>{d}</span>)}
            </div>
            <div className="mood-calendar-grid">
              {calendar.cells.map((day, idx) => {
                const items = day ? (calendar.byDay[day] || []) : [];
                return (
                  <div className={`mood-day-cell ${!day ? "empty" : ""}`} key={`${selectedMonth}-${idx}`}>
                    {day && (
                      <>
                        <strong>{day}</strong>
                        <div style={{ display: "grid", gap: 3 }}>
                          {items.slice(0, 2).map(it => {
                            const meta = MOOD_MAP[it.mood] || MOOD_MAP.Neutral;
                            return (
                              <span
                                key={it.id}
                                className="mood-tag"
                                style={{ background: meta.bg, color: meta.color }}
                              >
                                {it.mood}
                              </span>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <section className="grid-two">
            <div className="panel">
              <PanelHeader title="Spending Pattern Insights" subtitle="Observational correlations from your entries (not medical advice)" />
              <ul className="habit-list">
                {moodStats.insights.map((text, idx) => (
                  <li key={idx}>
                    <Sparkles size={17} color="#2563eb" style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="panel">
              <PanelHeader title="Monthly Mood & Spending Report" subtitle={`${monthEntries.length} entry(ies) in ${calendar.title}`} />
              {monthEntries.length === 0 ? (
                <div className="empty">No mood entries for {calendar.title}.</div>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Mood</th>
                        <th>Category</th>
                        <th>Type</th>
                        <th>Amount</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {monthEntries.map(entry => {
                        const meta = MOOD_MAP[entry.mood] || MOOD_MAP.Neutral;
                        return (
                          <tr key={entry.id}>
                            <td>
                              <strong>{entry.date}</strong>
                              {entry.note && <small className="table-note">{entry.note}</small>}
                            </td>
                            <td>
                              <span className="mood-tag" style={{ background: meta.bg, color: meta.color }}>
                                {entry.mood}
                              </span>
                            </td>
                            <td>{entry.category}</td>
                            <td>{entry.plannedType === "unplanned" ? "Unplanned" : "Planned"}</td>
                            <td className="amount-cell">{formatMoney(entry.amount)}</td>
                            <td>
                              <div className="row-actions">
                                <button aria-label="Edit mood entry" onClick={() => openModal(entry)}><Pencil size={15} /></button>
                                <button aria-label="Delete mood entry" onClick={() => handleDelete(entry)}><Trash2 size={15} /></button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        </>
      )}

      {form && (
        <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setForm(null)}>
          <form className="modal" onSubmit={saveEntry} noValidate>
            <div className="modal-head">
              <div>
                <h2>{form.id ? "Edit Mood Entry" : "Log Daily Mood"}</h2>
                <p>Record your mood and any associated spending.</p>
              </div>
              <button type="button" aria-label="Close mood modal" onClick={() => setForm(null)}><X size={18} /></button>
            </div>
            {formError && <p role="alert" style={{ color: "#dc2626", fontSize: 13, margin: "0 0 8px" }}>{formError}</p>}

            <div className="form-row">
              <label>Date
                <input
                  type="date"
                  value={form.date}
                  onChange={e => setForm(prev => ({ ...prev, date: e.target.value }))}
                />
              </label>
              <label>Spending Amount (₹, optional)
                <input
                  type="number"
                  min="0"
                  value={form.amount}
                  onChange={e => setForm(prev => ({ ...prev, amount: e.target.value }))}
                  placeholder="0"
                />
              </label>
            </div>

            <div>
              <span style={{ fontSize: 12, fontWeight: 700, display: "block", marginBottom: 6 }}>Mood</span>
              <div className="mood-pills">
                {MOODS.map(m => (
                  <button
                    type="button"
                    key={m.name}
                    className={`mood-pill ${form.mood === m.name ? "active" : ""}`}
                    onClick={() => setForm(prev => ({ ...prev, mood: m.name }))}
                  >
                    {m.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-row" style={{ marginTop: 10 }}>
              <label>Expense Category
                <select
                  value={form.category}
                  onChange={e => setForm(prev => ({ ...prev, category: e.target.value }))}
                >
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </label>
              <label>Purchase Type
                <select
                  value={form.plannedType}
                  onChange={e => setForm(prev => ({ ...prev, plannedType: e.target.value }))}
                >
                  <option value="planned">Planned</option>
                  <option value="unplanned">Unplanned</option>
                </select>
              </label>
            </div>

            <label>Personal Note (optional)
              <input
                value={form.note}
                onChange={e => setForm(prev => ({ ...prev, note: e.target.value }))}
                placeholder="Optional reflection..."
              />
            </label>

            <button type="submit" className="submit-btn" style={{ marginTop: 12 }}>
              {form.id ? "Save Changes" : "Save Mood Entry"}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
