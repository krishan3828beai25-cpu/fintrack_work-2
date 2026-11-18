import React from "react";
import { ArrowDownRight, ArrowUpRight, Trash2 } from "lucide-react";import { formatMoney } from "../utils/finance";

export default function TransactionList({ transactions, onDelete }) {
  if (!transactions.length) {
    return <div className="empty">No transactions found.</div>;
  }

  return (
    <div className="transactions">
      {transactions.map(t => (
        <div className="transaction" key={t.id}>
          <div className={`tx-icon ${t.type}`}>
            {t.type === "income" ? <ArrowUpRight size={18} /> : <ArrowDownRight size={18} />}
          </div>

          <div className="tx-info">
            <strong>{t.title}</strong>
            <span>
              {t.category} • {new Date(t.date).toLocaleDateString("en-IN")}
              {t.note ? ` • ${t.note}` : ""}
            </span>
          </div>

          <strong className={t.type}>
            {t.type === "income" ? "+" : "-"}{formatMoney(t.amount)}
          </strong>

          <button className="delete" onClick={() => onDelete(t.id)}>
            <Trash2 size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}