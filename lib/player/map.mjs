const detailBase = 'https://tiles.openfreemap.org/styles/';
const numericComparisons = new Set(['<', '<=', '>', '>=']);

function guardNumericFilters(expression) {
  if (!Array.isArray(expression)) return expression;
  const [operator, field, limit] = expression;
  if (numericComparisons.has(operator) && Array.isArray(field) && field[0] === 'get' && typeof limit === 'number') {
    // Some vector features omit optional fields such as the road shield length.
    return ['all', ['==', ['typeof', field], 'number'], expression];
  }
  return expression.map(guardNumericFilters);
}

function detailedStyle(_previous, style) {
  return { ...style, layers: style.layers.map(layer => layer.filter ?
    { ...layer, filter: guardNumericFilters(layer.filter) } : layer) };
}

function localStyle(palette) {
  return {
    version: 8,
    sources: {
      countries: {
        type: 'geojson',
        data: new URL('map-countries.json', import.meta.url).href,
        attribution: '<a href="https://www.naturalearthdata.com/">Natural Earth</a>',
      },
    },
    layers: [
      { id: 'water', type: 'background', paint: { 'background-color': palette.water } },
      { id: 'land', type: 'fill', source: 'countries', paint: { 'fill-color': palette.land } },
      { id: 'borders', type: 'line', source: 'countries', paint: { 'line-color': palette.borders, 'line-width': 1 } },
    ],
  };
}

let library;
function loadLibrary() {
  library ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL('maplibre-gl-csp.js', import.meta.url).href;
    script.addEventListener('load', () => {
      const lib = globalThis.maplibregl;
      if (!lib) {
        reject(new Error('MapLibre indisponible'));
        return;
      }
      lib.setWorkerUrl(new URL('maplibre-gl-csp-worker.js', import.meta.url).href);
      resolve(lib);
    }, { once: true });
    script.addEventListener('error', () => reject(new Error('MapLibre indisponible')), { once: true });
    document.head.append(script);
  });
  return library;
}

export function pointsFrom(data) {
  const points = Array.isArray(data?.points) ? data.points : [];
  return points.flatMap(point => {
    const lat = point?.latitude ?? point?.entity?.latitude;
    const lng = point?.longitude ?? point?.entity?.longitude;
    if (!Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lng) || Math.abs(lng) > 180) return [];
    return [{
      lat: Math.max(-85.051129, Math.min(85.051129, lat)), lng,
      name: String(point.name ?? point.entity?.name ?? 'Point'),
      address: point.address ?? point.entity?.address ?? point.extra_params?.address ?? '',
      description: point.description ?? point.entity?.description ?? '',
    }];
  });
}

export function boundsOf(points) {
  const longitudes = points.map(point => point.lng).sort((a, b) => a - b);
  let gap = -1;
  let west = longitudes[0];
  for (const [index, longitude] of longitudes.entries()) {
    const next = longitudes[index + 1] ?? longitudes[0] + 360;
    if (next - longitude <= gap) continue;
    gap = next - longitude;
    west = longitudes[(index + 1) % longitudes.length];
  }
  let south = 90, north = -90;
  for (const { lat } of points) {
    south = Math.min(south, lat);
    north = Math.max(north, lat);
  }
  return [[west, south], [west + 360 - gap, north]];
}

export function capturedRoute(data) {
  const route = data?.route;
  const coordinates = route?.geometry?.coordinates;
  if (route?.geometry?.type !== 'LineString' || !Array.isArray(coordinates) || coordinates.length < 2) return undefined;
  if (!coordinates.every(point => Array.isArray(point) && Number.isFinite(point[0]) && Number.isFinite(point[1]) &&
    Math.abs(point[0]) <= 180 && Math.abs(point[1]) <= 90)) return undefined;
  const legs = Array.isArray(route.legs) ? route.legs : [];
  const originId = data.route_options?.origin_point_id ?? legs[0]?.from_point_id;
  const destinationId = legs.at(-1)?.to_point_id;
  const points = Array.isArray(data.points) ? data.points : [];
  const origin = points.find(point => point?.id === originId)?.name ?? points[0]?.name;
  const destination = points.find(point => point?.id === destinationId)?.name ?? points.at(-1)?.name;
  return {
    coordinates,
    origin, destination,
    mode: route.route_mode,
    duration: route.duration_seconds,
    distance: route.distance_meters,
    instructions: legs.flatMap(leg =>
      Array.isArray(leg?.instructions) ? leg.instructions.filter(instruction => typeof instruction === 'string') : []),
  };
}

const routeModes = { walking: 'À pied', cycling: 'À vélo', driving: 'En voiture', 'driving-traffic': 'En voiture', transit: 'Transports en commun' };
const distanceFormat = new Intl.NumberFormat('fr-BE', { maximumFractionDigits: 1 });

function routeSummary(route) {
  const parts = [];
  if (Object.hasOwn(routeModes, route.mode)) parts.push(routeModes[route.mode]);
  if (Number.isFinite(route.duration) && route.duration >= 0) {
    const minutes = Math.round(route.duration / 60);
    if (minutes < 60) parts.push(minutes + ' min');
    else parts.push(Math.floor(minutes / 60) + ' h ' + String(minutes % 60).padStart(2, '0'));
  }
  if (Number.isFinite(route.distance) && route.distance >= 0) {
    parts.push(route.distance < 1000 ? Math.round(route.distance) + ' m' : distanceFormat.format(route.distance / 1000) + ' km');
  }
  return parts.join(' · ');
}

export function defineCapturedMap(element) {
  customElements.define('captured-map', class extends HTMLElement {
    update(data) {
      this.data = data;
      const points = pointsFrom(data);
      const route = capturedRoute(data);
      const key = JSON.stringify([points, route]);
      if (key === this.pointKey) return;
      this.pointKey = key;
      this.points = points;
      this.route = route;
      if (this.isConnected) this.drawPoints();
    }

    connectedCallback() {
      if (this.viewport) return;
      this.viewport = element('div', 'map-viewport');
      this.viewport.setAttribute('aria-label', 'Carte géographique');
      this.status = element('p', 'muted map-status');
      this.status.setAttribute('role', 'status');
      this.fit = element('button', '', 'Recentrer');
      this.fit.type = 'button';
      this.fit.disabled = true;
      this.fit.onclick = () => this.fitPoints();
      this.detail = element('button', '', 'Fond détaillé');
      this.detail.type = 'button';
      this.detail.disabled = true;
      this.detail.setAttribute('aria-pressed', 'false');
      this.detail.onclick = () => this.toggleBasemap();
      this.toolbar = element('div', 'map-toolbar');
      this.toolbar.append(this.fit, this.detail);
      this.legend = element('div', 'map-places');
      this.place = element('div', 'map-place');
      this.place.setAttribute('aria-live', 'polite');
      this.routeInfo = element('div', 'map-route-info');
      this.routeSteps = element('details', 'source-details map-route-steps');
      this.replaceChildren(this.routeInfo, this.viewport, this.toolbar, this.status, this.legend, this.place, this.routeSteps);
      this.drawPoints();
    }

    disconnectedCallback() {
      // The same element can be moved during an incremental render.
      queueMicrotask(() => {
        if (this.isConnected) return;
        this.resize?.disconnect();
        this.map?.remove();
        this.map = undefined;
        this.styleReady = false;
        this.viewport = undefined;
        this.markers = undefined;
        this.loading = undefined;
        this.detailed = false;
        this.moved = false;
      });
    }

    drawPoints() {
      const points = this.points ?? [];
      const hasMap = points.length || this.route;
      this.viewport.hidden = this.toolbar.hidden = !hasMap;
      this.status.textContent = hasMap ? '' : 'Aucun point géographique reçu.';
      this.drawRoute();
      this.legend.replaceChildren();
      this.entries = points.map((point, index) => {
        const label = (index + 1) + '. ' + point.name;
        const entry = element('button', 'map-place-button', label);
        const pin = element('button', 'map-pin', String(index + 1));
        entry.type = pin.type = 'button';
        pin.setAttribute('aria-label', label);
        pin.title = point.name;
        entry.onclick = () => this.select(index, true);
        pin.onclick = () => this.select(index, false);
        this.legend.append(entry);
        return { point, entry, pin };
      });
      this.fit.disabled = !this.map || !hasMap;
      this.select(this.selected >= points.length ? undefined : this.selected, false);
      if (!hasMap) {
        this.syncMarkers();
        this.syncRoute();
        return;
      }
      if (this.map) {
        this.syncMarkers();
        this.syncRoute();
        if (!this.moved) this.fitPoints();
      } else {
        void this.startMap();
      }
    }

    async startMap() {
      if (this.loading) return;
      const viewport = this.viewport;
      this.loading = true;
      this.status.textContent = 'Chargement de la carte…';
      try {
        this.lib = await loadLibrary();
        if (!this.isConnected || this.viewport !== viewport || !(this.points.length || this.route)) return;
        const theme = getComputedStyle(this);
        this.detailStyle = detailBase + (theme.colorScheme === 'dark' ? 'dark' : 'positron');
        this.mapPalette = {
          water: theme.getPropertyValue('--map-water').trim(),
          land: theme.getPropertyValue('--map-land').trim(),
          borders: theme.getPropertyValue('--map-borders').trim(),
          route: theme.getPropertyValue('--route-ink').trim(),
          outline: theme.getPropertyValue('--route-outline').trim(),
        };
        const first = this.points[0];
        this.map = new this.lib.Map({
          container: viewport, center: first ? [first.lng, first.lat] : this.route.coordinates[0],
          zoom: 4, minZoom: 0, maxPitch: 0, dragRotate: false,
          cooperativeGestures: true, trackResize: false,
          locale: { 'NavigationControl.ZoomIn': 'Zoom avant', 'NavigationControl.ZoomOut': 'Zoom arrière' },
        });
        this.map.touchZoomRotate.disableRotation();
        this.map.addControl(new this.lib.NavigationControl({ showCompass: false }), 'top-left');
        this.map.addControl(new this.lib.ScaleControl({ unit: 'metric' }), 'bottom-left');
        this.map.on('style.load', () => {
          this.styleReady = true;
          this.syncRoute();
        });
        this.map.on('movestart', event => { if (event.originalEvent) this.moved = true; });
        this.map.on('error', () => {
          if (!this.detailed) return;
          this.setDetailed(false);
          this.status.textContent = 'Fond détaillé indisponible. Le fond local reste affiché.';
        });
        this.resize = new ResizeObserver(() => {
          if (!viewport.clientWidth || !viewport.clientHeight) return;
          if (this.moved) this.map.resize();
          else this.fitPoints();
        });
        this.resize.observe(viewport);
        this.fit.disabled = this.detail.disabled = false;
        this.syncMarkers();
        this.fitPoints();
        this.status.textContent = '';
        this.setDetailed(true);
      } catch {
        this.status.textContent = 'Carte indisponible dans ce navigateur. Les lieux restent accessibles ci-dessous.';
      } finally {
        if (this.viewport === viewport) this.loading = false;
      }
    }

    syncMarkers() {
      for (const marker of this.markers ?? []) marker.remove();
      if (!this.map) return;
      this.markers = this.entries.map(({ point, pin }) =>
        new this.lib.Marker({ element: pin }).setLngLat([point.lng, point.lat]).addTo(this.map));
    }

    drawRoute() {
      this.routeInfo.replaceChildren();
      this.routeInfo.hidden = !this.route;
      this.routeSteps.hidden = !this.route?.instructions.length;
      this.routeSteps.replaceChildren();
      if (!this.route) return;
      const { origin, destination, instructions } = this.route;
      const label = [origin, destination].filter(Boolean).join(' → ');
      this.routeInfo.append(element('strong', '', routeSummary(this.route) || 'Trajet capturé'));
      if (label) this.routeInfo.append(element('p', 'muted', label));
      if (instructions.length) {
        const steps = element('ol');
        steps.append(...instructions.map(text => element('li', '', text)));
        this.routeSteps.append(element('summary', '', 'Étapes du trajet'), steps);
      }
    }

    syncRoute() {
      if (!this.map || !this.styleReady) return;
      const geometry = this.route && { type: 'LineString', coordinates: this.route.coordinates };
      const data = { type: 'FeatureCollection', features: geometry ? [{ type: 'Feature', properties: {}, geometry }] : [] };
      const existing = this.map.getSource('captured-route');
      if (existing) existing.setData(data);
      else if (geometry) {
        this.map.addSource('captured-route', { type: 'geojson', data });
        const layout = { 'line-cap': 'round', 'line-join': 'round' };
        this.map.addLayer({ id: 'captured-route-outline', type: 'line', source: 'captured-route', layout,
          paint: { 'line-width': 8, 'line-color': this.mapPalette.outline } });
        this.map.addLayer({ id: 'captured-route-line', type: 'line', source: 'captured-route', layout,
          paint: { 'line-width': 5, 'line-color': this.mapPalette.route } });
      }
    }

    fitPoints() {
      if (!this.map || !(this.points.length || this.route) || !this.viewport.clientWidth || !this.viewport.clientHeight) return;
      this.map.resize();
      const padding = Math.min(58, Math.floor(Math.min(this.viewport.clientWidth, this.viewport.clientHeight) / 5));
      const routePoints = this.route?.coordinates.map(([lng, lat]) => ({ lng, lat })) ?? [];
      this.map.fitBounds(boundsOf([...this.points, ...routePoints]), { padding, maxZoom: 13, animate: false });
      this.moved = false;
    }

    select(index, focusOnMap) {
      this.selected = index;
      const selected = this.entries[index];
      this.entries.forEach(({ pin, entry }, i) => {
        pin.setAttribute('aria-pressed', String(i === index));
        entry.setAttribute('aria-pressed', String(i === index));
      });
      this.place.replaceChildren();
      this.place.hidden = !selected;
      if (!selected) return;
      const { name, address, description, lat, lng } = selected.point;
      this.place.append(element('strong', '', name));
      if (address) this.place.append(element('p', '', String(address)));
      if (description) this.place.append(element('p', 'muted', String(description)));
      if (focusOnMap) {
        this.moved = true;
        this.map?.easeTo({ center: [lng, lat], zoom: Math.max(this.map.getZoom(), 11) });
      }
    }

    toggleBasemap() {
      this.status.textContent = '';
      this.setDetailed(!this.detailed);
    }

    setDetailed(value) {
      this.detailed = value;
      this.detail.setAttribute('aria-pressed', String(value));
      this.styleReady = false;
      this.map.setStyle(value ? this.detailStyle : localStyle(this.mapPalette), { diff: false, ...(value && { transformStyle: detailedStyle }) });
    }
  });
}
