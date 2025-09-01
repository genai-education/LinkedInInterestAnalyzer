// LinkedIn Interest Analyzer - Bundled Version for File Protocol
// Generated on 2025-07-25T03:47:27.397Z
// This file contains all modules bundled together to work without a web server

(function(window) {
    'use strict';

    // DataPersistence Module
    // DataPersistence Module - Enhanced Storage with IndexedDB
    class DataPersistence {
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

    // AnimationEngine Module
    // AnimationEngine Module - Smooth Animations and Transitions
    class AnimationEngine {
        constructor() {
            this.animations = new Map();
            this.runningAnimations = new Set();
            this.reducedMotion = this.checkReducedMotion();
            this.setupAnimationLibrary();
        }
    
        checkReducedMotion() {
            return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        }
    
        setupAnimationLibrary() {
            // Define reusable animations
            this.animations.set('fadeIn', {
                keyframes: [
                    { opacity: 0 },
                    { opacity: 1 }
                ],
                options: {
                    duration: 300,
                    easing: 'ease-out',
                    fill: 'forwards'
                }
            });
    
            this.animations.set('fadeOut', {
                keyframes: [
                    { opacity: 1 },
                    { opacity: 0 }
                ],
                options: {
                    duration: 300,
                    easing: 'ease-out',
                    fill: 'forwards'
                }
            });
    
            this.animations.set('slideIn', {
                keyframes: [
                    { transform: 'translateY(20px)', opacity: 0 },
                    { transform: 'translateY(0)', opacity: 1 }
                ],
                options: {
                    duration: 400,
                    easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
                    fill: 'forwards'
                }
            });
    
            this.animations.set('slideOut', {
                keyframes: [
                    { transform: 'translateY(0)', opacity: 1 },
                    { transform: 'translateY(-20px)', opacity: 0 }
                ],
                options: {
                    duration: 400,
                    easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
                    fill: 'forwards'
                }
            });
    
            this.animations.set('scaleIn', {
                keyframes: [
                    { transform: 'scale(0.8)', opacity: 0 },
                    { transform: 'scale(1)', opacity: 1 }
                ],
                options: {
                    duration: 300,
                    easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
                    fill: 'forwards'
                }
            });
    
            this.animations.set('pulse', {
                keyframes: [
                    { transform: 'scale(1)' },
                    { transform: 'scale(1.05)' },
                    { transform: 'scale(1)' }
                ],
                options: {
                    duration: 600,
                    easing: 'ease-in-out',
                    iterations: 1
                }
            });
    
            this.animations.set('shake', {
                keyframes: [
                    { transform: 'translateX(0)' },
                    { transform: 'translateX(-10px)' },
                    { transform: 'translateX(10px)' },
                    { transform: 'translateX(-10px)' },
                    { transform: 'translateX(10px)' },
                    { transform: 'translateX(0)' }
                ],
                options: {
                    duration: 600,
                    easing: 'ease-in-out',
                    iterations: 1
                }
            });
    
            this.animations.set('rotate', {
                keyframes: [
                    { transform: 'rotate(0deg)' },
                    { transform: 'rotate(360deg)' }
                ],
                options: {
                    duration: 1000,
                    easing: 'linear',
                    iterations: 1
                }
            });
        }
    
        // Core animation methods
        animate(element, animationName, customOptions = {}) {
            if (!element || this.reducedMotion) {
                return Promise.resolve();
            }
    
            const animation = this.animations.get(animationName);
            if (!animation) {
                console.warn(`Animation '${animationName}' not found`);
                return Promise.resolve();
            }
    
            const options = { ...animation.options, ...customOptions };
            
            return new Promise((resolve) => {
                const anim = element.animate(animation.keyframes, options);
                this.runningAnimations.add(anim);
                
                anim.onfinish = () => {
                    this.runningAnimations.delete(anim);
                    resolve();
                };
                
                anim.oncancel = () => {
                    this.runningAnimations.delete(anim);
                    resolve();
                };
            });
        }
    
        animateMultiple(elements, animationName, options = {}) {
            const promises = Array.from(elements).map((element, index) => {
                const delay = options.stagger ? index * (options.stagger || 50) : 0;
                return this.animate(element, animationName, { ...options, delay });
            });
            
            return Promise.all(promises);
        }
    
        // Specific animation methods
        animateIn(element, type = 'fadeIn') {
            element.style.opacity = '0';
            return this.animate(element, type);
        }
    
        animateOut(element, type = 'fadeOut') {
            return this.animate(element, type).then(() => {
                element.style.display = 'none';
            });
        }
    
        animateModalIn(modal) {
            if (this.reducedMotion) {
                modal.style.opacity = '1';
                return Promise.resolve();
            }
    
            modal.style.opacity = '0';
            modal.style.transform = 'scale(0.9)';
            
            return this.animate(modal, 'scaleIn');
        }
    
        animateModalOut(modal) {
            return this.animate(modal, 'scaleOut', {
                keyframes: [
                    { transform: 'scale(1)', opacity: 1 },
                    { transform: 'scale(0.9)', opacity: 0 }
                ],
                duration: 200
            });
        }
    
        animateNotification(notification) {
            notification.style.transform = 'translateX(100%)';
            
            return this.animate(notification, 'slideInLeft', {
                keyframes: [
                    { transform: 'translateX(100%)', opacity: 0 },
                    { transform: 'translateX(0)', opacity: 1 }
                ],
                duration: 300
            });
        }
    
        animateCard(card, index = 0) {
            card.style.opacity = '0';
            card.style.transform = 'translateY(20px)';
            
            return this.animate(card, 'slideIn', {
                delay: index * 50
            });
        }
    
        animateChart(chartElement) {
            return this.animate(chartElement, 'fadeIn', {
                duration: 800
            });
        }
    
        animateInsights(container) {
            const items = container.querySelectorAll('.insight-item, .prediction-item, .recommendation-item');
            return this.animateMultiple(items, 'slideIn', {
                stagger: 100
            });
        }
    
        // Page transition animations
        initializePageAnimations() {
            // Animate elements on page load
            const animateOnLoad = document.querySelectorAll('[data-animate]');
            
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const animationType = entry.target.dataset.animate || 'fadeIn';
                        this.animate(entry.target, animationType);
                        observer.unobserve(entry.target);
                    }
                });
            }, {
                threshold: 0.1
            });
    
            animateOnLoad.forEach(element => {
                element.style.opacity = '0';
                observer.observe(element);
            });
        }
    
        animateThemeTransition() {
            if (this.reducedMotion) return;
    
            // Create a transition overlay
            const overlay = document.createElement('div');
            overlay.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: var(--background-color);
                z-index: 9999;
                pointer-events: none;
            `;
            document.body.appendChild(overlay);
    
            // Animate the overlay
            this.animate(overlay, 'fadeOut', {
                duration: 600
            }).then(() => {
                overlay.remove();
            });
        }
    
        // Loading animations
        createLoadingSpinner(container) {
            const spinner = document.createElement('div');
            spinner.className = 'loading-spinner';
            spinner.innerHTML = `
                <svg width="50" height="50" viewBox="0 0 50 50">
                    <circle cx="25" cy="25" r="20" fill="none" stroke="currentColor" stroke-width="4" stroke-dasharray="80 20" />
                </svg>
            `;
            
            container.appendChild(spinner);
            
            this.animate(spinner.querySelector('svg'), 'rotate', {
                iterations: Infinity
            });
            
            return spinner;
        }
    
        // Progress animations
        animateProgress(progressBar, fromValue, toValue, duration = 1000) {
            if (this.reducedMotion) {
                progressBar.style.width = `${toValue}%`;
                return Promise.resolve();
            }
    
            const startTime = performance.now();
            
            return new Promise((resolve) => {
                const updateProgress = (currentTime) => {
                    const elapsed = currentTime - startTime;
                    const progress = Math.min(elapsed / duration, 1);
                    
                    const currentValue = fromValue + (toValue - fromValue) * this.easeOutCubic(progress);
                    progressBar.style.width = `${currentValue}%`;
                    
                    if (progress < 1) {
                        requestAnimationFrame(updateProgress);
                    } else {
                        resolve();
                    }
                };
                
                requestAnimationFrame(updateProgress);
            });
        }
    
        // Number counter animation
        animateNumber(element, fromValue, toValue, duration = 1000, format = (n) => Math.round(n)) {
            if (this.reducedMotion) {
                element.textContent = format(toValue);
                return Promise.resolve();
            }
    
            const startTime = performance.now();
            
            return new Promise((resolve) => {
                const updateNumber = (currentTime) => {
                    const elapsed = currentTime - startTime;
                    const progress = Math.min(elapsed / duration, 1);
                    
                    const currentValue = fromValue + (toValue - fromValue) * this.easeOutCubic(progress);
                    element.textContent = format(currentValue);
                    
                    if (progress < 1) {
                        requestAnimationFrame(updateNumber);
                    } else {
                        element.textContent = format(toValue);
                        resolve();
                    }
                };
                
                requestAnimationFrame(updateNumber);
            });
        }
    
        // Scroll animations
        smoothScrollTo(target, duration = 600) {
            const targetElement = typeof target === 'string' ? document.querySelector(target) : target;
            if (!targetElement) return Promise.resolve();
    
            const startPosition = window.pageYOffset;
            const targetPosition = targetElement.getBoundingClientRect().top + startPosition;
            const distance = targetPosition - startPosition;
            const startTime = performance.now();
    
            return new Promise((resolve) => {
                const scrollAnimation = (currentTime) => {
                    const elapsed = currentTime - startTime;
                    const progress = Math.min(elapsed / duration, 1);
                    
                    const currentPosition = startPosition + distance * this.easeInOutCubic(progress);
                    window.scrollTo(0, currentPosition);
                    
                    if (progress < 1) {
                        requestAnimationFrame(scrollAnimation);
                    } else {
                        resolve();
                    }
                };
                
                requestAnimationFrame(scrollAnimation);
            });
        }
    
        // Utility methods
        cancelAllAnimations() {
            this.runningAnimations.forEach(animation => {
                animation.cancel();
            });
            this.runningAnimations.clear();
        }
    
        // Easing functions
        easeOutCubic(t) {
            return 1 - Math.pow(1 - t, 3);
        }
    
        easeInOutCubic(t) {
            return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        }
    
        easeOutElastic(t) {
            const c4 = (2 * Math.PI) / 3;
            return t === 0 ? 0 : t === 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * c4) + 1;
        }
    
        // Special effects
        createRipple(event, container) {
            if (this.reducedMotion) return;
    
            const ripple = document.createElement('div');
            ripple.className = 'ripple-effect';
            
            const rect = container.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height);
            const x = event.clientX - rect.left - size / 2;
            const y = event.clientY - rect.top - size / 2;
            
            ripple.style.cssText = `
                position: absolute;
                width: ${size}px;
                height: ${size}px;
                left: ${x}px;
                top: ${y}px;
                border-radius: 50%;
                background: rgba(255, 255, 255, 0.5);
                pointer-events: none;
                transform: scale(0);
            `;
            
            container.style.position = 'relative';
            container.style.overflow = 'hidden';
            container.appendChild(ripple);
            
            this.animate(ripple, 'rippleExpand', {
                keyframes: [
                    { transform: 'scale(0)', opacity: 1 },
                    { transform: 'scale(4)', opacity: 0 }
                ],
                duration: 600
            }).then(() => {
                ripple.remove();
            });
        }
    
        // Confetti animation for success states
        createConfetti(container) {
            if (this.reducedMotion) return;
    
            const colors = ['#4CAF50', '#2196F3', '#9C27B0', '#FF9800', '#E91E63'];
            const confettiCount = 50;
            
            for (let i = 0; i < confettiCount; i++) {
                const confetti = document.createElement('div');
                confetti.className = 'confetti';
                confetti.style.cssText = `
                    position: absolute;
                    width: 10px;
                    height: 10px;
                    background: ${colors[Math.floor(Math.random() * colors.length)]};
                    left: ${Math.random() * 100}%;
                    top: -10px;
                    opacity: 1;
                    transform: rotate(${Math.random() * 360}deg);
                    pointer-events: none;
                `;
                
                container.appendChild(confetti);
                
                this.animate(confetti, 'confettiFall', {
                    keyframes: [
                        { 
                            transform: `translateY(0) rotate(0deg)`,
                            opacity: 1 
                        },
                        { 
                            transform: `translateY(${window.innerHeight}px) rotate(${Math.random() * 720}deg)`,
                            opacity: 0
                        }
                    ],
                    duration: 2000 + Math.random() * 1000,
                    easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
                    delay: Math.random() * 200
                }).then(() => {
                    confetti.remove();
                });
            }
        }
    
        // Glow effect for highlights
        addGlowEffect(element) {
            if (this.reducedMotion) return;
    
            element.style.boxShadow = '0 0 0 rgba(33, 150, 243, 0)';
            
            return this.animate(element, 'glow', {
                keyframes: [
                    { boxShadow: '0 0 0 rgba(33, 150, 243, 0)' },
                    { boxShadow: '0 0 20px rgba(33, 150, 243, 0.5)' },
                    { boxShadow: '0 0 0 rgba(33, 150, 243, 0)' }
                ],
                duration: 1500,
                iterations: 2
            });
        }
    } 

    // ErrorHandler Module
    // ErrorHandler Module - Comprehensive Error Handling
    class ErrorHandler {
        constructor() {
            this.errorLog = [];
            this.maxLogSize = 100;
            this.errorReportingEnabled = true;
            this.uiController = null;
            this.setupGlobalHandlers();
        }
    
        setUIController(uiController) {
            this.uiController = uiController;
        }
    
        setupGlobalHandlers() {
            // Global error handler
            window.addEventListener('error', (event) => {
                this.handleError({
                    type: 'global-error',
                    message: event.message,
                    filename: event.filename,
                    lineno: event.lineno,
                    colno: event.colno,
                    error: event.error,
                    timestamp: Date.now()
                });
            });
    
            // Promise rejection handler
            window.addEventListener('unhandledrejection', (event) => {
                this.handleError({
                    type: 'unhandled-rejection',
                    reason: event.reason,
                    promise: event.promise,
                    timestamp: Date.now()
                });
            });
    
            // Resource loading errors
            window.addEventListener('error', (event) => {
                if (event.target !== window) {
                    this.handleResourceError(event);
                }
            }, true);
        }
    
        handleError(error) {
            // Log error
            this.logError(error);
    
            // Categorize error
            const category = this.categorizeError(error);
            
            // Determine severity
            const severity = this.determineSeverity(error, category);
    
            // Handle based on severity
            switch (severity) {
                case 'critical':
                    this.handleCriticalError(error);
                    break;
                case 'warning':
                    this.handleWarning(error);
                    break;
                case 'info':
                    this.handleInfo(error);
                    break;
                default:
                    this.handleGenericError(error);
            }
    
            // Report error if enabled
            if (this.errorReportingEnabled && severity !== 'info') {
                this.reportError(error, category, severity);
            }
        }
    
        categorizeError(error) {
            if (error.type === 'network-error' || error.message?.includes('fetch')) {
                return 'network';
            }
            if (error.message?.includes('storage') || error.message?.includes('quota')) {
                return 'storage';
            }
            if (error.message?.includes('permission') || error.message?.includes('denied')) {
                return 'permission';
            }
            if (error.type === 'resource-error') {
                return 'resource';
            }
            if (error.stack?.includes('Chart') || error.stack?.includes('d3')) {
                return 'visualization';
            }
            if (error.stack?.includes('AI') || error.stack?.includes('analysis')) {
                return 'analysis';
            }
            return 'unknown';
        }
    
        determineSeverity(error, category) {
            // Critical errors that break core functionality
            if (category === 'storage' && error.message?.includes('quota exceeded')) {
                return 'critical';
            }
            if (error.message?.includes('Cannot read property') || error.message?.includes('undefined')) {
                return 'critical';
            }
            
            // Warnings that affect user experience
            if (category === 'network') {
                return 'warning';
            }
            if (category === 'resource') {
                return 'warning';
            }
            
            // Informational errors
            if (error.message?.includes('deprecated')) {
                return 'info';
            }
            
            return 'warning';
        }
    
        handleCriticalError(error) {
            console.error('Critical Error:', error);
            
            // Show user-friendly error message
            const userMessage = this.getUserFriendlyMessage(error);
            
            // During initialization, uiController might not be available yet
            if (this.uiController) {
                this.uiController.showNotification(userMessage, 'error', 10000);
            } else if (window.linkedInAnalyzer?.uiController) {
                window.linkedInAnalyzer.uiController.showNotification(userMessage, 'error', 10000);
            } else {
                // Fallback alert
                alert(`Critical Error: ${userMessage}`);
            }
    
            // Attempt recovery
            this.attemptRecovery(error);
        }
    
        handleWarning(error) {
            console.warn('Warning:', error);
            
            const userMessage = this.getUserFriendlyMessage(error);
            
            if (window.linkedInAnalyzer?.uiController) {
                window.linkedInAnalyzer.uiController.showNotification(userMessage, 'warning', 5000);
            }
        }
    
        handleInfo(error) {
            console.info('Info:', error);
            // Usually don't show info-level errors to users
        }
    
        handleGenericError(error) {
            console.error('Error:', error);
            
            if (window.linkedInAnalyzer?.uiController) {
                window.linkedInAnalyzer.uiController.showNotification(
                    'An unexpected error occurred. Please try again.',
                    'error',
                    5000
                );
            }
        }
    
        handleResourceError(event) {
            const resource = event.target;
            const error = {
                type: 'resource-error',
                resourceType: resource.tagName,
                resourceUrl: resource.src || resource.href,
                message: `Failed to load ${resource.tagName} resource`,
                timestamp: Date.now()
            };
    
            this.handleError(error);
        }
    
        handleGlobalError(event) {
            this.handleError({
                type: 'global-error',
                message: event.message || 'Unknown error',
                stack: event.error?.stack,
                timestamp: Date.now()
            });
        }
    
        handleUnhandledRejection(event) {
            this.handleError({
                type: 'promise-rejection',
                reason: event.reason,
                message: event.reason?.message || 'Unhandled promise rejection',
                stack: event.reason?.stack,
                timestamp: Date.now()
            });
        }
    
        getUserFriendlyMessage(error) {
            const messages = {
                'quota exceeded': 'Storage is full. Please export some data or clear old profiles.',
                'network': 'Network connection issue. Please check your internet connection.',
                'permission': 'Permission denied. Please check your browser settings.',
                'resource': 'Failed to load required resources. Please refresh the page.',
                'undefined': 'Something went wrong. Please refresh the page and try again.',
                'visualization': 'Error displaying charts. Please try again.',
                'analysis': 'Error during analysis. Please check your data and try again.'
            };
    
            // Find matching message
            for (const [key, message] of Object.entries(messages)) {
                if (error.message?.toLowerCase().includes(key) || error.type?.includes(key)) {
                    return message;
                }
            }
    
            // Category-based messages
            const category = this.categorizeError(error);
            if (messages[category]) {
                return messages[category];
            }
    
            return 'An unexpected error occurred. Please try again.';
        }
    
        attemptRecovery(error) {
            const category = this.categorizeError(error);
            
            switch (category) {
                case 'storage':
                    this.attemptStorageRecovery();
                    break;
                case 'visualization':
                    this.attemptVisualizationRecovery();
                    break;
                case 'network':
                    this.scheduleRetry();
                    break;
                default:
                    console.log('No automatic recovery available for this error type');
            }
        }
    
        async attemptStorageRecovery() {
            console.log('Attempting storage recovery...');
            
            try {
                // Try to clear old data
                if (window.linkedInAnalyzer?.dataPersistence) {
                    await window.linkedInAnalyzer.dataPersistence.clearOldData(7); // Keep only last 7 days
                    
                    if (window.linkedInAnalyzer?.uiController) {
                        window.linkedInAnalyzer.uiController.showNotification(
                            'Cleared old data to free up storage space.',
                            'success'
                        );
                    }
                }
            } catch (recoveryError) {
                console.error('Storage recovery failed:', recoveryError);
            }
        }
    
        attemptVisualizationRecovery() {
            console.log('Attempting visualization recovery...');
            
            try {
                // Try to reset visualizations
                if (window.linkedInAnalyzer?.visualizationManager) {
                    window.linkedInAnalyzer.visualizationManager.reset();
                    window.linkedInAnalyzer.visualizationManager.refreshVisualizations();
                }
            } catch (recoveryError) {
                console.error('Visualization recovery failed:', recoveryError);
            }
        }
    
        scheduleRetry() {
            // For network errors, we might want to retry after a delay
            console.log('Network error - will retry in 5 seconds');
            // Implementation would depend on what operation failed
        }
    
        logError(error) {
            // Add to error log
            this.errorLog.push({
                ...error,
                id: this.generateErrorId(),
                userAgent: navigator.userAgent,
                url: window.location.href
            });
    
            // Maintain log size
            if (this.errorLog.length > this.maxLogSize) {
                this.errorLog = this.errorLog.slice(-this.maxLogSize);
            }
    
            // Store in localStorage for debugging
            try {
                localStorage.setItem('linkedInAnalyzer_errorLog', JSON.stringify(this.errorLog));
            } catch (e) {
                // Ignore storage errors when logging errors
            }
        }
    
        generateErrorId() {
            return `error_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        }
    
        reportError(error, category, severity) {
            // In a production app, this would send errors to a monitoring service
            // For now, we'll just log it
            console.log('Error Report:', {
                error,
                category,
                severity,
                timestamp: new Date().toISOString(),
                browser: navigator.userAgent,
                url: window.location.href
            });
    
            // You could integrate with services like Sentry, LogRocket, etc.
            // Example:
            // if (window.Sentry) {
            //     window.Sentry.captureException(error.error || new Error(error.message), {
            //         level: severity,
            //         tags: { category }
            //     });
            // }
        }
    
        showUserError(title, message) {
            if (this.uiController) {
                this.uiController.showNotification(
                    `${title}: ${message}`,
                    'error',
                    7000
                );
            } else if (window.linkedInAnalyzer?.uiController) {
                window.linkedInAnalyzer.uiController.showNotification(
                    `${title}: ${message}`,
                    'error',
                    7000
                );
            } else {
                alert(`${title}: ${message}`);
            }
        }
    
        getErrorLog() {
            return this.errorLog;
        }
    
        clearErrorLog() {
            this.errorLog = [];
            try {
                localStorage.removeItem('linkedInAnalyzer_errorLog');
            } catch (e) {
                // Ignore
            }
        }
    
        exportErrorLog() {
            const log = {
                errors: this.errorLog,
                exportDate: new Date().toISOString(),
                appVersion: window.linkedInAnalyzer?.version || 'unknown'
            };
    
            const blob = new Blob([JSON.stringify(log, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `error_log_${Date.now()}.json`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }
    
        // Utility methods for specific error types
        handleNetworkError(error, operation) {
            this.handleError({
                type: 'network-error',
                operation,
                message: error.message || 'Network request failed',
                status: error.status,
                url: error.url,
                timestamp: Date.now()
            });
        }
    
        handleStorageError(error, operation) {
            this.handleError({
                type: 'storage-error',
                operation,
                message: error.message || 'Storage operation failed',
                quota: error.name === 'QuotaExceededError',
                timestamp: Date.now()
            });
        }
    
        handleValidationError(field, message) {
            this.handleError({
                type: 'validation-error',
                field,
                message,
                severity: 'info',
                timestamp: Date.now()
            });
    
            // Show inline validation error
            if (window.linkedInAnalyzer?.uiController) {
                window.linkedInAnalyzer.uiController.showNotification(message, 'warning', 3000);
            }
        }
    
        // Debug mode
        enableDebugMode() {
            this.debugMode = true;
            console.log('Debug mode enabled. All errors will be logged verbosely.');
            
            // Show error count in UI
            const debugPanel = document.createElement('div');
            debugPanel.id = 'errorDebugPanel';
            debugPanel.style.cssText = `
                position: fixed;
                bottom: 20px;
                right: 20px;
                background: rgba(255, 0, 0, 0.9);
                color: white;
                padding: 10px;
                border-radius: 5px;
                font-family: monospace;
                z-index: 9999;
            `;
            debugPanel.innerHTML = `Errors: ${this.errorLog.length}`;
            document.body.appendChild(debugPanel);
    
            // Update count on new errors
            setInterval(() => {
                if (document.getElementById('errorDebugPanel')) {
                    document.getElementById('errorDebugPanel').innerHTML = `Errors: ${this.errorLog.length}`;
                }
            }, 1000);
        }
    
        disableDebugMode() {
            this.debugMode = false;
            const debugPanel = document.getElementById('errorDebugPanel');
            if (debugPanel) {
                debugPanel.remove();
            }
        }
    } 

    // ExportManager Module
    // ExportManager Module - Data Import/Export Functionality
    class ExportManager {
        constructor() {
            this.supportedFormats = ['json', 'csv', 'pdf', 'html'];
            this.fileInput = this.createFileInput();
        }
    
        createFileInput() {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.json,.csv,application/json,text/csv';
            input.style.display = 'none';
            input.multiple = false;
            document.body.appendChild(input);
            return input;
        }
    
        // Export Methods
        async exportProfiles(profiles, format = 'json') {
            switch (format) {
                case 'json':
                    return this.exportAsJSON(profiles);
                case 'csv':
                    return this.exportAsCSV(profiles);
                case 'pdf':
                    return this.exportAsPDF(profiles);
                case 'html':
                    return this.exportAsHTML(profiles);
                default:
                    throw new Error(`Unsupported export format: ${format}`);
            }
        }
    
        exportAsJSON(profiles) {
            const exportData = {
                version: '2.0',
                exportDate: new Date().toISOString(),
                application: 'LinkedIn Interest Analyzer - GOD LEVEL',
                profileCount: profiles.length,
                profiles: profiles.map(profile => ({
                    ...profile,
                    exportMetadata: {
                        hasAIAnalysis: !!profile.aiAnalysis,
                        interestCount: Object.keys(profile.interests || {}).length,
                        skillCount: (profile.skills || []).length
                    }
                }))
            };
    
            const blob = new Blob([JSON.stringify(exportData, null, 2)], {
                type: 'application/json'
            });
    
            this.downloadFile(blob, `linkedin_profiles_${this.getTimestamp()}.json`);
        }
    
        exportAsCSV(profiles) {
            // Create CSV headers
            const headers = [
                'Name',
                'Profile URL',
                'Tags',
                'Timestamp',
                'Top Interest 1',
                'Top Interest 2',
                'Top Interest 3',
                'Top Skill 1',
                'Top Skill 2',
                'Top Skill 3',
                'AI Career Stage',
                'Market Value Score'
            ];
    
            // Create CSV rows
            const rows = profiles.map(profile => {
                const interests = Object.entries(profile.interests || {})
                    .sort(([, a], [, b]) => b - a)
                    .slice(0, 3);
                
                const skills = (profile.skills || [])
                    .slice(0, 3)
                    .map(s => typeof s === 'string' ? s : s.name);
    
                return [
                    this.escapeCSV(profile.name),
                    this.escapeCSV(profile.url || ''),
                    this.escapeCSV((profile.tags || []).join('; ')),
                    new Date(profile.timestamp).toLocaleDateString(),
                    interests[0] ? `${interests[0][0]} (${interests[0][1]}%)` : '',
                    interests[1] ? `${interests[1][0]} (${interests[1][1]}%)` : '',
                    interests[2] ? `${interests[2][0]} (${interests[2][1]}%)` : '',
                    skills[0] || '',
                    skills[1] || '',
                    skills[2] || '',
                    profile.aiAnalysis?.careerStage?.stage || '',
                    profile.aiAnalysis?.marketValue?.score || ''
                ];
            });
    
            // Combine headers and rows
            const csv = [
                headers.join(','),
                ...rows.map(row => row.join(','))
            ].join('\n');
    
            const blob = new Blob([csv], { type: 'text/csv' });
            this.downloadFile(blob, `linkedin_profiles_${this.getTimestamp()}.csv`);
        }
    
        async exportAsPDF(profiles) {
            // For PDF export, we'll create a printable HTML and use browser's print to PDF
            const pdfContent = this.generatePDFContent(profiles);
            
            // Create a new window for printing
            const printWindow = window.open('', '_blank');
            printWindow.document.write(pdfContent);
            printWindow.document.close();
            
            // Wait for content to load then trigger print
            printWindow.onload = () => {
                printWindow.print();
            };
        }
    
        generatePDFContent(profiles) {
            return `
                <!DOCTYPE html>
                <html>
                <head>
                    <title>LinkedIn Interest Analyzer Report</title>
                    <style>
                        @media print {
                            body { margin: 0; font-family: Arial, sans-serif; }
                            .page-break { page-break-after: always; }
                            .no-print { display: none; }
                        }
                        body {
                            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                            line-height: 1.6;
                            color: #333;
                            max-width: 800px;
                            margin: 0 auto;
                            padding: 20px;
                        }
                        h1, h2, h3 { color: #2196F3; }
                        .header {
                            border-bottom: 3px solid #2196F3;
                            padding-bottom: 20px;
                            margin-bottom: 30px;
                        }
                        .profile {
                            margin-bottom: 40px;
                            padding: 20px;
                            border: 1px solid #ddd;
                            border-radius: 8px;
                            background: #f9f9f9;
                        }
                        .interests, .skills {
                            margin: 15px 0;
                        }
                        .interest-bar {
                            display: inline-block;
                            height: 20px;
                            background: #4CAF50;
                            margin-right: 10px;
                            vertical-align: middle;
                        }
                        .skill-tag {
                            display: inline-block;
                            padding: 4px 12px;
                            margin: 4px;
                            background: #2196F3;
                            color: white;
                            border-radius: 16px;
                            font-size: 14px;
                        }
                        .ai-insights {
                            background: #e3f2fd;
                            padding: 15px;
                            border-radius: 8px;
                            margin-top: 15px;
                        }
                        .footer {
                            margin-top: 50px;
                            padding-top: 20px;
                            border-top: 1px solid #ddd;
                            text-align: center;
                            color: #666;
                        }
                    </style>
                </head>
                <body>
                    <div class="header">
                        <h1>LinkedIn Interest Analyzer Report</h1>
                        <p>Generated on: ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}</p>
                        <p>Total Profiles: ${profiles.length}</p>
                    </div>
                    
                    ${profiles.map((profile, index) => `
                        <div class="profile ${index > 0 && index % 3 === 0 ? 'page-break' : ''}">
                            <h2>${profile.name}</h2>
                            ${profile.url ? `<p><strong>URL:</strong> ${profile.url}</p>` : ''}
                            ${profile.tags && profile.tags.length > 0 ? `<p><strong>Tags:</strong> ${profile.tags.join(', ')}</p>` : ''}
                            
                            <div class="interests">
                                <h3>Top Interests</h3>
                                ${Object.entries(profile.interests || {})
                                    .sort(([, a], [, b]) => b - a)
                                    .slice(0, 5)
                                    .map(([interest, score]) => `
                                        <div>
                                            <span class="interest-bar" style="width: ${score * 2}px"></span>
                                            ${interest}: ${score}%
                                        </div>
                                    `).join('')}
                            </div>
                            
                            <div class="skills">
                                <h3>Skills</h3>
                                ${(profile.skills || [])
                                    .slice(0, 10)
                                    .map(skill => `
                                        <span class="skill-tag">
                                            ${typeof skill === 'string' ? skill : skill.name}
                                        </span>
                                    `).join('')}
                            </div>
                            
                            ${profile.aiAnalysis ? `
                                <div class="ai-insights">
                                    <h3>AI Insights</h3>
                                    <p><strong>Career Stage:</strong> ${profile.aiAnalysis.careerStage?.stage || 'Unknown'}</p>
                                    <p><strong>Market Value:</strong> ${profile.aiAnalysis.marketValue?.score || 0}/100</p>
                                    ${profile.aiAnalysis.strengths && profile.aiAnalysis.strengths.length > 0 ? `
                                        <p><strong>Strengths:</strong> ${profile.aiAnalysis.strengths.map(s => s.type).join(', ')}</p>
                                    ` : ''}
                                </div>
                            ` : ''}
                        </div>
                    `).join('')}
                    
                    <div class="footer">
                        <p>LinkedIn Interest Analyzer - GOD LEVEL Edition</p>
                        <p class="no-print">Use your browser's print function to save as PDF</p>
                    </div>
                </body>
                </html>
            `;
        }
    
        exportAsHTML(profiles) {
            const htmlContent = this.generateHTMLReport(profiles);
            const blob = new Blob([htmlContent], { type: 'text/html' });
            this.downloadFile(blob, `linkedin_report_${this.getTimestamp()}.html`);
        }
    
        generateHTMLReport(profiles) {
            return `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="UTF-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <title>LinkedIn Interest Analyzer - Interactive Report</title>
                    <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
                    <style>
                        * { box-sizing: border-box; margin: 0; padding: 0; }
                        body {
                            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                            line-height: 1.6;
                            color: #333;
                            background: #f5f5f5;
                        }
                        .container {
                            max-width: 1200px;
                            margin: 0 auto;
                            padding: 20px;
                        }
                        .header {
                            background: linear-gradient(135deg, #2196F3 0%, #4CAF50 100%);
                            color: white;
                            padding: 40px;
                            border-radius: 12px;
                            margin-bottom: 30px;
                            text-align: center;
                        }
                        .stats-grid {
                            display: grid;
                            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
                            gap: 20px;
                            margin-bottom: 30px;
                        }
                        .stat-card {
                            background: white;
                            padding: 20px;
                            border-radius: 8px;
                            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
                            text-align: center;
                        }
                        .stat-value {
                            font-size: 36px;
                            font-weight: bold;
                            color: #2196F3;
                        }
                        .profile-grid {
                            display: grid;
                            grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
                            gap: 20px;
                        }
                        .profile-card {
                            background: white;
                            border-radius: 8px;
                            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
                            padding: 20px;
                            transition: transform 0.2s;
                        }
                        .profile-card:hover {
                            transform: translateY(-2px);
                            box-shadow: 0 4px 8px rgba(0,0,0,0.15);
                        }
                        .chart-container {
                            position: relative;
                            height: 300px;
                            margin: 20px 0;
                        }
                        .skills-container {
                            display: flex;
                            flex-wrap: wrap;
                            gap: 8px;
                            margin: 10px 0;
                        }
                        .skill-tag {
                            padding: 4px 12px;
                            background: #e3f2fd;
                            color: #1976d2;
                            border-radius: 16px;
                            font-size: 14px;
                        }
                        .search-box {
                            width: 100%;
                            padding: 12px;
                            font-size: 16px;
                            border: 2px solid #ddd;
                            border-radius: 8px;
                            margin-bottom: 20px;
                        }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <div class="header">
                            <h1>LinkedIn Interest Analyzer Report</h1>
                            <p>Interactive Analysis of ${profiles.length} Profiles</p>
                            <p>Generated on ${new Date().toLocaleString()}</p>
                        </div>
                        
                        <div class="stats-grid">
                            <div class="stat-card">
                                <div class="stat-value">${profiles.length}</div>
                                <div>Total Profiles</div>
                            </div>
                            <div class="stat-card">
                                <div class="stat-value">${this.getUniqueSkillsCount(profiles)}</div>
                                <div>Unique Skills</div>
                            </div>
                            <div class="stat-card">
                                <div class="stat-value">${this.getAverageInterestScore(profiles)}%</div>
                                <div>Avg Interest Score</div>
                            </div>
                        </div>
                        
                        <input type="text" class="search-box" id="searchBox" placeholder="Search profiles..." onkeyup="filterProfiles()">
                        
                        <div class="profile-grid" id="profileGrid">
                            ${profiles.map((profile, index) => `
                                <div class="profile-card" data-name="${profile.name.toLowerCase()}">
                                    <h3>${profile.name}</h3>
                                    <div class="chart-container">
                                        <canvas id="chart-${index}"></canvas>
                                    </div>
                                    <div class="skills-container">
                                        ${(profile.skills || []).slice(0, 5).map(skill => 
                                            `<span class="skill-tag">${typeof skill === 'string' ? skill : skill.name}</span>`
                                        ).join('')}
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                    
                    <script>
                        // Initialize charts
                        ${profiles.map((profile, index) => `
                            new Chart(document.getElementById('chart-${index}'), {
                                type: 'radar',
                                data: {
                                    labels: ${JSON.stringify(Object.keys(profile.interests || {}))},
                                    datasets: [{
                                        label: 'Interest Scores',
                                        data: ${JSON.stringify(Object.values(profile.interests || {}))},
                                        backgroundColor: 'rgba(33, 150, 243, 0.2)',
                                        borderColor: 'rgb(33, 150, 243)',
                                        borderWidth: 2
                                    }]
                                },
                                options: {
                                    responsive: true,
                                    maintainAspectRatio: false,
                                    scales: {
                                        r: {
                                            beginAtZero: true,
                                            max: 100
                                        }
                                    },
                                    plugins: {
                                        legend: {
                                            display: false
                                        }
                                    }
                                }
                            });
                        `).join('\n')}
                        
                        // Search functionality
                        function filterProfiles() {
                            const searchValue = document.getElementById('searchBox').value.toLowerCase();
                            const profiles = document.querySelectorAll('.profile-card');
                            
                            profiles.forEach(profile => {
                                const name = profile.getAttribute('data-name');
                                if (name.includes(searchValue)) {
                                    profile.style.display = 'block';
                                } else {
                                    profile.style.display = 'none';
                                }
                            });
                        }
                    </script>
                </body>
                </html>
            `;
        }
    
        // Import Methods
        async importFromFile() {
            return new Promise((resolve, reject) => {
                this.fileInput.onchange = async (event) => {
                    const file = event.target.files[0];
                    if (!file) {
                        reject(new Error('No file selected'));
                        return;
                    }
    
                    try {
                        const data = await this.readFile(file);
                        const parsed = this.parseImportData(data, file.type);
                        resolve(parsed);
                    } catch (error) {
                        console.error('Error processing file:', error);
                        reject(error);
                    } finally {
                        // Reset file input
                        this.fileInput.value = '';
                    }
                };
    
                this.fileInput.click();
            });
        }
    
        async readFile(file) {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                
                reader.onload = (e) => resolve(e.target.result);
                reader.onerror = (e) => reject(new Error('Failed to read file'));
                
                // Accept JSON files
                if (file.type === 'application/json' || 
                    file.name.endsWith('.json') || 
                    file.type === '' && file.name.endsWith('.json')) {
                    reader.readAsText(file);
                } 
                // Accept CSV files
                else if (file.type === 'text/csv' || 
                         file.name.endsWith('.csv') ||
                         file.type === '' && file.name.endsWith('.csv')) {
                    reader.readAsText(file);
                } 
                // Accept plain text files (fallback)
                else if (file.type === 'text/plain' || file.type === '') {
                    reader.readAsText(file);
                }
                else {
                    reject(new Error(`Unsupported file type: ${file.type}. Please use JSON or CSV files.`));
                }
            });
        }
    
        parseImportData(data, fileType) {
            if (fileType === 'application/json' || data.startsWith('{') || data.startsWith('[')) {
                return this.parseJSON(data);
            } else if (fileType === 'text/csv' || data.includes(',')) {
                return this.parseCSV(data);
            } else {
                throw new Error('Unable to determine file format. Please use JSON or CSV files.');
            }
        }
    
        parseJSON(jsonString) {
            try {
                const data = JSON.parse(jsonString);
                
                // Handle different JSON formats
                if (data.profiles && Array.isArray(data.profiles)) {
                    // Our export format
                    return data;
                } else if (Array.isArray(data)) {
                    // Array of profiles
                    return { profiles: data };
                } else if (data.name && data.text) {
                    // Single profile
                    return { profiles: [data] };
                } else {
                    throw new Error('Invalid JSON structure. Expected an array of profiles or a single profile object.');
                }
            } catch (error) {
                if (error.message.includes('JSON')) {
                    throw new Error('Invalid JSON file. Please check the file format.');
                }
                throw error;
            }
        }
    
        parseCSV(csvString) {
            const lines = csvString.split('\n').filter(line => line.trim());
            if (lines.length < 2) {
                throw new Error('CSV file is empty or has no data');
            }
    
            const headers = lines[0].split(',').map(h => h.trim());
            const profiles = [];
    
            for (let i = 1; i < lines.length; i++) {
                const values = this.parseCSVLine(lines[i]);
                if (values.length !== headers.length) continue;
    
                const profile = {
                    name: values[0] || `Profile ${i}`,
                    text: values[1] || '',
                    timestamp: new Date(values[2] || Date.now()).getTime(),
                    interests: {},
                    skills: []
                };
    
                // Parse interests if present
                const interestColumns = headers.filter(h => h.toLowerCase().includes('interest'));
                interestColumns.forEach((col, index) => {
                    const colIndex = headers.indexOf(col);
                    if (values[colIndex]) {
                        const match = values[colIndex].match(/(.+)\s*\((\d+)%?\)/);
                        if (match) {
                            profile.interests[match[1].trim()] = parseInt(match[2]);
                        }
                    }
                });
    
                // Parse skills if present
                const skillColumns = headers.filter(h => h.toLowerCase().includes('skill'));
                skillColumns.forEach(col => {
                    const colIndex = headers.indexOf(col);
                    if (values[colIndex]) {
                        profile.skills.push({ name: values[colIndex].trim() });
                    }
                });
    
                profiles.push(profile);
            }
    
            return { profiles };
        }
    
        parseCSVLine(line) {
            const values = [];
            let current = '';
            let inQuotes = false;
    
            for (let i = 0; i < line.length; i++) {
                const char = line[i];
                
                if (char === '"') {
                    inQuotes = !inQuotes;
                } else if (char === ',' && !inQuotes) {
                    values.push(current.trim());
                    current = '';
                } else {
                    current += char;
                }
            }
            
            values.push(current.trim());
            return values;
        }
    
        // Utility Methods
        escapeCSV(value) {
            if (!value) return '';
            const stringValue = String(value);
            
            // Escape quotes and wrap in quotes if necessary
            if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
                return `"${stringValue.replace(/"/g, '""')}"`;
            }
            
            return stringValue;
        }
    
        getTimestamp() {
            const now = new Date();
            return now.toISOString().replace(/[:.]/g, '-').slice(0, -5);
        }
    
        downloadFile(blob, filename) {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
    
            // Show success notification
            if (window.linkedInAnalyzer?.uiController) {
                window.linkedInAnalyzer.uiController.showNotification(
                    `Successfully exported to ${filename}`,
                    'success'
                );
            }
        }
    
        getUniqueSkillsCount(profiles) {
            const skills = new Set();
            profiles.forEach(profile => {
                (profile.skills || []).forEach(skill => {
                    skills.add(typeof skill === 'string' ? skill : skill.name);
                });
            });
            return skills.size;
        }
    
        getAverageInterestScore(profiles) {
            let total = 0;
            let count = 0;
            
            profiles.forEach(profile => {
                Object.values(profile.interests || {}).forEach(score => {
                    total += score;
                    count++;
                });
            });
            
            return count > 0 ? Math.round(total / count) : 0;
        }
    
        // Export analysis results
        async exportAnalysisResults(analysisData, format = 'json') {
            const exportData = {
                version: '2.0',
                exportDate: new Date().toISOString(),
                analysisType: analysisData.type || 'comprehensive',
                results: analysisData
            };
    
            if (format === 'json') {
                const blob = new Blob([JSON.stringify(exportData, null, 2)], {
                    type: 'application/json'
                });
                this.downloadFile(blob, `analysis_results_${this.getTimestamp()}.json`);
            } else {
                // Could add other formats for analysis results
                throw new Error(`Unsupported analysis export format: ${format}`);
            }
        }
    } 

    // UIController Module
    // UIController Module - Enhanced UI/UX Management
    class UIController {
        constructor(animationEngine) {
            this.animationEngine = animationEngine;
            this.activeModal = null;
            this.notifications = [];
            this.theme = this.loadTheme();
            this.tooltips = new Map();
            this.initializeUI();
        }
    
        initializeUI() {
            this.setupThemeToggle();
            this.setupKeyboardShortcuts();
            this.setupAccessibility();
            this.initializeNotificationContainer();
        }
    
        initializeTheme() {
            const savedTheme = this.loadTheme();
            document.documentElement.setAttribute('data-theme', savedTheme);
            this.updateThemeToggle(savedTheme);
        }
    
        loadTheme() {
            return localStorage.getItem('linkedInAnalyzerTheme') || 'light';
        }
    
        saveTheme(theme) {
            localStorage.setItem('linkedInAnalyzerTheme', theme);
            this.theme = theme;
        }
    
        setupThemeToggle() {
            const existingToggle = document.getElementById('themeToggle');
            if (existingToggle) return;
    
            const toggle = document.createElement('button');
            toggle.id = 'themeToggle';
            toggle.className = 'theme-toggle';
            toggle.innerHTML = `
                <svg class="sun-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <circle cx="12" cy="12" r="5"></circle>
                    <line x1="12" y1="1" x2="12" y2="3"></line>
                    <line x1="12" y1="21" x2="12" y2="23"></line>
                    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
                    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
                    <line x1="1" y1="12" x2="3" y2="12"></line>
                    <line x1="21" y1="12" x2="23" y2="12"></line>
                    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
                    <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
                </svg>
                <svg class="moon-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
                </svg>
            `;
    
            toggle.addEventListener('click', () => this.toggleTheme());
            
            const header = document.querySelector('.header-content');
            if (header) {
                header.appendChild(toggle);
            }
    
            this.updateThemeToggle(this.theme);
        }
    
        toggleTheme() {
            const newTheme = this.theme === 'light' ? 'dark' : 'light';
            document.documentElement.setAttribute('data-theme', newTheme);
            this.saveTheme(newTheme);
            this.updateThemeToggle(newTheme);
            
            if (this.animationEngine) {
                this.animationEngine.animateThemeTransition();
            }
        }
    
        updateThemeToggle(theme) {
            const toggle = document.getElementById('themeToggle');
            if (toggle) {
                toggle.classList.toggle('dark', theme === 'dark');
            }
        }
    
        setupKeyboardShortcuts() {
            document.addEventListener('keydown', (e) => {
                // Ctrl/Cmd + K: Quick search
                if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
                    e.preventDefault();
                    this.showQuickSearch();
                }
                
                // Ctrl/Cmd + N: New profile
                if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
                    e.preventDefault();
                    window.linkedInAnalyzer?.showAddProfileModal();
                }
                
                // Escape: Close modal
                if (e.key === 'Escape' && this.activeModal) {
                    this.closeActiveModal();
                }
            });
        }
    
        setupAccessibility() {
            // Add skip links
            const skipLink = document.createElement('a');
            skipLink.href = '#main-content';
            skipLink.className = 'skip-link';
            skipLink.textContent = 'Skip to main content';
            document.body.insertBefore(skipLink, document.body.firstChild);
    
            // Ensure proper ARIA labels
            this.ensureAriaLabels();
            
            // Set up focus trap for modals
            this.setupFocusTrap();
        }
    
        ensureAriaLabels() {
            // Add ARIA labels to interactive elements
            document.querySelectorAll('button:not([aria-label])').forEach(button => {
                if (!button.textContent.trim() && !button.getAttribute('aria-label')) {
                    button.setAttribute('aria-label', 'Button');
                }
            });
    
            // Add role attributes
            const main = document.querySelector('.main-content');
            if (main) main.setAttribute('role', 'main');
            
            const nav = document.querySelector('.sidebar');
            if (nav) nav.setAttribute('role', 'navigation');
        }
    
        setupFocusTrap() {
            // Will be used when modal is opened
            this.focusableElements = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';
        }
    
        setupResponsiveDesign() {
            // Handle responsive breakpoints
            const checkBreakpoint = () => {
                const width = window.innerWidth;
                document.body.classList.toggle('mobile', width < 768);
                document.body.classList.toggle('tablet', width >= 768 && width < 1024);
                document.body.classList.toggle('desktop', width >= 1024);
            };
    
            window.addEventListener('resize', checkBreakpoint);
            checkBreakpoint();
    
            // Mobile menu toggle
            this.setupMobileMenu();
        }
    
        setupMobileMenu() {
            const menuToggle = document.createElement('button');
            menuToggle.className = 'mobile-menu-toggle';
            menuToggle.innerHTML = `
                <span class="menu-line"></span>
                <span class="menu-line"></span>
                <span class="menu-line"></span>
            `;
            menuToggle.setAttribute('aria-label', 'Toggle menu');
    
            menuToggle.addEventListener('click', () => {
                document.body.classList.toggle('sidebar-open');
            });
    
            const header = document.querySelector('.header');
            if (header && !document.querySelector('.mobile-menu-toggle')) {
                header.appendChild(menuToggle);
            }
        }
    
        initializeTooltips() {
            // Initialize tooltips for elements with data-tooltip
            document.querySelectorAll('[data-tooltip]').forEach(element => {
                this.addTooltip(element, element.dataset.tooltip);
            });
        }
    
        addTooltip(element, text) {
            const tooltip = document.createElement('div');
            tooltip.className = 'tooltip';
            tooltip.textContent = text;
            tooltip.style.position = 'absolute';
            tooltip.style.opacity = '0';
            document.body.appendChild(tooltip);
    
            element.addEventListener('mouseenter', (e) => {
                const rect = element.getBoundingClientRect();
                tooltip.style.left = `${rect.left + rect.width / 2}px`;
                tooltip.style.top = `${rect.top - 35}px`;
                tooltip.style.transform = 'translateX(-50%)';
                tooltip.style.opacity = '1';
            });
    
            element.addEventListener('mouseleave', () => {
                tooltip.style.opacity = '0';
            });
    
            this.tooltips.set(element, tooltip);
        }
    
        // Notification System
        initializeNotificationContainer() {
            if (!document.getElementById('notificationContainer')) {
                const container = document.createElement('div');
                container.id = 'notificationContainer';
                container.className = 'notification-container';
                document.body.appendChild(container);
            }
        }
    
        showNotification(message, type = 'info', duration = 5000) {
            const notification = document.createElement('div');
            notification.className = `notification notification-${type}`;
            
            const icon = this.getNotificationIcon(type);
            
            notification.innerHTML = `
                <div class="notification-icon">${icon}</div>
                <div class="notification-content">
                    <p class="notification-message">${message}</p>
                </div>
                <button class="notification-close" aria-label="Close notification">×</button>
            `;
    
            const container = document.getElementById('notificationContainer');
            container.appendChild(notification);
    
            // Animate in
            requestAnimationFrame(() => {
                notification.classList.add('notification-show');
            });
    
            // Auto dismiss
            const dismissTimer = setTimeout(() => {
                this.dismissNotification(notification);
            }, duration);
    
            // Manual dismiss
            notification.querySelector('.notification-close').addEventListener('click', () => {
                clearTimeout(dismissTimer);
                this.dismissNotification(notification);
            });
    
            this.notifications.push({ element: notification, timer: dismissTimer });
        }
    
        getNotificationIcon(type) {
            const icons = {
                success: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M20 6L9 17l-5-5"></path></svg>',
                error: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>',
                warning: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>',
                info: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>'
            };
            return icons[type] || icons.info;
        }
    
        dismissNotification(notification) {
            notification.classList.remove('notification-show');
            notification.classList.add('notification-hide');
            
            notification.addEventListener('transitionend', () => {
                notification.remove();
                this.notifications = this.notifications.filter(n => n.element !== notification);
            }, { once: true });
        }
    
        // Modal System
        async createModal(options) {
            const {
                title,
                content,
                actions = [],
                size = 'medium',
                closeOnOverlay = true
            } = options;
    
            // Close existing modal
            if (this.activeModal) {
                this.closeActiveModal();
            }
    
            const modal = document.createElement('div');
            modal.className = `modal modal-${size}`;
            
            const modalContent = document.createElement('div');
            modalContent.className = 'modal-content';
            
            modalContent.innerHTML = `
                <div class="modal-header">
                    <h2 class="modal-title">${title}</h2>
                    <button class="modal-close" aria-label="Close modal">
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                            <line x1="18" y1="6" x2="6" y2="18"></line>
                            <line x1="6" y1="6" x2="18" y2="18"></line>
                        </svg>
                    </button>
                </div>
                <div class="modal-body">
                    ${content}
                </div>
                ${actions.length > 0 ? `
                    <div class="modal-footer">
                        ${actions.map((action, index) => `
                            <button class="btn btn-${action.type || 'secondary'}" data-action="${index}">
                                ${action.label}
                            </button>
                        `).join('')}
                    </div>
                ` : ''}
            `;
    
            modal.appendChild(modalContent);
            document.body.appendChild(modal);
    
            // Set up event handlers
            modalContent.querySelector('.modal-close').addEventListener('click', () => {
                this.closeActiveModal();
            });
    
            if (closeOnOverlay) {
                modal.addEventListener('click', (e) => {
                    if (e.target === modal) {
                        this.closeActiveModal();
                    }
                });
            }
    
            // Action buttons
            actions.forEach((action, index) => {
                const button = modalContent.querySelector(`[data-action="${index}"]`);
                if (button && action.handler) {
                    button.addEventListener('click', action.handler);
                }
            });
    
            // Focus management
            this.setupModalFocus(modalContent);
    
            // Store reference
            this.activeModal = modal;
    
            // Animate in
            requestAnimationFrame(() => {
                modal.classList.add('modal-show');
                if (this.animationEngine) {
                    this.animationEngine.animateModalIn(modalContent);
                }
            });
    
            return {
                modal,
                show: () => this.showModal(modal),
                close: () => this.closeModal(modal),
                update: (newContent) => this.updateModalContent(modal, newContent)
            };
        }
    
        setupModalFocus(modalContent) {
            const focusableElements = modalContent.querySelectorAll(this.focusableElements);
            const firstFocusable = focusableElements[0];
            const lastFocusable = focusableElements[focusableElements.length - 1];
    
            // Focus first element
            if (firstFocusable) {
                firstFocusable.focus();
            }
    
            // Trap focus
            modalContent.addEventListener('keydown', (e) => {
                if (e.key === 'Tab') {
                    if (e.shiftKey) {
                        if (document.activeElement === firstFocusable) {
                            e.preventDefault();
                            lastFocusable.focus();
                        }
                    } else {
                        if (document.activeElement === lastFocusable) {
                            e.preventDefault();
                            firstFocusable.focus();
                        }
                    }
                }
            });
        }
    
        showModal(modal) {
            modal.style.display = 'flex';
            requestAnimationFrame(() => {
                modal.classList.add('modal-show');
            });
        }
    
        closeModal(modal) {
            modal.classList.remove('modal-show');
            modal.classList.add('modal-hide');
            
            modal.addEventListener('transitionend', () => {
                modal.remove();
                if (this.activeModal === modal) {
                    this.activeModal = null;
                }
            }, { once: true });
        }
    
        closeActiveModal() {
            if (this.activeModal) {
                this.closeModal(this.activeModal);
            }
        }
    
        updateModalContent(modal, newContent) {
            const modalBody = modal.querySelector('.modal-body');
            if (modalBody) {
                modalBody.innerHTML = newContent;
            }
        }
    
        // Loading States
        async showLoadingState(message = 'Loading...') {
            const loader = document.createElement('div');
            loader.className = 'loading-overlay';
            loader.innerHTML = `
                <div class="loading-spinner">
                    <div class="spinner"></div>
                    <p class="loading-message">${message}</p>
                </div>
            `;
            
            document.body.appendChild(loader);
            
            requestAnimationFrame(() => {
                loader.classList.add('loading-show');
            });
            
            return loader;
        }
    
        hideLoadingState(loader) {
            if (!loader) {
                loader = document.querySelector('.loading-overlay');
            }
            
            if (loader) {
                loader.classList.remove('loading-show');
                loader.addEventListener('transitionend', () => {
                    loader.remove();
                }, { once: true });
            }
        }
    
        // Quick Search
        showQuickSearch() {
            const searchModal = this.createModal({
                title: 'Quick Search',
                content: `
                    <div class="quick-search">
                        <input type="text" id="quickSearchInput" class="search-input" 
                               placeholder="Search profiles, skills, or commands..." autofocus>
                        <div class="search-results" id="quickSearchResults"></div>
                    </div>
                `,
                size: 'small',
                actions: []
            });
    
            const input = document.getElementById('quickSearchInput');
            const results = document.getElementById('quickSearchResults');
    
            input.addEventListener('input', (e) => {
                this.handleQuickSearch(e.target.value, results);
            });
        }
    
        handleQuickSearch(query, resultsContainer) {
            if (!query.trim()) {
                resultsContainer.innerHTML = '';
                return;
            }
    
            // Search through profiles
            const profiles = window.linkedInAnalyzer?.profileManager?.searchProfiles(query) || [];
            
            // Search through commands
            const commands = this.searchCommands(query);
            
            resultsContainer.innerHTML = `
                ${profiles.length > 0 ? `
                    <div class="search-section">
                        <h4>Profiles</h4>
                        ${profiles.map(profile => `
                            <div class="search-result" data-action="view-profile" data-id="${profile.id}">
                                <span class="result-icon">👤</span>
                                <span class="result-text">${profile.name}</span>
                            </div>
                        `).join('')}
                    </div>
                ` : ''}
                ${commands.length > 0 ? `
                    <div class="search-section">
                        <h4>Commands</h4>
                        ${commands.map(cmd => `
                            <div class="search-result" data-action="${cmd.action}">
                                <span class="result-icon">${cmd.icon}</span>
                                <span class="result-text">${cmd.label}</span>
                                <span class="result-shortcut">${cmd.shortcut || ''}</span>
                            </div>
                        `).join('')}
                    </div>
                ` : ''}
                ${profiles.length === 0 && commands.length === 0 ? `
                    <div class="no-results">No results found for "${query}"</div>
                ` : ''}
            `;
    
            // Add click handlers
            resultsContainer.querySelectorAll('.search-result').forEach(result => {
                result.addEventListener('click', () => {
                    const action = result.dataset.action;
                    const id = result.dataset.id;
                    
                    this.closeActiveModal();
                    
                    if (action === 'view-profile' && id) {
                        window.linkedInAnalyzer?.viewProfile(id);
                    } else if (action) {
                        this.executeCommand(action);
                    }
                });
            });
        }
    
        searchCommands(query) {
            const commands = [
                { label: 'Add New Profile', action: 'add-profile', icon: '➕', shortcut: 'Ctrl+N' },
                { label: 'Run Analysis', action: 'run-analysis', icon: '📊' },
                { label: 'Export Data', action: 'export-data', icon: '💾' },
                { label: 'Import Data', action: 'import-data', icon: '📁' },
                { label: 'Toggle Theme', action: 'toggle-theme', icon: '🌓' },
                { label: 'Show Help', action: 'show-help', icon: '❓' }
            ];
            
            return commands.filter(cmd => 
                cmd.label.toLowerCase().includes(query.toLowerCase())
            );
        }
    
        executeCommand(action) {
            switch (action) {
                case 'add-profile':
                    window.linkedInAnalyzer?.showAddProfileModal();
                    break;
                case 'run-analysis':
                    window.linkedInAnalyzer?.runFullAnalysis();
                    break;
                case 'export-data':
                    window.linkedInAnalyzer?.exportData();
                    break;
                case 'import-data':
                    window.linkedInAnalyzer?.importData();
                    break;
                case 'toggle-theme':
                    this.toggleTheme();
                    break;
                case 'show-help':
                    this.showHelp();
                    break;
            }
        }
    
        // Help System
        showHelp() {
            this.createModal({
                title: 'Help & Keyboard Shortcuts',
                content: `
                    <div class="help-content">
                        <h3>Keyboard Shortcuts</h3>
                        <div class="shortcuts-grid">
                            <div class="shortcut-item">
                                <kbd>Ctrl</kbd> + <kbd>K</kbd>
                                <span>Quick Search</span>
                            </div>
                            <div class="shortcut-item">
                                <kbd>Ctrl</kbd> + <kbd>N</kbd>
                                <span>New Profile</span>
                            </div>
                            <div class="shortcut-item">
                                <kbd>Esc</kbd>
                                <span>Close Modal</span>
                            </div>
                        </div>
                        
                        <h3>Features</h3>
                        <ul class="help-features">
                            <li><strong>AI Analysis:</strong> Advanced profile analysis using client-side AI</li>
                            <li><strong>Interest Visualization:</strong> Interactive radar charts and network graphs</li>
                            <li><strong>Profile Comparison:</strong> Compare and combine multiple profiles</li>
                            <li><strong>Advanced Analytics:</strong> Clustering, trends, diversity scores, and more</li>
                            <li><strong>Export/Import:</strong> Save and load your analysis data</li>
                        </ul>
                        
                        <h3>Tips</h3>
                        <ul class="help-tips">
                            <li>Click on profile cards to view detailed analysis</li>
                            <li>Drag nodes in network visualizations to rearrange</li>
                            <li>Use tags to organize profiles</li>
                            <li>Export your data regularly for backup</li>
                        </ul>
                    </div>
                `,
                size: 'large',
                actions: [
                    {
                        label: 'Got it!',
                        type: 'primary',
                        handler: () => this.closeActiveModal()
                    }
                ]
            });
        }
    
        // Stats Display
        updateStats() {
            const stats = window.linkedInAnalyzer?.profileManager?.getStatistics();
            if (!stats) return;
    
            const statsContainer = document.getElementById('statsContainer');
            if (!statsContainer) return;
    
            statsContainer.innerHTML = `
                <div class="stats-grid">
                    <div class="stat-card">
                        <span class="stat-value">${stats.totalProfiles}</span>
                        <span class="stat-label">Total Profiles</span>
                    </div>
                    <div class="stat-card">
                        <span class="stat-value">${stats.topSkills.length}</span>
                        <span class="stat-label">Unique Skills</span>
                    </div>
                    <div class="stat-card">
                        <span class="stat-value">${Object.keys(stats.tagDistribution).length}</span>
                        <span class="stat-label">Tags Used</span>
                    </div>
                    <div class="stat-card">
                        <span class="stat-value">${stats.totalCombined}</span>
                        <span class="stat-label">Combined Profiles</span>
                    </div>
                </div>
            `;
        }
    
        // AI Insights Display
        displayAIInsights(insights) {
            const container = document.getElementById('aiInsightsContainer') || this.createAIInsightsContainer();
            
            container.innerHTML = `
                <div class="ai-insights-wrapper">
                    <h3>🤖 AI Insights</h3>
                    ${this.renderAIInsights(insights)}
                </div>
            `;
    
            if (this.animationEngine) {
                this.animationEngine.animateInsights(container);
            }
        }
    
        createAIInsightsContainer() {
            const container = document.createElement('div');
            container.id = 'aiInsightsContainer';
            container.className = 'ai-insights-container';
            
            const analysisPanel = document.querySelector('.analysis-panel');
            if (analysisPanel) {
                analysisPanel.appendChild(container);
            }
            
            return container;
        }
    
        renderAIInsights(insights) {
            // This method would be expanded based on the specific insights structure
            return `
                <div class="insights-content">
                    <p>AI analysis complete. Check the visualization panels for detailed results.</p>
                </div>
            `;
        }
    
        // Error Display
        showUserError(title, message) {
            this.showNotification(`${title}: ${message}`, 'error');
        }
    
        // Progress Indicators
        showProgress(options) {
            const {
                title = 'Processing...',
                steps = [],
                currentStep = 0
            } = options;
    
            const progressModal = this.createModal({
                title,
                content: `
                    <div class="progress-indicator">
                        <div class="progress-bar">
                            <div class="progress-fill" style="width: ${(currentStep / steps.length) * 100}%"></div>
                        </div>
                        <div class="progress-steps">
                            ${steps.map((step, index) => `
                                <div class="progress-step ${index < currentStep ? 'completed' : index === currentStep ? 'active' : ''}">
                                    ${step}
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `,
                size: 'small',
                closeOnOverlay: false
            });
    
            return {
                update: (step) => {
                    const progressFill = progressModal.modal.querySelector('.progress-fill');
                    const progressSteps = progressModal.modal.querySelectorAll('.progress-step');
                    
                    if (progressFill) {
                        progressFill.style.width = `${(step / steps.length) * 100}%`;
                    }
                    
                    progressSteps.forEach((stepEl, index) => {
                        stepEl.classList.toggle('completed', index < step);
                        stepEl.classList.toggle('active', index === step);
                    });
                },
                close: () => progressModal.close()
            };
        }
    } 

    // ProfileManager Module
    // ProfileManager Module - Enhanced Profile Management
    class ProfileManager {
        constructor(dataPersistence) {
            this.dataPersistence = dataPersistence;
            this.profiles = new Map();
            this.analysisEngine = null;
            this.profilesLoaded = false;
            // Load profiles asynchronously
            this.loadProfiles().then(() => {
                this.profilesLoaded = true;
            });
        }
    
        setAnalysisEngine(engine) {
            this.analysisEngine = engine;
        }
    
        async loadProfiles() {
            try {
                const stored = await this.dataPersistence.loadData('profiles') || [];
                if (Array.isArray(stored)) {
                    stored.forEach(profile => {
                        this.profiles.set(profile.id, profile);
                    });
                }
            } catch (error) {
                console.error('Error loading profiles:', error);
                // Initialize with empty profiles on error
                this.profiles = new Map();
            }
        }
    
        async createProfile(data) {
            const profile = {
                id: this.generateId(),
                name: data.name,
                text: data.text,
                url: data.url || null,
                tags: data.tags || [],
                timestamp: data.timestamp || Date.now(),
                interests: {},
                skills: [],
                experience: [],
                education: [],
                metrics: {},
                version: 1
            };
    
            // Enhanced analysis
            if (this.analysisEngine) {
                const analysis = await this.analysisEngine.analyzeProfileText(profile.text);
                Object.assign(profile, analysis);
            }
    
            this.profiles.set(profile.id, profile);
            await this.saveProfiles();
            
            return profile;
        }
    
        async updateProfile(id, updates) {
            const profile = this.profiles.get(id);
            if (!profile) throw new Error('Profile not found');
    
            // Preserve history
            profile.previousVersions = profile.previousVersions || [];
            profile.previousVersions.push({ ...profile, versionDate: Date.now() });
    
            // Apply updates
            Object.assign(profile, updates);
            profile.version = (profile.version || 1) + 1;
            profile.lastUpdated = Date.now();
    
            // Re-analyze if text changed
            if (updates.text && this.analysisEngine) {
                const analysis = await this.analysisEngine.analyzeProfileText(updates.text);
                Object.assign(profile, analysis);
            }
    
            await this.saveProfiles();
            return profile;
        }
    
        deleteProfile(id) {
            const deleted = this.profiles.delete(id);
            if (deleted) {
                this.saveProfiles();
            }
            return deleted;
        }
    
        getProfile(id) {
            return this.profiles.get(id);
        }
    
        getAllProfiles() {
            return Array.from(this.profiles.values());
        }
    
        getProfilesByTag(tag) {
            return this.getAllProfiles().filter(p => 
                p.tags && p.tags.includes(tag)
            );
        }
    
        searchProfiles(query) {
            const lowercaseQuery = query.toLowerCase();
            return this.getAllProfiles().filter(p => 
                p.name.toLowerCase().includes(lowercaseQuery) ||
                p.text.toLowerCase().includes(lowercaseQuery) ||
                (p.tags && p.tags.some(t => t.toLowerCase().includes(lowercaseQuery)))
            );
        }
    
        async combineProfiles(ids) {
            const profiles = ids.map(id => this.getProfile(id)).filter(Boolean);
            if (profiles.length < 2) throw new Error('Need at least 2 profiles to combine');
    
            const combined = {
                id: this.generateId(),
                name: `Combined: ${profiles.map(p => p.name).join(' + ')}`,
                text: profiles.map(p => p.text).join('\n\n'),
                sourceProfiles: ids,
                isCombined: true,
                timestamp: Date.now()
            };
    
            // Merge interests and skills
            combined.interests = this.mergeInterests(profiles);
            combined.skills = this.mergeSkills(profiles);
            
            // Run analysis on combined profile
            if (this.analysisEngine) {
                const analysis = await this.analysisEngine.analyzeProfileText(combined.text);
                Object.assign(combined, analysis);
            }
    
            this.profiles.set(combined.id, combined);
            await this.saveProfiles();
            
            return combined;
        }
    
        mergeInterests(profiles) {
            const merged = {};
            const categories = new Set();
            
            profiles.forEach(p => {
                if (p.interests) {
                    Object.keys(p.interests).forEach(cat => categories.add(cat));
                }
            });
    
            categories.forEach(cat => {
                const values = profiles
                    .filter(p => p.interests && p.interests[cat])
                    .map(p => p.interests[cat]);
                
                if (values.length > 0) {
                    merged[cat] = {
                        average: values.reduce((a, b) => a + b, 0) / values.length,
                        min: Math.min(...values),
                        max: Math.max(...values),
                        variance: this.calculateVariance(values)
                    };
                }
            });
    
            return merged;
        }
    
        mergeSkills(profiles) {
            const skillMap = new Map();
            
            profiles.forEach(p => {
                if (p.skills) {
                    p.skills.forEach(skill => {
                        if (!skillMap.has(skill.name)) {
                            skillMap.set(skill.name, {
                                name: skill.name,
                                count: 0,
                                totalLevel: 0,
                                categories: new Set()
                            });
                        }
                        
                        const entry = skillMap.get(skill.name);
                        entry.count++;
                        entry.totalLevel += skill.level || 0;
                        if (skill.category) entry.categories.add(skill.category);
                    });
                }
            });
    
            return Array.from(skillMap.values()).map(entry => ({
                name: entry.name,
                level: entry.totalLevel / entry.count,
                frequency: entry.count / profiles.length,
                categories: Array.from(entry.categories)
            })).sort((a, b) => b.frequency - a.frequency);
        }
    
        calculateVariance(values) {
            const mean = values.reduce((a, b) => a + b, 0) / values.length;
            const squaredDiffs = values.map(v => Math.pow(v - mean, 2));
            return Math.sqrt(squaredDiffs.reduce((a, b) => a + b, 0) / values.length);
        }
    
        async importProfiles(data) {
            const imported = [];
            
            for (const profileData of data.profiles || []) {
                try {
                    const profile = await this.createProfile(profileData);
                    imported.push(profile);
                } catch (error) {
                    console.error('Failed to import profile:', profileData.name, error);
                }
            }
    
            return imported;
        }
    
        exportProfiles() {
            return {
                version: '2.0',
                exportDate: new Date().toISOString(),
                profiles: this.getAllProfiles()
            };
        }
    
        getStatistics() {
            const profiles = this.getAllProfiles();
            const stats = {
                totalProfiles: profiles.length,
                totalCombined: profiles.filter(p => p.isCombined).length,
                avgInterests: {},
                topSkills: [],
                tagDistribution: {},
                timeRange: {
                    earliest: null,
                    latest: null
                }
            };
    
            // Calculate average interests
            const interestTotals = {};
            const interestCounts = {};
            
            profiles.forEach(p => {
                if (p.interests) {
                    Object.entries(p.interests).forEach(([cat, value]) => {
                        interestTotals[cat] = (interestTotals[cat] || 0) + (typeof value === 'number' ? value : value.average || 0);
                        interestCounts[cat] = (interestCounts[cat] || 0) + 1;
                    });
                }
    
                // Update time range
                if (!stats.timeRange.earliest || p.timestamp < stats.timeRange.earliest) {
                    stats.timeRange.earliest = p.timestamp;
                }
                if (!stats.timeRange.latest || p.timestamp > stats.timeRange.latest) {
                    stats.timeRange.latest = p.timestamp;
                }
    
                // Count tags
                if (p.tags) {
                    p.tags.forEach(tag => {
                        stats.tagDistribution[tag] = (stats.tagDistribution[tag] || 0) + 1;
                    });
                }
            });
    
            // Calculate averages
            Object.keys(interestTotals).forEach(cat => {
                stats.avgInterests[cat] = interestTotals[cat] / interestCounts[cat];
            });
    
            // Get top skills
            const skillFrequency = {};
            profiles.forEach(p => {
                if (p.skills) {
                    p.skills.forEach(skill => {
                        const name = typeof skill === 'string' ? skill : skill.name;
                        skillFrequency[name] = (skillFrequency[name] || 0) + 1;
                    });
                }
            });
    
            stats.topSkills = Object.entries(skillFrequency)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 10)
                .map(([skill, count]) => ({ skill, count, percentage: (count / profiles.length) * 100 }));
    
            return stats;
        }
    
        generateId() {
            return `profile_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        }
    
        async saveProfiles() {
            await this.dataPersistence.saveData('profiles', this.getAllProfiles());
        }
    
        loadAllProfiles() {
            // If profiles haven't been loaded yet, return empty array
            // This prevents errors during initialization
            if (!this.profilesLoaded) {
                return [];
            }
            return this.getAllProfiles();
        }
    
        updateProfileList() {
            // This will be called by the UI to refresh the profile list
            const event = new CustomEvent('profilesUpdated', { 
                detail: { profiles: this.getAllProfiles() } 
            });
            window.dispatchEvent(event);
        }
    } 

    // AnalysisEngine Module
    // AnalysisEngine Module - Advanced Analysis Algorithms
    class AnalysisEngine {
        constructor() {
            this.interestCategories = [
                'technology', 'business', 'education', 'healthcare', 
                'creative', 'social', 'sports', 'travel', 'food', 'environment',
                'finance', 'science', 'engineering', 'leadership', 'innovation'
            ];
            
            this.aiEngine = null;
        }
    
        setAIEngine(engine) {
            this.aiEngine = engine;
        }
    
        // Helper method to escape special regex characters
        escapeRegexChars(text) {
            return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        }
    
        async analyzeProfileText(text) {
            const analysis = {
                interests: this.extractInterests(text),
                skills: this.extractSkills(text),
                experience: this.extractExperience(text),
                keywords: this.extractKeywords(text),
                sentiment: this.analyzeSentiment(text),
                complexity: this.analyzeComplexity(text)
            };
    
            return analysis;
        }
    
        extractInterests(text) {
            const interests = {};
            
            const interestKeywords = {
                technology: ['tech', 'software', 'programming', 'coding', 'development', 'engineering', 'data', 'AI', 'machine learning', 'cloud', 'digital', 'IT', 'computer', 'algorithm', 'blockchain', 'cybersecurity', 'automation', 'DevOps', 'full-stack', 'backend', 'frontend', 'mobile', 'web', 'database', 'API', 'microservices', 'scalable', 'architecture'],
                business: ['business', 'management', 'leadership', 'strategy', 'marketing', 'sales', 'finance', 'entrepreneur', 'startup', 'consulting', 'operations', 'growth', 'revenue', 'ROI', 'KPI', 'product management', 'agile', 'project management', 'stakeholder', 'B2B', 'SaaS', 'go-to-market', 'analytics', 'metrics'],
                education: ['education', 'learning', 'teaching', 'research', 'academic', 'university', 'school', 'student', 'training', 'curriculum', 'pedagogy', 'knowledge', 'certification', 'degree', 'mentoring', 'coaching', 'workshop', 'seminar', 'conference', 'published', 'papers'],
                healthcare: ['health', 'medical', 'medicine', 'healthcare', 'hospital', 'doctor', 'nurse', 'patient', 'clinical', 'diagnosis', 'treatment', 'wellness', 'pharmaceutical', 'therapy', 'biotech', 'medical device', 'clinical trial'],
                creative: ['design', 'art', 'creative', 'writing', 'music', 'photography', 'film', 'media', 'content', 'visual', 'aesthetic', 'innovation', 'imagination', 'artistic', 'UX', 'UI', 'graphic design', 'branding', 'multimedia', 'storytelling'],
                social: ['social', 'community', 'volunteer', 'nonprofit', 'charity', 'humanitarian', 'activism', 'diversity', 'inclusion', 'culture', 'teamwork', 'collaboration', 'networking', 'communication', 'interpersonal', 'relationship'],
                sports: ['sports', 'fitness', 'athlete', 'training', 'coach', 'team', 'competition', 'exercise', 'wellness', 'performance', 'marathon', 'gym', 'health', 'outdoor', 'recreation'],
                travel: ['travel', 'tourism', 'adventure', 'exploration', 'culture', 'international', 'global', 'destination', 'journey', 'experience', 'abroad', 'languages'],
                food: ['food', 'cooking', 'culinary', 'restaurant', 'chef', 'cuisine', 'beverage', 'nutrition', 'hospitality', 'dining', 'recipe', 'taste', 'gourmet'],
                environment: ['environment', 'sustainability', 'green', 'renewable', 'climate', 'conservation', 'eco', 'carbon', 'energy', 'nature', 'recycling', 'organic'],
                finance: ['finance', 'investment', 'banking', 'trading', 'portfolio', 'assets', 'equity', 'debt', 'capital', 'economics', 'analysis', 'risk', 'accounting'],
                science: ['science', 'research', 'experiment', 'hypothesis', 'data', 'analysis', 'laboratory', 'discovery', 'innovation', 'methodology', 'theory', 'evidence'],
                engineering: ['engineering', 'design', 'systems', 'architecture', 'infrastructure', 'optimization', 'manufacturing', 'process', 'quality', 'reliability', 'efficiency'],
                leadership: ['leadership', 'management', 'director', 'executive', 'CEO', 'president', 'vision', 'strategy', 'decision', 'influence', 'mentor', 'team lead'],
                innovation: ['innovation', 'disruption', 'transformation', 'breakthrough', 'pioneering', 'cutting-edge', 'revolutionary', 'novel', 'creative', 'invention']
            };
    
            // Enhanced scoring with improved algorithm
            const words = text.toLowerCase().split(/\s+/);
            const wordCount = words.length;
            
            Object.entries(interestKeywords).forEach(([category, keywords]) => {
                let score = 0;
                let matchedKeywords = new Set();
                let totalMatches = 0;
                
                keywords.forEach(keyword => {
                    try {
                        const escapedKeyword = this.escapeRegexChars(keyword);
                        const regex = new RegExp(`\\b${escapedKeyword}\\b`, 'gi');
                        const matches = text.match(regex);
                        if (matches) {
                            const matchCount = matches.length;
                            totalMatches += matchCount;
                            
                            // Base score for finding the keyword
                            let keywordScore = 10;
                            
                            // Bonus for multiple occurrences
                            keywordScore += (matchCount - 1) * 5;
                            
                            // Bonus for longer, more specific keywords
                            if (keyword.length > 8) keywordScore += 5;
                            if (keyword.includes(' ')) keywordScore += 3; // Multi-word phrases
                            
                            score += keywordScore;
                            matchedKeywords.add(keyword);
                        }
                    } catch (error) {
                        console.warn(`Regex error for keyword "${keyword}":`, error.message);
                    }
                });
                
                // Moderate bonus for diversity of keywords matched
                const diversityBonus = (matchedKeywords.size / keywords.length) * 15;
                score += diversityBonus;
                
                // Small bonus for match density (capped)
                if (totalMatches > 0) {
                    const density = Math.min((totalMatches / wordCount) * 100, 10);
                    score += density;
                }
                
                // Ensure minimum score for any matches but cap maximum
                if (matchedKeywords.size > 0) {
                    score = Math.max(score, 8);
                    score = Math.min(score, 85); // Cap at 85% to prevent maxing out
                }
                
                interests[category] = Math.round(score);
            });
    
            return interests;
        }
    
        extractSkills(text) {
            const skillPatterns = {
                technical: [
                    'JavaScript', 'Python', 'Java', 'C++', 'React', 'Node.js', 'SQL', 'MongoDB',
                    'AWS', 'Docker', 'Kubernetes', 'Git', 'Machine Learning', 'Data Science',
                    'TypeScript', 'Vue', 'Angular', 'Django', 'Flask', 'TensorFlow'
                ],
                soft: [
                    'leadership', 'communication', 'problem solving', 'teamwork', 'project management',
                    'critical thinking', 'creativity', 'adaptability', 'time management', 'negotiation'
                ],
                tools: [
                    'Excel', 'PowerPoint', 'Photoshop', 'Illustrator', 'Figma', 'Sketch',
                    'Tableau', 'Power BI', 'JIRA', 'Confluence', 'Slack', 'Teams'
                ]
            };
    
            const skills = [];
            
            Object.entries(skillPatterns).forEach(([category, patterns]) => {
                patterns.forEach(pattern => {
                    try {
                        const escapedPattern = this.escapeRegexChars(pattern);
                        const regex = new RegExp(`\\b${escapedPattern}\\b`, 'gi');
                        const matches = text.match(regex);
                        if (matches) {
                            skills.push({
                                name: pattern,
                                category: category,
                                level: this.estimateSkillLevel(text, pattern),
                                mentions: matches.length
                            });
                        }
                    } catch (error) {
                        console.warn(`Regex error for skill pattern "${pattern}":`, error.message);
                    }
                });
            });
    
            return skills.sort((a, b) => b.level - a.level);
        }
    
        estimateSkillLevel(text, skill) {
            const levelIndicators = {
                expert: ['expert', 'advanced', 'senior', 'lead', 'principal', 'architect', 'specialist', 'master'],
                intermediate: ['intermediate', 'proficient', 'experienced', 'solid', 'skilled', 'competent'],
                beginner: ['beginner', 'learning', 'basic', 'fundamental', 'entry', 'junior', 'trainee']
            };
    
            let level = 65; // Default intermediate-high
            let maxLevel = level;
            
            // Escape special regex characters in skill name
            const escapedSkill = this.escapeRegexChars(skill);
            
            // Check for level indicators near the skill
            Object.entries(levelIndicators).forEach(([levelName, indicators]) => {
                indicators.forEach(indicator => {
                    try {
                        const regex = new RegExp(`${indicator}.*${escapedSkill}|${escapedSkill}.*${indicator}`, 'gi');
                        if (regex.test(text)) {
                            const skillLevel = levelName === 'expert' ? 90 : levelName === 'intermediate' ? 70 : 40;
                            maxLevel = Math.max(maxLevel, skillLevel);
                        }
                    } catch (error) {
                        console.warn(`Regex error for skill "${skill}":`, error.message);
                    }
                });
            });
            
            // Check for years of experience
            try {
                const yearRegex = new RegExp(`(\\d+)\\+?\\s*years?.*${escapedSkill}|${escapedSkill}.*?(\\d+)\\+?\\s*years?`, 'gi');
                const yearMatch = text.match(yearRegex);
                if (yearMatch) {
                    const years = parseInt(yearMatch[0].match(/\d+/)[0]);
                    if (years >= 5) maxLevel = Math.max(maxLevel, 85);
                    else if (years >= 3) maxLevel = Math.max(maxLevel, 75);
                    else if (years >= 1) maxLevel = Math.max(maxLevel, 65);
                }
            } catch (error) {
                // Ignore regex errors for year matching
            }
            
            // Bonus for context clues
            const contextWords = ['expertise', 'specialized', 'focus', 'passionate', 'deep knowledge'];
            contextWords.forEach(word => {
                try {
                    const contextRegex = new RegExp(`${word}.*${escapedSkill}|${escapedSkill}.*${word}`, 'gi');
                    if (contextRegex.test(text)) {
                        maxLevel = Math.max(maxLevel, 80);
                    }
                } catch (error) {
                    // Ignore regex errors
                }
            });
    
            return Math.min(maxLevel, 95);
        }
    
        extractExperience(text) {
            const experience = [];
            const yearPattern = /(\d{4})\s*[-–]\s*(\d{4}|present|current)/gi;
            const rolePattern = /([\w\s]+)\s+at\s+([\w\s&,.-]+)/gi;
            
            let match;
            while ((match = yearPattern.exec(text)) !== null) {
                experience.push({
                    startYear: parseInt(match[1]),
                    endYear: match[2].toLowerCase() === 'present' || match[2].toLowerCase() === 'current' 
                        ? new Date().getFullYear() 
                        : parseInt(match[2])
                });
            }
    
            return experience;
        }
    
        extractKeywords(text) {
            // Simple keyword extraction using frequency
            const words = text.toLowerCase()
                .replace(/[^\w\s]/g, '')
                .split(/\s+/)
                .filter(word => word.length > 4); // Filter short words
            
            const frequency = {};
            words.forEach(word => {
                frequency[word] = (frequency[word] || 0) + 1;
            });
    
            return Object.entries(frequency)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 20)
                .map(([word, count]) => ({ word, count }));
        }
    
        analyzeSentiment(text) {
            const positiveWords = ['excellent', 'outstanding', 'achieved', 'successful', 'improved', 'innovated', 'led', 'award', 'promoted'];
            const negativeWords = ['failed', 'difficult', 'challenge', 'problem', 'issue', 'struggle', 'left', 'terminated'];
            
            let positiveCount = 0;
            let negativeCount = 0;
            
            positiveWords.forEach(word => {
                try {
                    const escapedWord = this.escapeRegexChars(word);
                    const matches = text.match(new RegExp(`\\b${escapedWord}\\b`, 'gi'));
                    if (matches) positiveCount += matches.length;
                } catch (error) {
                    console.warn(`Regex error for positive word "${word}":`, error.message);
                }
            });
            
            negativeWords.forEach(word => {
                try {
                    const escapedWord = this.escapeRegexChars(word);
                    const matches = text.match(new RegExp(`\\b${escapedWord}\\b`, 'gi'));
                    if (matches) negativeCount += matches.length;
                } catch (error) {
                    console.warn(`Regex error for negative word "${word}":`, error.message);
                }
            });
            
            const total = positiveCount + negativeCount || 1;
            return {
                positive: (positiveCount / total) * 100,
                negative: (negativeCount / total) * 100,
                neutral: 100 - ((positiveCount + negativeCount) / total) * 100
            };
        }
    
        analyzeComplexity(text) {
            const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
            const words = text.split(/\s+/);
            const avgWordsPerSentence = words.length / (sentences.length || 1);
            const uniqueWords = new Set(words.map(w => w.toLowerCase())).size;
            const lexicalDiversity = uniqueWords / words.length;
            
            return {
                totalWords: words.length,
                totalSentences: sentences.length,
                avgWordsPerSentence: Math.round(avgWordsPerSentence),
                lexicalDiversity: Math.round(lexicalDiversity * 100),
                readabilityScore: Math.max(0, Math.min(100, 100 - (avgWordsPerSentence - 15) * 2))
            };
        }
    
        // Advanced Analysis Features (The 6 TODOs)
    
        // 1. Interest Overlap Matrix
        async calculateInterestOverlapMatrix(profiles) {
            const matrix = [];
            const categories = this.interestCategories;
            
            for (let i = 0; i < profiles.length; i++) {
                matrix[i] = [];
                for (let j = 0; j < profiles.length; j++) {
                    if (i === j) {
                        matrix[i][j] = 1.0;
                    } else {
                        matrix[i][j] = this.calculateProfileSimilarity(profiles[i], profiles[j]);
                    }
                }
            }
    
            return {
                matrix,
                profiles: profiles.map(p => ({ id: p.id, name: p.name })),
                heatmapData: this.generateHeatmapData(matrix, profiles),
                insights: this.generateOverlapInsights(matrix, profiles)
            };
        }
    
        calculateProfileSimilarity(profile1, profile2) {
            const interests1 = profile1.interests || {};
            const interests2 = profile2.interests || {};
            
            // Cosine similarity
            let dotProduct = 0;
            let magnitude1 = 0;
            let magnitude2 = 0;
            
            this.interestCategories.forEach(category => {
                const val1 = interests1[category] || 0;
                const val2 = interests2[category] || 0;
                
                dotProduct += val1 * val2;
                magnitude1 += val1 * val1;
                magnitude2 += val2 * val2;
            });
            
            magnitude1 = Math.sqrt(magnitude1);
            magnitude2 = Math.sqrt(magnitude2);
            
            if (magnitude1 === 0 || magnitude2 === 0) return 0;
            
            return dotProduct / (magnitude1 * magnitude2);
        }
    
        generateHeatmapData(matrix, profiles) {
            const data = [];
            for (let i = 0; i < profiles.length; i++) {
                for (let j = 0; j < profiles.length; j++) {
                    data.push({
                        x: profiles[i].name,
                        y: profiles[j].name,
                        value: Math.round(matrix[i][j] * 100)
                    });
                }
            }
            return data;
        }
    
        generateOverlapInsights(matrix, profiles) {
            const insights = [];
            let maxSimilarity = 0;
            let maxPair = null;
            let minSimilarity = 1;
            let minPair = null;
            
            for (let i = 0; i < profiles.length; i++) {
                for (let j = i + 1; j < profiles.length; j++) {
                    const similarity = matrix[i][j];
                    if (similarity > maxSimilarity) {
                        maxSimilarity = similarity;
                        maxPair = [profiles[i].name, profiles[j].name];
                    }
                    if (similarity < minSimilarity) {
                        minSimilarity = similarity;
                        minPair = [profiles[i].name, profiles[j].name];
                    }
                }
            }
            
            if (maxPair) {
                insights.push(`Most similar profiles: ${maxPair[0]} and ${maxPair[1]} (${Math.round(maxSimilarity * 100)}% similarity)`);
            }
            if (minPair) {
                insights.push(`Most diverse profiles: ${minPair[0]} and ${minPair[1]} (${Math.round(minSimilarity * 100)}% similarity)`);
            }
            
            return insights;
        }
    
        // 2. Growth/Decline Detection
        async analyzeGrowthDeclineTrends(profiles) {
            // Group profiles by person (assuming profiles might have versions)
            const profileGroups = this.groupProfilesByPerson(profiles);
            const trends = [];
            
            Object.entries(profileGroups).forEach(([person, versions]) => {
                if (versions.length > 1) {
                    // Sort by timestamp
                    versions.sort((a, b) => a.timestamp - b.timestamp);
                    
                    const trend = {
                        name: person,
                        periods: [],
                        overallGrowth: {},
                        momentum: {}
                    };
                    
                    for (let i = 1; i < versions.length; i++) {
                        const prev = versions[i - 1];
                        const curr = versions[i];
                        
                        const period = {
                            from: new Date(prev.timestamp).toLocaleDateString(),
                            to: new Date(curr.timestamp).toLocaleDateString(),
                            changes: {}
                        };
                        
                        this.interestCategories.forEach(category => {
                            const prevVal = prev.interests?.[category] || 0;
                            const currVal = curr.interests?.[category] || 0;
                            const change = currVal - prevVal;
                            
                            period.changes[category] = {
                                previous: prevVal,
                                current: currVal,
                                change: change,
                                percentChange: prevVal > 0 ? (change / prevVal) * 100 : 0,
                                trend: change > 5 ? 'growing' : change < -5 ? 'declining' : 'stable'
                            };
                        });
                        
                        trend.periods.push(period);
                    }
                    
                    // Calculate overall trends
                    this.interestCategories.forEach(category => {
                        const first = versions[0].interests?.[category] || 0;
                        const last = versions[versions.length - 1].interests?.[category] || 0;
                        const totalChange = last - first;
                        
                        trend.overallGrowth[category] = {
                            startValue: first,
                            endValue: last,
                            totalChange: totalChange,
                            trend: totalChange > 10 ? 'significant growth' : 
                                   totalChange > 0 ? 'moderate growth' :
                                   totalChange < -10 ? 'significant decline' :
                                   totalChange < 0 ? 'moderate decline' : 'stable'
                        };
                        
                        // Calculate momentum (acceleration)
                        if (trend.periods.length > 1) {
                            const recentChange = trend.periods[trend.periods.length - 1].changes[category]?.change || 0;
                            const previousChange = trend.periods[trend.periods.length - 2]?.changes[category]?.change || 0;
                            trend.momentum[category] = recentChange > previousChange ? 'accelerating' : 
                                                      recentChange < previousChange ? 'decelerating' : 'steady';
                        }
                    });
                    
                    trends.push(trend);
                }
            });
            
            return {
                trends,
                insights: this.generateTrendInsights(trends),
                recommendations: this.generateTrendRecommendations(trends)
            };
        }
    
        groupProfilesByPerson(profiles) {
            const groups = {};
            
            profiles.forEach(profile => {
                // Try to identify same person by name similarity or explicit versioning
                const baseName = profile.name.replace(/\s*v\d+|\s*\(\d+\)|\s*-\s*Updated/gi, '').trim();
                
                if (!groups[baseName]) {
                    groups[baseName] = [];
                }
                groups[baseName].push(profile);
            });
            
            return groups;
        }
    
        generateTrendInsights(trends) {
            const insights = [];
            
            trends.forEach(trend => {
                // Find fastest growing interests
                const growthRates = Object.entries(trend.overallGrowth)
                    .filter(([, data]) => data.totalChange > 0)
                    .sort(([, a], [, b]) => b.totalChange - a.totalChange);
                    
                if (growthRates.length > 0) {
                    insights.push(`${trend.name}'s fastest growing interest: ${growthRates[0][0]} (+${growthRates[0][1].totalChange} points)`);
                }
                
                // Find declining interests
                const decliningInterests = Object.entries(trend.overallGrowth)
                    .filter(([, data]) => data.totalChange < -5)
                    .map(([category]) => category);
                    
                if (decliningInterests.length > 0) {
                    insights.push(`${trend.name} shows declining interest in: ${decliningInterests.join(', ')}`);
                }
            });
            
            return insights;
        }
    
        generateTrendRecommendations(trends) {
            const recommendations = [];
            
            trends.forEach(trend => {
                // Recommend based on momentum
                const accelerating = Object.entries(trend.momentum)
                    .filter(([, momentum]) => momentum === 'accelerating')
                    .map(([category]) => category);
                    
                if (accelerating.length > 0) {
                    recommendations.push({
                        profile: trend.name,
                        type: 'opportunity',
                        message: `Consider deepening expertise in ${accelerating.join(', ')} - showing accelerating growth`
                    });
                }
            });
            
            return recommendations;
        }
    
        // 3. Archetype Detection
        async detectProfessionalArchetypes(profiles) {
            const archetypes = {
                'Technical Leader': {
                    requiredInterests: { technology: 70, leadership: 60 },
                    requiredSkills: ['management', 'architecture', 'team lead'],
                    description: 'Combines deep technical expertise with leadership capabilities'
                },
                'Creative Innovator': {
                    requiredInterests: { creative: 70, innovation: 60 },
                    requiredSkills: ['design', 'creativity', 'innovation'],
                    description: 'Drives innovation through creative problem-solving'
                },
                'Business Strategist': {
                    requiredInterests: { business: 80, leadership: 60 },
                    requiredSkills: ['strategy', 'management', 'analysis'],
                    description: 'Focuses on business growth and strategic planning'
                },
                'Social Entrepreneur': {
                    requiredInterests: { social: 70, business: 50, innovation: 50 },
                    requiredSkills: ['leadership', 'community', 'innovation'],
                    description: 'Combines business acumen with social impact'
                },
                'Data Scientist': {
                    requiredInterests: { technology: 70, science: 60 },
                    requiredSkills: ['data science', 'machine learning', 'analysis'],
                    description: 'Extracts insights from complex data'
                },
                'Digital Nomad': {
                    requiredInterests: { travel: 70, technology: 50 },
                    requiredSkills: ['remote', 'digital', 'adaptability'],
                    description: 'Location-independent professional'
                },
                'Healthcare Innovator': {
                    requiredInterests: { healthcare: 70, innovation: 50, technology: 40 },
                    requiredSkills: ['medical', 'research', 'innovation'],
                    description: 'Advancing healthcare through innovation'
                },
                'Education Transformer': {
                    requiredInterests: { education: 70, innovation: 50 },
                    requiredSkills: ['teaching', 'curriculum', 'technology'],
                    description: 'Revolutionizing learning and education'
                }
            };
    
            const detectedArchetypes = [];
            
            profiles.forEach(profile => {
                const profileArchetypes = [];
                
                Object.entries(archetypes).forEach(([archetypeName, criteria]) => {
                    let score = 0;
                    let matches = 0;
                    
                    // Check interest requirements
                    Object.entries(criteria.requiredInterests).forEach(([interest, minScore]) => {
                        if (profile.interests && profile.interests[interest] >= minScore) {
                            score += profile.interests[interest];
                            matches++;
                        }
                    });
                    
                    // Check skill requirements
                    const profileSkills = (profile.skills || []).map(s => 
                        typeof s === 'string' ? s.toLowerCase() : s.name?.toLowerCase()
                    );
                    
                    criteria.requiredSkills.forEach(reqSkill => {
                        if (profileSkills.some(skill => skill?.includes(reqSkill.toLowerCase()))) {
                            score += 20;
                            matches++;
                        }
                    });
                    
                    const matchPercentage = (matches / (Object.keys(criteria.requiredInterests).length + criteria.requiredSkills.length)) * 100;
                    
                    if (matchPercentage >= 60) {
                        profileArchetypes.push({
                            archetype: archetypeName,
                            matchScore: Math.round(matchPercentage),
                            confidence: score / 10,
                            description: criteria.description
                        });
                    }
                });
                
                if (profileArchetypes.length > 0) {
                    detectedArchetypes.push({
                        profile: profile.name,
                        profileId: profile.id,
                        archetypes: profileArchetypes.sort((a, b) => b.matchScore - a.matchScore),
                        primaryArchetype: profileArchetypes[0]?.archetype
                    });
                }
            });
            
            return {
                detectedArchetypes,
                archetypeDistribution: this.calculateArchetypeDistribution(detectedArchetypes),
                insights: this.generateArchetypeInsights(detectedArchetypes)
            };
        }
    
        calculateArchetypeDistribution(detectedArchetypes) {
            const distribution = {};
            
            detectedArchetypes.forEach(detection => {
                detection.archetypes.forEach(arch => {
                    distribution[arch.archetype] = (distribution[arch.archetype] || 0) + 1;
                });
            });
            
            return Object.entries(distribution)
                .sort(([, a], [, b]) => b - a)
                .map(([archetype, count]) => ({ archetype, count, percentage: (count / detectedArchetypes.length) * 100 }));
        }
    
        generateArchetypeInsights(detectedArchetypes) {
            const insights = [];
            const archetypeCounts = {};
            
            detectedArchetypes.forEach(detection => {
                if (detection.primaryArchetype) {
                    archetypeCounts[detection.primaryArchetype] = (archetypeCounts[detection.primaryArchetype] || 0) + 1;
                }
            });
            
            const mostCommon = Object.entries(archetypeCounts)
                .sort(([, a], [, b]) => b - a)[0];
                
            if (mostCommon) {
                insights.push(`Most common archetype: ${mostCommon[0]} (${mostCommon[1]} profiles)`);
            }
            
            // Find multi-archetype profiles
            const multiArchetype = detectedArchetypes.filter(d => d.archetypes.length > 1);
            if (multiArchetype.length > 0) {
                insights.push(`${multiArchetype.length} profiles show multiple archetypes, indicating versatile professionals`);
            }
            
            return insights;
        }
    
        // 4. Diversity Score
        async calculateDiversityMetrics(profiles) {
            const metrics = {
                interestDiversity: this.calculateInterestDiversity(profiles),
                skillDiversity: this.calculateSkillDiversity(profiles),
                experienceDiversity: this.calculateExperienceDiversity(profiles),
                overallScore: 0,
                insights: [],
                recommendations: []
            };
            
            // Calculate overall diversity score
            metrics.overallScore = (
                metrics.interestDiversity.score + 
                metrics.skillDiversity.score + 
                metrics.experienceDiversity.score
            ) / 3;
            
            // Generate insights
            metrics.insights = this.generateDiversityInsights(metrics, profiles);
            metrics.recommendations = this.generateDiversityRecommendations(metrics);
            
            return metrics;
        }
    
        calculateInterestDiversity(profiles) {
            const interestVectors = profiles.map(p => 
                this.interestCategories.map(cat => p.interests?.[cat] || 0)
            );
            
            // Calculate variance for each interest category
            const variances = [];
            for (let i = 0; i < this.interestCategories.length; i++) {
                const values = interestVectors.map(vec => vec[i]);
                const mean = values.reduce((a, b) => a + b, 0) / values.length;
                const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
                variances.push(variance);
            }
            
            // Calculate normalized diversity score (0-100)
            const avgVariance = variances.reduce((a, b) => a + b, 0) / variances.length;
            // Scale variance to 0-100 range more reasonably
            const score = Math.min(100, Math.sqrt(avgVariance) * 3);
            
            return {
                score: Math.round(score),
                categoryVariances: Object.fromEntries(
                    this.interestCategories.map((cat, i) => [cat, variances[i]])
                ),
                interpretation: score > 70 ? 'High diversity' : score > 40 ? 'Moderate diversity' : 'Low diversity'
            };
        }
    
        calculateSkillDiversity(profiles) {
            const allSkills = new Set();
            const skillCounts = {};
            
            profiles.forEach(profile => {
                (profile.skills || []).forEach(skill => {
                    const skillName = typeof skill === 'string' ? skill : skill.name;
                    allSkills.add(skillName);
                    skillCounts[skillName] = (skillCounts[skillName] || 0) + 1;
                });
            });
            
            // Calculate Shannon diversity index
            const total = Object.values(skillCounts).reduce((a, b) => a + b, 0);
            let shannonIndex = 0;
            
            Object.values(skillCounts).forEach(count => {
                const proportion = count / total;
                if (proportion > 0) {
                    shannonIndex -= proportion * Math.log(proportion);
                }
            });
            
            const maxDiversity = Math.log(allSkills.size);
            const score = maxDiversity > 0 ? (shannonIndex / maxDiversity) * 100 : 0;
            
            return {
                score: Math.round(score),
                uniqueSkills: allSkills.size,
                skillDistribution: Object.entries(skillCounts)
                    .sort(([, a], [, b]) => b - a)
                    .slice(0, 10),
                interpretation: score > 70 ? 'Highly diverse skill set' : score > 40 ? 'Moderately diverse' : 'Concentrated skills'
            };
        }
    
        calculateExperienceDiversity(profiles) {
            const industries = new Set();
            const roles = new Set();
            const experienceLevels = { junior: 0, mid: 0, senior: 0 };
            
            profiles.forEach(profile => {
                // Extract industries from text
                const industryKeywords = ['technology', 'finance', 'healthcare', 'education', 'retail', 'manufacturing'];
                industryKeywords.forEach(industry => {
                    if (profile.text?.toLowerCase().includes(industry)) {
                        industries.add(industry);
                    }
                });
                
                // Estimate experience level
                const yearsExp = this.estimateYearsOfExperience(profile);
                if (yearsExp < 3) experienceLevels.junior++;
                else if (yearsExp < 8) experienceLevels.mid++;
                else experienceLevels.senior++;
            });
            
            // More realistic scoring based on actual diversity
            const industryScore = Math.min(industries.size * 15, 60); // Cap industry diversity
            const levelVariance = this.calculateVariance(Object.values(experienceLevels));
            const levelScore = Math.min(levelVariance * 8, 40); // Cap level diversity
            const score = industryScore + levelScore;
            
            return {
                score: Math.min(Math.round(score), 85), // Cap at 85%
                industries: Array.from(industries),
                experienceMix: experienceLevels,
                interpretation: industries.size > 3 ? 'Cross-industry team' : 'Industry-focused team'
            };
        }
    
        estimateYearsOfExperience(profile) {
            if (!profile.experience || profile.experience.length === 0) return 5; // Default
            
            const years = profile.experience.reduce((total, exp) => {
                return total + (exp.endYear - exp.startYear);
            }, 0);
            
            return years;
        }
    
        calculateVariance(values) {
            if (values.length === 0) return 0;
            const mean = values.reduce((a, b) => a + b, 0) / values.length;
            const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
            return Math.sqrt(variance);
        }
    
        generateDiversityInsights(metrics, profiles) {
            const insights = [];
            
            if (metrics.interestDiversity.score > 70) {
                insights.push('Team shows high interest diversity, indicating complementary perspectives');
            }
            
            if (metrics.skillDiversity.uniqueSkills > profiles.length * 5) {
                insights.push(`Rich skill diversity with ${metrics.skillDiversity.uniqueSkills} unique skills across ${profiles.length} profiles`);
            }
            
            const balancedExperience = Object.values(metrics.experienceDiversity.experienceMix);
            if (Math.min(...balancedExperience) > 0) {
                insights.push('Good mix of experience levels from junior to senior');
            }
            
            return insights;
        }
    
        generateDiversityRecommendations(metrics) {
            const recommendations = [];
            
            if (metrics.interestDiversity.score < 40) {
                recommendations.push('Consider adding profiles with different interest areas for better diversity');
            }
            
            if (metrics.skillDiversity.score < 50) {
                recommendations.push('Team could benefit from more diverse skill sets');
            }
            
            if (metrics.experienceDiversity.industries.length < 2) {
                recommendations.push('Consider cross-industry perspectives for innovation');
            }
            
            return recommendations;
        }
    
        // 5. Outlier Detection
        async detectOutlierProfiles(profiles) {
            const outliers = {
                statistical: [],
                unique: [],
                exceptional: [],
                insights: []
            };
            
            // Statistical outliers based on interest patterns
            const interestMatrix = profiles.map(p => 
                this.interestCategories.map(cat => p.interests?.[cat] || 0)
            );
            
            // Calculate z-scores for each profile
            profiles.forEach((profile, index) => {
                const zScores = this.calculateZScores(interestMatrix[index], interestMatrix);
                const maxZScore = Math.max(...zScores.map(Math.abs));
                
                if (maxZScore > 2) { // 2 standard deviations
                    outliers.statistical.push({
                        profile: profile.name,
                        profileId: profile.id,
                        outlierScore: maxZScore,
                        outlierCategories: this.interestCategories.filter((cat, i) => Math.abs(zScores[i]) > 2),
                        reason: 'Statistical outlier in interest distribution'
                    });
                }
            });
            
            // Unique skill combinations
            profiles.forEach(profile => {
                const skills = (profile.skills || []).map(s => 
                    typeof s === 'string' ? s : s.name
                );
                
                // Find rare skill combinations
                const skillPairs = [];
                for (let i = 0; i < skills.length; i++) {
                    for (let j = i + 1; j < skills.length; j++) {
                        skillPairs.push([skills[i], skills[j]].sort().join('+'));
                    }
                }
                
                // Count how many other profiles have these combinations
                const uniqueCombos = skillPairs.filter(combo => {
                    const count = profiles.filter(p => {
                        const pSkills = (p.skills || []).map(s => typeof s === 'string' ? s : s.name);
                        const [skill1, skill2] = combo.split('+');
                        return pSkills.includes(skill1) && pSkills.includes(skill2);
                    }).length;
                    return count === 1;
                });
                
                if (uniqueCombos.length > 0) {
                    outliers.unique.push({
                        profile: profile.name,
                        profileId: profile.id,
                        uniqueCombinations: uniqueCombos,
                        reason: 'Unique skill combinations'
                    });
                }
            });
            
            // Exceptional profiles (top performers)
            profiles.forEach(profile => {
                const totalInterestScore = Object.values(profile.interests || {})
                    .reduce((sum, val) => sum + val, 0);
                const avgInterestScore = totalInterestScore / this.interestCategories.length;
                
                if (avgInterestScore > 80) {
                    outliers.exceptional.push({
                        profile: profile.name,
                        profileId: profile.id,
                        avgScore: avgInterestScore,
                        topCategories: Object.entries(profile.interests || {})
                            .filter(([, score]) => score > 90)
                            .map(([cat]) => cat),
                        reason: 'Exceptionally high scores across multiple categories'
                    });
                }
            });
            
            // Generate insights
            outliers.insights = this.generateOutlierInsights(outliers, profiles);
            
            return outliers;
        }
    
        calculateZScores(values, matrix) {
            const zScores = [];
            
            for (let i = 0; i < values.length; i++) {
                const columnValues = matrix.map(row => row[i]);
                const mean = columnValues.reduce((a, b) => a + b, 0) / columnValues.length;
                const variance = columnValues.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / columnValues.length;
                const stdDev = Math.sqrt(variance);
                
                const zScore = stdDev > 0 ? (values[i] - mean) / stdDev : 0;
                zScores.push(zScore);
            }
            
            return zScores;
        }
    
        generateOutlierInsights(outliers, profiles) {
            const insights = [];
            
            if (outliers.statistical.length > 0) {
                insights.push(`${outliers.statistical.length} statistical outliers detected with unusual interest patterns`);
            }
            
            if (outliers.unique.length > 0) {
                const totalUnique = outliers.unique.reduce((sum, o) => sum + o.uniqueCombinations.length, 0);
                insights.push(`${totalUnique} unique skill combinations found across ${outliers.unique.length} profiles`);
            }
            
            if (outliers.exceptional.length > 0) {
                insights.push(`${outliers.exceptional.length} exceptional profiles with outstanding scores`);
            }
            
            const outlierPercentage = ((outliers.statistical.length + outliers.unique.length + outliers.exceptional.length) / profiles.length) * 100;
            insights.push(`${Math.round(outlierPercentage)}% of profiles show outlier characteristics`);
            
            return insights;
        }
    
        // 6. Correlation Analysis
        async analyzeInterestCorrelations(profiles) {
            const correlations = {
                matrix: this.calculateCorrelationMatrix(profiles),
                strongPositive: [],
                strongNegative: [],
                clusters: [],
                insights: []
            };
            
            // Find strong correlations
            const threshold = 0.7;
            for (let i = 0; i < this.interestCategories.length; i++) {
                for (let j = i + 1; j < this.interestCategories.length; j++) {
                    const correlation = correlations.matrix[i][j];
                    
                    if (correlation > threshold) {
                        correlations.strongPositive.push({
                            interest1: this.interestCategories[i],
                            interest2: this.interestCategories[j],
                            correlation: correlation,
                            interpretation: 'People interested in ' + this.interestCategories[i] + 
                                          ' tend to also be interested in ' + this.interestCategories[j]
                        });
                    } else if (correlation < -threshold) {
                        correlations.strongNegative.push({
                            interest1: this.interestCategories[i],
                            interest2: this.interestCategories[j],
                            correlation: correlation,
                            interpretation: 'People interested in ' + this.interestCategories[i] + 
                                          ' tend to be less interested in ' + this.interestCategories[j]
                        });
                    }
                }
            }
            
            // Identify interest clusters using correlation
            correlations.clusters = this.identifyInterestClusters(correlations.matrix);
            
            // Generate insights
            correlations.insights = this.generateCorrelationInsights(correlations);
            
            // Add predictive power
            correlations.predictions = this.generateInterestPredictions(correlations, profiles);
            
            return correlations;
        }
    
        calculateCorrelationMatrix(profiles) {
            const matrix = [];
            
            for (let i = 0; i < this.interestCategories.length; i++) {
                matrix[i] = [];
                for (let j = 0; j < this.interestCategories.length; j++) {
                    if (i === j) {
                        matrix[i][j] = 1;
                    } else {
                        matrix[i][j] = this.calculateCorrelation(
                            profiles.map(p => p.interests?.[this.interestCategories[i]] || 0),
                            profiles.map(p => p.interests?.[this.interestCategories[j]] || 0)
                        );
                    }
                }
            }
            
            return matrix;
        }
    
        calculateCorrelation(x, y) {
            const n = x.length;
            const sumX = x.reduce((a, b) => a + b, 0);
            const sumY = y.reduce((a, b) => a + b, 0);
            const sumXY = x.reduce((total, xi, i) => total + xi * y[i], 0);
            const sumX2 = x.reduce((total, xi) => total + xi * xi, 0);
            const sumY2 = y.reduce((total, yi) => total + yi * yi, 0);
            
            const numerator = n * sumXY - sumX * sumY;
            const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
            
            return denominator === 0 ? 0 : numerator / denominator;
        }
    
        identifyInterestClusters(correlationMatrix) {
            const clusters = [];
            const threshold = 0.6;
            const visited = new Set();
            
            for (let i = 0; i < this.interestCategories.length; i++) {
                if (visited.has(i)) continue;
                
                const cluster = [this.interestCategories[i]];
                visited.add(i);
                
                for (let j = 0; j < this.interestCategories.length; j++) {
                    if (i !== j && !visited.has(j) && correlationMatrix[i][j] > threshold) {
                        cluster.push(this.interestCategories[j]);
                        visited.add(j);
                    }
                }
                
                if (cluster.length > 1) {
                    clusters.push({
                        interests: cluster,
                        cohesion: this.calculateClusterCohesion(cluster, correlationMatrix)
                    });
                }
            }
            
            return clusters.sort((a, b) => b.cohesion - a.cohesion);
        }
    
        calculateClusterCohesion(cluster, correlationMatrix) {
            let totalCorrelation = 0;
            let count = 0;
            
            for (let i = 0; i < cluster.length; i++) {
                for (let j = i + 1; j < cluster.length; j++) {
                    const idx1 = this.interestCategories.indexOf(cluster[i]);
                    const idx2 = this.interestCategories.indexOf(cluster[j]);
                    totalCorrelation += correlationMatrix[idx1][idx2];
                    count++;
                }
            }
            
            return count > 0 ? totalCorrelation / count : 0;
        }
    
        generateCorrelationInsights(correlations) {
            const insights = [];
            
            if (correlations.strongPositive.length > 0) {
                const strongest = correlations.strongPositive[0];
                insights.push(`Strongest correlation: ${strongest.interest1} ↔ ${strongest.interest2} (r=${strongest.correlation.toFixed(2)})`);
            }
            
            if (correlations.clusters.length > 0) {
                insights.push(`Found ${correlations.clusters.length} interest clusters`);
                correlations.clusters.forEach(cluster => {
                    insights.push(`Cluster: ${cluster.interests.join(', ')} (cohesion: ${cluster.cohesion.toFixed(2)})`);
                });
            }
            
            const independentInterests = this.interestCategories.filter(interest => {
                const idx = this.interestCategories.indexOf(interest);
                const maxCorrelation = Math.max(...correlations.matrix[idx].filter((_, j) => j !== idx));
                return maxCorrelation < 0.3;
            });
            
            if (independentInterests.length > 0) {
                insights.push(`Independent interests: ${independentInterests.join(', ')}`);
            }
            
            return insights;
        }
    
        generateInterestPredictions(correlations, profiles) {
            const predictions = [];
            
            profiles.forEach(profile => {
                const missingInterests = this.interestCategories.filter(cat => 
                    !profile.interests || profile.interests[cat] < 20
                );
                
                missingInterests.forEach(missingInterest => {
                    const predictedScore = this.predictInterestScore(
                        profile,
                        missingInterest,
                        correlations.strongPositive
                    );
                    
                    if (predictedScore > 50) {
                        predictions.push({
                            profile: profile.name,
                            interest: missingInterest,
                            predictedScore: predictedScore,
                            confidence: this.calculatePredictionConfidence(profile, missingInterest, correlations),
                            reason: 'Based on correlated interests'
                        });
                    }
                });
            });
            
            return predictions.sort((a, b) => b.confidence - a.confidence).slice(0, 10);
        }
    
        predictInterestScore(profile, targetInterest, correlations) {
            let totalScore = 0;
            let weights = 0;
            
            correlations.forEach(corr => {
                if (corr.interest1 === targetInterest || corr.interest2 === targetInterest) {
                    const otherInterest = corr.interest1 === targetInterest ? corr.interest2 : corr.interest1;
                    const profileScore = profile.interests?.[otherInterest] || 0;
                    
                    if (profileScore > 0) {
                        totalScore += profileScore * corr.correlation;
                        weights += corr.correlation;
                    }
                }
            });
            
            return weights > 0 ? totalScore / weights : 0;
        }
    
        calculatePredictionConfidence(profile, targetInterest, correlations) {
            const relevantCorrelations = correlations.strongPositive.filter(corr => 
                corr.interest1 === targetInterest || corr.interest2 === targetInterest
            );
            
            const dataPoints = relevantCorrelations.filter(corr => {
                const otherInterest = corr.interest1 === targetInterest ? corr.interest2 : corr.interest1;
                return profile.interests?.[otherInterest] > 0;
            }).length;
            
            return Math.min(100, dataPoints * 20 + relevantCorrelations.length * 10);
        }
    
        // Additional Analysis Methods
    
        async runComprehensiveAnalysis(profiles) {
            const results = {
                summary: {
                    totalProfiles: profiles.length,
                    averageInterests: this.calculateAverageInterests(profiles),
                    topSkills: this.getTopSkills(profiles),
                    timestamp: Date.now()
                },
                clusters: await this.findInterestClusters(profiles),
                insights: await this.generateComprehensiveInsights(profiles)
            };
            
            return results;
        }
    
        calculateAverageInterests(profiles) {
            const totals = {};
            const counts = {};
            
            profiles.forEach(profile => {
                Object.entries(profile.interests || {}).forEach(([category, score]) => {
                    totals[category] = (totals[category] || 0) + score;
                    counts[category] = (counts[category] || 0) + 1;
                });
            });
            
            const averages = {};
            Object.keys(totals).forEach(category => {
                averages[category] = Math.round(totals[category] / counts[category]);
            });
            
            return averages;
        }
    
        getTopSkills(profiles) {
            const skillCounts = {};
            
            profiles.forEach(profile => {
                (profile.skills || []).forEach(skill => {
                    const skillName = typeof skill === 'string' ? skill : skill.name;
                    skillCounts[skillName] = (skillCounts[skillName] || 0) + 1;
                });
            });
            
            return Object.entries(skillCounts)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 10)
                .map(([skill, count]) => ({ skill, count, percentage: (count / profiles.length) * 100 }));
        }
    
        async findInterestClusters(profiles) {
            // K-means clustering based on interests
            const k = Math.min(5, Math.ceil(profiles.length / 3));
            const clusters = this.kMeansClustering(profiles, k);
            
            return clusters.map((cluster, index) => ({
                id: index,
                profiles: cluster.profiles,
                centroid: cluster.centroid,
                characteristics: this.describeCluster(cluster)
            }));
        }
    
        kMeansClustering(profiles, k) {
            // Simple k-means implementation
            const vectors = profiles.map(p => 
                this.interestCategories.map(cat => p.interests?.[cat] || 0)
            );
            
            // Initialize centroids randomly
            const centroids = [];
            for (let i = 0; i < k; i++) {
                const randomIndex = Math.floor(Math.random() * vectors.length);
                centroids.push([...vectors[randomIndex]]);
            }
            
            let clusters = [];
            let iterations = 0;
            const maxIterations = 50;
            
            while (iterations < maxIterations) {
                // Assign profiles to nearest centroid
                clusters = centroids.map(() => ({ profiles: [], vectors: [] }));
                
                vectors.forEach((vector, index) => {
                    let minDistance = Infinity;
                    let assignedCluster = 0;
                    
                    centroids.forEach((centroid, clusterIndex) => {
                        const distance = this.euclideanDistance(vector, centroid);
                        if (distance < minDistance) {
                            minDistance = distance;
                            assignedCluster = clusterIndex;
                        }
                    });
                    
                    clusters[assignedCluster].profiles.push(profiles[index]);
                    clusters[assignedCluster].vectors.push(vector);
                });
                
                // Update centroids
                let changed = false;
                centroids.forEach((centroid, index) => {
                    if (clusters[index].vectors.length > 0) {
                        const newCentroid = this.calculateCentroid(clusters[index].vectors);
                        if (!this.arraysEqual(centroid, newCentroid)) {
                            changed = true;
                            centroids[index] = newCentroid;
                        }
                    }
                });
                
                if (!changed) break;
                iterations++;
            }
            
            // Add centroid info to clusters
            clusters.forEach((cluster, index) => {
                cluster.centroid = centroids[index];
            });
            
            return clusters.filter(c => c.profiles.length > 0);
        }
    
        euclideanDistance(v1, v2) {
            return Math.sqrt(v1.reduce((sum, val, i) => sum + Math.pow(val - v2[i], 2), 0));
        }
    
        calculateCentroid(vectors) {
            const dimensions = vectors[0].length;
            const centroid = new Array(dimensions).fill(0);
            
            vectors.forEach(vector => {
                vector.forEach((val, i) => {
                    centroid[i] += val;
                });
            });
            
            return centroid.map(val => val / vectors.length);
        }
    
        arraysEqual(a1, a2) {
            return a1.length === a2.length && a1.every((val, i) => Math.abs(val - a2[i]) < 0.01);
        }
    
        describeCluster(cluster) {
            const avgInterests = {};
            this.interestCategories.forEach((cat, i) => {
                avgInterests[cat] = Math.round(cluster.centroid[i]);
            });
            
            const topInterests = Object.entries(avgInterests)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 3)
                .map(([cat]) => cat);
                
            return {
                size: cluster.profiles.length,
                topInterests,
                avgInterests
            };
        }
    
        async generateComprehensiveInsights(profiles) {
            const insights = [];
            
            // Talent distribution
            const interestDistribution = {};
            this.interestCategories.forEach(cat => {
                interestDistribution[cat] = profiles.filter(p => (p.interests?.[cat] || 0) > 70).length;
            });
            
            const topTalentAreas = Object.entries(interestDistribution)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 3);
                
            insights.push(`Top talent areas: ${topTalentAreas.map(([cat, count]) => `${cat} (${count} experts)`).join(', ')}`);
            
            // Skill gaps
            const allPossibleSkills = new Set(['JavaScript', 'Python', 'Leadership', 'Data Science', 'Design', 'Marketing']);
            const existingSkills = new Set();
            profiles.forEach(p => {
                (p.skills || []).forEach(skill => {
                    const skillName = typeof skill === 'string' ? skill : skill.name;
                    existingSkills.add(skillName);
                });
            });
            
            const missingSkills = [...allPossibleSkills].filter(skill => !existingSkills.has(skill));
            if (missingSkills.length > 0) {
                insights.push(`Potential skill gaps: ${missingSkills.join(', ')}`);
            }
            
            // Team composition
            const avgInterests = this.calculateAverageInterests(profiles);
            const balancedCategories = Object.entries(avgInterests)
                .filter(([, score]) => score > 40 && score < 60)
                .map(([cat]) => cat);
                
            if (balancedCategories.length > 3) {
                insights.push('Well-balanced team across multiple interest areas');
            }
            
            return insights;
        }
    
        // Network Analysis
        async buildProfessionalNetwork(profiles) {
            const nodes = profiles.map(profile => ({
                id: profile.id,
                name: profile.name,
                group: this.determineProfileGroup(profile),
                interests: profile.interests,
                skills: profile.skills
            }));
            
            const links = [];
            
            // Create links based on similarity
            for (let i = 0; i < profiles.length; i++) {
                for (let j = i + 1; j < profiles.length; j++) {
                    const similarity = this.calculateProfileSimilarity(profiles[i], profiles[j]);
                    if (similarity > 0.5) {
                        links.push({
                            source: profiles[i].id,
                            target: profiles[j].id,
                            value: similarity,
                            type: this.determineLinkType(profiles[i], profiles[j])
                        });
                    }
                }
            }
            
            // Calculate network metrics
            const metrics = {
                density: (2 * links.length) / (nodes.length * (nodes.length - 1)),
                avgDegree: (2 * links.length) / nodes.length,
                clusters: this.detectNetworkClusters(nodes, links)
            };
            
            return {
                nodes,
                links,
                metrics,
                insights: this.generateNetworkInsights(nodes, links, metrics)
            };
        }
    
        determineProfileGroup(profile) {
            const interests = profile.interests || {};
            const topInterest = Object.entries(interests)
                .sort(([, a], [, b]) => b - a)[0];
                
            return topInterest ? topInterest[0] : 'general';
        }
    
        determineLinkType(profile1, profile2) {
            const sharedSkills = this.findSharedSkills(profile1, profile2);
            const sharedInterests = this.findSharedTopInterests(profile1, profile2);
            
            if (sharedSkills.length > 3) return 'strong-skill-match';
            if (sharedInterests.length > 2) return 'interest-alignment';
            return 'general-similarity';
        }
    
        findSharedSkills(profile1, profile2) {
            const skills1 = new Set((profile1.skills || []).map(s => typeof s === 'string' ? s : s.name));
            const skills2 = new Set((profile2.skills || []).map(s => typeof s === 'string' ? s : s.name));
            
            return [...skills1].filter(skill => skills2.has(skill));
        }
    
        findSharedTopInterests(profile1, profile2) {
            const top1 = Object.entries(profile1.interests || {})
                .filter(([, score]) => score > 70)
                .map(([cat]) => cat);
                
            const top2 = Object.entries(profile2.interests || {})
                .filter(([, score]) => score > 70)
                .map(([cat]) => cat);
                
            return top1.filter(interest => top2.includes(interest));
        }
    
        detectNetworkClusters(nodes, links) {
            // Simple community detection
            const adjacency = {};
            nodes.forEach(node => {
                adjacency[node.id] = new Set();
            });
            
            links.forEach(link => {
                adjacency[link.source].add(link.target);
                adjacency[link.target].add(link.source);
            });
            
            const visited = new Set();
            const clusters = [];
            
            nodes.forEach(node => {
                if (!visited.has(node.id)) {
                    const cluster = this.dfs(node.id, adjacency, visited);
                    if (cluster.length > 1) {
                        clusters.push(cluster);
                    }
                }
            });
            
            return clusters;
        }
    
        dfs(nodeId, adjacency, visited) {
            const stack = [nodeId];
            const cluster = [];
            
            while (stack.length > 0) {
                const current = stack.pop();
                if (!visited.has(current)) {
                    visited.add(current);
                    cluster.push(current);
                    adjacency[current].forEach(neighbor => {
                        if (!visited.has(neighbor)) {
                            stack.push(neighbor);
                        }
                    });
                }
            }
            
            return cluster;
        }
    
        generateNetworkInsights(nodes, links, metrics) {
            const insights = [];
            
            insights.push(`Network density: ${(metrics.density * 100).toFixed(1)}%`);
            insights.push(`Average connections per profile: ${metrics.avgDegree.toFixed(1)}`);
            
            if (metrics.clusters.length > 1) {
                insights.push(`Found ${metrics.clusters.length} distinct professional clusters`);
            }
            
            // Find key connectors (highest degree)
            const degrees = {};
            links.forEach(link => {
                degrees[link.source] = (degrees[link.source] || 0) + 1;
                degrees[link.target] = (degrees[link.target] || 0) + 1;
            });
            
            const keyConnectors = Object.entries(degrees)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 3)
                .map(([id]) => nodes.find(n => n.id === id)?.name)
                .filter(Boolean);
                
            if (keyConnectors.length > 0) {
                insights.push(`Key connectors: ${keyConnectors.join(', ')}`);
            }
            
            return insights;
        }
    } 

    // AIEngine Module
    // AIEngine Module - Client-side AI Capabilities
    class AIEngine {
        constructor() {
            this.nlpPatterns = this.initializeNLPPatterns();
            this.careerPaths = this.initializeCareerPaths();
            this.industryTrends = this.initializeIndustryTrends();
            this.skillRelationships = this.initializeSkillRelationships();
        }
    
        // Helper method to escape special regex characters
        escapeRegexChars(text) {
            return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        }
    
        // Safe regex test helper
        safeRegexTest(pattern, text, flags = 'i') {
            try {
                const escapedPattern = this.escapeRegexChars(pattern);
                const regex = new RegExp(`\\b${escapedPattern}\\b`, flags);
                return regex.test(text);
            } catch (error) {
                console.warn(`Regex error for pattern "${pattern}":`, error.message);
                return false;
            }
        }
    
        initializeNLPPatterns() {
            return {
                achievements: [
                    /(?:led|managed|directed|oversaw)\s+(?:a\s+)?team\s+of\s+(\d+)/gi,
                    /(?:increased|improved|boosted|enhanced)\s+\w+\s+by\s+(\d+)%/gi,
                    /(?:saved|reduced|cut)\s+(?:costs?|expenses?)\s+by\s+\$?([\d,]+|\d+%)/gi,
                    /(?:launched|initiated|started|founded)\s+\w+/gi,
                    /(?:won|received|awarded|earned)\s+\w+\s+(?:award|recognition|prize)/gi
                ],
                leadership: [
                    /\b(?:CEO|CTO|CFO|COO|VP|Director|Manager|Lead|Head\s+of)\b/gi,
                    /\b(?:manage[ds]?|lead[s]?|oversee[s]?|supervise[ds]?)\b/gi,
                    /\b(?:team|department|division|organization|company)\s+(?:of|with)\s+\d+/gi
                ],
                technical: [
                    /\b(?:architect|engineer|developer|programmer|analyst|scientist)\b/gi,
                    /\b(?:built|developed|designed|implemented|created)\s+\w+\s+(?:system|application|platform)/gi,
                    /\b(?:optimized|refactored|scaled|automated)\s+\w+/gi
                ],
                education: [
                    /\b(?:PhD|Ph\.D\.|Doctorate|Master'?s?|Bachelor'?s?|MBA|MS|BS|BA)\b/gi,
                    /\b(?:certified|certification|accredited)\s+in\s+\w+/gi,
                    /\b(?:trained|educated|studied)\s+(?:at|in)\s+\w+/gi
                ]
            };
        }
    
        initializeCareerPaths() {
            return {
                'Software Engineer': {
                    progression: ['Junior Developer', 'Software Engineer', 'Senior Engineer', 'Lead Engineer', 'Principal Engineer', 'CTO'],
                    requiredSkills: ['programming', 'problem solving', 'system design'],
                    averageTimeline: [0, 2, 5, 8, 12, 15]
                },
                'Product Manager': {
                    progression: ['Associate PM', 'Product Manager', 'Senior PM', 'Director of Product', 'VP Product', 'CPO'],
                    requiredSkills: ['product strategy', 'analytics', 'leadership'],
                    averageTimeline: [0, 2, 5, 8, 12, 15]
                },
                'Data Scientist': {
                    progression: ['Data Analyst', 'Data Scientist', 'Senior Data Scientist', 'Lead Data Scientist', 'Director of Analytics', 'Chief Data Officer'],
                    requiredSkills: ['statistics', 'machine learning', 'programming'],
                    averageTimeline: [0, 2, 5, 8, 12, 15]
                },
                'Designer': {
                    progression: ['Junior Designer', 'Designer', 'Senior Designer', 'Lead Designer', 'Design Director', 'VP Design'],
                    requiredSkills: ['design', 'creativity', 'user research'],
                    averageTimeline: [0, 2, 5, 8, 12, 15]
                },
                'Marketing Professional': {
                    progression: ['Marketing Coordinator', 'Marketing Manager', 'Senior Marketing Manager', 'Marketing Director', 'VP Marketing', 'CMO'],
                    requiredSkills: ['marketing', 'analytics', 'creativity'],
                    averageTimeline: [0, 2, 5, 8, 12, 15]
                }
            };
        }
    
        initializeIndustryTrends() {
            return {
                technology: {
                    emerging: ['AI/ML', 'blockchain', 'quantum computing', 'AR/VR', 'IoT'],
                    declining: ['legacy systems', 'manual testing', 'waterfall development'],
                    stable: ['cloud computing', 'mobile development', 'cybersecurity']
                },
                business: {
                    emerging: ['sustainability', 'remote work', 'digital transformation', 'ESG'],
                    declining: ['traditional retail', 'print media', 'manual processes'],
                    stable: ['consulting', 'finance', 'strategy']
                },
                healthcare: {
                    emerging: ['telemedicine', 'personalized medicine', 'AI diagnostics', 'wearables'],
                    declining: ['paper records', 'traditional billing'],
                    stable: ['clinical care', 'research', 'pharmaceuticals']
                }
            };
        }
    
        initializeSkillRelationships() {
            return {
                'JavaScript': ['React', 'Node.js', 'TypeScript', 'Vue', 'Angular'],
                'Python': ['Machine Learning', 'Data Science', 'Django', 'Flask', 'TensorFlow'],
                'Leadership': ['Team Management', 'Strategy', 'Communication', 'Decision Making'],
                'Data Science': ['Statistics', 'Machine Learning', 'Python', 'R', 'SQL'],
                'Design': ['UI/UX', 'Figma', 'User Research', 'Prototyping', 'Visual Design']
            };
        }
    
        // Main AI Analysis Methods
    
        async analyzeProfile(profile) {
            const analysis = {
                intelligence: this.extractIntelligence(profile.text),
                careerStage: this.detectCareerStage(profile.text),
                potentialPaths: this.suggestCareerPaths(profile),
                strengths: this.identifyStrengths(profile),
                opportunities: this.identifyOpportunities(profile),
                personalityTraits: this.inferPersonalityTraits(profile.text),
                marketValue: this.estimateMarketValue(profile),
                recommendations: []
            };
    
            analysis.recommendations = this.generatePersonalizedRecommendations(analysis, profile);
            
            return analysis;
        }
    
        extractIntelligence(text) {
            const intelligence = {
                achievements: [],
                leadership: [],
                technical: [],
                education: [],
                impact: []
            };
    
            // Extract achievements
            this.nlpPatterns.achievements.forEach(pattern => {
                const matches = text.match(pattern);
                if (matches) {
                    matches.forEach(match => {
                        intelligence.achievements.push({
                            text: match,
                            type: this.classifyAchievement(match),
                            impact: this.scoreImpact(match)
                        });
                    });
                }
            });
    
            // Extract leadership indicators
            this.nlpPatterns.leadership.forEach(pattern => {
                const matches = text.match(pattern);
                if (matches) {
                    intelligence.leadership = intelligence.leadership.concat(matches);
                }
            });
    
            // Calculate intelligence scores
            intelligence.leadershipScore = this.calculateLeadershipScore(text, intelligence.leadership);
            intelligence.technicalScore = this.calculateTechnicalScore(text);
            intelligence.achievementScore = intelligence.achievements.reduce((sum, a) => sum + a.impact, 0);
    
            return intelligence;
        }
    
        classifyAchievement(achievement) {
            if (/(?:increased|improved|boosted)/i.test(achievement)) return 'growth';
            if (/(?:saved|reduced|cut)/i.test(achievement)) return 'efficiency';
            if (/(?:launched|initiated|started|founded)/i.test(achievement)) return 'innovation';
            if (/(?:won|received|awarded)/i.test(achievement)) return 'recognition';
            return 'general';
        }
    
        scoreImpact(achievement) {
            let score = 10; // Base score
            
            // Increase score based on quantifiable results
            const numberMatch = achievement.match(/(\d+)%?/);
            if (numberMatch) {
                const value = parseInt(numberMatch[1]);
                if (achievement.includes('%')) {
                    score += Math.min(value / 10, 20); // Cap at 20 for percentages
                } else if (achievement.includes('$')) {
                    score += Math.min(value / 10000, 30); // Scale for monetary values
                } else {
                    score += Math.min(value / 5, 15); // Scale for team size, etc.
                }
            }
            
            // Bonus for certain keywords
            if (/(?:million|revenue|profit|global|international)/i.test(achievement)) {
                score += 10;
            }
            
            return Math.min(score, 50); // Cap at 50
        }
    
        calculateLeadershipScore(text, leadershipIndicators) {
            let score = 0;
            
            // Base score from indicators
            score += leadershipIndicators.length * 5;
            
            // Check for senior titles
            const seniorTitles = ['CEO', 'CTO', 'CFO', 'VP', 'Director', 'Head of'];
            seniorTitles.forEach(title => {
                if (this.safeRegexTest(title, text)) {
                    score += 20;
                }
            });
            
            // Team size mentions
            const teamSizeMatch = text.match(/team\s+of\s+(\d+)/i);
            if (teamSizeMatch) {
                const teamSize = parseInt(teamSizeMatch[1]);
                score += Math.min(teamSize, 30);
            }
            
            return Math.min(score, 100);
        }
    
        calculateTechnicalScore(text) {
            let score = 0;
            
            // Technical keywords
            const techKeywords = ['architect', 'engineer', 'developer', 'scientist', 'analyst', 'technical lead'];
            techKeywords.forEach(keyword => {
                if (this.safeRegexTest(keyword, text)) {
                    score += 10;
                }
            });
            
            // Technical achievements
            const techAchievements = ['built', 'developed', 'designed', 'implemented', 'optimized', 'scaled'];
            techAchievements.forEach(achievement => {
                try {
                    const escapedAchievement = this.escapeRegexChars(achievement);
                    const matches = text.match(new RegExp(`\\b${escapedAchievement}\\b`, 'gi'));
                    if (matches) {
                        score += matches.length * 5;
                    }
                } catch (error) {
                    console.warn(`Regex error for achievement "${achievement}":`, error.message);
                }
            });
            
            return Math.min(score, 100);
        }
    
        detectCareerStage(text) {
            const stages = {
                'Entry Level': {
                    keywords: ['intern', 'junior', 'graduate', 'entry level', 'assistant'],
                    yearsRange: [0, 2]
                },
                'Mid Level': {
                    keywords: ['engineer', 'analyst', 'specialist', 'coordinator'],
                    yearsRange: [2, 5]
                },
                'Senior Level': {
                    keywords: ['senior', 'lead', 'principal', 'manager'],
                    yearsRange: [5, 10]
                },
                'Leadership': {
                    keywords: ['director', 'head', 'VP', 'vice president'],
                    yearsRange: [8, 15]
                },
                'Executive': {
                    keywords: ['C-level', 'CEO', 'CTO', 'CFO', 'president', 'partner'],
                    yearsRange: [15, 30]
                }
            };
    
            let detectedStage = 'Entry Level';
            let highestScore = 0;
    
            Object.entries(stages).forEach(([stage, criteria]) => {
                let score = 0;
                criteria.keywords.forEach(keyword => {
                    if (new RegExp(`\\b${keyword}\\b`, 'i').test(text)) {
                        score += 10;
                    }
                });
                
                if (score > highestScore) {
                    highestScore = score;
                    detectedStage = stage;
                }
            });
    
            // Estimate years of experience
            const yearMatches = text.match(/(\d+)\+?\s*years?\s*(?:of\s*)?experience/gi);
            let estimatedYears = 5; // Default
            if (yearMatches) {
                const years = parseInt(yearMatches[0].match(/\d+/)[0]);
                estimatedYears = years;
            }
    
            return {
                stage: detectedStage,
                estimatedYears,
                confidence: Math.min(highestScore * 10, 100)
            };
        }
    
        suggestCareerPaths(profile) {
            const currentRole = this.identifyCurrentRole(profile);
            const skills = profile.skills || [];
            const interests = profile.interests || {};
            
            const suggestions = [];
            
            Object.entries(this.careerPaths).forEach(([pathName, pathData]) => {
                const score = this.calculatePathAlignment(profile, pathData, skills, interests);
                
                if (score > 50) {
                    const currentStageIndex = this.findCurrentStageInPath(currentRole, pathData.progression);
                    const nextStages = pathData.progression.slice(currentStageIndex + 1, currentStageIndex + 3);
                    
                    suggestions.push({
                        path: pathName,
                        alignmentScore: score,
                        currentPosition: currentStageIndex >= 0 ? pathData.progression[currentStageIndex] : 'Not on path',
                        nextSteps: nextStages,
                        timeToNext: currentStageIndex >= 0 && currentStageIndex < pathData.averageTimeline.length - 1
                            ? pathData.averageTimeline[currentStageIndex + 1] - pathData.averageTimeline[currentStageIndex]
                            : null,
                        requiredSkills: pathData.requiredSkills,
                        missingSkills: this.identifyMissingSkills(skills, pathData.requiredSkills)
                    });
                }
            });
            
            return suggestions.sort((a, b) => b.alignmentScore - a.alignmentScore);
        }
    
        identifyCurrentRole(profile) {
            // Extract from profile text
            const rolePatterns = [
                /(?:currently|presently)\s+(?:working\s+as\s+)?(?:a\s+)?(\w+\s*\w*)/i,
                /(?:position|role|title):\s*(\w+\s*\w*)/i,
                /I\s+am\s+(?:a\s+)?(\w+\s*\w*)\s+at/i
            ];
            
            for (const pattern of rolePatterns) {
                const match = profile.text.match(pattern);
                if (match) {
                    return match[1];
                }
            }
            
            return 'Professional'; // Default
        }
    
        calculatePathAlignment(profile, pathData, skills, interests) {
            let score = 0;
            
            // Check skill alignment
            const profileSkillNames = skills.map(s => (typeof s === 'string' ? s : s.name).toLowerCase());
            pathData.requiredSkills.forEach(reqSkill => {
                if (profileSkillNames.some(skill => skill.includes(reqSkill.toLowerCase()))) {
                    score += 20;
                }
            });
            
            // Check interest alignment
            const pathInterests = this.mapPathToInterests(pathData);
            pathInterests.forEach(interest => {
                if (interests[interest] > 50) {
                    score += interests[interest] / 5;
                }
            });
            
            return Math.min(score, 100);
        }
    
        mapPathToInterests(pathData) {
            const mapping = {
                'Software Engineer': ['technology', 'engineering', 'innovation'],
                'Product Manager': ['business', 'technology', 'leadership'],
                'Data Scientist': ['technology', 'science', 'innovation'],
                'Designer': ['creative', 'technology', 'innovation'],
                'Marketing Professional': ['business', 'creative', 'social']
            };
            
            return mapping[Object.keys(this.careerPaths).find(key => 
                this.careerPaths[key] === pathData
            )] || [];
        }
    
        findCurrentStageInPath(currentRole, progression) {
            const roleLower = currentRole.toLowerCase();
            return progression.findIndex(stage => 
                stage.toLowerCase().includes(roleLower) || 
                roleLower.includes(stage.toLowerCase())
            );
        }
    
        identifyMissingSkills(currentSkills, requiredSkills) {
            const currentSkillNames = currentSkills.map(s => 
                (typeof s === 'string' ? s : s.name).toLowerCase()
            );
            
            return requiredSkills.filter(reqSkill => 
                !currentSkillNames.some(skill => skill.includes(reqSkill.toLowerCase()))
            );
        }
    
        identifyStrengths(profile) {
            const strengths = [];
            
            // Technical strengths
            if (profile.skills && profile.skills.length > 10) {
                strengths.push({
                    type: 'Diverse Skill Set',
                    description: `Strong technical foundation with ${profile.skills.length} identified skills`,
                    score: 85
                });
            }
            
            // Leadership strengths
            const leadershipScore = this.calculateLeadershipScore(profile.text, []);
            if (leadershipScore > 60) {
                strengths.push({
                    type: 'Leadership Capability',
                    description: 'Demonstrated leadership experience and team management skills',
                    score: leadershipScore
                });
            }
            
            // Domain expertise
            const topInterests = Object.entries(profile.interests || {})
                .filter(([, score]) => score > 80)
                .map(([category]) => category);
                
            if (topInterests.length > 0) {
                strengths.push({
                    type: 'Domain Expertise',
                    description: `Deep expertise in ${topInterests.join(', ')}`,
                    score: 90
                });
            }
            
            // Achievement orientation
            const achievements = this.extractIntelligence(profile.text).achievements;
            if (achievements.length > 3) {
                strengths.push({
                    type: 'Results-Driven',
                    description: `Track record of ${achievements.length} significant achievements`,
                    score: 85
                });
            }
            
            return strengths.sort((a, b) => b.score - a.score);
        }
    
        identifyOpportunities(profile) {
            const opportunities = [];
            
            // Skill gaps
            const trendingSkills = this.identifyTrendingSkills(profile);
            if (trendingSkills.length > 0) {
                opportunities.push({
                    type: 'Skill Development',
                    description: `Consider developing skills in: ${trendingSkills.join(', ')}`,
                    priority: 'High',
                    impact: 'Career advancement and market relevance'
                });
            }
            
            // Leadership development
            const careerStage = this.detectCareerStage(profile.text);
            if (careerStage.stage === 'Mid Level' || careerStage.stage === 'Senior Level') {
                if (!profile.text.toLowerCase().includes('manage') && !profile.text.toLowerCase().includes('lead')) {
                    opportunities.push({
                        type: 'Leadership Development',
                        description: 'Consider taking on team leadership or mentoring roles',
                        priority: 'Medium',
                        impact: 'Preparation for senior positions'
                    });
                }
            }
            
            // Industry trends
            const industryOpportunities = this.identifyIndustryOpportunities(profile);
            opportunities.push(...industryOpportunities);
            
            // Networking
            if (!profile.text.toLowerCase().includes('conference') && !profile.text.toLowerCase().includes('speaker')) {
                opportunities.push({
                    type: 'Visibility & Networking',
                    description: 'Consider speaking at conferences or contributing to open source',
                    priority: 'Medium',
                    impact: 'Build professional reputation and network'
                });
            }
            
            return opportunities;
        }
    
        identifyTrendingSkills(profile) {
            const currentSkills = (profile.skills || []).map(s => 
                (typeof s === 'string' ? s : s.name).toLowerCase()
            );
            
            const trendingTech = ['AI/ML', 'blockchain', 'cloud native', 'microservices', 'DevOps', 'data science'];
            
            return trendingTech.filter(skill => 
                !currentSkills.some(current => current.includes(skill.toLowerCase()))
            );
        }
    
        identifyIndustryOpportunities(profile) {
            const opportunities = [];
            const topInterest = Object.entries(profile.interests || {})
                .sort(([, a], [, b]) => b - a)[0];
                
            if (topInterest && this.industryTrends[topInterest[0]]) {
                const trends = this.industryTrends[topInterest[0]];
                
                if (trends.emerging.length > 0) {
                    opportunities.push({
                        type: 'Emerging Trends',
                        description: `Explore opportunities in: ${trends.emerging.slice(0, 3).join(', ')}`,
                        priority: 'High',
                        impact: 'Position at forefront of industry'
                    });
                }
            }
            
            return opportunities;
        }
    
        inferPersonalityTraits(text) {
            const traits = {
                analytical: 0,
                creative: 0,
                leadership: 0,
                collaborative: 0,
                innovative: 0
            };
            
            // Analytical
            const analyticalKeywords = ['analyze', 'data', 'metrics', 'research', 'investigate', 'evaluate'];
            analyticalKeywords.forEach(keyword => {
                if (new RegExp(`\\b${keyword}\\b`, 'i').test(text)) {
                    traits.analytical += 10;
                }
            });
            
            // Creative
            const creativeKeywords = ['create', 'design', 'innovate', 'imagine', 'artistic', 'original'];
            creativeKeywords.forEach(keyword => {
                if (new RegExp(`\\b${keyword}\\b`, 'i').test(text)) {
                    traits.creative += 10;
                }
            });
            
            // Leadership
            const leadershipKeywords = ['lead', 'manage', 'direct', 'guide', 'mentor', 'coach'];
            leadershipKeywords.forEach(keyword => {
                if (new RegExp(`\\b${keyword}\\b`, 'i').test(text)) {
                    traits.leadership += 10;
                }
            });
            
            // Collaborative
            const collaborativeKeywords = ['team', 'collaborate', 'partner', 'together', 'group', 'cooperate'];
            collaborativeKeywords.forEach(keyword => {
                if (new RegExp(`\\b${keyword}\\b`, 'i').test(text)) {
                    traits.collaborative += 10;
                }
            });
            
            // Innovative
            const innovativeKeywords = ['innovate', 'pioneer', 'transform', 'disrupt', 'breakthrough', 'novel'];
            innovativeKeywords.forEach(keyword => {
                if (new RegExp(`\\b${keyword}\\b`, 'i').test(text)) {
                    traits.innovative += 10;
                }
            });
            
            // Normalize scores
            Object.keys(traits).forEach(trait => {
                traits[trait] = Math.min(traits[trait], 100);
            });
            
            // Identify dominant traits
            const dominantTraits = Object.entries(traits)
                .filter(([, score]) => score > 50)
                .sort(([, a], [, b]) => b - a)
                .map(([trait]) => trait);
                
            return {
                scores: traits,
                dominant: dominantTraits,
                profile: this.generatePersonalityProfile(traits)
            };
        }
    
        generatePersonalityProfile(traits) {
            const sorted = Object.entries(traits).sort(([, a], [, b]) => b - a);
            const primary = sorted[0][0];
            const secondary = sorted[1][0];
            
            const profiles = {
                'analytical-creative': 'Strategic Innovator - Combines data-driven insights with creative solutions',
                'leadership-collaborative': 'Servant Leader - Leads through collaboration and team empowerment',
                'innovative-analytical': 'Technical Visionary - Drives innovation through systematic approaches',
                'creative-collaborative': 'Creative Catalyst - Inspires teams through creative collaboration',
                'leadership-innovative': 'Transformational Leader - Drives change and innovation'
            };
            
            const key = `${primary}-${secondary}`;
            return profiles[key] || `${primary.charAt(0).toUpperCase() + primary.slice(1)} Professional`;
        }
    
        estimateMarketValue(profile) {
            const factors = {
                experience: 0,
                skills: 0,
                achievements: 0,
                education: 0,
                leadership: 0
            };
            
            // Experience factor
            const careerStage = this.detectCareerStage(profile.text);
            factors.experience = Math.min(careerStage.estimatedYears * 5, 50);
            
            // Skills factor
            const skillCount = (profile.skills || []).length;
            const hasHighDemandSkills = this.hasHighDemandSkills(profile.skills || []);
            factors.skills = Math.min(skillCount * 2 + (hasHighDemandSkills ? 20 : 0), 40);
            
            // Achievements factor
            const achievements = this.extractIntelligence(profile.text).achievements;
            factors.achievements = Math.min(achievements.length * 10, 40);
            
            // Education factor
            if (/\b(?:PhD|Ph\.D\.|Doctorate)\b/i.test(profile.text)) factors.education = 30;
            else if (/\b(?:Master'?s?|MBA|MS)\b/i.test(profile.text)) factors.education = 20;
            else if (/\b(?:Bachelor'?s?|BS|BA)\b/i.test(profile.text)) factors.education = 10;
            
            // Leadership factor
            factors.leadership = this.calculateLeadershipScore(profile.text, []) / 2;
            
            const totalScore = Object.values(factors).reduce((sum, val) => sum + val, 0);
            
            return {
                score: Math.min(totalScore, 100),
                factors,
                percentile: this.calculatePercentile(totalScore),
                marketPosition: this.determineMarketPosition(totalScore)
            };
        }
    
        hasHighDemandSkills(skills) {
            const highDemand = ['AI', 'machine learning', 'cloud', 'DevOps', 'blockchain', 'cybersecurity'];
            const skillNames = skills.map(s => (typeof s === 'string' ? s : s.name).toLowerCase());
            
            return highDemand.some(demand => 
                skillNames.some(skill => skill.includes(demand.toLowerCase()))
            );
        }
    
        calculatePercentile(score) {
            // Simplified percentile calculation
            if (score >= 90) return 95;
            if (score >= 80) return 85;
            if (score >= 70) return 75;
            if (score >= 60) return 65;
            if (score >= 50) return 50;
            if (score >= 40) return 35;
            return 20;
        }
    
        determineMarketPosition(score) {
            if (score >= 90) return 'Top Tier - Highly sought after';
            if (score >= 70) return 'Strong - Competitive advantage';
            if (score >= 50) return 'Solid - Good market position';
            if (score >= 30) return 'Developing - Growth potential';
            return 'Entry - Building foundation';
        }
    
        generatePersonalizedRecommendations(analysis, profile) {
            const recommendations = [];
            
            // Career path recommendations
            if (analysis.potentialPaths.length > 0) {
                const topPath = analysis.potentialPaths[0];
                if (topPath.missingSkills.length > 0) {
                    recommendations.push({
                        category: 'Skill Development',
                        priority: 'High',
                        action: `Develop skills in ${topPath.missingSkills.slice(0, 3).join(', ')} to advance in ${topPath.path}`,
                        timeframe: '3-6 months',
                        resources: this.suggestLearningResources(topPath.missingSkills[0])
                    });
                }
            }
            
            // Strength leveraging
            if (analysis.strengths.length > 0) {
                const topStrength = analysis.strengths[0];
                recommendations.push({
                    category: 'Leverage Strengths',
                    priority: 'Medium',
                    action: `Maximize your ${topStrength.type} by seeking roles that emphasize ${topStrength.description.toLowerCase()}`,
                    timeframe: 'Ongoing',
                    resources: []
                });
            }
            
            // Market positioning
            if (analysis.marketValue.percentile < 75) {
                const lowestFactor = Object.entries(analysis.marketValue.factors)
                    .sort(([, a], [, b]) => a - b)[0][0];
                    
                recommendations.push({
                    category: 'Market Value',
                    priority: 'High',
                    action: `Improve your ${lowestFactor} to increase market value`,
                    timeframe: '6-12 months',
                    resources: []
                });
            }
            
            // Personality alignment
            const personality = analysis.personalityTraits;
            if (personality.dominant.includes('leadership') && !profile.text.toLowerCase().includes('manage')) {
                recommendations.push({
                    category: 'Career Growth',
                    priority: 'Medium',
                    action: 'Seek leadership opportunities to align with your leadership traits',
                    timeframe: '3-6 months',
                    resources: ['Leadership courses', 'Mentorship programs']
                });
            }
            
            return recommendations;
        }
    
        suggestLearningResources(skill) {
            const resources = {
                'machine learning': ['Coursera ML Course', 'Fast.ai', 'Kaggle Learn'],
                'cloud': ['AWS Training', 'Google Cloud Skills', 'Azure Fundamentals'],
                'leadership': ['Harvard Business Review', 'Leadership books', 'Executive coaching'],
                'data science': ['DataCamp', 'Towards Data Science', 'Python for Data Science']
            };
            
            return resources[skill.toLowerCase()] || ['Online courses', 'Professional certifications', 'Industry workshops'];
        }
    
        // Advanced AI Methods
    
        async generateInsights(profiles) {
            const insights = {
                collective: this.analyzeCollectiveIntelligence(profiles),
                trends: this.identifyTrends(profiles),
                predictions: this.makePredictions(profiles),
                recommendations: this.generateTeamRecommendations(profiles)
            };
            
            return insights;
        }
    
        analyzeCollectiveIntelligence(profiles) {
            const collective = {
                strengths: [],
                weaknesses: [],
                opportunities: [],
                threats: []
            };
            
            // Analyze collective strengths
            const allSkills = new Map();
            profiles.forEach(profile => {
                (profile.skills || []).forEach(skill => {
                    const skillName = typeof skill === 'string' ? skill : skill.name;
                    allSkills.set(skillName, (allSkills.get(skillName) || 0) + 1);
                });
            });
            
            const commonSkills = Array.from(allSkills.entries())
                .filter(([, count]) => count >= profiles.length * 0.5)
                .map(([skill]) => skill);
                
            if (commonSkills.length > 0) {
                collective.strengths.push(`Strong collective expertise in: ${commonSkills.join(', ')}`);
            }
            
            // Identify gaps
            const essentialSkills = ['leadership', 'communication', 'problem solving', 'innovation'];
            const missingEssentials = essentialSkills.filter(essential => 
                !Array.from(allSkills.keys()).some(skill => 
                    skill.toLowerCase().includes(essential)
                )
            );
            
            if (missingEssentials.length > 0) {
                collective.weaknesses.push(`Potential gaps in: ${missingEssentials.join(', ')}`);
            }
            
            // Opportunities
            const avgExperience = profiles.reduce((sum, p) => {
                const stage = this.detectCareerStage(p.text);
                return sum + stage.estimatedYears;
            }, 0) / profiles.length;
            
            if (avgExperience > 5) {
                collective.opportunities.push('Experienced team ready for complex challenges');
            }
            
            return collective;
        }
    
        identifyTrends(profiles) {
            const trends = {
                skillEvolution: [],
                interestShifts: [],
                careerProgressions: []
            };
            
            // Track skill trends over time
            const profilesByTime = profiles.sort((a, b) => a.timestamp - b.timestamp);
            
            if (profilesByTime.length > 3) {
                const earlySkills = new Set();
                const recentSkills = new Set();
                
                profilesByTime.slice(0, Math.floor(profilesByTime.length / 2)).forEach(p => {
                    (p.skills || []).forEach(s => earlySkills.add(typeof s === 'string' ? s : s.name));
                });
                
                profilesByTime.slice(Math.floor(profilesByTime.length / 2)).forEach(p => {
                    (p.skills || []).forEach(s => recentSkills.add(typeof s === 'string' ? s : s.name));
                });
                
                const newSkills = [...recentSkills].filter(s => !earlySkills.has(s));
                if (newSkills.length > 0) {
                    trends.skillEvolution.push(`Emerging skills: ${newSkills.slice(0, 5).join(', ')}`);
                }
            }
            
            return trends;
        }
    
        makePredictions(profiles) {
            const predictions = [];
            
            // Predict future skill needs
            const currentSkills = new Set();
            profiles.forEach(p => {
                (p.skills || []).forEach(s => currentSkills.add(typeof s === 'string' ? s : s.name));
            });
            
            // Based on skill relationships, predict complementary skills
            currentSkills.forEach(skill => {
                if (this.skillRelationships[skill]) {
                    const related = this.skillRelationships[skill].filter(s => !currentSkills.has(s));
                    if (related.length > 0) {
                        predictions.push({
                            type: 'Skill Gap',
                            prediction: `Team may benefit from ${related[0]} expertise`,
                            confidence: 75,
                            rationale: `Complements existing ${skill} skills`
                        });
                    }
                }
            });
            
            // Predict career movements
            profiles.forEach(profile => {
                const stage = this.detectCareerStage(profile.text);
                if (stage.estimatedYears > 5 && stage.stage !== 'Leadership' && stage.stage !== 'Executive') {
                    predictions.push({
                        type: 'Career Progression',
                        prediction: `${profile.name} likely ready for leadership role`,
                        confidence: 65,
                        rationale: `${stage.estimatedYears} years experience at ${stage.stage} level`
                    });
                }
            });
            
            return predictions.slice(0, 5); // Top 5 predictions
        }
    
        generateTeamRecommendations(profiles) {
            const recommendations = [];
            
            // Team composition
            const stages = profiles.map(p => this.detectCareerStage(p.text).stage);
            const stageDistribution = stages.reduce((acc, stage) => {
                acc[stage] = (acc[stage] || 0) + 1;
                return acc;
            }, {});
            
            if (!stageDistribution['Leadership'] && !stageDistribution['Executive']) {
                recommendations.push({
                    type: 'Team Structure',
                    recommendation: 'Consider adding senior leadership for strategic direction',
                    priority: 'High'
                });
            }
            
            if (!stageDistribution['Entry Level'] && !stageDistribution['Mid Level']) {
                recommendations.push({
                    type: 'Team Balance',
                    recommendation: 'Add junior members for fresh perspectives and succession planning',
                    priority: 'Medium'
                });
            }
            
            // Skill diversity
            const uniqueSkills = new Set();
            profiles.forEach(p => {
                (p.skills || []).forEach(s => uniqueSkills.add(typeof s === 'string' ? s : s.name));
            });
            
            if (uniqueSkills.size < profiles.length * 3) {
                recommendations.push({
                    type: 'Skill Diversity',
                    recommendation: 'Encourage cross-training to increase skill overlap and redundancy',
                    priority: 'Medium'
                });
            }
            
            return recommendations;
        }
    
        // Professional Archetype Detection
        async detectProfessionalArchetypes(profiles) {
            const archetypes = [];
            
            profiles.forEach(profile => {
                const archetype = this.classifyArchetype(profile);
                if (archetype) {
                    archetypes.push({
                        profile: profile.name,
                        archetype: archetype.name,
                        confidence: archetype.confidence,
                        characteristics: archetype.characteristics,
                        recommendations: archetype.recommendations
                    });
                }
            });
            
            return {
                individual: archetypes,
                distribution: this.calculateArchetypeDistribution(archetypes),
                teamDynamics: this.analyzeTeamDynamics(archetypes)
            };
        }
    
        classifyArchetype(profile) {
            const archetypeScores = {
                'Innovator': 0,
                'Builder': 0,
                'Connector': 0,
                'Analyst': 0,
                'Mentor': 0,
                'Strategist': 0
            };
            
            // Score based on various factors
            const text = profile.text.toLowerCase();
            const skills = (profile.skills || []).map(s => (typeof s === 'string' ? s : s.name).toLowerCase());
            const interests = profile.interests || {};
            
            // Innovator indicators
            if (/innovat|disrupt|transform|pioneer|breakthrough/.test(text)) {
                archetypeScores.Innovator += 30;
            }
            if (interests.innovation > 70) archetypeScores.Innovator += 20;
            
            // Builder indicators
            if (/built|created|developed|implemented|launched/.test(text)) {
                archetypeScores.Builder += 30;
            }
            if (skills.some(s => s.includes('engineer') || s.includes('develop'))) {
                archetypeScores.Builder += 20;
            }
            
            // Connector indicators
            if (/network|connect|collaborate|partner|relationship/.test(text)) {
                archetypeScores.Connector += 30;
            }
            if (interests.social > 70) archetypeScores.Connector += 20;
            
            // Analyst indicators
            if (/analyz|data|research|investigat|metric/.test(text)) {
                archetypeScores.Analyst += 30;
            }
            if (skills.some(s => s.includes('data') || s.includes('analys'))) {
                archetypeScores.Analyst += 20;
            }
            
            // Mentor indicators
            if (/mentor|coach|teach|guide|develop.*people/.test(text)) {
                archetypeScores.Mentor += 30;
            }
            if (interests.education > 70) archetypeScores.Mentor += 20;
            
            // Strategist indicators
            if (/strateg|vision|plan|roadmap|direction/.test(text)) {
                archetypeScores.Strategist += 30;
            }
            if (interests.business > 70 && interests.leadership > 60) {
                archetypeScores.Strategist += 20;
            }
            
            // Find dominant archetype
            const topArchetype = Object.entries(archetypeScores)
                .sort(([, a], [, b]) => b - a)[0];
                
            if (topArchetype[1] < 30) return null; // No clear archetype
            
            return {
                name: topArchetype[0],
                confidence: Math.min(topArchetype[1], 100),
                characteristics: this.getArchetypeCharacteristics(topArchetype[0]),
                recommendations: this.getArchetypeRecommendations(topArchetype[0])
            };
        }
    
        getArchetypeCharacteristics(archetype) {
            const characteristics = {
                'Innovator': ['Creative problem solver', 'Challenges status quo', 'Embraces change', 'Risk taker'],
                'Builder': ['Execution focused', 'Results driven', 'Technical excellence', 'Creates tangible value'],
                'Connector': ['Relationship builder', 'Team player', 'Communication expert', 'Bridge builder'],
                'Analyst': ['Data driven', 'Detail oriented', 'Logical thinker', 'Evidence based'],
                'Mentor': ['People developer', 'Knowledge sharer', 'Patient teacher', 'Empathetic leader'],
                'Strategist': ['Big picture thinker', 'Long-term planner', 'Visionary', 'Decision maker']
            };
            
            return characteristics[archetype] || [];
        }
    
        getArchetypeRecommendations(archetype) {
            const recommendations = {
                'Innovator': ['Seek roles in R&D or innovation labs', 'Lead transformation initiatives', 'Join startup environments'],
                'Builder': ['Take on implementation projects', 'Lead technical teams', 'Focus on product development'],
                'Connector': ['Pursue business development roles', 'Build strategic partnerships', 'Lead cross-functional initiatives'],
                'Analyst': ['Specialize in data science or research', 'Lead analytics initiatives', 'Provide strategic insights'],
                'Mentor': ['Develop coaching programs', 'Lead training initiatives', 'Build learning cultures'],
                'Strategist': ['Pursue executive roles', 'Lead strategic planning', 'Drive organizational vision']
            };
            
            return recommendations[archetype] || [];
        }
    
        calculateArchetypeDistribution(archetypes) {
            const distribution = {};
            archetypes.forEach(a => {
                distribution[a.archetype] = (distribution[a.archetype] || 0) + 1;
            });
            
            return Object.entries(distribution).map(([archetype, count]) => ({
                archetype,
                count,
                percentage: (count / archetypes.length) * 100
            }));
        }
    
        analyzeTeamDynamics(archetypes) {
            const dynamics = {
                balance: 'Unknown',
                strengths: [],
                gaps: [],
                recommendations: []
            };
            
            const distribution = this.calculateArchetypeDistribution(archetypes);
            
            // Check balance
            const maxPercentage = Math.max(...distribution.map(d => d.percentage));
            if (maxPercentage > 50) {
                dynamics.balance = 'Imbalanced - Over-concentration in one archetype';
            } else if (distribution.length >= 4) {
                dynamics.balance = 'Well-balanced - Good archetype diversity';
            } else {
                dynamics.balance = 'Moderate - Some diversity but could improve';
            }
            
            // Identify strengths
            if (distribution.some(d => d.archetype === 'Innovator' && d.count > 0)) {
                dynamics.strengths.push('Strong innovation capability');
            }
            if (distribution.some(d => d.archetype === 'Builder' && d.count > 0)) {
                dynamics.strengths.push('Good execution power');
            }
            
            // Identify gaps
            const allArchetypes = ['Innovator', 'Builder', 'Connector', 'Analyst', 'Mentor', 'Strategist'];
            const missingArchetypes = allArchetypes.filter(a => 
                !distribution.some(d => d.archetype === a)
            );
            
            missingArchetypes.forEach(missing => {
                dynamics.gaps.push(`Missing ${missing} archetype`);
            });
            
            // Generate recommendations
            if (missingArchetypes.includes('Strategist')) {
                dynamics.recommendations.push('Add strategic thinkers for long-term planning');
            }
            if (missingArchetypes.includes('Connector')) {
                dynamics.recommendations.push('Add relationship builders for better collaboration');
            }
            
            return dynamics;
        }
    
        // Career Trajectory Prediction
        async predictCareerTrajectories(profiles) {
            const predictions = [];
            
            profiles.forEach(profile => {
                const trajectory = this.predictIndividualTrajectory(profile);
                predictions.push({
                    profile: profile.name,
                    currentStage: trajectory.current,
                    predictedPath: trajectory.path,
                    timeline: trajectory.timeline,
                    confidence: trajectory.confidence,
                    keyMilestones: trajectory.milestones,
                    recommendations: trajectory.recommendations
                });
            });
            
            return {
                individual: predictions,
                collective: this.predictCollectiveTrajectory(profiles),
                insights: this.generateTrajectoryInsights(predictions)
            };
        }
    
        predictIndividualTrajectory(profile) {
            const currentStage = this.detectCareerStage(profile.text);
            const careerPaths = this.suggestCareerPaths(profile);
            const topPath = careerPaths[0];
            
            if (!topPath) {
                return {
                    current: currentStage.stage,
                    path: ['Current Role', 'Senior Position', 'Leadership'],
                    timeline: [0, 3, 7],
                    confidence: 40,
                    milestones: [],
                    recommendations: ['Define clearer career goals']
                };
            }
            
            const currentIndex = topPath.currentPosition === 'Not on path' 
                ? -1 
                : topPath.path.progression.indexOf(topPath.currentPosition);
                
            const futurePath = currentIndex >= 0 
                ? topPath.path.progression.slice(currentIndex + 1)
                : topPath.path.progression;
                
            const milestones = this.generateCareerMilestones(profile, topPath);
            const recommendations = this.generateCareerRecommendations(profile, topPath);
            
            return {
                current: currentStage.stage,
                path: futurePath.slice(0, 3),
                timeline: [2, 5, 10], // Years to each stage
                confidence: Math.min(topPath.alignmentScore, 85),
                milestones,
                recommendations
            };
        }
    
        generateCareerMilestones(profile, careerPath) {
            const milestones = [];
            
            careerPath.missingSkills.forEach(skill => {
                milestones.push({
                    type: 'Skill Acquisition',
                    description: `Master ${skill}`,
                    timeframe: '6-12 months',
                    priority: 'High'
                });
            });
            
            if (!profile.text.toLowerCase().includes('certifi')) {
                milestones.push({
                    type: 'Certification',
                    description: 'Obtain relevant professional certification',
                    timeframe: '3-6 months',
                    priority: 'Medium'
                });
            }
            
            if (!profile.text.toLowerCase().includes('lead') && !profile.text.toLowerCase().includes('manage')) {
                milestones.push({
                    type: 'Leadership',
                    description: 'Take on team leadership responsibility',
                    timeframe: '1-2 years',
                    priority: 'High'
                });
            }
            
            return milestones;
        }
    
        generateCareerRecommendations(profile, careerPath) {
            const recommendations = [];
            
            if (careerPath.missingSkills.length > 0) {
                recommendations.push(`Focus on developing ${careerPath.missingSkills[0]} as priority`);
            }
            
            if (careerPath.alignmentScore < 70) {
                recommendations.push('Consider lateral moves to gain relevant experience');
            }
            
            recommendations.push('Build network in target industry/role');
            recommendations.push('Seek mentorship from someone in desired position');
            
            return recommendations;
        }
    
        predictCollectiveTrajectory(profiles) {
            const stages = profiles.map(p => this.detectCareerStage(p.text));
            const avgYears = stages.reduce((sum, s) => sum + s.estimatedYears, 0) / stages.length;
            
            const trajectory = {
                currentComposition: this.analyzeTeamComposition(stages),
                futureState: this.predictFutureTeamState(profiles, avgYears),
                risks: [],
                opportunities: []
            };
            
            // Identify risks
            if (stages.filter(s => s.stage === 'Executive' || s.stage === 'Leadership').length > profiles.length * 0.5) {
                trajectory.risks.push('Top-heavy organization may lack execution capability');
            }
            
            if (avgYears > 10 && stages.filter(s => s.stage === 'Entry Level').length === 0) {
                trajectory.risks.push('Lack of fresh perspectives and succession planning');
            }
            
            // Identify opportunities
            if (avgYears > 5) {
                trajectory.opportunities.push('Experienced team ready for strategic initiatives');
            }
            
            const diverseStages = new Set(stages.map(s => s.stage)).size;
            if (diverseStages >= 3) {
                trajectory.opportunities.push('Good mix of experience levels enables mentorship');
            }
            
            return trajectory;
        }
    
        analyzeTeamComposition(stages) {
            const composition = {};
            stages.forEach(stage => {
                composition[stage.stage] = (composition[stage.stage] || 0) + 1;
            });
            
            return Object.entries(composition).map(([stage, count]) => ({
                stage,
                count,
                percentage: (count / stages.length) * 100
            }));
        }
    
        predictFutureTeamState(profiles, avgYears) {
            // Simple projection based on average progression
            const futureYears = 3;
            const projectedStages = profiles.map(p => {
                const current = this.detectCareerStage(p.text);
                const projectedYears = current.estimatedYears + futureYears;
                
                if (projectedYears < 3) return 'Entry Level';
                if (projectedYears < 6) return 'Mid Level';
                if (projectedYears < 10) return 'Senior Level';
                if (projectedYears < 15) return 'Leadership';
                return 'Executive';
            });
            
            return this.analyzeTeamComposition(projectedStages.map(stage => ({ stage })));
        }
    
        generateTrajectoryInsights(predictions) {
            const insights = [];
            
            // Career velocity
            const fastMovers = predictions.filter(p => p.timeline[0] <= 2);
            if (fastMovers.length > 0) {
                insights.push(`${fastMovers.length} professionals positioned for rapid advancement`);
            }
            
            // Common paths
            const paths = predictions.map(p => p.predictedPath[0]).filter(Boolean);
            const pathCounts = paths.reduce((acc, path) => {
                acc[path] = (acc[path] || 0) + 1;
                return acc;
            }, {});
            
            const mostCommon = Object.entries(pathCounts).sort(([, a], [, b]) => b - a)[0];
            if (mostCommon) {
                insights.push(`Most common next step: ${mostCommon[0]} (${mostCommon[1]} people)`);
            }
            
            // Confidence levels
            const avgConfidence = predictions.reduce((sum, p) => sum + p.confidence, 0) / predictions.length;
            insights.push(`Average prediction confidence: ${Math.round(avgConfidence)}%`);
            
            return insights;
        }
    } 

    // VisualizationManager Module
    // VisualizationManager Module - Advanced Data Visualization
    class VisualizationManager {
        constructor(animationEngine) {
            this.animationEngine = animationEngine;
            this.charts = new Map();
            this.activeVisualizations = new Set();
            this.colorScheme = this.initializeColorScheme();
            this.d3 = null; // Will be loaded dynamically
            this.chartJs = null; // Reference to Chart.js
            this.initializeD3();
        }
    
        initializeColorScheme() {
            return {
                primary: ['#4CAF50', '#2196F3', '#9C27B0', '#00BCD4', '#FF9800', '#795548', '#607D8B', '#E91E63'],
                secondary: ['#81C784', '#64B5F6', '#BA68C8', '#4DD0E1', '#FFB74D', '#A1887F', '#90A4AE', '#F48FB1'],
                gradient: {
                    blue: ['#E3F2FD', '#BBDEFB', '#90CAF9', '#64B5F6', '#42A5F5', '#2196F3', '#1E88E5', '#1976D2'],
                    green: ['#E8F5E9', '#C8E6C9', '#A5D6A7', '#81C784', '#66BB6A', '#4CAF50', '#43A047', '#388E3C'],
                    purple: ['#F3E5F5', '#E1BEE7', '#CE93D8', '#BA68C8', '#AB47BC', '#9C27B0', '#8E24AA', '#7B1FA2']
                },
                semantic: {
                    success: '#4CAF50',
                    warning: '#FF9800',
                    danger: '#F44336',
                    info: '#2196F3',
                    neutral: '#9E9E9E'
                }
            };
        }
    
        async initializeD3() {
            // Dynamically load D3.js if not already loaded
            if (!window.d3) {
                const script = document.createElement('script');
                script.src = 'https://d3js.org/d3.v7.min.js';
                script.onload = () => {
                    this.d3 = window.d3;
                    console.log('D3.js loaded successfully');
                };
                document.head.appendChild(script);
            } else {
                this.d3 = window.d3;
            }
    
            // Reference Chart.js - wait for it to be available
            if (window.Chart) {
                this.chartJs = window.Chart;
            } else {
                // Wait for Chart.js to be loaded
                const checkInterval = setInterval(() => {
                    if (window.Chart) {
                        this.chartJs = window.Chart;
                        clearInterval(checkInterval);
                        console.log('Chart.js loaded successfully');
                    }
                }, 100);
                
                // Timeout after 5 seconds
                setTimeout(() => {
                    clearInterval(checkInterval);
                    if (!this.chartJs) {
                        console.error('Chart.js failed to load after 5 seconds');
                    }
                }, 5000);
            }
        }
    
        // Profile Visualization Methods
    
        async addProfile(profile) {
            // Create or update radar chart
            const radarChart = await this.createOrUpdateRadarChart(profile);
            
            // Create profile card
            const profileCard = this.createProfileCard(profile);
            
            // Add to active visualizations
            this.activeVisualizations.add({
                type: 'profile',
                id: profile.id,
                chart: radarChart,
                card: profileCard
            });
            
            // Animate entrance
            if (this.animationEngine) {
                this.animationEngine.animateIn(profileCard);
            }
        }
    
        async createOrUpdateRadarChart(profile) {
            const chartId = 'mainRadarChart';
            let chart = this.charts.get(chartId);
            
            if (!chart) {
                const canvas = document.getElementById('visualizationChart');
                if (!canvas) return null;
                
                const ctx = canvas.getContext('2d');
                chart = new this.chartJs(ctx, {
                    type: 'radar',
                    data: {
                        labels: Object.keys(profile.interests || {}),
                        datasets: []
                    },
                    options: this.getRadarChartOptions()
                });
                
                this.charts.set(chartId, chart);
            }
            
            // Add or update dataset for this profile
            const existingDatasetIndex = chart.data.datasets.findIndex(ds => ds.label === profile.name);
            const dataset = this.createProfileDataset(profile);
            
            if (existingDatasetIndex >= 0) {
                chart.data.datasets[existingDatasetIndex] = dataset;
            } else {
                chart.data.datasets.push(dataset);
            }
            
            chart.update('active');
            return chart;
        }
    
        createProfileDataset(profile) {
            const color = this.getProfileColor(profile.id);
            return {
                label: profile.name,
                data: Object.values(profile.interests || {}),
                backgroundColor: color + '40',
                borderColor: color,
                borderWidth: 2,
                pointBackgroundColor: color,
                pointBorderColor: '#fff',
                pointHoverBackgroundColor: '#fff',
                pointHoverBorderColor: color,
                tension: 0.1
            };
        }
    
        getProfileColor(profileId) {
            const index = Array.from(this.charts.values()).length % this.colorScheme.primary.length;
            return this.colorScheme.primary[index];
        }
    
        getRadarChartOptions() {
            return {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'top',
                        labels: {
                            font: {
                                size: 12,
                                family: "'Inter', sans-serif"
                            },
                            usePointStyle: true,
                            padding: 20
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                return `${context.dataset.label}: ${context.parsed.r}%`;
                            }
                        },
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        titleFont: {
                            size: 14
                        },
                        bodyFont: {
                            size: 13
                        },
                        padding: 12,
                        cornerRadius: 8
                    }
                },
                scales: {
                    r: {
                        beginAtZero: true,
                        max: 100,
                        min: 0,
                        ticks: {
                            stepSize: 20,
                            font: {
                                size: 11
                            },
                            backdropColor: 'transparent'
                        },
                        grid: {
                            color: 'rgba(0, 0, 0, 0.05)'
                        },
                        angleLines: {
                            color: 'rgba(0, 0, 0, 0.05)'
                        },
                        pointLabels: {
                            font: {
                                size: 13,
                                weight: '500'
                            },
                            color: '#333'
                        }
                    }
                },
                animation: {
                    duration: 1000,
                    easing: 'easeInOutQuart'
                }
            };
        }
    
        createProfileCard(profile) {
            const card = document.createElement('div');
            card.className = 'profile-card';
            card.dataset.profileId = profile.id;
            
            const topSkills = (profile.skills || [])
                .slice(0, 5)
                .map(s => `<span class="skill-tag">${typeof s === 'string' ? s : s.name}</span>`)
                .join('');
                
            const topInterests = Object.entries(profile.interests || {})
                .sort(([, a], [, b]) => b - a)
                .slice(0, 3)
                .map(([interest, score]) => `<div class="interest-item">${interest}: ${score}%</div>`)
                .join('');
            
            card.innerHTML = `
                <div class="profile-card-header">
                    <h3 class="profile-name">${profile.name}</h3>
                    ${profile.aiAnalysis ? '<span class="ai-badge">AI Enhanced</span>' : ''}
                </div>
                <div class="profile-card-body">
                    <div class="profile-section">
                        <h4>Top Skills</h4>
                        <div class="skills-container">${topSkills || '<span class="no-data">No skills detected</span>'}</div>
                    </div>
                    <div class="profile-section">
                        <h4>Top Interests</h4>
                        <div class="interests-container">${topInterests || '<span class="no-data">No interests detected</span>'}</div>
                    </div>
                    ${profile.aiAnalysis ? `
                        <div class="profile-section">
                            <h4>AI Insights</h4>
                            <div class="ai-insights">
                                <div class="insight">Career Stage: ${profile.aiAnalysis.careerStage?.stage || 'Unknown'}</div>
                                <div class="insight">Market Value: ${profile.aiAnalysis.marketValue?.score || 0}/100</div>
                            </div>
                        </div>
                    ` : ''}
                </div>
                <div class="profile-card-actions">
                    <button class="btn-icon" onclick="window.linkedInAnalyzer.viewProfile('${profile.id}')">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                            <circle cx="12" cy="12" r="3"></circle>
                        </svg>
                    </button>
                    <button class="btn-icon" onclick="window.linkedInAnalyzer.editProfile('${profile.id}')">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                        </svg>
                    </button>
                </div>
            `;
            
            // Add to profile list container
            const container = document.getElementById('profileList');
            if (container) {
                container.appendChild(card);
            }
            
            return card;
        }
    
        // Advanced Visualization Methods
    
        async displayOverlapMatrix(matrixData) {
            if (!this.d3) {
                console.error('D3.js not loaded yet');
                return;
            }
    
            const container = document.getElementById('analysisResults') || document.getElementById('visualizationContainer');
            if (!container) return;
    
            // Clear previous content
            container.innerHTML = '<div id="overlapMatrixContainer" class="matrix-container"></div>';
    
            const margin = { top: 100, right: 100, bottom: 100, left: 100 };
            const width = 600 - margin.left - margin.right;
            const height = 600 - margin.top - margin.bottom;
    
            const svg = this.d3.select('#overlapMatrixContainer')
                .append('svg')
                .attr('width', width + margin.left + margin.right)
                .attr('height', height + margin.top + margin.bottom)
                .append('g')
                .attr('transform', `translate(${margin.left},${margin.top})`);
    
            // Create scales
            const x = this.d3.scaleBand()
                .range([0, width])
                .domain(matrixData.profiles.map(p => p.name))
                .padding(0.01);
    
            const y = this.d3.scaleBand()
                .range([height, 0])
                .domain(matrixData.profiles.map(p => p.name))
                .padding(0.01);
    
            const colorScale = this.d3.scaleSequential()
                .interpolator(this.d3.interpolateBlues)
                .domain([0, 1]);
    
            // Create tooltip
            const tooltip = this.d3.select('body').append('div')
                .attr('class', 'matrix-tooltip')
                .style('opacity', 0)
                .style('position', 'absolute')
                .style('background', 'rgba(0, 0, 0, 0.8)')
                .style('color', 'white')
                .style('padding', '8px')
                .style('border-radius', '4px')
                .style('font-size', '12px');
    
            // Add rectangles
            svg.selectAll()
                .data(matrixData.heatmapData)
                .enter()
                .append('rect')
                .attr('x', d => x(d.x))
                .attr('y', d => y(d.y))
                .attr('width', x.bandwidth())
                .attr('height', y.bandwidth())
                .style('fill', d => colorScale(d.value / 100))
                .style('stroke', 'white')
                .style('stroke-width', 2)
                .on('mouseover', function(event, d) {
                    tooltip.transition().duration(200).style('opacity', .9);
                    tooltip.html(`${d.x} ↔ ${d.y}<br/>Similarity: ${d.value}%`)
                        .style('left', (event.pageX + 10) + 'px')
                        .style('top', (event.pageY - 28) + 'px');
                })
                .on('mouseout', function() {
                    tooltip.transition().duration(500).style('opacity', 0);
                });
    
            // Add X axis
            svg.append('g')
                .attr('transform', `translate(0,${height})`)
                .call(this.d3.axisBottom(x))
                .selectAll('text')
                .style('text-anchor', 'end')
                .attr('dx', '-.8em')
                .attr('dy', '.15em')
                .attr('transform', 'rotate(-45)');
    
            // Add Y axis
            svg.append('g')
                .call(this.d3.axisLeft(y));
    
            // Add title
            svg.append('text')
                .attr('x', width / 2)
                .attr('y', -50)
                .attr('text-anchor', 'middle')
                .style('font-size', '16px')
                .style('font-weight', 'bold')
                .text('Interest Overlap Matrix');
    
            // Add insights
            if (matrixData.insights && matrixData.insights.length > 0) {
                const insightsDiv = document.createElement('div');
                insightsDiv.className = 'matrix-insights';
                insightsDiv.innerHTML = `
                    <h4>Key Insights</h4>
                    <ul>${matrixData.insights.map(i => `<li>${i}</li>`).join('')}</ul>
                `;
                container.appendChild(insightsDiv);
            }
        }
    
        async displayTrendAnalysis(trendsData) {
            const container = document.getElementById('analysisResults') || document.getElementById('visualizationContainer');
            if (!container) return;
    
            container.innerHTML = '<div id="trendAnalysisContainer" class="trends-container"></div>';
            const trendsContainer = document.getElementById('trendAnalysisContainer');
    
            trendsData.trends.forEach(trend => {
                const trendCard = document.createElement('div');
                trendCard.className = 'trend-card';
                
                // Create mini charts for each interest category
                const chartId = `trend-chart-${trend.name.replace(/\s+/g, '-')}`;
                
                trendCard.innerHTML = `
                    <h3>${trend.name}</h3>
                    <div class="trend-periods">
                        ${trend.periods.map(period => `
                            <div class="period">
                                <span class="period-dates">${period.from} → ${period.to}</span>
                                <div class="changes-grid">
                                    ${Object.entries(period.changes)
                                        .filter(([, change]) => Math.abs(change.change) > 5)
                                        .map(([category, change]) => `
                                            <div class="change-item ${change.trend}">
                                                <span class="category">${category}</span>
                                                <span class="change-value ${change.change > 0 ? 'positive' : 'negative'}">
                                                    ${change.change > 0 ? '+' : ''}${change.change}%
                                                </span>
                                            </div>
                                        `).join('')}
                                </div>
                            </div>
                        `).join('')}
                    </div>
                    <canvas id="${chartId}" width="400" height="200"></canvas>
                    <div class="momentum-indicators">
                        <h4>Momentum</h4>
                        ${Object.entries(trend.momentum)
                            .filter(([, momentum]) => momentum !== 'steady')
                            .map(([category, momentum]) => `
                                <span class="momentum-badge ${momentum}">
                                    ${category}: ${momentum}
                                </span>
                            `).join('')}
                    </div>
                `;
                
                trendsContainer.appendChild(trendCard);
                
                // Create line chart for trend visualization
                this.createTrendLineChart(chartId, trend);
            });
    
            // Add insights and recommendations
            if (trendsData.insights.length > 0 || trendsData.recommendations.length > 0) {
                const insightsSection = document.createElement('div');
                insightsSection.className = 'trends-insights';
                insightsSection.innerHTML = `
                    ${trendsData.insights.length > 0 ? `
                        <div class="insights-section">
                            <h4>Insights</h4>
                            <ul>${trendsData.insights.map(i => `<li>${i}</li>`).join('')}</ul>
                        </div>
                    ` : ''}
                    ${trendsData.recommendations.length > 0 ? `
                        <div class="recommendations-section">
                            <h4>Recommendations</h4>
                            ${trendsData.recommendations.map(r => `
                                <div class="recommendation-card">
                                    <strong>${r.profile}</strong>
                                    <span class="rec-type ${r.type}">${r.type}</span>
                                    <p>${r.message}</p>
                                </div>
                            `).join('')}
                        </div>
                    ` : ''}
                `;
                container.appendChild(insightsSection);
            }
        }
    
        createTrendLineChart(canvasId, trendData) {
            const canvas = document.getElementById(canvasId);
            if (!canvas) return;
    
            const ctx = canvas.getContext('2d');
            
            // Prepare data for line chart
            const categories = Object.keys(trendData.overallGrowth);
            const datasets = categories.map((category, index) => {
                const growth = trendData.overallGrowth[category];
                const dataPoints = [
                    { x: 0, y: growth.startValue },
                    { x: trendData.periods.length, y: growth.endValue }
                ];
                
                return {
                    label: category,
                    data: dataPoints,
                    borderColor: this.colorScheme.primary[index % this.colorScheme.primary.length],
                    backgroundColor: this.colorScheme.primary[index % this.colorScheme.primary.length] + '20',
                    tension: 0.4,
                    pointRadius: 4,
                    pointHoverRadius: 6
                };
            });
    
            new this.chartJs(ctx, {
                type: 'line',
                data: {
                    datasets: datasets
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        x: {
                            type: 'linear',
                            position: 'bottom',
                            title: {
                                display: true,
                                text: 'Time Periods'
                            }
                        },
                        y: {
                            title: {
                                display: true,
                                text: 'Interest Score'
                            },
                            min: 0,
                            max: 100
                        }
                    },
                    plugins: {
                        legend: {
                            display: true,
                            position: 'bottom'
                        },
                        tooltip: {
                            mode: 'index',
                            intersect: false
                        }
                    }
                }
            });
        }
    
        async displayArchetypes(archetypesData) {
            const container = document.getElementById('analysisResults') || document.getElementById('visualizationContainer');
            if (!container) return;
    
            container.innerHTML = '<div id="archetypesContainer" class="archetypes-container"></div>';
            const archetypesContainer = document.getElementById('archetypesContainer');
    
            // Create archetype cards
            archetypesData.detectedArchetypes.forEach(detection => {
                const archetypeCard = document.createElement('div');
                archetypeCard.className = 'archetype-card';
                
                const primaryArchetype = detection.archetypes[0];
                
                archetypeCard.innerHTML = `
                    <div class="archetype-header">
                        <h3>${detection.profile}</h3>
                        <span class="archetype-badge primary">${primaryArchetype.archetype}</span>
                    </div>
                    <div class="archetype-body">
                        <div class="match-score">
                            <div class="score-circle" style="--score: ${primaryArchetype.matchScore}">
                                <span>${primaryArchetype.matchScore}%</span>
                            </div>
                            <span class="score-label">Match Score</span>
                        </div>
                        <div class="archetype-details">
                            <p class="description">${primaryArchetype.description}</p>
                            ${detection.archetypes.length > 1 ? `
                                <div class="secondary-archetypes">
                                    <span class="label">Also matches:</span>
                                    ${detection.archetypes.slice(1).map(a => `
                                        <span class="archetype-badge secondary">${a.archetype} (${a.matchScore}%)</span>
                                    `).join('')}
                                </div>
                            ` : ''}
                        </div>
                    </div>
                `;
                
                archetypesContainer.appendChild(archetypeCard);
            });
    
            // Create distribution chart
            if (archetypesData.archetypeDistribution.length > 0) {
                const chartContainer = document.createElement('div');
                chartContainer.className = 'distribution-chart-container';
                chartContainer.innerHTML = '<canvas id="archetypeDistributionChart" width="400" height="300"></canvas>';
                archetypesContainer.appendChild(chartContainer);
                
                this.createArchetypeDistributionChart(archetypesData.archetypeDistribution);
            }
    
            // Add insights
            if (archetypesData.insights.length > 0) {
                const insightsDiv = document.createElement('div');
                insightsDiv.className = 'archetype-insights';
                insightsDiv.innerHTML = `
                    <h4>Team Archetype Insights</h4>
                    <ul>${archetypesData.insights.map(i => `<li>${i}</li>`).join('')}</ul>
                `;
                archetypesContainer.appendChild(insightsDiv);
            }
        }
    
        createArchetypeDistributionChart(distribution) {
            const canvas = document.getElementById('archetypeDistributionChart');
            if (!canvas) return;
    
            const ctx = canvas.getContext('2d');
            
            new this.chartJs(ctx, {
                type: 'doughnut',
                data: {
                    labels: distribution.map(d => d.archetype),
                    datasets: [{
                        data: distribution.map(d => d.count),
                        backgroundColor: this.colorScheme.primary,
                        borderWidth: 2,
                        borderColor: '#fff'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'right',
                            labels: {
                                padding: 20,
                                font: {
                                    size: 12
                                }
                            }
                        },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    const label = context.label || '';
                                    const value = context.parsed || 0;
                                    const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                    const percentage = ((value / total) * 100).toFixed(1);
                                    return `${label}: ${value} (${percentage}%)`;
                                }
                            }
                        }
                    }
                }
            });
        }
    
        async displayDiversityAnalysis(diversityData) {
            const container = document.getElementById('analysisResults') || document.getElementById('visualizationContainer');
            if (!container) return;
    
            container.innerHTML = '<div id="diversityContainer" class="diversity-container"></div>';
            const diversityContainer = document.getElementById('diversityContainer');
    
            // Overall diversity score
            const scoreCard = document.createElement('div');
            scoreCard.className = 'diversity-score-card';
            scoreCard.innerHTML = `
                <h3>Overall Diversity Score</h3>
                <div class="score-display">
                    <div class="circular-progress" style="--progress: ${diversityData.overallScore}">
                        <span class="score-value">${Math.round(diversityData.overallScore)}</span>
                    </div>
                    <span class="score-label">out of 100</span>
                </div>
            `;
            diversityContainer.appendChild(scoreCard);
    
            // Diversity dimensions
            const dimensions = ['interestDiversity', 'skillDiversity', 'experienceDiversity'];
            const dimensionsCard = document.createElement('div');
            dimensionsCard.className = 'diversity-dimensions';
            
            dimensionsCard.innerHTML = `
                <h4>Diversity Dimensions</h4>
                <div class="dimensions-grid">
                    ${dimensions.map(dim => {
                        const data = diversityData[dim];
                        return `
                            <div class="dimension-card">
                                <h5>${dim.replace('Diversity', ' Diversity')}</h5>
                                <div class="dimension-score">${data.score}/100</div>
                                <div class="dimension-interpretation ${data.interpretation.toLowerCase().replace(/\s+/g, '-')}">
                                    ${data.interpretation}
                                </div>
                                ${dim === 'skillDiversity' ? `
                                    <div class="dimension-detail">
                                        <strong>${data.uniqueSkills}</strong> unique skills
                                    </div>
                                ` : ''}
                                ${dim === 'experienceDiversity' ? `
                                    <div class="dimension-detail">
                                        Industries: ${data.industries.join(', ') || 'None identified'}
                                    </div>
                                ` : ''}
                            </div>
                        `;
                    }).join('')}
                </div>
            `;
            diversityContainer.appendChild(dimensionsCard);
    
            // Create diversity radar chart
            const chartContainer = document.createElement('div');
            chartContainer.className = 'diversity-chart-container';
            chartContainer.innerHTML = '<canvas id="diversityRadarChart" width="400" height="400"></canvas>';
            diversityContainer.appendChild(chartContainer);
            
            this.createDiversityRadarChart(diversityData);
    
            // Insights and recommendations
            const insightsCard = document.createElement('div');
            insightsCard.className = 'diversity-insights-card';
            insightsCard.innerHTML = `
                ${diversityData.insights.length > 0 ? `
                    <div class="insights-section">
                        <h4>Insights</h4>
                        <ul>${diversityData.insights.map(i => `<li>${i}</li>`).join('')}</ul>
                    </div>
                ` : ''}
                ${diversityData.recommendations.length > 0 ? `
                    <div class="recommendations-section">
                        <h4>Recommendations</h4>
                        <ul>${diversityData.recommendations.map(r => `<li>${r}</li>`).join('')}</ul>
                    </div>
                ` : ''}
            `;
            diversityContainer.appendChild(insightsCard);
        }
    
        createDiversityRadarChart(diversityData) {
            const canvas = document.getElementById('diversityRadarChart');
            if (!canvas) return;
    
            const ctx = canvas.getContext('2d');
            
            new this.chartJs(ctx, {
                type: 'radar',
                data: {
                    labels: ['Interest Diversity', 'Skill Diversity', 'Experience Diversity'],
                    datasets: [{
                        label: 'Team Diversity',
                        data: [
                            diversityData.interestDiversity.score,
                            diversityData.skillDiversity.score,
                            diversityData.experienceDiversity.score
                        ],
                        backgroundColor: this.colorScheme.primary[2] + '40',
                        borderColor: this.colorScheme.primary[2],
                        borderWidth: 2,
                        pointBackgroundColor: this.colorScheme.primary[2],
                        pointBorderColor: '#fff',
                        pointHoverBackgroundColor: '#fff',
                        pointHoverBorderColor: this.colorScheme.primary[2]
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        r: {
                            beginAtZero: true,
                            max: 100,
                            ticks: {
                                stepSize: 20
                            }
                        }
                    },
                    plugins: {
                        legend: {
                            display: false
                        }
                    }
                }
            });
        }
    
        async highlightOutliers(outliersData) {
            const container = document.getElementById('analysisResults') || document.getElementById('visualizationContainer');
            if (!container) return;
    
            container.innerHTML = '<div id="outliersContainer" class="outliers-container"></div>';
            const outliersContainer = document.getElementById('outliersContainer');
    
            // Create sections for different outlier types
            const outlierTypes = [
                { key: 'statistical', title: 'Statistical Outliers', icon: '📊' },
                { key: 'unique', title: 'Unique Profiles', icon: '🌟' },
                { key: 'exceptional', title: 'Exceptional Performers', icon: '🏆' }
            ];
    
            outlierTypes.forEach(type => {
                const outliers = outliersData[type.key];
                if (outliers && outliers.length > 0) {
                    const section = document.createElement('div');
                    section.className = 'outlier-section';
                    
                    section.innerHTML = `
                        <h3>${type.icon} ${type.title}</h3>
                        <div class="outliers-grid">
                            ${outliers.map(outlier => `
                                <div class="outlier-card ${type.key}">
                                    <h4>${outlier.profile}</h4>
                                    <div class="outlier-reason">${outlier.reason}</div>
                                    ${type.key === 'statistical' ? `
                                        <div class="outlier-details">
                                            <strong>Outlier Score:</strong> ${outlier.outlierScore.toFixed(2)}σ
                                            <br>
                                            <strong>In categories:</strong> ${outlier.outlierCategories.join(', ')}
                                        </div>
                                    ` : ''}
                                    ${type.key === 'unique' ? `
                                        <div class="outlier-details">
                                            <strong>Unique combinations:</strong>
                                            <div class="combo-tags">
                                                ${outlier.uniqueCombinations.map(combo => 
                                                    `<span class="combo-tag">${combo}</span>`
                                                ).join('')}
                                            </div>
                                        </div>
                                    ` : ''}
                                    ${type.key === 'exceptional' ? `
                                        <div class="outlier-details">
                                            <strong>Average Score:</strong> ${Math.round(outlier.avgScore)}%
                                            <br>
                                            <strong>Top Categories:</strong> ${outlier.topCategories.join(', ')}
                                        </div>
                                    ` : ''}
                                </div>
                            `).join('')}
                        </div>
                    `;
                    
                    outliersContainer.appendChild(section);
                }
            });
    
            // Add insights
            if (outliersData.insights && outliersData.insights.length > 0) {
                const insightsDiv = document.createElement('div');
                insightsDiv.className = 'outlier-insights';
                insightsDiv.innerHTML = `
                    <h4>Outlier Analysis Insights</h4>
                    <ul>${outliersData.insights.map(i => `<li>${i}</li>`).join('')}</ul>
                `;
                outliersContainer.appendChild(insightsDiv);
            }
    
            // Visual highlight on main chart
            this.highlightOutlierProfilesOnChart(outliersData);
        }
    
        highlightOutlierProfilesOnChart(outliersData) {
            const mainChart = this.charts.get('mainRadarChart');
            if (!mainChart) return;
    
            // Collect all outlier profile IDs
            const outlierProfileIds = new Set();
            ['statistical', 'unique', 'exceptional'].forEach(type => {
                (outliersData[type] || []).forEach(outlier => {
                    outlierProfileIds.add(outlier.profileId);
                });
            });
    
            // Update chart datasets to highlight outliers
            mainChart.data.datasets.forEach(dataset => {
                const profile = Array.from(this.activeVisualizations).find(v => 
                    v.type === 'profile' && dataset.label === v.card?.querySelector('.profile-name')?.textContent
                );
                
                if (profile && outlierProfileIds.has(profile.id)) {
                    dataset.borderWidth = 4;
                    dataset.borderColor = this.colorScheme.semantic.warning;
                    dataset.pointRadius = 6;
                }
            });
    
            mainChart.update();
        }
    
        async displayCorrelationNetwork(correlationsData) {
            if (!this.d3) {
                console.error('D3.js not loaded yet');
                return;
            }
    
            const container = document.getElementById('analysisResults') || document.getElementById('visualizationContainer');
            if (!container) return;
    
            container.innerHTML = '<div id="correlationNetworkContainer" class="correlation-container"></div>';
    
            // Create network visualization
            const width = 800;
            const height = 600;
    
            const svg = this.d3.select('#correlationNetworkContainer')
                .append('svg')
                .attr('width', width)
                .attr('height', height);
    
            // Create nodes from interest categories
            const nodes = correlationsData.matrix.map((_, i) => ({
                id: i,
                name: this.getInterestCategoryName(i),
                group: this.getInterestGroup(i)
            }));
    
            // Create links from strong correlations
            const links = [];
            correlationsData.strongPositive.forEach(corr => {
                const sourceIndex = this.getInterestIndex(corr.interest1);
                const targetIndex = this.getInterestIndex(corr.interest2);
                if (sourceIndex >= 0 && targetIndex >= 0) {
                    links.push({
                        source: sourceIndex,
                        target: targetIndex,
                        value: corr.correlation,
                        type: 'positive'
                    });
                }
            });
    
            correlationsData.strongNegative.forEach(corr => {
                const sourceIndex = this.getInterestIndex(corr.interest1);
                const targetIndex = this.getInterestIndex(corr.interest2);
                if (sourceIndex >= 0 && targetIndex >= 0) {
                    links.push({
                        source: sourceIndex,
                        target: targetIndex,
                        value: Math.abs(corr.correlation),
                        type: 'negative'
                    });
                }
            });
    
            // Create force simulation
            const simulation = this.d3.forceSimulation(nodes)
                .force('link', this.d3.forceLink(links).id(d => d.id).distance(100))
                .force('charge', this.d3.forceManyBody().strength(-300))
                .force('center', this.d3.forceCenter(width / 2, height / 2))
                .force('collision', this.d3.forceCollide().radius(30));
    
            // Create links
            const link = svg.append('g')
                .attr('class', 'links')
                .selectAll('line')
                .data(links)
                .enter().append('line')
                .attr('stroke-width', d => Math.sqrt(d.value * 10))
                .attr('stroke', d => d.type === 'positive' ? '#4CAF50' : '#F44336')
                .attr('stroke-opacity', 0.6);
    
            // Create nodes
            const node = svg.append('g')
                .attr('class', 'nodes')
                .selectAll('g')
                .data(nodes)
                .enter().append('g');
    
            node.append('circle')
                .attr('r', 20)
                .attr('fill', d => this.colorScheme.primary[d.group % this.colorScheme.primary.length])
                .call(this.d3.drag()
                    .on('start', dragstarted)
                    .on('drag', dragged)
                    .on('end', dragended));
    
            node.append('text')
                .text(d => d.name)
                .attr('x', 0)
                .attr('y', 0)
                .attr('text-anchor', 'middle')
                .attr('dominant-baseline', 'middle')
                .style('fill', 'white')
                .style('font-size', '10px')
                .style('font-weight', 'bold');
    
            // Add tooltip
            const tooltip = this.d3.select('body').append('div')
                .attr('class', 'network-tooltip')
                .style('opacity', 0);
    
            node.on('mouseover', function(event, d) {
                tooltip.transition().duration(200).style('opacity', .9);
                tooltip.html(d.name)
                    .style('left', (event.pageX) + 'px')
                    .style('top', (event.pageY - 28) + 'px');
            })
            .on('mouseout', function() {
                tooltip.transition().duration(500).style('opacity', 0);
            });
    
            // Update positions on tick
            simulation.on('tick', () => {
                link
                    .attr('x1', d => d.source.x)
                    .attr('y1', d => d.source.y)
                    .attr('x2', d => d.target.x)
                    .attr('y2', d => d.target.y);
    
                node.attr('transform', d => `translate(${d.x},${d.y})`);
            });
    
            // Drag functions
            function dragstarted(event, d) {
                if (!event.active) simulation.alphaTarget(0.3).restart();
                d.fx = d.x;
                d.fy = d.y;
            }
    
            function dragged(event, d) {
                d.fx = event.x;
                d.fy = event.y;
            }
    
            function dragended(event, d) {
                if (!event.active) simulation.alphaTarget(0);
                d.fx = null;
                d.fy = null;
            }
    
            // Add correlation insights
            this.displayCorrelationInsights(correlationsData);
        }
    
        displayCorrelationInsights(correlationsData) {
            const container = document.getElementById('correlationNetworkContainer');
            if (!container) return;
    
            const insightsDiv = document.createElement('div');
            insightsDiv.className = 'correlation-insights';
            
            insightsDiv.innerHTML = `
                <h4>Correlation Insights</h4>
                ${correlationsData.insights.length > 0 ? `
                    <ul>${correlationsData.insights.map(i => `<li>${i}</li>`).join('')}</ul>
                ` : ''}
                ${correlationsData.predictions && correlationsData.predictions.length > 0 ? `
                    <h4>Interest Predictions</h4>
                    <div class="predictions-grid">
                        ${correlationsData.predictions.map(pred => `
                            <div class="prediction-card">
                                <strong>${pred.profile}</strong>
                                <div class="prediction-content">
                                    Likely interested in <span class="interest-tag">${pred.interest}</span>
                                    <div class="confidence">Confidence: ${pred.confidence}%</div>
                                </div>
                            </div>
                        `).join('')}
                    </div>
                ` : ''}
            `;
            
            container.appendChild(insightsDiv);
        }
    
        async displayNetworkGraph(networkData) {
            if (!this.d3) {
                console.error('D3.js not loaded yet');
                return;
            }
    
            const container = document.getElementById('analysisResults') || document.getElementById('visualizationContainer');
            if (!container) return;
    
            container.innerHTML = '<div id="networkGraphContainer" class="network-container"></div>';
    
            const width = 900;
            const height = 700;
    
            const svg = this.d3.select('#networkGraphContainer')
                .append('svg')
                .attr('width', width)
                .attr('height', height);
    
            // Create force simulation
            const simulation = this.d3.forceSimulation(networkData.nodes)
                .force('link', this.d3.forceLink(networkData.links)
                    .id(d => d.id)
                    .distance(d => (1 - d.value) * 150))
                .force('charge', this.d3.forceManyBody().strength(-200))
                .force('center', this.d3.forceCenter(width / 2, height / 2))
                .force('collision', this.d3.forceCollide().radius(40));
    
            // Create arrow markers for directed edges
            svg.append('defs').selectAll('marker')
                .data(['strong-skill-match', 'interest-alignment', 'general-similarity'])
                .enter().append('marker')
                .attr('id', d => `arrow-${d}`)
                .attr('viewBox', '0 -5 10 10')
                .attr('refX', 25)
                .attr('refY', 0)
                .attr('markerWidth', 6)
                .attr('markerHeight', 6)
                .attr('orient', 'auto')
                .append('path')
                .attr('d', 'M0,-5L10,0L0,5')
                .attr('fill', d => {
                    if (d === 'strong-skill-match') return '#4CAF50';
                    if (d === 'interest-alignment') return '#2196F3';
                    return '#9E9E9E';
                });
    
            // Create links
            const link = svg.append('g')
                .attr('class', 'links')
                .selectAll('line')
                .data(networkData.links)
                .enter().append('line')
                .attr('stroke-width', d => Math.sqrt(d.value * 5))
                .attr('stroke', d => {
                    if (d.type === 'strong-skill-match') return '#4CAF50';
                    if (d.type === 'interest-alignment') return '#2196F3';
                    return '#9E9E9E';
                })
                .attr('stroke-opacity', 0.6)
                .attr('marker-end', d => `url(#arrow-${d.type})`);
    
            // Create nodes
            const node = svg.append('g')
                .attr('class', 'nodes')
                .selectAll('g')
                .data(networkData.nodes)
                .enter().append('g');
    
            // Node circles
            node.append('circle')
                .attr('r', 30)
                .attr('fill', d => this.colorScheme.primary[this.getGroupIndex(d.group)])
                .attr('stroke', '#fff')
                .attr('stroke-width', 2)
                .call(this.d3.drag()
                    .on('start', dragstarted)
                    .on('drag', dragged)
                    .on('end', dragended));
    
            // Node labels
            node.append('text')
                .text(d => d.name.split(' ')[0]) // First name only
                .attr('x', 0)
                .attr('y', 40)
                .attr('text-anchor', 'middle')
                .style('font-size', '12px')
                .style('font-weight', 'bold');
    
            // Tooltip
            const tooltip = this.d3.select('body').append('div')
                .attr('class', 'network-tooltip')
                .style('opacity', 0);
    
            node.on('mouseover', function(event, d) {
                tooltip.transition().duration(200).style('opacity', .9);
                const skills = (d.skills || []).slice(0, 3).map(s => 
                    typeof s === 'string' ? s : s.name
                ).join(', ');
                tooltip.html(`<strong>${d.name}</strong><br/>Group: ${d.group}<br/>Top skills: ${skills}`)
                    .style('left', (event.pageX) + 'px')
                    .style('top', (event.pageY - 28) + 'px');
            })
            .on('mouseout', function() {
                tooltip.transition().duration(500).style('opacity', 0);
            });
    
            // Update positions
            simulation.on('tick', () => {
                link
                    .attr('x1', d => d.source.x)
                    .attr('y1', d => d.source.y)
                    .attr('x2', d => d.target.x)
                    .attr('y2', d => d.target.y);
    
                node.attr('transform', d => `translate(${d.x},${d.y})`);
            });
    
            // Drag functions
            function dragstarted(event, d) {
                if (!event.active) simulation.alphaTarget(0.3).restart();
                d.fx = d.x;
                d.fy = d.y;
            }
    
            function dragged(event, d) {
                d.fx = event.x;
                d.fy = event.y;
            }
    
            function dragended(event, d) {
                if (!event.active) simulation.alphaTarget(0);
                d.fx = null;
                d.fy = null;
            }
    
            // Add network metrics
            this.displayNetworkMetrics(networkData);
        }
    
        displayNetworkMetrics(networkData) {
            const container = document.getElementById('networkGraphContainer');
            if (!container) return;
    
            const metricsDiv = document.createElement('div');
            metricsDiv.className = 'network-metrics';
            
            metricsDiv.innerHTML = `
                <h4>Network Metrics</h4>
                <div class="metrics-grid">
                    <div class="metric-card">
                        <span class="metric-value">${(networkData.metrics.density * 100).toFixed(1)}%</span>
                        <span class="metric-label">Network Density</span>
                    </div>
                    <div class="metric-card">
                        <span class="metric-value">${networkData.metrics.avgDegree.toFixed(1)}</span>
                        <span class="metric-label">Avg Connections</span>
                    </div>
                    <div class="metric-card">
                        <span class="metric-value">${networkData.metrics.clusters.length}</span>
                        <span class="metric-label">Clusters Found</span>
                    </div>
                </div>
                ${networkData.insights && networkData.insights.length > 0 ? `
                    <h4>Network Insights</h4>
                    <ul>${networkData.insights.map(i => `<li>${i}</li>`).join('')}</ul>
                ` : ''}
            `;
            
            container.appendChild(metricsDiv);
        }
    
        async displayPredictions(predictionsData) {
            const container = document.getElementById('analysisResults') || document.getElementById('visualizationContainer');
            if (!container) return;
    
            container.innerHTML = '<div id="predictionsContainer" class="predictions-container"></div>';
            const predictionsContainer = document.getElementById('predictionsContainer');
    
            // Individual predictions
            if (predictionsData.individual && predictionsData.individual.length > 0) {
                const individualSection = document.createElement('div');
                individualSection.className = 'predictions-section';
                
                individualSection.innerHTML = `
                    <h3>Individual Career Trajectories</h3>
                    <div class="trajectory-grid">
                        ${predictionsData.individual.map(pred => `
                            <div class="trajectory-card">
                                <h4>${pred.profile}</h4>
                                <div class="current-stage">
                                    <span class="label">Current:</span>
                                    <span class="stage-badge">${pred.currentStage}</span>
                                </div>
                                <div class="predicted-path">
                                    <span class="label">Predicted Path:</span>
                                    <div class="path-timeline">
                                        ${pred.predictedPath.map((stage, i) => `
                                            <div class="path-step">
                                                <div class="step-marker">${i + 1}</div>
                                                <div class="step-content">
                                                    <div class="step-role">${stage}</div>
                                                    <div class="step-time">~${pred.timeline[i]} years</div>
                                                </div>
                                            </div>
                                        `).join('<div class="path-connector"></div>')}
                                    </div>
                                </div>
                                <div class="confidence-meter">
                                    <span class="label">Confidence:</span>
                                    <div class="meter">
                                        <div class="meter-fill" style="width: ${pred.confidence}%"></div>
                                    </div>
                                    <span class="value">${pred.confidence}%</span>
                                </div>
                                ${pred.keyMilestones && pred.keyMilestones.length > 0 ? `
                                    <div class="milestones">
                                        <span class="label">Key Milestones:</span>
                                        <ul>
                                            ${pred.keyMilestones.map(m => `
                                                <li class="milestone-item">
                                                    <span class="milestone-type ${m.priority.toLowerCase()}">${m.type}</span>
                                                    ${m.description} (${m.timeframe})
                                                </li>
                                            `).join('')}
                                        </ul>
                                    </div>
                                ` : ''}
                                ${pred.recommendations && pred.recommendations.length > 0 ? `
                                    <div class="recommendations">
                                        <span class="label">Recommendations:</span>
                                        <ul>
                                            ${pred.recommendations.map(r => `<li>${r}</li>`).join('')}
                                        </ul>
                                    </div>
                                ` : ''}
                            </div>
                        `).join('')}
                    </div>
                `;
                
                predictionsContainer.appendChild(individualSection);
            }
    
            // Collective trajectory
            if (predictionsData.collective) {
                const collectiveSection = document.createElement('div');
                collectiveSection.className = 'collective-trajectory';
                
                collectiveSection.innerHTML = `
                    <h3>Team Evolution Forecast</h3>
                    <div class="evolution-grid">
                        <div class="composition-chart">
                            <h4>Current Composition</h4>
                            <canvas id="currentCompositionChart" width="300" height="300"></canvas>
                        </div>
                        <div class="composition-chart">
                            <h4>Projected in 3 Years</h4>
                            <canvas id="futureCompositionChart" width="300" height="300"></canvas>
                        </div>
                    </div>
                    ${predictionsData.collective.risks && predictionsData.collective.risks.length > 0 ? `
                        <div class="trajectory-risks">
                            <h4>⚠️ Risks</h4>
                            <ul>${predictionsData.collective.risks.map(r => `<li>${r}</li>`).join('')}</ul>
                        </div>
                    ` : ''}
                    ${predictionsData.collective.opportunities && predictionsData.collective.opportunities.length > 0 ? `
                        <div class="trajectory-opportunities">
                            <h4>✨ Opportunities</h4>
                            <ul>${predictionsData.collective.opportunities.map(o => `<li>${o}</li>`).join('')}</ul>
                        </div>
                    ` : ''}
                `;
                
                predictionsContainer.appendChild(collectiveSection);
                
                // Create composition charts
                if (predictionsData.collective.currentComposition) {
                    this.createCompositionChart('currentCompositionChart', predictionsData.collective.currentComposition);
                }
                if (predictionsData.collective.futureState) {
                    this.createCompositionChart('futureCompositionChart', predictionsData.collective.futureState);
                }
            }
    
            // Trajectory insights
            if (predictionsData.insights && predictionsData.insights.length > 0) {
                const insightsDiv = document.createElement('div');
                insightsDiv.className = 'trajectory-insights';
                insightsDiv.innerHTML = `
                    <h4>Career Trajectory Insights</h4>
                    <ul>${predictionsData.insights.map(i => `<li>${i}</li>`).join('')}</ul>
                `;
                predictionsContainer.appendChild(insightsDiv);
            }
        }
    
        createCompositionChart(canvasId, compositionData) {
            const canvas = document.getElementById(canvasId);
            if (!canvas) return;
    
            const ctx = canvas.getContext('2d');
            
            new this.chartJs(ctx, {
                type: 'pie',
                data: {
                    labels: compositionData.map(d => d.stage),
                    datasets: [{
                        data: compositionData.map(d => d.count),
                        backgroundColor: this.colorScheme.gradient.blue,
                        borderWidth: 2,
                        borderColor: '#fff'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: {
                                padding: 15,
                                font: {
                                    size: 11
                                }
                            }
                        },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    const label = context.label || '';
                                    const value = context.parsed || 0;
                                    const percentage = context.dataset.data[context.dataIndex];
                                    return `${label}: ${value} (${percentage.toFixed(1)}%)`;
                                }
                            }
                        }
                    }
                }
            });
        }
    
        // Display Methods for Analysis Results
    
        async displayAnalysisResults(results) {
            const container = document.getElementById('analysisResults') || document.getElementById('visualizationContainer');
            if (!container) return;
    
            container.innerHTML = `
                <div class="analysis-summary">
                    <h3>Analysis Summary</h3>
                    <div class="summary-stats">
                        <div class="stat-card">
                            <span class="stat-value">${results.summary.totalProfiles}</span>
                            <span class="stat-label">Total Profiles</span>
                        </div>
                        <div class="stat-card">
                            <span class="stat-value">${results.clusters ? results.clusters.length : 0}</span>
                            <span class="stat-label">Interest Clusters</span>
                        </div>
                        <div class="stat-card">
                            <span class="stat-value">${results.summary.topSkills.length}</span>
                            <span class="stat-label">Unique Skills</span>
                        </div>
                    </div>
                </div>
            `;
    
            // Display top skills
            if (results.summary.topSkills.length > 0) {
                const skillsSection = document.createElement('div');
                skillsSection.className = 'top-skills-section';
                skillsSection.innerHTML = `
                    <h4>Top Skills</h4>
                    <div class="skills-chart">
                        <canvas id="topSkillsChart" width="600" height="300"></canvas>
                    </div>
                `;
                container.appendChild(skillsSection);
                
                this.createTopSkillsChart(results.summary.topSkills);
            }
    
            // Display clusters
            if (results.clusters && results.clusters.length > 0) {
                const clustersSection = document.createElement('div');
                clustersSection.className = 'clusters-visualization';
                clustersSection.innerHTML = `
                    <h4>Interest Clusters</h4>
                    <div class="clusters-grid">
                        ${results.clusters.map((cluster, i) => `
                            <div class="cluster-viz">
                                <h5>Cluster ${i + 1}</h5>
                                <div class="cluster-size">${cluster.profiles.length} profiles</div>
                                <div class="cluster-interests">
                                    Top interests: ${cluster.characteristics.topInterests.join(', ')}
                                </div>
                            </div>
                        `).join('')}
                    </div>
                `;
                container.appendChild(clustersSection);
            }
    
            // Display insights
            if (results.insights && results.insights.length > 0) {
                const insightsSection = document.createElement('div');
                insightsSection.className = 'analysis-insights';
                insightsSection.innerHTML = `
                    <h4>Key Insights</h4>
                    <ul>${results.insights.map(i => `<li>${i}</li>`).join('')}</ul>
                `;
                container.appendChild(insightsSection);
            }
        }
    
        createTopSkillsChart(topSkills) {
            const canvas = document.getElementById('topSkillsChart');
            if (!canvas) return;
    
            const ctx = canvas.getContext('2d');
            
            new this.chartJs(ctx, {
                type: 'bar',
                data: {
                    labels: topSkills.map(s => s.skill),
                    datasets: [{
                        label: 'Frequency',
                        data: topSkills.map(s => s.count),
                        backgroundColor: this.colorScheme.gradient.green[4],
                        borderColor: this.colorScheme.gradient.green[6],
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        y: {
                            beginAtZero: true,
                            title: {
                                display: true,
                                text: 'Number of Profiles'
                            }
                        },
                        x: {
                            title: {
                                display: true,
                                text: 'Skills'
                            }
                        }
                    },
                    plugins: {
                        legend: {
                            display: false
                        },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    const value = context.parsed.y;
                                    const percentage = topSkills[context.dataIndex].percentage;
                                    return `Count: ${value} (${percentage.toFixed(1)}% of profiles)`;
                                }
                            }
                        }
                    }
                }
            });
        }
    
        async displayAIInsights(insights) {
            const container = document.getElementById('aiInsightsContainer') || document.getElementById('analysisResults');
            if (!container) return;
    
            container.innerHTML = `
                <div class="ai-insights-container">
                    <h3>🤖 AI-Powered Insights</h3>
                    ${insights.collective ? `
                        <div class="collective-intelligence">
                            <h4>Collective Intelligence Analysis</h4>
                            <div class="swot-grid">
                                ${['strengths', 'weaknesses', 'opportunities', 'threats'].map(type => `
                                    <div class="swot-quadrant ${type}">
                                        <h5>${type.charAt(0).toUpperCase() + type.slice(1)}</h5>
                                        <ul>
                                            ${(insights.collective[type] || []).map(item => `<li>${item}</li>`).join('')}
                                        </ul>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    ` : ''}
                    ${insights.trends ? `
                        <div class="trend-analysis">
                            <h4>Trend Analysis</h4>
                            ${insights.trends.skillEvolution && insights.trends.skillEvolution.length > 0 ? `
                                <div class="trend-section">
                                    <h5>Skill Evolution</h5>
                                    <ul>${insights.trends.skillEvolution.map(t => `<li>${t}</li>`).join('')}</ul>
                                </div>
                            ` : ''}
                        </div>
                    ` : ''}
                    ${insights.predictions && insights.predictions.length > 0 ? `
                        <div class="ai-predictions">
                            <h4>Predictions</h4>
                            <div class="predictions-list">
                                ${insights.predictions.map(pred => `
                                    <div class="prediction-item">
                                        <span class="prediction-type">${pred.type}</span>
                                        <p>${pred.prediction}</p>
                                        <div class="prediction-meta">
                                            <span class="confidence">Confidence: ${pred.confidence}%</span>
                                            <span class="rationale">${pred.rationale}</span>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    ` : ''}
                    ${insights.recommendations && insights.recommendations.length > 0 ? `
                        <div class="team-recommendations">
                            <h4>Team Recommendations</h4>
                            <div class="recommendations-grid">
                                ${insights.recommendations.map(rec => `
                                    <div class="recommendation-card ${rec.priority.toLowerCase()}">
                                        <span class="rec-type">${rec.type}</span>
                                        <p>${rec.recommendation}</p>
                                        <span class="priority-badge">${rec.priority} Priority</span>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    ` : ''}
                </div>
            `;
        }
    
        // Utility Methods
    
        getInterestCategoryName(index) {
            const categories = [
                'technology', 'business', 'education', 'healthcare', 
                'creative', 'social', 'sports', 'travel', 'food', 'environment',
                'finance', 'science', 'engineering', 'leadership', 'innovation'
            ];
            return categories[index] || `Category ${index}`;
        }
    
        getInterestIndex(interest) {
            const categories = [
                'technology', 'business', 'education', 'healthcare', 
                'creative', 'social', 'sports', 'travel', 'food', 'environment',
                'finance', 'science', 'engineering', 'leadership', 'innovation'
            ];
            return categories.indexOf(interest);
        }
    
        getInterestGroup(index) {
            // Group interests into broader categories
            if (index < 3) return 0; // Tech & Business
            if (index < 6) return 1; // People & Health
            if (index < 9) return 2; // Lifestyle
            return 3; // Professional
        }
    
        getGroupIndex(groupName) {
            const groups = ['technology', 'business', 'creative', 'social', 'leadership'];
            return groups.indexOf(groupName) !== -1 ? groups.indexOf(groupName) : 0;
        }
    
        refreshVisualizations() {
            // Refresh all active visualizations
            this.charts.forEach(chart => {
                chart.update();
            });
        }
    
        async refreshAllVisualizations(profiles = null) {
            // Clear existing charts
            this.charts.forEach(chart => {
                if (chart && typeof chart.destroy === 'function') {
                    chart.destroy();
                }
            });
            this.charts.clear();
            
            // Get profiles if not provided
            if (!profiles) {
                profiles = this.profileManager?.getAllProfiles() || [];
            }
            
            if (profiles.length > 0) {
                // Create overview charts
                await this.createOverviewCharts(profiles);
            }
        }
    
        async createOverviewCharts(profiles) {
            try {
                // Create interest distribution chart
                const interestData = this.aggregateInterests(profiles);
                if (Object.keys(interestData).length > 0) {
                    await this.createInterestChart(interestData);
                }
    
                // Create skill distribution chart
                const skillData = this.aggregateSkills(profiles);
                if (skillData.length > 0) {
                    await this.createSkillChart(skillData);
                }
            } catch (error) {
                console.error('Error creating overview charts:', error);
            }
        }
    
        aggregateInterests(profiles) {
            const interests = {};
            profiles.forEach(profile => {
                if (profile.interests) {
                    Object.entries(profile.interests).forEach(([category, score]) => {
                        if (score > 0) {
                            interests[category] = (interests[category] || 0) + score;
                        }
                    });
                }
            });
            
            // Average the scores
            Object.keys(interests).forEach(category => {
                interests[category] = Math.round(interests[category] / profiles.length);
            });
            
            return interests;
        }
    
        aggregateSkills(profiles) {
            const skillCounts = {};
            profiles.forEach(profile => {
                if (profile.skills) {
                    profile.skills.forEach(skill => {
                        const skillName = typeof skill === 'string' ? skill : skill.name;
                        skillCounts[skillName] = (skillCounts[skillName] || 0) + 1;
                    });
                }
            });
            
            return Object.entries(skillCounts)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 10)
                .map(([name, count]) => ({ name, count }));
        }
    
        async createInterestChart(interestData) {
            const canvas = document.getElementById('visualizationChart');
            if (!canvas) {
                console.warn('Visualization canvas not found');
                return;
            }
    
            // Clear existing chart
            const existingChart = this.charts.get('interestChart');
            if (existingChart) {
                existingChart.destroy();
            }
    
            const ctx = canvas.getContext('2d');
            const chart = new this.chartJs(ctx, {
                type: 'doughnut',
                data: {
                    labels: Object.keys(interestData),
                    datasets: [{
                        data: Object.values(interestData),
                        backgroundColor: [
                            '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0',
                            '#9966FF', '#FF9F40', '#FF6384', '#C9CBCF'
                        ],
                        borderWidth: 2,
                        borderColor: '#fff'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        title: {
                            display: true,
                            text: 'Team Interest Distribution',
                            font: { size: 16, weight: 'bold' }
                        },
                        legend: {
                            position: 'right'
                        },
                        tooltip: {
                            callbacks: {
                                label: function(context) {
                                    const value = context.parsed;
                                    const total = context.dataset.data.reduce((a, b) => a + b, 0);
                                    const percentage = ((value / total) * 100).toFixed(1);
                                    return `${context.label}: ${value}% (${percentage}% of team)`;
                                }
                            }
                        }
                    }
                }
            });
    
            this.charts.set('interestChart', chart);
            return chart;
        }
    
        async createSkillChart(skillData) {
            // For skill chart, we need a different canvas or we'll create it in a different container
            // For now, let's update the main chart with skill data if no interest data exists
            const canvas = document.getElementById('visualizationChart');
            if (!canvas) {
                console.warn('Visualization canvas not found');
                return;
            }
    
            // Only create skill chart if there's no interest chart
            if (this.charts.has('interestChart')) {
                return; // Interest chart takes priority
            }
    
            // Clear existing chart
            const existingChart = this.charts.get('skillChart');
            if (existingChart) {
                existingChart.destroy();
            }
    
            const ctx = canvas.getContext('2d');
            const chart = new this.chartJs(ctx, {
                type: 'bar',
                data: {
                    labels: skillData.map(skill => skill.name),
                    datasets: [{
                        label: 'Frequency',
                        data: skillData.map(skill => skill.count),
                        backgroundColor: '#36A2EB',
                        borderColor: '#2E8BC0',
                        borderWidth: 1
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        title: {
                            display: true,
                            text: 'Top Team Skills',
                            font: { size: 16, weight: 'bold' }
                        },
                        legend: {
                            display: false
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            title: {
                                display: true,
                                text: 'Number of Team Members'
                            }
                        },
                        x: {
                            title: {
                                display: true,
                                text: 'Skills'
                            }
                        }
                    }
                }
            });
    
            this.charts.set('skillChart', chart);
            return chart;
        }
    
        reset() {
            // Clear all visualizations
            this.charts.forEach(chart => {
                chart.destroy();
            });
            this.charts.clear();
            this.activeVisualizations.clear();
            
            // Clear containers
            const containers = [
                'profileList',
                'analysisResults',
                'visualizationContainer',
                'aiInsightsContainer'
            ];
            
            containers.forEach(id => {
                const container = document.getElementById(id);
                if (container) {
                    container.innerHTML = '';
                }
            });
        }
    } 

    // Main Application
    // LinkedIn Interest Analyzer - GOD LEVEL Edition
    // Main Application Module
    
    class LinkedInAnalyzerApp {
        constructor() {
            this.version = '2.0.0 - GOD LEVEL';
            
            try {
                this.initializeModules();
                this.setupEventListeners();
                this.initializeUI();
                
                // Delay checkForStoredData to ensure all modules are ready
                setTimeout(() => {
                    this.checkForStoredData();
                }, 100);
            } catch (error) {
                console.error('Critical error during app construction:', error);
                // Don't try to use error handler here as it might not be initialized
                setTimeout(() => {
                    alert('Failed to initialize the application. Please refresh the page.');
                }, 100);
            }
        }
    
        initializeModules() {
            // Initialize error handling first
            this.errorHandler = new ErrorHandler();
            
            try {
                // Core modules
                console.log('Initializing DataPersistence...');
                this.dataPersistence = new DataPersistence();
                
                console.log('Initializing ProfileManager...');
                this.profileManager = new ProfileManager(this.dataPersistence);
                
                console.log('Initializing AnalysisEngine...');
                this.analysisEngine = new AnalysisEngine();
                
                console.log('Initializing AIEngine...');
                this.aiEngine = new AIEngine();
                
                // UI modules
                console.log('Initializing AnimationEngine...');
                this.animationEngine = new AnimationEngine();
                
                console.log('Initializing VisualizationManager...');
                this.visualizationManager = new VisualizationManager(this.animationEngine);
                
                console.log('Initializing UIController...');
                this.uiController = new UIController(this.animationEngine);
                
                // Utility modules
                console.log('Initializing ExportManager...');
                this.exportManager = new ExportManager();
                
                // Set up module connections
                this.analysisEngine.setAIEngine(this.aiEngine);
                this.profileManager.setAnalysisEngine(this.analysisEngine);
                this.errorHandler.setUIController(this.uiController);
                
                console.log(`LinkedIn Analyzer ${this.version} initialized successfully`);
            } catch (error) {
                console.error('Initialization error:', error);
                this.errorHandler.handleCriticalError(error);
            }
        }
    
        setupEventListeners() {
            // Profile management
            document.getElementById('addProfileBtn')?.addEventListener('click', () => this.showAddProfileModal());
            document.getElementById('importDataBtn')?.addEventListener('click', () => this.importData());
            document.getElementById('exportDataBtn')?.addEventListener('click', () => this.exportData());
            
            // Analysis features
            document.getElementById('runAnalysisBtn')?.addEventListener('click', () => this.runFullAnalysis());
            document.getElementById('aiInsightsBtn')?.addEventListener('click', () => this.generateAIInsights());
            
            // Visualization controls
            document.getElementById('refreshVizBtn')?.addEventListener('click', () => this.refreshVisualizations());
            document.getElementById('fullscreenBtn')?.addEventListener('click', () => this.toggleFullscreen());
            
            // Advanced features
            this.setupAdvancedFeatureListeners();
            
            // Global error handling
            window.addEventListener('error', (e) => this.errorHandler.handleGlobalError(e));
            window.addEventListener('unhandledrejection', (e) => this.errorHandler.handleUnhandledRejection(e));
        }
    
        setupAdvancedFeatureListeners() {
            console.log('Setting up advanced feature listeners...');
            
            const features = [
                { id: 'overlapMatrixBtn', handler: () => this.showInterestOverlapMatrix() },
                { id: 'growthDeclineBtn', handler: () => this.showGrowthDeclineAnalysis() },
                { id: 'archetypeBtn', handler: () => this.detectArchetypes() },
                { id: 'diversityBtn', handler: () => this.calculateDiversityScore() },
                { id: 'outlierBtn', handler: () => this.detectOutliers() },
                { id: 'correlationBtn', handler: () => this.showCorrelationAnalysis() },
                { id: 'networkGraphBtn', handler: () => this.showNetworkGraph() },
                { id: 'predictiveBtn', handler: () => this.showPredictiveAnalysis() }
            ];
    
            features.forEach(({ id, handler }) => {
                const element = document.getElementById(id);
                console.log(`Setting up listener for ${id}:`, !!element);
                
                if (element) {
                    element.addEventListener('click', async (e) => {
                        console.log(`${id} clicked!`);
                        e.preventDefault();
                        
                        try {
                            await this.uiController.showLoadingState();
                            console.log(`Executing handler for ${id}...`);
                            await handler();
                            console.log(`Handler for ${id} completed successfully`);
                        } catch (error) {
                            console.error(`Handler for ${id} failed:`, error);
                            this.errorHandler.showUserError('Analysis failed', error.message);
                        } finally {
                            this.uiController.hideLoadingState();
                        }
                    });
                } else {
                    console.warn(`Element with ID ${id} not found`);
                }
            });
            
            console.log('Advanced feature listeners setup complete');
        }
    
        initializeUI() {
            this.uiController.initializeTheme();
            this.uiController.setupResponsiveDesign();
            this.uiController.initializeTooltips();
            this.animationEngine.initializePageAnimations();
        }
    
        async checkForStoredData() {
            try {
                // Wait a bit for profiles to load
                if (!this.profileManager.profilesLoaded) {
                    await new Promise(resolve => setTimeout(resolve, 500));
                }
                
                const profiles = this.profileManager.loadAllProfiles();
                if (profiles.length > 0) {
                    this.uiController.showNotification(`Welcome back! Loaded ${profiles.length} profiles.`, 'success');
                }
                
                // Always refresh UI to show current state
                await this.refreshUI();
            } catch (error) {
                console.error('Error checking stored data:', error);
            }
        }
    
        // Profile Management Methods
        async showAddProfileModal() {
            const modal = await this.uiController.createModal({
                title: 'Add LinkedIn Profile',
                content: this.getAddProfileModalContent(),
                actions: [
                    {
                        label: 'Add Profile',
                        type: 'primary',
                        handler: () => this.addProfile()
                    },
                    {
                        label: 'Import from File',
                        type: 'secondary',
                        handler: () => this.importProfile()
                    },
                    {
                        label: 'Cancel',
                        type: 'ghost',
                        handler: () => modal.close()
                    }
                ]
            });
            
            modal.show();
        }
    
        getAddProfileModalContent() {
            return `
                <div class="modal-form">
                    <div class="form-group">
                        <label for="profileName">Profile Name</label>
                        <input type="text" id="profileName" class="form-input" placeholder="e.g., John Doe - Software Engineer" />
                    </div>
                    <div class="form-group">
                        <label for="profileText">Profile Content</label>
                        <textarea id="profileText" class="form-textarea" rows="10" 
                            placeholder="Paste LinkedIn profile text here..."></textarea>
                    </div>
                    <div class="form-group">
                        <label for="profileUrl">LinkedIn URL (Optional)</label>
                        <input type="url" id="profileUrl" class="form-input" 
                            placeholder="https://linkedin.com/in/username" />
                    </div>
                    <div class="form-group">
                        <label for="profileTags">Tags (Optional)</label>
                        <input type="text" id="profileTags" class="form-input" 
                            placeholder="e.g., developer, manager, designer" />
                    </div>
                </div>
            `;
        }
    
        async addProfile() {
            try {
                const name = document.getElementById('profileName').value.trim();
                const text = document.getElementById('profileText').value.trim();
                const url = document.getElementById('profileUrl').value.trim();
                const tags = document.getElementById('profileTags').value.split(',').map(t => t.trim()).filter(t => t);
    
                if (!name || !text) {
                    throw new Error('Profile name and content are required');
                }
    
                const profile = await this.profileManager.createProfile({
                    name,
                    text,
                    url,
                    tags,
                    timestamp: Date.now()
                });
    
                // Run AI-enhanced analysis
                const analysis = await this.aiEngine.analyzeProfile(profile);
                profile.aiAnalysis = analysis;
    
                // Save and update UI
                await this.profileManager.saveProfiles();
                await this.visualizationManager.addProfile(profile);
                
                this.uiController.showNotification(`Profile "${name}" added successfully!`, 'success');
                await this.refreshUI();
                
                // Close modal
                this.uiController.closeActiveModal();
            } catch (error) {
                this.errorHandler.showUserError('Failed to add profile', error.message);
            }
        }
    
        // Analysis Methods
        async runFullAnalysis() {
            const profiles = this.profileManager.getAllProfiles();
            if (profiles.length < 2) {
                this.uiController.showNotification('Please add at least 2 profiles for analysis', 'warning');
                return;
            }
    
            const results = await this.analysisEngine.runComprehensiveAnalysis(profiles);
            await this.visualizationManager.displayAnalysisResults(results);
        }
    
        async generateAIInsights() {
            const profiles = this.profileManager.getAllProfiles();
            if (profiles.length === 0) {
                this.uiController.showNotification('Please add profiles first', 'warning');
                return;
            }
    
            const insights = await this.aiEngine.generateInsights(profiles);
            this.uiController.displayAIInsights(insights);
        }
    
        // Advanced Analysis Features
        async showInterestOverlapMatrix() {
            const profiles = this.profileManager.getAllProfiles();
            
            if (profiles.length === 0) {
                this.uiController.showNotification('🔍 Add some profiles first to see interest overlaps!', 'warning');
                return;
            }
            
            if (profiles.length < 2) {
                this.uiController.showNotification('🤝 Need at least 2 profiles to find common interests!', 'warning');
                return;
            }
            
            // Show engaging loading message
            this.uiController.showNotification('🔄 Analyzing interest overlaps...', 'info');
            
            const matrix = await this.analysisEngine.calculateInterestOverlapMatrix(profiles);
            
            // Add insights to the matrix
            const insights = this.generateOverlapInsights(matrix, profiles);
            matrix.insights = insights;
            
            await this.visualizationManager.displayOverlapMatrix(matrix);
            
            // Show completion message with key insight
            const topOverlap = this.findTopOverlap(matrix);
            if (topOverlap) {
                this.uiController.showNotification(
                    `🎯 Strongest overlap: ${topOverlap.category} (${topOverlap.percentage}% similarity)`, 
                    'success'
                );
            }
        }
    
        generateOverlapInsights(matrix, profiles) {
            const insights = [];
            const categories = Object.keys(matrix.data || {});
            
            // Find strongest overlaps
            let maxOverlap = 0;
            let maxCategory = '';
            
            categories.forEach(category => {
                const avgOverlap = matrix.data[category]?.average || 0;
                if (avgOverlap > maxOverlap) {
                    maxOverlap = avgOverlap;
                    maxCategory = category;
                }
            });
            
            if (maxOverlap > 60) {
                insights.push(`🎯 Strong team alignment in ${maxCategory} (${Math.round(maxOverlap)}% overlap)`);
            } else if (maxOverlap > 30) {
                insights.push(`🤝 Moderate team synergy in ${maxCategory} (${Math.round(maxOverlap)}% overlap)`);
            } else {
                insights.push(`🌟 Highly diverse team with unique perspectives across all areas`);
            }
            
            return insights;
        }
    
        findTopOverlap(matrix) {
            let maxOverlap = 0;
            let topCategory = '';
            
            Object.entries(matrix.data || {}).forEach(([category, data]) => {
                const avg = data.average || 0;
                if (avg > maxOverlap) {
                    maxOverlap = avg;
                    topCategory = category;
                }
            });
            
            return maxOverlap > 0 ? { 
                category: topCategory, 
                percentage: Math.round(maxOverlap) 
            } : null;
        }
    
        async showGrowthDeclineAnalysis() {
            console.log('showGrowthDeclineAnalysis called');
            const profiles = this.profileManager.getAllProfiles();
            console.log('Profiles found:', profiles.length);
            
            if (profiles.length === 0) {
                this.uiController.showNotification('Please add some profiles first', 'warning');
                return;
            }
            
            console.log('Analyzing trends...');
            const trends = await this.analysisEngine.analyzeGrowthDeclineTrends(profiles);
            console.log('Trends calculated:', trends);
            
            console.log('Displaying trends...');
            await this.visualizationManager.displayTrendAnalysis(trends);
            console.log('Trends display complete');
        }
    
        async detectArchetypes() {
            const profiles = this.profileManager.getAllProfiles();
            
            if (profiles.length === 0) {
                this.uiController.showNotification('🎭 Add some profiles first to discover personality archetypes!', 'warning');
                return;
            }
            
            this.uiController.showNotification('🔍 Analyzing personality patterns and professional archetypes...', 'info');
            
            const archetypes = await this.aiEngine.detectProfessionalArchetypes(profiles);
            
            // Add engaging insights
            archetypes.insights = this.generateArchetypeInsights(archetypes, profiles);
            
            await this.visualizationManager.displayArchetypes(archetypes);
            
            // Show most common archetype
            const topArchetype = this.findTopArchetype(archetypes);
            if (topArchetype) {
                this.uiController.showNotification(
                    `🎭 Dominant archetype: ${topArchetype.name} (${topArchetype.count} members)`, 
                    'success'
                );
            }
        }
    
        generateArchetypeInsights(archetypes, profiles) {
            const insights = [];
            const archetypeData = archetypes.distribution || {};
            const archetypeCount = Object.keys(archetypeData).length;
            
            if (archetypeCount >= 4) {
                insights.push('🌟 Excellent archetype diversity! Your team covers multiple personality types.');
            } else if (archetypeCount >= 2) {
                insights.push('👥 Good balance of different working styles and approaches.');
            } else {
                insights.push('💡 Consider adding complementary personality types for better team dynamics.');
            }
            
            // Find dominant patterns
            const sortedArchetypes = Object.entries(archetypeData)
                .sort(([, a], [, b]) => b.count - a.count);
                
            if (sortedArchetypes.length > 0) {
                const [topType, topData] = sortedArchetypes[0];
                if (topData.count > profiles.length * 0.6) {
                    insights.push(`⚖️ Team heavily skews toward ${topType} - consider adding variety.`);
                }
            }
            
            return insights;
        }
    
        findTopArchetype(archetypes) {
            const distribution = archetypes.distribution || {};
            let maxCount = 0;
            let topArchetype = null;
            
            Object.entries(distribution).forEach(([name, data]) => {
                if (data.count > maxCount) {
                    maxCount = data.count;
                    topArchetype = { name, count: data.count };
                }
            });
            
            return topArchetype;
        }
    
        async calculateDiversityScore() {
            const profiles = this.profileManager.getAllProfiles();
            
            if (profiles.length === 0) {
                this.uiController.showNotification('📊 Add some profiles first to analyze team diversity!', 'warning');
                return;
            }
            
            this.uiController.showNotification('🔍 Analyzing team diversity across multiple dimensions...', 'info');
            
            const diversity = await this.analysisEngine.calculateDiversityMetrics(profiles);
            
            // Add engaging insights
            diversity.engagingInsights = this.generateDiversityInsights(diversity, profiles);
            
            await this.visualizationManager.displayDiversityAnalysis(diversity);
            
            // Show personalized completion message
            const overallScore = Math.round(diversity.overallScore);
            let message = '';
            let emoji = '';
            
            if (overallScore >= 70) {
                emoji = '🌟';
                message = `Excellent diversity! Your team spans ${overallScore}% across multiple dimensions.`;
            } else if (overallScore >= 50) {
                emoji = '👍';
                message = `Good diversity foundation with ${overallScore}% coverage. Room to expand!`;
            } else {
                emoji = '💡';
                message = `Growing diversity at ${overallScore}%. Consider adding varied perspectives!`;
            }
            
            this.uiController.showNotification(`${emoji} ${message}`, 'success');
        }
    
        generateDiversityInsights(diversity, profiles) {
            const insights = [];
            
            // Interest diversity insights
            if (diversity.interestDiversity.score > 70) {
                insights.push('🎯 Your team has incredibly diverse interests - perfect for creative problem-solving!');
            } else if (diversity.interestDiversity.score > 40) {
                insights.push('🤝 Good interest variety provides multiple perspectives on challenges.');
            } else {
                insights.push('💡 Consider adding team members with different professional interests.');
            }
            
            // Skill diversity insights
            if (diversity.skillDiversity.score > 70) {
                insights.push(`🛠️ Excellent skill coverage with ${diversity.skillDiversity.uniqueSkills} unique abilities!`);
            } else {
                insights.push('📚 Opportunity to expand the team\'s skill portfolio.');
            }
            
            // Experience diversity insights
            if (diversity.experienceDiversity.industries.length > 3) {
                insights.push(`🌍 Great cross-industry experience spanning: ${diversity.experienceDiversity.industries.slice(0, 3).join(', ')}`);
            }
            
            return insights;
        }
    
        async detectOutliers() {
            const profiles = this.profileManager.getAllProfiles();
            const outliers = await this.analysisEngine.detectOutlierProfiles(profiles);
            await this.visualizationManager.highlightOutliers(outliers);
        }
    
        async showCorrelationAnalysis() {
            const profiles = this.profileManager.getAllProfiles();
            const correlations = await this.analysisEngine.analyzeInterestCorrelations(profiles);
            await this.visualizationManager.displayCorrelationNetwork(correlations);
        }
    
        async showNetworkGraph() {
            const profiles = this.profileManager.getAllProfiles();
            const network = await this.analysisEngine.buildProfessionalNetwork(profiles);
            await this.visualizationManager.displayNetworkGraph(network);
        }
    
        async showPredictiveAnalysis() {
            const profiles = this.profileManager.getAllProfiles();
            const predictions = await this.aiEngine.predictCareerTrajectories(profiles);
            await this.visualizationManager.displayPredictions(predictions);
        }
    
        // Visualization Methods
        async refreshVisualizations() {
            try {
                this.uiController.showNotification('🔄 Refreshing visualizations...', 'info');
                
                const profiles = this.profileManager.getAllProfiles();
                if (profiles.length === 0) {
                    this.uiController.showNotification('📊 Add some profiles first to see visualizations!', 'warning');
                    return;
                }
    
                // Clear and refresh all visualizations
                await this.visualizationManager.refreshAllVisualizations(profiles);
                
                this.uiController.showNotification('✅ Visualizations refreshed successfully!', 'success');
            } catch (error) {
                console.error('Failed to refresh visualizations:', error);
                this.errorHandler.showUserError('Refresh failed', error.message);
            }
        }
    
        toggleFullscreen() {
            const container = document.getElementById('visualizationContainer');
            if (!container) return;
    
            if (!document.fullscreenElement) {
                container.requestFullscreen().catch(err => {
                    console.error('Error attempting to enable fullscreen:', err);
                    this.uiController.showNotification('❌ Fullscreen not supported', 'warning');
                });
            } else {
                document.exitFullscreen();
            }
        }
    
        // Import/Export Methods
        async importData() {
            try {
                const data = await this.exportManager.importFromFile();
                const imported = await this.profileManager.importProfiles(data);
                
                if (imported.length > 0) {
                    // Refresh UI and visualizations
                    await this.refreshUI();
                    
                    // Update all visualizations with new data
                    const allProfiles = this.profileManager.getAllProfiles();
                    await this.visualizationManager.refreshAllVisualizations(allProfiles);
                    
                    // Show success notification with engaging message
                    this.uiController.showNotification(
                        `🎉 Successfully imported ${imported.length} profiles! Ready for analysis.`, 
                        'success'
                    );
                    
                    // Auto-generate initial insights if we have enough profiles
                    if (imported.length >= 2) {
                        setTimeout(() => {
                            this.uiController.showNotification(
                                '💡 Tip: Try the "Diversity Analysis" or "Interest Overlap" features!',
                                'info'
                            );
                        }, 2000);
                    }
                } else {
                    this.uiController.showNotification('No valid profiles found in the file', 'warning');
                }
            } catch (error) {
                console.error('Import failed:', error);
                this.errorHandler.showUserError('Import failed', error.message);
            }
        }
    
        async exportData() {
            try {
                const profiles = this.profileManager.getAllProfiles();
                await this.exportManager.exportProfiles(profiles);
                this.uiController.showNotification('Data exported successfully!', 'success');
            } catch (error) {
                this.errorHandler.showUserError('Export failed', error.message);
            }
        }
    
        async refreshUI() {
            const profiles = this.profileManager.getAllProfiles();
            
            // Update profile display
            this.updateProfileDisplay(profiles);
            
            // Update other UI components
            this.profileManager.updateProfileList();
            
            // Refresh visualizations with current profiles
            if (profiles.length > 0) {
                await this.visualizationManager.refreshAllVisualizations(profiles);
            }
            
            this.uiController.updateStats();
        }
    
        updateProfileDisplay(profiles) {
            const profileListContainer = document.getElementById('profileList');
            const emptyState = document.getElementById('emptyState');
            
            if (!profileListContainer) {
                console.warn('Profile list container not found');
                return;
            }
            
            if (profiles.length === 0) {
                profileListContainer.style.display = 'none';
                if (emptyState) {
                    emptyState.style.display = 'block';
                }
                return;
            }
            
            // Hide empty state and show profiles
            if (emptyState) {
                emptyState.style.display = 'none';
            }
            profileListContainer.style.display = 'block';
            
            // Clear existing profiles
            profileListContainer.innerHTML = '';
            
            // Add each profile
            profiles.forEach(profile => {
                const profileCard = this.createProfileCard(profile);
                profileListContainer.appendChild(profileCard);
            });
            
    
        }
    
        createProfileCard(profile) {
            const card = document.createElement('div');
            card.className = 'profile-card';
            card.innerHTML = `
                <div class="profile-header">
                    <h3 class="profile-name">${profile.name}</h3>
                    <span class="ai-badge">AI Enhanced</span>
                </div>
                <div class="profile-content">
                    <div class="profile-skills">
                        <h4>Top Skills</h4>
                        <div class="skill-tags">
                            ${profile.skills.slice(0, 5).map(skill => 
                                `<span class="skill-tag">${skill.name}</span>`
                            ).join('')}
                        </div>
                    </div>
                    <div class="profile-interests">
                        <h4>Top Interests</h4>
                        <div class="interest-list">
                            ${Object.entries(profile.interests || {})
                                .sort(([,a], [,b]) => b - a)
                                .slice(0, 3)
                                .map(([interest, score]) => 
                                    `<div class="interest-item">${interest}: ${score}%</div>`
                                ).join('')}
                        </div>
                    </div>
                    <div class="profile-actions">
                        <button class="btn-icon" onclick="window.linkedInAnalyzer.editProfile('${profile.id}')" title="Edit Profile">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                <path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                            </svg>
                        </button>
                        <button class="btn-icon" onclick="window.linkedInAnalyzer.deleteProfile('${profile.id}')" title="Delete Profile">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                <path d="M3 6h18"></path>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            </svg>
                        </button>
                    </div>
                </div>
            `;
            return card;
        }
    
        // Profile management methods for UI actions
        editProfile(profileId) {
            const profile = this.profileManager.getProfile(profileId);
            if (profile) {
                this.showEditProfileModal(profile);
            }
        }
    
        async deleteProfile(profileId) {
            if (confirm('Are you sure you want to delete this profile?')) {
                this.profileManager.deleteProfile(profileId);
                await this.refreshUI();
                this.uiController.showNotification('Profile deleted successfully', 'success');
            }
        }
    
        showEditProfileModal(profile) {
            // Create edit modal (simplified version)
            this.uiController.createModal({
                title: 'Edit Profile',
                content: `
                    <form id="editProfileForm">
                        <div class="form-group">
                            <label for="editName">Profile Name:</label>
                            <input type="text" id="editName" value="${profile.name}" required>
                        </div>
                        <div class="form-group">
                            <label for="editText">Profile Content:</label>
                            <textarea id="editText" rows="6" required>${profile.text}</textarea>
                        </div>
                        <div class="form-group">
                            <label for="editTags">Tags (comma-separated):</label>
                            <input type="text" id="editTags" value="${(profile.tags || []).join(', ')}">
                        </div>
                        <div class="form-group">
                            <label for="editUrl">LinkedIn URL:</label>
                            <input type="url" id="editUrl" value="${profile.url || ''}">
                        </div>
                    </form>
                `,
                actions: [
                    {
                        label: 'Cancel',
                        type: 'secondary',
                        handler: () => this.uiController.closeActiveModal()
                    },
                    {
                        label: 'Save Changes',
                        type: 'primary',
                        handler: () => this.saveProfileChanges(profile.id)
                    }
                ]
            });
        }
    
        async saveProfileChanges(profileId) {
            const form = document.getElementById('editProfileForm');
            const formData = new FormData(form);
            
            const updatedData = {
                name: document.getElementById('editName').value,
                text: document.getElementById('editText').value,
                tags: document.getElementById('editTags').value.split(',').map(tag => tag.trim()).filter(tag => tag),
                url: document.getElementById('editUrl').value
            };
    
            try {
                await this.profileManager.updateProfile(profileId, updatedData);
                this.uiController.closeActiveModal();
                await this.refreshUI();
                this.uiController.showNotification('Profile updated successfully', 'success');
            } catch (error) {
                this.errorHandler.showUserError('Update failed', error.message);
            }
        }
    }
    
    // Initialize app when DOM is ready
    document.addEventListener('DOMContentLoaded', () => {
        window.linkedInAnalyzer = new LinkedInAnalyzerApp();
        
        // Register service worker for offline capability
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.register('/sw.js')
                .then(reg => console.log('Service Worker registered'))
                .catch(err => console.error('Service Worker registration failed:', err));
        }
    });
    
    // Export for module usage
    

    // Export the main class to window
    window.LinkedInAnalyzerApp = LinkedInAnalyzerApp;
    
    // Initialize app when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => {
            window.linkedInAnalyzer = new LinkedInAnalyzerApp();
            console.log('LinkedIn Analyzer initialized from bundle (DOM ready)');
        });
    } else {
        // DOM is already loaded
        window.linkedInAnalyzer = new LinkedInAnalyzerApp();
        console.log('LinkedIn Analyzer initialized from bundle (immediate)');
    }
    
    // Register service worker for offline capability (if not file://)
    if (window.location.protocol !== 'file:' && 'serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js')
            .then(reg => console.log('Service Worker registered'))
            .catch(err => console.error('Service Worker registration failed:', err));
    }

})(window);