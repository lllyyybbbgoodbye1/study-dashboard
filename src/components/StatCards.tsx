import type { Analysis } from '../lib/analysis';
import { formatMinutes } from '../lib/date';
import type { Subject } from '../types';

interface Props {
  analysis: Analysis | null;
  subjects: Subject[];
}

export default function StatCards({ analysis, subjects }: Props) {
  const nameOf = (id: string) => subjects.find((s) => s.id === id)?.name ?? '';
  const top = analysis?.deficient[0];

  const items = [
    { label: '최근 7일 총 학습', value: analysis ? formatMinutes(analysis.totalMinutes) : '-', sub: '오늘 포함 7일' },
    {
      label: '학습일 평균',
      value: analysis ? formatMinutes(analysis.dailyAverage) : '-',
      sub: analysis ? `기록한 날 기준` : '기록 없음',
    },
    { label: '학습한 날', value: analysis ? `${analysis.activeDays}일` : '-', sub: '최근 7일 중' },
    {
      label: '가장 부족한 과목',
      value: analysis ? (top ? nameOf(top.id) : '없음') : '-',
      sub: analysis ? (top ? `목표 대비 ${top.gap.toFixed(1)}%p 부족` : '목표 비중에 맞게 학습 중') : '기록 없음',
      accent: !!top,
    },
  ];

  return (
    <div className="stats">
      {items.map((it) => (
        <div key={it.label} className={`card stat${it.accent ? ' stat-accent' : ''}`}>
          <span className="stat-label">{it.label}</span>
          <strong className="stat-value">{it.value}</strong>
          <span className="stat-sub">{it.sub}</span>
        </div>
      ))}
    </div>
  );
}
