import React from "react";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Transactions from "../pages/Transactions";
import { renderWithProviders } from "./testUtils";

describe("Transactions page integration", () => {
  const sampleTransactions = [
    { id: 1, title: "Salary", amount: 30000, type: "income", category: "Income", date: "2026-04-01", note: "" },
    { id: 2, title: "Groceries", amount: 1500, type: "expense", category: "Food", date: "2026-04-05", note: "" },
    { id: 3, title: "Bus Pass", amount: 500, type: "expense", category: "Travel", date: "2026-04-06", note: "" },
  ];

  test("filters by search query and transaction type", async () => {
    const user = userEvent.setup();
    renderWithProviders(<Transactions />, { transactions: sampleTransactions });

    const list = document.querySelector(".transactions");
    expect(within(list).getByText("Salary")).toBeInTheDocument();
    expect(within(list).getByText("Groceries")).toBeInTheDocument();
    expect(within(list).getByText("Bus Pass")).toBeInTheDocument();

    // Filter by type: expense only
    await user.selectOptions(screen.getByDisplayValue("All types"), "expense");
    expect(within(list).queryByText("Salary")).not.toBeInTheDocument();
    expect(within(list).getByText("Groceries")).toBeInTheDocument();

    // Search for "Bus"
    await user.type(screen.getByPlaceholderText("Search description or category..."), "Bus");
    expect(within(list).queryByText("Groceries")).not.toBeInTheDocument();
    expect(within(list).getByText("Bus Pass")).toBeInTheDocument();
  });

  test("supports pagination when more than 8 transactions exist", async () => {
    const user = userEvent.setup();
    const many = Array.from({ length: 10 }, (_, i) => ({
      id: i + 1,
      title: `Item ${i + 1}`,
      amount: 100 * (i + 1),
      type: "expense",
      category: "Food",
      date: `2026-04-${String(i + 1).padStart(2, "0")}`,
    }));

    renderWithProviders(<Transactions />, { transactions: many });

    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Next" }));
    expect(screen.getByText("Page 2 of 2")).toBeInTheDocument();
  });

  test("adds, edits, views, and deletes a transaction on Transactions page", async () => {
    const user = userEvent.setup();
    jest.spyOn(window, "confirm").mockReturnValue(true);
    renderWithProviders(<Transactions />);

    await user.click(screen.getByRole("button", { name: /Add Transaction/i }));
    await user.type(screen.getByPlaceholderText("e.g. Pocket Money"), "Textbook");
    await user.type(screen.getByLabelText(/Amount/i), "850");
    await user.click(screen.getByRole("button", { name: "Save Transaction" }));

    expect(screen.getByText("Textbook")).toBeInTheDocument();

    // Edit
    await user.click(screen.getByRole("button", { name: "Edit Textbook" }));
    const amountInput = screen.getByLabelText(/Amount/i);
    await user.clear(amountInput);
    await user.type(amountInput, "700");
    await user.click(screen.getByRole("button", { name: "Save Changes" }));
    expect(screen.getByText("-₹700")).toBeInTheDocument();

    // View details
    await user.click(screen.getByRole("button", { name: "View Textbook" }));
    expect(screen.getByRole("dialog", { name: "Transaction Details" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close details" }));

    // Delete
    await user.click(screen.getByRole("button", { name: "Delete Textbook" }));
    expect(screen.getByText("No transactions found.")).toBeInTheDocument();
  });
});
