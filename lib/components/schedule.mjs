import {element} from '../player/widget-dom.mjs';

const day=86_400_000;

function dateAxis(first,last,dates,shortDates) {
  const axis=element('div','schedule-axis');
  const labels=element('div','schedule-dates');
  for(const time of first===last ? [first] : [first,last]) {
    const full=dates.format(time);
    const label=element('span','schedule-date');
    label.title=full;
    label.append(element('span','schedule-date-full',full),
      element('span','schedule-date-short',shortDates.format(time)));
    labels.append(label);
  }
  axis.append(labels);
  return axis;
}

export function fitSchedule(scroller) {
  const plan=scroller.firstElementChild;
  const {clientHeight,clientWidth}=scroller;
  if(!clientHeight || !clientWidth) return;
  const rem=parseFloat(getComputedStyle(scroller.ownerDocument.documentElement).fontSize);
  const rows=plan.lastElementChild.childElementCount;
  const canSplit=rows>1 && clientWidth>=25.5*rem;
  plan.removeAttribute('data-compact');
  plan.removeAttribute('data-columns');
  plan.style.removeProperty('--schedule-row-size');
  plan.toggleAttribute('data-shallow',clientHeight<11*rem);
  if(plan.offsetHeight>clientHeight && canSplit && clientWidth>=34*rem) {
    plan.setAttribute('data-columns','2');
  }
  if(plan.offsetHeight>clientHeight) {
    plan.setAttribute('data-compact','');
    plan.removeAttribute('data-columns');
    if(plan.offsetHeight>clientHeight && canSplit) plan.setAttribute('data-columns','2');
  }
  const visibleRows=plan.hasAttribute('data-columns') ? Math.ceil(rows/2) : rows;
  const available=clientHeight-plan.firstElementChild.offsetHeight-1;
  if(available>0 && visibleRows) {
    plan.style.setProperty('--schedule-row-size',Math.min(2.75*rem,available/visibleRows)+'px');
  }
}

export function schedule({title,activities}) {
  const rows=activities.map(({label,start,end})=>({label,start:Date.parse(start),end:Date.parse(end)}));
  const first=Math.min(...rows.map(row=>row.start));
  const last=Math.max(...rows.map(row=>row.end));
  const span=last-first+day;
  const locale=document.documentElement.lang || 'fr';
  const dates=new Intl.DateTimeFormat(locale,{
    day:'numeric',month:'short',year:'numeric',timeZone:'UTC',
  });
  const sameYear=new Date(first).getUTCFullYear()===new Date(last).getUTCFullYear();
  const shortDates=new Intl.DateTimeFormat(locale,{
    day:'2-digit',month:'2-digit',year:sameYear ? undefined : '2-digit',timeZone:'UTC',
  });
  const plan=element('div','period-schedule');
  plan.style.setProperty('--schedule-half-rows',Math.ceil(rows.length/2));
  const header=element('header','schedule-header');
  const heading=element('h3','schedule-title',title);
  heading.title=title;
  const axes=element('div','schedule-axes');
  axes.append(dateAxis(first,last,dates,shortDates),dateAxis(first,last,dates,shortDates));
  header.append(heading,axes);
  plan.append(header);
  const list=element('ul','schedule-rows');
  for(const {label,start,end} of rows) {
    const row=element('li','schedule-row');
    const caption=element('div','schedule-caption');
    const range=dates.formatRange(start,end);
    caption.title=label+' · '+range;
    const period=element('span','schedule-caption-range');
    period.append(element('span','schedule-date-full',range),
      element('span','schedule-date-short',shortDates.formatRange(start,end)));
    caption.append(element('strong','',label),period);
    const track=element('div','schedule-track');
    track.setAttribute('aria-hidden','true');
    const bar=element('div','schedule-bar');
    const offset=100*(start-first)/span;
    bar.style.marginInlineStart=`clamp(0px,${offset}%,calc(100% - 2px))`;
    bar.style.width=(100*(end-start+day)/span)+'%';
    track.append(bar);
    row.append(caption,track);
    list.append(row);
  }
  plan.append(list);
  const scroller=element('div','schedule-scroll');
  scroller.append(plan);
  return scroller;
}
