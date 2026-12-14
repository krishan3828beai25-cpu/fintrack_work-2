import React, { memo } from "react";

const StatCard = memo(function StatCard({ title, value, icon, tone }) {
  return (
    <div className={`stat ${tone}`}>
      <div className="stat-icon">{icon}</div>
      <div>
        <span>{title}</span>
        <strong>{value}</strong>
      </div>
    </div>
  );
});

export default StatCard;