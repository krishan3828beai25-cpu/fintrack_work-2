import React, { useMemo, useState } from "react";
import { BellRing, CalendarClock, Check, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import PageHeader from "../components/PageHeader";
import { useFinance } from "../context/FinanceContext";

const blank = { name: "", category: "Entertainment", amount: "", frequency: "Monthly", nextDate: new Date().toISOString().slice(0,10), status: "Active", note: "" };
const money = value => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value || 0);

export default function Subscriptions() {
  const { subscriptions, addSubscription, updateSubscription, deleteSubscription } = useFinance();
  const [form, setForm] = useState(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("All");
  const [sort, setSort] = useState("date");
  const [notice, setNotice] = useState("");
  const filtered = useMemo(() => subscriptions.filter(s => s.name.toLowerCase().includes(search.toLowerCase()) && (status === "All" || s.status === status)).sort((a,b) => sort === "amount" ? b.amount-a.amount : a.nextDate.localeCompare(b.nextDate)), [subscriptions, search, status, sort]);
  const monthly = subscriptions.filter(s => s.status === "Active").reduce((sum,s) => sum + Number(s.amount) * (s.frequency === "Yearly" ? 1/12 : s.frequency === "Weekly" ? 4.33 : 1), 0);
  const save = e => { e.preventDefault(); if (!form.name.trim() || Number(form.amount) <= 0 || !form.nextDate) return; if (form.id) updateSubscription(form.id, form); else addSubscription(form); setForm(null); setNotice("Subscription saved successfully."); setTimeout(() => setNotice(""), 2800); };
  const remove = item => { if (window.confirm(`Delete ${item.name}?`)) { deleteSubscription(item.id); setNotice("Subscription deleted."); setTimeout(() => setNotice(""), 2800); } };
  return <>
    <PageHeader title="Bills & Subscriptions" onAdd={() => setForm({ ...blank })} />
    <p className="page-intro">Keep recurring bills in one place and stay ahead of upcoming payments.</p>
    {notice && <div className="notice"><Check size={17}/>{notice}</div>}
    <div className="cards">
      <div className="stat expense"><div className="stat-icon"><CalendarClock size={20}/></div><div><span>Estimated monthly cost</span><strong>{money(monthly)}</strong></div></div>
      <div className="stat count"><div className="stat-icon"><BellRing size={20}/></div><div><span>Active subscriptions</span><strong>{subscriptions.filter(s=>s.status === "Active").length}</strong></div></div>
      <div className="stat saving"><div className="stat-icon"><Check size={20}/></div><div><span>Due in next 7 days</span><strong>{subscriptions.filter(s=>s.status === "Active" && (new Date(s.nextDate)-new Date(new Date().toDateString()))/86400000 >= 0 && (new Date(s.nextDate)-new Date(new Date().toDateString()))/86400000 <= 7).length}</strong></div></div>
      <div className="stat income"><div className="stat-icon"><CalendarClock size={20}/></div><div><span>All tracked</span><strong>{subscriptions.length}</strong></div></div>
    </div>
    <section className="panel">
      <div className="toolbar"><div className="search-box"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search subscriptions..." /></div><select value={status} onChange={e=>setStatus(e.target.value)}><option>All</option><option>Active</option><option>Cancelled</option></select><select value={sort} onChange={e=>setSort(e.target.value)}><option value="date">Sort: next payment</option><option value="amount">Sort: highest cost</option></select></div>
      {filtered.length ? <div className="table-wrap"><table className="data-table"><thead><tr><th>Subscription</th><th>Category</th><th>Frequency</th><th>Next payment</th><th>Amount</th><th>Status</th><th>Actions</th></tr></thead><tbody>{filtered.map(s=><tr key={s.id}><td><strong>{s.name}</strong>{s.note && <small className="table-note">{s.note}</small>}</td><td>{s.category}</td><td>{s.frequency}</td><td>{new Date(`${s.nextDate}T12:00:00`).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})}</td><td className="amount-cell">{money(s.amount)}</td><td><span className={`status-pill ${s.status.toLowerCase()}`}>{s.status}</span></td><td><div className="row-actions"><button aria-label="Edit subscription" onClick={()=>setForm({...s})}><Pencil size={15}/></button><button aria-label="Delete subscription" onClick={()=>remove(s)}><Trash2 size={15}/></button></div></td></tr>)}</tbody></table></div> : <div className="empty-state"><CalendarClock size={30}/><h3>No subscriptions found</h3><p>Add recurring payments or adjust your search filters.</p><button className="add-btn" onClick={()=>setForm({...blank})}><Plus size={16}/> Add subscription</button></div>}
    </section>
    {form && <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&setForm(null)}><form className="modal" onSubmit={save}><div className="modal-head"><div><h2>{form.id ? "Edit subscription" : "Add subscription"}</h2><p>Track a recurring bill or service.</p></div><button type="button" onClick={()=>setForm(null)}><X size={18}/></button></div><label>Service or bill name<input required maxLength="60" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="e.g. Spotify, rent, mobile recharge"/></label><div className="form-row"><label>Amount (₹)<input required min="1" type="number" step="0.01" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})}/></label><label>Frequency<select value={form.frequency} onChange={e=>setForm({...form,frequency:e.target.value})}><option>Weekly</option><option>Monthly</option><option>Yearly</option></select></label></div><div className="form-row"><label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{["Entertainment","Utilities","Education","Housing","Health","Transport","Other"].map(x=><option key={x}>{x}</option>)}</select></label><label>Next payment date<input required type="date" value={form.nextDate} onChange={e=>setForm({...form,nextDate:e.target.value})}/></label></div><div className="form-row"><label>Status<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option>Active</option><option>Cancelled</option></select></label><label>Note (optional)<input maxLength="100" value={form.note} onChange={e=>setForm({...form,note:e.target.value})} placeholder="Reminder or detail"/></label></div><button className="submit-btn" type="submit">{form.id ? "Save changes" : "Add subscription"}</button></form></div>}
  </>;
}
