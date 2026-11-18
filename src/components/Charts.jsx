import React from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { formatMoney } from "../utils/finance";

const colors = ["#2563eb", "#16a34a", "#f97316", "#7c3aed", "#dc2626", "#0891b2", "#e11d48", "#ca8a04"];

export function IncomeExpenseChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="month" />
        <YAxis tickFormatter={v => `₹${v / 1000}k`} />
        <Tooltip formatter={v => formatMoney(v)} />
        <Legend />
        <Bar dataKey="income" name="Income" fill="#2563eb" />
        <Bar dataKey="expense" name="Expense" fill="#f97316" />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function SavingLossChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="month" />
        <YAxis tickFormatter={v => `₹${v / 1000}k`} />
        <Tooltip formatter={v => formatMoney(v)} />
        <Line dataKey="saving" name="Saving / Loss" stroke="#16a34a" strokeWidth={3} />
      </LineChart>
    </ResponsiveContainer>
  );
}

// Pie chart for the complete transaction split: Income vs Expense.
export function TransactionTypePieChart({ data }) {
  if (!data.length) return <div className="empty">No transaction data.</div>;

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          outerRadius={95}
          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
        >
          {data.map((item, i) => (
            <Cell key={item.name} fill={item.name === "Income" ? "#2563eb" : "#f97316"} />
          ))}
        </Pie>
        <Tooltip formatter={v => formatMoney(v)} />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}

// Despite the historic component name, this chart can display any transaction categories.
export function ExpenseCategoryChart({ data }) {
  if (!data.length) return <div className="empty">No transaction data.</div>;

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" outerRadius={95} label>
          {data.map((item, i) => (
            <Cell key={item.name} fill={colors[i % colors.length]} />
          ))}
        </Pie>
        <Tooltip formatter={v => formatMoney(v)} />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  );
}
