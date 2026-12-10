import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within, cleanup } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { STORAGE_KEYS } from './lib/storage';

const TODAY = '2026-12-10';

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 10, 12, 0, 0));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

async function addRecord(user: ReturnType<typeof userEvent.setup>, subject: string, h: string, m: string, date?: string) {
  const form = screen.getByRole('form', { name: '학습 기록 입력' });
  if (date) {
    const dateInput = within(form).getByLabelText('날짜');
    await user.clear(dateInput);
    await user.type(dateInput, date);
  }
  await user.click(within(form).getByRole('radio', { name: subject }));
  const hours = within(form).getByLabelText('시간');
  const mins = within(form).getByLabelText('분');
  await user.clear(hours);
  if (h) await user.type(hours, h);
  await user.clear(mins);
  if (m) await user.type(mins, m);
  await user.click(within(form).getByRole('button', { name: /기록 추가|수정 완료/ }));
}

const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEYS.records) ?? '[]');

describe('학습 대시보드 통합 테스트', () => {
  it('기록이 없으면 분석·추천을 표시하지 않는다', () => {
    render(<App />);
    expect(screen.getByText('최근 7일 학습 기록이 없습니다')).toBeInTheDocument();
    expect(screen.queryByLabelText('내일의 추천 학습 비중')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('목표 비중과 실제 비중 비교')).not.toBeInTheDocument();
  });

  it('기록 추가 → LocalStorage 저장 → 분석/추천 표시 (추천 합계 100%)', async () => {
    const user = userEvent.setup();
    render(<App />);
    await addRecord(user, '국어', '2', '0');
    await addRecord(user, '영어', '1', '30');

    expect(stored()).toHaveLength(2);
    expect(stored()[0]).toMatchObject({ date: TODAY, subjectId: 'korean', minutes: 120 });
    expect(screen.getByLabelText('내일의 추천 학습 비중')).toBeInTheDocument();
    expect(screen.getByTestId('reco-total')).toHaveTextContent('합계 100%');
    // 수학은 기록이 없어 목표 대비 부족
    expect(within(screen.getByTestId('compare-math')).getByText('부족')).toBeInTheDocument();
    expect(within(screen.getByTestId('compare-korean')).getByText('초과')).toBeInTheDocument();
  });

  it('잘못된 입력은 저장하지 않고 오류를 보여준다', async () => {
    const user = userEvent.setup();
    render(<App />);
    const form = screen.getByRole('form', { name: '학습 기록 입력' });
    await user.click(within(form).getByRole('button', { name: '기록 추가' }));
    expect(screen.getByText('과목을 선택해 주세요.')).toBeInTheDocument();
    expect(screen.getByText('공부 시간을 1분 이상 입력해 주세요.')).toBeInTheDocument();

    await addRecord(user, '수학', '2', '75');
    expect(screen.getByText('분은 0~59 사이로 입력해 주세요.')).toBeInTheDocument();
    await addRecord(user, '수학', 'a', '');
    expect(screen.getByText('시간과 분은 0 이상의 정수로 입력해 주세요.')).toBeInTheDocument();
    await addRecord(user, '수학', '1', '0', '2026-12-11');
    expect(screen.getByText('미래 날짜는 기록할 수 없습니다.')).toBeInTheDocument();
    expect(stored()).toHaveLength(0);
  });

  it('기록 수정 및 삭제', async () => {
    const user = userEvent.setup();
    render(<App />);
    await addRecord(user, '수학', '1', '0');

    await user.click(screen.getByRole('button', { name: /수학 기록 수정/ }));
    expect(screen.getByText('학습 기록 수정')).toBeInTheDocument();
    await addRecord(user, '영어', '0', '45');
    expect(stored()).toEqual([expect.objectContaining({ subjectId: 'english', minutes: 45 })]);
    expect(screen.getByText('학습 기록 추가')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /영어 기록 삭제/ }));
    await user.click(screen.getByRole('button', { name: '삭제 확인' }));
    expect(stored()).toHaveLength(0);
    expect(screen.getByText('최근 7일 학습 기록이 없습니다')).toBeInTheDocument();
  });

  it('목표 비중 합계가 100%가 아니면 저장할 수 없다', async () => {
    const user = userEvent.setup();
    render(<App />);
    const korean = screen.getByLabelText('국어 목표 비중');
    const save = screen.getByRole('button', { name: '설정 저장' });

    await user.clear(korean);
    await user.type(korean, '30');
    expect(screen.getByTestId('goal-sum')).toHaveTextContent('110%');
    expect(screen.getByText('합계가 100%를 10% 초과했습니다.')).toBeInTheDocument();
    expect(save).toBeDisabled();

    await user.clear(korean);
    await user.type(korean, '-5');
    expect(save).toBeDisabled();

    const math = screen.getByLabelText('수학 목표 비중');
    await user.clear(korean);
    await user.type(korean, '30');
    await user.clear(math);
    await user.type(math, '15');
    expect(screen.getByTestId('goal-sum')).toHaveTextContent('100%');
    expect(save).toBeEnabled();
    await user.click(save);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.goals)!)).toMatchObject({ korean: 30, math: 15 });
  });

  it('탐구 과목명을 실제 응시 과목으로 변경 (중복 불가)', async () => {
    const user = userEvent.setup();
    render(<App />);
    const name1 = screen.getByLabelText('탐구 1 과목명');
    await user.clear(name1);
    await user.type(name1, '국어');
    expect(screen.getByText('다른 과목과 이름이 겹칩니다.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '설정 저장' })).toBeDisabled();

    await user.clear(name1);
    await user.type(name1, '생활과 윤리');
    await user.click(screen.getByRole('button', { name: '설정 저장' }));
    expect(JSON.parse(localStorage.getItem(STORAGE_KEYS.subjectNames)!)).toEqual({ inquiry1: '생활과 윤리', inquiry2: '탐구 2' });
    expect(screen.getByRole('radio', { name: '생활과 윤리' })).toBeInTheDocument();
  });

  it('저장된 데이터를 새로고침 후에도 불러온다', () => {
    localStorage.setItem(
      STORAGE_KEYS.records,
      JSON.stringify([{ id: 'x', date: TODAY, subjectId: 'history', minutes: 50, createdAt: 1 }]),
    );
    render(<App />);
    expect(screen.getByRole('button', { name: /한국사 기록 수정/ })).toBeInTheDocument();
    expect(screen.getByTestId('reco-total')).toHaveTextContent('합계 100%');
  });
});
