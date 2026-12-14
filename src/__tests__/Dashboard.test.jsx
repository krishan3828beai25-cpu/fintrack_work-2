import React from "react";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Dashboard from "../pages/Dashboard";
import { renderWithProviders } from "./testUtils";

describe("Dashboard integration", () => {
  test("displays empty state when no transactions exist", () => {
    renderWithProviders(<Dashboard />);
    expect(screen.getByText("No transactions yet")).toBeInTheDocument();
  });

  test("calculates totals correctly from manual income and transactions", () => {
    const year = new Date().getFullYear();
    const transactions = [
      { id: 1, title: "Bonus", amount: 5000, type: "income", category: "Income", date: `${year}-03-10` },
      { id: 2, title: "Groceries", amount: 2500, type: "expense", category: "Food", date: `${year}-03-12` },
    ];

    renderWithProviders(<Dashboard />, { transactions, manualIncome: 20000 });

    const cards = document.querySelector(".cards");
    expect(within(cards).getByText("₹25,000")).toBeInTheDocument();
    expect(within(cards).getByText("₹2,500")).toBeInTheDocument();
    expect(within(cards).getByText("₹22,500")).toBeInTheDocument();
    expect(within(cards).getByText("2")).toBeInTheDocument();
  });

  test("shows Loss when expenses exceed total income", () => {
    const year = new Date().getFullYear();
    const transactions = [
      { id: 1, title: "Laptop", amount: 15000, type: "expense", category: "Shopping", date: `${year}-02-01` },
    ];
    renderWithProviders(<Dashboard />, { transactions, manualIncome: 5000 });

    expect(screen.getByText("Loss")).toBeInTheDocument();
    expect(screen.getByText("₹10,000")).toBeInTheDocument();
  });

  test("validates manual income input and updates total income on valid submit", async () => {
    const user = userEvent.setup();
    renderWithProviders(<Dashboard />);

    const incomeInput = screen.getByLabelText("Total income");
    await user.clear(incomeInput);
    await user.click(screen.getByRole("button", { name: "Save Income" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Please enter a valid non-negative income amount."
    );

    await user.type(incomeInput, "15000");
    await user.click(screen.getByRole("button", { name: "Save Income" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    const cards = document.querySelector(".cards");
    expect(within(cards).getAllByText("₹15,000").length).toBeGreaterThanOrEqual(1);
  });

  test("adds and deletes a transaction from Dashboard and updates totals", async () => {
    const user = userEvent.setup();
    renderWithProviders(<Dashboard />, { manualIncome: 10000 });

    await user.click(screen.getByRole("button", { name: /Add Transaction/i }));
    await user.type(screen.getByPlaceholderText("e.g. Pocket Money"), "Dinner");
    await user.type(screen.getByLabelText(/Amount/i), "1200");
    await user.click(screen.getByRole("button", { name: "Save Transaction" }));

    expect(screen.getByText("Dinner")).toBeInTheDocument();
    const cards = document.querySelector(".cards");
    expect(within(cards).getByText("₹1,200")).toBeInTheDocument();
    expect(within(cards).getByText("₹8,800")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Delete Dinner" }));
    expect(screen.queryByText("Dinner")).not.toBeInTheDocument();
    expect(screen.getByText("No transactions yet")).toBeInTheDocument();
  });
});
