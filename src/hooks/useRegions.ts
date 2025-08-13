import { useEffect, useState } from "react";
import type { RegionTree } from "../data/regions";
import { REGIONS as FALLBACK } from "../data/regions";

/** RegionTree 타입 가드: { [sido]: { [sigungu]: string[] } } 인지 판별 */
function isRegionTree(obj: any): obj is RegionTree {
  if (!obj || typeof obj !== "object") return false;
  for (const sido of Object.keys(obj)) {
    const mid = obj[sido];
    if (!mid || typeof mid !== "object") return false;
    for (const sg of Object.keys(mid)) {
      const arr = mid[sg];
      if (!Array.isArray(arr)) return false;
      if (!arr.every((x: any) => typeof x === "string")) return false;
    }
  }
  return true;
}

/** 평탄화 레코드(법정동명) 배열을 RegionTree로 변환 (최소 정규화) */
function normalizeFromFlat(lines: Array<{ 법정동명: string; 폐지여부?: string }>): RegionTree {
  const tree: RegionTree = {};
  const SIDO_END = /(특별시|광역시|특별자치시|특별자치도|도)$/;

  const isExist = (s?: string) => (s ? s.trim() === "존재" : true);
  const isLeaf = (name: string) => /(동|가|리|읍|면)$/.test(name);

  for (const row of lines) {
    if (!isExist(row.폐지여부)) continue;
    const full = row.법정동명?.trim();
    if (!full) continue;

    // 1) 시·도 절단
    const m = full.match(new RegExp(`^(.*?${SIDO_END.source})`));
    if (!m) continue;
    const sido = m[1].trim();
    const rest = full.slice(m[1].length).trim();

    tree[sido] ??= {};

    if (!rest) {
      const bucket = `${sido.replace(SIDO_END, "")} 전체`;
      tree[sido][bucket] ??= [];
      continue;
    }

    const parts = rest.split(/\s+/).filter(Boolean);
    if (!parts.length) continue;

    const last = parts[parts.length - 1];
    if (!isLeaf(last)) {
      // 시군구 라인
      const sg = parts.join(" ");
      tree[sido][sg] ??= [];
      continue;
    }

    // 리프(동/읍/면)
    const sg =
      parts.length > 1
        ? parts.slice(0, parts.length - 1).join(" ")
        : `${sido.replace(SIDO_END, "")} 전체`; // 세종 등 중간 없음
    tree[sido][sg] ??= [];
    if (!tree[sido][sg].includes(last)) tree[sido][sg].push(last);
  }

  // 정렬
  for (const s of Object.keys(tree)) {
    const sorted: { [k: string]: string[] } = {};
    for (const sg of Object.keys(tree[s]).sort((a, b) => a.localeCompare(b))) {
      sorted[sg] = [...tree[s][sg]].sort((a, b) => a.localeCompare(b));
    }
    tree[s] = sorted;
  }
  return tree;
}

/** 안전 로더: 올바른 RegionTree면 그대로, 평탄 배열이면 정규화, 아니면 FALLBACK */
export function useRegions(): { tree: RegionTree; loaded: boolean } {
  const [tree, setTree] = useState<RegionTree>(FALLBACK);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    fetch("/regions_full.json", { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!json) return;

        if (isRegionTree(json)) {
          setTree(json);
          return;
        }

        // 평탄 구조(배열)일 경우 시도
        if (Array.isArray(json) && json.length && typeof json[0] === "object" && "법정동명" in json[0]) {
          const norm = normalizeFromFlat(json as Array<{ 법정동명: string; 폐지여부?: string }>);
          setTree(norm);
          return;
        }

        // 잘못된 구조면 폴백 유지
      })
      .finally(() => setLoaded(true));
  }, []);

  return { tree, loaded };
}
