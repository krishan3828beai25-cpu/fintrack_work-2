import React from "react";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { FinanceProvider } from "../context/FinanceContext";

export function renderWithProviders(
  ui,
  {
    route = "/dashboard",
    transactions = [],
    subscriptions = [],
    bills = [],
    financialGoals = [],
    groups = [],
    sharedExpenses = [],
    settlements = [],
    challenges = [],
    moodEntries = [],
    manualIncome = 0,
  } = {}
) {
  localStorage.setItem("fintrack_transactions", JSON.stringify(transactions));
  localStorage.setItem("fintrack_subscriptions", JSON.stringify(subscriptions));
  localStorage.setItem("fintrack_bills", JSON.stringify(bills));
  localStorage.setItem("fintrack_financial_goals", JSON.stringify(financialGoals));
  localStorage.setItem("fintrack_groups", JSON.stringify(groups));
  localStorage.setItem("fintrack_shared_expenses", JSON.stringify(sharedExpenses));
  localStorage.setItem("fintrack_settlements", JSON.stringify(settlements));
  localStorage.setItem("fintrack_challenges", JSON.stringify(challenges));
  localStorage.setItem("fintrack_mood_entries", JSON.stringify(moodEntries));
  localStorage.setItem("fintrack_manual_income", String(manualIncome));

  return render(
    <MemoryRouter initialEntries={[route]}>
      <FinanceProvider>{ui}</FinanceProvider>
    </MemoryRouter>
  );
}
