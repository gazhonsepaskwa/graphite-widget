import {listen} from '../player/widget-dom.mjs';
import {stageDiagram} from '../player/widgets.mjs';

let assets;
function loadAssets() {
  assets ??= Promise.all([
    new URL('./graphite.css',import.meta.url),
    new URL('../player/mermaid.min.js',import.meta.url),
    new URL('../player/mermaid-preview.js',import.meta.url),
  ].map(async url=>{
    const response=await fetch(url,{signal:AbortSignal.timeout(15000)});
    if(!response.ok) throw new Error('Ressource Mermaid indisponible');
    return response.text();
  })).then(([stylesheet,library,preview])=>({type:'mermaid-assets',stylesheet,script:library+'\n'+preview})).catch(error=>{
    assets=undefined;
    throw error;
  });
  return assets;
}

async function initializePreview(event) {
  const iframe=event.currentTarget;
  let message;
  try {
    message=await loadAssets();
  } catch {
    message={type:'mermaid-unavailable'};
  }
  if(iframe.isConnected) iframe.contentWindow?.postMessage(message,'*');
}

export function diagram(d) {
  if (d.source) {
    const iframe=document.createElement('iframe');
    iframe.title='Aperçu Mermaid';
    iframe.className='mermaid-preview';
    iframe.sandbox.add('allow-scripts');
    iframe.referrerPolicy='no-referrer';
    listen(iframe,'load',initializePreview);
    iframe.src=new URL('../player/mermaid-preview.html',import.meta.url).href+'#'+encodeURIComponent(d.source);
    return iframe;
  }
  return stageDiagram(d.stages);
}
