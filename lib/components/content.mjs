import {textView} from './text.mjs';

// Portable descriptions for the existing primitive renderer.
const node=(type,children,props={})=>({type,props,children});

export const contentViews={
  text:textView,
  table:widget=>node('table',[widget.columns,...widget.rows].map(row=>
    node('table-row',row.map(value=>node('table-cell',[value]))))),
  chart:widget=>node('chart',[],{label:widget.label,data:{chartType:'bar',xKey:'label',
    series:[{dataKey:'value',label:widget.label}],data:widget.points.map(([label,value])=>({label,value}))}}),
  math:({data})=>node('math',[],{value:data.formula,block:true}),
  list:({data})=>node('list',data.items.map(item=>node('list-item',[item])),{marker:'number'}),
  panel:({data:{title,badge,icon,body}})=>node('card',[
    node('row',[
      node('row',[node('icon',[],{name:icon}),node('title',[title])]),
      ...(badge.trim() ? [node('badge',[badge])] : []),
    ]),
    node('text',[body]),
  ]),
};
