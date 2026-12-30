import {validWidget} from '../catalog.mjs';
import {widgetView} from '../renderer.mjs';
import {richWidget} from '../rich-host.mjs';
import {chart,element} from '../player/widgets.mjs';
import {MessageRenderer,renderPrimitive,reconcile} from '../player/render.mjs';
import {syncGalleryImages} from './images.mjs';

// Each mounted instance owns its DOM and selection state. A local interaction
// redraws the latest view even after the response stream has closed.
function createView(initial,{media,onEffect=()=>{}}={}) {
  const root=element('section','rendered graphite-widget');
  const local=new Map();
  let view,archive,plotSize,plotObserver;
  function refresh() {
    if(view.type==='archive') {
      archive ??= new MessageRenderer(root,onEffect,()=>{},{media});
      const {message}=view.props;
      archive.widgetsOnly=Boolean(message.ui && !message.ui.code);
      archive.update(message,false);
      return;
    }
    const next=view.type==='rich' ? richWidget(view.props.kind,view.props.data,local,refresh,plotSize) :
      view.type==='chart' ? chart(view.props.data,{showDataTable:false,plotSize:plotSize ?? {width:640,height:270}}) : renderPrimitive(view,{});
    if(root.firstChild) reconcile(root.firstChild,next);
    else root.append(next);
    if(view.type==='rich' && view.props.kind==='gallery') syncGalleryImages(root.firstChild);
    if(view.type==='rich' && view.props.kind==='metric') root.firstChild.fit();
  }
  function update(next) {
    view=next;
    refresh();
  }
  function dispose() {
    archive?.dispose();
    plotObserver?.disconnect();
    local.clear();
    root.remove();
  }
  try {
    update(initial);
    const plot=root.querySelector(':scope > .responsive-chart > .chart-plot');
    if(plot) {
      plotObserver=new ResizeObserver(([{contentRect:{width,height}}])=>{
        if(!width || !height || width===plotSize?.width && height===plotSize.height) return;
        plotSize={width,height};
        refresh();
      });
      plotObserver.observe(plot);
    }
  } catch(error) {dispose();throw error;}
  return {element:root,update,dispose};
}

// Create a widget from JSON; the caller places its element in the page.
export function createWidget(record) {
  if(!validWidget(record)) throw new Error('Invalid widget');
  const type=record.type;
  const instance=createView(widgetView(structuredClone(record)));
  return {
    element:instance.element,
    update(next) {
      if(next?.type!==type || !validWidget(next)) throw new Error('Invalid widget update');
      instance.update(widgetView(structuredClone(next)));
    },
    dispose:instance.dispose,
  };
}

export function mountWidget(parent,record) {
  const instance=createWidget(record);
  parent.append(instance.element);
  return instance;
}
