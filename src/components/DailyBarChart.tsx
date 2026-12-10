import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Period, StudyRecord, Subject } from '../types';
import { dailySeries } from '../lib/analysis';
import { formatMinutes, formatShortDate, parseDateKey } from '../lib/date';

interface Props {
  records: StudyRecord[];
  subjects: Subject[];
  period: Period;
  today: string;
}

export default function DailyBarChart({ records, subjects, period, today }: Props) {
  const data = dailySeries(records, period, today).map((d) => ({
    ...d,
    label: (() => {
      const dt = parseDateKey(d.date);
      return `${dt.getMonth() + 1}/${dt.getDate()}`;
    })(),
  }));
  const hasData = data.some((d) => d.total > 0);
  const maxTotal = Math.max(60, ...data.map((d) => d.total));
  const tickStep = maxTotal > 600 ? 180 : maxTotal > 240 ? 120 : 60;
  const ticks = Array.from({ length: Math.ceil(maxTotal / tickStep) + 1 }, (_, i) => i * tickStep);

  return (
    <div className="card chart-card">
      <div className="card-head">
        <div>
          <h3>날짜별 학습 시간</h3>
          <p>하루 공부 시간과 과목 구성</p>
        </div>
      </div>
      {!hasData ? (
        <div className="chart-empty">이 기간에 기록이 없습니다.</div>
      ) : (
        <>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={data} margin={{ top: 8, right: 4, left: -8, bottom: 0 }} barCategoryGap={period === '30d' ? '18%' : '30%'}>
              <CartesianGrid vertical={false} stroke="#EEF1F6" />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={{ stroke: '#E5E9F2' }}
                tick={{ fill: '#8A94A6', fontSize: 12 }}
                interval={period === '30d' ? 4 : 'preserveStartEnd'}
              />
              <YAxis
                ticks={ticks}
                domain={[0, ticks[ticks.length - 1]]}
                tickFormatter={(v: number) => `${v / 60}h`}
                tickLine={false}
                axisLine={false}
                tick={{ fill: '#8A94A6', fontSize: 12 }}
                width={40}
              />
              <Tooltip
                cursor={{ fill: 'rgba(37, 99, 235, 0.06)' }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const point = payload[0].payload as (typeof data)[number];
                  return (
                    <div className="chart-tooltip">
                      <div className="tt-title">
                        {formatShortDate(point.date)} · <b>{formatMinutes(point.total)}</b>
                      </div>
                      {subjects
                        .filter((s) => point[s.id] > 0)
                        .map((s) => (
                          <div key={s.id} className="tt-row">
                            <span className="swatch" style={{ background: s.color }} />
                            <span>{s.name}</span>
                            <span className="tt-val">{formatMinutes(point[s.id])}</span>
                          </div>
                        ))}
                    </div>
                  );
                }}
              />
              {subjects.map((s) => (
                <Bar
                  key={s.id}
                  dataKey={s.id}
                  name={s.name}
                  stackId="day"
                  fill={s.color}
                  stroke="#fff"
                  strokeWidth={1}
                  maxBarSize={36}
                  isAnimationActive={false}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
          <ul className="legend-inline" aria-label="범례">
            {subjects.map((s) => (
              <li key={s.id}>
                <span className="swatch" style={{ background: s.color }} aria-hidden />
                {s.name}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
