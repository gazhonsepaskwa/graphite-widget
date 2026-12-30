import {nativeWidget} from './native.mjs';

export function place({rating,reviews,tags},context) {
  return nativeWidget('PlacesMetadataBar',{rating_label:rating,review_count_label:reviews,
    items:tags.map(label=>({label}))},context);
}

export function profile({name,role,bio,photo},context) {
  const card=nativeWidget('ProfileCard',{name,role,description:bio,image_url:photo},context);
  card.classList.add('responsive-profile');
  for(const field of card.querySelectorAll('.profile-identity > :is(.widget-value,.profile-role,.profile-bio)')) {
    if(field.textContent) field.title=field.textContent;
  }
  if(bio) card.title=bio;
  return card;
}
