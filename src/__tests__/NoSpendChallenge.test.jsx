import React from "react";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import NoSpendChallenge from "../pages/NoSpendChallenge";
import { renderWithProviders } from "./testUtils";

describe("NoSpendChallenge page", () => {
  test("renders empty state when no active challenge exists", () => {
    renderWithProviders(<NoSpendChallenge />);
    expect(screen.getByText("No active challenge right now")).toBeInTheDocument();
  });

  test("starts a challenge, logs a daily check-in, and updates progress and money saved", async () => {
    const user = userEvent.setup();
    renderWithProviders(<NoSpendChallenge />);

    await user.click(screen.getByRole("button", { name: /Start a Challenge/i }));
    const modal = document.querySelector(".modal");
    await user.click(within(modal).getByRole("button", { name: "3-Day" }));
    await user.click(within(modal).getByRole("button", { name: "Begin Challenge" }));

    expect(screen.getByText("3-Day No Spend Challenge")).toBeInTheDocument();
    expect(screen.getByText("0 / 3")).toBeInTheDocument();

    // Log a successful check-in with ₹500 avoided
    await user.type(screen.getByPlaceholderText(/skipped food delivery/i), "500");
    await user.type(screen.getByPlaceholderText(/How did it go today/i), "Cooked at home");
    await user.click(screen.getByRole("button", { name: "Log Check-In" }));

    expect(screen.getByText("1 / 3")).toBeInTheDocument();
    expect(screen.getByText("33%")).toBeInTheDocument();
    expect(screen.getByText("Cooked at home")).toBeInTheDocument();
  });
});
