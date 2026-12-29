// SVG primitives produced by the model. Text is always a text node.
const geometry = {
  circle:['cx','cy','r'], ellipse:['cx','cy','rx','ry'], rect:['x','y','width','height'],
  line:['x1','y1','x2','y2'], polygon:['points'], polyline:['points'], path:['d'], text:['x','y','text'],
};
const positive = value=>Number.isFinite(value) && value>0 && value<=10000;
const coordinate = value=>Number.isFinite(value) && Math.abs(value)<=10000;
function validField(key,value) {
  switch(key) {
    case 'fill': case 'stroke': return typeof value==='string' && /^(?:none|transparent|currentColor|[a-z]{3,16}|#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8}))$/i.test(value);
    case 'points': {
      if(typeof value!=='string' || value.length>4000) return false;
      const coords=value.trim().split(/[ ,]+/);
      return coords.length>=4 && coords.length%2===0 && coords.every(s=>s && coordinate(Number(s)));
    }
    case 'd': return typeof value==='string' && value.length<=4000 && /^\s*[Mm][MmLlHhVvCcSsQqTtAaZz0-9eE+.,\s-]+$/.test(value);
    case 'text': return typeof value==='string' && value.length>0 && value.length<=300;
    case 'opacity': return Number.isFinite(value) && value>=0 && value<=1;
    case 'textAnchor': return ['start','middle','end'].includes(value);
    case 'r': case 'width': case 'height': case 'fontSize': return positive(value);
    case 'rx': case 'ry': case 'strokeWidth': return coordinate(value) && value>=0;
    default: return coordinate(value);
  }
}
function validShape(shape) {
  if(!shape || !Object.hasOwn(geometry,shape.type)) return false;
  const required=geometry[shape.type];
  const allowed=[...required,'fill','stroke','strokeWidth','opacity'];
  if(shape.type==='text') allowed.push('fontSize','textAnchor');
  if(shape.type==='rect') allowed.push('rx','ry');
  if(shape.type==='polygon' && typeof shape.points==='string' && shape.points.trim().split(/[ ,]+/).length<6) return false;
  return required.every(key=>Object.hasOwn(shape,key)) &&
    Object.entries(shape).every(([key,value])=>key==='type' || (allowed.includes(key) && validField(key,value)));
}
export function validDrawing(data) {
  if(!data || typeof data.label!=='string' || !data.label.trim()) return false;
  // Existing local captures can still replay the original orbital diagram.
  if(Object.keys(data).length===2 && positive(data.radius)) return true;
  return Object.keys(data).every(k=>['label','width','height','shapes'].includes(k)) &&
    positive(data.width) && positive(data.height) && Array.isArray(data.shapes) &&
    data.shapes.length>0 && data.shapes.length<=100 && data.shapes.every(validShape);
}
export function drawingView(data) {
  const {label,width=200,height=140,radius}=data;
  const shapes=data.shapes ?? [
    {type:'ellipse',cx:100,cy:70,rx:radius,ry:24,fill:'none',stroke:'#306c65'},
    {type:'circle',cx:100,cy:70,r:12,fill:'#f0ae44'},
    {type:'circle',cx:100+radius,cy:70,r:6,fill:'#306c65'},
    {type:'text',x:80,y:125,text:label,fill:'#294941'},
  ];
  return {type:'svg',props:{viewBox:'0 0 '+width+' '+height,role:'img','aria-label':label},
    children:shapes.map(({type,text,...props})=>({type,props,children:type==='text'?[text]:[]}))};
}
