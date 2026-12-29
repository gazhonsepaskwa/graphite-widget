import {referenceWidget} from './native.mjs';

export function diagram(d) {
  if (d.source) {
    const iframe=document.createElement('iframe');
    iframe.title='Aperçu Mermaid';
    iframe.className='mermaid-preview';
    iframe.sandbox.add('allow-scripts');
    iframe.referrerPolicy='no-referrer';
    iframe.src=new URL('../player/mermaid-preview.html',import.meta.url).href+'#'+encodeURIComponent(d.source);
    return iframe;
  }
  return referenceWidget('code_block',{language:'mermaid',content:'flowchart LR\n'+d.stages.slice(1).map((s,i)=>'s'+i+'['+d.stages[i]+'] --> s'+(i+1)+'['+s+']').join('\n')});
}
