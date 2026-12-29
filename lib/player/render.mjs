import { iconNode } from './icons.mjs';
import { mathNode } from './math.mjs';
import { audioName } from './media.mjs';
import { widgetTree } from './widget-tree.mjs';
import { isExcludedNativeWidget } from './work-widgets.mjs';
import { audioWidget, element, externalUrl, fallbackWidgets, listen, omittedWidgets, svgNode, syncAppBlock, widgetNode } from './widgets.mjs';

const palette = {
  primary: 'var(--accent)', secondary: 'var(--muted)', accent: 'var(--accent)',
  success: 'var(--positive)', positive: 'var(--positive)', danger: 'var(--negative)',
  negative: 'var(--negative)', warning: 'var(--warning)', 'surface-secondary': 'var(--panel-inset)',
  surface: 'var(--panel)', border: 'var(--line)', foreground: 'var(--ink)',
  blue: 'var(--series-1)', green: 'var(--positive)', red: 'var(--negative)',
  purple: 'var(--series-4)', muted: 'var(--muted)',
};
const svgTags = new Set(['svg', 'circle', 'line', 'rect', 'path', 'ellipse', 'polyline', 'polygon', 'g', 'text']);
const svgAttributes = ['x', 'y', 'x1', 'x2', 'y1', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'width', 'height', 'd', 'points',
  'viewBox', 'fill', 'stroke', 'strokeWidth', 'strokeLinecap', 'strokeDasharray', 'strokeLinejoin', 'opacity', 'fontSize', 'textAnchor'];
const alignment = { center: 'center', start: 'flex-start', end: 'flex-end', stretch: 'stretch', between: 'space-between', 'space-between': 'space-between' };

function color(value) {
  if (typeof value !== 'string') return undefined;
  if (Object.hasOwn(palette, value)) return palette[value];
  if (/^(none|transparent|currentColor|#[0-9a-f]{3,8}|[a-z]{3,16}|(?:rgb|hsl)a?\([\d.,% /-]+\))$/i.test(value)) return value;
}

function unit(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value + 'px';
  if (typeof value === 'string' && /^(?:\d+(?:\.\d+)?(?:px|%|rem|em)|auto)$/.test(value)) return value;
}

function gap(value) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(value, 16) * 4 + 'px' : unit(value);
}

function style(node, props) {
  for (const [name,val] of Object.entries({
    gap: gap(props.gap), padding: gap(props.padding), minHeight: unit(props.minHeight),
    maxWidth: unit(props.maxWidth), width: props.block === true ? '100%' : unit(props.width),
    height: unit(props.height), color: color(props.color), backgroundColor: color(props.background),
    justifyContent: alignment[props.justify], alignItems: alignment[props.align],
    textAlign: ['left','right','center'].includes(props.textAlign) ? props.textAlign : undefined,
    flexGrow: typeof props.flex === 'number' && Number.isFinite(props.flex) ? props.flex : undefined,
  })) if (val !== undefined) node.style[name] = val;
  if (props.border === true) node.style.border = '1px solid var(--line)';
  const radius = { sm: '.25rem', md: '.45rem', lg: '.65rem', xl: '.9rem' }[props.radius];
  if (radius) node.style.borderRadius = radius;
}

function forControl(node, event, handler, context, value) {
  if (typeof handler === 'string') listen(node, event, e => context.action(handler, value(e.currentTarget)));
}

function choice(option) {
  return typeof option === 'object' && option !== null
    ? { label: String(option.label ?? option.value ?? ''), value: String(option.value ?? option.label ?? '') }
    : { label: String(option), value: String(option) };
}

function controls(type, props, context) {
  if (type === 'segmented-control' || type === 'select') {
    const options = Array.isArray(props.options) ? props.options.map(choice) : [];
    if (type === 'segmented-control') {
      const row = element('div', 'segmented');
      for (const option of options) {
        const button = element('button', '', option.label);
        button.type = 'button';
        button.setAttribute('aria-pressed', String(option.value === String(props.value)));
        forControl(button, 'click', props.onChange, context, () => option.value);
        row.append(button);
      }
      return row;
    }
    const select = element('select', 'generated-input');
    for (const { label, value } of options) select.append(new Option(label, value));
    select.value = String(props.value ?? '');
    select.disabled = Boolean(props.disabled);
    forControl(select, 'change', props.onChange, context, target => target.value);
    return select;
  }
  const input = element(type === 'textarea' ? 'textarea' : 'input', 'generated-input');
  if (type === 'slider') {
    input.type = 'range';
    for (const key of ['min','max','step']) if (typeof props[key] === 'number') input[key] = String(props[key]);
    input.setAttribute('aria-label', String(props.label ?? 'Curseur'));
    input.value = typeof props.value === 'number' ? String(props.value) : input.value;
    forControl(input, 'input', props.onChange, context, target => target.valueAsNumber);
  } else {
    const inputType = type === 'date-picker' ? 'date' : props.inputType === 'number' ? 'number' : 'text';
    if (type !== 'textarea') input.type = inputType;
    if (type === 'textarea' && Number.isInteger(props.rows)) input.rows = Math.max(1, Math.min(20, props.rows));
    input.value = String(props.value ?? '');
    if (inputType === 'number' || inputType === 'date') {
      for (const key of ['min', 'max', 'step']) if (typeof props[key] === 'number' || typeof props[key] === 'string') input[key] = String(props[key]);
    }
    if (typeof props.placeholder === 'string') input.placeholder = props.placeholder;
    forControl(input, 'input', props.onChange, context, target => target.value);
  }
  if (typeof props.label === 'string') input.setAttribute('aria-label', props.label);
  if (props.block === true) input.classList.add('generated-input-block');
  input.required = Boolean(props.required);
  input.disabled = Boolean(props.disabled);
  return input;
}

function flattened(items) {
  return items.flatMap(item => item?.type === 'fragment' ? flattened(item.children ?? []) : item ? [item] : []);
}

function tableWidget(items, context) {
  const wrap = element('div', 'gen-table-wrap');
  const table = element('table', 'data-table gen-table');
  const rows = flattened(items).filter(item => item.type === 'table-row');
  const head = element('thead');
  const body = element('tbody');
  rows.forEach((item, index) => {
    const row = element('tr');
    const cells = flattened(item.children ?? []).filter(cell => cell.type === 'table-cell');
    for (const cell of cells) {
      const td = element(index === 0 ? 'th' : 'td');
      if (index === 0) td.scope = 'col';
      for (const value of cell.children ?? []) td.append(visit(value, context));
      row.append(td);
    }
    (index === 0 ? head : body).append(row);
  });
  table.append(head, body);
  wrap.append(table);
  return wrap;
}

function carouselWidget(items, props, context) {
  const track = element('div', 'gen-carousel');
  track.tabIndex = 0;
  track.setAttribute('aria-label', 'Éléments du carrousel');
  for (const child of items) track.append(visit(child, context));
  const firstItem = flattened(items).find(child => child.type === 'carousel-item');
  const width = unit(firstItem?.props?.width);
  if (width && Number.isInteger(props.visibleItems) && props.visibleItems > 0) {
    const count = Math.min(20, props.visibleItems);
    track.style.maxWidth = 'min(100%, calc(' + width + ' * ' + count + ' + ' + (count - 1) * .75 + 'rem))';
  }
  if (!props.showArrows) return track;
  const wrap = element('div', 'gen-carousel-widget');
  const arrows = element('div', 'widget-actions');
  for (const [label, direction] of [['Précédent', -1], ['Suivant', 1]]) {
    const arrow = element('button', '', label);
    arrow.type = 'button';
    listen(arrow, 'click', event => {
      const list = event.currentTarget.closest('.gen-carousel-widget').querySelector('.gen-carousel');
      const step = list.firstElementChild?.getBoundingClientRect().width || list.clientWidth;
      list.scrollBy({ left: direction * (step + 12), behavior: 'instant' });
    });
    arrows.append(arrow);
  }
  wrap.append(track, arrows);
  return wrap;
}

function visit(value, context, insideSvg = false, group) {
  if (value == null || typeof value === 'boolean') return document.createDocumentFragment();
  if (typeof value !== 'object') return document.createTextNode(String(value));
  const { type, props = {}, children = [] } = value;
  const items = Array.isArray(children) ? children : [];
  if (type === 'fragment') {
    const frag = document.createDocumentFragment();
    for (const child of items) frag.append(visit(child, context, insideSvg, group));
    return frag;
  }
  if (insideSvg || type === 'svg') {
    if (!svgTags.has(type)) return document.createDocumentFragment();
    const attrs = {};
    for (const key of svgAttributes) {
      const val = props[key];
      if (typeof val !== 'string' && typeof val !== 'number') continue;
      const name = key === 'viewBox' ? key : key.replace(/[A-Z]/g, letter => '-' + letter.toLowerCase());
      if (key === 'fill' || key === 'stroke') attrs[name] = color(val);
      else attrs[name] = val;
    }
    if (type === 'svg') {
      attrs.class = 'simulation-svg';
      if (props.role === 'img' && typeof props['aria-label'] === 'string') {
        attrs.role = 'img';
        attrs['aria-label'] = props['aria-label'];
      }
    }
    const node = svgNode(type, attrs);
    for (const child of items) node.append(visit(child, context, true, group));
    return node;
  }
  if (['__chatgptClientDefinedWidget', 'native-image', 'native-quiz', 'native-flight', 'native-stock', 'native-widget'].includes(type)) {
    return widgetNode(type, props, context);
  }
  if (type === 'image') {
    const name = audioName(props.src);
    if (name) return audioWidget(name, context);
  }
  if (type === 'table') return tableWidget(items, context);
  if (type === 'carousel') return carouselWidget(items, props, context);
  if (['slider','select','input','textarea','date-picker','segmented-control'].includes(type)) return controls(type, props, context);
  if (type === 'math') return mathNode(props.value, props.block === true);
  if (type === 'icon') {
    const icon = iconNode(props.name, props.size);
    style(icon, props);
    return icon;
  }
  if (type === 'radio' || type === 'checkbox') {
    const label = element('label', 'generated-check');
    const input = element('input');
    input.type = type;
    const value = props.value ?? '';
    if (type === 'radio') {
      input.checked = String(group?.value) === String(value);
      forControl(input, 'change', group?.onChange, context, () => value);
    } else {
      input.checked = Boolean(props.checked);
      forControl(input, 'change', props.onChange, context, target => target.checked);
    }
    input.disabled = Boolean(props.disabled);
    label.append(input);
    for (const child of items) label.append(visit(child, context));
    return label;
  }
  if (type === 'popover') {
    const pop = element('details', 'generated-popover');
    const trigger = element('summary', '', 'Afficher');
    const body = element('div', 'popover-body');
    for (const child of items) {
      const node = visit(child, context);
      if (child?.type === 'popover-trigger') trigger.replaceChildren(...node.childNodes);
      else body.append(node);
    }
    pop.append(trigger, body);
    return pop;
  }
  const tags = { title: props.size === 'lg' || props.size === 'xl' ? 'h2' : 'h3', text: 'div', code: 'code',
    caption: 'small', bold: 'strong', italic: 'em', 'small-text':'small', 'large-text':'span',
    h1:'h1', h2:'h2', h3:'h3',
    label: 'span', badge: 'span', button: 'button', pressable: 'button',
    form: 'form', list: props.marker === 'number' ? 'ol' : 'ul', 'list-item': 'li',
    divider: 'hr', spacer: 'span' };
  const supported = new Set(['box','row','col','code','card','grid','grid-item','radio-group','carousel-item',
    'form','reveal','flow','flow-item','stack','stack-item','list','list-item',
    'popover-trigger','popover-content','title','text','caption','bold','italic','small-text','large-text','h1','h2','h3','label','badge','button','pressable','divider','spacer']);
  const kind = supported.has(type) ? type : 'group';
  const node = element(tags[kind] ?? 'div', 'gen-' + kind);
  style(node, props);
  if (kind === 'grid' || kind === 'flow') {
    const cols = Number(props.columns ?? props.cols ?? 2);
    if (Number.isInteger(cols) && cols > 0) {
      node.style.setProperty('--cols', Math.min(16, cols));
      if (kind === 'grid' && cols >= 6) node.classList.add('dense');
    }
  }
  if (kind === 'box' && props.direction === 'row') node.classList.add('horizontal');
  if (kind === 'flow-item') {
    if (Number.isInteger(props.span) && props.span > 0) node.style.gridColumn = 'span ' + Math.min(props.span, 16);
    if (Number.isInteger(props.rowSpan) && props.rowSpan > 0) node.style.gridRow = 'span ' + Math.min(props.rowSpan, 16);
  }
  if (kind === 'stack-item') {
    const [block, inline] = String(props.placement ?? 'start-end').split('-');
    const positions = { start: 'start', center: 'center', end: 'end' };
    node.style.alignSelf = positions[block] ?? 'start';
    node.style.justifySelf = positions[inline] ?? 'end';
    node.style.margin = gap(props.inset) ?? '0px';
  }
  if (kind === 'list' && props.connector === 'solid') node.classList.add('connected');
  if (kind === 'radio-group' && props.direction === 'col') node.classList.add('vertical');
  if (kind === 'badge' && ['success', 'danger'].includes(props.color)) node.dataset.tone = props.color;
  if (kind === 'reveal') node.dataset.target = props.targetId ?? '';
  if (kind === 'carousel-item' && props.width) node.style.flexBasis = unit(props.width);
  if (kind === 'title' && typeof props.size === 'string') node.dataset.size = props.size;
  if (kind === 'button' || kind === 'pressable') {
    node.type = props.submit === true ? 'submit' : 'button';
    node.disabled = Boolean(props.disabled);
    if (props.variant === 'solid' || props.variant === 'primary') node.classList.add('strong-button');
    if (typeof props.accessibilityLabel === 'string') node.setAttribute('aria-label', props.accessibilityLabel);
    if (kind === 'pressable' && props.aspectRatio === '1:1' && Number.isInteger(props.key)) {
      node.classList.add('led-cell');
      node.setAttribute('aria-label', 'Pixel ' + (props.key + 1));
      node.setAttribute('aria-pressed', String(props.background !== '#242b33'));
    }
    forControl(node, 'click', props.onClick, context, () => undefined);
  }
  if (kind === 'radio-group') group = props;
  for (const child of items) node.append(visit(child, context, false, group));
  if (kind === 'form') {
    listen(node, 'submit', event => {
      event.preventDefault();
      if (typeof props.onSubmit === 'string') context.action(props.onSubmit, undefined);
    });
    for (const label of node.querySelectorAll('.gen-label')) {
      const input = label.nextElementSibling;
      if (input?.matches('input, textarea, select') && !input.hasAttribute('aria-label')) {
        input.setAttribute('aria-label', label.textContent);
      }
    }
  }
  const authored = props['\u0000dil-authored-id'];
  if (typeof authored === 'string' && Array.from(node.querySelectorAll('.gen-reveal')).some(reveal => reveal.dataset.target === authored)) {
    node.classList.add('gen-reveal-target');
    node.tabIndex = 0;
  }
  if (kind === 'row' && node.firstElementChild?.classList.contains('led-cell')) {
    node.classList.add('led-row');
    node.style.setProperty('--cells', node.childElementCount);
  }
  return node;
}

function sync(current, next) {
  if (current.nodeType !== next.nodeType || current.nodeName !== next.nodeName || current.namespaceURI !== next.namespaceURI) {
    current.replaceWith(next);
    return;
  }
  if (next.nodeType === Node.TEXT_NODE) {
    if (current.textContent !== next.textContent) current.textContent = next.textContent;
    return;
  }
  if (next.className === 'app-block') {
    syncAppBlock(current, next);
    return;
  }
  if (next.localName === 'captured-map' || next.localName === 'captured-audio') {
    current.update(next.localName === 'captured-map' ? next.data : next.clip);
    return;
  }
  if (next.localName === 'captured-video' || next.localName === 'captured-clock') {
    current.update(next.localName === 'captured-clock' ? next.state : next.clip);
    return;
  }
  for (const attr of Array.from(current.attributes)) {
    if ((current.nodeName === 'DETAILS' || current.nodeName === 'DIALOG') && attr.name === 'open') continue;
    if (attr.name === 'src' && next.localName === 'img' && attr.value === next.dataset.gallerySrc) continue;
    if (!next.hasAttribute(attr.name)) current.removeAttribute(attr.name);
  }
  for (const attr of Array.from(next.attributes)) {
    if (current.getAttribute(attr.name) !== attr.value) current.setAttribute(attr.name, attr.value);
  }
  for (const name of Object.keys(current.replayEvents ?? {})) {
    if (!next.replayEvents?.[name]) current.replayEvents[name] = undefined;
  }
  for (const [name, onEvent] of Object.entries(next.replayEvents ?? {})) {
    if (onEvent) listen(current, name, onEvent);
  }
  const old = Array.from(current.childNodes);
  const updated = Array.from(next.childNodes);
  for (let i = 0; i < Math.max(old.length, updated.length); i++) {
    if (!old[i]) current.append(updated[i]);
    else if (!updated[i]) old[i].remove();
    else sync(old[i], updated[i]);
  }
  if (['INPUT','SELECT','TEXTAREA'].includes(current.nodeName) && current.value !== next.value) current.value = next.value;
  if (current.nodeName === 'INPUT' && current.checked !== next.checked) current.checked = next.checked;
}

function inline(node, text) {
  const pattern = /(`[^`]+`|\*\*[^*]+\*\*|\\\(.+?\\\)|\[[^\]]+\]\(https:\/\/[^\s)]+\))/g;
  let start = 0;
  for (const token of text.matchAll(pattern)) {
    node.append(text.slice(start, token.index));
    const value = token[0];
    if (value.startsWith('`')) node.append(element('code', '', value.slice(1, -1)));
    else if (value.startsWith('\\(')) node.append(mathNode(value.slice(2, -2)));
    else if (value.startsWith('**')) {
      const strong = element('strong');
      inline(strong, value.slice(2, -2));
      node.append(strong);
    }
    else {
      const link = /^\[([^\]]+)\]\((.+)\)$/.exec(value);
      const url = externalUrl(link?.[2]);
      if (url) {
        const a = element('a', '', link[1]);
        a.href = url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        node.append(a);
      } else node.append(value);
    }
    start = token.index + value.length;
  }
  node.append(text.slice(start));
}

export function markdown(text) {
  const wrap = element('div', 'markdown');
  let lines = [], code = null, list, display;
  const flush = () => {
    if (!lines.length) return;
    const p = element('p');
    inline(p, lines.join(' '));
    wrap.append(p);
    lines = [];
  };
  for (const line of String(text ?? '').split(/\r?\n/)) {
    if (display) {
      const last = line.trimEnd();
      if (last.endsWith(display.close)) {
        display.source.push(last.slice(0, -display.close.length));
        wrap.append(mathNode(display.source.join('\n'), true));
        display = undefined;
      } else display.source.push(line);
      continue;
    }
    if (line.startsWith('```')) {
      flush();
      if (code) {
        wrap.append(element('pre', '', code.join('\n')));
        code = null;
      } else code = [];
      continue;
    }
    if (code) { code.push(line); continue; }
    const math = /^\s*(\\\[|\$\$)(.*)$/.exec(line);
    if (math) {
      flush();
      list = undefined;
      const close = math[1] === '$$' ? '$$' : '\\]';
      const source = math[2].trimEnd();
      if (source.endsWith(close)) wrap.append(mathNode(source.slice(0, -close.length), true));
      else display = { open: math[1], close, source: [math[2]] };
      continue;
    }
    const heading = /^(#{1,6})\s+(.+)$/.exec(line);
    const item = /^\s*[-*]\s+(.+)$/.exec(line);
    if (!line.trim() || heading || item) flush();
    if (heading) {
      const h = element('h' + Math.min(heading[1].length + 1, 6));
      inline(h, heading[2].replace(/\\\./g, '.'));
      wrap.append(h);
    }
    if (item) {
      if (!list) { list = element('ul'); wrap.append(list); }
      const li = element('li');
      inline(li, item[1]);
      list.append(li);
    } else list = undefined;
    if (line.trim() && !heading && !item) lines.push(line);
  }
  flush();
  if (code?.length) wrap.append(element('pre', '', code.join('\n')));
  if (display) wrap.append(element('p', '', display.open + display.source.join('\n')));
  return wrap;
}

let workerSource;
function loadSource() {
  workerSource ??= fetch(new URL('worker.mjs', import.meta.url)).then(response => {
    if (!response.ok) throw Error('Moteur de rendu indisponible.');
    return response.text();
  });
  return workerSource;
}

export class MessageRenderer {
  constructor(target, onEffect, onRender, { widgetsOnly = false, media } = {}) {
    this.target = target;
    this.onEffect = onEffect;
    this.onRender = onRender;
    this.widgetsOnly = widgetsOnly;
    this.media = media;
    this.locals = new Map();
    this.key = crypto.randomUUID();
    this.requestId = 0;
    this.onMessage = event => {
      if (event.source !== this.iframe?.contentWindow || event.origin !== 'null' || event.data?.key !== this.key) return;
      const data = event.data;
      if (data.type === 'ready') {
        this.ready = true;
        this.send();
      } else if (data.type === 'tree' && data.requestId === this.requestId) {
        this.tree = data.tree;
        this.error = undefined;
        this.draw();
      } else if (data.type === 'error' && (data.requestId === undefined || data.requestId === this.requestId)) {
        this.error = String(data.message ?? 'Rendu incomplet').slice(0, 300);
        this.draw();
      } else if (data.type === 'effect' && typeof data.text === 'string') {
        this.onEffect(data.action, data.text.slice(0, 100000));
      }
    };
    window.addEventListener('message', this.onMessage);
  }

  update(message, remote) {
    this.message = message;
    this.remote = remote;
    if (!message.ui?.code) {
      if (this.iframe) this.resetFrame();
      this.draw();
      return;
    }
    this.requestId++;
    this.draw();
    if (!this.iframe) this.start();
    else this.send();
  }

  start() {
    const iframe = element('iframe');
    iframe.hidden = true;
    iframe.sandbox.add('allow-scripts');
    iframe.title = 'Rendu isolé du message';
    iframe.src = new URL('sandbox.html', import.meta.url).href;
    listen(iframe, 'load', () => {
      void loadSource().then(source => {
        if (this.iframe === iframe) this.post({ type: 'setup', source });
      }).catch(error => {
        if (this.iframe === iframe) { this.error = error.message; this.draw(); }
      });
    });
    this.iframe = iframe;
    this.target.append(iframe);
  }

  resetFrame() {
    this.iframe?.remove();
    this.iframe = undefined;
    this.ready = false;
    this.tree = undefined;
    this.error = undefined;
    this.locals.clear();
  }

  post(message) {
    this.iframe?.contentWindow?.postMessage({ ...message, key: this.key }, '*');
  }

  send() {
    if (!this.ready || !this.message.ui?.code) return;
    const { code, constants, appData, requiredComponents } = this.message.ui;
    const native = appData?.opGenui;
    const filtered = native?.componentResults ? { ...appData, opGenui: { ...native, componentResults: Object.fromEntries(
      Object.entries(native.componentResults).filter(([, result]) => !isExcludedNativeWidget(result?.componentName)),
    ) } } : appData;
    this.post({ type: 'load', payload: { requestId: this.requestId, model: { code, constants, appData: filtered, requiredComponents } } });
  }

  context() {
    return {
      message: this.message, remote: this.remote, media: this.media,
      action: (handler, value) => this.post({ type: 'action', payload: { requestId: this.requestId, handler, value } }),
      state: (id, defaults) => {
        if (!this.locals.has(id)) this.locals.set(id, defaults);
        return this.locals.get(id);
      },
      refresh: () => this.draw(),
    };
  }

  draw() {
    const { message } = this;
    const output = element('div', 'rendered');
    const context = this.context();
    if (this.widgetsOnly) {
      const tree = widgetTree(this.tree);
      if (tree) output.append(visit(tree, context));
      else output.append(fallbackWidgets(message, context));
    } else if (this.tree && !this.error) output.append(visit(this.tree, context));
    else {
      const text = message.ui ? message.ui.fallbackMarkdown ?? message.text.split('{@body')[0] : message.text;
      output.append(markdown(text));
      if (message.ui?.code) {
        const state = element('p', 'runtime-note', this.error ? 'Rendu de secours · ' + this.error : 'Rendu interactif en cours…');
        output.append(state);
        if (this.error) output.append(fallbackWidgets(message, context));
      }
    }
    output.append(omittedWidgets(message));
    if (this.output) sync(this.output, output);
    else {
      this.output = output;
      this.target.prepend(output);
    }
    this.onRender({ hasWidgets: output.childElementCount > 0, error: this.error });
  }

  setRemote(value) {
    this.remote = value;
    this.draw();
  }

  dispose() {
    window.removeEventListener('message', this.onMessage);
    this.resetFrame();
    this.output?.remove();
  }
}

// Host bindings for the independent declarative runtime.
export { visit as renderPrimitive, sync as reconcile };
