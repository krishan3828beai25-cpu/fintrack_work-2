import React from "react";
import { render, screen } from "@testing-library/react";
import StatCard from "../components/StatCard";

describe("StatCard", () => {
  test("renders title, value, icon, and tone class", () => {
    const { container } = render(
      <StatCard
        title="Total Income"
        value="₹25,000"
        icon={<span data-testid="card-icon">₹</span>}
        tone="income"
      />
    );

    expect(screen.getByText("Total Income")).toBeInTheDocument();
    expect(screen.getByText("₹25,000")).toBeInTheDocument();
    expect(screen.getByTestId("card-icon")).toBeInTheDocument();
    expect(container.firstChild).toHaveClass("stat", "income");
  });
});
