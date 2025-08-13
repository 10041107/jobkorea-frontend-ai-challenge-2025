import React, { useEffect, useMemo, useState } from "react";
import "./SearchFilterPage.css";

import Section from "../components/Section";
import FakeSelect from "../components/FakeSelect";
import PillRow from "../components/PillRow";
import CheckLine from "../components/CheckLine";
import Dropdown from "../components/Dropdown";
import RegionModal from "../components/RegionModal";
import OccupationModal from "../components/OccupationModal";
import { useFilterStore, type Triple } from "../store/filterStore";

type Job = {
  id: string;
  제목: string;
  회사: string;
  업직종: string[];
  근무지역?: string;
  근무지역_시도?: string;
  근무지역_시군구?: string;
  근무지역_동?: string;
  근무기간?: string[];
  근무요일?: { 선택방법: string; 값: string[] };
  근무시간?: { 선택방법: string; 값: (string | { 시작: string; 종료: string } | "협의")[] };
  성별?: { 요건?: string };
  연령?: { 무관여부?: boolean; 범위?: [number, number] };
  고용형태?: string[];
};

export default function SearchFilterPage() {
  const {
    // 모드
    dayMode, timeMode, setDayMode, setTimeMode,
    // 선택값
    gender, setGender,
    selectedWeeks, manualDays, selectedTimes,
    startTime, endTime,
    selectedPeriods, selectedEmp,
    selectedRegionPaths, selectedOccus,
    // 체크
    agreeExclude, noConstraintGender, noConstraintAge,
    setAgreeExclude, setNoConstraintGender, setNoConstraintAge,
    // 공통 토글
    toggleFromSet,
    // 초기화
    resetAll,
  } = useFilterStore();

  const [ageModalOpen] = useState(false); // (UI 동일 유지를 위해 보존)
  const [regionModalOpen, setRegionModalOpen] = useState(false);
  const [occupationModalOpen, setOccupationModalOpen] = useState(false);

  // 더미데이터
  const [jobs, setJobs] = useState<Job[]>([]);
  useEffect(() => {
    fetch("/job_postings_filters_and_dummy.json")
      .then(r => r.json())
      .then(d => setJobs(d["채용공고"] as Job[]))
      .catch(() => setJobs([]));
  }, []);

  // 키워드(포함/제외)
  const [includeInput, setIncludeInput] = useState("");
  const [excludeInput, setExcludeInput] = useState("");
  const [includeKeywords, setIncludeKeywords] = useState<string[]>([]);
  const [excludeKeywords, setExcludeKeywords] = useState<string[]>([]);

  const addInclude = () => {
    if (!includeInput.trim()) return;
    if (includeKeywords.length >= 20) return;
    setIncludeKeywords(prev => [...prev, includeInput.trim()]);
    setIncludeInput("");
  };
  const addExclude = () => {
    if (!excludeInput.trim()) return;
    if (excludeKeywords.length >= 100) return;
    setExcludeKeywords(prev => [...prev, excludeInput.trim()]);
    setExcludeInput("");
  };

  const dayOptions = ["월","화","수","목","금","토","일"];
  const timeOptions = useMemo(() => {
    const arr: { value: string; label: string }[] = [];
    for (let h = 0; h < 24; h++) for (let m of [0, 30]) {
      const v = `${String(h).padStart(2,"0")}:${String(m).padStart(2,"0")}`;
      arr.push({ value: v, label: v });
    }
    return arr;
  }, []);

  // 모드 전환
  const switchDayMode = (m: "list" | "manual") => {
    if (dayMode === m) return;
    if (m === "list") {
      if (manualDays.size > 0) {
        const _ = manualDays.clear;
      }
    } else {
      if (selectedWeeks.size > 0) {
        const _ = selectedWeeks.clear;
      }
    }
    setDayMode(m);
  };
  const switchTimeMode = (m: "list" | "manual") => {
    if (timeMode === m) return;
    // 실제 값 초기화는 스토어 내부 setter 사용부에 이미 존재(현행 동작 보존)
    setTimeMode(m);
  };

  // ===== 지역 매칭 유틸 =====
  const normAll = (s: string) => s.replace(/\s*전체$/, "");
  const jobSido  = (j: Job) => j.근무지역_시도 || j.근무지역 || "";
  const jobSgg   = (j: Job) => j.근무지역_시군구 || "";
  const jobDong  = (j: Job) => j.근무지역_동 || "";
  const matchByRegion = (j: Job, paths: Triple[]) => {
    if (!paths.length) return true;
    return paths.some(p => {
      const L = p.left  || "";
      const M = p.mid   || "";
      const R = p.right || "";
      if (R) {
        if (jobDong(j) !== R) return false;
        if (L && jobSido(j) && jobSido(j) !== L) return false;
        if (M && !/전체$/.test(M) && jobSgg(j) && jobSgg(j) !== M) return false;
        if (/전체$/.test(M) && jobSgg(j) && jobSgg(j) !== normAll(M)) return false;
        return true;
      }
      if (M && /전체$/.test(M)) return jobSgg(j) === normAll(M) && (!L || jobSido(j) === L);
      if (M) return jobSgg(j) === M && (!L || jobSido(j) === L);
      if (L) return jobSido(j) === L;
      return false;
    });
  };

  // ===== 필터 =====
  const filtered = useMemo(() => {
    let list = jobs;

    // 성별
    if (gender !== null) {
      list = list.filter(j => {
        const req = j.성별?.요건;
        return (gender === "male" && req === "남자") || (gender === "female" && req === "여자");
      });
    }
    if (noConstraintGender) list = list.filter(j => (j.성별?.요건 ?? "") !== "무관");

    // 근무요일
    if (selectedWeeks.size > 0) list = list.filter(j => j.근무요일?.값?.some(v => selectedWeeks.has(v)));
    if (manualDays.size > 0)   list = list.filter(j => j.근무요일?.값?.some(v => manualDays.has(v)));

    // 근무시간
    if (selectedTimes.size > 0) {
      list = list.filter(j => {
        const strs = (j.근무시간?.값 ?? []).filter(x => typeof x === "string") as string[];
        return strs.some(v => selectedTimes.has(v));
      });
    }
    if (startTime || endTime) list = list.filter(j => j.근무시간?.값?.some(v => typeof v === "object"));
    if (agreeExclude)         list = list.filter(j => !(j.근무시간?.값 ?? []).includes("협의"));

    // 기간
    if (selectedPeriods.size > 0) list = list.filter(j => j.근무기간?.some(v => selectedPeriods.has(v)));

    // 고용형태
    if (selectedEmp.size > 0) list = list.filter(j => j.고용형태?.some(v => selectedEmp.has(v)));

    // 연령 ‘무관 제외’
    if (noConstraintAge) list = list.filter(j => j.연령?.무관여부 !== true);

    // 지역
    if (selectedRegionPaths.length > 0) list = list.filter(j => matchByRegion(j, selectedRegionPaths));

    // 업직종
    if (selectedOccus.length > 0) list = list.filter(j => j.업직종?.some(v => selectedOccus.includes(v)));

    // 포함/제외 키워드
    if (includeKeywords.length) {
      list = list.filter(j => includeKeywords.some(k =>
        [j.제목, j.회사, ...(j.업직종||[])].some(f => (f||"").includes(k))
      ));
    }
    if (excludeKeywords.length) {
      list = list.filter(j => !excludeKeywords.some(k =>
        [j.제목, j.회사, ...(j.업직종||[])].some(f => (f||"").includes(k))
      ));
    }

    return list;
  }, [
    jobs,
    gender, noConstraintGender, noConstraintAge,
    selectedWeeks, manualDays,
    selectedTimes, startTime, endTime, agreeExclude,
    selectedPeriods, selectedEmp,
    selectedRegionPaths, selectedOccus,
    includeKeywords, excludeKeywords
  ]);

  // 요약 문구
  const genderSummary = gender ? (gender === "male" ? "남자" : "여자") : "남자·여자 모두";
  const weekSummary =
    selectedWeeks.size === 0 && manualDays.size === 0
      ? "월·화·수·목·금·토·일 전체"
      : [...selectedWeeks, ...manualDays].join(", ");

  return (
    <div className="page">
      <header className="header">
        <button className="iconBtn" aria-label="back">←</button>
        <div className="title">검색조건설정</div>
        <button className="reset" onClick={resetAll}>초기화</button>
      </header>

      <div className="noticeBar">모든 채용메뉴에 공통 반영됩니다.</div>

      <main className="content">
        {/* 근무지역 */}
        <Section
          title="근무지역"
          count={`${selectedRegionPaths.length}/10`}
          helperText={selectedRegionPaths.length
            ? selectedRegionPaths.map(t => t.right ?? t.mid ?? t.left ?? "").join(", ")
            : "전국(전체)"}
        >
          <FakeSelect onClick={() => setRegionModalOpen(true)} />
          {selectedRegionPaths.length > 0 && (
            <div className="pillRow" style={{ marginTop: 8 }}>
              {selectedRegionPaths.map((t, i) => (
                <span key={i} className="pill active">{t.right ?? t.mid ?? t.left}</span>
              ))}
            </div>
          )}
        </Section>

        {/* 업직종 */}
        <Section
          title="업직종"
          count={`${selectedOccus.length}/10`}
          helperText={selectedOccus.length ? selectedOccus.join(", ") : "전체 업직종"}
        >
          <FakeSelect onClick={() => setOccupationModalOpen(true)} />
          {selectedOccus.length > 0 && (
            <div className="pillRow" style={{ marginTop: 8 }}>
              {selectedOccus.map((o) => <span key={o} className="pill active">{o}</span>)}
            </div>
          )}
        </Section>

        {/* 근무기간 */}
        <Section title="근무기간" count={`${selectedPeriods.size}/6`}>
          <PillRow
            items={["하루(1일)","1주일이하","1주일~1개월","1개월~3개월","3개월~6개월","6개월~1년","1년이상"]}
            selected={selectedPeriods}
            onToggle={(v) => toggleFromSet("selectedPeriods", v)}
          />
        </Section>

        {/* 근무요일 */}
        <Section title="근무요일" count={`${selectedWeeks.size + manualDays.size}/3`} helperText={weekSummary}>
          <div className="segmented min0">
            <button className={`segBtn ${dayMode === "list" ? "active" : ""}`} onClick={() => switchDayMode("list")} type="button">목록에서 선택</button>
            <button className={`segBtn ${dayMode === "manual" ? "active" : ""}`} onClick={() => switchDayMode("manual")} type="button">직접 선택</button>
          </div>
          {dayMode === "list" ? (
            <PillRow
              items={["월-일","월-토","월-금","주말(토,일)","주중","주5일","주4일","주3일","주2일","주1일"]}
              selected={selectedWeeks}
              onToggle={(v) => toggleFromSet("selectedWeeks", v)}
            />
          ) : (
            <div className="pillRow">
              {dayOptions.map((d) => {
                const active = manualDays.has(d);
                return (
                  <button key={d} className={`pill ${active ? "active" : ""}`} onClick={() => toggleFromSet("manualDays", d)} type="button">{d}</button>
                );
              })}
            </div>
          )}
        </Section>

        {/* 근무시간 */}
        <Section title="근무시간" count={`${selectedTimes.size + (startTime || endTime ? 1 : 0)}/3`}>
          <div className="segmented min0">
            <button className={`segBtn ${timeMode === "list" ? "active" : ""}`} onClick={() => switchTimeMode("list")} type="button">목록에서 선택</button>
            <button className={`segBtn ${timeMode === "manual" ? "active" : ""}`} onClick={() => switchTimeMode("manual")} type="button">직접 선택</button>
          </div>
          {timeMode === "list" ? (
            <PillRow
              items={["오전 파트","오후 파트","저녁 파트","새벽 파트","오전~오후 파트","오후~저녁 파트","저녁~새벽 파트","새벽~오전 파트","풀타임(8시간 이상)","협의"]}
              selected={selectedTimes}
              onToggle={(v) => toggleFromSet("selectedTimes", v)}
            />
          ) : (
            <div className="timeManualRow min0">
              <Dropdown placeholder="시작 시간" value={startTime} onChange={()=>{/* setStartTime 호출부 연결 */}} options={timeOptions}/>
              <span className="timeTilde">~</span>
              <Dropdown placeholder="종료 시간" value={endTime} onChange={()=>{/* setEndTime 호출부 연결 */}} options={timeOptions}/>
            </div>
          )}
          <CheckLine checked={agreeExclude} onChange={(v)=>setAgreeExclude(v)} label="협의 제외" />
        </Section>

        {/* 성별 */}
        <Section title="성별" helperText={genderSummary}>
          <div className="genderRow min0">
            <button className={`genderBtn ${gender === "male" ? "active" : ""}`} onClick={() => setGender(gender === "male" ? null : "male")} type="button">남자</button>
            <button className={`genderBtn ${gender === "female" ? "active" : ""}`} onClick={() => setGender(gender === "female" ? null : "female")} type="button">여자</button>
          </div>
          <CheckLine checked={noConstraintGender} onChange={(v)=>setNoConstraintGender(v)} label="무관 제외(성별)" />
        </Section>

        {/* 연령 */}
        <Section title="연령">
          {/* 실제 연령 선택은 기존 구현 유지 */}
          <CheckLine checked={noConstraintAge} onChange={(v)=>setNoConstraintAge(v)} label="무관 제외(연령)" />
        </Section>

        {/* 고용형태 */}
        <Section title="고용형태" count={`${selectedEmp.size}/7`}>
          <PillRow
            items={["알바","정규직","계약직","파견직","청년인턴","위촉직(프리랜서)","연수생/교육생"]}
            selected={selectedEmp}
            onToggle={(v) => toggleFromSet("selectedEmp", v)}
          />
        </Section>

        {/* 키워드 */}
        <div className="labeledInput">
          <div className="liHeader">
            <div className="liLabel">포함</div>
            <div className="liCounter">{includeKeywords.length}/20</div>
          </div>
          <div className="liControl">
            <input className="textInput" value={includeInput} onChange={(e)=>setIncludeInput(e.target.value)} placeholder="입력 단어 포함 공고만 검색합니다." />
            <button className="addBtn" onClick={addInclude}>추가</button>
          </div>
        </div>

        <div className="labeledInput">
          <div className="liHeader">
            <div className="liLabel">제외</div>
            <div className="liCounter">{excludeKeywords.length}/100</div>
          </div>
          <div className="liControl">
            <input className="textInput" value={excludeInput} onChange={(e)=>setExcludeInput(e.target.value)} placeholder="추가 단어 포함 공고를 제외합니다." />
            <button className="addBtn" onClick={addExclude}>추가</button>
          </div>
        </div>

        <div className="bottomSpacer" />
      </main>

      {/* 모달 */}
      <RegionModal open={regionModalOpen} onClose={() => setRegionModalOpen(false)} />
      <OccupationModal open={occupationModalOpen} onClose={() => setOccupationModalOpen(false)} />

      {/* 하단 고정 CTA (풀폭 바) */}
      <footer className="ctaBar">
        <div className="ctaSolid" role="button" tabIndex={0}>
          {filtered.length.toLocaleString()}건의 결과보기
        </div>
      </footer>
    </div>
  );
}
