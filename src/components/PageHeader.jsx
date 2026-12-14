import React, { memo } from "react";
import { Plus } from "lucide-react";

const PageHeader = memo(function PageHeader({ title, subtitle, onAdd, actionLabel = "Add Transaction" }) {
  return (
    <header className="topbar">
      <div>
        <span className="eyebrow">FINANCIAL OVERVIEW</span>
        <h1>{title}</h1>
        {subtitle && <p className="page-intro" style={{ margin: "6px 0 0" }}>{subtitle}</p>}
      </div>

      {onAdd && (
        <button className="add-btn" onClick={onAdd}>
          <Plus size={18} /> {actionLabel}
        </button>
      )}
    </header>
  );
});

export default PageHeader;