import React from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import App from "../App";
import { FinanceProvider } from "../context/FinanceContext";

function renderApp(initialRoute = "/subscriptions", manualIncome = 10000) {
  localStorage.setItem("fintrack_manual_income", String(manualIncome));
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <FinanceProvider>
        <App />
      </FinanceProvider>
    </MemoryRouter>
  );
}

describe("Bills & Subscriptions integration with Transaction History and Dashboard", () => {
  test("paying a bill creates a centralized Debit transaction and updates Dashboard totals", async () => {
    const user = userEvent.setup();
    renderApp("/subscriptions", 10000);

    await screen.findByRole("heading", { name: "Bills & Subscriptions" }, { timeout: 5000 });

    // Switch to Bills tab
    await user.click(screen.getByRole("tab", { name: /Bills/i }));
    expect(screen.getByText("No bills found")).toBeInTheDocument();

    // Add Electricity Bill = ₹1,500 (Pending)
    await user.click(screen.getAllByRole("button", { name: /Add Bill/i })[0]);
    const modal = document.querySelector(".modal");
    await user.type(within(modal).getByPlaceholderText("e.g. Electricity Bill"), "Electricity Bill");
    await user.type(within(modal).getByLabelText(/Amount/i), "1500");
    await user.click(within(modal).getByRole("button", { name: "Add Bill" }));

    expect(screen.getAllByText("Electricity Bill").length).toBeGreaterThanOrEqual(1);

    // Mark Paid -> should automatically create a centralized transaction
    await user.click(screen.getByRole("button", { name: "Mark Paid" }));
    expect(screen.getByText(/marked as Paid and recorded in Transaction History/i)).toBeInTheDocument();

    // Verify Transaction History shows Electricity Bill (-₹1,500)
    await user.click(screen.getByRole("link", { name: "Transactions" }));
    await screen.findByRole("heading", { name: "Transactions" }, { timeout: 5000 });
    const txList = document.querySelector(".transactions");
    expect(within(txList).getByText("Electricity Bill")).toBeInTheDocument();
    expect(within(txList).getByText("-₹1,500")).toBeInTheDocument();

    // Verify Dashboard updated automatically: Income ₹10,000, Expense ₹1,500, Savings ₹8,500
    await user.click(screen.getByRole("link", { name: "Dashboard" }));
    await screen.findByRole("heading", { name: "Dashboard" }, { timeout: 5000 });
    const cards = document.querySelector(".cards");
    expect(within(cards).getByText("₹1,500")).toBeInTheDocument();
    expect(within(cards).getByText("₹8,500")).toBeInTheDocument();
  });

  test("paying a subscription creates a centralized Debit transaction and supports pause/resume", async () => {
    const user = userEvent.setup();
    renderApp("/subscriptions", 5000);

    await screen.findByRole("heading", { name: "Bills & Subscriptions" }, { timeout: 5000 });

    // Add Netflix = ₹199
    await user.click(screen.getByRole("button", { name: /Add Transaction/i }));
    const modal = document.querySelector(".modal");
    await user.click(within(modal).getByRole("button", { name: "Netflix" }));
    await user.type(within(modal).getByLabelText(/Amount/i), "199");
    await user.click(within(modal).getByRole("button", { name: "Add subscription" }));

    expect(screen.getByText("Netflix")).toBeInTheDocument();

    // Pay subscription
    await user.click(screen.getByRole("button", { name: "Pay" }));

    // Pause and resume
    const table = document.querySelector(".data-table");
    await user.click(screen.getByRole("button", { name: "Pause subscription" }));
    expect(within(table).getByText("Paused")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Resume subscription" }));
    expect(within(table).getByText("Active")).toBeInTheDocument();

    // Verify Transaction History shows Netflix Subscription (-₹199)
    await user.click(screen.getByRole("link", { name: "Transactions" }));
    await screen.findByRole("heading", { name: "Transactions" }, { timeout: 5000 });
    const txList = document.querySelector(".transactions");
    expect(within(txList).getByText("Netflix Subscription")).toBeInTheDocument();
    expect(within(txList).getByText("-₹199")).toBeInTheDocument();

    // Verify Dashboard updated automatically: Expense ₹199, Savings ₹4,801
    await user.click(screen.getByRole("link", { name: "Dashboard" }));
    await screen.findByRole("heading", { name: "Dashboard" }, { timeout: 5000 });
    const cards = document.querySelector(".cards");
    expect(within(cards).getByText("₹199")).toBeInTheDocument();
    expect(within(cards).getByText("₹4,801")).toBeInTheDocument();
  });
});
