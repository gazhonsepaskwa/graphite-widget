import katex from './katex.mjs';

export function fitDisplayMath(scroller) {
  const formula = scroller.firstElementChild;
  const property = '--math-font-size';
  formula.style.removeProperty(property);
  if (!formula.firstElementChild?.classList.contains('katex')) return;

  const { clientWidth, clientHeight } = scroller;
  if (!clientWidth || !clientHeight) return;
  const fits = () => formula.offsetWidth <= clientWidth && formula.offsetHeight <= clientHeight;
  if (fits()) return;

  let upper = parseFloat(getComputedStyle(formula).fontSize);
  formula.style.setProperty(property, '1rem');
  if (!fits()) return;

  let lower = parseFloat(getComputedStyle(formula).fontSize);
  while (upper - lower > 0.5) {
    const midpoint = (lower + upper) / 2;
    formula.style.setProperty(property, midpoint + 'px');
    if (fits()) lower = midpoint;
    else upper = midpoint;
  }
  formula.style.setProperty(property, lower + 'px');
}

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
