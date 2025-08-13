import React from "react";

type Props = {
  title: string;
  count?: string;
  children: React.ReactNode;
  helperText?: string; // ★ 보조문구
};

export default function Section({ title, count, children, helperText }: Props) {
  return (
    <section className="section">
      <div className="sectionHeader">
        <div className="sectionTitleRow">
          <h3 className="sectionTitle">{title}</h3>
          {count && <span className="sectionCount">{count}</span>}
        </div>
        {helperText && <div className="helper">{helperText}</div>}
      </div>
      <div className="sectionBody">{children}</div>
    </section>
  );
}
