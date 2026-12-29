const container=document.querySelector('#diagram');
const status=document.querySelector('[role=status]');
let revision=0;
let imageUrl;
const palette=getComputedStyle(document.documentElement);
const tone=name=>palette.getPropertyValue('--graphite-'+name).trim();
const categoryColors=['mint','apricot','lilac','sky','rose','lime'].map(tone);
const flowchartColors=categoryColors.map((color,index)=>`
  .nodes > .node:nth-child(${categoryColors.length}n+${index+1}) > .label-container {
    fill: color-mix(in srgb, ${color} 20%, ${tone('bg')});
    stroke: ${color};
  }
`).join('');
const categoricalTheme={};
for(let index=0;index<12;index++) {
  const color=categoryColors[index%categoryColors.length];
  categoricalTheme['cScale'+index]=color;
  categoricalTheme['cScaleLabel'+index]=tone('bg');
  categoricalTheme['pie'+(index+1)]=color;
}
mermaid.initialize({theme:'base',themeCSS:flowchartColors,themeVariables:{
  ...categoricalTheme,
  darkMode:true,fontFamily:'system-ui, sans-serif',background:tone('card'),
  primaryColor:tone('bg'),primaryTextColor:tone('ink'),primaryBorderColor:tone('mint'),
  secondaryColor:tone('active'),tertiaryColor:tone('hover'),lineColor:tone('muted'),
  clusterBkg:tone('hover'),clusterBorder:tone('edge'),edgeLabelBackground:tone('card'),
},startOnLoad:false,securityLevel:'strict',suppressErrorRendering:true,
  htmlLabels:false,flowchart:{htmlLabels:false}});
async function draw() {
  const current=++revision;
  try {
    const source=decodeURIComponent(location.hash.slice(1));
    const {svg}=await mermaid.render('mermaid-'+current,source);
    if(current!==revision) return;
    const image=document.createElement('img');
    image.alt='Diagramme Mermaid';
    const previous=imageUrl;
    imageUrl=URL.createObjectURL(new Blob([svg],{type:'image/svg+xml'}));
    image.src=imageUrl;
    container.replaceChildren(image);
    if(previous) URL.revokeObjectURL(previous);
    status.hidden=true;
  } catch(error) {
    if(current!==revision) return;
    status.hidden=false;
    status.textContent='Diagramme Mermaid invalide. '+String(error.message).split('\n').slice(0,4).join(' ');
  }
}
addEventListener('hashchange',draw);
draw();
