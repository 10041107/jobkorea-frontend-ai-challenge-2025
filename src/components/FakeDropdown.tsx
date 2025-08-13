import React from "react";

type Props = { placeholder: string; helper?: string; onHelperClick?: () => void };

export default function FakeDropdown({ placeholder, helper, onHelperClick }: Props) {
  return (
    <>
      <div className="fakeDropdown">
        <span className="ddPlaceholder">{placeholder}</span>
        <span className="ddCaret">▾</span>
      </div>
      {helper && (
        <button type="button" className="helper asLink" onClick={onHelperClick}>
          {helper}
          <span className="helperDot"> ⓘ</span>
        </button>
      )}
    </>
  );
}
