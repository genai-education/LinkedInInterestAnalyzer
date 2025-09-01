# LinkedIn Interest Analyzer - Troubleshooting Guide

## 🎉 Recent Improvements (Latest Update)

### ✅ Fixed Analytics & Scoring Issues
- **Interest Scores**: No longer max out at 100% - now show realistic 15-85% ranges
- **Diversity Metrics**: Improved calculation to show meaningful 20-80% diversity scores  
- **Skill Detection**: Enhanced algorithm with better context awareness and experience parsing

### ✅ Enhanced User Experience
- **Engaging Messages**: All notifications now include emojis and helpful context
- **Smart Insights**: Personalized feedback based on your team's composition
- **Auto-Updates**: Visualizations refresh automatically when importing profiles
- **Horizontal Cards**: Profile cards now display in a clean side-by-side layout

### ✅ Improved Advanced Features
- **Interest Overlap**: Shows percentage similarity and identifies top overlapping categories
- **Diversity Analysis**: Provides actionable insights across interest, skill, and experience dimensions
- **Archetype Detection**: Identifies dominant personality types with team balance recommendations
- **Import Enhancement**: Better file support and immediate visualization updates

---

## Common Issues and Solutions

### 1. "Critical Error: An unexpected error occurred" on startup

**Cause**: This error typically occurs when the application tries to access storage before it's fully initialized.

**Solution**: The application has been updated to handle asynchronous initialization properly. If you still see this error:

1. **Clear browser storage**:
   - Open Developer Tools (F12)
   - Go to Application/Storage tab
   - Clear all site data
   - Refresh the page

2. **Check browser console**:
   - Open Developer Tools (F12)
   - Look for specific error messages in the Console tab
   - The detailed error will help identify the issue

3. **Try a different browser**:
   - Some browsers have stricter security settings for file:// protocol
   - Chrome and Firefox work best

### 2. "Invalid regular expression" errors

**Cause**: Special characters like `C++` or `.NET` in text causing regex parsing errors

**Solution**: This has been fixed in the latest version. The app now properly escapes special characters in regex patterns.

### 3. Buttons not working

**Cause**: JavaScript modules not loading properly

**Solution**:
1. Make sure you're using the latest `bundle.js` (run `node build.js` if you've made changes)
2. Check that Chart.js is loading (look for the Chart.js script tag in index.html)
3. Open browser console and check for any error messages

### 4. "Failed to load module" errors

**Cause**: ES6 module loading issues when using file:// protocol

**Solution**: The app now automatically uses `bundle.js` when opened from file:// protocol, which doesn't require module support.

### 5. Storage quota exceeded

**Cause**: Browser storage is full

**Solution**:
1. Export your data using the Export button
2. Clear browser storage (see above)
3. Import your data back

### 6. Import Data not working

**Cause**: File format issues or browser security restrictions

**Solution**:
1. **Use supported file formats**: JSON (.json) or CSV (.csv) files only
2. **Check file structure**: For JSON, use an array of profile objects with `name`, `text`, and optional `tags`, `url` fields
3. **Try the example file**: Use `example-profiles.json` to test the import functionality
4. **Check browser console** (F12) for specific error messages

### 7. Visualizations not showing

**Cause**: Chart.js not loaded

**Solution**:
1. Check internet connection (Chart.js loads from CDN)
2. Wait a few seconds for Chart.js to load
3. If offline, you can download Chart.js and reference it locally

## Browser Console Commands

For debugging, you can use these commands in the browser console:

```javascript
// Check if app is loaded
console.log(window.linkedInAnalyzer);

// Check loaded modules
console.log({
    profiles: window.linkedInAnalyzer?.profileManager?.getAllProfiles(),
    storage: window.linkedInAnalyzer?.dataPersistence?.storageType,
    uiReady: !!window.linkedInAnalyzer?.uiController
});

// Manually trigger profile modal
window.linkedInAnalyzer?.showAddProfileModal();

// Check error log
window.linkedInAnalyzer?.errorHandler?.getErrorLog();
```

## Still Having Issues?

1. Make sure you're using a modern browser (Chrome, Firefox, Safari, Edge)
2. Try opening the app in an incognito/private window
3. Check that all files are present (especially `js/bundle.js`)
4. Rebuild the bundle if you've made any changes: `node build.js` 