import { loadIconSource } from './icons.mjs';
import { defineCapturedMap } from './map.mjs';
import { mathNode } from './math.mjs';
import { audioName, defineCapturedPlayers } from './media.mjs';
import { element, externalUrl, frame, listen, sourceLink, svgNode } from './widget-dom.mjs';
import { clockWidget, flashcardsWidget, isExcludedNativeWidget, placeMetadataWidget, profileWidget,
  pronunciationWidget, reservationWidget } from './work-widgets.mjs';

export { element, externalUrl, listen, svgNode } from './widget-dom.mjs';

const colors = Array.from({ length: 6 }, (_, index) => 'var(--series-' + (index + 1) + ')');
const number = new Intl.NumberFormat('fr-BE', { maximumFractionDigits: 2 });
const axisNumber = new Intl.NumberFormat('fr-BE', { maximumSignificantDigits: 6 });
const scientificTick = new Intl.NumberFormat('fr-BE', { notation: 'scientific', maximumSignificantDigits: 6 });
const finite = value => typeof value === 'number' && Number.isFinite(value);

function sourceDetails(title, text) {
  const details = element('details', 'source-details');
  details.append(element('summary', '', title), element('pre', '', text));
  return details;
}

function tooltip(text) {
  return svgNode('title', {}, text);
}

function pointTooltip(row, formatted, x, series) {
  return tooltip(String(formatted?.[x] ?? row[x]) + ' · ' +
    String(formatted?.[series.dataKey] ?? (number.format(row[series.dataKey]) + (series.valueSuffix ?? ''))));
}

function measureAxisLabels(font = '12px system-ui, sans-serif') {
  const context = document.createElement('canvas').getContext('2d');
  if (!context) return label => [...label].length * 7;
  context.font = font;
  return label => context.measureText(label).width;
}

function fractionInRange(value, min, max) {
  if (min === max) return .5;
  const span = max - min;
  return finite(span) ? (value - min) / span : (value / 2 - min / 2) / (max / 2 - min / 2);
}

function numericTicks(min, max, count) {
  const ticks = new Map();
  const length = min === max ? 1 : count;
  for (let index = 0; index < length; index++) {
    const fraction = index / Math.max(1, length - 1);
    const value = min * (1 - fraction) + max * fraction;
    const magnitude = Math.abs(value);
    const format = magnitude >= 1e7 || magnitude > 0 && magnitude < .01 ? scientificTick : axisNumber;
    const label = format.format(value);
    if (!ticks.has(label)) ticks.set(label, { value, label });
  }
  return [...ticks.values()];
}

function numericPlot({ width, height }, xMin, xMax, low, high, axisTicks) {
  const measure = measureAxisLabels();
  const top = 10;
  const bottom = height - 23;
  const count = Math.min(5, 1 + Math.floor((bottom - top) / 22));
  const yTicks = numericTicks(low, high, count).filter(tick => measure(tick.label) < width / 2);
  const left = Math.max(12, ...yTicks.map(tick => measure(tick.label) + 10));
  const right = Math.max(left + 1, width - 10);
  const positionX = value => left + fractionInRange(value, xMin, xMax) * (right - left);
  const supplied = axisTicks.filter(tick => finite(tick?.value) && tick.value >= xMin && tick.value <= xMax)
    .sort((a, b) => a.value - b.value);
  let xTicks = [];
  for (const count of [5, 3, 2, 1]) {
    const length = Math.min(count, supplied.length);
    const ticks = length ? Array.from({ length }, (_, i) =>
      supplied[Math.round(i * (supplied.length - 1) / Math.max(1, length - 1))]) : numericTicks(xMin, xMax, count);
    const labels = ticks.map(tick => {
      const { value } = tick;
      const label = String(tick.label ?? value);
      const half = measure(label) / 2;
      const center = Math.min(width - half - 2, Math.max(half + 2, positionX(value)));
      return { value, label, center, half };
    });
    if (labels.every(({ center, half }, index) => center - half >= 0 &&
      (!index || center - half >= labels[index - 1].center + labels[index - 1].half + 8))) {
      xTicks = labels;
      break;
    }
  }
  return { left, right, top, bottom, positionX, xTicks, yTicks };
}

function includeZeroTick(ticks, low, high) {
  if (low >= 0 || high <= 0 || ticks.some(tick => tick?.value === 0)) return ticks;
  const valid = ticks.filter(tick => finite(tick?.value));
  const closest = valid.reduce((nearest, tick) =>
    Math.abs(tick.value) < Math.abs(nearest?.value ?? Infinity) ? tick : nearest, undefined);
  return [...valid.filter(tick => tick !== closest), { value: 0, label: '0' }].sort((a, b) => a.value - b.value);
}

function spaceBarTicks(ticks, position, gap) {
  const zero = ticks.find(tick => tick?.value === 0);
  const visible = zero ? [zero] : [];
  for (const tick of ticks) {
    if (finite(tick?.value) && visible.every(item => Math.abs(position(item.value) - position(tick.value)) >= gap)) {
      visible.push(tick);
    }
  }
  return visible.sort((a, b) => a.value - b.value);
}

function wrapAxisLabel(label, width, measure) {
  if (measure(label) <= width) return [label];

  const lines = [];
  let line = '';
  for (const character of label) {
    if (line && measure(line + character) > width) {
      const space = line.lastIndexOf(' ');
      lines.push(space > 0 ? line.slice(0, space) : line);
      line = space > 0 ? line.slice(space + 1) : '';
    }
    line += character;
  }
  if (line) lines.push(line);
  return lines;
}

function drawHorizontalBars(pic, { rows, labels, widths, measure, series, seriesColors, x, low, high, ticks, formattedData, size }) {
  const width = size?.width ?? 440;
  const labelWidth = Math.min(174, width * .42, Math.max(54, Math.ceil(Math.max(...widths))));
  const plotLeft = labelWidth + Math.min(18, width * .12);
  const plotRight = width - Math.min(22, width * .12);
  const positionX = value => low === high ? plotLeft : plotLeft + fractionInRange(value, low, high) * (plotRight - plotLeft);
  const zero = positionX(0);
  const groups = labels.map(label => wrapAxisLabel(label, labelWidth, measure));
  const standardHeights = groups.map(text => Math.max(17, text.length * 15 + 2, series.length * 9 + 4));
  const compact = size && size.height < 12 + standardHeights.reduce((sum, height) => sum + height, 0) + 27;
  const plotTop = compact ? 5 : 12;
  const axisSpace = compact ? 18 : 27;
  const lineHeight = compact ? 11 : 15;
  const rowHeights = compact ? groups.map(text => Math.max(11, text.length * lineHeight, series.length * 6 + 3)) : standardHeights;
  const minimumHeight = plotTop + rowHeights.reduce((sum, height) => sum + height, 0) + axisSpace;
  const height = Math.max(minimumHeight, size?.height ?? 0);
  const extraPerRow = (height - minimumHeight) / groups.length;
  const plotBottom = height - axisSpace;

  pic.setAttribute('viewBox', `0 0 ${width} ${height}`);
  if (compact) pic.classList.add('compact-chart');
  if (size && height > size.height) pic.style.height = height + 'px';
  const tickWidth = tick => measure(String(tick?.label ?? tick?.value ?? '')) * (compact ? 10 / 12 : 1);
  const labelGap = Math.max(0, ...ticks.map(tickWidth)) + 6;
  for (const tick of size ? spaceBarTicks(ticks, positionX, labelGap) : ticks) if (finite(tick?.value)) {
    const x = positionX(tick.value);
    const marked = low < 0 && high > 0 && tick.value === 0;
    const labelWidth = tickWidth(tick);
    const labelX = Math.min(width - labelWidth / 2 - 2, Math.max(labelWidth / 2 + 2, x));
    pic.append(svgNode('line', { x1: x, x2: x, y1: plotTop, y2: plotBottom, class: marked ? 'chart-zero' : 'chart-grid' }),
      svgNode('text', { x: labelX, y: plotBottom + (compact ? 12 : 17), 'text-anchor': 'middle', class: marked ? 'axis-label chart-zero-label' : 'axis-label' }, String(tick.label ?? tick.value)));
  }
  if (size) pic.append(svgNode('line', { x1: plotLeft, x2: plotRight, y1: plotBottom, y2: plotBottom, class: 'chart-axis' }));

  let rowTop = plotTop;
  groups.forEach((text, index) => {
    const height = rowHeights[index] + extraPerRow;
    const center = rowTop + height / 2;
    rowTop += height;
    const labelX = plotLeft - 8;
    const label = svgNode('text', { x: labelX, 'text-anchor': 'end', class: 'axis-label chart-category' });
    text.forEach((line, i) => {
      label.append(svgNode('tspan', { x: labelX, y: center + (i - (text.length - 1) / 2) * lineHeight + (compact ? 3 : 4) }, line));
    });
    pic.append(label);

    const row = rows[index];
    const band = Math.min(size ? 24 : 14, (height - 3) / Math.max(1, series.length));
    series.forEach((item, i) => {
      const value = row[item.dataKey];
      if (!finite(value)) return;
      const end = positionX(value);
      const bar = svgNode('rect', {
        x: Math.min(zero, end), y: center + (i - series.length / 2) * band + 1,
        width: Math.max(1, Math.abs(end - zero)), height: Math.max(1, band - 2), rx: 3, fill: seriesColors[i],
      });
      bar.append(pointTooltip(row, formattedData?.[index], x, item));
      pic.append(bar);
    });
  });
}

function seriesTable(rows, x, series, formatRows) {
  const table = element('table', 'data-table');
  const header = element('tr');
  header.append(element('th', '', 'Libellé'));
  for (const s of series) header.append(element('th', '', s.label ?? s.dataKey));
  const head = element('thead');
  head.append(header);
  const body = element('tbody');
  rows.forEach((row, i) => {
    const tr = element('tr');
    tr.append(element('th', '', String(row[x] ?? '')));
    for (const s of series) {
      tr.append(element('td', '', String(formatRows?.[i]?.[s.dataKey] ?? row[s.dataKey] ?? '')));
    }
    body.append(tr);
  });
  table.append(head, body);
  const details = element('details', 'source-details');
  details.append(element('summary', '', 'Voir les données'), table);
  return details;
}

function drawPie(pic, rows, x, key, valueSuffix, responsive) {
  const entries = rows.map((row, index) => ({
    label: String(row[x] ?? ''),
    value: Number(row[key]),
    color: colors[index % colors.length],
    index,
  })).filter(({ value }) => finite(value) && value > 0);
  const max = Math.max(...entries.map(({ value }) => value));
  const sum = entries.reduce((total, { value }) => total + value / max, 0);
  const [cx, cy, r] = responsive ? [100, 100, 98] : [290, 130, 92];
  const coord = angle => [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r].join(' ');
  let angle = -Math.PI / 2;
  for (const { label, value, color, index } of entries) {
    const sweep = (value / max) / sum * 2 * Math.PI;
    const end = angle + sweep;
    const attrs = { fill: color, class: 'chart-sector', 'stroke-width': 2 };
    const piece = sweep === 2 * Math.PI
      ? svgNode('circle', { ...attrs, cx, cy, r })
      : svgNode('path', { ...attrs, d: `M ${cx} ${cy} L ${coord(angle)} A ${r} ${r} 0 ${sweep > Math.PI ? 1 : 0} 1 ${coord(end)} Z` });
    piece.append(tooltip(label + ' · ' + number.format(value) + valueSuffix));
    pic.append(piece);
    if (!responsive && index < 9) {
      pic.append(svgNode('circle', { cx: 411, cy: 50 + index * 24, r: 5, fill: color }),
        svgNode('text', { x: 424, y: 55 + index * 24, class: 'axis-label pie-label' }, label.slice(0, 22)));
    }
    angle = end;
  }
  return entries;
}

function pieLegendLayout({ width, height }, count, labelWidth, fontSize) {
  const itemWidth = Math.ceil(Math.max(2.7, labelWidth / 12 + 1.5) * fontSize);
  const columnGap = .85 * fontSize;
  const rowGap = .17 * fontSize;
  const rowHeight = 1.3 * fontSize + rowGap;
  const columnsWithin = available => Math.max(1, Math.min(count,
    Math.floor((available + columnGap) / (itemWidth + columnGap))));
  const legendWidth = (columns, available) => Math.min(available, columns * (itemWidth + columnGap) - columnGap);
  const sideLimit = width * .65;
  const sideRows = Math.floor((height + rowGap) / rowHeight);
  const sideColumns = Math.min(columnsWithin(sideLimit), Math.ceil(count / Math.max(1, sideRows)));
  const sideWidth = legendWidth(sideColumns, sideLimit);
  const sideDiameter = Math.min(height, width - 12 - sideWidth);
  const sideFits = sideWidth >= itemWidth && sideColumns * sideRows >= count;
  const belowColumns = columnsWithin(width);
  const belowHeight = Math.ceil(count / belowColumns) * rowHeight - rowGap;
  const belowLimit = height * .45;
  const belowDiameter = Math.min(width, height - 12 - Math.min(belowHeight, belowLimit));
  const belowFits = width >= itemWidth && belowHeight <= belowLimit;
  const below = sideFits === belowFits ? belowDiameter > sideDiameter : belowFits;
  return below
    ? { below, fits: belowFits, columns: belowColumns, width: legendWidth(belowColumns, width) }
    : { below, fits: sideFits, columns: sideColumns, width: sideWidth };
}

function layoutPieLegend(plot, entries, size) {
  plot.classList.add('pie-plot');
  if (!entries.length) return;
  const measure = measureAxisLabels('550 12px system-ui, sans-serif');
  const labelWidth = Math.max(...entries.map(({ label }) => measure(label)));
  const minFontSize = 11;
  let fontSize = Math.min(22, Math.max(minFontSize, Math.round(9 + Math.min(size.width, size.height) / 35)));
  let layout = pieLegendLayout(size, entries.length, labelWidth, fontSize);
  while (!layout.fits && fontSize > minFontSize) {
    fontSize--;
    layout = pieLegendLayout(size, entries.length, labelWidth, fontSize);
  }
  if (layout.below) plot.classList.add('pie-legend-below');
  const legend = element('ul', 'pie-legend');
  legend.style.fontSize = fontSize + 'px';
  legend.style.width = layout.width + 'px';
  legend.style.gridTemplateColumns = `repeat(${layout.columns}, minmax(0, 1fr))`;
  for (const { label, color } of entries) {
    const item = element('li');
    const dot = element('i', 'legend-dot');
    dot.setAttribute('aria-hidden', 'true');
    dot.style.backgroundColor = color;
    item.append(dot, element('span', '', label));
    legend.append(item);
  }
  plot.append(legend);
}

export function chart(data, { withFrame = true, shade = false, showDataTable = true, plotSize } = {}) {
  const wrap = (title, ...children) => {
    if (withFrame) {
      const widget = frame(title, ...children);
      if (plotSize) widget.classList.add('responsive-chart');
      return widget;
    }
    const contents = document.createDocumentFragment();
    contents.append(...children);
    return contents;
  };
  const rows = Array.isArray(data?.data) ? data.data.filter(row => row && typeof row === 'object').slice(0, 1000) : [];
  if (!rows.length) return wrap('Graphique', element('p', 'muted', 'Données en cours de réception…'));
  const kind = data.chartType;
  const scatter = kind === 'scatter';
  const barSize = kind === 'bar' ? plotSize : undefined;
  const numericSize = scatter || kind === 'line' ? plotSize : undefined;
  let horizontalBars = false;
  const x = data.xKey ?? data.nameKey ?? 'name';
  const lines = Array.isArray(data.series) && data.series.length ? data.series.filter(s => s?.dataKey).slice(0, 12) :
    [{ dataKey: data.valueKey ?? 'value', label: 'Valeur' }];
  const seriesColors = lines.map((item, index) => {
    if (item.color === 'red') return 'var(--negative)';
    if (item.color === 'green') return 'var(--positive)';
    return colors[index % colors.length];
  });
  const viewBox = !plotSize ? '0 0 640 270' : kind === 'pie' ? '0 0 200 200' : `0 0 ${plotSize.width} ${plotSize.height}`;
  const pic = svgNode('svg', { viewBox, class: 'chart', role: 'img', 'aria-label': 'Graphique ' + (kind ?? '') });
  let pieEntries;
  if (kind === 'pie') {
    pic.classList.add('pie-chart');
    pieEntries = drawPie(pic, rows, x, data.valueKey ?? lines[0]?.dataKey, lines[0]?.valueSuffix ?? '', Boolean(plotSize));
  } else {
    const values = rows.flatMap(row => lines.map(s => row[s.dataKey])).filter(finite);
    const ySpec = data.axes?.find?.(axis => axis.dimension === 'y');
    const low = ySpec?.domain?.[0] ?? (kind === 'bar' ? Math.min(0, ...values) : Math.min(...values));
    const high = ySpec?.domain?.[1] ?? Math.max(scatter ? -Infinity : 0, ...values);
    if (!finite(low) || !finite(high)) return wrap('Graphique', seriesTable(rows, x, lines, data.formattedData));
    const numericX = scatter || numericSize ? rows.map(row => row[x]).filter(finite) : [];
    const xSpec = data.axes?.find?.(axis => axis.dimension === 'x');
    const xDomain = xSpec?.domain;
    const xMin = xDomain?.[0] ?? Math.min(...numericX);
    const xMax = xDomain?.[1] ?? Math.max(...numericX);
    const xTicks = xSpec?.ticks;
    const plot = numericSize && numericX.length && numericPlot(numericSize, xMin, xMax, low, high, Array.isArray(xTicks) ? xTicks : []);
    const valueTicks = plot?.yTicks ?? (Array.isArray(ySpec?.ticks) ? ySpec.ticks.slice(0, 12) : barSize || scatter ? numericTicks(low, high, 5) : Array.from({ length: 5 }, (_, i) => {
      const value = low + i * (high - low) / 4;
      return { value, label: number.format(value) };
    }));
    const ticks = kind === 'bar' ? includeZeroTick(valueTicks, low, high) : valueTicks;
    const axisLabels = new Map(Array.isArray(xTicks) ? xTicks.map(tick => [tick.value, tick.label]) : []);
    const scatterTicks = !plot && scatter && numericX.length && (axisLabels.size
      ? Array.from(axisLabels, ([value, label]) => ({ value, label: String(label ?? value).slice(0, 16) })).filter(tick => finite(tick.value))
      : numericTicks(xMin, xMax, 5));
    const categories = kind === 'bar' && !axisLabels.size ? rows.map(row => String(row[x] ?? '')) : null;
    const measure = (categories || barSize || scatter && !plot) && measureAxisLabels();
    const widths = categories?.map(measure);
    const tickWidth = tick => measure(String(tick?.label ?? tick?.value ?? ''));
    const bars = barSize && {
      left: Math.min(barSize.width / 2, Math.max(24, Math.max(0, ...ticks.map(tickWidth)) + 12)),
      right: barSize.width - Math.min(12, barSize.width / 6),
      top: 10,
      bottom: barSize.height - 23,
    };
    const scatterXMargin = scatterTicks ? Math.max(34, Math.max(0, ...scatterTicks.map(tickWidth)) / 2 + 4) : 34;
    const scatterBounds = scatter && !plot && {
      left: Math.min(640 / 3, Math.max(56, scatterXMargin, Math.max(0, ...ticks.map(tickWidth)) + 12)),
      right: 640 - scatterXMargin,
    };
    const { left = 56, right = 606, top = 30, bottom = 215 } = plot || bars || scatterBounds || {};
    const scaledY = plot || scatter || bars && low !== high;
    const y = v => bottom - (scaledY ? fractionInRange(v, low, high) : (v - low) / (high - low || 1)) * (bottom - top);
    const positionX = plot?.positionX ?? (value => left + fractionInRange(value, xMin, xMax) * (right - left));
    const sx = index => numericX.length ? positionX(rows[index][x]) :
      left + (index + (kind === 'bar' ? .5 : 0)) * ((right - left) / Math.max(1, rows.length - (kind === 'bar' ? 0 : 1)));
    // Keep every category visible. Change orientation when a label exceeds its band.
    if (widths?.some(width => width + 8 > Math.min(550, right - left) / rows.length)) {
      horizontalBars = true;
      drawHorizontalBars(pic, { rows, labels: categories, widths, measure, series: lines, seriesColors, x, low, high, ticks, formattedData: data.formattedData, size: barSize });
    } else {
      for (const tick of bars ? spaceBarTicks(ticks, y, 15) : ticks) if (finite(tick?.value)) {
        const marked = kind === 'bar' && low < 0 && high > 0 && tick.value === 0;
        pic.append(svgNode('line', { x1: left, x2: right, y1: y(tick.value), y2: y(tick.value), class: marked ? 'chart-zero' : 'chart-grid' }),
          svgNode('text', { x: left - 8, y: y(tick.value) + 4, 'text-anchor': 'end', class: marked ? 'axis-label chart-zero-label' : 'axis-label' }, String(tick.label ?? tick.value)));
      }
      const frequency = Math.max(1, Math.ceil(rows.length / 9));
      const xLabel = (position, label) => pic.append(svgNode('text', {
        x: position, y: bars ? bottom + 17 : 237, 'text-anchor': 'middle', class: categories ? 'axis-label chart-category' : 'axis-label',
      }, categories || scatterTicks ? label : String(label).slice(0, 16)));
      if (plot) {
        pic.append(svgNode('path', { d: `M ${left} ${top} V ${bottom} H ${right}`, fill: 'none', class: 'chart-axis' }));
        for (const { value, label, center } of plot.xTicks) {
          const x = positionX(value);
          pic.append(svgNode('line', { x1: x, x2: x, y1: bottom, y2: bottom + 4, class: 'chart-axis' }),
            svgNode('text', { x: center, y: bottom + 17, 'text-anchor': 'middle', class: 'axis-label' }, label));
        }
      } else if (scatterTicks) {
        for (const { value, label } of scatterTicks) xLabel(positionX(value), label);
      } else rows.forEach((row, i) => {
        const label = categories ? categories[i] : axisLabels.size ? axisLabels.get(row[x]) : i % frequency === 0 ? row[x] : undefined;
        if (label !== undefined) xLabel(sx(i), label);
      });
      lines.forEach((s, j) => {
        const color = seriesColors[j];
        const points = rows.flatMap((row, i) => finite(row[s.dataKey]) && (!numericX.length || finite(row[x])) ?
          [[sx(i), y(row[s.dataKey]), row, i]] : []);
        if (plot && kind === 'line') points.sort((a, b) => a[2][x] - b[2][x]);
        if (kind !== 'bar' && kind !== 'scatter') {
          const coords = points.map(([xx, yy]) => xx + ',' + yy).join(' ');
          if (shade && points.length > 1) {
            const base = y(low);
            const area = coords + ' ' + points.at(-1)[0] + ',' + base + ' ' + points[0][0] + ',' + base;
            pic.append(svgNode('polygon', { points: area, fill: color, 'fill-opacity': .12 }));
          }
          pic.append(svgNode('polyline', { points: coords, class: 'chart-series',
            fill: 'none', stroke: color, 'stroke-width': 2.8 }));
        }
        const width = Math.min(56, (bars ? (right - left) * .78 : 430) / rows.length / Math.max(1, lines.length));
        for (const [xx, yy, row, index] of points) {
          const node = kind === 'bar' ? svgNode('rect', {
            x: xx + (j - lines.length / 2) * width, y: Math.min(y(0), yy), width: Math.max(1, width - 2),
            height: Math.max(1, Math.abs(y(0) - yy)), rx: 3, fill: color,
          }) : svgNode('circle', { cx: xx, cy: yy, r: 4, fill: color });
          const label = pointTooltip(row, data.formattedData?.[index], x, s);
          if (shade && plot) node.setAttribute('aria-label', label.textContent);
          node.append(label);
          pic.append(node);
        }
      });
    }
  }
  const plot = plotSize && element('div', 'chart-plot');
  if (plot) {
    if (horizontalBars) plot.classList.add('horizontal-bar-plot');
    plot.append(pic);
    if (pieEntries) layoutPieLegend(plot, pieEntries, plotSize);
  }
  const contents = [plot || pic];
  if (kind !== 'pie') {
    const legend = element('div', 'chart-legend');
    lines.forEach((item, index) => {
      const label = element('span', '');
      const dot = element('i', 'legend-dot');
      dot.style.backgroundColor = seriesColors[index];
      label.append(dot, String(item.label ?? item.dataKey));
      legend.append(label);
    });
    contents.push(legend);
  }
  const title = { bar: 'Graphique à barres', line: 'Graphique en courbes', pie: 'Graphique circulaire', scatter: 'Nuage de points' };
  if (showDataTable) contents.push(seriesTable(rows, x, lines, data.formattedData));
  return wrap(title[kind] ?? 'Graphique', ...contents);
}

const textParts = (...parts) => parts.filter(part => typeof part === 'string' && part.trim()).join(' · ');

function facts(rows) {
  const list = element('dl', 'widget-facts');
  for (const [label, value] of rows) {
    if (!label || value === undefined || value === null || value === '') continue;
    const item = element('div');
    item.append(element('dt', '', label), element('dd', '', String(value)));
    list.append(item);
  }
  return list;
}

function flightWidget(state) {
  if (!state?.flight_label) return frame('Suivi de vol', element('p', 'muted', 'Données du vol indisponibles.'));
  const heading = element('div', 'widget-heading');
  heading.append(element('strong', '', state.flight_label));
  const status = textParts(state.badge_label, state.status_label);
  if (status) heading.append(element('span', 'gen-badge', status));

  const airport = (code, city, time, date, scheduled) => {
    const stop = element('div', 'flight-airport');
    stop.append(element('strong', 'widget-value', code ?? ''), element('span', '', city ?? ''),
      element('b', '', textParts(time, date)));
    if (state.show_scheduled_times && scheduled && scheduled !== time) {
      stop.append(element('small', 'muted', 'Horaire prévu ' + scheduled));
    }
    return stop;
  };
  const endpoints = element('div', 'flight-endpoints');
  const middle = element('div', 'flight-progress', state.progress_center_label ?? '');
  const total = state.flight_duration_minutes;
  const elapsed = state.flight_elapsed_minutes;
  const percent = finite(elapsed) && finite(total) && total > 0 ? 100 * elapsed / total : state.flight_progress_percent;
  if (finite(percent)) {
    const progress = element('progress');
    progress.setAttribute('aria-label', 'Progression du vol');
    progress.max = 100;
    progress.value = Math.max(0, Math.min(100, percent));
    middle.append(progress);
  }
  endpoints.append(
    airport(state.origin_code, state.origin_city, state.departure_time_label, state.departure_date_label, state.departure_scheduled_time_label),
    middle,
    airport(state.destination_code, state.destination_city, state.arrival_time_label, state.arrival_date_label, state.arrival_scheduled_time_label),
  );
  const details = facts([
    [state.flight_time_title, state.flight_time_value],
    [state.departure_detail_title, textParts(state.departure_detail_value, state.departure_terminal_value && state.departure_terminal_title + ' ' + state.departure_terminal_value)],
    [state.arrival_detail_title, textParts(state.arrival_detail_value, state.arrival_terminal_value && state.arrival_terminal_title + ' ' + state.arrival_terminal_value)],
    [state.departure_gate_title && state.departure_gate_title + ' de départ', state.departure_gate_value === '-' ? '' : state.departure_gate_value],
    [state.arrival_gate_title && state.arrival_gate_title + ' d’arrivée', state.arrival_gate_value === '-' ? '' : state.arrival_gate_value],
  ]);
  const summary = element('p', '', [state.summary_lead, state.summary_emphasis, state.summary_trail].filter(Boolean).join(' '));
  return frame('Suivi de vol', heading, endpoints, details, summary, element('small', 'muted', state.attribution_label ?? ''));
}

function stockWidget(state, context, id) {
  if (!state?.asset_display_name && !state?.comparison_header_text) {
    return frame('Graphique financier', element('p', 'muted', 'Données du cours indisponibles.'));
  }
  const configs = state.timeframe_configs ?? {};
  const ranges = (Array.isArray(state.timeframe_order) ? state.timeframe_order : Object.keys(configs))
    .filter(range => Object.hasOwn(configs, range));
  const selection = context.state(id, { range: state.default_range });
  const active = ranges.includes(selection.range) ? selection.range : ranges[0];
  const range = configs[active];
  const summary = range?.summary ?? state.fallback_summary ?? {};
  const heading = element('div', 'stock-heading');
  heading.append(element('strong', '', state.asset_display_name ?? state.comparison_header_text),
    element('div', 'widget-value', state.current_price_text ?? summary.price_text ?? ''));
  heading.append(element('p', 'muted', textParts(summary.price_change_text, summary.trade_date_text)));
  if (state.after_hours) {
    const after = state.after_hours;
    heading.append(element('p', 'muted', textParts(after.label, after.price_text, after.change_text, after.percent_text)));
  }

  const filters = element('div', 'segmented stock-ranges');
  filters.setAttribute('aria-label', 'Périodes du cours');
  for (const key of ranges) {
    const button = element('button', '', key);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(key === active));
    listen(button, 'click', () => { selection.range = key; context.refresh(); });
    filters.append(button);
  }

  const captured = range?.chart;
  const rows = Array.isArray(captured?.data) ? captured.data.filter(row => row && typeof row === 'object') : [];
  const { plotSize } = context;
  let plot = element('p', 'muted', state.labels?.no_chart_data ?? 'Aucune donnée de cours pour cette période.');
  if (rows.length) {
    const xKey = captured.xAxis?.dataKey ?? 'timestamp';
    const xTicks = Array.isArray(captured.xAxis?.ticks) ? captured.xAxis.ticks : [];
    const spacing = plotSize ? 1 : Math.max(1, Math.ceil(xTicks.length / 8));
    const yTicks = Array.isArray(captured.yAxis?.ticks) ? captured.yAxis.ticks : [];
    const series = Array.isArray(captured.series) ? captured.series.filter(item => item?.dataKey).map(item => ({
      ...item, label: item.label ?? (item.dataKey === 'close' ? 'Cours' : item.dataKey),
    })) : [];
    const graph = chart({
      chartType: 'line', data: rows, xKey, series,
      axes: [
        { dimension: 'x', ticks: xTicks.filter((_, i) => i % spacing === 0 || i === xTicks.length - 1)
          .map(value => ({ value, label: captured.xAxis.labels?.[value] ?? String(value) })) },
        { dimension: 'y', domain: captured.yAxis?.domain, ticks: yTicks.length ? yTicks.map(value => ({ value })) : undefined },
      ],
      formattedData: rows.map(row => ({ [xKey]: row.formatted ?? row[xKey], close: row.price_formatted ?? row.close })),
    }, { withFrame: false, shade: true, showDataTable: context.showDataTable, plotSize });
    plot = plotSize ? graph : element('div', 'stock-plot');
    if (!plotSize) plot.append(graph);
  }
  const metrics = Array.isArray(state.metrics_display) ? state.metrics_display : [];
  const details = facts(metrics.flatMap(row => Array.isArray(row?.cols) ? row.cols.map(metric => [metric?.label, metric?.value]) : []));
  if (!plotSize) return frame('Graphique financier', heading, filters, plot, details);
  const controls = element('div', 'stock-controls');
  controls.append(heading, filters);
  const widget = frame('Graphique financier', controls, plot, details);
  widget.classList.add('responsive-chart', 'responsive-stock');
  return widget;
}

function citationWidget(state) {
  const items = Array.isArray(state?.items) ? state.items.filter(Boolean) : [];
  const details = element('details', 'native-citation');
  details.dataset.widget = 'Sources';
  const active = items[state?.active_index] ?? items[0];
  const label = active?.source_label ?? active?.title ?? state?.sources_title ?? 'Sources';
  details.append(element('summary', '', label));
  if (!items.length) details.append(element('p', 'muted', 'Données de la source indisponibles.'));
  for (const item of items) {
    const source = element('div', 'native-source');
    source.append(sourceLink(item.url, item.title ?? item.source_label ?? 'Source'));
    if (item.metadata_label) source.append(element('small', 'muted', item.metadata_label));
    if (item.snippet) source.append(element('p', 'muted', item.snippet));
    details.append(source);
  }
  return details;
}

function entityWidget(state, props, context, id) {
  const item = state?.action_payload?.extraParams?.product ?? state?.entity_data ?? {};
  const title = state?.value ?? props.value ?? item.title ?? item.name ?? 'Fiche';
  const category = state?.action_payload?.category ?? item.entity_type ?? item.type;
  if (['person', 'profile', 'organization'].includes(category)) {
    return profileWidget({ ...item, name: item.name ?? title, image_url: item.image_url ?? state.image_url }, context);
  }
  const panel = element('span', 'native-entity');
  panel.dataset.widget = item.merchants ? 'Fiche produit' : 'Fiche';
  const active = context.state(id, { open: false });
  const button = element('button', 'entity-trigger', title);
  button.type = 'button';
  button.setAttribute('aria-expanded', String(active.open));
  listen(button, 'click', () => { active.open = !active.open; context.refresh(); });
  const contents = element('span', 'entity-details');
  contents.hidden = !active.open;
  const summary = textParts(item.price, item.merchants, item.address);
  if (summary) contents.append(element('span', '', summary));
  if (finite(item.rating)) {
    const reviews = item.num_reviews ?? item.review_count;
    contents.append(element('span', 'muted', number.format(item.rating) + '/5' + (finite(reviews) ? ' · ' + reviews + ' avis' : '')));
  }
  if (item.description) contents.append(element('span', 'muted', item.description));
  const website = state?.website_url ?? item.url ?? item.website_url;
  if (externalUrl(website)) contents.append(sourceLink(website, state?.website_label ?? 'Site web'));
  if (typeof item.phone === 'string') contents.append(element('span', '', item.phone));
  if (externalUrl(state?.directions_url)) contents.append(sourceLink(state.directions_url, state.directions_label ?? 'Itinéraire'));
  if (!contents.childElementCount) contents.append(element('span', 'muted', 'Détails indisponibles dans la capture.'));
  panel.append(button, contents);
  return panel;
}

function linkWidget(state, props) {
  const url = state?.url ?? props.url;
  const label = state?.title ?? props.title ?? state?.source_label ?? 'Lien';
  if (audioName(url)) {
    const file = element('span', 'native-file', label);
    file.dataset.widget = 'Fichier lié';
    return file;
  }
  const item = sourceLink(url, label);
  if (item.localName === 'a') item.dataset.widget = 'Lien';
  return item;
}

function capturedWidget(name, result, props, context, id) {
  const state = result?.state;
  if (isExcludedNativeWidget(name)) return document.createDocumentFragment();
  switch (name) {
    case 'Cite': return citationWidget(state);
    case 'Entity': return entityWidget(state, props, context, id);
    case 'Link': return linkWidget(state, props);
    case 'ClockWidget': return clockWidget(state);
    case 'LearningFlashcards': return flashcardsWidget(state, context, id);
    case 'PlacesMetadataBar': return placeMetadataWidget(state);
    case 'RestaurantAvailabilityWidget': return reservationWidget(state, context, id);
    case 'PersonProfile':
    case 'ProfileCard': return profileWidget(state ?? props, context);
    case 'AsyncVideo': {
      const video = state?.video;
      if (!video?.title && !video?.url) return frame('Vidéo', element('p', 'muted', 'Vidéo indisponible dans la capture.'));
      const player = element('captured-video');
      player.update({ id, name: video.title ?? 'Vidéo', store: context.media });
      return frame('Vidéo', element('strong', '', video.title ?? 'Vidéo'),
        sourceLink(video.url, 'Voir la vidéo à la source'), player);
    }
    default: {
      const notice = state ? 'Rendu dédié indisponible pour ce type de widget.' :
        result?.status === 'failed' ? 'Le flux signale une erreur pour ce composant.' : 'Données du composant indisponibles.';
      const text = JSON.stringify(state, null, 2);
      return state ? frame(name, element('p', 'muted', notice),
        sourceDetails(text.length > 20000 ? 'Données capturées (extrait)' : 'Données capturées', text.slice(0, 20000))) :
        frame(name, element('p', 'muted', notice));
    }
  }
}

function formula(source) {
  const input = source.replace(/^\s*y\s*=/, '').replace(/\\+(?=[a-z])/gi, '').replaceAll(' ', '');
  const tokens = input.match(/(?:\d+(?:\.\d+)?|\.\d+)|sin|cos|tan|sqrt|abs|pi|[xa()+*\/^\-]/g) ?? [];
  if (tokens.join('') !== input || tokens.length > 200) throw Error('Expression non reconnue');
  let i = 0;
  const fns = { sin: Math.sin, cos: Math.cos, tan: Math.tan, sqrt: Math.sqrt, abs: Math.abs };
  function atom() {
    const token = tokens[i++];
    if (token === '(' || Object.hasOwn(fns, token)) {
      if (token !== '(' && tokens[i++] !== '(') throw Error('Parenthèse manquante');
      const term = sum();
      if (tokens[i++] !== ')') throw Error('Parenthèse manquante');
      return token === '(' ? term : (x,a) => fns[token](term(x,a));
    }
    if (token === 'x') return x => x;
    if (token === 'a') return (x,a) => a;
    if (token === 'pi') return () => Math.PI;
    if (/^[\d.]/.test(token ?? '')) return () => Number(token);
    throw Error('Expression non reconnue');
  }
  function power() {
    if (tokens[i] === '+' || tokens[i] === '-') {
      const sign = tokens[i++] === '-' ? -1 : 1;
      const next = power();
      return (x,a) => sign * next(x,a);
    }
    const left = atom();
    if (tokens[i] !== '^') return left;
    i++;
    const right = power();
    return (x,a) => left(x,a) ** right(x,a);
  }
  function product() {
    let output = power();
    while (i < tokens.length && ![')', '+', '-'].includes(tokens[i])) {
      const op = ['*','/'].includes(tokens[i]) ? tokens[i++] : '*';
      const left = output;
      const right = power();
      output = op === '/' ? (x,a) => left(x,a) / right(x,a) : (x,a) => left(x,a) * right(x,a);
    }
    return output;
  }
  function sum() {
    let output = product();
    while (['+','-'].includes(tokens[i])) {
      const op = tokens[i++];
      const left = output;
      const right = product();
      output = op === '+' ? (x,a) => left(x,a) + right(x,a) : (x,a) => left(x,a) - right(x,a);
    }
    return output;
  }
  const result = sum();
  if (i !== tokens.length) throw Error('Expression non reconnue');
  return result;
}

function graph(data, ctx, id) {
  const formulas = String(data.content ?? '').split(',').map(value => value.trim()).filter(Boolean).slice(0, 15);
  const pic = svgNode('svg', { viewBox: '0 0 640 250', class: 'chart equation', role: 'img', 'aria-label': 'Courbes des fonctions' });
  for (let x = -6; x <= 6; x++) pic.append(svgNode('line', {
    x1: 320 + x * 42, x2: 320 + x * 42, y1: 15, y2: 235, class: x ? 'chart-grid' : 'chart-axis',
  }));
  for (let y = -4; y <= 4; y++) pic.append(svgNode('line', {
    x1: 15, x2: 625, y1: 125 - y * 24, y2: 125 - y * 24, class: y ? 'chart-grid' : 'chart-axis',
  }));
  const state = ctx.state(id, { a: 1 });
  const list = element('div', 'chart-legend');
  formulas.forEach((source, i) => {
    try {
      const f = formula(source);
      let path = '', prior = false;
      for (let step = 0; step <= 320; step++) {
        const x = -7 + step * 14 / 320;
        const yy = 125 - f(x, state.a) * 24;
        if (finite(yy) && yy >= 12 && yy <= 238) {
          path += (prior ? ' L ' : ' M ') + (320 + x * 42).toFixed(2) + ' ' + yy.toFixed(2);
          prior = true;
        } else prior = false;
      }
      pic.append(svgNode('path', { d: path, fill: 'none', stroke: colors[i % colors.length], 'stroke-width': 2.4 }));
    } catch {
      // Keep unsupported expressions visible in the legend.
    }
    const label = mathNode(source);
    label.style.color = colors[i % colors.length];
    list.append(label);
  });
  const control = element('label', 'graph-control', 'Amplitude a · ' + number.format(state.a));
  const range = element('input');
  Object.assign(range, { type: 'range', min: '-4', max: '4', step: '.1', value: state.a });
  listen(range, 'input', event => { state.a = Number(event.currentTarget.value); ctx.refresh(); });
  control.append(range);
  return frame('Grapheur mathématique', pic, list, control);
}

function mapWidget(data) {
  const map = element('captured-map');
  map.update(data);
  const title = typeof data.title === 'string' && data.title.trim() ? data.title : map.route ? 'Itinéraire' : 'Carte';
  return frame(title, map);
}

defineCapturedMap(element);
defineCapturedPlayers(element);

export function audioWidget(name, context) {
  const ref = Object.values(context.message.references ?? {}).find(item => item?.type === 'file' && item.name === name);
  const audio = element('captured-audio');
  audio.update({ id: String(ref?.id ?? name), name, store: context.media });
  return frame('Audio · ' + name, audio);
}

function diagram(source) {
  const names = new Map(), links = [];
  if (!/^\s*(flowchart|graph)\b/.test(source)) return sourceDetails('Source Mermaid', source);
  for (const row of source.split('\n').slice(1)) {
    const edge = /^\s*([\w.-]+)(?:\[([^\]]+)\])?\s*(<-->|-->|---)(?:\|([^|]+)\|)?\s*([\w.-]+)(?:\[([^\]]+)\])?\s*$/.exec(row);
    if (!edge || names.size > 80) continue;
    const [, from, a, arrow, label, to, b] = edge;
    if (a || !names.has(from)) names.set(from, a ?? from);
    if (b || !names.has(to)) names.set(to, b ?? to);
    links.push({ from, to, arrow, label });
  }
  if (!links.length) return sourceDetails('Source Mermaid', source);
  return frame('Diagramme Mermaid', diagramGraphic(names, links), sourceDetails('Voir le code Mermaid', source));
}

export function stageDiagram(stages) {
  const names = new Map(stages.map((label, index) => [index, label]));
  const links = stages.slice(1).map((_, index) => ({ from: index, to: index + 1, arrow: '-->' }));
  const pic = diagramGraphic(names, links);
  pic.classList.add('stage-diagram');
  return pic;
}

function diagramGraphic(names, links) {
  const rank = new Map();
  for (const name of names.keys()) rank.set(name, 0);
  for (let i = 0; i < names.size; i++) {
    for (const { from, to } of links) rank.set(to, Math.min(names.size - 1, Math.max(rank.get(to), rank.get(from) + 1)));
  }
  const columns = new Map();
  for (const name of names.keys()) {
    const column = rank.get(name);
    if (!columns.has(column)) columns.set(column, []);
    columns.get(column).push(name);
  }
  const rows = Math.max(...[...columns.values()].map(row => row.length));
  const contentWidth = Math.max(...rank.values()) * 173 + 139;
  const width = Math.max(560, contentWidth + 56);
  const height = Math.max(180, rows * 76 + 28);
  const positions = new Map();
  for (const [col, entries] of columns) entries.forEach((name, index) => positions.set(name, {
    x: (width - contentWidth) / 2 + col * 173, y: height / 2 + (index - (entries.length - 1) / 2) * 71 - 18,
  }));
  const pic = svgNode('svg', { viewBox: '0 0 ' + width + ' ' + height, class: 'chart diagram', role: 'img', 'aria-label': 'Diagramme d’architecture' });
  for (const { from, to, arrow, label } of links) {
    const p = positions.get(from), q = positions.get(to);
    const ax = p.x + 139, ay = p.y + 18, bx = q.x, by = q.y + 18;
    const middle = (ax + bx) / 2;
    pic.append(svgNode('path', { class: 'diagram-link', d: 'M ' + ax + ' ' + ay + ' H ' + middle + ' V ' + by + ' H ' + bx }));
    if (arrow !== '---') pic.append(svgNode('path', { class: 'diagram-arrow', d: 'M ' + bx + ' ' + by + ' l -7 -4 v 8 z' }));
    if (arrow === '<-->') pic.append(svgNode('path', { class: 'diagram-arrow', d: 'M ' + ax + ' ' + ay + ' l 7 -4 v 8 z' }));
    if (label) pic.append(svgNode('text', { x: middle, y: Math.min(ay, by) - 6, 'text-anchor': 'middle', class: 'axis-label' }, label.slice(0, 20)));
  }
  for (const [name, label] of names) {
    const p = positions.get(name);
    const box = svgNode('rect', { x: p.x, y: p.y, width: 139, height: 36, rx: 6, class: 'diagram-box' });
    box.append(tooltip(label));
    pic.append(box, svgNode('text', { x: p.x + 69.5, y: p.y + 22, 'text-anchor': 'middle', class: 'axis-label' }, label.slice(0, 23)));
  }
  return pic;
}

function imageWidget(media, context) {
  const wrap = element('figure', 'captured-image');
  const frame = element('div', 'image-frame');
  const original = externalUrl(media?.content_url);
  if (context.remote && original) {
    const img = element('img');
    img.loading = 'lazy';
    img.src = original;
    img.alt = String(media.title ?? 'Image de la réponse');
    img.referrerPolicy = 'no-referrer';
    listen(img, 'error', event => {
      event.currentTarget.replaceWith(element('span', 'muted', 'Image indisponible.'));
    });
    const preview = sourceLink(externalUrl(media?.original_content_url) ?? original, '');
    preview.className = 'image-preview-link';
    preview.setAttribute('aria-label', 'Ouvrir l’image en grand');
    preview.append(img);
    frame.append(preview);
  } else {
    frame.append(element('span', 'muted', media ? 'Image externe' : 'Image en cours de réception…'));
  }
  const caption = element('figcaption', '', String(media?.title ?? 'Image'));
  const source = externalUrl(media?.url);
  if (source) {
    const link = element('a', '', 'Source');
    link.href = source;
    link.rel = 'noopener noreferrer';
    link.target = '_blank';
    caption.append(' · ', link);
  }
  wrap.append(frame, caption);
  return wrap;
}

function imageGroup(images, context) {
  const gallery = element('div', 'gen-carousel');
  gallery.tabIndex = 0;
  gallery.setAttribute('aria-label', 'Images de la galerie');
  for (const media of images ?? []) {
    const image = imageWidget(media, context);
    image.classList.add('gen-carousel-item');
    gallery.append(image);
  }
  if (!gallery.childElementCount) gallery.append(imageWidget(undefined, context));
  return frame('Galerie d’images', gallery);
}

function quizWidget(data, ctx, id) {
  const quiz = data ?? {};
  const questions = Array.isArray(quiz.questions) ? quiz.questions : [];
  const local = ctx.state(id, { current: 0, picked: [], graded: false, hint: false });
  const question = questions[local.current];
  const title = quiz.title || 'Quiz';
  if (!question) return frame(title, element('p', 'muted', 'Questions en cours de réception…'));
  const heading = element('p', 'question', String(question.prompt ?? question.question ?? ''));
  const choices = element('div', 'quiz-options');
  const correct = Array.isArray(question.correct_values) ? question.correct_values : [];
  const many = question.question_type === 'multi_select';
  for (const option of question.options ?? []) {
    const selected = local.picked.includes(option.value);
    const button = element('button', 'quiz-option', String(option.label ?? option.value));
    button.type = 'button';
    button.setAttribute('aria-pressed', String(selected));
    if (local.graded) button.dataset.result = correct.includes(option.value) ? 'correct' : selected ? 'incorrect' : '';
    listen(button, 'click', () => {
      if (many) local.picked = selected ? local.picked.filter(value => value !== option.value) : [...local.picked, option.value];
      else local.picked = [option.value];
      local.graded = false;
      ctx.refresh();
    });
    choices.append(button);
  }
  const controls = element('div', 'widget-actions');
  const check = element('button', 'strong-button', 'Vérifier');
  check.type = 'button';
  check.disabled = !local.picked.length || local.graded;
  listen(check, 'click', () => { local.graded = true; ctx.refresh(); });
  controls.append(check);
  if (question.hint) {
    const hint = element('button', '', local.hint ? 'Masquer l’indice' : 'Indice');
    hint.type = 'button';
    listen(hint, 'click', () => { local.hint = !local.hint; ctx.refresh(); });
    controls.append(hint);
  }
  if (local.current + 1 < questions.length) {
    const next = element('button', '', 'Question suivante');
    next.type = 'button';
    listen(next, 'click', () => { Object.assign(local, { current: local.current + 1, picked: [], graded: false, hint: false }); ctx.refresh(); });
    controls.append(next);
  }
  const result = element('p', 'muted');
  if (local.graded) {
    const good = local.picked.length === correct.length && local.picked.every(value => correct.includes(value));
    const feedback = question.options?.find(option => option.value === local.picked[0])?.feedback;
    result.textContent = (good ? 'Bonne réponse.' : 'Réponse à revoir.') + (feedback ? ' ' + feedback : '');
  } else if (local.hint) result.textContent = question.hint;
  return frame(title, heading, choices, controls, result);
}

const appBlocks = new WeakMap();

export function appBlock(data, { withFrame = true } = {}) {
  const title = data.title || 'Application interactive';
  if (data.language !== 'html' || typeof data.content !== 'string' || !data.content.trim()) {
    return frame(title, element('p', 'muted', 'Le flux ne contient pas de document HTML à afficher.'));
  }
  const iframe = element('iframe', 'app-block');
  iframe.title = title;
  iframe.sandbox.add('allow-scripts');
  iframe.loading = 'lazy';
  iframe.referrerPolicy = 'no-referrer';
  const block = { html: data.content };
  appBlocks.set(iframe, block);
  iframe.addEventListener('load', async () => {
    block.port?.close();
    block.ready = false;
    const channel = new MessageChannel();
    block.port = channel.port1;
    block.port.onmessage = ({ data: height }) => {
      if (Number.isFinite(height)) iframe.style.height = Math.min(1200, Math.max(130, Math.ceil(height))) + 'px';
    };
    const iconSource = await loadIconSource().catch(() => '');
    if (!iframe.isConnected || !iframe.contentWindow || block.port !== channel.port1) {
      channel.port2.close();
      return;
    }
    const scheme = getComputedStyle(iframe).colorScheme;
    iframe.contentWindow.postMessage({ type: 'app-block', html: block.html, iconSource, scheme }, '*', [channel.port2]);
    block.ready = true;
  });
  iframe.src = new URL('app-block.html', import.meta.url).href;
  return withFrame ? frame(title, iframe) : iframe;
}

export function syncAppBlock(current, next) {
  const block = appBlocks.get(current);
  const html = appBlocks.get(next).html;
  if (!block) {
    current.replaceWith(next);
    return;
  }
  current.title = next.title;
  if (block.html !== html) {
    block.html = html;
    if (block.ready) block.port.postMessage(html);
  }
}

export function widgetNode(type, props, context) {
  const ui = context.message.ui ?? {};
  const id = props.__resolutionId ?? props.invocationId ?? props.key ?? type;
  const result = ui.appData?.opGenui?.componentResults?.[id];
  if (type === 'native-widget') return capturedWidget(result?.componentName ?? props.__componentName ?? 'Composant', result, props, context, id);
  if (type === 'native-flight' || type === 'native-stock') {
    const state = result?.state;
    return type === 'native-flight' ? flightWidget(state) : stockWidget(state, context, id);
  }
  if (type === 'native-image' || type === 'native-quiz') {
    if (type === 'native-quiz') return quizWidget(result?.state ?? props, context, id);
    const images = Array.isArray(result?.state?.images) ? result.state.images : [];
    return result?.componentName === 'AsyncImageGroup' ? imageGroup(images, context) : imageWidget(images[0], context);
  }
  const binding = ui.clientDefinedWidgets?.[id];
  const ref = context.message.references?.[binding?.refIndex];
  const data = ref?.data ?? {};
  const receiving = 'Données en cours de réception…';
  switch (ref?.category) {
    case 'app_block':
      return binding?.isStreaming ? frame(data.title || 'Application interactive', element('p', 'muted', receiving)) : appBlock(data);
    case 'visualization': return chart(data.content);
    case 'learning_block': return graph(data, context, id);
    case 'language_learning_block': return pronunciationWidget(data, context, id);
    case 'map': return mapWidget(data);
    case 'code_block': return data.language === 'mermaid' ? diagram(String(data.content ?? '')) :
      frame('Bloc de code', element('pre', '', String(data.content ?? '')));
    default: {
      const status = binding?.status === 'failed' ? 'Le flux signale une erreur pour ce composant.' :
        ref?.category ? 'Format de composant non pris en charge.' : receiving;
      return frame(data.title || ref?.category || 'Composant', element('p', 'muted', status));
    }
  }
}

export function fallbackWidgets(message, context) {
  const output = document.createDocumentFragment();
  for (const [invocationId, binding] of Object.entries(message.ui?.clientDefinedWidgets ?? {})) {
    if (message.references?.[binding.refIndex]) output.append(widgetNode('widget', { invocationId }, context));
  }
  for (const [id, result] of Object.entries(message.ui?.appData?.opGenui?.componentResults ?? {})) {
    const name = result?.componentName;
    if (typeof name !== 'string' || isExcludedNativeWidget(name) || (name === 'Link' && audioName(result.state?.url))) continue;
    const types = {
      AsyncImage: 'native-image', AsyncImageGroup: 'native-image', LearningQuiz: 'native-quiz',
      FlightTrackerWidget: 'native-flight', StockQuoteWidget: 'native-stock',
    };
    const type = Object.hasOwn(types, name) ? types[name] : 'native-widget';
    output.append(widgetNode(type, { __resolutionId: id, __componentName: name }, context));
  }
  const audioFiles = new Map();
  for (const ref of Object.values(message.references ?? {})) {
    const name = ref?.type === 'file' && audioName('sandbox:/' + ref.name);
    if (!name) continue;
    const stem = name.slice(0, name.lastIndexOf('.'));
    if (!audioFiles.has(stem) || name.toLowerCase().endsWith('.wav')) audioFiles.set(stem, name);
  }
  for (const name of audioFiles.values()) output.append(audioWidget(name, context));
  return output;
}

export function omittedWidgets(message) {
  const output = document.createDocumentFragment();
  const diagnostics = message.ui?.recoveryDiagnostics;
  if (Array.isArray(diagnostics) && diagnostics.some(item =>
    item?.component === 'LearningQuiz' && item.action === 'omitted_node' && item.prop === 'questions')) {
    output.append(frame('Quiz interactif', element('p', 'muted', 'Questions indisponibles dans cette capture.')));
  }
  return output;
}
