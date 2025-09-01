// ProfileManager Module - Enhanced Profile Management
export class ProfileManager {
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