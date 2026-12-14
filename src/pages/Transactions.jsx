import React, { useCallback, useMemo, useState } from "react";
import { PiggyBank, TrendingDown, TrendingUp, X } from "lucide-react";
import PageHeader from "../components/PageHeader";
import PanelHeader from "../components/PanelHeader";
import StatCard from "../components/StatCard";
import TransactionForm from "../components/TransactionForm";
import TransactionList from "../components/TransactionList";
import { useFinance } from "../context/FinanceContext";
import {
  calculateSummary,
  EXPENSE_CATEGORIES,
  formatMoney,
  INCOME_CATEGORIES,
  isExpenseTransaction,
  isIncomeTransaction,
  isReimbursementTransaction,
  monthKey,
} from "../utils/finance";

export default function Transactions() {
  const {
    transactions,
    addTransaction,
    updateTransaction,
    deleteTransaction,
  } = useFinance();

  const [showForm, setShowForm] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [viewingTx, setViewingTx] = useState(null);

  const [type, setType] = useState("all");
  const [category, setCategory] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const categories = useMemo(() => {
    const set = new Set([
      ...INCOME_CATEGORIES,
      ...EXPENSE_CATEGORIES,
      ...transactions.map(t => t.category).filter(Boolean),
    ]);
    return Array.from(set);
  }, [transactions]);

  const filtered = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const currentMonth = todayStr.slice(0, 7);
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 6);
    const weekAgoStr = weekAgo.toISOString().slice(0, 10);

    return transactions
      .filter(t => {
        if (type === "income") return isIncomeTransaction(t);
        if (type === "expense") return isExpenseTransaction(t);
        if (type === "reimbursement") return isReimbursementTransaction(t);
        return true;
      })
      .filter(t => category === "all" || t.category === category)
      .filter(t => {
        if (dateFilter === "today") return t.date === todayStr;
        if (dateFilter === "week") return t.date >= weekAgoStr && t.date <= todayStr;
        if (dateFilter === "month") return monthKey(t.date) === currentMonth;
        if (dateFilter === "custom") {
          if (fromDate && t.date < fromDate) return false;
          if (toDate && t.date > toDate) return false;
        }
        return true;
      })
      .filter(t =>
        `${t.id || ""} ${t.title || ""} ${t.description || ""} ${t.category || ""} ${t.source || ""} ${t.note || ""}`
          .toLowerCase()
          .includes(search.toLowerCase())
      )
      .sort((a, b) => {
        if (sort === "amount") return Number(b.amount) - Number(a.amount);
        if (sort === "lowest") return Number(a.amount) - Number(b.amount);
        if (sort === "oldest") return a.date.localeCompare(b.date);
        return b.date.localeCompare(a.date);
      });
  }, [transactions, type, category, dateFilter, fromDate, toDate, search, sort]);

  const summary = useMemo(() => calculateSummary(filtered, 0), [filtered]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const visibleTransactions = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage]
  );

  const openForm = useCallback(() => setShowForm(true), []);
  const closeForm = useCallback(() => setShowForm(false), []);

  const handleAdd = useCallback(
    tx => addTransaction({ ...tx, source: tx.source || "Transaction History" }),
    [addTransaction]
  );

  const handleUpdate = useCallback(
    tx => {
      if (!editingTx) return;
      updateTransaction(editingTx.id, tx);
      setEditingTx(null);
    },
    [editingTx, updateTransaction]
  );

  const handleDelete = useCallback(
    id => {
      if (window.confirm("Delete this transaction? This will update your Dashboard and Reports.")) {
        deleteTransaction(id);
      }
    },
    [deleteTransaction]
  );

  return (
    <>
      <PageHeader
        title="Transactions"
        subtitle="Centralized history of all credited and debited transactions across FinTrack."
        onAdd={openForm}
      />

      <section className="cards">
        <StatCard title="Total Credited" value={formatMoney(summary.transactionIncome)} icon={<TrendingUp />} tone="income" />
        <StatCard title="Total Debited" value={formatMoney(summary.expense)} icon={<TrendingDown />} tone="expense" />
        <StatCard
          title={summary.saving >= 0 ? "Net Savings" : "Net Loss"}
          value={formatMoney(Math.abs(summary.saving))}
          icon={<PiggyBank />}
          tone={summary.saving >= 0 ? "saving" : "loss"}
        />
      </section>

      <div className="toolbar transaction-toolbar">
        <div className="search-box">
          <span>⌕</span>
          <input
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search description or category..."
          />
        </div>
        <div className="filter-selects">
          <select aria-label="Filter by type" value={type} onChange={e => { setType(e.target.value); setPage(1); }}>
            <option value="all">All types</option>
            <option value="income">Credit Only</option>
            <option value="expense">Debit Only</option>
            <option value="reimbursement">Reimbursements</option>
          </select>

          <select aria-label="Filter by category" value={category} onChange={e => { setCategory(e.target.value); setPage(1); }}>
            <option value="all">All categories</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>

          <select aria-label="Filter by date range" value={dateFilter} onChange={e => { setDateFilter(e.target.value); setPage(1); }}>
            <option value="all">All dates</option>
            <option value="today">Today&apos;s Transactions</option>
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="custom">Custom Date Range</option>
          </select>

          <select aria-label="Sort transactions" value={sort} onChange={e => { setSort(e.target.value); setPage(1); }}>
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="amount">Highest amount</option>
            <option value="lowest">Lowest amount</option>
          </select>
        </div>
      </div>

      {dateFilter === "custom" && (
        <div className="panel" style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
          <label style={{ fontSize: 12, fontWeight: 700 }}>
            From Date
            <input type="date" value={fromDate} onChange={e => { setFromDate(e.target.value); setPage(1); }} style={{ marginLeft: 8 }} />
          </label>
          <label style={{ fontSize: 12, fontWeight: 700 }}>
            To Date
            <input type="date" value={toDate} onChange={e => { setToDate(e.target.value); setPage(1); }} style={{ marginLeft: 8 }} />
          </label>
        </div>
      )}

      <section className="panel transaction-panel">
        <PanelHeader title="Transaction History" subtitle={`${filtered.length} transactions`} />
        <TransactionList
          transactions={visibleTransactions}
          onView={setViewingTx}
          onEdit={setEditingTx}
          onDelete={handleDelete}
        />
        {filtered.length > pageSize && (
          <div className="pagination">
            <span>Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filtered.length)} of {filtered.length}</span>
            <div>
              <button disabled={safePage === 1} onClick={() => setPage(p => p - 1)}>Previous</button>
              <strong>Page {safePage} of {pageCount}</strong>
              <button disabled={safePage === pageCount} onClick={() => setPage(p => p + 1)}>Next</button>
            </div>
          </div>
        )}
      </section>

      {showForm && (
        <TransactionForm onClose={closeForm} onAdd={handleAdd} source="Transaction History" />
      )}

      {editingTx && (
        <TransactionForm
          onClose={() => setEditingTx(null)}
          onAdd={handleUpdate}
          initialData={editingTx}
        />
      )}

      {viewingTx && (
        <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setViewingTx(null)}>
          <div className="modal" role="dialog" aria-label="Transaction Details">
            <div className="modal-head">
              <div>
                <h2>Transaction Details</h2>
                <p>ID: #{viewingTx.id}</p>
              </div>
              <button type="button" aria-label="Close details" onClick={() => setViewingTx(null)}><X /></button>
            </div>
            <div style={{ display: "grid", gap: 8, fontSize: 14 }}>
              <div><strong>Title:</strong> {viewingTx.title}</div>
              <div><strong>Type:</strong> {isIncomeTransaction(viewingTx) ? "Credit (Income)" : "Debit (Expense)"}</div>
              <div><strong>Amount:</strong> {formatMoney(viewingTx.amount)}</div>
              <div><strong>Category:</strong> {viewingTx.category}</div>
              <div><strong>Date:</strong> {viewingTx.date}</div>
              <div><strong>Source:</strong> {viewingTx.source || "Add Transaction"}</div>
              {viewingTx.paymentMethod && <div><strong>Payment Method:</strong> {viewingTx.paymentMethod}</div>}
              {(viewingTx.description || viewingTx.note) && (
                <div><strong>Description:</strong> {viewingTx.description || viewingTx.note}</div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
