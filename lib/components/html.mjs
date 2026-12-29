import {appBlock} from '../player/widgets.mjs';

export function html({html}) {
  return appBlock({language:'html',content:html},{withFrame:false});
}
