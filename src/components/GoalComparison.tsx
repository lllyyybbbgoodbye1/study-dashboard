import type { Analysis, GapStatus } from '../lib/analysis';
import { formatMinutes, formatShortDate } from '../lib/date';
import type { Subject } from '../types';

export const STATUS_LABEL: Record<GapStatus, string> = {
  under: '부족',
  balanced: '적정',
  over: '초과',
};

interface Props {
  analysis: Analysis;
  subjects: Subject[];
}

/** +3.2 / -3.2 / 0.0 (실제 - 목표) */
function formatDiff(gap: number): string {
  const diff = -gap;
  return `${diff > 0 ? '+' : diff < 0 ? '-' : ''}${Math.abs(diff).toFixed(1)}%p`;
}

export default function GoalComparison({ analysis, subjects }: Props) {
  const scaleMax = Math.max(40, ...analysis.subjects.map((s) => Math.max(s.goal, s.actualRounded)));

  return (
    <div className="card compare-card" aria-label="목표 비중과 실제 비중 비교">
      <div className="card-head">
        <div>
          <h3>목표 vs 실제 비중</h3>
          <p>
            {formatShortDate(analysis.startDate)} ~ {formatShortDate(analysis.endDate)} · 총 {formatMinutes(analysis.totalMinutes)}
          </p>
        </div>
        <div className="compare-key" aria-hidden>
          <span>
            <i className="key-actual" /> 실제
          </span>
          <span>
            <i className="key-goal" /> 목표
          </span>
        </div>
      </div>

      <div className="compare-grid compare-header" aria-hidden>
        <span className="c-name">과목</span>
        <span className="c-actual">실제</span>
        <span className="c-goal">목표</span>
        <span className="c-diff">차이</span>
        <span className="c-status">상태</span>
      </div>

      <ul className="compare-list">
        {analysis.subjects.map((row) => {
          const subject = subjects.find((s) => s.id === row.id)!;
          const actual = row.actualRounded.toFixed(1);
          const goal = row.goal.toFixed(1);
          return (
            <li key={row.id} className="compare-grid compare-row" data-testid={`compare-${row.id}`}>
              <div className="c-name compare-name">
                <span className="swatch" style={{ background: subject.color }} aria-hidden />
                <span className="compare-label">{subject.name}</span>
              </div>
              <strong className="c-actual compare-num" data-label="실제">
                {actual}%
              </strong>
              <span className="c-goal compare-num muted" data-label="목표">
                {goal}%
              </span>
              <span className={`c-diff compare-num diff-${row.status}`} data-label="차이">
                {formatDiff(row.gap)}
              </span>
              <span className={`c-status status status-${row.status}`}>{STATUS_LABEL[row.status]}</span>
              <div className="c-bar compare-bar" title={`실제 ${actual}% / 목표 ${goal}%`}>
                {row.actualRounded > 0 && (
                  <div className="bar-actual" style={{ width: `${(row.actualRounded / scaleMax) * 100}%`, background: subject.color }} />
                )}
                <div className="bar-goal" style={{ left: `${(row.goal / scaleMax) * 100}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
      <p className="hint">실제 비중이 목표보다 3.0%p 이상 낮으면 ‘부족’, 3.0%p 이상 높으면 ‘초과’로 표시합니다.</p>
    </div>
  );
}
