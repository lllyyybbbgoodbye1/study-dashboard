import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { StudyRecord, Subject } from '../types';
import { roundToHundred, sumBySubject } from '../lib/analysis';
import { formatMinutes } from '../lib/date';

interface Props {
  records: StudyRecord[];
  subjects: Subject[];
}

export default function SubjectPieChart({ records, subjects }: Props) {
  const sums = sumBySubject(records);
  const pct = roundToHundred(sums);
  const total = subjects.reduce((s, sub) => s + sums[sub.id], 0);
  // 색상은 과목에 고정 → 0분인 과목은 조각만 빠지고 다른 과목 색은 그대로
  const data = subjects
    .map((s) => ({ id: s.id, name: s.name, color: s.color, minutes: sums[s.id], pct: pct[s.id] }))
    .filter((d) => d.minutes > 0);

  return (
    <div className="card chart-card">
      <div className="card-head">
        <div>
          <h3>과목별 학습 비율</h3>
          <p>선택한 기간의 과목별 공부 시간</p>
        </div>
      </div>
      {total === 0 ? (
        <div className="chart-empty">이 기간에 기록이 없습니다.</div>
      ) : (
        <div className="pie-wrap">
          <div className="pie-box">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie
                  data={data}
                  dataKey="minutes"
                  nameKey="name"
                  innerRadius={66}
                  outerRadius={98}
                  paddingAngle={data.length > 1 ? 1.5 : 0}
                  stroke="#fff"
                  strokeWidth={2}
                  startAngle={90}
                  endAngle={-270}
                  isAnimationActive={false}
                >
                  {data.map((d) => (
                    <Cell key={d.id} fill={d.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name) => [formatMinutes(Number(value)), name]}
                  contentStyle={{ borderRadius: 10, border: '1px solid #E5E9F2', fontSize: 13 }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pie-center" aria-hidden>
              <span>총 학습</span>
              <strong>{formatMinutes(total)}</strong>
            </div>
          </div>
          <ul className="legend" aria-label="과목별 비율">
            {subjects.map((s) => (
              <li key={s.id} className={sums[s.id] === 0 ? 'muted' : ''}>
                <span className="swatch" style={{ background: s.color }} aria-hidden />
                <span className="legend-name">{s.name}</span>
                <span className="legend-time">{formatMinutes(sums[s.id])}</span>
                <strong className="legend-pct">{pct[s.id]}%</strong>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
