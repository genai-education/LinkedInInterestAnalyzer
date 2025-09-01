#!/usr/bin/env node
/**
 * Build script to create a bundled version of the LinkedIn Analyzer
 * that works without a web server (file:// protocol)
 */

const fs = require('fs');
const path = require('path');

const MODULES_DIR = path.join(__dirname, 'js', 'modules');
const OUTPUT_FILE = path.join(__dirname, 'js', 'bundle.js');

// Order matters for dependencies
const MODULE_ORDER = [
    'DataPersistence.js',
    'AnimationEngine.js',
    'ErrorHandler.js',
    'ExportManager.js',
    'UIController.js',
    'ProfileManager.js',
    'AnalysisEngine.js',
    'AIEngine.js',
    'VisualizationManager.js'
];

function readModule(filename) {
    const filepath = path.join(MODULES_DIR, filename);
    const content = fs.readFileSync(filepath, 'utf8');
    
    // Remove export statements but keep all the content
    const classContent = content
        .replace(/export\s+class\s+/, 'class ')
        .replace(/export\s*{\s*[\w\s,]+\s*};?\s*$/gm, '')
        .replace(/export\s+default\s+/g, '');
    
    return {
        content: classContent
    };
}

function buildBundle() {
    console.log('Building bundled version...');
    
    let bundleContent = `// LinkedIn Interest Analyzer - Bundled Version for File Protocol
// Generated on ${new Date().toISOString()}
// This file contains all modules bundled together to work without a web server

(function(window) {
    'use strict';

`;

    // Add each module
    MODULE_ORDER.forEach(filename => {
        console.log(`Processing ${filename}...`);
        try {
            const module = readModule(filename);
            bundleContent += `    // ${filename.replace('.js', '')} Module\n`;
            bundleContent += module.content.split('\n').map(line => '    ' + line).join('\n');
            bundleContent += '\n\n';
        } catch (error) {
            console.error(`Error processing ${filename}:`, error.message);
        }
    });

    // Add main application from app.js
    console.log('Processing app.js...');
    const appContent = fs.readFileSync(path.join(__dirname, 'js', 'app.js'), 'utf8');
    
    // Remove import statements and adjust the code
    const appClassContent = appContent
        .replace(/import\s*{[^}]+}\s*from\s*['"][^'"]+['"];?\s*/g, '')
        .replace(/export\s*{\s*\w+\s*};?\s*$/, '');
    
    bundleContent += `    // Main Application\n`;
    bundleContent += appClassContent.split('\n').map(line => '    ' + line).join('\n');
    
    // Close the IIFE
    bundleContent += `\n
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

})(window);`;

    // Write the bundle
    fs.writeFileSync(OUTPUT_FILE, bundleContent);
    console.log(`✓ Bundle created successfully at ${OUTPUT_FILE}`);
    
    // Get file size
    const stats = fs.statSync(OUTPUT_FILE);
    const fileSizeInKB = (stats.size / 1024).toFixed(2);
    console.log(`✓ Bundle size: ${fileSizeInKB} KB`);
}

// Run the build
try {
    buildBundle();
} catch (error) {
    console.error('Build failed:', error);
    process.exit(1);
} 