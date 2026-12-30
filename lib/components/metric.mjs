import {element} from '../player/widget-dom.mjs';

export function metric(d) {
  const metric=element('div','metric');
  const reading=element('p','metric-reading');
  const formatted=new Intl.NumberFormat(document.documentElement.lang || undefined,{maximumSignificantDigits:21})
    .format(d.value).replace('-','−');
  const value=element('strong','metric-value',formatted);
  value.style.setProperty('--metric-value-length',[...formatted].length);
  reading.append(value);
  if(d.unit) reading.append(' ',element('span','metric-unit',d.unit));
  metric.append(element('p','metric-label',d.label),reading);
  if(d.comparison) metric.append(element('p','metric-comparison',d.comparison));
  return metric;
}
