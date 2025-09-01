// ErrorHandler Module - Comprehensive Error Handling
export class ErrorHandler {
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