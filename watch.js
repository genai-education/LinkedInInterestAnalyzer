#!/usr/bin/env node
/**
 * Watch script to automatically rebuild bundle when modules change
 */

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const WATCH_DIRS = [
    path.join(__dirname, 'js', 'modules'),
    path.join(__dirname, 'js')
];

const WATCH_FILES = [
    'app.js',
    'modules/DataPersistence.js',
    'modules/AnimationEngine.js',
    'modules/ErrorHandler.js',
    'modules/ExportManager.js',
    'modules/UIController.js',
    'modules/ProfileManager.js',
    'modules/AnalysisEngine.js',
    'modules/AIEngine.js',
    'modules/VisualizationManager.js'
];

let buildTimeout = null;

function rebuild() {
    if (buildTimeout) {
        clearTimeout(buildTimeout);
    }
    
    // Debounce to avoid multiple rapid rebuilds
    buildTimeout = setTimeout(() => {
        console.log('\n🔨 Rebuilding bundle...');
        const build = spawn('node', ['build.js'], { stdio: 'inherit' });
        
        build.on('close', (code) => {
            if (code === 0) {
                console.log('✅ Bundle rebuilt successfully!');
            } else {
                console.error('❌ Build failed!');
            }
        });
    }, 500);
}

console.log('👀 Watching for changes...');
console.log('Press Ctrl+C to stop\n');

// Watch files
WATCH_FILES.forEach(file => {
    const filepath = path.join(__dirname, 'js', file);
    if (fs.existsSync(filepath)) {
        fs.watchFile(filepath, { interval: 1000 }, (curr, prev) => {
            if (curr.mtime !== prev.mtime) {
                console.log(`📝 ${file} changed`);
                rebuild();
            }
        });
    }
});

// Initial build
rebuild(); 