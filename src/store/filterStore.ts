import { create } from "zustand";

export type Mode = "list" | "manual";
export type Triple = { left?: string; mid?: string; right?: string }; // 시도/시군구/동(선택 경로)

export type FilterState = {
  // UI 모드
  dayMode: Mode;
  timeMode: Mode;

  // 선택값
  gender: "male" | "female" | null;

  // 근무요일
  selectedWeeks: Set<string>;   // 목록에서 선택
  manualDays: Set<string>;      // 직접 선택(월~일)

  // 근무시간
  selectedTimes: Set<string>;   // 목록에서 선택
  startTime?: string;           // 직접
  endTime?: string;

  // 근무기간/고용형태
  selectedPeriods: Set<string>;
  selectedEmp: Set<string>;

  // 지역/업직종
  selectedRegionPaths: Triple[]; // ★ 시도/시군구/동 경로들(다중, OR)
  selectedOccus: string[];       // 업직종(세부, 다중)

  // 체크박스
  agreeExclude: boolean;        // ‘협의 제외’
  noConstraintGender: boolean;  // ‘무관 제외(성별)’
  noConstraintAge: boolean;     // ‘무관 제외(연령)’

  // actions
  setDayMode: (m: Mode) => void;
  setTimeMode: (m: Mode) => void;

  setGender: (g: "male" | "female" | null) => void;

  toggleFromSet: (
    key: "selectedWeeks" | "manualDays" | "selectedTimes" | "selectedEmp" | "selectedPeriods",
    v: string
  ) => void;

  setStartTime: (v?: string) => void;
  setEndTime: (v?: string) => void;

  // 지역/업직종
  setRegionPaths: (paths: Triple[]) => void;
  addRegionPaths: (paths: Triple[]) => void;
  removeRegionPathAt: (idx: number) => void;

  setOccus: (jobs: string[]) => void;

  // 체크
  setAgreeExclude: (v: boolean) => void;
  setNoConstraintGender: (v: boolean) => void;
  setNoConstraintAge: (v: boolean) => void;

  // 초기화
  resetAll: () => void;
};

export const useFilterStore = create<FilterState>((set, get) => ({
  dayMode: "list",
  timeMode: "list",

  gender: null,

  selectedWeeks: new Set(),
  manualDays: new Set(),

  selectedTimes: new Set(),
  startTime: undefined,
  endTime: undefined,

  selectedPeriods: new Set(),
  selectedEmp: new Set(),

  selectedRegionPaths: [],   // ★
  selectedOccus: [],

  agreeExclude: false,
  noConstraintGender: false,
  noConstraintAge: false,

  setDayMode: (m) => set({ dayMode: m }),
  setTimeMode: (m) => set({ timeMode: m }),

  setGender: (g) => set({ gender: g }),

  toggleFromSet: (key, v) => {
    const cur = new Set(get()[key]);
    cur.has(v) ? cur.delete(v) : cur.add(v);
    set({ [key]: cur } as any);
  },

  setStartTime: (v) => set({ startTime: v }),
  setEndTime: (v) => set({ endTime: v }),

  // 지역
  setRegionPaths: (paths) => {
    // JSON 문자열로 유니크 처리
    const uniq = Array.from(new Map(paths.map(p => [JSON.stringify(p), p])).values());
    set({ selectedRegionPaths: uniq });
  },
  addRegionPaths: (paths) => {
    const cur = get().selectedRegionPaths;
    const uniq = Array.from(new Map([...cur, ...paths].map(p => [JSON.stringify(p), p])).values());
    set({ selectedRegionPaths: uniq });
  },
  removeRegionPathAt: (idx) =>
    set((st) => ({ selectedRegionPaths: st.selectedRegionPaths.filter((_, i) => i !== idx) })),

  // 업직종
  setOccus: (jobs) => set({ selectedOccus: [...new Set(jobs)] }),

  setAgreeExclude: (v) => set({ agreeExclude: v }),
  setNoConstraintGender: (v) => set({ noConstraintGender: v }),
  setNoConstraintAge: (v) => set({ noConstraintAge: v }),

  resetAll: () =>
    set({
      dayMode: "list",
      timeMode: "list",
      gender: null,
      selectedWeeks: new Set(),
      manualDays: new Set(),
      selectedTimes: new Set(),
      startTime: undefined,
      endTime: undefined,
      selectedPeriods: new Set(),
      selectedEmp: new Set(),
      selectedRegionPaths: [],
      selectedOccus: [],
      agreeExclude: false,
      noConstraintGender: false,
      noConstraintAge: false,
    }),
}));
