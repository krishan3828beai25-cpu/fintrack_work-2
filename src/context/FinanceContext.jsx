import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";
const FinanceContext = createContext();

const demoTransactions = [];

export function FinanceProvider({ children }) {
  const [transactions, setTransactions] = useState(() => {
    const saved = localStorage.getItem("fintrack_transactions");
    return saved ? JSON.parse(saved) : demoTransactions;
  });

  const [subscriptions, setSubscriptions] = useState(() => {
    try { return JSON.parse(localStorage.getItem("fintrack_subscriptions")) || []; } catch { return []; }
  });
  const [financialGoals, setFinancialGoals] = useState(() => {
    try { return JSON.parse(localStorage.getItem("fintrack_financial_goals")) || []; } catch { return []; }
  });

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
    localStorage.setItem("fintrack_financial_goals", JSON.stringify(financialGoals));
  }, [financialGoals]);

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

  const addTransaction = transaction => {
    setTransactions(current => [
      { ...transaction, id: Date.now(), amount: Number(transaction.amount) },
      ...current
    ]);
  };

  const deleteTransaction = id => {
    setTransactions(current => current.filter(t => t.id !== id));
  };

  const updateTransaction = (id, updates) => setTransactions(current => current.map(t => t.id === id ? { ...t, ...updates, amount: Number(updates.amount ?? t.amount) } : t));
  const clearTransactions = () => setTransactions([]);

  const addSubscription = item => setSubscriptions(current => [{ ...item, id: Date.now(), amount: Number(item.amount) }, ...current]);
  const updateSubscription = (id, updates) => setSubscriptions(current => current.map(item => item.id === id ? { ...item, ...updates, amount: Number(updates.amount ?? item.amount) } : item));
  const deleteSubscription = id => setSubscriptions(current => current.filter(item => item.id !== id));

  const addFinancialGoal = item => setFinancialGoals(current => [{ ...item, id: Date.now(), target: Number(item.target), saved: Number(item.saved || 0) }, ...current]);
  const updateFinancialGoal = (id, updates) => setFinancialGoals(current => current.map(item => item.id === id ? { ...item, ...updates, target: Number(updates.target ?? item.target), saved: Number(updates.saved ?? item.saved) } : item));
  const deleteFinancialGoal = id => setFinancialGoals(current => current.filter(item => item.id !== id));

  return (
    <FinanceContext.Provider value={{
      transactions, subscriptions, financialGoals,
      manualIncome,
      budget,
      goal,
      planner,
      setManualIncome,
      setBudget,
      setGoal,
      setPlanner,
      addTransaction, updateTransaction,
      deleteTransaction, addSubscription, updateSubscription, deleteSubscription,
      addFinancialGoal, updateFinancialGoal, deleteFinancialGoal,
      clearTransactions
    }}>
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinance() {
  return useContext(FinanceContext);
}