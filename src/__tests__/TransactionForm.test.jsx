import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TransactionForm from "../components/TransactionForm";

describe("TransactionForm", () => {
  test("validates empty title and non-positive amount before submitting", async () => {
    const user = userEvent.setup();
    const onAdd = jest.fn();
    const onClose = jest.fn();

    render(<TransactionForm onAdd={onAdd} onClose={onClose} />);

    // Submit with empty title
    await user.click(screen.getByRole("button", { name: "Save Transaction" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Please enter a transaction title.");
    expect(onAdd).not.toHaveBeenCalled();

    // Fill title but leave amount invalid (0)
    await user.type(screen.getByPlaceholderText("e.g. Pocket Money"), "Coffee");
    await user.click(screen.getByRole("button", { name: "Save Transaction" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Amount must be greater than 0.");
    expect(onAdd).not.toHaveBeenCalled();
  });

  test("submits valid transaction and closes modal", async () => {
    const user = userEvent.setup();
    const onAdd = jest.fn();
    const onClose = jest.fn();

    render(<TransactionForm onAdd={onAdd} onClose={onClose} />);

    await user.type(screen.getByPlaceholderText("e.g. Pocket Money"), "Books");
    const amountInput = screen.getByLabelText(/Amount/i);
    await user.type(amountInput, "450");
    await user.selectOptions(screen.getByLabelText(/Category/i), "Education");
    await user.click(screen.getByRole("button", { name: "Save Transaction" }));

    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Books",
        amount: "450",
        type: "expense",
        category: "Education",
      })
    );
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test("calls onClose when close button is clicked", async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();

    render(<TransactionForm onAdd={jest.fn()} onClose={onClose} />);
    await user.click(screen.getByRole("button", { name: "Close modal" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
