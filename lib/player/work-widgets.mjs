import { iconNode } from './icons.mjs';
import { element, externalUrl, frame, listen, sourceLink, svgNode } from './widget-dom.mjs';

const sports = new Set([
  'SoccerGamesWidget', 'EplStandingsWidget', 'NbaScoresWidget', 'NbaPlayerSummaryWidget',
  'NflGamesWidget', 'NflStandingsWidget', 'CfbGamesWidget', 'MlbScheduleWidget', 'MlbStandingsWidget',
  'NhlScheduleWidget', 'NhlStandingsWidget', 'WnbaScheduleWidget', 'WnbaStandingsWidget',
  'NcaambScheduleWidget', 'NcaambStandingsWidget', 'IplScheduleWidget', 'TennisPlayerSummaryWidget',
]);
export const isExcludedNativeWidget = name => sports.has(name);

const list = value => Array.isArray(value) ? value.filter(Boolean) : [];
const joined = (...values) => values.filter(value => typeof value === 'string' && value.trim()).join(' · ');
const finite = value => typeof value === 'number' && Number.isFinite(value);
const noData = (label, text) => frame(label, element('p', 'muted', text));

function button(text, action, { disabled = false, selected } = {}) {
  const control = element('button', '', text);
  control.type = 'button';
  control.disabled = disabled;
  if (selected !== undefined) control.setAttribute('aria-pressed', String(selected));
  listen(control, 'click', action);
  return control;
}

export function clockTime(state, now = Date.now()) {
  const fixed = state.fixed_tick;
  const timestamp = typeof fixed === 'string' ? Date.parse(fixed) : fixed;
  const instant = finite(timestamp) ? timestamp : now;
  const offset = state.tz_offset_minutes;
  if (!finite(offset)) return { label: state.time_label, angles: [state.hour_angle, state.minute_angle, state.second_angle] };
  const time = new Date(instant + offset * 60000);
  const hours = time.getUTCHours(), minutes = time.getUTCMinutes(), seconds = time.getUTCSeconds();
  const pad = number => String(number).padStart(2, '0');
  const label = state.time_format === '12h'
    ? (hours % 12 || 12) + ':' + pad(minutes) + (hours < 12 ? ' AM' : ' PM')
    : pad(hours) + ':' + pad(minutes);
  return { label, angles: [(hours % 12 + minutes / 60) * 30, (minutes + seconds / 60) * 6, seconds * 6] };
}

globalThis.customElements?.define('captured-clock', class extends HTMLElement {
  update(state) {
    this.state = state;
    if (this.isConnected) this.tick();
  }

  connectedCallback() {
    if (!this.clockface) {
      const dial = svgNode('svg', { viewBox: '0 0 100 100', 'aria-hidden': 'true', class: 'clock-dial' });
      dial.append(svgNode('circle', { cx: 50, cy: 50, r: 46 }));
      for (let hour = 0; hour < 12; hour++) {
        dial.append(svgNode('line', { x1: 50, y1: 8, x2: 50, y2: 13, transform: 'rotate(' + hour * 30 + ' 50 50)' }));
      }
      this.hands = [29, 19, 13].map((y, index) => svgNode('line', {
        x1: 50, y1: 50, x2: 50, y2: y, class: 'clock-hand clock-hand-' + index,
      }));
      dial.append(...this.hands, svgNode('circle', { cx: 50, cy: 50, r: 2, class: 'clock-middle' }));
      const info = element('div', 'clock-info');
      this.location = element('strong');
      this.value = element('time', 'widget-value');
      this.offset = element('span', 'muted');
      info.append(this.location, this.value, this.offset);
      this.clockface = dial;
      this.replaceChildren(dial, info);
    }
    this.tick();
    this.timer = setInterval(() => this.tick(), 1000);
  }

  disconnectedCallback() {
    clearInterval(this.timer);
  }

  tick() {
    if (!this.state || !this.value) return;
    const { label, angles } = clockTime(this.state);
    this.location.textContent = this.state.location ?? '';
    this.value.textContent = label ?? '';
    this.offset.textContent = this.state.relative_offset_label ?? '';
    this.hands.forEach((hand, index) => {
      if (finite(angles[index])) hand.setAttribute('transform', 'rotate(' + angles[index] + ' 50 50)');
    });
  }
});

export function clockWidget(state) {
  if (!state?.location && !state?.time_label) return noData('Horloge', 'Données de l’horloge indisponibles.');
  const clock = element('captured-clock');
  clock.update(state);
  return frame('Horloge', clock);
}

export function flashcardsWidget(state, context, id) {
  const cards = list(state?.cards).length ? list(state.cards) : list(state?.display_cards);
  const title = state?.title ?? 'Fiches de révision';
  if (!cards.length) return noData(title, state?.empty_label ?? 'Fiches indisponibles dans la capture.');
  const defaultOrder = cards.map((_, index) => index);
  const capturedOrder = Array.isArray(state.card_order) ? state.card_order : [];
  const order = capturedOrder.length === cards.length && new Set(capturedOrder).size === cards.length &&
    capturedOrder.every(i => Number.isInteger(i) && i >= 0 && i < cards.length)
    ? capturedOrder : defaultOrder;
  const local = context.state(id, { order, position: Number.isInteger(state.current_index) ? state.current_index : 0,
    flipped: !!state.flipped, marks: new Map() });
  const position = Math.min(Math.max(0, local.position), local.order.length - 1);
  const index = local.order[position];
  const card = cards[index];
  if (!card) return noData(title, 'Fiche indisponible dans la capture.');
  const apply = fn => () => { fn(); context.refresh(); };
  const move = value => { local.position = value; local.flipped = false; };
  const face = button(local.flipped ? card.back ?? '' : card.front ?? '', apply(() => { local.flipped = !local.flipped; }));
  face.className = 'flashcard-face';
  face.prepend(element('small', 'muted', local.flipped ? state.back_label ?? 'Verso' : state.front_label ?? 'Recto'));
  face.setAttribute('aria-label', (local.flipped ? 'Retourner au recto. ' : 'Voir le verso. ') + face.lastChild.textContent);
  const controls = element('div', 'widget-actions flashcard-actions');
  controls.append(
    button('Précédente', apply(() => move(position - 1)), { disabled: position === 0 }),
    button('Suivante', apply(() => move(position + 1)), { disabled: position + 1 >= local.order.length }),
    button(state.shuffle_label ?? 'Mélanger', apply(() => {
      const shuffled = [...local.order];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      local.order = shuffled;
      move(0);
    })),
  );
  const mark = value => {
    if (local.marks.get(index) === value) local.marks.delete(index);
    else local.marks.set(index, value);
  };
  controls.append(button(state.mark_correct_label ?? 'Maîtrisée', apply(() => mark('known')), { selected: local.marks.get(index) === 'known' }),
    button(state.mark_missed_label ?? 'À revoir', apply(() => mark('review')), { selected: local.marks.get(index) === 'review' }));
  const remaining = defaultOrder.filter(i => local.marks.get(i) === 'review');
  if (remaining.length) controls.append(button(state.review_missed_label ?? 'Revoir les fiches', apply(() => { local.order = remaining; move(0); })));
  if (local.order.length !== order.length || local.order.some((value, i) => value !== order[i])) {
    controls.append(button('Toutes les fiches', apply(() => { local.order = order; move(0); })));
  }
  const stage = element('div', 'flashcard-stage');
  stage.append(face, element('p', 'muted flashcard-count', (position + 1) + ' / ' + local.order.length + ' fiches'), controls);
  return frame(title, stage);
}

export function pronunciationWidget(data, context, id) {
  const phrase = data.pronunciation_audio_text ?? data.content;
  if (typeof phrase !== 'string' || !phrase.trim()) return noData('Prononciation', 'Texte indisponible dans la capture.');
  const language = typeof data.pronunciation_language === 'string' ? data.pronunciation_language : '';
  const local = context.state(id, { status: '' });
  const speak = button('Écouter la prononciation', () => {
    const speech = globalThis.speechSynthesis;
    const voices = speech?.getVoices() ?? [];
    const voice = language && voices.find(item => item.localService &&
      item.lang.toLowerCase().split('-')[0] === language.toLowerCase().split('-')[0]);
    if (!voice || !globalThis.SpeechSynthesisUtterance) {
      local.status = 'Voix locale indisponible pour cette langue.';
      context.refresh();
      return;
    }
    const utterance = new SpeechSynthesisUtterance(phrase);
    utterance.lang = voice.lang;
    utterance.voice = voice;
    utterance.onerror = () => { local.status = 'La prononciation est indisponible.'; context.refresh(); };
    speech.speak(utterance);
    local.status = '';
    context.refresh();
  });
  speak.classList.add('strong-button');
  const icon = iconNode('volume-2', 'sm');
  icon.classList.add('pronunciation-play');
  speak.prepend(icon);

  const status = element('p', 'muted', local.status);
  status.setAttribute('role', 'status');
  const text = element('div', 'pronunciation-phrase');
  const label = element('strong', 'widget-value', data.content ?? phrase);
  if (language) label.lang = language;
  text.append(label, element('p', 'pronunciation-hint', data.pronunciation_hint ?? ''));
  const content = element('div', 'pronunciation-content');
  content.append(text, speak);
  return frame('Prononciation', content, status);
}

export function placeMetadataWidget(state) {
  if (!state) return noData('Informations sur le lieu', 'Informations indisponibles dans la capture.');
  const line = element('div', 'places-metadata');
  line.dataset.widget = 'Informations sur le lieu';
  const rating = joined(state.rating_label && '★ ' + state.rating_label, state.review_count_label);
  if (rating) line.append(element('strong', '', rating));
  for (const item of list(state.items)) {
    if (typeof item.label !== 'string') continue;
    const chip = element('span', 'gen-badge', item.label);
    if (['danger', 'success'].includes(item.color)) chip.dataset.tone = item.color;
    line.append(chip);
  }
  if (state.provider_label) line.append(sourceLink(state.provider_url, state.provider_label));
  return line;
}

export function reservationWidget(state, context, id) {
  const groups = list(state?.groups);
  const identity = state?.reservation_identity ?? {};
  if (!groups.length) return noData('Disponibilités du restaurant', 'Aucun créneau disponible dans la capture.');
  const local = context.state(id, { group: state.selected_group_key ?? groups[0].group_key, slot: state.selected_time_slot_key });
  const group = groups.find(item => item.group_key === local.group) ?? groups[0];
  const slots = list(group.time_slots).length ? list(group.time_slots) : list(group.times);
  const keyOf = slot => slot.slot_key ?? slot.start_date_time ?? slot.formatted_time;
  const links = items => {
    const out = element('div', 'widget-actions');
    const seen = new Set();
    for (const item of list(items)) {
      const url = externalUrl(item.url);
      if (!url || seen.has(url)) continue;
      seen.add(url);
      out.append(sourceLink(url, item.provider_name ?? 'Ouvrir chez le prestataire'));
    }
    return out;
  };
  const slot = slots.find(item => keyOf(item) === local.slot);
  const dates = element('div', 'segmented reservation-dates');
  if (groups.length > 1) for (const item of groups) {
    dates.append(button(item.request_date_label ?? 'Date', () => {
      local.group = item.group_key;
      local.slot = undefined;
      context.refresh();
    }, { selected: group === item }));
  }
  const times = element('div', 'segmented reservation-times');
  for (const item of slots) {
    times.append(button(item.formatted_time ?? item.start_date_time, () => {
      local.slot = keyOf(item);
      context.refresh();
    }, { selected: slot === item }));
  }
  const details = element('div', 'reservation-details');
  if (slot) {
    for (const option of list(slot.seating_options)) {
      const row = element('div', 'widget-heading');
      row.append(element('span', '', option.label ?? 'Placement'), links(option.provider_times));
      details.append(row);
    }
    if (!details.childElementCount) details.append(links(list(slot.provider_times).length ? slot.provider_times : [slot]));
  } else details.append(links(group.change_options));
  return frame('Disponibilités du restaurant', element('strong', '', identity.name ?? ''),
    element('p', 'muted', joined(group.request_date_label, group.request_time_label, group.party_size_label)), dates,
    times.childElementCount ? times : element('p', 'muted', group.empty_state_label ?? 'Aucun créneau capturé.'), details,
    element('small', 'muted', 'Créneaux affichés au moment de la capture.'));
}

export function profileWidget(state, context) {
  const name = state?.name ?? state?.display_name ?? state?.title;
  if (typeof name !== 'string' || !name.trim()) return noData('Profil', 'Profil indisponible dans la capture.');
  const header = element('div', 'profile-header');
  const avatar = element('div', 'profile-avatar');
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]).join('').toLocaleUpperCase();
  const monogram = element('span', 'profile-initials', initials);
  monogram.setAttribute('aria-hidden', 'true');
  avatar.append(monogram);
  const url = externalUrl(state.image_url);
  if (url && context.remote) {
    const portrait = element('img', 'profile-portrait');
    portrait.src = url;
    portrait.alt = 'Portrait de '+name;
    portrait.referrerPolicy = 'no-referrer';
    listen(portrait,'error',event=>{event.currentTarget.hidden=true;});
    portrait.loading = 'lazy';
    avatar.append(portrait);
  }
  const identity = element('div', 'profile-identity');
  identity.append(element('strong', 'widget-value', name),
    element('p', 'profile-role', joined(state.subtitle ?? state.role, state.organization)));
  if (state.description) identity.append(element('p', 'profile-bio', state.description));
  header.append(avatar, identity);
  const fields = element('dl', 'widget-facts');
  for (const field of list(state.details ?? state.facts)) {
    if (typeof field.label !== 'string' || !['string', 'number'].includes(typeof field.value)) continue;
    const line = element('div');
    line.append(element('dt', '', field.label), element('dd', '', field.value));
    fields.append(line);
  }
  const links = element('div', 'widget-actions');
  for (const link of list(state.links)) if (externalUrl(link.url)) links.append(sourceLink(link.url, link.label ?? 'Site'));
  const card = frame('Profil', header, fields, links);
  card.classList.add('profile-card');
  return card;
}
