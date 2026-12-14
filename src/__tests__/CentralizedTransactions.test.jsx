import React from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import App from "../App";
import { FinanceProvider } from "../context/FinanceContext";

function renderFullApp(initialRoute = "/dashboard") {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <FinanceProvider>
        <App />
      </FinanceProvider>
    </MemoryRouter>
  );
}

describe("Centralized Transaction Management across pages", () => {
  test("adding credit & debit, editing, deleting, and cross-page sync with Dashboard & LocalStorage", async () => {
    const user = userEvent.setup();
    jest.spyOn(window, "confirm").mockReturnValue(true);

    const { unmount } = renderFullApp("/transactions");

    // Test 1: Add ₹5,000 income from Transactions
    await screen.findByRole("heading", { name: "Transactions" }, { timeout: 5000 });
    await user.click(screen.getByRole("button", { name: /Add Transaction/i }));
    const addModal = document.querySelector(".modal");
    await user.type(within(addModal).getByPlaceholderText("e.g. Pocket Money"), "Freelance Project");
    await user.type(within(addModal).getByLabelText(/Amount/i), "5000");
    await user.selectOptions(within(addModal).getByLabelText(/Type/i), "income");
    await user.click(within(addModal).getByRole("button", { name: "Save Transaction" }));

    expect(screen.getByText("+₹5,000")).toBeInTheDocument();

    // Test 2: Add ₹1,000 expense
    await user.click(screen.getByRole("button", { name: /Add Transaction/i }));
    const expModal = document.querySelector(".modal");
    await user.type(within(expModal).getByPlaceholderText("e.g. Pocket Money"), "Groceries");
    await user.type(within(expModal).getByLabelText(/Amount/i), "1000");
    await user.click(within(expModal).getByRole("button", { name: "Save Transaction" }));

    expect(screen.getByText("-₹1,000")).toBeInTheDocument();

    // Navigate to Dashboard and verify automatic totals: Income ₹5,000, Expense ₹1,000, Savings ₹4,000
    await user.click(screen.getByRole("link", { name: "Dashboard" }));
    await screen.findByRole("heading", { name: "Dashboard" }, { timeout: 5000 });
    let cards = document.querySelector(".cards");
    expect(within(cards).getByText("₹5,000")).toBeInTheDocument();
    expect(within(cards).getByText("₹1,000")).toBeInTheDocument();
    expect(within(cards).getByText("₹4,000")).toBeInTheDocument();

    // Test 3: Edit ₹1,000 expense to ₹700 on Transactions page
    await user.click(screen.getByRole("link", { name: "Transactions" }));
    await screen.findByRole("heading", { name: "Transactions" }, { timeout: 5000 });
    await user.click(screen.getByRole("button", { name: "Edit Groceries" }));
    const amtInput = screen.getByLabelText(/Amount/i);
    await user.clear(amtInput);
    await user.type(amtInput, "700");
    await user.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(screen.getByText("-₹700")).toBeInTheDocument();

    // Verify Dashboard updated automatically: Expense ₹700, Savings ₹4,300
    await user.click(screen.getByRole("link", { name: "Dashboard" }));
    await screen.findByRole("heading", { name: "Dashboard" }, { timeout: 5000 });
    cards = document.querySelector(".cards");
    expect(within(cards).getByText("₹700")).toBeInTheDocument();
    expect(within(cards).getByText("₹4,300")).toBeInTheDocument();

    // Test 6: Simulate browser refresh (unmount + remount from localStorage)
    unmount();
    renderFullApp("/dashboard");
    await screen.findByRole("heading", { name: "Dashboard" }, { timeout: 5000 });
    cards = document.querySelector(".cards");
    expect(within(cards).getByText("₹5,000")).toBeInTheDocument();
    expect(within(cards).getByText("₹700")).toBeInTheDocument();
    expect(within(cards).getByText("₹4,300")).toBeInTheDocument();

    // Test 4: Delete the ₹700 expense and verify Dashboard updates to Savings ₹5,000
    await user.click(screen.getByRole("link", { name: "Transactions" }));
    await screen.findByRole("heading", { name: "Transactions" }, { timeout: 5000 });
    await user.click(screen.getByRole("button", { name: "Delete Groceries" }));
    expect(screen.queryByText("Groceries")).not.toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "Dashboard" }));
    await screen.findByRole("heading", { name: "Dashboard" }, { timeout: 5000 });
    cards = document.querySelector(".cards");
    expect(within(cards).getAllByText("₹5,000").length).toBeGreaterThanOrEqual(2);
    expect(within(cards).getByText("₹0")).toBeInTheDocument();
  });
});
