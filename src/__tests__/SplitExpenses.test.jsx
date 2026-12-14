import React from "react";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SplitExpenses from "../pages/SplitExpenses";
import { renderWithProviders } from "./testUtils";

describe("SplitExpenses page", () => {
  test("renders empty state when no groups exist", () => {
    renderWithProviders(<SplitExpenses />);
    expect(screen.getByText("No split groups yet")).toBeInTheDocument();
  });

  test("creates a group, adds equal expense, computes who owes whom, and marks settlement paid", async () => {
    const user = userEvent.setup();
    renderWithProviders(<SplitExpenses />);

    // Create group "Goa Trip" with Krishna, Rahul, Aman
    await user.click(screen.getByRole("button", { name: /New Group/i }));
    const groupModal = document.querySelector(".modal");
    await user.type(within(groupModal).getByPlaceholderText("e.g. Goa Trip"), "Goa Trip");

    const memberInput = within(groupModal).getByPlaceholderText("e.g. Krishna");
    await user.type(memberInput, "Krishna");
    await user.click(within(groupModal).getByRole("button", { name: "Add" }));
    await user.type(memberInput, "Rahul");
    await user.click(within(groupModal).getByRole("button", { name: "Add" }));
    await user.type(memberInput, "Aman");
    await user.click(within(groupModal).getByRole("button", { name: "Add" }));

    await user.click(within(groupModal).getByRole("button", { name: "Create Group" }));

    expect(screen.getByRole("heading", { name: "Goa Trip" })).toBeInTheDocument();

    // Add Hotel = ₹3000 paid by Krishna, shared equally
    await user.click(screen.getByRole("button", { name: /Add Shared Expense/i }));
    const expModal = document.querySelector(".modal");
    await user.type(within(expModal).getByPlaceholderText("e.g. Hotel"), "Hotel");
    await user.type(within(expModal).getByLabelText(/Amount/i), "3000");
    await user.click(within(expModal).getByRole("button", { name: "Add Expense" }));

    expect(screen.getByText("Hotel")).toBeInTheDocument();
    const settlementList = document.querySelector(".settlement-list");
    expect(within(settlementList).getByText(/Rahul/)).toBeInTheDocument();
    expect(within(settlementList).getByText(/Aman/)).toBeInTheDocument();

    // Mark first settlement paid
    const markPaidButtons = screen.getAllByRole("button", { name: "Mark Paid" });
    expect(markPaidButtons).toHaveLength(2);
    await user.click(markPaidButtons[0]);
    expect(screen.getAllByRole("button", { name: "Mark Paid" })).toHaveLength(1);
  });

  test("validates unequal split amounts must equal total amount", async () => {
    const user = userEvent.setup();
    renderWithProviders(<SplitExpenses />, {
      groups: [{ id: "g1", name: "Roommates", members: ["A", "B"] }],
    });

    await user.click(screen.getByRole("button", { name: /Add Shared Expense/i }));
    const expModal = document.querySelector(".modal");
    await user.type(within(expModal).getByPlaceholderText("e.g. Hotel"), "WiFi");
    await user.type(within(expModal).getByLabelText(/Amount/i), "1000");
    await user.selectOptions(within(expModal).getByLabelText(/Split Type/i), "unequal");

    const customInputs = within(expModal).getAllByPlaceholderText("0");
    await user.type(customInputs[0], "400");
    await user.type(customInputs[1], "400");
    await user.click(within(expModal).getByRole("button", { name: "Add Expense" }));

    expect(screen.getByRole("alert")).toHaveTextContent(/must equal total amount/i);
  });
});
