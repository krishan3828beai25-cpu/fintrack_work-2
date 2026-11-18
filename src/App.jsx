import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import Transactions from "./pages/Transactions";
import SavingsHistory from "./pages/SavingsHistory";
import Reports from "./pages/Reports";
import Categories from "./pages/Categories";
import Settings from "./pages/Settings";
import NotFound from "./pages/NotFound";
import MoneyPlanner from "./pages/MoneyPlanner";
import Subscriptions from "./pages/Subscriptions";
import FinancialGoals from "./pages/FinancialGoals";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="transactions" element={<Transactions />} />
        <Route path="savings-history" element={<SavingsHistory />} />
        <Route path="money-planner" element={<MoneyPlanner />} />
        <Route path="subscriptions" element={<Subscriptions />} />
        <Route path="financial-goals" element={<FinancialGoals />} />
        <Route path="reports" element={<Reports />} />
        <Route path="categories" element={<Categories />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}