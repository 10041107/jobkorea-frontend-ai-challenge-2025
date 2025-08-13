import React, { useEffect, useMemo, useRef, useState } from "react";

type Props = {
  value: number;          // 표시할 숫자
  duration?: number;      // 한 자리 전환 시간(ms)
  className?: string;
};

const DIGITS = Array.from({ length: 10 }, (_, i) => i);

function splitDigits(n: number) {
  const s = Math.max(0, n).toLocaleString(); // "12,345"
  // 콤마 포함으로 자릿수 유지 -> 숫자/구분자 각각 노드화
  return s.split("");
}

export default function CountTicker({ value, duration = 450, className }: Props) {
  const [prev, setPrev] = useState(value);
  const containerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => { setPrev(value); }, [value]);

  const parts = useMemo(() => splitDigits(value), [value]);

  return (
    <span ref={containerRef} className={`countTicker ${className || ""}`}>
      {parts.map((ch, idx) => {
        const isComma = ch === ",";
        if (isComma) return <span key={`c-${idx}`} className="ct-comma">,</span>;

        const d = Number(ch);
        // 각 자릿수는 0~9가 수직 스택; 원하는 숫자 위치로 translateY
        return (
          <span key={`d-${idx}`} className="ct-digitCol" aria-hidden="true">
            <span
              className="ct-stack"
              style={{
                transform: `translateY(${-d * 1.1}em)`,
                transition: `transform ${duration}ms cubic-bezier(.2,.7,0,1)`,
              }}
            >
              {DIGITS.map(n => (
                <span key={n} className="ct-digit">{n}</span>
              ))}
            </span>
          </span>
        );
      })}
    </span>
  );
}
