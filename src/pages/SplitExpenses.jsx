import React, { useCallback, useMemo, useState } from "react";
import {
  Check,
  Pencil,
  Plus,
  Receipt,
  Trash2,
  UserPlus,
  Users,
  Wallet,
  X,
} from "lucide-react";
import PageHeader from "../components/PageHeader";
import PanelHeader from "../components/PanelHeader";
import StatCard from "../components/StatCard";
import { useFinance } from "../context/FinanceContext";
import { formatMoney } from "../utils/finance";

const CATEGORIES = ["Food", "Travel", "Stay", "Shopping", "Utilities", "Entertainment", "Other"];

function computeGroupBalances(members, groupExpenses, groupSettlements) {
  const paid = {};
  const share = {};
  members.forEach(m => {
    paid[m] = 0;
    share[m] = 0;
  });

  groupExpenses.forEach(exp => {
    const amt = Number(exp.amount || 0);
    if (paid[exp.paidBy] !== undefined) {
      paid[exp.paidBy] += amt;
    }
    if (exp.splitType === "unequal" && exp.customSplits) {
      Object.entries(exp.customSplits).forEach(([member, val]) => {
        if (share[member] !== undefined) {
          share[member] += Number(val || 0);
        }
      });
    } else {
      const participants = (exp.participants || []).filter(p => share[p] !== undefined);
      if (participants.length > 0) {
        const each = amt / participants.length;
        participants.forEach(p => {
          share[p] += each;
        });
      }
    }
  });

  // Apply recorded settlements: debtor paid creditor
  groupSettlements.forEach(s => {
    const amt = Number(s.amount || 0);
    if (paid[s.from] !== undefined) paid[s.from] += amt;
    if (paid[s.to] !== undefined) paid[s.to] -= amt;
  });

  const net = {};
  const debtors = [];
  const creditors = [];
  members.forEach(m => {
    const balance = Math.round((paid[m] - share[m]) * 100) / 100;
    net[m] = balance;
    if (balance < -0.5) debtors.push({ name: m, amount: -balance });
    else if (balance > 0.5) creditors.push({ name: m, amount: balance });
  });

  const pendingSettlements = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const transfer = Math.min(debtors[i].amount, creditors[j].amount);
    if (transfer > 0.5) {
      pendingSettlements.push({
        from: debtors[i].name,
        to: creditors[j].name,
        amount: Math.round(transfer),
      });
    }
    debtors[i].amount -= transfer;
    creditors[j].amount -= transfer;
    if (debtors[i].amount <= 0.5) i++;
    if (creditors[j].amount <= 0.5) j++;
  }

  return { paid, share, net, pendingSettlements };
}

export default function SplitExpenses() {
  const {
    groups,
    sharedExpenses,
    settlements,
    addGroup,
    updateGroup,
    deleteGroup,
    addSharedExpense,
    updateSharedExpense,
    deleteSharedExpense,
    markSettlementPaid,
    addTransaction,
  } = useFinance();

  const [activeGroupId, setActiveGroupId] = useState(() => groups[0]?.id || null);
  const [groupModal, setGroupModal] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [memberDraft, setMemberDraft] = useState("");
  const [draftMembers, setDraftMembers] = useState([]);
  const [groupError, setGroupError] = useState("");

  const [newMemberName, setNewMemberName] = useState("");
  const [memberActionError, setMemberActionError] = useState("");
  const [notice, setNotice] = useState("");

  const [expenseForm, setExpenseForm] = useState(null);
  const [expenseError, setExpenseError] = useState("");

  const currentGroup = useMemo(
    () => groups.find(g => g.id === activeGroupId) || groups[0] || null,
    [groups, activeGroupId]
  );

  const groupExpenses = useMemo(
    () => (currentGroup ? sharedExpenses.filter(e => e.groupId === currentGroup.id) : []),
    [sharedExpenses, currentGroup]
  );

  const groupSettlements = useMemo(
    () => (currentGroup ? settlements.filter(s => s.groupId === currentGroup.id) : []),
    [settlements, currentGroup]
  );

  const totalGroupExpense = useMemo(
    () => groupExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0),
    [groupExpenses]
  );

  const balances = useMemo(() => {
    if (!currentGroup) return { paid: {}, share: {}, net: {}, pendingSettlements: [] };
    return computeGroupBalances(currentGroup.members, groupExpenses, groupSettlements);
  }, [currentGroup, groupExpenses, groupSettlements]);

  const showNotice = useCallback(msg => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 2800);
  }, []);

  const openNewGroupModal = useCallback(() => {
    setGroupName("");
    setMemberDraft("");
    setDraftMembers([]);
    setGroupError("");
    setGroupModal(true);
  }, []);

  const addDraftMember = useCallback(() => {
    const trimmed = memberDraft.trim();
    if (!trimmed) return;
    if (draftMembers.some(m => m.toLowerCase() === trimmed.toLowerCase())) {
      setGroupError(`Member "${trimmed}" is already added.`);
      return;
    }
    setGroupError("");
    setDraftMembers(prev => [...prev, trimmed]);
    setMemberDraft("");
  }, [memberDraft, draftMembers]);

  const saveGroup = useCallback(e => {
    e.preventDefault();
    const trimmedName = groupName.trim();
    if (!trimmedName) {
      setGroupError("Please enter a group name.");
      return;
    }
    if (draftMembers.length < 2) {
      setGroupError("Add at least 2 members to split expenses.");
      return;
    }
    const created = addGroup({ name: trimmedName, members: draftMembers });
    setActiveGroupId(created.id);
    setGroupModal(false);
    showNotice(`Group "${trimmedName}" created.`);
  }, [groupName, draftMembers, addGroup, showNotice]);

  const handleAddMemberToGroup = useCallback(e => {
    e.preventDefault();
    if (!currentGroup) return;
    const trimmed = newMemberName.trim();
    if (!trimmed) {
      setMemberActionError("Enter a member name.");
      return;
    }
    if (currentGroup.members.some(m => m.toLowerCase() === trimmed.toLowerCase())) {
      setMemberActionError(`"${trimmed}" is already in this group.`);
      return;
    }
    setMemberActionError("");
    updateGroup(currentGroup.id, { members: [...currentGroup.members, trimmed] });
    setNewMemberName("");
    showNotice(`${trimmed} added to ${currentGroup.name}.`);
  }, [currentGroup, newMemberName, updateGroup, showNotice]);

  const handleRemoveMember = useCallback(member => {
    if (!currentGroup) return;
    if (currentGroup.members.length <= 2) {
      setMemberActionError("A group must have at least 2 members.");
      return;
    }
    const usedInExpense = groupExpenses.some(
      exp =>
        exp.paidBy === member ||
        (exp.participants || []).includes(member) ||
        (exp.customSplits && Number(exp.customSplits[member] || 0) > 0)
    );
    if (usedInExpense) {
      setMemberActionError(`Cannot remove "${member}" while they are part of recorded expenses.`);
      return;
    }
    setMemberActionError("");
    updateGroup(currentGroup.id, {
      members: currentGroup.members.filter(m => m !== member),
    });
  }, [currentGroup, groupExpenses, updateGroup]);

  const openExpenseModal = useCallback((existing = null) => {
    if (!currentGroup) return;
    setExpenseError("");
    if (existing) {
      setExpenseForm({
        ...existing,
        amount: String(existing.amount),
        splitType: existing.splitType || "equal",
        participants: existing.participants || [...currentGroup.members],
        customSplits: existing.customSplits || {},
      });
    } else {
      setExpenseForm({
        description: "",
        amount: "",
        category: "Food",
        paidBy: currentGroup.members[0] || "",
        splitType: "equal",
        participants: [...currentGroup.members],
        customSplits: Object.fromEntries(currentGroup.members.map(m => [m, ""])),
        date: new Date().toISOString().slice(0, 10),
      });
    }
  }, [currentGroup]);

  const toggleParticipant = useCallback(member => {
    setExpenseForm(prev => {
      const exists = prev.participants.includes(member);
      const next = exists
        ? prev.participants.filter(m => m !== member)
        : [...prev.participants, member];
      return { ...prev, participants: next };
    });
  }, []);

  const saveExpense = useCallback(e => {
    e.preventDefault();
    if (!currentGroup || !expenseForm) return;
    const desc = expenseForm.description.trim();
    const amt = Number(expenseForm.amount);
    if (!desc) {
      setExpenseError("Please enter an expense description.");
      return;
    }
    if (amt <= 0 || Number.isNaN(amt)) {
      setExpenseError("Amount must be greater than 0.");
      return;
    }
    if (!expenseForm.paidBy) {
      setExpenseError("Select who paid the expense.");
      return;
    }

    if (expenseForm.splitType === "equal") {
      if (!expenseForm.participants.length) {
        setExpenseError("Select at least one participant.");
        return;
      }
    } else {
      const customSum = currentGroup.members.reduce(
        (sum, m) => sum + Number(expenseForm.customSplits?.[m] || 0),
        0
      );
      if (Math.abs(customSum - amt) > 0.5) {
        setExpenseError(
          `Unequal split amounts (${formatMoney(customSum)}) must equal total amount (${formatMoney(amt)}).`
        );
        return;
      }
    }

    const payload = {
      groupId: currentGroup.id,
      description: desc,
      amount: amt,
      category: expenseForm.category,
      paidBy: expenseForm.paidBy,
      splitType: expenseForm.splitType,
      participants: expenseForm.splitType === "equal" ? expenseForm.participants : currentGroup.members,
      customSplits: expenseForm.splitType === "unequal" ? expenseForm.customSplits : null,
      date: expenseForm.date,
    };

    if (expenseForm.id) {
      updateSharedExpense(expenseForm.id, payload);
      showNotice("Shared expense updated.");
    } else {
      addSharedExpense(payload);
      showNotice("Shared expense added.");
    }
    setExpenseForm(null);
  }, [currentGroup, expenseForm, updateSharedExpense, addSharedExpense, showNotice]);

  const handleDeleteExpense = useCallback(exp => {
    if (window.confirm(`Delete expense "${exp.description}"?`)) {
      deleteSharedExpense(exp.id);
      showNotice("Expense deleted.");
    }
  }, [deleteSharedExpense, showNotice]);

  const handleDeleteGroup = useCallback(group => {
    if (window.confirm(`Delete group "${group.name}" and all its expenses?`)) {
      deleteGroup(group.id);
      setActiveGroupId(null);
      showNotice("Group deleted.");
    }
  }, [deleteGroup, showNotice]);

  return (
    <>
      <PageHeader
        title="Split Expenses"
        subtitle="Divide shared bills among friends, roommates, or family with equal or unequal splits."
        onAdd={openNewGroupModal}
        actionLabel="New Group"
      />

      {notice && <div className="notice"><Check size={17} />{notice}</div>}

      {groups.length === 0 ? (
        <section className="panel empty-state">
          <Users size={36} />
          <h3>No split groups yet</h3>
          <p>Create a group (like &ldquo;Goa Trip&rdquo; or &ldquo;Roommates&rdquo;), add members, and start splitting bills fairly.</p>
          <button className="add-btn" onClick={openNewGroupModal}><Plus size={16} /> Create First Group</button>
        </section>
      ) : (
        <>
          <div className="group-tabs" role="tablist" aria-label="Expense groups">
            {groups.map(g => (
              <button
                key={g.id}
                type="button"
                className={`group-pill ${currentGroup?.id === g.id ? "active" : ""}`}
                onClick={() => { setActiveGroupId(g.id); setMemberActionError(""); }}
              >
                <Users size={15} /> {g.name} ({g.members.length})
              </button>
            ))}
          </div>

          {currentGroup && (
            <>
              <div className="cards">
                <StatCard title="Total Group Expenses" value={formatMoney(totalGroupExpense)} icon={<Wallet />} tone="expense" />
                <StatCard title="Members" value={currentGroup.members.length} icon={<Users />} tone="count" />
                <StatCard title="Recorded Bills" value={groupExpenses.length} icon={<Receipt />} tone="income" />
                <StatCard title="Pending Settlements" value={balances.pendingSettlements.length} icon={<Check />} tone="saving" />
              </div>

              <section className="panel" style={{ marginBottom: 20 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
                  <div>
                    <h2 style={{ margin: "0 0 4px" }}>{currentGroup.name}</h2>
                    <p className="muted" style={{ margin: 0 }}>Manage group members or add a shared expense.</p>
                  </div>
                  <div className="action-bar" style={{ marginTop: 0 }}>
                    <button className="add-btn" onClick={() => openExpenseModal(null)}>
                      <Plus size={16} /> Add Shared Expense
                    </button>
                    <button type="button" className="danger-btn" onClick={() => handleDeleteGroup(currentGroup)}>
                      Delete Group
                    </button>
                  </div>
                </div>

                <div className="member-chips">
                  {currentGroup.members.map(m => (
                    <span className="member-chip" key={m}>
                      {m}
                      <button type="button" aria-label={`Remove ${m}`} onClick={() => handleRemoveMember(m)}>
                        <X size={13} />
                      </button>
                    </span>
                  ))}
                </div>

                <form onSubmit={handleAddMemberToGroup} style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
                  <input
                    value={newMemberName}
                    onChange={e => { setMemberActionError(""); setNewMemberName(e.target.value); }}
                    placeholder="Add member name..."
                    style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5e1" }}
                  />
                  <button type="submit" className="secondary-btn" style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <UserPlus size={15} /> Add Member
                  </button>
                </form>
                {memberActionError && <p role="alert" style={{ color: "#dc2626", fontSize: 13, margin: "8px 0 0" }}>{memberActionError}</p>}
              </section>

              <section className="grid-two">
                <div className="panel">
                  <PanelHeader title="Member Balances" subtitle="Contributions, individual shares, and net balance" />
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Member</th>
                          <th>Paid</th>
                          <th>Share</th>
                          <th>Net Balance</th>
                        </tr>
                      </thead>
                      <tbody>
                        {currentGroup.members.map(m => {
                          const net = balances.net[m] || 0;
                          return (
                            <tr key={m}>
                              <td><strong>{m}</strong></td>
                              <td>{formatMoney(balances.paid[m] || 0)}</td>
                              <td>{formatMoney(balances.share[m] || 0)}</td>
                              <td>
                                <span className={`status-pill ${net >= 0 ? "active" : "cancelled"}`}>
                                  {net >= 0 ? `+${formatMoney(net)}` : `-${formatMoney(Math.abs(net))}`}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="panel">
                  <PanelHeader title="Who Owes Whom" subtitle="Pending settlements for this group" />
                  {balances.pendingSettlements.length === 0 ? (
                    <div className="empty">All balances are settled!</div>
                  ) : (
                    <div className="settlement-list">
                      {balances.pendingSettlements.map((s, idx) => (
                        <div className="settlement-item" key={`${s.from}-${s.to}-${idx}`}>
                          <div>
                            <strong>{s.from}</strong> owes <strong>{s.to}</strong>
                            <div className="muted" style={{ fontSize: 12 }}>{formatMoney(s.amount)}</div>
                          </div>
                          <button
                            type="button"
                            className="small-primary"
                            onClick={() => {
                              markSettlementPaid({ groupId: currentGroup.id, from: s.from, to: s.to, amount: s.amount });
                              addTransaction({
                                title: `Settlement: ${s.from} to ${s.to}`,
                                amount: s.amount,
                                type: "expense",
                                category: "Other Expenses",
                                date: new Date().toISOString().slice(0, 10),
                                source: "Split Expenses",
                                description: `Group settlement (${currentGroup.name})`,
                                sourceRefId: `settlement-${currentGroup.id}-${s.from}-${s.to}-${s.amount}-${Date.now()}`,
                              });
                              showNotice(`${s.from} marked ${formatMoney(s.amount)} paid to ${s.to}.`);
                            }}
                          >
                            Mark Paid
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>

              <section className="panel" style={{ marginTop: 20 }}>
                <PanelHeader title="Expense History" subtitle={`${groupExpenses.length} shared expense(s) in ${currentGroup.name}`} />
                {groupExpenses.length === 0 ? (
                  <div className="empty">No shared expenses recorded yet. Click &ldquo;Add Shared Expense&rdquo; to begin.</div>
                ) : (
                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Description</th>
                          <th>Category</th>
                          <th>Paid By</th>
                          <th>Split</th>
                          <th>Amount</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {groupExpenses.map(exp => (
                          <tr key={exp.id}>
                            <td><strong>{exp.description}</strong><small className="table-note">{exp.date}</small></td>
                            <td>{exp.category}</td>
                            <td>{exp.paidBy}</td>
                            <td>
                              {exp.splitType === "unequal"
                                ? "Unequal"
                                : `Equal (${(exp.participants || []).length})`}
                            </td>
                            <td className="amount-cell">{formatMoney(exp.amount)}</td>
                            <td>
                              <div className="row-actions">
                                <button aria-label="Edit shared expense" onClick={() => openExpenseModal(exp)}><Pencil size={15} /></button>
                                <button aria-label="Delete shared expense" onClick={() => handleDeleteExpense(exp)}><Trash2 size={15} /></button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}
        </>
      )}

      {groupModal && (
        <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setGroupModal(false)}>
          <form className="modal" onSubmit={saveGroup} noValidate>
            <div className="modal-head">
              <div>
                <h2>Create Split Group</h2>
                <p>Add a group name and at least 2 members.</p>
              </div>
              <button type="button" aria-label="Close group modal" onClick={() => setGroupModal(false)}><X size={18} /></button>
            </div>
            {groupError && <p role="alert" style={{ color: "#dc2626", fontSize: 13, margin: "0 0 8px" }}>{groupError}</p>}
            <label>Group Name
              <input value={groupName} onChange={e => setGroupName(e.target.value)} placeholder="e.g. Goa Trip" />
            </label>
            <label>Add Members
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  value={memberDraft}
                  onChange={e => setMemberDraft(e.target.value)}
                  placeholder="e.g. Krishna"
                  onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addDraftMember(); } }}
                />
                <button type="button" className="secondary-btn" onClick={addDraftMember}>Add</button>
              </div>
            </label>
            <div className="member-chips">
              {draftMembers.map(m => (
                <span className="member-chip" key={m}>
                  {m}
                  <button type="button" onClick={() => setDraftMembers(prev => prev.filter(x => x !== m))}><X size={13} /></button>
                </span>
              ))}
            </div>
            <button type="submit" className="submit-btn" style={{ marginTop: 14 }}>Create Group</button>
          </form>
        </div>
      )}

      {expenseForm && currentGroup && (
        <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setExpenseForm(null)}>
          <form className="modal" onSubmit={saveExpense} noValidate>
            <div className="modal-head">
              <div>
                <h2>{expenseForm.id ? "Edit Shared Expense" : "Add Shared Expense"}</h2>
                <p>Split equally or enter custom amounts per member.</p>
              </div>
              <button type="button" aria-label="Close expense modal" onClick={() => setExpenseForm(null)}><X size={18} /></button>
            </div>
            {expenseError && <p role="alert" style={{ color: "#dc2626", fontSize: 13, margin: "0 0 8px" }}>{expenseError}</p>}
            <label>Description
              <input
                value={expenseForm.description}
                onChange={e => setExpenseForm(prev => ({ ...prev, description: e.target.value }))}
                placeholder="e.g. Hotel"
              />
            </label>
            <div className="form-row">
              <label>Amount (₹)
                <input
                  type="number"
                  min="1"
                  value={expenseForm.amount}
                  onChange={e => setExpenseForm(prev => ({ ...prev, amount: e.target.value }))}
                />
              </label>
              <label>Category
                <select
                  value={expenseForm.category}
                  onChange={e => setExpenseForm(prev => ({ ...prev, category: e.target.value }))}
                >
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </label>
            </div>
            <div className="form-row">
              <label>Paid By
                <select
                  value={expenseForm.paidBy}
                  onChange={e => setExpenseForm(prev => ({ ...prev, paidBy: e.target.value }))}
                >
                  {currentGroup.members.map(m => <option key={m}>{m}</option>)}
                </select>
              </label>
              <label>Split Type
                <select
                  value={expenseForm.splitType}
                  onChange={e => setExpenseForm(prev => ({ ...prev, splitType: e.target.value }))}
                >
                  <option value="equal">Equal Split</option>
                  <option value="unequal">Unequal Split</option>
                </select>
              </label>
            </div>

            <div>
              <span style={{ fontSize: 12, fontWeight: 700 }}>
                {expenseForm.splitType === "equal" ? "Participants (Equal Share)" : "Custom Share Per Member (₹)"}
              </span>
              <div className="split-check-grid">
                {currentGroup.members.map(m => (
                  <label className="split-check-item" key={m}>
                    <span>{m}</span>
                    {expenseForm.splitType === "equal" ? (
                      <input
                        type="checkbox"
                        checked={expenseForm.participants.includes(m)}
                        onChange={() => toggleParticipant(m)}
                      />
                    ) : (
                      <input
                        type="number"
                        min="0"
                        value={expenseForm.customSplits?.[m] ?? ""}
                        onChange={e =>
                          setExpenseForm(prev => ({
                            ...prev,
                            customSplits: { ...prev.customSplits, [m]: e.target.value },
                          }))
                        }
                        placeholder="0"
                      />
                    )}
                  </label>
                ))}
              </div>
            </div>

            <button type="submit" className="submit-btn" style={{ marginTop: 14 }}>
              {expenseForm.id ? "Save Expense" : "Add Expense"}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
