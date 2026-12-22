export function niceChartMax(value) {
  const finiteValue = Number.isFinite(value) ? Math.max(0, value) : 0;
  if (finiteValue <= 5) return 5;
  const magnitude = 10 ** Math.floor(Math.log10(finiteValue));
  const normalized = finiteValue / magnitude;
  const step = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return step * magnitude;
}

export function buildChartGeometry(daily = [], width = 600, height = 160) {
  const left = 8;
  const right = Math.max(left, width - 8);
  const top = 8;
  const bottom = Math.max(top, height - 8);
  const values = daily.map((item) => {
    const value = Number(item.clicks);
    return Number.isFinite(value) ? Math.max(0, value) : 0;
  });
  const max = niceChartMax(Math.max(0, ...values));
  const points = daily.map((item, index) => ({
    ...item,
    clicks: values[index],
    x: daily.length < 2 ? width / 2 : left + (index / (daily.length - 1)) * (right - left),
    y: bottom - (values[index] / max) * (bottom - top),
  }));
  let path = "";
  if (points.length) {
    path = `M ${points[0].x} ${points[0].y}`;
    points.slice(1).forEach((point, index) => {
      const previous = points[index];
      const mid = (previous.x + point.x) / 2;
      path += ` C ${mid} ${previous.y}, ${mid} ${point.y}, ${point.x} ${point.y}`;
    });
    if (points.length === 1) path += ` L ${points[0].x} ${points[0].y}`;
  }
  return { max, points, path, bottom, left, right };
}
