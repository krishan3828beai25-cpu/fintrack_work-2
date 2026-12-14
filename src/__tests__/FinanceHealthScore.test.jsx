import React from "react";
import { screen } from "@testing-library/react";
import FinanceHealthScore from "../pages/FinanceHealthScore";
import { renderWithProviders } from "./testUtils";

describe("FinanceHealthScore page", () => {
  test("shows insufficient data message when no financial data exists", () => {
    renderWithProviders(<FinanceHealthScore />);
    expect(screen.getByText("Insufficient financial data")).toBeInTheDocument();
  });

  test("calculates dynamic score, category breakdown, and habits from transactions", () => {
    const year = new Date().getFullYear();
    const transactions = [
      { id: 1, title: "Salary", amount: 50000, type: "income", category: "Income", date: `${year}-03-01` },
      { id: 2, title: "Rent", amount: 10000, type: "expense", category: "Other", date: `${year}-03-05` },
      { id: 3, title: "Groceries", amount: 4000, type: "expense", category: "Food", date: `${year}-03-10` },
    ];

    renderWithProviders(<FinanceHealthScore />, { transactions });

    expect(screen.getByText("Your Financial Health Overview")).toBeInTheDocument();
    expect(screen.getByText("Savings Health")).toBeInTheDocument();
    expect(screen.getByText("Spending Control")).toBeInTheDocument();
    expect(screen.getByText("Budget Management")).toBeInTheDocument();
    expect(screen.getByText("Expense Consistency")).toBeInTheDocument();
    expect(screen.getByText("Financial Discipline")).toBeInTheDocument();
    expect(screen.getByText("Excellent")).toBeInTheDocument();
  });
});
