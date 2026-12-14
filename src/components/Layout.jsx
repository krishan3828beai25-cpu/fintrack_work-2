import { NavLink, Outlet } from "react-router-dom";
import { Wallet, LayoutDashboard, CalendarDays, TrendingUp, FileText, Tags, Settings, Sparkles, CreditCard, Target, HeartPulse, Users, Flame, Smile } from "lucide-react";
import React from "react";
const links = [
  ["/dashboard", "Dashboard", LayoutDashboard],
  ["/transactions", "Transactions", CalendarDays],
  ["/savings-history", "Savings History", TrendingUp],
  ["/money-planner", "Money Planner", Sparkles],
  ["/subscriptions", "Bills & Subscriptions", CreditCard],
  ["/financial-goals", "Financial Goals", Target],
  ["/finance-health", "Finance Health", HeartPulse],
  ["/split-expenses", "Split Expenses", Users],
  ["/no-spend-challenge", "No Spend Challenge", Flame],
  ["/mood-tracker", "Mood Tracker", Smile],
  ["/reports", "Reports", FileText],
  ["/categories", "Categories", Tags],
  ["/settings", "Settings", Settings]
];

export default function Layout() {
  return (
    <div className="app">
      <aside className="sidebar">
        <NavLink to="/dashboard" className="brand">
          <span className="brand-icon"><Wallet size={21} /></span>
          FinTrack
        </NavLink>

        <p className="brand-sub">Personal finance manager</p>

        <nav>
          {links.map(([to, label, Icon]) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => isActive ? "nav-link active" : "nav-link"}
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="side-note">
          <TrendingUp size={22} />
          <strong>Track your progress</strong>
          <span>Manage transactions, budgets and savings.</span>
        </div>
      </aside>

      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}