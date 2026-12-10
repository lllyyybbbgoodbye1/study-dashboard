import type { Analysis } from '../lib/analysis';
import { formatMinutes } from '../lib/date';
import type { Subject } from '../types';

interface Props {
  analysis: Analysis;
  subjects: Subject[];
}

export default function Recommendation({ analysis, subjects }: Props) {
  const nameOf = (id: string) => subjects.find((s) => s.id === id)!.name;
  const colorOf = (id: string) => subjects.find((s) => s.id === id)!.color;
  const total = analysis.subjects.reduce((s, r) => s + r.recommended, 0);
  const ordered = [...analysis.subjects].sort((a, b) => b.recommended - a.recommended);

  return (
    <div className="card reco-card" aria-label="내일의 추천 학습 비중">
      <div className="card-head">
        <div>
          <h3>내일의 추천 학습 비중</h3>
          <p>부족한 비중은 채우고, 초과한 비중은 줄였어요.</p>
        </div>
        <span className="badge badge-blue" data-testid="reco-total">
          합계 {total}%
        </span>
      </div>

      {/* 한 줄 누적 막대 — 전체 100% 구성을 한눈에 */}
      <div className="reco-stack" role="img" aria-label="추천 비중 구성">
        {analysis.subjects
          .filter((r) => r.recommended > 0)
          .map((r) => (
            <div key={r.id} style={{ width: `${r.recommended}%`, background: colorOf(r.id) }} title={`${nameOf(r.id)} ${r.recommended}%`} />
          ))}
      </div>

      <ul className="reco-list">
        {ordered.map((r) => {
          const diff = r.recommended - r.goal;
          return (
            <li key={r.id} data-testid={`reco-${r.id}`}>
              <span className="swatch" style={{ background: colorOf(r.id) }} aria-hidden />
              <span className="reco-name">{nameOf(r.id)}</span>
              <span className={`reco-diff ${diff > 0 ? 'up' : diff < 0 ? 'down' : ''}`}>
                {diff > 0 ? `▲ ${diff}` : diff < 0 ? `▼ ${-diff}` : '–'}
              </span>
              <span className="reco-min">{r.recommendedMinutes > 0 ? `약 ${formatMinutes(r.recommendedMinutes)}` : '-'}</span>
              <strong className="reco-pct">{r.recommended}%</strong>
            </li>
          );
        })}
      </ul>

      <div className="insight">
        {analysis.deficient.length > 0 ? (
          <>
            <strong>집중 보완 과목</strong>
            <p>
              {analysis.deficient.map((d, i) => (
                <span key={d.id}>
                  {i > 0 && ', '}
                  <b>{nameOf(d.id)}</b>(목표 {d.goal.toFixed(1)}% · 실제 {d.actualRounded.toFixed(1)}%)
                </span>
              ))}
              {' '}— 목표 비중에 비해 학습이 부족했어요. 내일은 이 과목의 비중을 높여 균형을 맞춰 보세요.
            </p>
          </>
        ) : (
          <>
            <strong>균형 잡힌 학습 중</strong>
            <p>모든 과목이 목표 비중의 ±3%p 안에 있어요. 지금처럼 목표 비중에 맞춰 학습하세요.</p>
          </>
        )}
        <p className="hint">
          추천 비중 = 목표 비중 + (목표 − 실제 비중), 음수는 0%로 조정 후 합계 100%로 맞춤. 추천 시간은 학습일 평균{' '}
          {formatMinutes(analysis.dailyAverage)} 기준입니다.
        </p>
      </div>
    </div>
  );
}
