import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TransactionList from "../components/TransactionList";

describe("TransactionList", () => {
  test("renders empty state when there are no transactions", () => {
    render(<TransactionList transactions={[]} onDelete={jest.fn()} />);
    expect(screen.getByText("No transactions found.")).toBeInTheDocument();
  });

  test("renders income and expense items and triggers onDelete with transaction id", async () => {
    const user = userEvent.setup();
    const onDelete = jest.fn();
    const transactions = [
      {
        id: 101,
        title: "Freelance Work",
        amount: 8000,
        type: "income",
        category: "Income",
        date: "2026-04-02",
        note: "Client A",
      },
      {
        id: 102,
        title: "Lunch",
        amount: 250,
        type: "expense",
        category: "Food",
        date: "2026-04-03",
        note: "",
      },
    ];

    render(<TransactionList transactions={transactions} onDelete={onDelete} />);

    expect(screen.getByText("Freelance Work")).toBeInTheDocument();
    expect(screen.getByText("+₹8,000")).toBeInTheDocument();
    expect(screen.getByText("Lunch")).toBeInTheDocument();
    expect(screen.getByText("-₹250")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Delete Lunch" }));
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledWith(102);
  });
});
