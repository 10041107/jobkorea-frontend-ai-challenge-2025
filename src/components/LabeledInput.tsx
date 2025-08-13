import React from "react";

type Props = {
  label: string;
  placeholder?: string;
  counter?: string;
  hasAdd?: boolean;
};

export default function LabeledInput({ label, placeholder, counter, hasAdd }: Props) {
  return (
    <div className="labeledInput">
      <div className="liHeader">
        <span className="liLabel">{label}</span>
        {counter && <span className="liCounter">{counter}</span>}
      </div>
      <div className="liControl">
        <input className="textInput" placeholder={placeholder} />
        {hasAdd && <button className="addBtn">추가</button>}
      </div>
    </div>
  );
}
