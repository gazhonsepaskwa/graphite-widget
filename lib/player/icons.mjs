import './lucide.min.js';
import { svgNode } from './widget-dom.mjs';

const sizes = { xs: 12, sm: 16, md: 20, lg: 24, xl: 28, '2xl': 32, '3xl': 40 };

export function iconNode(name, size) {
  const catalog = globalThis.lucide.icons;
  const key = typeof name === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(name)
    ? name.split('-').map(word => word[0].toUpperCase() + word.slice(1)).join('')
    : '';
  const drawing = Object.hasOwn(catalog, key) ? catalog[key] : catalog.CircleHelp;
  const pixels = typeof size === 'string' && Object.hasOwn(sizes, size) ? sizes[size] : 20;
  const svg = svgNode('svg', {
    class: 'generated-icon', viewBox: '0 0 24 24', width: pixels, height: pixels,
    fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round',
    'stroke-linejoin': 'round', 'aria-hidden': 'true', focusable: 'false', 'data-icon': key ? name : undefined,
  });
  for (const [tag, attributes] of drawing) svg.append(svgNode(tag, attributes));
  return svg;
}

let source;
export function loadIconSource() {
  source ??= fetch(new URL('lucide.min.js', import.meta.url)).then(response => {
    if (!response.ok) throw Error('Bibliothèque d’icônes indisponible.');
    return response.text();
  });
  return source;
}
