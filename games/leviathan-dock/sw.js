const CACHE_PREFIX = 'leviathan-dock-standalone-';
const CACHE_NAME = `${CACHE_PREFIX}v10`;

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/void_leviathan_sprite_512.png',
  './assets/void_leviathan_portrait_512.png',
  './assets/ext_s1_juvenile.png',
  './assets/ext_s2_cruiser.png',
  './assets/ext_s3_frigate.png',
  './assets/ext_s4_carrier.png',
  './assets/ext_s6_titan.png',
  './assets/ext_s7_citadel.png',
  './assets/cutaway_s1_s2.png',
  './assets/cutaway_s3_s4.png',
  './assets/cutaway_s5.png',
  './assets/cutaway_s6_s7.png',
  './assets/chamber_bio_stomach.png',
  './assets/chamber_ore_gland.png',
  './assets/chamber_cryo_tank.png',
  './assets/chamber_gene_vat.png',
  './assets/chamber_bio_capacitor.png',
  './assets/chamber_astro_node.png',
  './assets/chamber_resin_gland.png',
  './assets/chamber_void_vault.png',
  './assets/weapon_torpedo_pod.png',
  './assets/weapon_acid_cannon.png',
  './assets/weapon_wing_arc.png',
  './assets/weapon_escort_hive.png',
  './assets/weapon_gravity_maw.png',
  './assets/weapon_nova_beam.png',
  './assets/target_asteroid.png',
  './assets/target_comet.png',
  './assets/target_wreck.png',
  './assets/target_drone.png',
  './assets/res_biomass.png',
  './assets/res_ore.png',
  './assets/res_ice.png',
  './assets/res_genes.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html')) {
    event.respondWith(networkFirst(request));
    return;
  }
  event.respondWith(staleWhileRevalidate(request));
});

async function networkFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request, { cache: 'no-store' });
    if (response && response.status === 200) {
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = (await cache.match(request)) || (await cache.match('./index.html'));
    if (cached) return cached;
    throw new Error('Offline');
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  const net = fetch(request)
    .then((res) => {
      if (res && res.status === 200 && res.type === 'basic') {
        cache.put(request, res.clone());
      }
      return res;
    })
    .catch(async () => {
      if (cached) return cached;
      throw new Error('Offline');
    });
  return cached || net;
}
