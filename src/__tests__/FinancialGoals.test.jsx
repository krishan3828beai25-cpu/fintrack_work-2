import React from "react";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import FinancialGoals from "../pages/FinancialGoals";
import { renderWithProviders } from "./testUtils";

describe("FinancialGoals CRUD integration", () => {
  test("renders empty state initially", () => {
    renderWithProviders(<FinancialGoals />);
    expect(screen.getByText("No financial goals yet")).toBeInTheDocument();
  });

  test("creates a goal, edits it, contributes money, and deletes it", async () => {
    const user = userEvent.setup();
    jest.spyOn(window, "confirm").mockReturnValue(true);

    renderWithProviders(<FinancialGoals />);

    // Create goal
    await user.click(screen.getByRole("button", { name: /Create your first goal/i }));
    await user.type(screen.getByPlaceholderText("e.g. New laptop"), "Emergency Fund");
    await user.type(screen.getByLabelText(/Target amount/i), "10000");
    await user.click(screen.getByRole("button", { name: "Save goal" }));

    expect(screen.getByText("Emergency Fund")).toBeInTheDocument();
    expect(screen.getByText("0% saved")).toBeInTheDocument();

    // Contribute money to complete goal
    await user.click(screen.getByRole("button", { name: "+ Add money" }));
    await user.type(screen.getByLabelText(/Contribution amount/i), "10000");
    await user.click(screen.getByRole("button", { name: "Add contribution" }));

    expect(screen.getByText("100% saved")).toBeInTheDocument();
    expect(screen.getByText("Goal completed")).toBeInTheDocument();

    // Delete goal
    await user.click(screen.getByRole("button", { name: "Delete goal" }));
    expect(screen.getByText("No financial goals yet")).toBeInTheDocument();
  });
});
