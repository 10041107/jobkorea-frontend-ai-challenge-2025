import React, { useMemo } from "react";
import { motion } from "framer-motion";

/**
 * 슬롯머신(롤링) 숫자 카운터
 * - 각 자리(천단위 구분 전 숫자)마다 세로로 0~9 스택을 만들어 translateY로 롤링
 * - 자리수가 바뀌면 자동으로 앞에 0을 채워 길이를 맞춥니다.
 */
type Props = {
  value: number;
  minDigits?: number; // 기본 2
  digitHeight?: number; // px, CSS와 일치해야 함
  className?: string;
};

const DIGITS = Array.from({ length: 10 }, (_, i) => String(i));

export default function AnimatedCounter({
  value,
  minDigits = 2,
  digitHeight = 24,
  className,
}: Props) {
  const [digits, cols] = useMemo(() => {
    const s = value.toLocaleString(); // "12,345"
    const compact = s.replace(/,/g, "");
    const padLen = Math.max(minDigits, compact.length);
    const padded = compact.padStart(padLen, "0");
    // 천 단위 구분은 별도 노드로 렌더
    const columns = s.split("").map((ch) => (/\d/.test(ch) ? "digit" : "comma"));
    return [padded, columns] as const;
  }, [value, minDigits]);

  let dIdx = 0;
  return (
    <span className={className} style={{ display: "inline-flex", alignItems: "center", lineHeight: 1 }}>
      {cols.map((type, i) => {
        if (type === "comma") {
          return <span key={`c-${i}`} style={{ margin: "0 2px" }}>,</span>;
        }
        const n = Number(digits[dIdx++]);
        return (
          <span key={`d-${i}`} style={{ width: 14, height: digitHeight, overflow: "hidden", display: "inline-block" }}>
            <motion.div
              // 0~9가 세로로 10칸 쌓여 있고, n * height 만큼 위로 올림
              animate={{ y: -n * digitHeight }}
              transition={{ type: "spring", mass: 0.8, damping: 18, stiffness: 190 }}
              style={{ display: "flex", flexDirection: "column" }}
            >
              {DIGITS.map((d) => (
                <div key={d} style={{ height: digitHeight, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {d}
                </div>
              ))}
            </motion.div>
          </span>
        );
      })}
    </span>
  );
}
