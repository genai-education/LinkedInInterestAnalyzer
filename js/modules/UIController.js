// UIController Module - Enhanced UI/UX Management
export class UIController {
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