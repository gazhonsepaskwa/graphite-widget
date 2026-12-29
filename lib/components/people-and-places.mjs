import {nativeWidget} from './native.mjs';

export function place({rating,reviews,tags},context) {
  return nativeWidget('PlacesMetadataBar',{rating_label:rating,review_count_label:reviews,
    items:tags.map(label=>({label}))},context);
}

export function profile({name,role,bio,photo},context) {
  return nativeWidget('ProfileCard',{name,role,description:bio,image_url:photo},context);
}
