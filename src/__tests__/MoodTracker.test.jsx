import React from "react";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MoodTracker from "../pages/MoodTracker";
import { renderWithProviders } from "./testUtils";

describe("MoodTracker page", () => {
  test("renders empty state when no mood entries exist", () => {
    renderWithProviders(<MoodTracker />);
    expect(screen.getByText("No mood entries yet")).toBeInTheDocument();
  });

  test("logs, edits, and deletes a mood entry", async () => {
    const user = userEvent.setup();
    jest.spyOn(window, "confirm").mockReturnValue(true);

    renderWithProviders(<MoodTracker />);

    // Add mood entry
    await user.click(screen.getByRole("button", { name: /Log Your First Mood/i }));
    const modal = document.querySelector(".modal");
    await user.click(within(modal).getByRole("button", { name: "Stressed" }));
    await user.type(within(modal).getByPlaceholderText("0"), "600");
    await user.selectOptions(within(modal).getByLabelText(/Purchase Type/i), "unplanned");
    await user.type(within(modal).getByPlaceholderText("Optional reflection..."), "Late night order");
    await user.click(within(modal).getByRole("button", { name: "Save Mood Entry" }));

    expect(screen.getByText("Late night order")).toBeInTheDocument();
    expect(screen.getByText("Unplanned")).toBeInTheDocument();

    // Edit mood entry
    await user.click(screen.getByRole("button", { name: "Edit mood entry" }));
    const editModal = document.querySelector(".modal");
    const noteInput = within(editModal).getByPlaceholderText("Optional reflection...");
    await user.clear(noteInput);
    await user.type(noteInput, "Updated note");
    await user.click(within(editModal).getByRole("button", { name: "Save Changes" }));

    expect(screen.getByText("Updated note")).toBeInTheDocument();

    // Delete mood entry
    await user.click(screen.getByRole("button", { name: "Delete mood entry" }));
    expect(screen.getByText("No mood entries yet")).toBeInTheDocument();
  });
});
