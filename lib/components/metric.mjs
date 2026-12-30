import {element} from '../player/widget-dom.mjs';

function putValue(node,text) {
  if(node.textContent!==text) node.textContent=text;
  node.style.setProperty('--metric-value-length',[...text].length);
}

function scientificNotation(value,format) {
  const [mantissa,exponent]=value.toExponential().split('e');
  const power=[...exponent.replace(/^\+/,'')].map(char=>char==='-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(char)]).join('');
  return format(Number(mantissa))+' × 10'+power;
}

class GraphiteMetric extends HTMLElement {
  connectedCallback() {
    const frame=this.parentElement;
    const tile=frame?.parentElement;
    if(!tile?.classList.contains('tile-widget')) return;
    this.frame=frame;
    const viewport=this.ownerDocument.documentElement;
    const updateLayout=()=>{
      const {left,width,height}=tile.getBoundingClientRect();
      if(width>0 && height>=2*width) {
        frame.dataset.metricRotation=left+width/2<viewport.clientWidth/2 ? 'left' : 'right';
      } else {
        delete frame.dataset.metricRotation;
      }
      frame.toggleAttribute('data-metric-fit',width>0 && height>0 && !frame.dataset.metricRotation);
      this.fit();
    };
    updateLayout();
    this.resizeObserver=new ResizeObserver(updateLayout);
    this.resizeObserver.observe(tile);
    this.resizeObserver.observe(viewport);
  }

  disconnectedCallback() {
    this.resizeObserver?.disconnect();
    if(this.frame) {
      delete this.frame.dataset.metricRotation;
      this.frame.removeAttribute('data-metric-fit');
    }
    this.frame=null;
  }

  fit() {
    if(!this.frame) return;
    const label=this.querySelector('.metric-label');
    const value=this.querySelector('.metric-value');
    const comparison=this.querySelector('.metric-comparison');
    label.classList.remove('metric-label-truncated');
    if(comparison) comparison.hidden=false;
    const {decimal,scientific}=value.dataset;
    if(decimal) putValue(value,decimal);
    const horizontal=this.frame.hasAttribute('data-metric-fit');
    if(horizontal && scientific && value.clientHeight>1.5*parseFloat(getComputedStyle(value).lineHeight)) {
      putValue(value,scientific);
    }
    if(horizontal && comparison) {
      const inline=getComputedStyle(this).display==='flex';
      const comparisonWraps=inline && (comparison.scrollWidth>comparison.clientWidth ||
        comparison.getBoundingClientRect().top>=value.parentElement.getBoundingClientRect().bottom);
      comparison.hidden=comparisonWraps || this.scrollHeight>this.clientHeight;
    }
    if(horizontal && this.scrollHeight>this.clientHeight) label.classList.add('metric-label-truncated');
  }
}

customElements.define('graphite-metric',GraphiteMetric);

export function metric(d) {
  const metric=element('graphite-metric','metric');
  const reading=element('p','metric-reading');
  const formatter=new Intl.NumberFormat(document.documentElement.lang || undefined,{maximumSignificantDigits:21});
  const format=value=>formatter.format(value).replace('-','−');
  const formatted=format(d.value);
  const value=element('strong','metric-value');
  putValue(value,formatted);
  if(formatted.length>21) {
    const scientific=scientificNotation(d.value,format);
    if(scientific.length<formatted.length) {
      value.dataset.decimal=formatted;
      value.dataset.scientific=scientific;
      value.title=formatted;
    }
  }
  reading.append(value);
  if(d.unit) reading.append(' ',element('span','metric-unit',d.unit));
  const label=element('p','metric-label',d.label);
  label.title=d.label;
  metric.append(label,reading);
  if(d.comparison) metric.append(element('p','metric-comparison',d.comparison));
  return metric;
}
