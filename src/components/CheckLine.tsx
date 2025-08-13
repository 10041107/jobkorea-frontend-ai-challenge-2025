import React from "react";

type Props = { checked: boolean; onChange?: (v: boolean) => void; label: string };

export default function CheckLine({ checked, onChange, label }: Props) {
  return (
    <label className="checkLine">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange?.(e.target.checked)}
      />
      <span className="checkText">{label}</span>
    </label>
  );
}
