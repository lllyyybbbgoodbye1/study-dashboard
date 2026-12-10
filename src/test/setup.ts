import '@testing-library/jest-dom/vitest';

// Recharts ResponsiveContainer가 jsdom에서 동작하도록 ResizeObserver 대체
class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverMock as unknown as typeof ResizeObserver;
