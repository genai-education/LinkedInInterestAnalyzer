// LinkedIn Interest Analyzer - GOD LEVEL Edition
// Main Application Module

import { ProfileManager } from './modules/ProfileManager.js';
import { VisualizationManager } from './modules/VisualizationManager.js';
import { AnalysisEngine } from './modules/AnalysisEngine.js';
import { AIEngine } from './modules/AIEngine.js';
import { UIController } from './modules/UIController.js';
import { DataPersistence } from './modules/DataPersistence.js';
import { ErrorHandler } from './modules/ErrorHandler.js';
import { AnimationEngine } from './modules/AnimationEngine.js';
import { ExportManager } from './modules/ExportManager.js';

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
export { LinkedInAnalyzerApp }; 