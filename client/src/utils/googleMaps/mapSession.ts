import { loadGoogleMaps } from './loader';
import type {
  AdvancedMarkerInstance,
  MapInstance,
  MapLibraries,
  PolylineInstance,
} from './types';

// Advanced markers need a map ID; Google's demo ID works without any setup.
const MAP_ID = 'DEMO_MAP_ID';
const WORLD_VIEW = { lat: 20, lng: 0 };

// A vector map draws its base layer (roads, labels, places) on a <canvas>,
// while markers are separate DOM elements. Softening only the canvas fades the
// background so the markers stand out, without touching the markers themselves.
const MAP_CONTAINER_CLASSES =
  'size-full [&_canvas]:saturate-70 [&_canvas]:brightness-110 [&_canvas]:contrast-90';

/** A live map plus the markers currently drawn on it. */
export interface MapSession {
  libs: MapLibraries;
  map: MapInstance;
  container: HTMLElement;
  /** Markers by coordinate key, with the signature they were last drawn with. */
  markers: Map<string, { marker: AdvancedMarkerInstance; signature: string }>;
  /** The line joining the selected day's attractions, once one is drawn. */
  route: PolylineInstance | null;
}

let sessionPromise: Promise<MapSession> | null = null;

async function createSession(host: HTMLElement): Promise<MapSession> {
  const libs = await loadGoogleMaps();
  const container = document.createElement('div');
  container.className = MAP_CONTAINER_CLASSES;
  host.appendChild(container);
  const map = new libs.maps.Map(container, {
    mapId: MAP_ID,
    center: WORLD_VIEW,
    zoom: 2,
    mapTypeControl: false,
    streetViewControl: false,
    fullscreenControl: false,
  });
  return { libs, map, container, markers: new Map(), route: null };
}

/**
 * Puts the map inside `host`, creating it on first use. Every map
 * initialisation is billed, so the map and its container are created once per
 * page session and simply re-parented each time a map view opens.
 */
export async function attachMapSession(host: HTMLElement): Promise<MapSession> {
  sessionPromise ??= createSession(host).catch((err: unknown) => {
    sessionPromise = null;
    throw err;
  });
  const session = await sessionPromise;
  if (!host.contains(session.container)) {
    host.appendChild(session.container);
  }
  return session;
}

/** Detaches the map from the page (keeping it alive for the next attach). */
export function detachMapSession(): void {
  void sessionPromise?.then(
    session => session.container.remove(),
    () => undefined,
  );
}

/** Test-only: forgets the session so each test creates a fresh map. */
export function __resetMapSessionForTests(): void {
  sessionPromise = null;
}
