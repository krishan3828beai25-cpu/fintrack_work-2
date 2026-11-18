import React, { useState } from "react";
import { X } from "lucide-react";

export default function TransactionForm({ onClose, onAdd }) {
  const [form, setForm] = useState({
    title: "",
    amount: "",
    type: "expense",
    category: "Food",
    date: new Date().toISOString().slice(0, 10),
    note: ""
  });

  const change = e => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = e => {
    e.preventDefault();
    if (!form.title || Number(form.amount) <= 0) return;
    onAdd(form);
    onClose();
  };

  return (
    <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <form className="modal" onSubmit={submit}>
        <div className="modal-head">
          <div>
            <h2>Add Transaction</h2>
            <p>Credit/Income adds to Total Income; Debit/Expense is subtracted from it.</p>
          </div>
          <button type="button" onClick={onClose}><X /></button>
        </div>

        <label>Title
          <input name="title" value={form.title} onChange={change} placeholder="e.g. Pocket Money" required />
        </label>

        <div className="form-row">
          <label>Amount (₹)
            <input name="amount" type="number" min="1" value={form.amount} onChange={change} required />
          </label>
          <label>Date
            <input name="date" type="date" value={form.date} onChange={change} required />
          </label>
        </div>

        <div className="form-row">
          <label>Type
            <select name="type" value={form.type} onChange={change}>
              <option value="expense">Debit / Expense</option>
              <option value="income">Credit / Income</option>
            </select>
          </label>
          <label>Category
            <select name="category" value={form.category} onChange={change}>
              <option>Food</option>
              <option>Education</option>
              <option>Travel</option>
              <option>Shopping</option>
              <option>Entertainment</option>
              <option>Income</option>
              <option>Other</option>
            </select>
          </label>
        </div>

        <label>Note
          <input name="note" value={form.note} onChange={change} placeholder="Optional note" />
        </label>

        <button className="submit-btn">Save Transaction</button>
      </form>
    </div>
  );
}