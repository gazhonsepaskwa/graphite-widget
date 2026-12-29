const send = self.postMessage.bind(self);
const Fragment = 'fragment';
const nativeComponents = {
  AsyncImage: 'native-image',
  AsyncImageGroup: 'native-image',
  LearningQuiz: 'native-quiz',
  FlightTrackerWidget: 'native-flight',
  StockQuoteWidget: 'native-stock',
};
const nativeNames = /^[A-Z][A-Za-z0-9_$]*$/;
const values = new Map();
let model;
let program;
let boundComponents;
let root;
let handlers = new Map();
let hook = 0;
let pulse = 0;
let needsClock = 0;
let interval;
let stateVersion;
let userAction = false;

const DIL = {
  render(value) {
    root = value;
  },
  useConstants: () => model.constants ?? {},
  useAppData: selector => selector(model.appData ?? {}),
  useState(initial, options) {
    const key = options?.key ?? hook++;
    if (!values.has(key)) values.set(key, typeof initial === 'function' ? initial() : initial);
    return [values.get(key), update => {
      values.set(key, typeof update === 'function' ? update(values.get(key)) : update);
    }];
  },
  useNow(active, milliseconds) {
    if (active) needsClock = Math.max(100, Number(milliseconds) || 250);
    return Date.now();
  },
};

const GenUI = {
  copy(value) {
    if (userAction) send({ type: 'effect', action: 'copy', text: String(value).slice(0, 100000) });
  },
  issueNewTurn(value) {
    if (userAction) send({ type: 'effect', action: 'turn', text: typeof value === 'string' ? value : JSON.stringify(value) });
  },
};

function jsx(type, props, ...children) {
  return { type, props: props ?? {}, children: children.length ? children : props?.children ?? [] };
}

const __dil = { jsx, jsxs: jsx, Fragment };

function componentNames(model) {
  const declared = Array.isArray(model.requiredComponents) ? model.requiredComponents : [];
  const results = Object.values(model.appData?.opGenui?.componentResults ?? {});
  return [...new Set([...Object.keys(nativeComponents), ...declared, ...results.map(result => result?.componentName)]
    .filter(name => typeof name === 'string' && nativeNames.test(name) && name !== 'DIL' && name !== 'GenUI'))].sort();
}

function component(name) {
  if (Object.hasOwn(nativeComponents, name)) return nativeComponents[name];
  return props => jsx('native-widget', { ...props, __componentName: name });
}

function build(node, path, budget) {
  if (node == null || typeof node === 'boolean' || --budget.left < 0 || path.length > 200) return null;
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) {
    return { type: Fragment, props: {}, children: node.slice(0, 2000).map((child, i) => build(child, path + '.' + i, budget)) };
  }
  if (typeof node.type === 'function') return build(node.type({ ...node.props, children: node.children }), path + 'r', budget);
  if (typeof node.type !== 'string') return null;
  const props = {};
  for (const [key, value] of Object.entries(node.props ?? {})) {
    if (key === 'children') continue;
    if (typeof value === 'function') {
      if (/^on[A-Z]/.test(key)) {
        const id = path + ':' + key;
        handlers.set(id, value);
        props[key] = id;
      }
    } else {
      props[key] = value;
    }
  }
  const children = Array.isArray(node.children) ? node.children : [node.children];
  return { type: node.type, props, children: children.slice(0, 2000).map((child, i) => build(child, path + '.' + i, budget)) };
}

function render(ticket, requestId = stateVersion) {
  try {
    hook = 0;
    needsClock = 0;
    handlers = new Map();
    const tree = build(root, '0', { left: 12000 });
    if (pulse !== needsClock) {
      clearInterval(interval);
      pulse = needsClock;
      if (pulse) interval = setInterval(() => render(), pulse);
    }
    send({ type: 'tree', requestId, ticket, tree });
  } catch (error) {
    clearInterval(interval);
    pulse = 0;
    send({ type: 'error', requestId, ticket, message: error?.message ?? 'Erreur du programme' });
  }
}

self.addEventListener('message', ({ data }) => {
  if (data.type === 'load') {
    stateVersion = data.requestId;
    model = data.model;
    try {
      const names = componentNames(model);
      const signature = names.join(',');
      if (program !== model.code || boundComponents !== signature) {
        root = null;
        new Function('DIL', '__dil', 'GenUI', ...names, '"use strict";\n' + model.code)(
          DIL, __dil, GenUI, ...names.map(component),
        );
        program = model.code;
        boundComponents = signature;
      }
      render(data.ticket);
    } catch (error) {
      clearInterval(interval);
      pulse = 0;
      send({ type: 'error', requestId: stateVersion, ticket: data.ticket, message: error?.message ?? 'Programme incomplet' });
    }
  } else if (data.type === 'action' && data.requestId === stateVersion) {
    try {
      userAction = true;
      handlers.get(data.handler)?.(data.value);
    } catch (error) {
      send({ type: 'effect', action: 'error', text: error?.message ?? 'Action indisponible' });
    } finally {
      userAction = false;
    }
    render(data.ticket);
  }
});
