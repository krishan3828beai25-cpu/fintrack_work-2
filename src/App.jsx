import React, { Suspense, lazy } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/Layout";
import PageLoader from "./components/PageLoader";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Transactions = lazy(() => import("./pages/Transactions"));
const SavingsHistory = lazy(() => import("./pages/SavingsHistory"));
const Reports = lazy(() => import("./pages/Reports"));
const Categories = lazy(() => import("./pages/Categories"));
const Settings = lazy(() => import("./pages/Settings"));
const NotFound = lazy(() => import("./pages/NotFound"));
const MoneyPlanner = lazy(() => import("./pages/MoneyPlanner"));
const Subscriptions = lazy(() => import("./pages/Subscriptions"));
const FinancialGoals = lazy(() => import("./pages/FinancialGoals"));
const FinanceHealthScore = lazy(() => import("./pages/FinanceHealthScore"));
const SplitExpenses = lazy(() => import("./pages/SplitExpenses"));
const NoSpendChallenge = lazy(() => import("./pages/NoSpendChallenge"));
const MoodTracker = lazy(() => import("./pages/MoodTracker"));

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="transactions" element={<Transactions />} />
          <Route path="savings-history" element={<SavingsHistory />} />
          <Route path="money-planner" element={<MoneyPlanner />} />
          <Route path="subscriptions" element={<Subscriptions />} />
          <Route path="financial-goals" element={<FinancialGoals />} />
          <Route path="finance-health" element={<FinanceHealthScore />} />
          <Route path="split-expenses" element={<SplitExpenses />} />
          <Route path="no-spend-challenge" element={<NoSpendChallenge />} />
          <Route path="mood-tracker" element={<MoodTracker />} />
          <Route path="reports" element={<Reports />} />
          <Route path="categories" element={<Categories />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}