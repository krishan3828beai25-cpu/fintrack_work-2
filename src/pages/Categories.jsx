import React from "react";
import PageHeader from "../components/PageHeader";
import PanelHeader from "../components/PanelHeader";
import { useFinance } from "../context/FinanceContext";
import { formatMoney, isExpenseTransaction } from "../utils/finance";

export default function Categories() {
  const { transactions } = useFinance();
  const categories = {};

  transactions.filter(isExpenseTransaction).forEach(t => {
    categories[t.category] = (categories[t.category] || 0) + Number(t.amount);
  });

  const data = Object.entries(categories)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const max = data[0]?.value || 1;

  return (
    <>
      <PageHeader title="Categories" />

      <section className="panel">
        <PanelHeader title="Expense Categories" subtitle="Total spending grouped by category" />

        {data.length ? (
          <div className="category-list">
            {data.map(item => (
              <div className="category-row" key={item.name}>
                <strong>{item.name}</strong>
                <span>{formatMoney(item.value)}</span>
                <div className="category-track">
                  <i style={{ width: `${Math.max(5, item.value / max * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty">No expense categories yet.</div>
        )}
      </section>
    </>
  );
}