import {chart} from '../player/widgets.mjs';

export function seriesChart(type,{label,points},plotSize) {
  return chart({chartType:type,xKey:'x',valueKey:'y',data:points,series:[{dataKey:'y',label}]},
    {showDataTable:false,plotSize:plotSize ?? {width:640,height:270}});
}
