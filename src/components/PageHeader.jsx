import React from "react";
import { Plus } from "lucide-react";

export default function PageHeader({ title, onAdd }) {
  return (
    <header className="topbar">
      <div>
        <span className="eyebrow">FINANCIAL OVERVIEW</span>
        <h1>{title}</h1>
      </div>

      {onAdd && (
        <button className="add-btn" onClick={onAdd}>
          <Plus size={18} /> Add Transaction
        </button>
      )}
    </header>
  );
}