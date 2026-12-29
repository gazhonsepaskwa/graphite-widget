import {element} from '../player/widget-dom.mjs';

const day=86_400_000;

export function schedule({title,activities}) {
  const rows=activities.map(({label,start,end})=>({label,start:Date.parse(start),end:Date.parse(end)}));
  const first=Math.min(...rows.map(row=>row.start));
  const last=Math.max(...rows.map(row=>row.end));
  const span=last-first+day;
  const dates=new Intl.DateTimeFormat(document.documentElement.lang || 'fr',{
    day:'numeric',month:'short',year:'numeric',timeZone:'UTC',
  });
  const wrapper=element('div','period-schedule');
  wrapper.append(element('h3','schedule-title',title));
  const axis=element('div','schedule-axis');
  axis.append(element('span','',dates.format(first)));
  if(first!==last) axis.append(element('span','',dates.format(last)));
  wrapper.append(axis);
  const list=element('ul','schedule-rows');
  for(const {label,start,end} of rows) {
    const row=element('li','schedule-row');
    const caption=element('div','schedule-caption');
    caption.append(element('strong','',label),element('span','',dates.formatRange(start,end)));
    const track=element('div','schedule-track');
    track.setAttribute('aria-hidden','true');
    const bar=element('div','schedule-bar');
    bar.style.marginInlineStart=(100*(start-first)/span)+'%';
    bar.style.width=(100*(end-start+day)/span)+'%';
    track.append(bar);
    row.append(caption,track);
    list.append(row);
  }
  wrapper.append(list);
  return wrapper;
}
