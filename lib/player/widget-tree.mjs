import { audioName } from './media.mjs';
import { isExcludedNativeWidget } from './work-widgets.mjs';

const widgetRoots = new Set([
  '__chatgptClientDefinedWidget', 'native-image', 'native-quiz', 'native-flight', 'native-stock', 'native-widget',
  'card', 'svg', 'carousel', 'popover', 'math', 'button', 'pressable', 'slider',
  'segmented-control', 'radio-group', 'checkbox', 'select', 'input', 'textarea', 'date-picker',
  'form', 'reveal', 'flow', 'stack', 'list', 'table',
]);

const layout = new Set(['fragment', 'box', 'row', 'col', 'grid', 'grid-item', 'text', 'bold', 'title']);

export function widgetTree(node) {
  if (!node || typeof node !== 'object') return null;
  if (node.type === 'native-widget' && isExcludedNativeWidget(node.props?.__componentName)) return null;
  if (typeof node.props?.['\u0000dil-authored-id'] === 'string') return node;
  if (node.type === 'grid' && node.children?.some(child => child?.type === 'grid-item')) return node;
  if (node.type === 'image' && audioName(node.props?.src)) return node;
  if (widgetRoots.has(node.type)) return node;
  if (!layout.has(node.type) || !Array.isArray(node.children)) return null;

  const children = node.children.map(widgetTree);
  if (!children.some(Boolean)) return null;
  return { ...node, children: children.map((child, index) =>
    child ?? (node.children[index]?.type === 'icon' ? node.children[index] : null)).filter(Boolean) };
}
