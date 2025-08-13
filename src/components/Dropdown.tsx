import React, { useEffect, useRef, useState } from "react";

type Option = { value: string; label: string };
type Props = {
  value?: string;
  onChange?: (v: string) => void;
  options: Option[];
  placeholder?: string;
};

export default function Dropdown({ value, onChange, options, placeholder }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener("mousedown", close);
    return () => window.removeEventListener("mousedown", close);
  }, []);

  return (
    <div className="ddUp" ref={ref}>
      <button className={`ddUpTrigger ${open ? "open" : ""}`} onClick={() => setOpen(o => !o)} type="button">
        <span>{options.find(o => o.value === value)?.label || placeholder}</span>
        <span className="ddCaret">▴</span>
      </button>

      {open && (
        <div className="ddUpMenu"> {/* 위로 펼침 */}
          {options.map(opt => (
            <button
              key={opt.value}
              className={`ddUpItem ${opt.value === value ? "selected" : ""}`}
              onClick={() => { onChange?.(opt.value); setOpen(false); }}
              type="button"
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
