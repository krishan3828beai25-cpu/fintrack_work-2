import React from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import App from "../App";
import { FinanceProvider } from "../context/FinanceContext";

function renderApp(initialRoute = "/dashboard") {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <FinanceProvider>
        <App />
      </FinanceProvider>
    </MemoryRouter>
  );
}

describe("App routing and lazy loading", () => {
  test("shows Suspense loading fallback and renders Dashboard", async () => {
    renderApp("/dashboard");
    expect(screen.getByRole("status")).toHaveTextContent("Loading page...");
    expect(
      await screen.findByRole("heading", { name: "Dashboard" }, { timeout: 5000 })
    ).toBeInTheDocument();
  });

  test("navigates across pages via sidebar links", async () => {
    const user = userEvent.setup();
    renderApp("/dashboard");

    await screen.findByRole("heading", { name: "Dashboard" }, { timeout: 5000 });

    await user.click(screen.getByRole("link", { name: "Transactions" }));
    expect(
      await screen.findByRole("heading", { name: "Transactions" }, { timeout: 5000 })
    ).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "Bills & Subscriptions" }));
    expect(
      await screen.findByRole("heading", { name: "Bills & Subscriptions" }, { timeout: 5000 })
    ).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "Financial Goals" }));
    expect(
      await screen.findByRole("heading", { name: "Financial Goals" }, { timeout: 5000 })
    ).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "Finance Health" }));
    expect(
      await screen.findByRole("heading", { name: "Finance Health Score" }, { timeout: 5000 })
    ).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "Split Expenses" }));
    expect(
      await screen.findByRole("heading", { name: "Split Expenses" }, { timeout: 5000 })
    ).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "No Spend Challenge" }));
    expect(
      await screen.findByRole("heading", { name: "No Spend Challenge" }, { timeout: 5000 })
    ).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "Mood Tracker" }));
    expect(
      await screen.findByRole("heading", { name: "Spending Mood Tracker" }, { timeout: 5000 })
    ).toBeInTheDocument();
  });

  test("renders 404 NotFound page for unknown routes", async () => {
    renderApp("/unknown-route");
    expect(await screen.findByText("404", {}, { timeout: 5000 })).toBeInTheDocument();
    expect(screen.getByText("Page Not Found")).toBeInTheDocument();
  });
});
