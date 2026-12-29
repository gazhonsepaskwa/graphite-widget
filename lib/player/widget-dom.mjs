const SVG = 'http://www.w3.org/2000/svg';

export function element(tag, classes, text) {
  const node = document.createElement(tag);
  if (classes) node.className = classes;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function svgNode(tag, attrs, text) {
  const node = document.createElementNS(SVG, tag);
  for (const [k,v] of Object.entries(attrs ?? {})) {
    if (v !== undefined) node.setAttribute(k, v);
  }
  if (text !== undefined) node.textContent = text;
  return node;
}

export function listen(node, name, fn) {
  node.replayEvents ??= Object.create(null);
  node.replayListeners ??= new Set();
  if (!node.replayListeners.has(name)) {
    node.replayListeners.add(name);
    node.addEventListener(name, event => node.replayEvents?.[name]?.(event));
  }
  node.replayEvents[name] = fn;
}

export function externalUrl(link) {
  if (typeof link !== 'string') return undefined;
  try {
    const url = new URL(link);
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href;
  } catch {
    // Malformed links are shown only as text in the inspector.
  }
}

export function frame(label, ...children) {
  const node = element('section', 'widget');
  node.dataset.widget = label;
  node.append(element('h4', 'widget-label', label), ...children);
  return node;
}

export function sourceLink(url, label) {
  const safe = externalUrl(url);
  if (!safe) return element('span', '', label);
  const link = element('a', 'native-link', label);
  link.href = safe;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  return link;
}
