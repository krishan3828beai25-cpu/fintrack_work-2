import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  calculateSummary,
  normalizeTransaction,
} from "../utils/finance";
const FinanceContext = createContext();

const demoTransactions = [];

function readStorage(key, fallback) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
}

function generateId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function FinanceProvider({ children }) {
  const [transactions, setTransactions] = useState(() => {
    const saved = readStorage("fintrack_transactions", demoTransactions);
    return Array.isArray(saved) ? saved.map((t, idx) => normalizeTransaction(t, idx)) : [];
  });

  const [subscriptions, setSubscriptions] = useState(() => {
    try { return JSON.parse(localStorage.getItem("fintrack_subscriptions")) || []; } catch { return []; }
  });
  const [bills, setBills] = useState(() => readStorage("fintrack_bills", []));
  const [financialGoals, setFinancialGoals] = useState(() => readStorage("fintrack_financial_goals", []));
  const [groups, setGroups] = useState(() => readStorage("fintrack_groups", []));
  const [sharedExpenses, setSharedExpenses] = useState(() => readStorage("fintrack_shared_expenses", []));
  const [settlements, setSettlements] = useState(() => readStorage("fintrack_settlements", []));
  const [challenges, setChallenges] = useState(() => readStorage("fintrack_challenges", []));
  const [moodEntries, setMoodEntries] = useState(() => readStorage("fintrack_mood_entries", []));

  const [manualIncome, setManualIncome] = useState(
    () => Number(localStorage.getItem("fintrack_manual_income")) || 0
  );

  const [budget, setBudget] = useState(
    () => Number(localStorage.getItem("fintrack_budget")) || 20000
  );

  const [goal, setGoal] = useState(
    () => Number(localStorage.getItem("fintrack_goal")) || 100000
  );

  const [planner, setPlanner] = useState(() => {
    const saved = localStorage.getItem("fintrack_money_planner");
    return saved ? JSON.parse(saved) : {
      mode: "student",
      amount: 10000,
      start: new Date().toISOString().slice(0, 10),
      end: new Date(Date.now() + 29 * 86400000).toISOString().slice(0, 10),
      savingsPercent: 20,
      futureGoal: "Laptop / education",
      futureTarget: 30000
    };
  });

  useEffect(() => {
    localStorage.setItem("fintrack_transactions", JSON.stringify(transactions));
  }, [transactions]);

  useEffect(() => {
    localStorage.setItem("fintrack_subscriptions", JSON.stringify(subscriptions));
  }, [subscriptions]);

  useEffect(() => {
    localStorage.setItem("fintrack_bills", JSON.stringify(bills));
  }, [bills]);

  useEffect(() => {
    localStorage.setItem("fintrack_financial_goals", JSON.stringify(financialGoals));
  }, [financialGoals]);

  useEffect(() => {
    localStorage.setItem("fintrack_groups", JSON.stringify(groups));
  }, [groups]);

  useEffect(() => {
    localStorage.setItem("fintrack_shared_expenses", JSON.stringify(sharedExpenses));
  }, [sharedExpenses]);

  useEffect(() => {
    localStorage.setItem("fintrack_settlements", JSON.stringify(settlements));
  }, [settlements]);

  useEffect(() => {
    localStorage.setItem("fintrack_challenges", JSON.stringify(challenges));
  }, [challenges]);

  useEffect(() => {
    localStorage.setItem("fintrack_mood_entries", JSON.stringify(moodEntries));
  }, [moodEntries]);

  useEffect(() => {
    localStorage.setItem("fintrack_manual_income", manualIncome);
  }, [manualIncome]);

  useEffect(() => {
    localStorage.setItem("fintrack_budget", budget);
  }, [budget]);

  useEffect(() => {
    localStorage.setItem("fintrack_goal", goal);
  }, [goal]);

  useEffect(() => {
    localStorage.setItem("fintrack_money_planner", JSON.stringify(planner));
  }, [planner]);

  const addTransaction = useCallback(transaction => {
    const normalized = normalizeTransaction({
      ...transaction,
      id: transaction.id ?? generateId(),
      createdAt: transaction.createdAt || new Date().toISOString(),
    });
    if (normalized.amount <= 0 || Number.isNaN(normalized.amount)) return null;

    setTransactions(current => {
      if (
        normalized.sourceRefId &&
        current.some(t => t.sourceRefId === normalized.sourceRefId)
      ) {
        return current;
      }
      if (current.some(t => t.id === normalized.id)) {
        return current;
      }
      return [normalized, ...current];
    });
    return normalized;
  }, []);

  const deleteTransaction = useCallback(id => {
    setTransactions(current => current.filter(t => t.id !== id));
  }, []);

  const updateTransaction = useCallback((id, updates) => {
    setTransactions(current =>
      current.map(t =>
        t.id === id
          ? normalizeTransaction({
              ...t,
              ...updates,
              id: t.id,
              amount: Number(updates.amount ?? t.amount),
            })
          : t
      )
    );
  }, []);

  const getAllTransactions = useCallback(() => transactions, [transactions]);

  const getTotalIncome = useCallback(
    () => calculateSummary(transactions, manualIncome).income,
    [transactions, manualIncome]
  );

  const getTotalExpenses = useCallback(
    () => calculateSummary(transactions, manualIncome).expense,
    [transactions, manualIncome]
  );

  const getTotalSavings = useCallback(
    () => calculateSummary(transactions, manualIncome).saving,
    [transactions, manualIncome]
  );

  const getTransactionsByCategory = useCallback(
    category => transactions.filter(t => t.category === category),
    [transactions]
  );

  const clearTransactions = useCallback(() => setTransactions([]), []);

  const addSubscription = useCallback(item => {
    setSubscriptions(current => [{ ...item, id: Date.now(), amount: Number(item.amount) }, ...current]);
  }, []);

  const updateSubscription = useCallback((id, updates) => {
    setSubscriptions(current => current.map(item => item.id === id ? { ...item, ...updates, amount: Number(updates.amount ?? item.amount) } : item));
  }, []);

  const deleteSubscription = useCallback(id => {
    setSubscriptions(current => current.filter(item => item.id !== id));
  }, []);

  const addBill = useCallback(item => {
    const newBill = { ...item, id: generateId(), amount: Number(item.amount) };
    setBills(current => [newBill, ...current]);
    return newBill;
  }, []);

  const updateBill = useCallback((id, updates) => {
    setBills(current =>
      current.map(item =>
        item.id === id
          ? { ...item, ...updates, amount: Number(updates.amount ?? item.amount) }
          : item
      )
    );
  }, []);

  const deleteBill = useCallback(id => {
    setBills(current => current.filter(item => item.id !== id));
  }, []);

  const addFinancialGoal = useCallback(item => {
    setFinancialGoals(current => [{ ...item, id: Date.now(), target: Number(item.target), saved: Number(item.saved || 0) }, ...current]);
  }, []);

  const updateFinancialGoal = useCallback((id, updates) => {
    setFinancialGoals(current => current.map(item => item.id === id ? { ...item, ...updates, target: Number(updates.target ?? item.target), saved: Number(updates.saved ?? item.saved) } : item));
  }, []);

  const deleteFinancialGoal = useCallback(id => {
    setFinancialGoals(current => current.filter(item => item.id !== id));
  }, []);

  // Split Expenses: Groups, Shared Expenses, Settlements
  const addGroup = useCallback(group => {
    const newGroup = { ...group, id: generateId(), createdAt: new Date().toISOString() };
    setGroups(current => [newGroup, ...current]);
    return newGroup;
  }, []);

  const updateGroup = useCallback((id, updates) => {
    setGroups(current => current.map(g => g.id === id ? { ...g, ...updates } : g));
  }, []);

  const deleteGroup = useCallback(id => {
    setGroups(current => current.filter(g => g.id !== id));
    setSharedExpenses(current => current.filter(e => e.groupId !== id));
    setSettlements(current => current.filter(s => s.groupId !== id));
  }, []);

  const addSharedExpense = useCallback(expense => {
    const newExpense = {
      ...expense,
      id: expense.id || generateId(),
      amount: Number(expense.amount),
      payments: expense.payments || [],
    };
    setSharedExpenses(current => [newExpense, ...current]);
    return newExpense;
  }, []);

  const updateSharedExpense = useCallback((id, updates) => {
    setSharedExpenses(current =>
      current.map(e =>
        e.id === id
          ? {
              ...e,
              ...updates,
              amount: Number(updates.amount ?? e.amount),
            }
          : e
      )
    );
  }, []);

  const deleteSharedExpense = useCallback(id => {
    setSharedExpenses(current => current.filter(e => e.id !== id));
    setTransactions(current =>
      current.filter(
        t => t.sourceRefId !== `split-orig-${id}` && !String(t.sourceRefId || "").startsWith(`split-pay-${id}-`)
      )
    );
  }, []);

  const upsertTransactionByRef = useCallback((sourceRefId, txData) => {
    setTransactions(current => {
      const idx = current.findIndex(t => t.sourceRefId === sourceRefId);
      if (idx >= 0) {
        return current.map((t, i) =>
          i === idx ? normalizeTransaction({ ...t, ...txData, id: t.id, sourceRefId }) : t
        );
      }
      return [
        normalizeTransaction({
          ...txData,
          id: generateId(),
          sourceRefId,
          createdAt: new Date().toISOString(),
        }),
        ...current,
      ];
    });
  }, []);

  const deleteTransactionByRef = useCallback(sourceRefId => {
    setTransactions(current => current.filter(t => t.sourceRefId !== sourceRefId));
  }, []);

  const markSettlementPaid = useCallback(settlement => {
    setSettlements(current => [
      { ...settlement, id: generateId(), amount: Number(settlement.amount), paidAt: new Date().toISOString() },
      ...current
    ]);
  }, []);

  // No Spend Challenges
  const addChallenge = useCallback(challenge => {
    setChallenges(current => [{ ...challenge, id: generateId(), checkIns: challenge.checkIns || [] }, ...current]);
  }, []);

  const updateChallenge = useCallback((id, updates) => {
    setChallenges(current => current.map(c => c.id === id ? { ...c, ...updates } : c));
  }, []);

  const deleteChallenge = useCallback(id => {
    setChallenges(current => current.filter(c => c.id !== id));
  }, []);

  // Spending Mood Tracker
  const addMoodEntry = useCallback(entry => {
    setMoodEntries(current => [
      { ...entry, id: generateId(), amount: entry.amount !== "" && entry.amount != null ? Number(entry.amount) : 0 },
      ...current
    ]);
  }, []);

  const updateMoodEntry = useCallback((id, updates) => {
    setMoodEntries(current =>
      current.map(m => m.id === id ? { ...m, ...updates, amount: updates.amount !== "" && updates.amount != null ? Number(updates.amount) : 0 } : m)
    );
  }, []);

  const deleteMoodEntry = useCallback(id => {
    setMoodEntries(current => current.filter(m => m.id !== id));
  }, []);

  const value = useMemo(() => ({
    transactions,
    subscriptions,
    bills,
    financialGoals,
    groups,
    sharedExpenses,
    settlements,
    challenges,
    moodEntries,
    manualIncome,
    budget,
    goal,
    planner,
    setManualIncome,
    setBudget,
    setGoal,
    setPlanner,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    getAllTransactions,
    getTotalIncome,
    getTotalExpenses,
    getTotalSavings,
    getTransactionsByCategory,
    addSubscription,
    updateSubscription,
    deleteSubscription,
    addBill,
    updateBill,
    deleteBill,
    addFinancialGoal,
    updateFinancialGoal,
    deleteFinancialGoal,
    addGroup,
    updateGroup,
    deleteGroup,
    addSharedExpense,
    updateSharedExpense,
    deleteSharedExpense,
    upsertTransactionByRef,
    deleteTransactionByRef,
    markSettlementPaid,
    addChallenge,
    updateChallenge,
    deleteChallenge,
    addMoodEntry,
    updateMoodEntry,
    deleteMoodEntry,
    clearTransactions
  }), [
    transactions,
    subscriptions,
    bills,
    financialGoals,
    groups,
    sharedExpenses,
    settlements,
    challenges,
    moodEntries,
    manualIncome,
    budget,
    goal,
    planner,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    getAllTransactions,
    getTotalIncome,
    getTotalExpenses,
    getTotalSavings,
    getTransactionsByCategory,
    addSubscription,
    updateSubscription,
    deleteSubscription,
    addBill,
    updateBill,
    deleteBill,
    addFinancialGoal,
    updateFinancialGoal,
    deleteFinancialGoal,
    addGroup,
    updateGroup,
    deleteGroup,
    addSharedExpense,
    updateSharedExpense,
    deleteSharedExpense,
    upsertTransactionByRef,
    deleteTransactionByRef,
    markSettlementPaid,
    addChallenge,
    updateChallenge,
    deleteChallenge,
    addMoodEntry,
    updateMoodEntry,
    deleteMoodEntry,
    clearTransactions
  ]);

  return (
    <FinanceContext.Provider value={value}>
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinance() {
  return useContext(FinanceContext);
}

export const useTransactions = useFinance;