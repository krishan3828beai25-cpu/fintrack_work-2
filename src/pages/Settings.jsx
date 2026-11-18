import React, { useEffect, useRef, useState } from "react";
import {
  Bell,
  Check,
  CircleUserRound,
  Download,
  Moon,
  ShieldCheck,
  Sun,
  Upload,
  UserRound,
} from "lucide-react";
import PageHeader from "../components/PageHeader";
import PanelHeader from "../components/PanelHeader";
import { useFinance } from "../context/FinanceContext";
import { formatMoney } from "../utils/finance";

const defaultProfile = {
  name: "Student",
  email: "student@example.com",
  role: "College Student",
};

const defaultPreferences = {
  notifications: true,
  budgetAlerts: true,
  weeklyReview: true,
};

function getInitials(name) {
  return String(name || "Student")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export default function Settings() {
  const { transactions, budget, goal, planner, clearTransactions } = useFinance();
  const importInputRef = useRef(null);

  const [theme, setTheme] = useState(
    () => localStorage.getItem("fintrack_theme") || "light"
  );
  const [profile, setProfile] = useState(() => {
    try {
      return {
        ...defaultProfile,
        ...JSON.parse(localStorage.getItem("fintrack_profile") || "{}"),
      };
    } catch {
      return defaultProfile;
    }
  });
  const [preferences, setPreferences] = useState(() => {
    try {
      return {
        ...defaultPreferences,
        ...JSON.parse(localStorage.getItem("fintrack_preferences") || "{}"),
      };
    } catch {
      return defaultPreferences;
    }
  });
  const [profileMessage, setProfileMessage] = useState("");
  const [dataMessage, setDataMessage] = useState("");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("fintrack_theme", theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("fintrack_preferences", JSON.stringify(preferences));
  }, [preferences]);

  function saveProfile(event) {
    event.preventDefault();
    localStorage.setItem("fintrack_profile", JSON.stringify(profile));
    setProfileMessage("Profile saved successfully.");
    window.setTimeout(() => setProfileMessage(""), 2500);
  }

  function updatePreference(key) {
    setPreferences((current) => ({
      ...current,
      [key]: !current[key],
    }));
  }

  function clearData() {
    if (window.confirm("Delete all transactions? This cannot be undone.")) {
      clearTransactions();
      setDataMessage("All transactions were cleared.");
    }
  }

  function exportBackup() {
    const backup = {
      version: 1,
      exportedAt: new Date().toISOString(),
      finance: {
        transactions,
        budget,
        goal,
        planner,
      },
      settings: {
        theme,
        profile,
        preferences,
      },
    };

    const blob = new Blob([JSON.stringify(backup, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `fintrack-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setDataMessage("Backup exported successfully.");
  }

  async function importBackup(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      const backup = JSON.parse(text);
      const finance = backup?.finance;

      if (!finance || !Array.isArray(finance.transactions)) {
        throw new Error("Invalid FinTrack backup file.");
      }

      localStorage.setItem(
        "fintrack_transactions",
        JSON.stringify(finance.transactions)
      );

      if (Number.isFinite(Number(finance.budget))) {
        localStorage.setItem("fintrack_budget", String(finance.budget));
      }

      if (Number.isFinite(Number(finance.goal))) {
        localStorage.setItem("fintrack_goal", String(finance.goal));
      }

      if (finance.planner && typeof finance.planner === "object") {
        localStorage.setItem(
          "fintrack_money_planner",
          JSON.stringify(finance.planner)
        );
      }

      if (backup.settings?.theme === "light" || backup.settings?.theme === "dark") {
        localStorage.setItem("fintrack_theme", backup.settings.theme);
      }

      if (backup.settings?.profile && typeof backup.settings.profile === "object") {
        localStorage.setItem(
          "fintrack_profile",
          JSON.stringify(backup.settings.profile)
        );
      }

      if (
        backup.settings?.preferences &&
        typeof backup.settings.preferences === "object"
      ) {
        localStorage.setItem(
          "fintrack_preferences",
          JSON.stringify(backup.settings.preferences)
        );
      }

      setDataMessage("Backup restored. Reloading your updated data...");
      window.setTimeout(() => window.location.reload(), 700);
    } catch (error) {
      setDataMessage(
        error instanceof Error ? error.message : "Could not import this backup."
      );
    } finally {
      event.target.value = "";
    }
  }

  return (
    <>
      <PageHeader title="Settings" />

      <div className="settings-page">
        <section className="panel settings-profile-card">
          <div className="profile-summary">
            <div className="profile-avatar">{getInitials(profile.name)}</div>
            <div>
              <span className="settings-kicker">YOUR FINTRACK PROFILE</span>
              <h2>{profile.name || "Student"}</h2>
              <p>{profile.role || "College Student"}</p>
            </div>
          </div>
          <div className="settings-security-note">
            <ShieldCheck size={18} />
            <span>Your personal settings stay in this browser.</span>
          </div>
        </section>

        <div className="settings-grid settings-grid-wide">
          <section className="panel">
            <PanelHeader
              title="Profile Settings"
              subtitle="Personalize your FinTrack experience"
            />

            <form className="settings-form" onSubmit={saveProfile}>
              <label>
                <span><UserRound size={15} /> Display name</span>
                <input
                  value={profile.name}
                  onChange={(event) =>
                    setProfile((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  placeholder="Your name"
                />
              </label>

              <label>
                <span><CircleUserRound size={15} /> Email</span>
                <input
                  type="email"
                  value={profile.email}
                  onChange={(event) =>
                    setProfile((current) => ({
                      ...current,
                      email: event.target.value,
                    }))
                  }
                  placeholder="you@example.com"
                />
              </label>

              <label>
                <span><CircleUserRound size={15} /> Account type</span>
                <select
                  value={profile.role}
                  onChange={(event) =>
                    setProfile((current) => ({
                      ...current,
                      role: event.target.value,
                    }))
                  }
                >
                  <option>College Student</option>
                  <option>Working Professional</option>
                  <option>Freelancer</option>
                  <option>Personal Finance</option>
                </select>
              </label>

              <button className="submit-btn settings-save-btn" type="submit">
                <Check size={17} /> Save Profile
              </button>
              {profileMessage && <small className="settings-message">{profileMessage}</small>}
            </form>
          </section>

          <section className="panel">
            <PanelHeader
              title="Appearance"
              subtitle="Choose the look that is comfortable for you"
            />

            <div className="theme-options">
              <button
                type="button"
                className={`theme-option ${theme === "light" ? "selected" : ""}`}
                onClick={() => setTheme("light")}
              >
                <Sun size={20} />
                <span>Light Mode</span>
                <small>Bright and clean</small>
              </button>

              <button
                type="button"
                className={`theme-option ${theme === "dark" ? "selected" : ""}`}
                onClick={() => setTheme("dark")}
              >
                <Moon size={20} />
                <span>Dark Mode</span>
                <small>Easy on the eyes</small>
              </button>
            </div>
          </section>
        </div>

        <div className="settings-grid settings-grid-wide">
          <section className="panel">
            <PanelHeader
              title="Notifications & Reminders"
              subtitle="Control the reminders that help you stay on track"
            />

            <div className="settings-toggle-list">
              <button
                type="button"
                className="setting-row toggle-row"
                onClick={() => updatePreference("notifications")}
              >
                <div>
                  <strong>General notifications</strong>
                  <span>Show helpful finance reminders in the app.</span>
                </div>
                <span className={`toggle ${preferences.notifications ? "on" : ""}`}>
                  <i />
                </span>
              </button>

              <button
                type="button"
                className="setting-row toggle-row"
                onClick={() => updatePreference("budgetAlerts")}
              >
                <div>
                  <strong>Budget alerts</strong>
                  <span>Warn me when my spending is getting too high.</span>
                </div>
                <span className={`toggle ${preferences.budgetAlerts ? "on" : ""}`}>
                  <i />
                </span>
              </button>

              <button
                type="button"
                className="setting-row toggle-row"
                onClick={() => updatePreference("weeklyReview")}
              >
                <div>
                  <strong>Weekly money review</strong>
                  <span>A reminder to review spending and savings once a week.</span>
                </div>
                <span className={`toggle ${preferences.weeklyReview ? "on" : ""}`}>
                  <i />
                </span>
              </button>
            </div>
          </section>

          <section className="panel">
            <PanelHeader
              title="Financial Snapshot"
              subtitle="Your current saved finance settings"
            />

            <div className="snapshot-grid">
              <div>
                <span>Monthly budget</span>
                <strong>{formatMoney(budget)}</strong>
              </div>
              <div>
                <span>Savings goal</span>
                <strong>{formatMoney(goal)}</strong>
              </div>
              <div>
                <span>Saved transactions</span>
                <strong>{transactions.length}</strong>
              </div>
              <div>
                <span>Save-first plan</span>
                <strong>{planner?.savingsPercent || 0}%</strong>
              </div>
            </div>
          </section>
        </div>

        <div className="settings-grid settings-grid-wide">
          <section className="panel">
            <PanelHeader
              title="Backup & Restore"
              subtitle="A good habit: keep a copy of your financial data before clearing or changing devices"
            />

            <div className="backup-actions">
              <button type="button" className="backup-btn" onClick={exportBackup}>
                <Download size={18} />
                <span>Export Backup</span>
                <small>Download your transactions and settings as a JSON file.</small>
              </button>

              <button
                type="button"
                className="backup-btn"
                onClick={() => importInputRef.current?.click()}
              >
                <Upload size={18} />
                <span>Restore Backup</span>
                <small>Import a previously exported FinTrack backup file.</small>
              </button>

              <input
                ref={importInputRef}
                className="hidden-file-input"
                type="file"
                accept="application/json,.json"
                onChange={importBackup}
              />
            </div>

            {dataMessage && <p className="settings-message data-message">{dataMessage}</p>}
          </section>

          <section className="panel danger-panel">
            <PanelHeader
              title="Data Management"
              subtitle="Use destructive actions carefully"
            />

            <div className="setting-row">
              <div>
                <strong>Clear all transactions</strong>
                <span>Remove all {transactions.length} saved transaction records.</span>
              </div>
            </div>

            <button className="danger-btn" onClick={clearData} type="button">
              Clear All Transactions
            </button>
          </section>
        </div>

        <section className="panel settings-tip-card">
          <div className="settings-tip-icon"><Bell size={21} /></div>
          <div>
            <strong>My recommendation for better money management</strong>
            <p>
              Turn on the weekly review and spend five minutes every Sunday comparing
              your planned budget with your actual expenses. Small corrections every
              week are easier than fixing overspending at the end of the month.
            </p>
          </div>
        </section>
      </div>
    </>
  );
}
