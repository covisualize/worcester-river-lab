import { breakGaps, gaps } from './data.js';

const ink = 'http://www.w3.org/2000/svg';
const chart = document.querySelector('#case-chart');
const summary = document.querySelector('#case-summary');
const controls = document.querySelector('#case-controls');
const MIN = 60_000;
const utc = (t, opts) => new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', ...opts }).format(t);
const stamp = t => utc(t, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const day = t => utc(t, { day: 'numeric', month: 'short' });

function el(name, properties = {}, text) {
  const item = document.createElementNS(ink, name);
  Object.entries(properties).forEach(([key, value]) => item.setAttribute(key, value));
  if (text !== undefined) item.textContent = text;
  return item;
}

function render(rows, gap, mode) {
  const full = mode === 'full';
  const points = full ? rows : rows.filter(row => row[0] >= gap[0] - 30 * MIN && row[0] <= gap[1] + 30 * MIN);
  const mobile = chart.clientWidth < 550;
  const width = mobile ? 340 : 790;
  const height = mobile ? 205 : 240;
  const left = 52, top = 22, right = width - 25, bottom = height - 36;
  const [start, end] = [points[0][0], points.at(-1)[0]];
  const values = points.map(p => p[1]);
  const min = Math.floor(Math.min(...values) * 10) / 10;
  const max = Math.max(min + 0.1, Math.ceil(Math.max(...values) * 10) / 10);
  const x = t => left + (t - start) * (right - left) / (end - start);
  const y = v => bottom - (v - min) * (bottom - top) / (max - min);
  const svg = el('svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-labelledby': 'case-svg-title case-svg-desc' });
  svg.append(el('title', { id: 'case-svg-title' }, full ? 'Diglis water level, 6 to 16 February 2020' : 'Diglis readings around the 13 February archive gap'),
    el('desc', { id: 'case-svg-desc' }, 'The line breaks between 12:00 and 12:45 GMT on 13 February. No values are estimated.'));
  for (let i = 0; i <= 4; i++) {
    const val = min + i * (max - min) / 4, yy = y(val);
    svg.append(el('line', { class: 'grid', x1: left, x2: right, y1: yy, y2: yy }),
      el('text', { x: left - 7, y: yy + 4, 'text-anchor': 'end' }, `${val.toFixed(2)}`));
  }
  const gapL = x(gap[0]), gapR = x(gap[1]);
  svg.append(el('rect', { class: 'gap', x: gapL, y: top, width: Math.max(1, gapR - gapL), height: bottom - top }));
  let open = false;
  const trace = breakGaps(points).map(([t, v]) => {
    if (v === null) { open = false; return ''; }
    const command = open ? 'L' : 'M';
    open = true;
    return `${command}${x(t).toFixed(2)},${y(v).toFixed(2)}`;
  }).join('');
  svg.append(el('path', { class: 'trace', d: trace }));
  if (!full) {
    for (const t of gap) {
      const value = rows.find(p => p[0] === t)[1], xx = x(t), yy = y(value);
      svg.append(el('circle', { class: 'edge', cx: xx, cy: yy, r: 4 }));
      svg.append(el('text', { class: 'end-value', x: xx, y: yy - 11, 'text-anchor': 'middle' }, value.toFixed(3)));
    }
  }
  const ticks = full ? [start, gap[0], end] : [start, ...gap, end];
  ticks.forEach((t, i) => {
    const anchor = i === 0 ? 'start' : i === ticks.length - 1 ? 'end' : 'middle';
    svg.append(el('text', { x: x(t), y: bottom + 23, 'text-anchor': anchor }, full ? day(t) : stamp(t)));
  });
  chart.replaceChildren(svg);
  summary.textContent = full
    ? 'Full window: 959 of 961 expected observations. The 45-minute break on 13 February is shaded. The highest reading in this window is not necessarily the peak of the flood.'
    : '13 February, GMT: 12:15 and 12:30 have no observation in this archive. The chart leaves the gap blank rather than drawing an estimated line.';
}

try {
  const response = await fetch('data/demo-feb2020.json');
  if (!response.ok) throw new Error('Archive unavailable');
  const doc = await response.json();
  const rows = doc.series['2085'];
  const [gap] = gaps(rows);
  if (!gap) throw new Error('Expected archive gap is missing');
  let mode = 'gap';
  render(rows, gap, mode);
  controls.hidden = false;
  controls.addEventListener('click', event => {
    const next = event.target.closest('[data-mode]')?.dataset.mode;
    if (!next || next === mode) return;
    mode = next;
    for (const button of controls.querySelectorAll('button')) button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
    render(rows, gap, mode);
  });
  let small = chart.clientWidth < 550;
  new ResizeObserver(() => {
    const nextSmall = chart.clientWidth < 550;
    if (small !== nextSmall) { small = nextSmall; render(rows, gap, mode); }
  }).observe(chart);
} catch {
  chart.textContent = 'The archive chart could not load. The measured values and gap are listed above.';
}
