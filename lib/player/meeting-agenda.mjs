import {element} from './widget-dom.mjs';

const styles=`
:host{display:block;height:100%;overflow:auto;overflow-anchor:none;font:1rem/1.5 system-ui;color:var(--ink, #f7f7f7)}
.agenda-title{font-size:clamp(1.35rem,2vw,1.8rem);margin:.3rem 0 .8rem}
.agenda-items{list-style:none;padding:0;margin:0}
.agenda-items li{display:flex;align-items:baseline;justify-content:space-between;gap:1rem;padding:.7rem .8rem;border-bottom:1px solid var(--line, #454545)}
.agenda-items li[aria-current]{flex-wrap:wrap;row-gap:.25rem;background:var(--light, #32423c);box-shadow:inset .25rem 0 var(--accent, #79ddbb)}
.agenda-items li[aria-current] > .agenda-topic{flex:1 1 min(20rem,100%);min-width:0}
.agenda-items li[aria-current] :is(.agenda-topic,.agenda-countdown){color:var(--accent, #79ddbb)}
.agenda-topic{font-size:clamp(1.2rem,2vw,1.6rem);font-weight:600;overflow-wrap:anywhere}
.agenda-status{display:block;color:var(--muted, #bcbcbc);font-size:1rem;font-weight:450}
.agenda-duration{white-space:nowrap;font-size:1.15rem;font-variant-numeric:tabular-nums}
.agenda-elapsed{margin:0 0 .7rem;color:var(--muted, #bcbcbc);font-variant-numeric:tabular-nums}
.agenda-countdown{flex:none;margin-inline-start:auto;white-space:nowrap;font-size:clamp(1.5rem,3vw,2.1rem);font-weight:650;font-variant-numeric:tabular-nums}
`;

function clockText(seconds) {
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
}

function firstTopic(items) {
  const current=items.findIndex(item=>item.status==='current');
  return current<0 ? items.findIndex(item=>item.status!=='done') : current;
}

function position(items,first,started,now) {
  for(let index=first;index>=0 && index<items.length;index++) {
    if(items[index].status==='done') continue;
    const end=items[index].minutes===undefined ? Infinity : started+items[index].minutes*60_000;
    if(now<end) return {index,started,end};
    started=end;
  }
  return {index:-1,started,end:started};
}

class MeetingAgenda extends HTMLElement {
  static observedAttributes=['data-agenda'];
  constructor() {
    super();
    const root=this.attachShadow({mode:'open'});
    this.titleNode=element('h3','agenda-title');
    this.elapsed=element('p','agenda-elapsed');
    this.elapsed.setAttribute('role','timer');
    this.list=element('ol','agenda-items');
    root.append(element('style','',styles),this.titleNode,this.elapsed,this.list);
    this.resizeObserver=new ResizeObserver(()=>this.followCurrent());
  }

  connectedCallback() {
    this.created ??= Date.now();
    this.started ??= this.created;
    this.update();
    this.resizeObserver.observe(this);
  }

  disconnectedCallback() {
    clearTimeout(this.timer);
    this.resizeObserver.disconnect();
  }

  attributeChangedCallback() {
    if(this.isConnected) this.update();
  }

  update() {
    const data=JSON.parse(this.getAttribute('data-agenda'));
    if(!data) return;
    const now=Date.now();
    const first=firstTopic(data.items);
    if(this.items && first!==this.first && data.items[first]?.topic!==this.items[this.first]?.topic) {
      const previous=position(this.items,this.first,this.started,now);
      this.started=previous.index>=0 && this.items[previous.index].topic===data.items[first]?.topic ? previous.started : now;
    }
    this.first=first;
    this.items=data.items;
    this.titleNode.textContent=data.title;
    this.active=undefined;
    this.tick();
  }

  tick() {
    clearTimeout(this.timer);
    const now=Date.now();
    const {index,end}=position(this.items,this.first,this.started,now);
    const changed=this.active!==index;
    if(changed) {
      this.active=index;
      this.drawTopics(index,end);
    }
    const finished=index<0;
    const seconds=Math.floor(Math.max(0,(finished ? end : now)-this.created)/1000);
    this.elapsed.textContent=(finished?'Réunion terminée · ':'Temps écoulé · ')+clockText(seconds);
    if(this.countdown) this.countdown.textContent=clockText(Math.ceil((end-now)/1000));
    if(changed) this.followCurrent();
    if(!finished) this.timer=setTimeout(()=>this.tick(),Math.min(1000,end-now));
  }

  followCurrent() {
    const row=this.list.children[this.active];
    if(!row) {
      this.list.style.paddingBlockEnd='';
      return;
    }
    const viewportHeight=this.clientHeight;
    if(!viewportHeight) return;
    const halfHeight=viewportHeight/2;
    const {top,height}=row.getBoundingClientRect();
    const rowMiddle=top+height/2;
    const viewportTop=this.getBoundingClientRect().top+this.clientTop;
    const target=Math.max(0,this.scrollTop+rowMiddle-viewportTop-halfHeight);
    // Give the final topics enough room below them to reach the middle as well.
    const remaining=this.list.lastElementChild.getBoundingClientRect().bottom-rowMiddle;
    const padding=target>0 ? Math.max(0,Math.ceil(halfHeight-remaining)) : 0;
    this.list.style.paddingBlockEnd=padding ? `${padding}px` : '';
    // An agenda with no fixed height grows to fit its contents and has no viewport to scroll.
    if(this.clientHeight!==viewportHeight) {
      this.list.style.paddingBlockEnd='';
      return;
    }
    if(Math.abs(target-this.scrollTop)>1) {
      const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
      this.scrollTo({top:target,behavior:reducedMotion?'auto':'smooth'});
    }
  }

  drawTopics(current,end) {
    this.countdown=null;
    this.list.replaceChildren(...this.items.map((item,index)=>{
      const row=element('li');
      const topic=element('div','agenda-topic',item.topic);
      const done=item.status==='done' || current<0 || index<current;
      const active=index===current;
      topic.append(element('span','agenda-status',active?'En cours':done?'Terminé':'À venir'));
      row.append(topic);
      if(active) row.setAttribute('aria-current','step');
      if(active && Number.isFinite(end)) {
        this.countdown=element('span','agenda-countdown');
        this.countdown.setAttribute('role','timer');
        this.countdown.setAttribute('aria-label','Temps restant');
        row.append(this.countdown);
      } else if(item.minutes!==undefined) {
        const inSeconds=item.minutes<1;
        const duration=inSeconds ? item.minutes*60 : item.minutes;
        const formatted=duration.toLocaleString(document.documentElement.lang || undefined);
        row.append(element('span','agenda-duration',formatted+(inSeconds?' s':' min')));
      }
      return row;
    }));
  }
}

customElements.define('meeting-agenda',MeetingAgenda);
