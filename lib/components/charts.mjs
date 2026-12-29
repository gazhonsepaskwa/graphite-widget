import {chart} from '../player/widgets.mjs';

export function seriesChart(type,{label,points}) {
  return chart({chartType:type,xKey:'x',valueKey:'y',data:points,series:[{dataKey:'y',label}]},
    {showDataTable:false});
}
