import React, { useCallback, useMemo, useState } from "react";
import {
  Award,
  CalendarDays,
  Check,
  CheckCircle2,
  Flame,
  Pause,
  PiggyBank,
  Play,
  Plus,
  ShieldAlert,
  Square,
  Trash2,
  X,
} from "lucide-react";
import PageHeader from "../components/PageHeader";
import PanelHeader from "../components/PanelHeader";
import StatCard from "../components/StatCard";
import { useFinance } from "../context/FinanceContext";
import { formatMoney } from "../utils/finance";

const PRESETS = [
  { label: "1-Day", days: 1 },
  { label: "3-Day", days: 3 },
  { label: "7-Day", days: 7 },
  { label: "14-Day", days: 14 },
  { label: "30-Day", days: 30 },
  { label: "Custom", days: 5 },
];

const AVOID_CATEGORIES = [
  "Shopping",
  "Entertainment",
  "Food Delivery",
  "Gaming",
  "Other non-essential expenses",
];

function addDaysIso(startIso, daysToAdd) {
  const d = new Date(`${startIso}T12:00:00`);
  d.setDate(d.getDate() + daysToAdd);
  return d.toISOString().slice(0, 10);
}

export default function NoSpendChallenge() {
  const { challenges, addChallenge, updateChallenge, deleteChallenge } = useFinance();

  const [showStartModal, setShowStartModal] = useState(false);
  const [presetLabel, setPresetLabel] = useState("7-Day");
  const [customDays, setCustomDays] = useState("7");
  const [title, setTitle] = useState("7-Day No Spend Challenge");
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [selectedCategories, setSelectedCategories] = useState(["Shopping", "Food Delivery"]);
  const [startError, setStartError] = useState("");

  const [checkInDate, setCheckInDate] = useState(new Date().toISOString().slice(0, 10));
  const [checkInStatus, setCheckInStatus] = useState("success");
  const [avoidedAmount, setAvoidedAmount] = useState("");
  const [checkInNote, setCheckInNote] = useState("");
  const [checkInError, setCheckInError] = useState("");
  const [notice, setNotice] = useState("");

  const activeChallenge = useMemo(
    () => challenges.find(c => c.status === "active" || c.status === "paused") || null,
    [challenges]
  );

  const pastChallenges = useMemo(
    () => challenges.filter(c => c.status === "completed" || c.status === "ended"),
    [challenges]
  );

  const showNotice = useCallback(msg => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 2800);
  }, []);

  const openStartModal = useCallback(() => {
    setPresetLabel("7-Day");
    setCustomDays("7");
    setTitle("7-Day No Spend Challenge");
    setStartDate(new Date().toISOString().slice(0, 10));
    setSelectedCategories(["Shopping", "Food Delivery"]);
    setStartError("");
    setShowStartModal(true);
  }, []);

  const selectPreset = useCallback(preset => {
    setPresetLabel(preset.label);
    setCustomDays(String(preset.days));
    setTitle(
      preset.label === "Custom"
        ? "Custom No Spend Challenge"
        : `${preset.label} No Spend Challenge`
    );
  }, []);

  const toggleCategory = useCallback(cat => {
    setSelectedCategories(prev =>
      prev.includes(cat) ? prev.filter(c => c !== cat) : [...prev, cat]
    );
  }, []);

  const handleStartChallenge = useCallback(e => {
    e.preventDefault();
    const totalDays = Number(customDays);
    if (!title.trim()) {
      setStartError("Please enter a challenge title.");
      return;
    }
    if (totalDays < 1 || Number.isNaN(totalDays)) {
      setStartError("Duration must be at least 1 day.");
      return;
    }
    if (selectedCategories.length === 0) {
      setStartError("Select at least one category to avoid.");
      return;
    }
    const endDate = addDaysIso(startDate, totalDays - 1);
    addChallenge({
      title: title.trim(),
      durationDays: totalDays,
      startDate,
      endDate,
      categories: selectedCategories,
      status: "active",
      checkIns: [],
    });
    setShowStartModal(false);
    showNotice("No Spend Challenge started!");
  }, [customDays, title, selectedCategories, startDate, addChallenge, showNotice]);

  const activeStats = useMemo(() => {
    if (!activeChallenge) return null;
    const checkIns = activeChallenge.checkIns || [];
    const successfulDays = checkIns.filter(c => c.status === "success").length;
    const missedDays = checkIns.filter(c => c.status === "missed").length;
    const totalDays = Math.max(1, Number(activeChallenge.durationDays));
    const daysRemaining = Math.max(0, totalDays - successfulDays);
    const completionPct = Math.min(100, Math.round((successfulDays / totalDays) * 100));
    const moneySaved = checkIns.reduce(
      (sum, c) => sum + (c.status === "success" ? Number(c.savedAmount || 0) : 0),
      0
    );
    return {
      successfulDays,
      missedDays,
      daysRemaining,
      completionPct,
      moneySaved,
      totalDays,
    };
  }, [activeChallenge]);

  const handleCheckIn = useCallback(e => {
    e.preventDefault();
    if (!activeChallenge) return;
    if (activeChallenge.status === "paused") {
      setCheckInError("Resume the challenge before logging a check-in.");
      return;
    }
    if (!checkInDate) {
      setCheckInError("Select a check-in date.");
      return;
    }
    const existing = (activeChallenge.checkIns || []).some(c => c.date === checkInDate);
    if (existing) {
      setCheckInError(`You already logged a check-in for ${checkInDate}.`);
      return;
    }
    const saved = checkInStatus === "success" && avoidedAmount !== "" ? Math.max(0, Number(avoidedAmount)) : 0;
    const updatedCheckIns = [
      {
        id: `${Date.now()}`,
        date: checkInDate,
        status: checkInStatus,
        savedAmount: saved,
        note: checkInNote.trim(),
      },
      ...(activeChallenge.checkIns || []),
    ];

    const successCount = updatedCheckIns.filter(c => c.status === "success").length;
    const nextStatus = successCount >= activeChallenge.durationDays ? "completed" : activeChallenge.status;

    updateChallenge(activeChallenge.id, {
      checkIns: updatedCheckIns,
      status: nextStatus,
    });
    setAvoidedAmount("");
    setCheckInNote("");
    setCheckInError("");
    showNotice(
      nextStatus === "completed"
        ? "Congratulations! Challenge completed!"
        : checkInStatus === "success"
          ? "Successful no-spend day recorded!"
          : "Missed day recorded. Stay focused tomorrow!"
    );
  }, [activeChallenge, checkInDate, checkInStatus, avoidedAmount, checkInNote, updateChallenge, showNotice]);

  const achievements = useMemo(() => {
    const allCheckIns = challenges.flatMap(c => c.checkIns || []);
    const totalSuccessDays = allCheckIns.filter(c => c.status === "success").length;
    const totalSaved = allCheckIns.reduce((s, c) => s + Number(c.savedAmount || 0), 0);
    const completedCount = challenges.filter(c => c.status === "completed").length;

    return [
      { id: "first", title: "First Step", desc: "Log 1 successful no-spend day", earned: totalSuccessDays >= 1 },
      { id: "streak3", title: "3-Day Focus", desc: "Log 3 successful no-spend days", earned: totalSuccessDays >= 3 },
      { id: "week", title: "Week Warrior", desc: "Log 7 successful no-spend days", earned: totalSuccessDays >= 7 },
      { id: "saver", title: "Mindful Saver", desc: "Save ₹1,000+ from avoided buys", earned: totalSaved >= 1000 },
      { id: "finisher", title: "Challenge Finisher", desc: "Complete a full challenge", earned: completedCount >= 1 },
    ];
  }, [challenges]);

  return (
    <>
      <PageHeader
        title="No Spend Challenge"
        subtitle="Build mindful spending habits with daily check-ins and avoided-purchase tracking."
        onAdd={!activeChallenge ? openStartModal : undefined}
        actionLabel="Start Challenge"
      />

      {notice && <div className="notice"><Check size={17} />{notice}</div>}

      {!activeChallenge ? (
        <section className="panel empty-state" style={{ marginBottom: 20 }}>
          <Flame size={36} />
          <h3>No active challenge right now</h3>
          <p>Start a 1-day, 3-day, 7-day, 14-day, 30-day, or custom No Spend Challenge and track every successful day.</p>
          <button className="add-btn" onClick={openStartModal}><Plus size={16} /> Start a Challenge</button>
        </section>
      ) : (
        <>
          <div className="cards">
            <StatCard title="Days Completed" value={`${activeStats.successfulDays} / ${activeStats.totalDays}`} icon={<CheckCircle2 />} tone="saving" />
            <StatCard title="Days Remaining" value={activeStats.daysRemaining} icon={<CalendarDays />} tone="count" />
            <StatCard title="Money Saved" value={formatMoney(activeStats.moneySaved)} icon={<PiggyBank />} tone="income" />
            <StatCard title="Completion" value={`${activeStats.completionPct}%`} icon={<Flame />} tone="expense" />
          </div>

          <section className="panel" style={{ marginBottom: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
              <div>
                <span className={`status-pill ${activeChallenge.status === "active" ? "active" : "cancelled"}`}>
                  {activeChallenge.status.toUpperCase()}
                </span>
                <h2 style={{ margin: "8px 0 4px" }}>{activeChallenge.title}</h2>
                <p className="muted" style={{ margin: 0 }}>
                  {activeChallenge.startDate} to {activeChallenge.endDate} • Avoiding: {activeChallenge.categories.join(", ")}
                </p>
              </div>
              <div className="action-bar" style={{ marginTop: 0 }}>
                {activeChallenge.status === "active" ? (
                  <button
                    type="button"
                    className="secondary-btn"
                    onClick={() => updateChallenge(activeChallenge.id, { status: "paused" })}
                  >
                    <Pause size={14} /> Pause
                  </button>
                ) : (
                  <button
                    type="button"
                    className="small-primary"
                    onClick={() => updateChallenge(activeChallenge.id, { status: "active" })}
                  >
                    <Play size={14} /> Resume
                  </button>
                )}
                <button
                  type="button"
                  className="danger-btn"
                  onClick={() => {
                    if (window.confirm("End this challenge early?")) {
                      updateChallenge(activeChallenge.id, { status: "ended" });
                      showNotice("Challenge ended and moved to history.");
                    }
                  }}
                >
                  <Square size={13} /> End Challenge
                </button>
              </div>
            </div>

            <div className="large-progress" style={{ marginTop: 16 }}>
              <span style={{ width: `${activeStats.completionPct}%`, background: "#16a34a" }} />
            </div>
            <p className="muted" style={{ fontSize: 12, marginTop: 8 }}>
              Progress counts only verified daily check-ins. Money saved reflects avoided purchases you explicitly log.
            </p>
          </section>

          <section className="grid-two">
            <div className="panel">
              <PanelHeader title="Daily Check-In" subtitle="Record today's outcome and any avoided purchase amount" />
              {checkInError && <p role="alert" style={{ color: "#dc2626", fontSize: 13, margin: "0 0 8px" }}>{checkInError}</p>}
              <form className="modal" style={{ position: "static", width: "100%", padding: 0, boxShadow: "none" }} onSubmit={handleCheckIn}>
                <div className="form-row">
                  <label>Date
                    <input type="date" value={checkInDate} onChange={e => setCheckInDate(e.target.value)} required />
                  </label>
                  <label>Outcome
                    <select value={checkInStatus} onChange={e => setCheckInStatus(e.target.value)}>
                      <option value="success">Successful No-Spend Day</option>
                      <option value="missed">Missed Day</option>
                    </select>
                  </label>
                </div>
                {checkInStatus === "success" && (
                  <label>Avoided Purchase Amount (₹, optional)
                    <input
                      type="number"
                      min="0"
                      value={avoidedAmount}
                      onChange={e => setAvoidedAmount(e.target.value)}
                      placeholder="e.g. 350 (skipped food delivery)"
                    />
                  </label>
                )}
                <label>Daily Note (optional)
                  <input
                    value={checkInNote}
                    onChange={e => setCheckInNote(e.target.value)}
                    placeholder="How did it go today?"
                  />
                </label>
                <button type="submit" className="submit-btn">Log Check-In</button>
              </form>
            </div>

            <div className="panel">
              <PanelHeader title="Check-In Log" subtitle={`${(activeChallenge.checkIns || []).length} check-in(s) recorded`} />
              {(activeChallenge.checkIns || []).length === 0 ? (
                <div className="empty">No check-ins yet. Log your first day on the left!</div>
              ) : (
                <div className="checkin-list">
                  {activeChallenge.checkIns.map(ci => (
                    <div className="checkin-row" key={ci.id}>
                      <div>
                        <strong>{ci.date}</strong>
                        <div className="muted" style={{ fontSize: 12 }}>
                          {ci.note || (ci.status === "success" ? "Stayed on track" : "Had an unplanned spend")}
                        </div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <span className={`status-pill ${ci.status === "success" ? "active" : "cancelled"}`}>
                          {ci.status === "success" ? "Success" : "Missed"}
                        </span>
                        {ci.savedAmount > 0 && (
                          <div style={{ fontSize: 12, fontWeight: 700, color: "#16a34a", marginTop: 4 }}>
                            Saved {formatMoney(ci.savedAmount)}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </>
      )}

      <section className="panel" style={{ marginTop: 20 }}>
        <PanelHeader title="Personal Achievements & Badges" subtitle="Earned from your real check-ins and completed challenges" />
        <div className="badge-grid">
          {achievements.map(b => (
            <div className={`badge-card ${b.earned ? "earned" : "locked"}`} key={b.id}>
              <Award size={20} color={b.earned ? "#2563eb" : "#64748b"} />
              <strong>{b.title}</strong>
              <span className="muted" style={{ fontSize: 12 }}>{b.desc}</span>
              <span style={{ fontSize: 11, fontWeight: 700, color: b.earned ? "#16a34a" : "#64748b" }}>
                {b.earned ? "Earned" : "Locked"}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="panel" style={{ marginTop: 20 }}>
        <PanelHeader title="Challenge History" subtitle="Completed and ended challenges" />
        {pastChallenges.length === 0 ? (
          <div className="empty">No past challenges yet.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Challenge</th>
                  <th>Dates</th>
                  <th>Success Days</th>
                  <th>Saved</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {pastChallenges.map(c => {
                  const okDays = (c.checkIns || []).filter(ci => ci.status === "success").length;
                  const saved = (c.checkIns || []).reduce((s, ci) => s + Number(ci.savedAmount || 0), 0);
                  return (
                    <tr key={c.id}>
                      <td><strong>{c.title}</strong></td>
                      <td>{c.startDate} → {c.endDate}</td>
                      <td>{okDays} / {c.durationDays}</td>
                      <td className="amount-cell">{formatMoney(saved)}</td>
                      <td><span className={`status-pill ${c.status === "completed" ? "active" : "cancelled"}`}>{c.status}</span></td>
                      <td>
                        <button
                          aria-label="Delete challenge"
                          onClick={() => {
                            if (window.confirm(`Delete "${c.title}"?`)) deleteChallenge(c.id);
                          }}
                        >
                          <Trash2 size={15} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {showStartModal && (
        <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setShowStartModal(false)}>
          <form className="modal" onSubmit={handleStartChallenge} noValidate>
            <div className="modal-head">
              <div>
                <h2>Start No Spend Challenge</h2>
                <p>Pick a preset duration or customize your own.</p>
              </div>
              <button type="button" aria-label="Close challenge modal" onClick={() => setShowStartModal(false)}><X size={18} /></button>
            </div>
            {startError && <p role="alert" style={{ color: "#dc2626", fontSize: 13, margin: "0 0 8px" }}>{startError}</p>}

            <div className="challenge-presets">
              {PRESETS.map(p => (
                <button
                  type="button"
                  key={p.label}
                  className={`preset-btn ${presetLabel === p.label ? "active" : ""}`}
                  onClick={() => selectPreset(p)}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <label>Challenge Title
              <input value={title} onChange={e => setTitle(e.target.value)} />
            </label>

            <div className="form-row">
              <label>Duration (Days)
                <input
                  type="number"
                  min="1"
                  value={customDays}
                  onChange={e => setCustomDays(e.target.value)}
                />
              </label>
              <label>Start Date
                <input
                  type="date"
                  value={startDate}
                  onChange={e => setStartDate(e.target.value)}
                />
              </label>
            </div>

            <div>
              <span style={{ fontSize: 12, fontWeight: 700 }}>Categories to Avoid</span>
              <div className="split-check-grid">
                {AVOID_CATEGORIES.map(cat => (
                  <label className="split-check-item" key={cat}>
                    <span>{cat}</span>
                    <input
                      type="checkbox"
                      checked={selectedCategories.includes(cat)}
                      onChange={() => toggleCategory(cat)}
                    />
                  </label>
                ))}
              </div>
            </div>

            <button type="submit" className="submit-btn" style={{ marginTop: 14 }}>Begin Challenge</button>
          </form>
        </div>
      )}
    </>
  );
}
