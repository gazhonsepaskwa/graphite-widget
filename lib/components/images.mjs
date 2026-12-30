import {element,externalUrl,listen,sourceLink} from '../player/widget-dom.mjs';

export function image({images:[record]}) {
  const figure=element('figure','captioned-image');
  figure.append(photo(record,0,{linked:true,captionInFallback:false}));
  if(record.caption.trim()) {
    const caption=element('figcaption','',record.caption);
    caption.title=record.caption;
    figure.append(caption);
  }
  return figure;
}

const unavailableImage=image=>image.complete && image.naturalWidth===0;

function syncPhoto(image) {
  const photo=image.parentElement;
  if(!photo) return;
  const unavailable=unavailableImage(image);
  const wasUnavailable=photo.hasAttribute('data-unavailable');
  photo.toggleAttribute('data-unavailable',unavailable);
  if(photo.parentElement?.classList.contains('captioned-image')) {
    if(image.naturalWidth && image.naturalHeight) {
      photo.style.setProperty('--photo-ratio',image.naturalWidth+' / '+image.naturalHeight);
    } else {
      photo.style.removeProperty('--photo-ratio');
    }
  }
  if(photo.localName!=='a') return;
  if(unavailable) {
    photo.removeAttribute('href');
    photo.removeAttribute('aria-label');
    photo.removeAttribute('title');
  } else if(wasUnavailable) {
    photo.href=image.src;
    photo.setAttribute('aria-label','Ouvrir en grand · '+image.alt);
    photo.title=image.alt;
  }
}

function photo({url,caption},index,{linked=false,priority=false,captionInFallback=linked}={}) {
  const photo=linked ? sourceLink(url,'') : element('span');
  photo.className=linked ? 'gallery-photo gallery-tile' : 'gallery-photo';
  const image=element('img');
  image.alt=caption || 'Image '+(index+1);
  image.loading='lazy';
  image.referrerPolicy='no-referrer';
  if(priority) image.fetchPriority='high';
  if(linked) {
    photo.setAttribute('aria-label','Ouvrir en grand · '+image.alt);
    photo.title=image.alt;
  }
  const fallback=element('span','gallery-unavailable');
  fallback.append(element('strong','','Image indisponible'));
  if(captionInFallback && caption) fallback.append(element('span','gallery-unavailable-caption',caption));
  photo.append(image,fallback);
  const onSettled=({currentTarget})=>{
    syncPhoto(currentTarget);
    if(priority && currentTarget.isConnected) loadGalleryPreviews(currentTarget.closest('.image-gallery'));
  };
  listen(image,'load',onSettled);
  listen(image,'error',onSettled);
  image.src=externalUrl(url);
  return photo;
}

export function syncCaptionedImage(figure) {
  syncPhoto(figure.querySelector('img'));
}

function loadGalleryPreviews(widget) {
  const previews=widget.querySelectorAll('.gallery-previews img:not([src])');
  if(!previews.length || ![...widget.querySelectorAll('.gallery-tile img')].some(image=>image.complete)) return;
  for(const image of previews) image.src=image.dataset.gallerySrc;
}

export function syncGalleryImages(widget) {
  for(const image of widget.querySelectorAll('.gallery-photo > img')) syncPhoto(image);
  for(const image of widget.querySelectorAll('.gallery-previews img[src]')) {
    image.toggleAttribute('data-unavailable',unavailableImage(image));
  }
  loadGalleryPreviews(widget);
}

function overflowPreviews(images) {
  const previews=element('span','gallery-previews');
  previews.setAttribute('aria-hidden','true');
  previews.dataset.count=String(images.length);
  for(const {url} of images) {
    const image=element('img');
    image.alt='';
    image.decoding='async';
    image.fetchPriority='low';
    image.referrerPolicy='no-referrer';
    image.dataset.gallerySrc=externalUrl(url);
    const onSettled=({currentTarget})=>currentTarget.toggleAttribute('data-unavailable',unavailableImage(currentTarget));
    listen(image,'load',onSettled);
    listen(image,'error',onSettled);
    previews.append(image);
  }
  return previews;
}

export function gallery({images}) {
  const widget=element('div','image-gallery');
  const mosaic=element('div','gallery-mosaic');
  mosaic.dataset.count=String(Math.min(images.length,4));
  const hasMore=images.length>4;
  for(const [index,image] of images.slice(0,hasMore ? 3 : 4).entries()) {
    mosaic.append(photo(image,index,{linked:true,priority:hasMore}));
  }
  widget.append(mosaic);
  if(!hasMore) return widget;

  const more=element('button','gallery-more');
  more.type='button';
  more.setAttribute('aria-haspopup','dialog');
  more.setAttribute('aria-label','Voir les '+images.length+' images');
  const label=element('span','gallery-more-label');
  label.append(element('strong','','+'+(images.length-3)),element('span','','Tout afficher'));
  more.append(overflowPreviews(images.slice(3,7)),label);
  listen(more,'click',({currentTarget})=>currentTarget.closest('.image-gallery').querySelector('dialog').showModal());
  mosaic.append(more);

  const dialog=element('dialog','gallery-dialog');
  dialog.setAttribute('aria-label','Toutes les images');
  const toolbar=element('header','gallery-dialog-header');
  const close=element('button','','Fermer');
  close.type='button';
  close.autofocus=true;
  listen(close,'click',({currentTarget})=>currentTarget.closest('dialog').close());
  toolbar.append(element('h3','','Toutes les images'),close);
  const all=element('div','gallery-dialog-images');
  for(const [index,image] of images.entries()) {
    const figure=element('figure');
    figure.append(photo(image,index));
    if(image.caption) figure.append(element('figcaption','',image.caption));
    all.append(figure);
  }
  dialog.append(toolbar,all);
  widget.append(dialog);
  return widget;
}
