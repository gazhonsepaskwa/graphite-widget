import {nativeWidget} from './native.mjs';

export function stock({name,price,periods},context) {
  const ranges=periods.map(({label,values})=>[label,{chart:{
    data:values.map((close,timestamp)=>({close,timestamp})),series:[{dataKey:'close'}],
    xAxis:{ticks:values.map((_,timestamp)=>timestamp)},
  }}]);
  return nativeWidget('StockQuoteWidget',{asset_display_name:name,current_price_text:price,
    timeframe_configs:Object.fromEntries(ranges)},{...context,showDataTable:false,
    plotSize:context.plotSize ?? {width:640,height:270}},'native-stock');
}
