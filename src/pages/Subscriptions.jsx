import React, { useCallback, useMemo, useState } from "react";
import {
  AlertTriangle,
  BellRing,
  CalendarClock,
  Check,
  CreditCard,
  Pause,
  Pencil,
  Play,
  Plus,
  Receipt,
  Search,
  Trash2,
  X,
} from "lucide-react";
import PageHeader from "../components/PageHeader";
import StatCard from "../components/StatCard";
import { useFinance } from "../context/FinanceContext";
import { formatMoney } from "../utils/finance";

const PAYMENT_METHODS = ["UPI", "Card", "Net Banking", "Bank Transfer", "Cash", "Other"];

const SUB_PRESETS = [
  "Netflix",
  "Spotify",
  "YouTube Premium",
  "Amazon Prime",
  "Gym Membership",
  "Cloud Storage",
];

const BILL_CATEGORIES = [
  "Electricity Bill",
  "Water Bill",
  "Internet Bill",
  "Mobile Recharge",
  "Gas Bill",
  "Rent",
  "Credit Card Bill",
  "Other Bills",
];

const blankSub = () => ({
  name: "",
  category: "Entertainment",
  amount: "",
  frequency: "Monthly",
  startDate: new Date().toISOString().slice(0, 10),
  nextDate: new Date().toISOString().slice(0, 10),
  paymentMethod: "UPI",
  status: "Active",
  note: "",
});

const blankBill = () => ({
  name: "",
  category: "Electricity Bill",
  amount: "",
  dueDate: new Date().toISOString().slice(0, 10),
  status: "Pending",
  paymentDate: "",
  paymentMethod: "UPI",
  description: "",
});

function advanceNextDate(dateStr, frequency) {
  const d = new Date(`${dateStr || new Date().toISOString().slice(0, 10)}T12:00:00`);
  if (frequency === "Weekly") d.setDate(d.getDate() + 7);
  else if (frequency === "Quarterly") d.setMonth(d.getMonth() + 3);
  else if (frequency === "Yearly") d.setFullYear(d.getFullYear() + 1);
  else d.setMonth(d.getMonth() + 1);
  return d.toISOString().slice(0, 10);
}

function getEffectiveBillStatus(bill, todayStr) {
  if (bill.status === "Paid") return "Paid";
  if (bill.status === "Overdue" || (bill.dueDate && bill.dueDate < todayStr)) return "Overdue";
  return "Pending";
}

export default function Subscriptions() {
  const {
    subscriptions,
    addSubscription,
    updateSubscription,
    deleteSubscription,
    bills,
    addBill,
    updateBill,
    deleteBill,
    addTransaction,
  } = useFinance();

  const [activeTab, setActiveTab] = useState("subscriptions");
  const [notice, setNotice] = useState("");

  // Subscriptions state
  const [subForm, setSubForm] = useState(null);
  const [subSearch, setSubSearch] = useState("");
  const [subStatus, setSubStatus] = useState("All");
  const [subSort, setSubSort] = useState("date");

  // Bills state
  const [billForm, setBillForm] = useState(null);
  const [billSearch, setBillSearch] = useState("");
  const [billFilter, setBillFilter] = useState("All");

  const todayStr = new Date().toISOString().slice(0, 10);
  const currentMonth = todayStr.slice(0, 7);

  const showNotice = useCallback(msg => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 2800);
  }, []);

  // Subscription derived metrics
  const filteredSubs = useMemo(
    () =>
      subscriptions
        .filter(
          s =>
            s.name.toLowerCase().includes(subSearch.toLowerCase()) &&
            (subStatus === "All" || s.status === subStatus)
        )
        .sort((a, b) =>
          subSort === "amount"
            ? Number(b.amount) - Number(a.amount)
            : (a.nextDate || "").localeCompare(b.nextDate || "")
        ),
    [subscriptions, subSearch, subStatus, subSort]
  );

  const monthlySubCost = useMemo(
    () =>
      subscriptions
        .filter(s => s.status === "Active")
        .reduce((sum, s) => {
          const factor =
            s.frequency === "Yearly"
              ? 1 / 12
              : s.frequency === "Quarterly"
                ? 1 / 3
                : s.frequency === "Weekly"
                  ? 4.33
                  : 1;
          return sum + Number(s.amount || 0) * factor;
        }, 0),
    [subscriptions]
  );

  const yearlySubCost = useMemo(() => monthlySubCost * 12, [monthlySubCost]);
  const activeSubCount = useMemo(
    () => subscriptions.filter(s => s.status === "Active").length,
    [subscriptions]
  );
  const dueSoonSubCount = useMemo(
    () =>
      subscriptions.filter(s => {
        if (s.status !== "Active" || !s.nextDate) return false;
        const diff = (new Date(s.nextDate) - new Date(new Date().toDateString())) / 86400000;
        return diff >= 0 && diff <= 7;
      }).length,
    [subscriptions]
  );

  // Bill derived metrics
  const enrichedBills = useMemo(
    () =>
      bills.map(b => ({
        ...b,
        effectiveStatus: getEffectiveBillStatus(b, todayStr),
      })),
    [bills, todayStr]
  );

  const filteredBills = useMemo(
    () =>
      enrichedBills
        .filter(b => {
          const matchesSearch = `${b.name} ${b.category} ${b.description || ""}`
            .toLowerCase()
            .includes(billSearch.toLowerCase());
          if (!matchesSearch) return false;
          if (billFilter === "All") return true;
          if (billFilter === "Upcoming") {
            return b.effectiveStatus === "Pending" && b.dueDate >= todayStr;
          }
          return b.effectiveStatus === billFilter;
        })
        .sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || "")),
    [enrichedBills, billSearch, billFilter, todayStr]
  );

  const billSummary = useMemo(() => {
    const monthBills = enrichedBills.filter(b => (b.dueDate || "").startsWith(currentMonth));
    const monthlyTotal = monthBills.reduce((s, b) => s + Number(b.amount || 0), 0);
    const paidThisMonth = monthBills
      .filter(b => b.effectiveStatus === "Paid")
      .reduce((s, b) => s + Number(b.amount || 0), 0);
    const overdueCount = enrichedBills.filter(b => b.effectiveStatus === "Overdue").length;
    const upcomingCount = enrichedBills.filter(
      b => b.effectiveStatus === "Pending" && b.dueDate >= todayStr
    ).length;
    return { monthlyTotal, paidThisMonth, overdueCount, upcomingCount };
  }, [enrichedBills, currentMonth, todayStr]);

  // Subscription handlers
  const openAddSub = useCallback(() => setSubForm(blankSub()), []);
  const saveSub = useCallback(
    e => {
      e.preventDefault();
      if (!subForm.name.trim() || Number(subForm.amount) <= 0 || !subForm.nextDate) return;
      if (subForm.id) updateSubscription(subForm.id, subForm);
      else addSubscription(subForm);
      setSubForm(null);
      showNotice("Subscription saved successfully.");
    },
    [subForm, updateSubscription, addSubscription, showNotice]
  );

  const removeSub = useCallback(
    item => {
      if (window.confirm(`Delete ${item.name}?`)) {
        deleteSubscription(item.id);
        showNotice("Subscription deleted.");
      }
    },
    [deleteSubscription, showNotice]
  );

  const paySubscription = useCallback(
    item => {
      const payDate = new Date().toISOString().slice(0, 10);
      addTransaction({
        title: `${item.name} Subscription`,
        amount: item.amount,
        type: "expense",
        category: "Subscription",
        date: payDate,
        source: "Subscriptions",
        paymentMethod: item.paymentMethod || "",
        status: "Completed",
        description: `${item.frequency} subscription payment`,
        sourceRefId: `sub-pay-${item.id}-${payDate}`,
      });
      updateSubscription(item.id, {
        nextDate: advanceNextDate(item.nextDate || payDate, item.frequency),
      });
      showNotice(`Recorded payment of ${formatMoney(item.amount)} for ${item.name}.`);
    },
    [addTransaction, updateSubscription, showNotice]
  );

  // Bill handlers
  const openAddBill = useCallback(() => setBillForm(blankBill()), []);

  const recordBillPaymentTransaction = useCallback(
    bill => {
      const payDate = bill.paymentDate || new Date().toISOString().slice(0, 10);
      addTransaction({
        title: bill.name,
        amount: bill.amount,
        type: "expense",
        category: "Bills",
        date: payDate,
        source: "Bills",
        paymentMethod: bill.paymentMethod || "",
        status: "Completed",
        description: bill.description || `${bill.category} payment`,
        sourceRefId: `bill-pay-${bill.id}`,
      });
    },
    [addTransaction]
  );

  const saveBill = useCallback(
    e => {
      e.preventDefault();
      if (!billForm.name.trim() || Number(billForm.amount) <= 0 || !billForm.dueDate) return;
      const isPaid = billForm.status === "Paid";
      const payload = {
        ...billForm,
        name: billForm.name.trim(),
        paymentDate: isPaid ? billForm.paymentDate || todayStr : "",
      };
      if (billForm.id) {
        updateBill(billForm.id, payload);
        if (isPaid) recordBillPaymentTransaction({ ...payload, id: billForm.id });
      } else {
        const created = addBill(payload);
        if (isPaid && created) recordBillPaymentTransaction(created);
      }
      setBillForm(null);
      showNotice("Bill saved successfully.");
    },
    [billForm, todayStr, updateBill, addBill, recordBillPaymentTransaction, showNotice]
  );

  const markBillPaid = useCallback(
    bill => {
      const payDate = new Date().toISOString().slice(0, 10);
      updateBill(bill.id, { status: "Paid", paymentDate: payDate });
      recordBillPaymentTransaction({ ...bill, paymentDate: payDate });
      showNotice(`${bill.name} marked as Paid and recorded in Transaction History.`);
    },
    [updateBill, recordBillPaymentTransaction, showNotice]
  );

  const markBillPending = useCallback(
    bill => {
      updateBill(bill.id, { status: "Pending", paymentDate: "" });
      showNotice(`${bill.name} marked as Pending.`);
    },
    [updateBill, showNotice]
  );

  const removeBill = useCallback(
    bill => {
      if (window.confirm(`Delete bill "${bill.name}"?`)) {
        deleteBill(bill.id);
        showNotice("Bill deleted.");
      }
    },
    [deleteBill, showNotice]
  );

  return (
    <>
      <PageHeader
        title="Bills & Subscriptions"
        subtitle="Manage recurring subscriptions and utility bills with automatic Transaction History sync."
        onAdd={activeTab === "subscriptions" ? openAddSub : openAddBill}
        actionLabel={activeTab === "subscriptions" ? "Add Transaction" : "Add Bill"}
      />

      {notice && <div className="notice"><Check size={17} />{notice}</div>}

      <div className="group-tabs" role="tablist" aria-label="Bills and Subscriptions tabs">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "subscriptions"}
          className={`group-pill ${activeTab === "subscriptions" ? "active" : ""}`}
          onClick={() => setActiveTab("subscriptions")}
        >
          <CreditCard size={15} /> Subscriptions ({subscriptions.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "bills"}
          className={`group-pill ${activeTab === "bills" ? "active" : ""}`}
          onClick={() => setActiveTab("bills")}
        >
          <Receipt size={15} /> Bills ({bills.length})
        </button>
      </div>

      {activeTab === "subscriptions" ? (
        <>
          <div className="cards">
            <StatCard title="Estimated monthly cost" value={formatMoney(monthlySubCost)} icon={<CalendarClock size={20} />} tone="expense" />
            <StatCard title="Estimated yearly cost" value={formatMoney(yearlySubCost)} icon={<CreditCard size={20} />} tone="income" />
            <StatCard title="Active subscriptions" value={activeSubCount} icon={<BellRing size={20} />} tone="count" />
            <StatCard title="Due in next 7 days" value={dueSoonSubCount} icon={<Check size={20} />} tone="saving" />
          </div>

          <section className="panel">
            <div className="toolbar">
              <div className="search-box">
                <Search size={17} />
                <input
                  value={subSearch}
                  onChange={e => setSubSearch(e.target.value)}
                  placeholder="Search subscriptions..."
                />
              </div>
              <select aria-label="Filter subscriptions by status" value={subStatus} onChange={e => setSubStatus(e.target.value)}>
                <option>All</option>
                <option>Active</option>
                <option>Paused</option>
                <option>Cancelled</option>
              </select>
              <select aria-label="Sort subscriptions" value={subSort} onChange={e => setSubSort(e.target.value)}>
                <option value="date">Sort: next payment</option>
                <option value="amount">Sort: highest cost</option>
              </select>
            </div>

            {filteredSubs.length ? (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Subscription</th>
                      <th>Category</th>
                      <th>Cycle</th>
                      <th>Next payment</th>
                      <th>Payment Method</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSubs.map(s => (
                      <tr key={s.id}>
                        <td>
                          <strong>{s.name}</strong>
                          {s.note && <small className="table-note">{s.note}</small>}
                        </td>
                        <td>{s.category}</td>
                        <td>{s.frequency}</td>
                        <td>
                          {s.nextDate
                            ? new Date(`${s.nextDate}T12:00:00`).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })
                            : "—"}
                        </td>
                        <td>{s.paymentMethod || "—"}</td>
                        <td className="amount-cell">{formatMoney(s.amount)}</td>
                        <td>
                          <span className={`status-pill ${s.status.toLowerCase()}`}>{s.status}</span>
                        </td>
                        <td>
                          <div className="row-actions">
                            {s.status === "Active" && (
                              <button className="small-primary" type="button" onClick={() => paySubscription(s)}>
                                Pay
                              </button>
                            )}
                            {s.status === "Active" && (
                              <button
                                type="button"
                                aria-label="Pause subscription"
                                onClick={() => updateSubscription(s.id, { status: "Paused" })}
                              >
                                <Pause size={14} />
                              </button>
                            )}
                            {s.status === "Paused" && (
                              <button
                                type="button"
                                aria-label="Resume subscription"
                                onClick={() => updateSubscription(s.id, { status: "Active" })}
                              >
                                <Play size={14} />
                              </button>
                            )}
                            <button aria-label="Edit subscription" onClick={() => setSubForm({ ...s })}>
                              <Pencil size={15} />
                            </button>
                            <button aria-label="Delete subscription" onClick={() => removeSub(s)}>
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state">
                <CalendarClock size={30} />
                <h3>No subscriptions found</h3>
                <p>Add recurring payments or adjust your search filters.</p>
                <button className="add-btn" onClick={openAddSub}>
                  <Plus size={16} /> Add subscription
                </button>
              </div>
            )}
          </section>
        </>
      ) : (
        <>
          <div className="cards">
            <StatCard title="Monthly Bills Total" value={formatMoney(billSummary.monthlyTotal)} icon={<Receipt size={20} />} tone="expense" />
            <StatCard title="Paid This Month" value={formatMoney(billSummary.paidThisMonth)} icon={<Check size={20} />} tone="saving" />
            <StatCard title="Upcoming Bills" value={billSummary.upcomingCount} icon={<CalendarClock size={20} />} tone="count" />
            <StatCard title="Overdue Bills" value={billSummary.overdueCount} icon={<AlertTriangle size={20} />} tone="loss" />
          </div>

          <section className="panel">
            <div className="toolbar">
              <div className="search-box">
                <Search size={17} />
                <input
                  value={billSearch}
                  onChange={e => setBillSearch(e.target.value)}
                  placeholder="Search bills..."
                />
              </div>
              <select aria-label="Filter bills by status" value={billFilter} onChange={e => setBillFilter(e.target.value)}>
                <option value="All">All Bills</option>
                <option value="Upcoming">Upcoming</option>
                <option value="Overdue">Overdue</option>
                <option value="Pending">Pending</option>
                <option value="Paid">Paid</option>
              </select>
            </div>

            {filteredBills.length ? (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Bill</th>
                      <th>Category</th>
                      <th>Due Date</th>
                      <th>Payment Method</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBills.map(b => (
                      <tr key={b.id}>
                        <td>
                          <strong>{b.name}</strong>
                          {b.description && <small className="table-note">{b.description}</small>}
                          {b.paymentDate && <small className="table-note">Paid on {b.paymentDate}</small>}
                        </td>
                        <td>{b.category}</td>
                        <td>{b.dueDate}</td>
                        <td>{b.paymentMethod || "—"}</td>
                        <td className="amount-cell">{formatMoney(b.amount)}</td>
                        <td>
                          <span
                            className={`status-pill ${
                              b.effectiveStatus === "Paid" ? "active" : "cancelled"
                            }`}
                          >
                            {b.effectiveStatus}
                          </span>
                        </td>
                        <td>
                          <div className="row-actions">
                            {b.effectiveStatus !== "Paid" ? (
                              <button className="small-primary" type="button" onClick={() => markBillPaid(b)}>
                                Mark Paid
                              </button>
                            ) : (
                              <button className="secondary-btn" type="button" onClick={() => markBillPending(b)}>
                                Mark Pending
                              </button>
                            )}
                            <button aria-label="Edit bill" onClick={() => setBillForm({ ...b })}>
                              <Pencil size={15} />
                            </button>
                            <button aria-label="Delete bill" onClick={() => removeBill(b)}>
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state">
                <Receipt size={30} />
                <h3>No bills found</h3>
                <p>Add electricity, rent, internet, or other bills to track due dates and payments.</p>
                <button className="add-btn" onClick={openAddBill}>
                  <Plus size={16} /> Add Bill
                </button>
              </div>
            )}
          </section>
        </>
      )}

      {subForm && (
        <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setSubForm(null)}>
          <form className="modal" onSubmit={saveSub}>
            <div className="modal-head">
              <div>
                <h2>{subForm.id ? "Edit subscription" : "Add subscription"}</h2>
                <p>Track a recurring bill or service.</p>
              </div>
              <button type="button" aria-label="Close subscription modal" onClick={() => setSubForm(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="challenge-presets" style={{ marginBottom: 8 }}>
              {SUB_PRESETS.map(p => (
                <button
                  type="button"
                  key={p}
                  className={`preset-btn ${subForm.name === p ? "active" : ""}`}
                  onClick={() => setSubForm(prev => ({ ...prev, name: p }))}
                >
                  {p}
                </button>
              ))}
            </div>

            <label>Service or bill name
              <input
                required
                maxLength="60"
                value={subForm.name}
                onChange={e => setSubForm({ ...subForm, name: e.target.value })}
                placeholder="e.g. Spotify, rent, mobile recharge"
              />
            </label>

            <div className="form-row">
              <label>Amount (₹)
                <input
                  required
                  min="1"
                  type="number"
                  step="0.01"
                  value={subForm.amount}
                  onChange={e => setSubForm({ ...subForm, amount: e.target.value })}
                />
              </label>
              <label>Billing Cycle
                <select
                  value={subForm.frequency}
                  onChange={e => setSubForm({ ...subForm, frequency: e.target.value })}
                >
                  <option>Weekly</option>
                  <option>Monthly</option>
                  <option>Quarterly</option>
                  <option>Yearly</option>
                </select>
              </label>
            </div>

            <div className="form-row">
              <label>Start Date
                <input
                  type="date"
                  value={subForm.startDate || todayStr}
                  onChange={e => setSubForm({ ...subForm, startDate: e.target.value })}
                />
              </label>
              <label>Next payment date
                <input
                  required
                  type="date"
                  value={subForm.nextDate}
                  onChange={e => setSubForm({ ...subForm, nextDate: e.target.value })}
                />
              </label>
            </div>

            <div className="form-row">
              <label>Category
                <select
                  value={subForm.category}
                  onChange={e => setSubForm({ ...subForm, category: e.target.value })}
                >
                  {["Entertainment", "Utilities", "Education", "Housing", "Health", "Transport", "Other"].map(x => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>Payment Method
                <select
                  value={subForm.paymentMethod || "UPI"}
                  onChange={e => setSubForm({ ...subForm, paymentMethod: e.target.value })}
                >
                  {PAYMENT_METHODS.map(pm => (
                    <option key={pm}>{pm}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="form-row">
              <label>Status
                <select
                  value={subForm.status}
                  onChange={e => setSubForm({ ...subForm, status: e.target.value })}
                >
                  <option>Active</option>
                  <option>Paused</option>
                  <option>Cancelled</option>
                </select>
              </label>
              <label>Note (optional)
                <input
                  maxLength="100"
                  value={subForm.note}
                  onChange={e => setSubForm({ ...subForm, note: e.target.value })}
                  placeholder="Reminder or detail"
                />
              </label>
            </div>

            <button className="submit-btn" type="submit">
              {subForm.id ? "Save changes" : "Add subscription"}
            </button>
          </form>
        </div>
      )}

      {billForm && (
        <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setBillForm(null)}>
          <form className="modal" onSubmit={saveBill}>
            <div className="modal-head">
              <div>
                <h2>{billForm.id ? "Edit Bill" : "Add Bill"}</h2>
                <p>Track due dates and automatically log paid bills in Transaction History.</p>
              </div>
              <button type="button" aria-label="Close bill modal" onClick={() => setBillForm(null)}>
                <X size={18} />
              </button>
            </div>

            <label>Bill Name
              <input
                required
                maxLength="60"
                value={billForm.name}
                onChange={e => setBillForm({ ...billForm, name: e.target.value })}
                placeholder="e.g. Electricity Bill"
              />
            </label>

            <div className="form-row">
              <label>Category
                <select
                  value={billForm.category}
                  onChange={e => setBillForm({ ...billForm, category: e.target.value })}
                >
                  {BILL_CATEGORIES.map(c => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label>Amount (₹)
                <input
                  required
                  min="1"
                  type="number"
                  step="0.01"
                  value={billForm.amount}
                  onChange={e => setBillForm({ ...billForm, amount: e.target.value })}
                />
              </label>
            </div>

            <div className="form-row">
              <label>Due Date
                <input
                  required
                  type="date"
                  value={billForm.dueDate}
                  onChange={e => setBillForm({ ...billForm, dueDate: e.target.value })}
                />
              </label>
              <label>Payment Status
                <select
                  value={billForm.status}
                  onChange={e => setBillForm({ ...billForm, status: e.target.value })}
                >
                  <option value="Pending">Pending</option>
                  <option value="Paid">Paid</option>
                  <option value="Overdue">Overdue</option>
                </select>
              </label>
            </div>

            <div className="form-row">
              <label>Payment Method
                <select
                  value={billForm.paymentMethod || "UPI"}
                  onChange={e => setBillForm({ ...billForm, paymentMethod: e.target.value })}
                >
                  {PAYMENT_METHODS.map(pm => (
                    <option key={pm}>{pm}</option>
                  ))}
                </select>
              </label>
              <label>Description (optional)
                <input
                  maxLength="100"
                  value={billForm.description}
                  onChange={e => setBillForm({ ...billForm, description: e.target.value })}
                  placeholder="Account no. or note"
                />
              </label>
            </div>

            <button className="submit-btn" type="submit">
              {billForm.id ? "Save Bill" : "Add Bill"}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
