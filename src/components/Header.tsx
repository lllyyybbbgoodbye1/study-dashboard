import { formatLongDate } from '../lib/date';

export default function Header({ today }: { today: string }) {
  return (
    <header className="header">
      <div className="header-inner">
        <div className="brand">
          <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden>
            <rect width="32" height="32" rx="8" fill="currentColor" />
            <rect x="8" y="16" width="4" height="8" rx="1.5" fill="#fff" />
            <rect x="14" y="11" width="4" height="13" rx="1.5" fill="#fff" />
            <rect x="20" y="7" width="4" height="17" rx="1.5" fill="#fff" opacity=".7" />
          </svg>
          <div>
            <h1>StudyLens</h1>
            <p>수능 학습 시간 분석 대시보드</p>
          </div>
        </div>
        <div className="header-date">
          <span className="dot" aria-hidden />
          {formatLongDate(today)}
        </div>
      </div>
    </header>
  );
}
