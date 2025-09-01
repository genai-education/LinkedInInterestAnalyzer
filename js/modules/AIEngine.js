// AIEngine Module - Client-side AI Capabilities
export class AIEngine {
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