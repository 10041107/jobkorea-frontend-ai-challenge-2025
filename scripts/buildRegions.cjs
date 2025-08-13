/**
 * 법정동 전체(시·도/시·군·구/동·읍·면)를 RegionTree(JSON)로 생성합니다.
 * 인코딩 자동 판별: UTF-8 / UTF-16LE / UTF-16BE / CP949(EUC-KR)
 *
 * 사용:
 *   node scripts/buildRegions.cjs raw/legal_dong.txt
 * 결과:
 *   public/regions_full.json
 */

const fs = require("fs");
const path = require("path");
const iconv = require("iconv-lite");

// ⚠️ 분리용(앵커 없음) / 제거용(문자열 끝에 고정) 정규식 분리
const SIDO_SUFFIX = /(특별시|광역시|특별자치시|특별자치도|도)/;      // 절단용: 앵커 없음
const SIDO_SUFFIX_END = /(특별시|광역시|특별자치시|특별자치도|도)$/; // 제거용: 끝 고정

const isExist = (s) => String(s || "").trim() === "존재";
const isDongLike = (name) => /(동|가|리)$/.test(name);
const isEupMyeon = (name) => /(읍|면)$/.test(name);
const isLeaf = (name) => isDongLike(name) || isEupMyeon(name);

/** 후보 인코딩들 */
const CANDIDATES = ["utf8", "utf16-le", "utf16-be", "ms949", "euc-kr"];

/** 디코딩 점수 계산: 한글/키워드/탭 비율로 대략적인 적합도 평가 */
function scoreDecodedText(txt) {
  if (!txt) return -1;
  const sample = txt.slice(0, 4000);
  const hangul = (sample.match(/[가-힣]/g) || []).length;
  const hasHeader = /법정동코드/.test(sample) ? 50 : 0;
  const hasStatus = /존재|폐지/.test(sample) ? 20 : 0;
  const tabs = (sample.match(/\t/g) || []).length;
  return hangul + hasHeader + hasStatus + Math.min(tabs, 50);
}

/** 파일을 버퍼로 읽고 최적 인코딩을 선택 */
function readTextAuto(filePath) {
  const buf = fs.readFileSync(filePath);
  let best = { enc: null, score: -1, text: "" };

  // BOM 힌트 우선
  if (buf.length >= 2) {
    const b0 = buf[0], b1 = buf[1], b2 = buf[2];
    if (b0 === 0xFF && b1 === 0xFE) {
      const text = iconv.decode(buf, "utf16-le");
      const sc = scoreDecodedText(text);
      if (sc > best.score) best = { enc: "utf16-le", score: sc, text };
    } else if (b0 === 0xFE && b1 === 0xFF) {
      const text = iconv.decode(buf, "utf16-be");
      const sc = scoreDecodedText(text);
      if (sc > best.score) best = { enc: "utf16-be", score: sc, text };
    } else if (b0 === 0xEF && b1 === 0xBB && b2 === 0xBF) {
      const text = iconv.decode(buf, "utf8");
      const sc = scoreDecodedText(text);
      if (sc > best.score) best = { enc: "utf8", score: sc, text };
    }
  }

  // 모든 후보 시도
  for (const enc of CANDIDATES) {
    const text = iconv.decode(buf, enc);
    const sc = scoreDecodedText(text);
    if (sc > best.score) best = { enc, score: sc, text };
  }

  if (!best.enc) throw new Error("인코딩 판별 실패");
  return best.text;
}

/** 시·도/나머지 절단 (⚠️ 앵커 없는 접미사 사용) */
function splitName(full) {
  const m = full.match(new RegExp(`^(.*?${SIDO_SUFFIX.source})`));
  if (!m) return { sido: full.trim(), rest: "" };  // 드물게 시·도 접미사 누락된 비정형 라인
  const sido = m[1].trim();
  const rest = full.slice(m[1].length).trim();
  return { sido, rest };
}

/** 세종 등 중간 단계 생략 케이스 보정 */
function normalizeSigungu(sido, restParts) {
  if (restParts.length === 1 && isLeaf(restParts[0])) {
    return `${sido.replace(SIDO_SUFFIX_END, "")} 전체`; // 예: 세종특별자치시 조치원읍
  }
  if (restParts.length >= 2 && isLeaf(restParts[restParts.length - 1])) {
    return restParts.slice(0, restParts.length - 1).join(" "); // 예: 수원시 장안구
  }
  return restParts.join(" "); // 예: 종로구 (중간 단계)
}

/** (code, name, status) 파싱: 탭 우선, 아니면 정규식 */
function parseColumns(line) {
  const cleaned = line.replace(/^\uFEFF/, ""); // BOM 제거
  if (cleaned.includes("\t")) {
    const arr = cleaned.split("\t").map((s) => s.trim());
    if (arr.length >= 3) return { code: arr[0], name: arr[1], status: arr[arr.length - 1] };
  }
  const m = cleaned.match(/^(\d{9,12})\s+(.+?)\s+(존재|폐지)\s*$/);
  if (m) return { code: m[1], name: m[2], status: m[3] };
  return null;
}

function buildFromText(txt) {
  /** @type {{[sido: string]: {[sigungu: string]: string[]}}} */
  const tree = {};
  const lines = txt.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  let row = 0, used = 0;

  for (const raw of lines) {
    row++;
    const line = String(raw || "").trim();
    if (!line) continue;
    if (/^법정동코드/.test(line.replace(/^\uFEFF/, ""))) continue;

    const cols = parseColumns(line);
    if (!cols) continue;
    const { name, status } = cols;
    if (!isExist(status)) continue;

    const { sido, rest } = splitName(name);
    if (!sido) continue;

    tree[sido] ??= {};

    if (!rest) {
      // 시·도만 있는 라인 → "서울 전체" 같은 버킷
      const bucket = `${sido.replace(SIDO_SUFFIX_END, "")} 전체`;
      tree[sido][bucket] ??= [];
      used++;
      continue;
    }

    const restParts = rest.split(/\s+/).filter(Boolean);

    // 중간 단계(시·군·구) 라인
    if (!isLeaf(restParts[restParts.length - 1])) {
      const sigunguOnly = restParts.join(" ");
      tree[sido][sigunguOnly] ??= [];
      used++;
      continue;
    }

    // 리프(동/읍/면) 라인
    const sigungu = normalizeSigungu(sido, restParts);
    const leaf = restParts[restParts.length - 1];
    tree[sido][sigungu] ??= [];
    if (!tree[sido][sigungu].includes(leaf)) tree[sido][sigungu].push(leaf);
    used++;
  }

  // 정렬
  for (const s of Object.keys(tree)) {
    const sorted = {};
    for (const g of Object.keys(tree[s]).sort((a, b) => a.localeCompare(b))) {
      sorted[g] = (tree[s][g] || []).sort((a, b) => a.localeCompare(b));
    }
    tree[s] = sorted;
  }

  return { tree, rows: row, used };
}

function main() {
  const input = process.argv[2];
  if (!input) {
    console.error("사용법: node scripts/buildRegions.cjs <법정동_원본.txt>");
    process.exit(1);
  }
  const src = path.resolve(process.cwd(), input);
  if (!fs.existsSync(src)) {
    console.error("파일을 찾을 수 없습니다:", src);
    process.exit(1);
  }

  const txt = readTextAuto(src);
  const { tree, rows, used } = buildFromText(txt);

  // ✅ 검증: 최상위 키는 반드시 시·도 접미사로 끝나야 함
  const badTop = Object.keys(tree).filter(k => !SIDO_SUFFIX_END.test(k));
  if (badTop.length) {
    console.warn("[경고] 시·도 접미사가 아닌 최상위 키가 발견되었습니다:", badTop.slice(0, 5), "...");
  }

  const out = path.resolve(process.cwd(), "public/regions_full.json");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(tree, null, 2), "utf-8");

  const sidoCount = Object.keys(tree).length;
  const sigunguCount = Object.values(tree).reduce((sum, g) => sum + Object.keys(g).length, 0);
  const leafCount = Object.values(tree).reduce(
    (sum, g) => sum + Object.values(g).reduce((a, arr) => a + arr.length, 0),
    0
  );

  console.log(`✔ 생성 완료: ${out}`);
  console.log(`  총 라인수: ${rows}, 반영: ${used}`);
  console.log(`  시·도: ${sidoCount}, 시·군·구: ${sigunguCount}, 동/읍/면: ${leafCount}`);
}

main();
