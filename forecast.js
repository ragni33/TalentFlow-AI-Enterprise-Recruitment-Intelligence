/** ILLUSTRATIVE FORECAST. Holt linear trend smoothing with a widening error band. Not a validated model. */
export function forecast(series, horizon = 6, { alpha = 0.45, beta = 0.2 } = {}) {
  let level = series[0];
  let trend = (series.at(-1) - series[0]) / Math.max(1, series.length - 1);
  const errors = [];
  for (const y of series.slice(1)) {
    const guess = level + trend;
    errors.push(y - guess);
    const next = alpha * y + (1 - alpha) * guess;
    trend = beta * (next - level) + (1 - beta) * trend;
    level = next;
  }
  const sd = Math.sqrt(errors.reduce((t, e) => t + e * e, 0) / Math.max(1, errors.length));
  return Array.from({ length: horizon }, (_, i) => {
    const mid = Math.max(0, level + trend * (i + 1));
    const w = 1.28 * sd * Math.sqrt(1 + i * 0.35);
    return { mid, low: Math.max(0, mid - w), high: mid + w };
  });
}
