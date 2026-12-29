import {element} from '../player/widget-dom.mjs';

function photo(label,entry) {
  const figure=element('figure','comparison-photo');
  const header=element('strong','comparison-date',entry ? label+' · '+entry.date : label);
  figure.append(header);
  if(!entry) {
    figure.append(element('div','comparison-placeholder','En attente de la photo'));
    return figure;
  }
  const image=element('img');
  image.alt=entry.caption;
  image.loading='lazy';
  image.referrerPolicy='no-referrer';
  image.src=entry.url;
  figure.append(image,element('figcaption','',entry.caption));
  return figure;
}

export function beforeAfter({title,before,after}) {
  const wrapper=element('div','before-after');
  const pair=element('div','comparison-pair');
  pair.append(photo('Avant',before),photo('Après',after));
  wrapper.append(element('h3','comparison-title',title),pair);
  return wrapper;
}
