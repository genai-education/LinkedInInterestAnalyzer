// DataPersistence Module - Enhanced Storage with IndexedDB
export class DataPersistence {
    constructor() {
        this.dbName = 'LinkedInAnalyzerDB';
        this.dbVersion = 1;
        this.db = null;
        this.storageType = this.detectStorageCapabilities();
        this.initializeStorage();
    }

    detectStorageCapabilities() {
        // Check for IndexedDB support
        if ('indexedDB' in window) {
            return 'indexedDB';
        } else if ('localStorage' in window) {
            return 'localStorage';
        } else {
            return 'memory';
        }
    }

    async initializeStorage() {
        if (this.storageType === 'indexedDB') {
            try {
                await this.initializeIndexedDB();
            } catch (error) {
                console.error('IndexedDB initialization failed:', error);
                this.storageType = 'localStorage';
            }
        }
    }

    async initializeIndexedDB() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, this.dbVersion);

            request.onerror = () => {
                reject(new Error('Failed to open IndexedDB'));
            };

            request.onsuccess = (event) => {
                this.db = event.target.result;
                resolve();
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;

                // Create object stores
                if (!db.objectStoreNames.contains('profiles')) {
                    const profileStore = db.createObjectStore('profiles', { keyPath: 'id' });
                    profileStore.createIndex('name', 'name', { unique: false });
                    profileStore.createIndex('timestamp', 'timestamp', { unique: false });
                    profileStore.createIndex('tags', 'tags', { unique: false, multiEntry: true });
                }

                if (!db.objectStoreNames.contains('analysis')) {
                    const analysisStore = db.createObjectStore('analysis', { keyPath: 'id' });
                    analysisStore.createIndex('profileId', 'profileId', { unique: false });
                    analysisStore.createIndex('type', 'type', { unique: false });
                    analysisStore.createIndex('timestamp', 'timestamp', { unique: false });
                }

                if (!db.objectStoreNames.contains('settings')) {
                    db.createObjectStore('settings', { keyPath: 'key' });
                }

                if (!db.objectStoreNames.contains('exports')) {
                    const exportStore = db.createObjectStore('exports', { keyPath: 'id' });
                    exportStore.createIndex('timestamp', 'timestamp', { unique: false });
                }
            };
        });
    }

    // Generic save/load methods
    async saveData(key, data) {
        switch (this.storageType) {
            case 'indexedDB':
                return this.saveToIndexedDB(key, data);
            case 'localStorage':
                return this.saveToLocalStorage(key, data);
            default:
                return this.saveToMemory(key, data);
        }
    }

    async loadData(key) {
        switch (this.storageType) {
            case 'indexedDB':
                return this.loadFromIndexedDB(key);
            case 'localStorage':
                return this.loadFromLocalStorage(key);
            default:
                return this.loadFromMemory(key);
        }
    }

    // IndexedDB methods
    async saveToIndexedDB(storeName, data) {
        if (!this.db) {
            throw new Error('IndexedDB not initialized');
        }

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([storeName], 'readwrite');
            const store = transaction.objectStore(storeName);

            if (Array.isArray(data)) {
                // Clear existing data and add all
                const clearRequest = store.clear();
                
                clearRequest.onsuccess = () => {
                    data.forEach(item => {
                        store.add(item);
                    });
                };
            } else {
                const request = store.put(data);
                request.onsuccess = () => resolve();
                request.onerror = () => reject(request.error);
            }

            transaction.oncomplete = () => resolve();
            transaction.onerror = () => reject(transaction.error);
        });
    }

    async loadFromIndexedDB(storeName) {
        if (!this.db) {
            throw new Error('IndexedDB not initialized');
        }

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction([storeName], 'readonly');
            const store = transaction.objectStore(storeName);
            const request = store.getAll();

            request.onsuccess = () => {
                resolve(request.result);
            };

            request.onerror = () => {
                reject(request.error);
            };
        });
    }

    // LocalStorage methods
    saveToLocalStorage(key, data) {
        try {
            const serialized = JSON.stringify(data);
            
            // Check storage quota
            if (this.willExceedQuota(serialized)) {
                // Implement data compression or pruning
                const compressed = this.compressData(data);
                localStorage.setItem(key, compressed);
            } else {
                localStorage.setItem(key, serialized);
            }
            
            return Promise.resolve();
        } catch (error) {
            console.error('localStorage save failed:', error);
            return Promise.reject(error);
        }
    }

    loadFromLocalStorage(key) {
        try {
            const data = localStorage.getItem(key);
            if (!data) return null;

            // Check if data is compressed
            if (data.startsWith('COMPRESSED:')) {
                return this.decompressData(data);
            }

            return JSON.parse(data);
        } catch (error) {
            console.error('localStorage load failed:', error);
            return null;
        }
    }

    // Memory storage fallback
    memoryStorage = new Map();

    saveToMemory(key, data) {
        this.memoryStorage.set(key, data);
        return Promise.resolve();
    }

    loadFromMemory(key) {
        return this.memoryStorage.get(key) || null;
    }

    // Utility methods
    willExceedQuota(data) {
        try {
            // Estimate if adding this data will exceed quota
            const currentSize = new Blob(Object.values(localStorage)).size;
            const newDataSize = new Blob([data]).size;
            const estimatedTotal = currentSize + newDataSize;
            
            // Conservative estimate - 5MB limit
            return estimatedTotal > 5 * 1024 * 1024;
        } catch (error) {
            return false;
        }
    }

    compressData(data) {
        // Simple compression using LZ-string algorithm
        // For production, you'd want to use a proper compression library
        const json = JSON.stringify(data);
        const compressed = this.lzCompress(json);
        return 'COMPRESSED:' + compressed;
    }

    decompressData(compressed) {
        const data = compressed.replace('COMPRESSED:', '');
        const decompressed = this.lzDecompress(data);
        return JSON.parse(decompressed);
    }

    // Simplified LZ compression (placeholder - use real library in production)
    lzCompress(str) {
        // This is a placeholder - in production, use lz-string or similar
        return btoa(str);
    }

    lzDecompress(str) {
        // This is a placeholder - in production, use lz-string or similar
        return atob(str);
    }

    // Advanced storage methods
    async searchProfiles(query) {
        if (this.storageType !== 'indexedDB' || !this.db) {
            // Fallback to loading all and filtering
            const profiles = await this.loadData('profiles') || [];
            return profiles.filter(p => 
                p.name.toLowerCase().includes(query.toLowerCase()) ||
                (p.tags && p.tags.some(t => t.toLowerCase().includes(query.toLowerCase())))
            );
        }

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['profiles'], 'readonly');
            const store = transaction.objectStore('profiles');
            const nameIndex = store.index('name');
            const results = [];

            const range = IDBKeyRange.bound(query, query + '\uffff', false, false);
            const request = nameIndex.openCursor(range);

            request.onsuccess = (event) => {
                const cursor = event.target.result;
                if (cursor) {
                    results.push(cursor.value);
                    cursor.continue();
                } else {
                    resolve(results);
                }
            };

            request.onerror = () => {
                reject(request.error);
            };
        });
    }

    async getProfilesByDateRange(startDate, endDate) {
        if (this.storageType !== 'indexedDB' || !this.db) {
            const profiles = await this.loadData('profiles') || [];
            return profiles.filter(p => 
                p.timestamp >= startDate && p.timestamp <= endDate
            );
        }

        return new Promise((resolve, reject) => {
            const transaction = this.db.transaction(['profiles'], 'readonly');
            const store = transaction.objectStore('profiles');
            const timestampIndex = store.index('timestamp');
            const results = [];

            const range = IDBKeyRange.bound(startDate, endDate);
            const request = timestampIndex.openCursor(range);

            request.onsuccess = (event) => {
                const cursor = event.target.result;
                if (cursor) {
                    results.push(cursor.value);
                    cursor.continue();
                } else {
                    resolve(results);
                }
            };

            request.onerror = () => {
                reject(request.error);
            };
        });
    }

    // Export/Import functionality
    async exportAllData() {
        const data = {
            version: '2.0',
            exportDate: new Date().toISOString(),
            profiles: await this.loadData('profiles') || [],
            analysis: await this.loadData('analysis') || [],
            settings: await this.loadData('settings') || []
        };

        // Store export record
        const exportRecord = {
            id: `export_${Date.now()}`,
            timestamp: Date.now(),
            size: JSON.stringify(data).length
        };

        if (this.storageType === 'indexedDB') {
            await this.saveToIndexedDB('exports', exportRecord);
        }

        return data;
    }

    async importData(data) {
        // Validate data structure
        if (!data.version || !data.profiles) {
            throw new Error('Invalid import data format');
        }

        // Backup current data
        const backup = await this.exportAllData();
        
        try {
            // Import profiles
            if (data.profiles) {
                await this.saveData('profiles', data.profiles);
            }

            // Import analysis
            if (data.analysis) {
                await this.saveData('analysis', data.analysis);
            }

            // Import settings
            if (data.settings) {
                await this.saveData('settings', data.settings);
            }

            return {
                success: true,
                imported: {
                    profiles: data.profiles?.length || 0,
                    analysis: data.analysis?.length || 0,
                    settings: data.settings?.length || 0
                }
            };
        } catch (error) {
            // Restore backup on failure
            console.error('Import failed, restoring backup:', error);
            await this.importData(backup);
            throw error;
        }
    }

    // Storage management
    async getStorageInfo() {
        const info = {
            type: this.storageType,
            used: 0,
            available: 0,
            quota: 0
        };

        if (this.storageType === 'indexedDB' && navigator.storage?.estimate) {
            const estimate = await navigator.storage.estimate();
            info.used = estimate.usage || 0;
            info.quota = estimate.quota || 0;
            info.available = info.quota - info.used;
        } else if (this.storageType === 'localStorage') {
            // Estimate localStorage usage
            let used = 0;
            for (let key in localStorage) {
                if (localStorage.hasOwnProperty(key)) {
                    used += localStorage[key].length + key.length;
                }
            }
            info.used = used * 2; // UTF-16 encoding
            info.quota = 5 * 1024 * 1024; // 5MB typical limit
            info.available = info.quota - info.used;
        }

        info.percentUsed = info.quota > 0 ? (info.used / info.quota) * 100 : 0;

        return info;
    }

    async clearOldData(daysToKeep = 30) {
        const cutoffDate = Date.now() - (daysToKeep * 24 * 60 * 60 * 1000);
        
        if (this.storageType === 'indexedDB' && this.db) {
            const transaction = this.db.transaction(['profiles', 'analysis'], 'readwrite');
            
            // Clear old profiles
            const profileStore = transaction.objectStore('profiles');
            const profileIndex = profileStore.index('timestamp');
            const profileRange = IDBKeyRange.upperBound(cutoffDate);
            
            profileIndex.openCursor(profileRange).onsuccess = (event) => {
                const cursor = event.target.result;
                if (cursor) {
                    profileStore.delete(cursor.primaryKey);
                    cursor.continue();
                }
            };

            // Clear old analysis
            const analysisStore = transaction.objectStore('analysis');
            const analysisIndex = analysisStore.index('timestamp');
            const analysisRange = IDBKeyRange.upperBound(cutoffDate);
            
            analysisIndex.openCursor(analysisRange).onsuccess = (event) => {
                const cursor = event.target.result;
                if (cursor) {
                    analysisStore.delete(cursor.primaryKey);
                    cursor.continue();
                }
            };
        } else {
            // Fallback for localStorage
            const profiles = await this.loadData('profiles') || [];
            const filteredProfiles = profiles.filter(p => p.timestamp > cutoffDate);
            await this.saveData('profiles', filteredProfiles);
        }
    }

    // Settings management
    async saveSetting(key, value) {
        if (this.storageType === 'indexedDB' && this.db) {
            const transaction = this.db.transaction(['settings'], 'readwrite');
            const store = transaction.objectStore('settings');
            store.put({ key, value, timestamp: Date.now() });
        } else {
            const settings = await this.loadData('settings') || {};
            settings[key] = value;
            await this.saveData('settings', settings);
        }
    }

    async getSetting(key) {
        if (this.storageType === 'indexedDB' && this.db) {
            return new Promise((resolve, reject) => {
                const transaction = this.db.transaction(['settings'], 'readonly');
                const store = transaction.objectStore('settings');
                const request = store.get(key);
                
                request.onsuccess = () => {
                    resolve(request.result?.value);
                };
                
                request.onerror = () => {
                    reject(request.error);
                };
            });
        } else {
            const settings = await this.loadData('settings') || {};
            return settings[key];
        }
    }

    // Sync functionality (for future cloud sync)
    async prepareSyncData() {
        const lastSync = await this.getSetting('lastSyncTimestamp') || 0;
        const profiles = await this.loadData('profiles') || [];
        const analysis = await this.loadData('analysis') || [];
        
        return {
            profiles: profiles.filter(p => p.timestamp > lastSync),
            analysis: analysis.filter(a => a.timestamp > lastSync),
            lastSync: Date.now()
        };
    }

    async applySyncData(syncData) {
        // This would merge incoming sync data with local data
        // For now, it's a placeholder for future cloud sync features
        console.log('Sync functionality not yet implemented');
    }
} 