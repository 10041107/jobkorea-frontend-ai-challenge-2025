import React from "react";

type Props = {
  onClick?: () => void;
  label?: string; // 기본: "+ 추가하기"
};

export default function FakeSelect({ onClick, label = "+ 추가하기" }: Props) {
  return (
    <button
      type="button"
      className="fakeSelectBtn"
      onClick={onClick}
      aria-label={label}
    >
      <span className="plusIcon">＋</span>
      <span className="btnLabel">{label}</span>
    </button>
  );
}
