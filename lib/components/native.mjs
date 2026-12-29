import {widgetNode} from '../player/widgets.mjs';

export function nativeWidget(componentName,state,context,kind='native-widget') {
  const message={ui:{appData:{opGenui:{componentResults:{item:{componentName,state}}}}}};
  return widgetNode(kind,{__resolutionId:'item'},{...context,message,remote:true});
}

export function referenceWidget(category,data) {
  const message={ui:{clientDefinedWidgets:{item:{refIndex:0}}},references:[{category,data}]};
  return widgetNode('widget',{invocationId:'item'},{message,remote:true});
}
