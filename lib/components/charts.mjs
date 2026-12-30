import {chart} from '../player/widgets.mjs';

export function seriesChart(type,{label,points},plotSize) {
  return chart({chartType:type,xKey:'x',valueKey:'y',data:points,series:[{dataKey:'y',label}]},
    {showDataTable:false,plotSize:type==='line' ? plotSize ?? {width:640,height:270} : undefined});
}
