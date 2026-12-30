import {validWidget} from '../catalog.mjs';
import {widgetView} from '../renderer.mjs';
import {richWidget} from '../rich-host.mjs';
import {chart,element} from '../player/widgets.mjs';
import {MessageRenderer,renderPrimitive,reconcile} from '../player/render.mjs';
import {fitDisplayMath} from '../player/math.mjs';
import {syncCaptionedImage,syncGalleryImages} from './images.mjs';
import {fitSchedule} from './schedule.mjs';
import {fitTextContent} from './text.mjs';

function fitList(scroller) {
  const {clientHeight,firstElementChild:list}=scroller;
  if(!clientHeight) return;
  list.removeAttribute('data-columns');
  list.toggleAttribute('data-compact',false);
  if(list.offsetHeight<=clientHeight) return;

  list.setAttribute('data-compact','');
  const singleColumnHeight=list.offsetHeight;
  if(singleColumnHeight<=clientHeight) return;

  list.setAttribute('data-columns','');
  if(list.offsetHeight>=singleColumnHeight) list.removeAttribute('data-columns');
}

class GraphiteScroll extends HTMLElement {
  connectedCallback() {
    const scroller=this.firstElementChild;
    this.scrollListener=new AbortController();
    scroller.addEventListener('scroll',()=>this.updateEdges(),{passive:true,signal:this.scrollListener.signal});
    this.resizeObserver=new ResizeObserver(()=>this.refresh());
    this.resizeObserver.observe(scroller);
    if(!scroller.classList.contains('schedule-scroll')) this.resizeObserver.observe(scroller.firstElementChild);
    this.refresh();
  }

  disconnectedCallback() {
    this.scrollListener?.abort();
    this.resizeObserver?.disconnect();
  }

  refresh() {
    const scroller=this.firstElementChild;
    if(this.isConnected) {
      if(scroller.classList.contains('schedule-scroll')) fitSchedule(scroller);
      if(scroller.matches('.text-scroll,.panel-scroll')) fitTextContent(scroller);
      if(scroller.classList.contains('list-scroll')) fitList(scroller);
      if(scroller.classList.contains('math-scroll')) fitDisplayMath(scroller);
    }
    this.updateEdges();
  }

  updateEdges() {
    const {scrollLeft,scrollTop,scrollWidth,scrollHeight,clientWidth,clientHeight}=this.firstElementChild;
    const offset=Math.abs(scrollLeft);
    this.toggleAttribute('data-scroll-start',offset>1);
    this.toggleAttribute('data-scroll-end',scrollWidth-clientWidth-offset>1);
    this.toggleAttribute('data-scroll-top',scrollTop>1);
    this.toggleAttribute('data-scroll-bottom',scrollHeight-clientHeight-scrollTop>1);
  }
}

customElements.define('graphite-scroll',GraphiteScroll);

function scrollableWidget(scroller,classes,label) {
  const frame=element('graphite-scroll','widget-scroll-frame '+classes);
  scroller.classList.add('widget-scroll');
  scroller.tabIndex=0;
  scroller.setAttribute('role','region');
  scroller.setAttribute('aria-label',label);
  frame.append(scroller);
  return frame;
}

function scrollableTable(scroller) {
  scroller.classList.replace('gen-table-wrap','table-scroll');
  return scrollableWidget(scroller,'gen-table-wrap','Tableau défilant');
}

function scrollableContent(content,kind,label) {
  const scroller=element('div',kind+'-scroll');
  scroller.append(content);
  return scrollableWidget(scroller,kind+'-scroll-frame',label);
}

// Each mounted instance owns its DOM and selection state. A local interaction
// redraws the latest view even after the response stream has closed.
function createView(initial,{media,onEffect=()=>{}}={}) {
  const root=element('section','rendered graphite-widget');
  if(initial.type==='svg') root.classList.add('vector-widget');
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
    let next=view.type==='rich' ? richWidget(view.props.kind,view.props.data,local,refresh,plotSize) :
      view.type==='chart' ? chart(view.props.data,{showDataTable:false,plotSize:plotSize ?? {width:640,height:270}}) : renderPrimitive(view,{});
    if(view.type==='table') next=scrollableTable(next);
    if(view.type==='text') next=scrollableContent(next,'text','Texte');
    if(view.type==='list') next=scrollableContent(next,'list','Liste ordonnée');
    if(view.type==='math') next=scrollableContent(next,'math','Formule mathématique');
    if(view.type==='card') next=scrollableContent(next,'panel','Panneau');
    if(view.type==='rich' && view.props.kind==='schedule') {
      next=scrollableWidget(next,'schedule-scroll-frame','Planning défilant · '+view.props.data.title);
    }
    if(view.type==='rich' && view.props.kind==='place') {
      next=scrollableContent(next,'place','Informations sur le lieu');
    }
    if(view.type==='rich' && view.props.kind==='reservation') {
      next.append(scrollableWidget(next.lastElementChild,'reservation-scroll-frame','Créneaux de réservation'));
    }
    if(root.firstChild) reconcile(root.firstChild,next);
    else root.append(next);
    const mounted=root.firstElementChild;
    const scrollFrame=mounted?.localName==='graphite-scroll' ? mounted : mounted?.querySelector(':scope > graphite-scroll');
    scrollFrame?.refresh();
    if(view.type==='rich' && view.props.kind==='image') syncCaptionedImage(root.firstChild);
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
