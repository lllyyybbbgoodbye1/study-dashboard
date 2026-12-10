import { describe, expect, it, beforeEach } from 'vitest';
import type { Goals, StudyRecord, SubjectId } from '../types';
import { analyze, dailySeries, recommendShares, roundToHundred, classifyGap } from './analysis';
import { addDays, formatMinutes, isValidDateKey, lastNDays } from './date';
import { validateGoals, validateRecord, validateSubjectName, type GoalDraft } from './validation';
import { sanitizeGoals, sanitizeRecords, sanitizeSubjectNames, loadRecords, STORAGE_KEYS, loadGoals } from './storage';
import { DEFAULT_GOALS, SUBJECT_IDS, buildSubjects, DEFAULT_SUBJECT_NAMES } from './subjects';

const TODAY = '2026-12-10';
let seq = 0;
const rec = (date: string, subjectId: SubjectId, minutes: number): StudyRecord => ({
  id: `r${++seq}`,
  date,
  subjectId,
  minutes,
  createdAt: seq,
});
const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);

describe('날짜 유틸', () => {
  it('존재하지 않는 날짜를 거부한다', () => {
    expect(isValidDateKey('2026-02-30')).toBe(false);
    expect(isValidDateKey('2026-13-01')).toBe(false);
    expect(isValidDateKey('abc')).toBe(false);
    expect(isValidDateKey('2024-02-29')).toBe(true);
  });
  it('월·연도 경계를 넘는 날짜 계산', () => {
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
    expect(lastNDays(7, TODAY)).toEqual([
      '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10',
    ]);
  });
  it('분을 시간 문자열로', () => {
    expect(formatMinutes(90)).toBe('1시간 30분');
    expect(formatMinutes(45)).toBe('45분');
    expect(formatMinutes(120)).toBe('2시간');
  });
});

describe('기록 입력 검증', () => {
  const ok = { date: TODAY, subjectId: 'math', hours: '1', minutes: '30' };
  it('정상 입력은 분으로 변환', () => {
    const r = validateRecord(ok, [], TODAY);
    expect(r).toEqual({ ok: true, value: { date: TODAY, subjectId: 'math', minutes: 90 } });
  });
  it.each([
    [{ date: '' }, 'date', '날짜를 선택'],
    [{ date: '2026-12-11' }, 'date', '미래'],
    [{ date: '1999-12-31' }, 'date', '2000년'],
    [{ date: '2026-02-30' }, 'date', '형식'],
    [{ subjectId: '' }, 'subjectId', '과목을 선택'],
    [{ subjectId: 'physics' }, 'subjectId', '알 수 없는'],
    [{ hours: '-1' }, 'time', '정수'],
    [{ hours: '1.5' }, 'time', '정수'],
    [{ hours: 'abc' }, 'time', '정수'],
    [{ hours: '0', minutes: '0' }, 'time', '1분 이상'],
    [{ hours: '', minutes: '' }, 'time', '1분 이상'],
    [{ hours: '25', minutes: '0' }, 'time', '0~24'],
    [{ hours: '1', minutes: '60' }, 'time', '0~59'],
    [{ hours: '24', minutes: '1' }, 'time', '24시간'],
  ])('잘못된 입력 %o → %s 오류', (patch, field, msg) => {
    const r = validateRecord({ ...ok, ...patch }, [], TODAY);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors[field as 'date']).toContain(msg);
  });
  it('같은 날짜 합계 24시간 초과를 막고, 수정 중인 기록은 제외해 계산', () => {
    const existing = [rec(TODAY, 'korean', 23 * 60)];
    expect(validateRecord({ ...ok, hours: '1', minutes: '1' }, existing, TODAY).ok).toBe(false);
    expect(validateRecord({ ...ok, hours: '1', minutes: '0' }, existing, TODAY).ok).toBe(true);
    expect(validateRecord({ ...ok, hours: '24', minutes: '0' }, existing, TODAY, existing[0].id).ok).toBe(true);
  });
});

describe('목표 비중 검증', () => {
  const draft = (g: Goals): GoalDraft => Object.fromEntries(SUBJECT_IDS.map((id) => [id, String(g[id])])) as GoalDraft;
  it('합계 100이면 통과', () => {
    const r = validateGoals(draft(DEFAULT_GOALS));
    expect(r.ok).toBe(true);
    expect(r.sum).toBe(100);
  });
  it('합계가 100이 아니면 실패 + 안내 메시지', () => {
    const under = validateGoals({ ...draft(DEFAULT_GOALS), korean: '10' });
    expect(under.ok).toBe(false);
    expect(under.message).toContain('10%를 더');
    const over = validateGoals({ ...draft(DEFAULT_GOALS), korean: '30' });
    expect(over.message).toContain('초과');
  });
  it('빈 값·음수·소수·100 초과를 거부', () => {
    for (const v of ['', '-5', '12.5', '101', 'abc']) {
      const r = validateGoals({ ...draft(DEFAULT_GOALS), math: v });
      expect(r.ok).toBe(false);
      expect(r.fieldErrors.math).toBeTruthy();
    }
  });
});

describe('과목명 검증', () => {
  const subjects = buildSubjects(DEFAULT_SUBJECT_NAMES);
  it('빈 이름, 긴 이름, 중복 이름 거부', () => {
    expect(validateSubjectName('  ', 'inquiry1', subjects)).toContain('입력');
    expect(validateSubjectName('가'.repeat(13), 'inquiry1', subjects)).toContain('12자');
    expect(validateSubjectName('국어', 'inquiry1', subjects)).toContain('겹칩니다');
    expect(validateSubjectName('물리학Ⅰ', 'inquiry1', subjects, { inquiry1: '물리학Ⅰ', inquiry2: '물리학Ⅰ' })).toContain('겹칩니다');
    expect(validateSubjectName('생활과 윤리', 'inquiry1', subjects)).toBeNull();
  });
});

describe('비중 계산', () => {
  it('최대 잔여법 반올림 결과 합계는 항상 100', () => {
    const r = roundToHundred({ korean: 1, math: 1, english: 1, history: 0, inquiry1: 0, inquiry2: 0 });
    expect(sum(r)).toBe(100);
    expect(r.korean).toBe(34);
    for (let i = 0; i < 200; i++) {
      const v = Object.fromEntries(SUBJECT_IDS.map((id) => [id, Math.floor(Math.random() * 500)])) as Record<SubjectId, number>;
      if (sum(v) > 0) expect(sum(roundToHundred(v))).toBe(100);
    }
  });
  it('추천 비중: 부족 과목은 늘고 초과 과목은 줄며 합계 100', () => {
    const goals = DEFAULT_GOALS; // 국20 수25 영20 한5 탐15 탐15
    const actual = { korean: 40, math: 10, english: 20, history: 5, inquiry1: 15, inquiry2: 10 };
    const r = recommendShares(goals, actual);
    expect(sum(r)).toBe(100);
    expect(r.math).toBeGreaterThan(goals.math);
    expect(r.korean).toBe(0); // 2*20-40 = 0
    expect(r.inquiry2).toBeGreaterThan(goals.inquiry2);
  });
  it('실제 비중이 목표와 같으면 추천 = 목표', () => {
    expect(recommendShares(DEFAULT_GOALS, { ...DEFAULT_GOALS })).toEqual(DEFAULT_GOALS);
  });
  it('상태 분류 기준 ±3%p', () => {
    expect(classifyGap(3)).toBe('under');
    expect(classifyGap(2.9)).toBe('balanced');
    expect(classifyGap(-3)).toBe('over');
  });
});

describe('최근 7일 분석', () => {
  it('기록이 없거나 7일 이전 기록만 있으면 null', () => {
    expect(analyze([], DEFAULT_GOALS, TODAY)).toBeNull();
    expect(analyze([rec('2026-12-03', 'math', 60)], DEFAULT_GOALS, TODAY)).toBeNull();
  });
  it('7일 범위만 사용하고 미래 기록은 제외', () => {
    const a = analyze(
      [rec('2026-12-03', 'math', 600), rec('2026-12-04', 'korean', 60), rec(TODAY, 'english', 60), rec('2026-12-11', 'math', 60)],
      DEFAULT_GOALS,
      TODAY,
    )!;
    expect(a.totalMinutes).toBe(120);
    expect(a.activeDays).toBe(2);
    expect(a.dailyAverage).toBe(60);
  });
  it('공부 시간이 적어도 목표 대비 충분하면 부족으로 보지 않는다', () => {
    // 한국사는 시간이 가장 적지만(5%) 목표도 5% → 적정
    const records = [
      rec(TODAY, 'korean', 40), rec(TODAY, 'math', 50), rec(TODAY, 'english', 40),
      rec(TODAY, 'history', 10), rec(TODAY, 'inquiry1', 30), rec(TODAY, 'inquiry2', 30),
    ];
    const a = analyze(records, DEFAULT_GOALS, TODAY)!;
    expect(a.subjects.find((s) => s.id === 'history')!.status).toBe('balanced');
    expect(a.deficient).toHaveLength(0);
    expect(sum(Object.fromEntries(a.subjects.map((s) => [s.id, s.recommended])))).toBe(100);
    expect(sum(Object.fromEntries(a.subjects.map((s) => [s.id, s.actualRounded])))).toBeCloseTo(100, 6);
  });
  it('목표 대비 부족한 과목을 부족 폭 순으로 반환', () => {
    const a = analyze([rec(TODAY, 'korean', 300), rec(TODAY, 'english', 100)], DEFAULT_GOALS, TODAY)!;
    expect(a.deficient.map((d) => d.id)).toEqual(['math', 'inquiry1', 'inquiry2', 'history']);
  });
  it('실제 비중은 소수 첫째 자리, 차이는 표시값 기준으로 계산', () => {
    const a = analyze([rec(TODAY, 'korean', 100), rec(TODAY, 'math', 100), rec(TODAY, 'english', 100)], DEFAULT_GOALS, TODAY)!;
    expect(a.subjects.slice(0, 3).map((s) => s.actualRounded)).toEqual([33.4, 33.3, 33.3]);
    for (const s of a.subjects) {
      expect(s.gap.toFixed(1)).toBe((s.goal - Number(s.actualRounded.toFixed(1))).toFixed(1));
    }
  });
  it('날짜별 시리즈는 빈 날도 0으로 채운다', () => {
    const s = dailySeries([rec(TODAY, 'math', 30), rec(TODAY, 'korean', 20)], '7d', TODAY);
    expect(s).toHaveLength(7);
    expect(s[6]).toMatchObject({ date: TODAY, total: 50, math: 30, korean: 20 });
    expect(s[0].total).toBe(0);
  });
});

describe('LocalStorage 복구', () => {
  beforeEach(() => localStorage.clear());
  it('손상된 JSON이면 빈 기록/기본 목표', () => {
    localStorage.setItem(STORAGE_KEYS.records, '{broken');
    localStorage.setItem(STORAGE_KEYS.goals, 'nope');
    expect(loadRecords()).toEqual([]);
    expect(loadGoals()).toEqual(DEFAULT_GOALS);
  });
  it('잘못된 기록 항목만 걸러낸다', () => {
    const r = sanitizeRecords([
      { id: 'a', date: TODAY, subjectId: 'math', minutes: 30, createdAt: 1 },
      { id: 'a', date: TODAY, subjectId: 'math', minutes: 30 },
      { id: 'b', date: '2026-02-30', subjectId: 'math', minutes: 30 },
      { id: 'c', date: TODAY, subjectId: 'art', minutes: 30 },
      { id: 'd', date: TODAY, subjectId: 'math', minutes: -5 },
      { id: 'e', date: TODAY, subjectId: 'math', minutes: 2000 },
      null,
    ]);
    expect(r.map((x) => x.id)).toEqual(['a']);
  });
  it('합계 100이 아닌 목표는 기본값으로', () => {
    expect(sanitizeGoals({ ...DEFAULT_GOALS, korean: 99 })).toEqual(DEFAULT_GOALS);
    expect(sanitizeGoals({ ...DEFAULT_GOALS, korean: 10, math: 35 })).toMatchObject({ korean: 10, math: 35 });
  });
  it('과목명 복구', () => {
    expect(sanitizeSubjectNames({ inquiry1: '물리학Ⅰ', inquiry2: '' })).toEqual({ inquiry1: '물리학Ⅰ', inquiry2: '탐구 2' });
    expect(sanitizeSubjectNames({ inquiry1: 'A', inquiry2: 'A' })).toEqual(DEFAULT_SUBJECT_NAMES);
  });
});
