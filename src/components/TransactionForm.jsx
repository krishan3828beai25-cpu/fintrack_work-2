import React, { memo, useCallback, useState } from "react";
import { X } from "lucide-react";
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  isIncomeTransaction,
} from "../utils/finance";

const PAYMENT_METHODS = ["", "UPI", "Cash", "Card", "Bank Transfer", "Net Banking", "Other"];

const TransactionForm = memo(function TransactionForm({
  onClose,
  onAdd,
  initialData = null,
  source = "Add Transaction",
}) {
  const isEditing = Boolean(initialData?.id);
  const initialIsIncome = initialData ? isIncomeTransaction(initialData) : false;

  const [form, setForm] = useState({
    title: initialData?.title || "",
    amount: initialData?.amount != null ? String(initialData.amount) : "",
    type: initialIsIncome ? "income" : "expense",
    category: initialData?.category || (initialIsIncome ? "Salary" : "Food"),
    date: initialData?.date || new Date().toISOString().slice(0, 10),
    paymentMethod: initialData?.paymentMethod || "",
    source: initialData?.source || source,
    note: initialData?.description ?? initialData?.note ?? "",
  });
  const [error, setError] = useState("");

  const categoryOptions = form.type === "income"
    ? [...INCOME_CATEGORIES, ...(INCOME_CATEGORIES.includes(form.category) ? [] : form.category ? [form.category] : [])]
    : [...EXPENSE_CATEGORIES, ...(EXPENSE_CATEGORIES.includes(form.category) ? [] : form.category ? [form.category] : [])];

  const change = useCallback(e => {
    const { name, value } = e.target;
    setError("");
    setForm(prev => {
      if (name === "type") {
        const nextList = value === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
        const nextCat = nextList.includes(prev.category) ? prev.category : nextList[0];
        return { ...prev, type: value, category: nextCat };
      }
      return { ...prev, [name]: value };
    });
  }, []);

  const submit = useCallback(e => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError("Please enter a transaction title.");
      return;
    }
    if (Number(form.amount) <= 0 || Number.isNaN(Number(form.amount))) {
      setError("Amount must be greater than 0.");
      return;
    }
    onAdd({
      ...form,
      title: form.title.trim(),
      description: form.note.trim(),
      note: form.note.trim(),
    });
    onClose();
  }, [form, onAdd, onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <form className="modal" onSubmit={submit} noValidate>
        <div className="modal-head">
          <div>
            <h2>{isEditing ? "Edit Transaction" : "Add Transaction"}</h2>
            <p>Credit/Income adds to Total Income; Debit/Expense is subtracted from it.</p>
          </div>
          <button type="button" aria-label="Close modal" onClick={onClose}><X /></button>
        </div>

        {error && (
          <p className="form-error" role="alert" style={{ color: "#dc2626", fontSize: "13px", margin: "0 0 8px" }}>
            {error}
          </p>
        )}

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
              {categoryOptions.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="form-row">
          <label>Payment Method
            <select name="paymentMethod" value={form.paymentMethod} onChange={change}>
              <option value="">Not specified</option>
              {PAYMENT_METHODS.filter(Boolean).map(pm => (
                <option key={pm} value={pm}>{pm}</option>
              ))}
            </select>
          </label>
          <label>Source
            <input name="source" value={form.source} onChange={change} placeholder="e.g. Dashboard" />
          </label>
        </div>

        <label>Note / Description
          <input name="note" value={form.note} onChange={change} placeholder="Optional note" />
        </label>

        <button className="submit-btn">
          {isEditing ? "Save Changes" : "Save Transaction"}
        </button>
      </form>
    </div>
  );
});

export default TransactionForm;
