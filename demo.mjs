import { createWidget } from './lib/graphite-widgets.mjs';
import { examples } from './examples.mjs';

const navigation = document.querySelector('#categories');
const main = document.querySelector('#examples');

// create widget category
for (const { id, label, widgets } of examples) {
  const section = document.createElement('section');
  section.id = id;
  section.className = 'demo-group';

  const title = document.createElement('h2');
  title.textContent = label;
  section.setAttribute('aria-labelledby', id + '-title');
  title.id = id + '-title';

  const link = document.createElement('a');
  link.href = '#' + id;
  link.textContent = label;
  navigation.append(link);

  const grid = document.createElement('div');
  grid.className = 'demo-grid';
  section.append(title, grid);
  main.append(section);

  // create each widget
  for (const [name, record] of widgets) {
    const example = document.createElement('article');
    example.id = 'widget-' + record.type;
    const caption = document.createElement('h3');
    caption.textContent = name;
    example.append(caption);
    grid.append(example);
    const widget = createWidget(record);
    example.append(widget.element);
  }
}

if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
