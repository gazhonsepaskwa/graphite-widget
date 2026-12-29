import {element} from '../player/widget-dom.mjs';

function timelineDate(date) {
  const format={timeZone:'UTC',year:'numeric'};
  if(date.length>=7) format.month='short';
  if(date.length===10) format.day='numeric';
  const time=element('time','',new Intl.DateTimeFormat(document.documentElement.lang || undefined,format).format(new Date(date)));
  time.dateTime=date;
  return time;
}

export function timeline(d) {
  const wrapper=element('div','timeline');
  const events=element('ol','timeline-events');
  for(const event of [...d.events].sort((a,b)=>a.date.localeCompare(b.date))) {
    const row=element('li');
    const dates=element('div','timeline-date');
    dates.append(timelineDate(event.date));
    if(event.end) dates.append(' – ',timelineDate(event.end));
    if(event.current) {
      row.setAttribute('aria-current','step');
      dates.append(element('span','timeline-status','En cours'));
    }
    row.append(dates,element('strong','timeline-label',event.label));
    events.append(row);
  }
  wrapper.append(element('h3','timeline-title',d.title),events);
  return wrapper;
}
