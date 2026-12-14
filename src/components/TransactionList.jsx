import React, { memo } from "react";
import { ArrowDownRight, ArrowLeftRight, ArrowUpRight, Eye, Pencil, Trash2 } from "lucide-react";
import { formatMoney, isIncomeTransaction, isReimbursementTransaction } from "../utils/finance";

const TransactionList = memo(function TransactionList({
  transactions,
  onDelete,
  onEdit,
  onView,
}) {
  if (!transactions.length) {
    return <div className="empty">No transactions found.</div>;
  }

  return (
    <div className="transactions">
      {transactions.map(t => {
        const isCredit = isIncomeTransaction(t);
        const isReimbursement = isReimbursementTransaction(t);
        const typeTone = isCredit ? "income" : isReimbursement ? "count" : "expense";
        const badgeLabel = isCredit ? "Credit" : isReimbursement ? "Reimbursement" : "Debit";
        const badgeClass = isCredit ? "active" : isReimbursement ? "partial" : "cancelled";
        const desc = t.description || t.note;
        return (
          <div className="transaction" key={t.id}>
            <div className={`tx-icon ${typeTone}`}>
              {isCredit ? (
                <ArrowUpRight size={18} />
              ) : isReimbursement ? (
                <ArrowLeftRight size={18} />
              ) : (
                <ArrowDownRight size={18} />
              )}
            </div>

            <div className="tx-info">
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <strong>{t.title}</strong>
                <span className={`status-pill ${badgeClass}`}>
                  {badgeLabel}
                </span>
              </div>
              <span>
                #{t.id} • {t.category} • {new Date(t.date).toLocaleDateString("en-IN")}
                {t.source ? ` • ${t.source}` : ""}
                {t.paymentMethod ? ` • ${t.paymentMethod}` : ""}
                {desc ? ` • ${desc}` : ""}
              </span>
            </div>

            <strong className={typeTone}>
              {isCredit ? "+" : isReimbursement ? "" : "-"}{formatMoney(t.amount)}
            </strong>

            <div className="row-actions">
              {onView && (
                <button
                  type="button"
                  aria-label={`View ${t.title}`}
                  onClick={() => onView(t)}
                >
                  <Eye size={15} />
                </button>
              )}
              {onEdit && (
                <button
                  type="button"
                  aria-label={`Edit ${t.title}`}
                  onClick={() => onEdit(t)}
                >
                  <Pencil size={15} />
                </button>
              )}
              <button
                type="button"
                className="delete"
                aria-label={`Delete ${t.title}`}
                onClick={() => onDelete(t.id)}
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
});

export default TransactionList;
