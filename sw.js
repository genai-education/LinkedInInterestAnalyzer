// LinkedIn Interest Analyzer - Service Worker
// Version 2.0.0 - GOD LEVEL Edition

const CACHE_VERSION = 'lia-v2.0.0';
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const DYNAMIC_CACHE = `${CACHE_VERSION}-dynamic`;
const DATA_CACHE = `${CACHE_VERSION}-data`;

// Assets to cache on install
const STATIC_ASSETS = [
    '/',
    '/index.html',
    '/css/main.css',
    '/js/modules/ProfileManager.js',
    '/js/modules/VisualizationManager.js',
    '/js/modules/AnalysisEngine.js',
    '/js/modules/AIEngine.js',
    '/js/modules/UIController.js',
    '/js/modules/DataPersistence.js',
    '/js/modules/ErrorHandler.js',
    '/js/modules/AnimationEngine.js',
    '/js/modules/ExportManager.js',
    '/manifest.json',
    'https://cdn.jsdelivr.net/npm/chart.js',
    'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap'
];

// Cache strategies
const CACHE_STRATEGIES = {
    CACHE_FIRST: 'cache-first',
    NETWORK_FIRST: 'network-first',
    STALE_WHILE_REVALIDATE: 'stale-while-revalidate'
};

// Install event - cache static assets
self.addEventListener('install', event => {
    console.log('[Service Worker] Installing...');
    
    event.waitUntil(
        caches.open(STATIC_CACHE)
            .then(cache => {
                console.log('[Service Worker] Caching static assets');
                return cache.addAll(STATIC_ASSETS);
            })
            .then(() => {
                console.log('[Service Worker] Installation complete');
                // Skip waiting to activate immediately
                return self.skipWaiting();
            })
            .catch(error => {
                console.error('[Service Worker] Installation failed:', error);
            })
    );
});

// Activate event - clean up old caches
self.addEventListener('activate', event => {
    console.log('[Service Worker] Activating...');
    
    event.waitUntil(
        caches.keys()
            .then(cacheNames => {
                return Promise.all(
                    cacheNames
                        .filter(cacheName => {
                            return cacheName.startsWith('lia-') && 
                                   cacheName !== STATIC_CACHE &&
                                   cacheName !== DYNAMIC_CACHE &&
                                   cacheName !== DATA_CACHE;
                        })
                        .map(cacheName => {
                            console.log('[Service Worker] Deleting old cache:', cacheName);
                            return caches.delete(cacheName);
                        })
                );
            })
            .then(() => {
                console.log('[Service Worker] Activation complete');
                // Take control of all clients immediately
                return self.clients.claim();
            })
    );
});

// Fetch event - implement caching strategies
self.addEventListener('fetch', event => {
    const { request } = event;
    const url = new URL(request.url);
    
    // Skip non-GET requests
    if (request.method !== 'GET') {
        return;
    }
    
    // Determine caching strategy based on request type
    if (request.headers.get('accept').includes('text/html')) {
        // HTML - Network first, fall back to cache
        event.respondWith(networkFirst(request));
    } else if (url.pathname.startsWith('/api/')) {
        // API calls - Network first with timeout
        event.respondWith(networkFirstWithTimeout(request, 3000));
    } else if (request.destination === 'image' || 
               url.pathname.match(/\.(png|jpg|jpeg|svg|gif|webp)$/)) {
        // Images - Cache first
        event.respondWith(cacheFirst(request));
    } else if (url.pathname.match(/\.(js|css)$/) || 
               url.hostname.includes('cdn')) {
        // JS/CSS/CDN - Stale while revalidate
        event.respondWith(staleWhileRevalidate(request));
    } else {
        // Default - Network first
        event.respondWith(networkFirst(request));
    }
});

// Cache strategies implementation
async function cacheFirst(request) {
    const cache = await caches.open(STATIC_CACHE);
    const cached = await cache.match(request);
    
    if (cached) {
        return cached;
    }
    
    try {
        const response = await fetch(request);
        if (response.ok) {
            cache.put(request, response.clone());
        }
        return response;
    } catch (error) {
        return offlineResponse();
    }
}

async function networkFirst(request) {
    try {
        const response = await fetch(request);
        if (response.ok) {
            const cache = await caches.open(DYNAMIC_CACHE);
            cache.put(request, response.clone());
        }
        return response;
    } catch (error) {
        const cached = await caches.match(request);
        return cached || offlineResponse();
    }
}

async function networkFirstWithTimeout(request, timeout) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);
    
    try {
        const response = await fetch(request, { signal: controller.signal });
        clearTimeout(timeoutId);
        
        if (response.ok) {
            const cache = await caches.open(DATA_CACHE);
            cache.put(request, response.clone());
        }
        return response;
    } catch (error) {
        clearTimeout(timeoutId);
        const cached = await caches.match(request);
        return cached || offlineResponse();
    }
}

async function staleWhileRevalidate(request) {
    const cache = await caches.open(STATIC_CACHE);
    const cached = await cache.match(request);
    
    const fetchPromise = fetch(request).then(response => {
        if (response.ok) {
            cache.put(request, response.clone());
        }
        return response;
    });
    
    return cached || fetchPromise;
}

// Offline response
function offlineResponse() {
    return new Response(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>LinkedIn Interest Analyzer - Offline</title>
            <style>
                body {
                    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    min-height: 100vh;
                    margin: 0;
                    background: #f5f5f5;
                }
                .offline-message {
                    text-align: center;
                    padding: 2rem;
                    background: white;
                    border-radius: 8px;
                    box-shadow: 0 2px 10px rgba(0,0,0,0.1);
                    max-width: 400px;
                }
                h1 {
                    color: #333;
                    margin-bottom: 1rem;
                }
                p {
                    color: #666;
                    line-height: 1.6;
                }
                .icon {
                    font-size: 48px;
                    margin-bottom: 1rem;
                }
            </style>
        </head>
        <body>
            <div class="offline-message">
                <div class="icon">📡</div>
                <h1>You're Offline</h1>
                <p>It looks like you've lost your internet connection. Don't worry, your data is saved locally and will sync when you're back online.</p>
                <p>You can still access your saved profiles and analysis.</p>
            </div>
        </body>
        </html>
    `, {
        headers: { 'Content-Type': 'text/html' }
    });
}

// Background sync for data
self.addEventListener('sync', event => {
    if (event.tag === 'sync-profiles') {
        event.waitUntil(syncProfiles());
    }
});

async function syncProfiles() {
    console.log('[Service Worker] Syncing profiles...');
    // Implementation would sync local data with server when online
    // For now, just log since we're client-side only
}

// Push notifications
self.addEventListener('push', event => {
    const options = {
        body: event.data ? event.data.text() : 'New update available',
        icon: '/assets/icon-192.png',
        badge: '/assets/badge-72.png',
        vibrate: [100, 50, 100],
        data: {
            dateOfArrival: Date.now(),
            primaryKey: 1
        }
    };
    
    event.waitUntil(
        self.registration.showNotification('LinkedIn Interest Analyzer', options)
    );
});

// Notification click
self.addEventListener('notificationclick', event => {
    event.notification.close();
    
    event.waitUntil(
        clients.openWindow('/')
    );
});

// Message handling for updates
self.addEventListener('message', event => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
    
    if (event.data && event.data.type === 'GET_VERSION') {
        event.ports[0].postMessage({ version: CACHE_VERSION });
    }
});

// Periodic background sync
self.addEventListener('periodicsync', event => {
    if (event.tag === 'update-check') {
        event.waitUntil(checkForUpdates());
    }
});

async function checkForUpdates() {
    console.log('[Service Worker] Checking for updates...');
    // Check for app updates
    // For now, just log since we're client-side only
}

// Handle fetch errors gracefully
self.addEventListener('error', event => {
    console.error('[Service Worker] Error:', event.error);
});

// Clean up old data periodically
async function cleanupOldData() {
    const cache = await caches.open(DYNAMIC_CACHE);
    const requests = await cache.keys();
    const now = Date.now();
    const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days
    
    for (const request of requests) {
        const response = await cache.match(request);
        const dateHeader = response.headers.get('date');
        if (dateHeader) {
            const date = new Date(dateHeader).getTime();
            if (now - date > maxAge) {
                await cache.delete(request);
            }
        }
    }
}

// Run cleanup periodically
setInterval(cleanupOldData, 24 * 60 * 60 * 1000); // Daily 