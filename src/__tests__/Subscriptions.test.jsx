import React from "react";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Subscriptions from "../pages/Subscriptions";
import { renderWithProviders } from "./testUtils";

describe("Subscriptions CRUD integration", () => {
  test("renders empty state when no subscriptions exist", () => {
    renderWithProviders(<Subscriptions />);
    expect(screen.getByText("No subscriptions found")).toBeInTheDocument();
  });

  test("adds, edits, and deletes a subscription", async () => {
    const user = userEvent.setup();
    jest.spyOn(window, "confirm").mockReturnValue(true);

    renderWithProviders(<Subscriptions />);

    // Add
    await user.click(screen.getByRole("button", { name: /Add Transaction/i }));
    const modal = document.querySelector(".modal");
    await user.type(within(modal).getByPlaceholderText("e.g. Spotify, rent, mobile recharge"), "Netflix");
    await user.type(within(modal).getByLabelText(/Amount/i), "499");
    await user.click(within(modal).getByRole("button", { name: "Add subscription" }));

    expect(screen.getByText("Netflix")).toBeInTheDocument();
    expect(screen.getByText("Subscription saved successfully.")).toBeInTheDocument();

    // Edit
    await user.click(screen.getByRole("button", { name: "Edit subscription" }));
    const nameInput = screen.getByPlaceholderText("e.g. Spotify, rent, mobile recharge");
    await user.clear(nameInput);
    await user.type(nameInput, "Netflix Premium");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(screen.getByText("Netflix Premium")).toBeInTheDocument();

    // Delete
    await user.click(screen.getByRole("button", { name: "Delete subscription" }));
    expect(screen.queryByText("Netflix Premium")).not.toBeInTheDocument();
    expect(screen.getByText("No subscriptions found")).toBeInTheDocument();
  });
});
