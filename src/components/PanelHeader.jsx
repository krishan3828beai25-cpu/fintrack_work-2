import React, { memo } from "react";

const PanelHeader = memo(function PanelHeader({ title, subtitle }) {
  return (
    <div className="panel-head">
      <div>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
    </div>
  );
});

export default PanelHeader;