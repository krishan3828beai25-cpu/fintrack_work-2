import React from "react";
import { useMemo, useState } from "react";
import PageHeader from "../components/PageHeader";
import PanelHeader from "../components/PanelHeader";
import TransactionForm from "../components/TransactionForm";
import TransactionList from "../components/TransactionList";
import { useFinance } from "../context/FinanceContext";
import { monthKey } from "../utils/finance";

export default function Transactions() {
  const { transactions, addTransaction, deleteTransaction } = useFinance();
  const [showForm, setShowForm] = useState(false);
  const [type, setType] = useState("all");
  const [month, setMonth] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const months = [...new Set(transactions.map(t => monthKey(t.date)))];

  const filtered = useMemo(() => transactions
    .filter(t => type === "all" || t.type === type)
    .filter(t => month === "all" || monthKey(t.date) === month)
    .filter(t => `${t.title || t.description || ""} ${t.category || ""} ${t.note || ""}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => sort === "amount" ? Number(b.amount)-Number(a.amount) : sort === "oldest" ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date)), [transactions, type, month, search, sort]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visibleTransactions = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <>
      <PageHeader title="Transactions" onAdd={() => setShowForm(true)} />

      <div className="toolbar transaction-toolbar">
        <div className="search-box"><span>⌕</span><input value={search} onChange={e => {setSearch(e.target.value);setPage(1);}} placeholder="Search description or category..." /></div>
        <div className="filter-selects">
        <select value={type} onChange={e => setType(e.target.value)}>
          <option value="all">All types</option>
          <option value="income">Income only</option>
          <option value="expense">Expenses only</option>
        </select>

        <select value={month} onChange={e => setMonth(e.target.value)}>
          <option value="all">All months</option>
          {months.map(m => (
            <option key={m} value={m}>
              {new Date(`${m}-01`).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
            </option>
          ))}
        </select>
        <select value={sort} onChange={e => {setSort(e.target.value);setPage(1);}}>
          <option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="amount">Highest amount</option>
        </select>
        </div>
      </div>

      <section className="panel transaction-panel">
        <PanelHeader title="Transaction History" subtitle={`${filtered.length} transactions`} />
        <TransactionList transactions={visibleTransactions} onDelete={deleteTransaction} />
        {filtered.length > pageSize && <div className="pagination"><span>Showing {(page-1)*pageSize+1}–{Math.min(page*pageSize,filtered.length)} of {filtered.length}</span><div><button disabled={page===1} onClick={()=>setPage(p=>p-1)}>Previous</button><strong>Page {page} of {pageCount}</strong><button disabled={page===pageCount} onClick={()=>setPage(p=>p+1)}>Next</button></div></div>}
      </section>

      {showForm && (
        <TransactionForm onClose={() => setShowForm(false)} onAdd={addTransaction} />
      )}
    </>
  );
}