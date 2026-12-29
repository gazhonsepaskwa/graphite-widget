import {nativeWidget} from './native.mjs';

export function reservation({name,day,times},context) {
  const slots=times.map(formatted_time=>({formatted_time}));
  return nativeWidget('RestaurantAvailabilityWidget',{reservation_identity:{name},
    groups:[{group_key:'day',request_date_label:day,time_slots:slots}]},context);
}
