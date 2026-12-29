import {validDrawing} from './vector.mjs';
import {externalUrl} from './player/widget-dom.mjs';

export const sampleImages = {
  profile:'https://raw.githubusercontent.com/matplotlib/matplotlib/main/lib/matplotlib/mpl-data/sample_data/grace_hopper.jpg',
  astronaut:'https://raw.githubusercontent.com/scikit-image/scikit-image/v0.24.0/skimage/data/astronaut.png',
  rocket:'https://raw.githubusercontent.com/scikit-image/scikit-image/v0.24.0/skimage/data/rocket.jpg',
};

// The examples double as a compact schema for the model. Arrays contain at least one typed entry.
export const catalog = [
  ['beforeAfter','Comparaison avant/après',{title:'Glacier Muir, Alaska',
    before:{date:'1941',caption:'La glace occupe la vallée.',url:'https://d9-wret.s3.us-west-2.amazonaws.com/assets/palladium/production/s3fs-public/styles/full_width/public/media/images/muir1950.jpg?itok=Tol-8fKp'},
    after:{date:'2004',caption:'Le fjord apparaît au premier plan.',url:'https://d9-wret.s3.us-west-2.amazonaws.com/assets/palladium/production/s3fs-public/styles/full_width/public/media/images/muir2004.jpg?itok=4GC_H4dN'},
  },'.comparison-pair img'],
  ['schedule','Planning par périodes',{title:'Refonte du site',activities:[
    {label:'Design',start:'2027-03-01',end:'2027-03-07'},
    {label:'Développement',start:'2027-03-05',end:'2027-03-15'},
    {label:'Tests',start:'2027-03-12',end:'2027-03-18'},
  ]},'.schedule-bar'],
  ['agenda','Agenda de réunion',{title:'Réunion de lancement',items:[
    {topic:'Tour de table',minutes:5,status:'done'},
    {topic:'Budget',minutes:15,status:'current'},
    {topic:'Prochaines actions',minutes:10,status:'upcoming'},
  ]},'.agenda li'],
  ['metric','Chiffre clé',{label:'Tickets ouverts',value:24,unit:'tickets',comparison:'8 de moins qu’hier'},'.metric-value'],
  ['timeline','Frise chronologique',{title:'Lancement de l’atelier',events:[
    {date:'2027-03-02',label:'Cadrage'},
    {date:'2027-03-08',end:'2027-03-12',label:'Essais',current:true},
    {date:'2027-03-18',label:'Ouverture'},
  ]},'.timeline li'],
  ['line','Courbe',{label:'Température (°C)',points:[{x:8,y:12},{x:12,y:18},{x:18,y:15}]},'svg.chart'],
  ['pie','Diagramme en secteurs',{label:'Répartition',points:[{x:'Train',y:55},{x:'Vélo',y:30},{x:'Marche',y:15}]},'.chart-sector'],
  ['scatter','Nuage de points',{label:'Distance selon la durée',points:[{x:2,y:5},{x:4,y:12},{x:6,y:15}]},'svg.chart circle'],
  ['stock','Cours fictif avec périodes',{name:'Atelier SA',price:'12 €',periods:[{label:'Jour',values:[10,11,12]},{label:'Semaine',values:[9,13,12]}]},'.stock-ranges button'],
  ['reservation','Créneaux de restaurant',{name:'La Verrière',day:'Vendredi',times:['18:30','19:15','20:00']},'.reservation-times button'],
  ['place','Informations sur un lieu',{rating:'4,7/5',reviews:'36 avis fictifs',tags:['Terrasse','Accès vélo']},'.places-metadata'],
  ['profile','Fiche de profil',{name:'Grace Hopper',role:'Informaticienne',bio:'Pionnière de la programmation.',photo:sampleImages.profile},'.profile-header'],
  ['image','Image légendée',{images:[{url:sampleImages.astronaut,caption:'Portrait d’une astronaute'}]},'figure img'],
  ['gallery','Galerie d’images',{images:[{url:sampleImages.astronaut,caption:'Portrait d’une astronaute'},{url:sampleImages.rocket,caption:'Décollage d’une fusée'}]},'.gallery-mosaic img'],
  ['diagram','Diagramme Mermaid',{source:'flowchart LR\n  A[Demande] --> B{Validation}\n  B -->|Oui| C[Livraison]\n  B -->|Non| A'},'iframe.mermaid-preview'],
  ['html','HTML, CSS et JavaScript',{
    html:`<style>body{padding:1rem}label{display:grid;gap:.45rem;font-weight:600}input{width:100%}#swatch{height:4rem;margin:.75rem 0;border-radius:.5rem;background:hsl(180 65% 45%)}output{font-variant-numeric:tabular-nums}</style>
<label>Teinte<input id="hue" type="range" min="0" max="360" value="180"></label><div id="swatch"></div><output id="value">180°</output>
<script>const hue=document.querySelector('#hue');hue.oninput=()=>{document.querySelector('#swatch').style.background='hsl('+hue.value+' 65% 45%)';document.querySelector('#value').textContent=hue.value+'°'}</script>`,
  },'iframe.app-block'],
  ['math','Formule composée',{formula:'A = \\pi r^2'},'.katex'],
  ['list','Liste ordonnée',{items:['Préparer','Mesurer','Comparer']},'ol li'],
  ['vector','Dessin vectoriel',{label:'Voilier sur la mer',width:320,height:180,shapes:[
    {type:'rect',x:0,y:0,width:320,height:180,fill:'#141414'},
    {type:'circle',cx:258,cy:37,r:18,fill:'#79ddbb'},
    {type:'rect',x:0,y:132,width:320,height:48,fill:'#454545'},
    {type:'polygon',points:'82,119 216,119 190,140 106,140',fill:'#676767'},
    {type:'line',x1:149,y1:30,x2:149,y2:119,stroke:'#bcbcbc',strokeWidth:4},
    {type:'polygon',points:'144,35 144,111 86,111',fill:'#fff'},
    {type:'polygon',points:'155,51 155,111 198,111',fill:'#79ddbb'},
  ]},'svg.simulation-svg'],
  ['panel','Panneau composé',{title:'Collecte du matin',badge:'En cours',icon:'Package',body:'Deux colis à préparer.'},'.gen-card'],
];
export const definitions = new Map(catalog.map(([type,title,example,selector])=>[type,{title,example,selector}]));
function matches(value,example) {
  if (Array.isArray(example)) return Array.isArray(value) && value.length > 0 && value.length <= 100 && value.every(v=>matches(v,example[0]));
  if (typeof example === 'object') return value && typeof value === 'object' &&
    Object.keys(value).length === Object.keys(example).length && Object.keys(example).every(k=>Object.hasOwn(value,k) && matches(value[k],example[k]));
  if (typeof example === 'number') return Number.isFinite(value);
  return typeof value === typeof example;
}
function validTimelineDate(date) {
  if(typeof date!=='string' || !/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(date)) return false;
  const parsed=new Date(date);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().startsWith(date);
}
export function accepts(type,data) {
  if(type==='beforeAfter') {
    if(!data || typeof data.title!=='string' || !data.title.trim() || !data.before ||
      !Object.keys(data).every(key=>['title','before','after'].includes(key))) return false;
    const example=definitions.get(type).example.before;
    return [data.before,...(data.after===undefined ? [] : [data.after])].every(photo=>
      matches(photo,example) && photo.caption.trim() && validTimelineDate(photo.date) && externalUrl(photo.url)) &&
      (!data.after || externalUrl(data.before.url)!==externalUrl(data.after.url) && data.before.date<=data.after.date.padEnd(10,'9'));
  }
  if(type==='agenda') {
    if(!data || typeof data.title!=='string' || !data.title.trim() || Object.keys(data).length!==2 ||
      !Array.isArray(data.items) || !data.items.length || data.items.length>100) return false;
    return data.items.every(item=>item && typeof item.topic==='string' && item.topic.trim() &&
      (item.minutes===undefined || Number.isFinite(item.minutes) && item.minutes>0) &&
      (item.status===undefined || ['done','current','upcoming'].includes(item.status)) &&
      Object.keys(item).every(key=>['topic','minutes','status'].includes(key))) &&
      data.items.filter(item=>item.status==='current').length<=1;
  }
  if(type==='timeline') {
    if(!data || typeof data.title!=='string' || !data.title.trim() ||
      Object.keys(data).length!==2 || !Array.isArray(data.events) || !data.events.length || data.events.length>100) return false;
    return data.events.every(e=>e && typeof e.label==='string' && e.label.trim() && validTimelineDate(e.date) &&
      (e.end===undefined || validTimelineDate(e.end) && e.end.padEnd(10,'9')>=e.date) &&
      (e.current===undefined || typeof e.current==='boolean') &&
      Object.keys(e).every(k=>['date','end','label','current'].includes(k)));
  }
  if(type==='diagram' && data && Object.hasOwn(data,'stages'))
    return matches(data,{stages:['']});
  if(type==='vector') return validDrawing(data);
  const definition = definitions.get(type);
  if (type === 'metric' && data && typeof data === 'object')
    return matches({unit:'',comparison:'',...data},definition.example) && Boolean(data.label.trim());
  if (type === 'profile' && data && typeof data === 'object' && !Array.isArray(data)) {
    const {photo,...fields}=data;
    if (!matches({...fields,photo:''},definition.example)) return false;
    return photo === undefined || Boolean(externalUrl(photo));
  }
  if (type === 'html' && data && typeof data === 'object' && !Array.isArray(data)) {
    const {title,...fields}=data;
    return matches(fields,definition.example) && Boolean(fields.html.trim()) &&
      (title===undefined || typeof title==='string' && Boolean(title.trim()));
  }
  if (!definition || !matches(data,definition.example)) return false;
  if (type === 'schedule') return Boolean(data.title.trim()) && data.activities.every(({label,start,end})=>
    label.trim() && start.length===10 && end.length===10 && validTimelineDate(start) && validTimelineDate(end) && start<=end);
  if (type === 'diagram') return Boolean(data.source.trim()) && data.source.length <= 50000;
  if (type === 'gallery' || type === 'image') return data.images.every(i=>Boolean(externalUrl(i.url)));
  if (type === 'pie') return data.points.every(p=>p.y>=0) && data.points.some(p=>p.y>0);
  return true;
}

const cell=value=>typeof value==='string' || Number.isFinite(value);
export function validWidget(widget) {
  switch(widget?.type) {
    case 'text': return typeof widget.text==='string' && widget.text.length>0;
    case 'chart': return typeof widget.label==='string' && Array.isArray(widget.points) && widget.points.length>0 &&
      widget.points.every(p=>Array.isArray(p) && p.length===2 && cell(p[0]) && Number.isFinite(p[1]));
    case 'table': return Array.isArray(widget.columns) && widget.columns.length>0 && widget.columns.every(value=>typeof value==='string') &&
      Array.isArray(widget.rows) && widget.rows.every(row=>Array.isArray(row) && row.length===widget.columns.length && row.every(cell));
    default: return Boolean(widget && accepts(widget.type,widget.data));
  }
}
