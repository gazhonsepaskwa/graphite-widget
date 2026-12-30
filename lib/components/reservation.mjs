import {nativeWidget} from './native.mjs';
import {element} from '../player/widget-dom.mjs';

export function reservation({name,day,times},context) {
  const slots=times.map(formatted_time=>({formatted_time}));
  const availability=nativeWidget('RestaurantAvailabilityWidget',{reservation_identity:{name},
    groups:[{group_key:'day',request_date_label:day,time_slots:slots}]},context);
  const buttons=availability.querySelector('.reservation-times');
  for(const button of buttons.children) {
    const label=button.textContent;
    button.title=label;
    button.replaceChildren(element('span','',label));
  }

  const header=element('header','reservation-heading');
  for(const [tag,className,label] of [['strong','reservation-name',name],['span','reservation-day',day]]) {
    if(!label.trim()) continue;
    const text=element(tag,className,label);
    text.title=label;
    header.append(text);
  }
  const card=element('div','responsive-reservation');
  const scroller=element('div','reservation-scroll');
  scroller.append(buttons);
  card.append(header,scroller);
  return card;
}
