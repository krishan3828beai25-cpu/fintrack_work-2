import React from "react";

export default function PageLoader({ label = "Loading page..." }) {
  return (
    <div className="panel empty-state" role="status" aria-live="polite">
      <div className="page-loader-spinner" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}
