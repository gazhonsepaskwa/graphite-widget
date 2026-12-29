import {drawingView} from './vector.mjs';
import {definitions} from './catalog.mjs';
import {contentViews} from './components/content.mjs';

const views={...contentViews,
  vector:widget=>drawingView(widget.data),
  archive:widget=>({type:'archive',props:{message:widget.message},children:[]}),
};

export function widgetView(widget) {
  if(Object.hasOwn(views,widget.type)) return views[widget.type](widget);
  if(!definitions.has(widget.type)) throw new Error('Unsupported render type');
  return {type:'rich',props:{kind:widget.type,data:widget.data},children:[]};
}

export function render(runtime,id,host) {
  const widget=runtime.widgets.get(id);
  if(widget) host.update(id,widgetView(widget));
  else host.remove(id);
}
