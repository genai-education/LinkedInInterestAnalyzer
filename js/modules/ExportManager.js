// ExportManager Module - Data Import/Export Functionality
export class ExportManager {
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