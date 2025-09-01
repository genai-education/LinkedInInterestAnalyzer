// VisualizationManager Module - Advanced Data Visualization
export class VisualizationManager {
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