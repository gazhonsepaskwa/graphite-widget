import '../player/meeting-agenda.mjs';
import {element} from '../player/widget-dom.mjs';

export function agenda(data) {
  const widget=element('meeting-agenda','agenda');
  widget.setAttribute('data-agenda',JSON.stringify(data));
  return widget;
}
