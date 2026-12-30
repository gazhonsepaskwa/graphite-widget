import {agenda} from './components/agenda.mjs';
import {beforeAfter} from './components/before-after.mjs';
import {seriesChart} from './components/charts.mjs';
import {diagram} from './components/diagram.mjs';
import {html} from './components/html.mjs';
import {gallery,images} from './components/images.mjs';
import {metric} from './components/metric.mjs';
import {place,profile} from './components/people-and-places.mjs';
import {reservation} from './components/reservation.mjs';
import {stock} from './components/stock.mjs';
import {schedule} from './components/schedule.mjs';
import {timeline} from './components/timeline.mjs';

const widgets={
  agenda,beforeAfter,diagram,html,metric,place,profile,reservation,schedule,stock,timeline,
  line:(data,{plotSize})=>seriesChart('line',data,plotSize),
  pie:(data,{plotSize})=>seriesChart('pie',data,plotSize),
  scatter:(data,{plotSize})=>seriesChart('scatter',data,plotSize),
  image:(data,context)=>images('AsyncImage',data,context),
  gallery,
};

export function richWidget(type,data,local,refresh,plotSize) {
  if(!Object.hasOwn(widgets,type)) throw new Error('Unsupported rich widget '+type);
  return widgets[type](data,{
    refresh,
    plotSize,
    state(id,defaults) {
      if(!local.has(id)) local.set(id,defaults);
      return local.get(id);
    },
  });
}
