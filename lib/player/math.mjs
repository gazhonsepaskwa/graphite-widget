import katex from './katex.mjs';

export function mathNode(value, displayMode = false) {
  const source = String(value ?? '');
  const node = document.createElement(displayMode ? 'div' : 'span');
  node.className = displayMode ? 'generated-math math-block' : 'generated-math';
  try {
    katex.render(source, node, { displayMode, output: 'mathml', trust: false, maxExpand: 250, maxSize: 50 });
  } catch {
    const raw = document.createElement('code');
    raw.textContent = source;
    node.append(raw);
  }
  return node;
}
