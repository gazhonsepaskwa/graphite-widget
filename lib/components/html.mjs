import {appBlock} from '../player/widgets.mjs';

export function html({html,title}) {
  return appBlock({language:'html',content:html,title},{withFrame:false});
}
