// One coordinate system for the static thumbnail, full plot, ticks and hit areas.
export function coordinates([xmin, xmax, ymin, ymax], width, height) {
  const sx = width / (xmax - xmin),
    sy = height / (ymax - ymin);
  return { x: (n) => (n - xmin) * sx, y: (n) => (ymax - n) * sy };
}

export function graph(task, width, height, selected = -1, small = false) {
  const { range, points, description } = task.plot;
  const [xmin, xmax, ymin, ymax] = range;
  const { x, y } = coordinates(range, width, height);
  const system = task.id === 'system',
    numberLine = task.id === 'inequality';
  const interactive = !small && !numberLine;
  const str = (value) => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;');
  const parts = [];
  function line(x1, y1, x2, y2, cls) {
    parts.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}"/>`);
  }
  function label(left, top, txt, cls = 'tick', anchor = 'middle') {
    parts.push(`<text x="${left}" y="${top}" class="${cls}" text-anchor="${anchor}">${str(txt)}</text>`);
  }
  const axis = y(0);
  if (!numberLine) {
    const step = system ? 1 : 0.5;
    for (let i = xmin; i <= xmax; i += step) line(x(i), 0, x(i), height, 'gridline');
    for (let j = Math.ceil(ymin / step) * step; j <= ymax; j += step)
      line(0, y(j), width, y(j), 'gridline');
    if (xmin <= 0 && xmax >= 0) {
      line(x(0), 4, x(0), height, 'axis');
      parts.push(`<path d="M${x(0) - 4} 9l4-6 4 6" class="axis"/>`);
      label(x(0) + 12, 14, 'y', 'axis-name');
    }
    for (let i = Math.floor(ymin) + 1; i < ymax; i++) {
      if (!system && i === 3 && width < 500) continue;
      if (i === 0 || (system && (i === -1 || i === 5 || (small && i % 2)))) continue;
      label(system ? x(0) - 8 : 6, y(i) + 5, i, 'tick', system ? 'end' : 'start');
    }
  }
  line(0, axis, width - 4, axis, 'axis');
  parts.push(`<path d="M${width - 9} ${axis - 4}l6 4-6 4" class="axis"/>`);
  label(width - 9, axis - 10, 'x', 'axis-name');
  for (let n = Math.floor(xmin) + 1; n < xmax; n++) {
    if (system && n === 0) {
      label(x(n) - 10, axis + 19, 0);
      continue;
    }
    if (small && system && n % 2) continue;
    line(x(n), axis - 3, x(n), axis + 3, 'axis');
    label(
      x(n),
      axis + (numberLine ? 29 : 22),
      n,
      numberLine && (n === 2 || n === 3) ? 'point-label' : 'tick',
    );
  }
  if (system) {
    line(x(xmin), y(5 - xmin), x(xmax), y(5 - xmax), 'curve');
    line(x(xmin), y(xmin - 1), x(xmax), y(xmax - 1), 'curve second');
  } else if (numberLine) {
    line(x(2), axis, x(3), axis, 'interval');
    for (const [i, sign] of [
      [1.25, '+'],
      [2.5, '−'],
      [3.75, '+'],
    ])
      label(x(i), axis - 28, sign, 'point-label');
  } else {
    // Control point is the intersection of the two endpoint tangents.
    const f = (n) => n * n - 5 * n + 6;
    const controlY = f(xmin) + ((2 * xmin - 5) * (xmax - xmin)) / 2;
    const d = `M0 ${y(f(xmin))}Q${width / 2} ${y(controlY)} ${width} ${y(f(xmax))}`;
    const id = small ? 'shade-mini' : 'shade-large';
    parts.push(`<defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1">
      <stop stop-color="#4ad6ff" stop-opacity=".17"/><stop offset="1" stop-color="#4ad6ff" stop-opacity="0"/>
      </linearGradient></defs><path fill="url(#${id})" d="${d}V${height}H0Z"/><path d="${d}" class="curve"/>`);
  }
  points.forEach(([a, b], i) => {
    const px = x(a),
      py = y(b);
    const on = i === selected;
    if (on) line(px, 6, px, system ? axis : py, 'guide');
    const r = small ? 5 : 6;
    parts.push(`<g ${interactive ? `data-point="${i}"` : ''} class="point${on ? ' selected' : ''}">
      <circle class="halo" cx="${px}" cy="${py}" r="${r + 6}"/>
      <circle class="marker" cx="${px}" cy="${py}" r="${r}"/>
      ${interactive ? `<circle class="hit" cx="${px}" cy="${py}" r="22"/>` : ''}
      </g>`);
    if (!small && (on || system)) {
      const tag = system ? (on ? 'x = 3, y = 2' : '(3; 2)') : 'x = ' + a;
      const len = system && on ? 98 : 58;
      const center = Math.min(width - len / 2 - 4, Math.max(len / 2 + 4, px));
      parts.push(
        `<rect class="tag" x="${center - len / 2}" y="${py - 56}" width="${len}" height="29" rx="7"/>`,
      );
      label(center, py - 36, tag, 'point-label');
    }
  });
  return `<svg role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}"><title>${str(description)}</title>${parts.join('')}</svg>`;
}
