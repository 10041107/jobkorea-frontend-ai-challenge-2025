import React, { useEffect, useMemo, useState } from "react";

type ColumnData = {
  left: string[];
  mid: (leftKey: string | null) => string[];
  right: (leftKey: string | null, midKey: string | null) => string[];
};

export type Triple = { left?: string; mid?: string; right?: string };

type Props = {
  open: boolean;
  title: string;
  onClose: () => void;
  onConfirm: (selected: Triple[]) => void;

  data: ColumnData;
  searchPlaceholder?: string;
  actionLabel?: string;
  cancelLabel?: string;

  columnTitles?: [string, string, string?];
  twoColumn?: boolean;
  multiSelect?: boolean;
  limit?: number;
  allowAllKeys?: boolean;

  initialSelected?: Triple[];
  showBackButton?: boolean;
};

export default function PickerModal({
  open, title, onClose, onConfirm, data,
  searchPlaceholder = "검색어를 입력하세요.",
  actionLabel = "확인",
  cancelLabel = "취소",
  columnTitles = ["", "", ""],
  twoColumn = false,
  multiSelect = false,
  limit = 10,
  allowAllKeys = true,
  initialSelected = [],
  showBackButton = true,
}: Props) {
  const [left, setLeft] = useState<string | null>(null);
  const [mid, setMid] = useState<string | null>(null);
  const [right, setRight] = useState<string | null>(null);
  const [q, setQ] = useState("");

  const leftList  = useMemo(() => data.left.filter(x => (q ? x.includes(q) : true)), [data.left, q]);
  const midList   = useMemo(() => data.mid(left).filter(x => (q ? x.includes(q) : true)), [data, left, q]);
  const rightList = useMemo(
    () => (twoColumn ? [] : data.right(left, mid).filter(x => (q ? x.includes(q) : true))),
    [data, left, mid, q, twoColumn]
  );

  const [picked, setPicked] = useState<Triple[]>([]);

  useEffect(() => {
    if (open) {
      // 초기 선택 복원
      const uniq = Array.from(new Map(initialSelected.map(t => [JSON.stringify(t), t])).values());
      setPicked(uniq);
      const first = initialSelected[0];
      setLeft(first?.left ?? null);
      setMid(first?.mid ?? null);
      setRight(first?.right ?? null);
      setQ("");
    }
  }, [open, initialSelected]);

  const togglePick = (t: Triple) => {
    if (!multiSelect) return;
    setPicked(prev => {
      const key = JSON.stringify(t);
      const i = prev.findIndex(x => JSON.stringify(x) === key);
      if (i >= 0) { const cp = [...prev]; cp.splice(i, 1); return cp; }
      if (prev.length >= limit) return prev;
      return [...prev, t];
    });
  };

  if (!open) return null;

  const hasSingle = !!(left || mid || right);
  const isAll = (s?: string) => !!(allowAllKeys && s && /전체$/.test(s));

  const confirm = () => {
    if (multiSelect) onConfirm(picked);
    else onConfirm(hasSingle ? [{ left: left ?? undefined, mid: mid ?? undefined, right: right ?? undefined }] : []);
  };

  return (
    <div className="overlay">
      <div className={`pickerModal ${twoColumn ? "twoCols" : ""}`}>
        {/* 고정 헤더 */}
        <div className="pickerHead stickyTop">
          <div className="headLeft">
            {showBackButton && (
              <button className="pickerBack" onClick={onClose} aria-label="back">←</button>
            )}
            <div className="pickerTitle">{title}</div>
          </div>
          <button className="pickerClose" onClick={onClose} aria-label="close">✕</button>
        </div>

        {/* 고정 검색 */}
        <div className="pickerSearchRow stickyTop">
          <input
            className="pickerSearch"
            placeholder={searchPlaceholder}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <button className="pickerSearchIcon" aria-hidden>🔍</button>
        </div>

        {/* 고정 카테고리 헤더 */}
        <div className={`pickerGridHeader stickyTop ${twoColumn ? "twoCols" : ""}`}>
          <div className="colTitle">{columnTitles[0] ?? ""}</div>
          <div className="colTitle">{columnTitles[1] ?? ""}</div>
          {!twoColumn && <div className="colTitle">{columnTitles[2] ?? ""}</div>}
        </div>

        {/* 본문: 각 열 독립 스크롤 */}
        <div className={`pickerGridBody ${twoColumn ? "twoCols" : ""}`}>
          <ul className="pickerCol">
            {leftList.map(item => (
              <li key={item}>
                <button
                  className={`pickerItem ${left === item ? "active" : ""}`}
                  onClick={() => { setLeft(item); setMid(null); setRight(null); }}
                >{item}</button>
              </li>
            ))}
          </ul>

          <ul className="pickerCol">
            {midList.map(item => {
              const pickedHere = picked.some(p => p.left === left && p.mid === item && !p.right);
              return (
                <li key={item}>
                  <button
                    className={`pickerItem ${mid === item ? "active" : ""} ${pickedHere ? "picked" : ""}`}
                    onClick={() => {
                      setMid(item); setRight(null);
                      if (multiSelect && left) togglePick({ left, mid: item });
                    }}
                  >
                    {item}{isAll(item) ? " (전체)" : ""}
                  </button>
                </li>
              );
            })}
          </ul>

          {!twoColumn && (
            <ul className="pickerCol">
              {rightList.map(item => {
                const pickedHere = picked.some(p => p.left === left && p.mid === mid && p.right === item);
                return (
                  <li key={item}>
                    <button
                      className={`pickerItem ${right === item ? "active" : ""} ${pickedHere ? "picked" : ""}`}
                      onClick={() => {
                        setRight(item);
                        if (multiSelect && left && mid) togglePick({ left, mid, right: item });
                      }}
                    >
                      {item}{isAll(item) ? " (전체)" : ""}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* 하단 고정: 선택칩 + 전체해제 + 취소/확인 */}
        <div className="pickerBottom stickyBottom">
          {multiSelect && (
            <div className="pickerSelected">
              <div className="selBar">
                <div className="selCount">{`${picked.length}/${limit}`}</div>
                <button className="selClearAll" onClick={() => setPicked([])}>전체 해제</button>
              </div>
              <div className="selChips">
                {picked.map((t, idx) => {
                  const label = t.right ?? t.mid ?? t.left ?? "";
                  return (
                    <span key={`${label}-${idx}`} className="chip">
                      {label}
                      <button className="chipX" onClick={() => setPicked(p => p.filter((_, i) => i !== idx))} aria-label="remove">×</button>
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          <div className="pickerFooter">
            <button className="pickerCancel" onClick={onClose}>{cancelLabel}</button>
            <button
              className="pickerConfirm"
              onClick={confirm}
              disabled={multiSelect ? false : !hasSingle}
            >
              {actionLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}