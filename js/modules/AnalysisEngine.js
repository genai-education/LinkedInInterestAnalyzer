// AnalysisEngine Module - Advanced Analysis Algorithms
export class AnalysisEngine {
    constructor() {
        this.interestCategories = [
            'technology', 'business', 'education', 'healthcare', 
            'creative', 'social', 'sports', 'travel', 'food', 'environment',
            'finance', 'science', 'engineering', 'leadership', 'innovation'
        ];
        
        this.aiEngine = null;
    }

    setAIEngine(engine) {
        this.aiEngine = engine;
    }

    // Helper method to escape special regex characters
    escapeRegexChars(text) {
        return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    async analyzeProfileText(text) {
        const analysis = {
            interests: this.extractInterests(text),
            skills: this.extractSkills(text),
            experience: this.extractExperience(text),
            keywords: this.extractKeywords(text),
            sentiment: this.analyzeSentiment(text),
            complexity: this.analyzeComplexity(text)
        };

        return analysis;
    }

    extractInterests(text) {
        const interests = {};
        
        const interestKeywords = {
            technology: ['tech', 'software', 'programming', 'coding', 'development', 'engineering', 'data', 'AI', 'machine learning', 'cloud', 'digital', 'IT', 'computer', 'algorithm', 'blockchain', 'cybersecurity', 'automation', 'DevOps', 'full-stack', 'backend', 'frontend', 'mobile', 'web', 'database', 'API', 'microservices', 'scalable', 'architecture'],
            business: ['business', 'management', 'leadership', 'strategy', 'marketing', 'sales', 'finance', 'entrepreneur', 'startup', 'consulting', 'operations', 'growth', 'revenue', 'ROI', 'KPI', 'product management', 'agile', 'project management', 'stakeholder', 'B2B', 'SaaS', 'go-to-market', 'analytics', 'metrics'],
            education: ['education', 'learning', 'teaching', 'research', 'academic', 'university', 'school', 'student', 'training', 'curriculum', 'pedagogy', 'knowledge', 'certification', 'degree', 'mentoring', 'coaching', 'workshop', 'seminar', 'conference', 'published', 'papers'],
            healthcare: ['health', 'medical', 'medicine', 'healthcare', 'hospital', 'doctor', 'nurse', 'patient', 'clinical', 'diagnosis', 'treatment', 'wellness', 'pharmaceutical', 'therapy', 'biotech', 'medical device', 'clinical trial'],
            creative: ['design', 'art', 'creative', 'writing', 'music', 'photography', 'film', 'media', 'content', 'visual', 'aesthetic', 'innovation', 'imagination', 'artistic', 'UX', 'UI', 'graphic design', 'branding', 'multimedia', 'storytelling'],
            social: ['social', 'community', 'volunteer', 'nonprofit', 'charity', 'humanitarian', 'activism', 'diversity', 'inclusion', 'culture', 'teamwork', 'collaboration', 'networking', 'communication', 'interpersonal', 'relationship'],
            sports: ['sports', 'fitness', 'athlete', 'training', 'coach', 'team', 'competition', 'exercise', 'wellness', 'performance', 'marathon', 'gym', 'health', 'outdoor', 'recreation'],
            travel: ['travel', 'tourism', 'adventure', 'exploration', 'culture', 'international', 'global', 'destination', 'journey', 'experience', 'abroad', 'languages'],
            food: ['food', 'cooking', 'culinary', 'restaurant', 'chef', 'cuisine', 'beverage', 'nutrition', 'hospitality', 'dining', 'recipe', 'taste', 'gourmet'],
            environment: ['environment', 'sustainability', 'green', 'renewable', 'climate', 'conservation', 'eco', 'carbon', 'energy', 'nature', 'recycling', 'organic'],
            finance: ['finance', 'investment', 'banking', 'trading', 'portfolio', 'assets', 'equity', 'debt', 'capital', 'economics', 'analysis', 'risk', 'accounting'],
            science: ['science', 'research', 'experiment', 'hypothesis', 'data', 'analysis', 'laboratory', 'discovery', 'innovation', 'methodology', 'theory', 'evidence'],
            engineering: ['engineering', 'design', 'systems', 'architecture', 'infrastructure', 'optimization', 'manufacturing', 'process', 'quality', 'reliability', 'efficiency'],
            leadership: ['leadership', 'management', 'director', 'executive', 'CEO', 'president', 'vision', 'strategy', 'decision', 'influence', 'mentor', 'team lead'],
            innovation: ['innovation', 'disruption', 'transformation', 'breakthrough', 'pioneering', 'cutting-edge', 'revolutionary', 'novel', 'creative', 'invention']
        };

        // Enhanced scoring with improved algorithm
        const words = text.toLowerCase().split(/\s+/);
        const wordCount = words.length;
        
        Object.entries(interestKeywords).forEach(([category, keywords]) => {
            let score = 0;
            let matchedKeywords = new Set();
            let totalMatches = 0;
            
            keywords.forEach(keyword => {
                try {
                    const escapedKeyword = this.escapeRegexChars(keyword);
                    const regex = new RegExp(`\\b${escapedKeyword}\\b`, 'gi');
                    const matches = text.match(regex);
                    if (matches) {
                        const matchCount = matches.length;
                        totalMatches += matchCount;
                        
                        // Base score for finding the keyword
                        let keywordScore = 10;
                        
                        // Bonus for multiple occurrences
                        keywordScore += (matchCount - 1) * 5;
                        
                        // Bonus for longer, more specific keywords
                        if (keyword.length > 8) keywordScore += 5;
                        if (keyword.includes(' ')) keywordScore += 3; // Multi-word phrases
                        
                        score += keywordScore;
                        matchedKeywords.add(keyword);
                    }
                } catch (error) {
                    console.warn(`Regex error for keyword "${keyword}":`, error.message);
                }
            });
            
            // Moderate bonus for diversity of keywords matched
            const diversityBonus = (matchedKeywords.size / keywords.length) * 15;
            score += diversityBonus;
            
            // Small bonus for match density (capped)
            if (totalMatches > 0) {
                const density = Math.min((totalMatches / wordCount) * 100, 10);
                score += density;
            }
            
            // Ensure minimum score for any matches but cap maximum
            if (matchedKeywords.size > 0) {
                score = Math.max(score, 8);
                score = Math.min(score, 85); // Cap at 85% to prevent maxing out
            }
            
            interests[category] = Math.round(score);
        });

        return interests;
    }

    extractSkills(text) {
        const skillPatterns = {
            technical: [
                'JavaScript', 'Python', 'Java', 'C++', 'React', 'Node.js', 'SQL', 'MongoDB',
                'AWS', 'Docker', 'Kubernetes', 'Git', 'Machine Learning', 'Data Science',
                'TypeScript', 'Vue', 'Angular', 'Django', 'Flask', 'TensorFlow'
            ],
            soft: [
                'leadership', 'communication', 'problem solving', 'teamwork', 'project management',
                'critical thinking', 'creativity', 'adaptability', 'time management', 'negotiation'
            ],
            tools: [
                'Excel', 'PowerPoint', 'Photoshop', 'Illustrator', 'Figma', 'Sketch',
                'Tableau', 'Power BI', 'JIRA', 'Confluence', 'Slack', 'Teams'
            ]
        };

        const skills = [];
        
        Object.entries(skillPatterns).forEach(([category, patterns]) => {
            patterns.forEach(pattern => {
                try {
                    const escapedPattern = this.escapeRegexChars(pattern);
                    const regex = new RegExp(`\\b${escapedPattern}\\b`, 'gi');
                    const matches = text.match(regex);
                    if (matches) {
                        skills.push({
                            name: pattern,
                            category: category,
                            level: this.estimateSkillLevel(text, pattern),
                            mentions: matches.length
                        });
                    }
                } catch (error) {
                    console.warn(`Regex error for skill pattern "${pattern}":`, error.message);
                }
            });
        });

        return skills.sort((a, b) => b.level - a.level);
    }

    estimateSkillLevel(text, skill) {
        const levelIndicators = {
            expert: ['expert', 'advanced', 'senior', 'lead', 'principal', 'architect', 'specialist', 'master'],
            intermediate: ['intermediate', 'proficient', 'experienced', 'solid', 'skilled', 'competent'],
            beginner: ['beginner', 'learning', 'basic', 'fundamental', 'entry', 'junior', 'trainee']
        };

        let level = 65; // Default intermediate-high
        let maxLevel = level;
        
        // Escape special regex characters in skill name
        const escapedSkill = this.escapeRegexChars(skill);
        
        // Check for level indicators near the skill
        Object.entries(levelIndicators).forEach(([levelName, indicators]) => {
            indicators.forEach(indicator => {
                try {
                    const regex = new RegExp(`${indicator}.*${escapedSkill}|${escapedSkill}.*${indicator}`, 'gi');
                    if (regex.test(text)) {
                        const skillLevel = levelName === 'expert' ? 90 : levelName === 'intermediate' ? 70 : 40;
                        maxLevel = Math.max(maxLevel, skillLevel);
                    }
                } catch (error) {
                    console.warn(`Regex error for skill "${skill}":`, error.message);
                }
            });
        });
        
        // Check for years of experience
        try {
            const yearRegex = new RegExp(`(\\d+)\\+?\\s*years?.*${escapedSkill}|${escapedSkill}.*?(\\d+)\\+?\\s*years?`, 'gi');
            const yearMatch = text.match(yearRegex);
            if (yearMatch) {
                const years = parseInt(yearMatch[0].match(/\d+/)[0]);
                if (years >= 5) maxLevel = Math.max(maxLevel, 85);
                else if (years >= 3) maxLevel = Math.max(maxLevel, 75);
                else if (years >= 1) maxLevel = Math.max(maxLevel, 65);
            }
        } catch (error) {
            // Ignore regex errors for year matching
        }
        
        // Bonus for context clues
        const contextWords = ['expertise', 'specialized', 'focus', 'passionate', 'deep knowledge'];
        contextWords.forEach(word => {
            try {
                const contextRegex = new RegExp(`${word}.*${escapedSkill}|${escapedSkill}.*${word}`, 'gi');
                if (contextRegex.test(text)) {
                    maxLevel = Math.max(maxLevel, 80);
                }
            } catch (error) {
                // Ignore regex errors
            }
        });

        return Math.min(maxLevel, 95);
    }

    extractExperience(text) {
        const experience = [];
        const yearPattern = /(\d{4})\s*[-–]\s*(\d{4}|present|current)/gi;
        const rolePattern = /([\w\s]+)\s+at\s+([\w\s&,.-]+)/gi;
        
        let match;
        while ((match = yearPattern.exec(text)) !== null) {
            experience.push({
                startYear: parseInt(match[1]),
                endYear: match[2].toLowerCase() === 'present' || match[2].toLowerCase() === 'current' 
                    ? new Date().getFullYear() 
                    : parseInt(match[2])
            });
        }

        return experience;
    }

    extractKeywords(text) {
        // Simple keyword extraction using frequency
        const words = text.toLowerCase()
            .replace(/[^\w\s]/g, '')
            .split(/\s+/)
            .filter(word => word.length > 4); // Filter short words
        
        const frequency = {};
        words.forEach(word => {
            frequency[word] = (frequency[word] || 0) + 1;
        });

        return Object.entries(frequency)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 20)
            .map(([word, count]) => ({ word, count }));
    }

    analyzeSentiment(text) {
        const positiveWords = ['excellent', 'outstanding', 'achieved', 'successful', 'improved', 'innovated', 'led', 'award', 'promoted'];
        const negativeWords = ['failed', 'difficult', 'challenge', 'problem', 'issue', 'struggle', 'left', 'terminated'];
        
        let positiveCount = 0;
        let negativeCount = 0;
        
        positiveWords.forEach(word => {
            try {
                const escapedWord = this.escapeRegexChars(word);
                const matches = text.match(new RegExp(`\\b${escapedWord}\\b`, 'gi'));
                if (matches) positiveCount += matches.length;
            } catch (error) {
                console.warn(`Regex error for positive word "${word}":`, error.message);
            }
        });
        
        negativeWords.forEach(word => {
            try {
                const escapedWord = this.escapeRegexChars(word);
                const matches = text.match(new RegExp(`\\b${escapedWord}\\b`, 'gi'));
                if (matches) negativeCount += matches.length;
            } catch (error) {
                console.warn(`Regex error for negative word "${word}":`, error.message);
            }
        });
        
        const total = positiveCount + negativeCount || 1;
        return {
            positive: (positiveCount / total) * 100,
            negative: (negativeCount / total) * 100,
            neutral: 100 - ((positiveCount + negativeCount) / total) * 100
        };
    }

    analyzeComplexity(text) {
        const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
        const words = text.split(/\s+/);
        const avgWordsPerSentence = words.length / (sentences.length || 1);
        const uniqueWords = new Set(words.map(w => w.toLowerCase())).size;
        const lexicalDiversity = uniqueWords / words.length;
        
        return {
            totalWords: words.length,
            totalSentences: sentences.length,
            avgWordsPerSentence: Math.round(avgWordsPerSentence),
            lexicalDiversity: Math.round(lexicalDiversity * 100),
            readabilityScore: Math.max(0, Math.min(100, 100 - (avgWordsPerSentence - 15) * 2))
        };
    }

    // Advanced Analysis Features (The 6 TODOs)

    // 1. Interest Overlap Matrix
    async calculateInterestOverlapMatrix(profiles) {
        const matrix = [];
        const categories = this.interestCategories;
        
        for (let i = 0; i < profiles.length; i++) {
            matrix[i] = [];
            for (let j = 0; j < profiles.length; j++) {
                if (i === j) {
                    matrix[i][j] = 1.0;
                } else {
                    matrix[i][j] = this.calculateProfileSimilarity(profiles[i], profiles[j]);
                }
            }
        }

        return {
            matrix,
            profiles: profiles.map(p => ({ id: p.id, name: p.name })),
            heatmapData: this.generateHeatmapData(matrix, profiles),
            insights: this.generateOverlapInsights(matrix, profiles)
        };
    }

    calculateProfileSimilarity(profile1, profile2) {
        const interests1 = profile1.interests || {};
        const interests2 = profile2.interests || {};
        
        // Cosine similarity
        let dotProduct = 0;
        let magnitude1 = 0;
        let magnitude2 = 0;
        
        this.interestCategories.forEach(category => {
            const val1 = interests1[category] || 0;
            const val2 = interests2[category] || 0;
            
            dotProduct += val1 * val2;
            magnitude1 += val1 * val1;
            magnitude2 += val2 * val2;
        });
        
        magnitude1 = Math.sqrt(magnitude1);
        magnitude2 = Math.sqrt(magnitude2);
        
        if (magnitude1 === 0 || magnitude2 === 0) return 0;
        
        return dotProduct / (magnitude1 * magnitude2);
    }

    generateHeatmapData(matrix, profiles) {
        const data = [];
        for (let i = 0; i < profiles.length; i++) {
            for (let j = 0; j < profiles.length; j++) {
                data.push({
                    x: profiles[i].name,
                    y: profiles[j].name,
                    value: Math.round(matrix[i][j] * 100)
                });
            }
        }
        return data;
    }

    generateOverlapInsights(matrix, profiles) {
        const insights = [];
        let maxSimilarity = 0;
        let maxPair = null;
        let minSimilarity = 1;
        let minPair = null;
        
        for (let i = 0; i < profiles.length; i++) {
            for (let j = i + 1; j < profiles.length; j++) {
                const similarity = matrix[i][j];
                if (similarity > maxSimilarity) {
                    maxSimilarity = similarity;
                    maxPair = [profiles[i].name, profiles[j].name];
                }
                if (similarity < minSimilarity) {
                    minSimilarity = similarity;
                    minPair = [profiles[i].name, profiles[j].name];
                }
            }
        }
        
        if (maxPair) {
            insights.push(`Most similar profiles: ${maxPair[0]} and ${maxPair[1]} (${Math.round(maxSimilarity * 100)}% similarity)`);
        }
        if (minPair) {
            insights.push(`Most diverse profiles: ${minPair[0]} and ${minPair[1]} (${Math.round(minSimilarity * 100)}% similarity)`);
        }
        
        return insights;
    }

    // 2. Growth/Decline Detection
    async analyzeGrowthDeclineTrends(profiles) {
        // Group profiles by person (assuming profiles might have versions)
        const profileGroups = this.groupProfilesByPerson(profiles);
        const trends = [];
        
        Object.entries(profileGroups).forEach(([person, versions]) => {
            if (versions.length > 1) {
                // Sort by timestamp
                versions.sort((a, b) => a.timestamp - b.timestamp);
                
                const trend = {
                    name: person,
                    periods: [],
                    overallGrowth: {},
                    momentum: {}
                };
                
                for (let i = 1; i < versions.length; i++) {
                    const prev = versions[i - 1];
                    const curr = versions[i];
                    
                    const period = {
                        from: new Date(prev.timestamp).toLocaleDateString(),
                        to: new Date(curr.timestamp).toLocaleDateString(),
                        changes: {}
                    };
                    
                    this.interestCategories.forEach(category => {
                        const prevVal = prev.interests?.[category] || 0;
                        const currVal = curr.interests?.[category] || 0;
                        const change = currVal - prevVal;
                        
                        period.changes[category] = {
                            previous: prevVal,
                            current: currVal,
                            change: change,
                            percentChange: prevVal > 0 ? (change / prevVal) * 100 : 0,
                            trend: change > 5 ? 'growing' : change < -5 ? 'declining' : 'stable'
                        };
                    });
                    
                    trend.periods.push(period);
                }
                
                // Calculate overall trends
                this.interestCategories.forEach(category => {
                    const first = versions[0].interests?.[category] || 0;
                    const last = versions[versions.length - 1].interests?.[category] || 0;
                    const totalChange = last - first;
                    
                    trend.overallGrowth[category] = {
                        startValue: first,
                        endValue: last,
                        totalChange: totalChange,
                        trend: totalChange > 10 ? 'significant growth' : 
                               totalChange > 0 ? 'moderate growth' :
                               totalChange < -10 ? 'significant decline' :
                               totalChange < 0 ? 'moderate decline' : 'stable'
                    };
                    
                    // Calculate momentum (acceleration)
                    if (trend.periods.length > 1) {
                        const recentChange = trend.periods[trend.periods.length - 1].changes[category]?.change || 0;
                        const previousChange = trend.periods[trend.periods.length - 2]?.changes[category]?.change || 0;
                        trend.momentum[category] = recentChange > previousChange ? 'accelerating' : 
                                                  recentChange < previousChange ? 'decelerating' : 'steady';
                    }
                });
                
                trends.push(trend);
            }
        });
        
        return {
            trends,
            insights: this.generateTrendInsights(trends),
            recommendations: this.generateTrendRecommendations(trends)
        };
    }

    groupProfilesByPerson(profiles) {
        const groups = {};
        
        profiles.forEach(profile => {
            // Try to identify same person by name similarity or explicit versioning
            const baseName = profile.name.replace(/\s*v\d+|\s*\(\d+\)|\s*-\s*Updated/gi, '').trim();
            
            if (!groups[baseName]) {
                groups[baseName] = [];
            }
            groups[baseName].push(profile);
        });
        
        return groups;
    }

    generateTrendInsights(trends) {
        const insights = [];
        
        trends.forEach(trend => {
            // Find fastest growing interests
            const growthRates = Object.entries(trend.overallGrowth)
                .filter(([, data]) => data.totalChange > 0)
                .sort(([, a], [, b]) => b.totalChange - a.totalChange);
                
            if (growthRates.length > 0) {
                insights.push(`${trend.name}'s fastest growing interest: ${growthRates[0][0]} (+${growthRates[0][1].totalChange} points)`);
            }
            
            // Find declining interests
            const decliningInterests = Object.entries(trend.overallGrowth)
                .filter(([, data]) => data.totalChange < -5)
                .map(([category]) => category);
                
            if (decliningInterests.length > 0) {
                insights.push(`${trend.name} shows declining interest in: ${decliningInterests.join(', ')}`);
            }
        });
        
        return insights;
    }

    generateTrendRecommendations(trends) {
        const recommendations = [];
        
        trends.forEach(trend => {
            // Recommend based on momentum
            const accelerating = Object.entries(trend.momentum)
                .filter(([, momentum]) => momentum === 'accelerating')
                .map(([category]) => category);
                
            if (accelerating.length > 0) {
                recommendations.push({
                    profile: trend.name,
                    type: 'opportunity',
                    message: `Consider deepening expertise in ${accelerating.join(', ')} - showing accelerating growth`
                });
            }
        });
        
        return recommendations;
    }

    // 3. Archetype Detection
    async detectProfessionalArchetypes(profiles) {
        const archetypes = {
            'Technical Leader': {
                requiredInterests: { technology: 70, leadership: 60 },
                requiredSkills: ['management', 'architecture', 'team lead'],
                description: 'Combines deep technical expertise with leadership capabilities'
            },
            'Creative Innovator': {
                requiredInterests: { creative: 70, innovation: 60 },
                requiredSkills: ['design', 'creativity', 'innovation'],
                description: 'Drives innovation through creative problem-solving'
            },
            'Business Strategist': {
                requiredInterests: { business: 80, leadership: 60 },
                requiredSkills: ['strategy', 'management', 'analysis'],
                description: 'Focuses on business growth and strategic planning'
            },
            'Social Entrepreneur': {
                requiredInterests: { social: 70, business: 50, innovation: 50 },
                requiredSkills: ['leadership', 'community', 'innovation'],
                description: 'Combines business acumen with social impact'
            },
            'Data Scientist': {
                requiredInterests: { technology: 70, science: 60 },
                requiredSkills: ['data science', 'machine learning', 'analysis'],
                description: 'Extracts insights from complex data'
            },
            'Digital Nomad': {
                requiredInterests: { travel: 70, technology: 50 },
                requiredSkills: ['remote', 'digital', 'adaptability'],
                description: 'Location-independent professional'
            },
            'Healthcare Innovator': {
                requiredInterests: { healthcare: 70, innovation: 50, technology: 40 },
                requiredSkills: ['medical', 'research', 'innovation'],
                description: 'Advancing healthcare through innovation'
            },
            'Education Transformer': {
                requiredInterests: { education: 70, innovation: 50 },
                requiredSkills: ['teaching', 'curriculum', 'technology'],
                description: 'Revolutionizing learning and education'
            }
        };

        const detectedArchetypes = [];
        
        profiles.forEach(profile => {
            const profileArchetypes = [];
            
            Object.entries(archetypes).forEach(([archetypeName, criteria]) => {
                let score = 0;
                let matches = 0;
                
                // Check interest requirements
                Object.entries(criteria.requiredInterests).forEach(([interest, minScore]) => {
                    if (profile.interests && profile.interests[interest] >= minScore) {
                        score += profile.interests[interest];
                        matches++;
                    }
                });
                
                // Check skill requirements
                const profileSkills = (profile.skills || []).map(s => 
                    typeof s === 'string' ? s.toLowerCase() : s.name?.toLowerCase()
                );
                
                criteria.requiredSkills.forEach(reqSkill => {
                    if (profileSkills.some(skill => skill?.includes(reqSkill.toLowerCase()))) {
                        score += 20;
                        matches++;
                    }
                });
                
                const matchPercentage = (matches / (Object.keys(criteria.requiredInterests).length + criteria.requiredSkills.length)) * 100;
                
                if (matchPercentage >= 60) {
                    profileArchetypes.push({
                        archetype: archetypeName,
                        matchScore: Math.round(matchPercentage),
                        confidence: score / 10,
                        description: criteria.description
                    });
                }
            });
            
            if (profileArchetypes.length > 0) {
                detectedArchetypes.push({
                    profile: profile.name,
                    profileId: profile.id,
                    archetypes: profileArchetypes.sort((a, b) => b.matchScore - a.matchScore),
                    primaryArchetype: profileArchetypes[0]?.archetype
                });
            }
        });
        
        return {
            detectedArchetypes,
            archetypeDistribution: this.calculateArchetypeDistribution(detectedArchetypes),
            insights: this.generateArchetypeInsights(detectedArchetypes)
        };
    }

    calculateArchetypeDistribution(detectedArchetypes) {
        const distribution = {};
        
        detectedArchetypes.forEach(detection => {
            detection.archetypes.forEach(arch => {
                distribution[arch.archetype] = (distribution[arch.archetype] || 0) + 1;
            });
        });
        
        return Object.entries(distribution)
            .sort(([, a], [, b]) => b - a)
            .map(([archetype, count]) => ({ archetype, count, percentage: (count / detectedArchetypes.length) * 100 }));
    }

    generateArchetypeInsights(detectedArchetypes) {
        const insights = [];
        const archetypeCounts = {};
        
        detectedArchetypes.forEach(detection => {
            if (detection.primaryArchetype) {
                archetypeCounts[detection.primaryArchetype] = (archetypeCounts[detection.primaryArchetype] || 0) + 1;
            }
        });
        
        const mostCommon = Object.entries(archetypeCounts)
            .sort(([, a], [, b]) => b - a)[0];
            
        if (mostCommon) {
            insights.push(`Most common archetype: ${mostCommon[0]} (${mostCommon[1]} profiles)`);
        }
        
        // Find multi-archetype profiles
        const multiArchetype = detectedArchetypes.filter(d => d.archetypes.length > 1);
        if (multiArchetype.length > 0) {
            insights.push(`${multiArchetype.length} profiles show multiple archetypes, indicating versatile professionals`);
        }
        
        return insights;
    }

    // 4. Diversity Score
    async calculateDiversityMetrics(profiles) {
        const metrics = {
            interestDiversity: this.calculateInterestDiversity(profiles),
            skillDiversity: this.calculateSkillDiversity(profiles),
            experienceDiversity: this.calculateExperienceDiversity(profiles),
            overallScore: 0,
            insights: [],
            recommendations: []
        };
        
        // Calculate overall diversity score
        metrics.overallScore = (
            metrics.interestDiversity.score + 
            metrics.skillDiversity.score + 
            metrics.experienceDiversity.score
        ) / 3;
        
        // Generate insights
        metrics.insights = this.generateDiversityInsights(metrics, profiles);
        metrics.recommendations = this.generateDiversityRecommendations(metrics);
        
        return metrics;
    }

    calculateInterestDiversity(profiles) {
        const interestVectors = profiles.map(p => 
            this.interestCategories.map(cat => p.interests?.[cat] || 0)
        );
        
        // Calculate variance for each interest category
        const variances = [];
        for (let i = 0; i < this.interestCategories.length; i++) {
            const values = interestVectors.map(vec => vec[i]);
            const mean = values.reduce((a, b) => a + b, 0) / values.length;
            const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
            variances.push(variance);
        }
        
        // Calculate normalized diversity score (0-100)
        const avgVariance = variances.reduce((a, b) => a + b, 0) / variances.length;
        // Scale variance to 0-100 range more reasonably
        const score = Math.min(100, Math.sqrt(avgVariance) * 3);
        
        return {
            score: Math.round(score),
            categoryVariances: Object.fromEntries(
                this.interestCategories.map((cat, i) => [cat, variances[i]])
            ),
            interpretation: score > 70 ? 'High diversity' : score > 40 ? 'Moderate diversity' : 'Low diversity'
        };
    }

    calculateSkillDiversity(profiles) {
        const allSkills = new Set();
        const skillCounts = {};
        
        profiles.forEach(profile => {
            (profile.skills || []).forEach(skill => {
                const skillName = typeof skill === 'string' ? skill : skill.name;
                allSkills.add(skillName);
                skillCounts[skillName] = (skillCounts[skillName] || 0) + 1;
            });
        });
        
        // Calculate Shannon diversity index
        const total = Object.values(skillCounts).reduce((a, b) => a + b, 0);
        let shannonIndex = 0;
        
        Object.values(skillCounts).forEach(count => {
            const proportion = count / total;
            if (proportion > 0) {
                shannonIndex -= proportion * Math.log(proportion);
            }
        });
        
        const maxDiversity = Math.log(allSkills.size);
        const score = maxDiversity > 0 ? (shannonIndex / maxDiversity) * 100 : 0;
        
        return {
            score: Math.round(score),
            uniqueSkills: allSkills.size,
            skillDistribution: Object.entries(skillCounts)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 10),
            interpretation: score > 70 ? 'Highly diverse skill set' : score > 40 ? 'Moderately diverse' : 'Concentrated skills'
        };
    }

    calculateExperienceDiversity(profiles) {
        const industries = new Set();
        const roles = new Set();
        const experienceLevels = { junior: 0, mid: 0, senior: 0 };
        
        profiles.forEach(profile => {
            // Extract industries from text
            const industryKeywords = ['technology', 'finance', 'healthcare', 'education', 'retail', 'manufacturing'];
            industryKeywords.forEach(industry => {
                if (profile.text?.toLowerCase().includes(industry)) {
                    industries.add(industry);
                }
            });
            
            // Estimate experience level
            const yearsExp = this.estimateYearsOfExperience(profile);
            if (yearsExp < 3) experienceLevels.junior++;
            else if (yearsExp < 8) experienceLevels.mid++;
            else experienceLevels.senior++;
        });
        
        // More realistic scoring based on actual diversity
        const industryScore = Math.min(industries.size * 15, 60); // Cap industry diversity
        const levelVariance = this.calculateVariance(Object.values(experienceLevels));
        const levelScore = Math.min(levelVariance * 8, 40); // Cap level diversity
        const score = industryScore + levelScore;
        
        return {
            score: Math.min(Math.round(score), 85), // Cap at 85%
            industries: Array.from(industries),
            experienceMix: experienceLevels,
            interpretation: industries.size > 3 ? 'Cross-industry team' : 'Industry-focused team'
        };
    }

    estimateYearsOfExperience(profile) {
        if (!profile.experience || profile.experience.length === 0) return 5; // Default
        
        const years = profile.experience.reduce((total, exp) => {
            return total + (exp.endYear - exp.startYear);
        }, 0);
        
        return years;
    }

    calculateVariance(values) {
        if (values.length === 0) return 0;
        const mean = values.reduce((a, b) => a + b, 0) / values.length;
        const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
        return Math.sqrt(variance);
    }

    generateDiversityInsights(metrics, profiles) {
        const insights = [];
        
        if (metrics.interestDiversity.score > 70) {
            insights.push('Team shows high interest diversity, indicating complementary perspectives');
        }
        
        if (metrics.skillDiversity.uniqueSkills > profiles.length * 5) {
            insights.push(`Rich skill diversity with ${metrics.skillDiversity.uniqueSkills} unique skills across ${profiles.length} profiles`);
        }
        
        const balancedExperience = Object.values(metrics.experienceDiversity.experienceMix);
        if (Math.min(...balancedExperience) > 0) {
            insights.push('Good mix of experience levels from junior to senior');
        }
        
        return insights;
    }

    generateDiversityRecommendations(metrics) {
        const recommendations = [];
        
        if (metrics.interestDiversity.score < 40) {
            recommendations.push('Consider adding profiles with different interest areas for better diversity');
        }
        
        if (metrics.skillDiversity.score < 50) {
            recommendations.push('Team could benefit from more diverse skill sets');
        }
        
        if (metrics.experienceDiversity.industries.length < 2) {
            recommendations.push('Consider cross-industry perspectives for innovation');
        }
        
        return recommendations;
    }

    // 5. Outlier Detection
    async detectOutlierProfiles(profiles) {
        const outliers = {
            statistical: [],
            unique: [],
            exceptional: [],
            insights: []
        };
        
        // Statistical outliers based on interest patterns
        const interestMatrix = profiles.map(p => 
            this.interestCategories.map(cat => p.interests?.[cat] || 0)
        );
        
        // Calculate z-scores for each profile
        profiles.forEach((profile, index) => {
            const zScores = this.calculateZScores(interestMatrix[index], interestMatrix);
            const maxZScore = Math.max(...zScores.map(Math.abs));
            
            if (maxZScore > 2) { // 2 standard deviations
                outliers.statistical.push({
                    profile: profile.name,
                    profileId: profile.id,
                    outlierScore: maxZScore,
                    outlierCategories: this.interestCategories.filter((cat, i) => Math.abs(zScores[i]) > 2),
                    reason: 'Statistical outlier in interest distribution'
                });
            }
        });
        
        // Unique skill combinations
        profiles.forEach(profile => {
            const skills = (profile.skills || []).map(s => 
                typeof s === 'string' ? s : s.name
            );
            
            // Find rare skill combinations
            const skillPairs = [];
            for (let i = 0; i < skills.length; i++) {
                for (let j = i + 1; j < skills.length; j++) {
                    skillPairs.push([skills[i], skills[j]].sort().join('+'));
                }
            }
            
            // Count how many other profiles have these combinations
            const uniqueCombos = skillPairs.filter(combo => {
                const count = profiles.filter(p => {
                    const pSkills = (p.skills || []).map(s => typeof s === 'string' ? s : s.name);
                    const [skill1, skill2] = combo.split('+');
                    return pSkills.includes(skill1) && pSkills.includes(skill2);
                }).length;
                return count === 1;
            });
            
            if (uniqueCombos.length > 0) {
                outliers.unique.push({
                    profile: profile.name,
                    profileId: profile.id,
                    uniqueCombinations: uniqueCombos,
                    reason: 'Unique skill combinations'
                });
            }
        });
        
        // Exceptional profiles (top performers)
        profiles.forEach(profile => {
            const totalInterestScore = Object.values(profile.interests || {})
                .reduce((sum, val) => sum + val, 0);
            const avgInterestScore = totalInterestScore / this.interestCategories.length;
            
            if (avgInterestScore > 80) {
                outliers.exceptional.push({
                    profile: profile.name,
                    profileId: profile.id,
                    avgScore: avgInterestScore,
                    topCategories: Object.entries(profile.interests || {})
                        .filter(([, score]) => score > 90)
                        .map(([cat]) => cat),
                    reason: 'Exceptionally high scores across multiple categories'
                });
            }
        });
        
        // Generate insights
        outliers.insights = this.generateOutlierInsights(outliers, profiles);
        
        return outliers;
    }

    calculateZScores(values, matrix) {
        const zScores = [];
        
        for (let i = 0; i < values.length; i++) {
            const columnValues = matrix.map(row => row[i]);
            const mean = columnValues.reduce((a, b) => a + b, 0) / columnValues.length;
            const variance = columnValues.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / columnValues.length;
            const stdDev = Math.sqrt(variance);
            
            const zScore = stdDev > 0 ? (values[i] - mean) / stdDev : 0;
            zScores.push(zScore);
        }
        
        return zScores;
    }

    generateOutlierInsights(outliers, profiles) {
        const insights = [];
        
        if (outliers.statistical.length > 0) {
            insights.push(`${outliers.statistical.length} statistical outliers detected with unusual interest patterns`);
        }
        
        if (outliers.unique.length > 0) {
            const totalUnique = outliers.unique.reduce((sum, o) => sum + o.uniqueCombinations.length, 0);
            insights.push(`${totalUnique} unique skill combinations found across ${outliers.unique.length} profiles`);
        }
        
        if (outliers.exceptional.length > 0) {
            insights.push(`${outliers.exceptional.length} exceptional profiles with outstanding scores`);
        }
        
        const outlierPercentage = ((outliers.statistical.length + outliers.unique.length + outliers.exceptional.length) / profiles.length) * 100;
        insights.push(`${Math.round(outlierPercentage)}% of profiles show outlier characteristics`);
        
        return insights;
    }

    // 6. Correlation Analysis
    async analyzeInterestCorrelations(profiles) {
        const correlations = {
            matrix: this.calculateCorrelationMatrix(profiles),
            strongPositive: [],
            strongNegative: [],
            clusters: [],
            insights: []
        };
        
        // Find strong correlations
        const threshold = 0.7;
        for (let i = 0; i < this.interestCategories.length; i++) {
            for (let j = i + 1; j < this.interestCategories.length; j++) {
                const correlation = correlations.matrix[i][j];
                
                if (correlation > threshold) {
                    correlations.strongPositive.push({
                        interest1: this.interestCategories[i],
                        interest2: this.interestCategories[j],
                        correlation: correlation,
                        interpretation: 'People interested in ' + this.interestCategories[i] + 
                                      ' tend to also be interested in ' + this.interestCategories[j]
                    });
                } else if (correlation < -threshold) {
                    correlations.strongNegative.push({
                        interest1: this.interestCategories[i],
                        interest2: this.interestCategories[j],
                        correlation: correlation,
                        interpretation: 'People interested in ' + this.interestCategories[i] + 
                                      ' tend to be less interested in ' + this.interestCategories[j]
                    });
                }
            }
        }
        
        // Identify interest clusters using correlation
        correlations.clusters = this.identifyInterestClusters(correlations.matrix);
        
        // Generate insights
        correlations.insights = this.generateCorrelationInsights(correlations);
        
        // Add predictive power
        correlations.predictions = this.generateInterestPredictions(correlations, profiles);
        
        return correlations;
    }

    calculateCorrelationMatrix(profiles) {
        const matrix = [];
        
        for (let i = 0; i < this.interestCategories.length; i++) {
            matrix[i] = [];
            for (let j = 0; j < this.interestCategories.length; j++) {
                if (i === j) {
                    matrix[i][j] = 1;
                } else {
                    matrix[i][j] = this.calculateCorrelation(
                        profiles.map(p => p.interests?.[this.interestCategories[i]] || 0),
                        profiles.map(p => p.interests?.[this.interestCategories[j]] || 0)
                    );
                }
            }
        }
        
        return matrix;
    }

    calculateCorrelation(x, y) {
        const n = x.length;
        const sumX = x.reduce((a, b) => a + b, 0);
        const sumY = y.reduce((a, b) => a + b, 0);
        const sumXY = x.reduce((total, xi, i) => total + xi * y[i], 0);
        const sumX2 = x.reduce((total, xi) => total + xi * xi, 0);
        const sumY2 = y.reduce((total, yi) => total + yi * yi, 0);
        
        const numerator = n * sumXY - sumX * sumY;
        const denominator = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
        
        return denominator === 0 ? 0 : numerator / denominator;
    }

    identifyInterestClusters(correlationMatrix) {
        const clusters = [];
        const threshold = 0.6;
        const visited = new Set();
        
        for (let i = 0; i < this.interestCategories.length; i++) {
            if (visited.has(i)) continue;
            
            const cluster = [this.interestCategories[i]];
            visited.add(i);
            
            for (let j = 0; j < this.interestCategories.length; j++) {
                if (i !== j && !visited.has(j) && correlationMatrix[i][j] > threshold) {
                    cluster.push(this.interestCategories[j]);
                    visited.add(j);
                }
            }
            
            if (cluster.length > 1) {
                clusters.push({
                    interests: cluster,
                    cohesion: this.calculateClusterCohesion(cluster, correlationMatrix)
                });
            }
        }
        
        return clusters.sort((a, b) => b.cohesion - a.cohesion);
    }

    calculateClusterCohesion(cluster, correlationMatrix) {
        let totalCorrelation = 0;
        let count = 0;
        
        for (let i = 0; i < cluster.length; i++) {
            for (let j = i + 1; j < cluster.length; j++) {
                const idx1 = this.interestCategories.indexOf(cluster[i]);
                const idx2 = this.interestCategories.indexOf(cluster[j]);
                totalCorrelation += correlationMatrix[idx1][idx2];
                count++;
            }
        }
        
        return count > 0 ? totalCorrelation / count : 0;
    }

    generateCorrelationInsights(correlations) {
        const insights = [];
        
        if (correlations.strongPositive.length > 0) {
            const strongest = correlations.strongPositive[0];
            insights.push(`Strongest correlation: ${strongest.interest1} ↔ ${strongest.interest2} (r=${strongest.correlation.toFixed(2)})`);
        }
        
        if (correlations.clusters.length > 0) {
            insights.push(`Found ${correlations.clusters.length} interest clusters`);
            correlations.clusters.forEach(cluster => {
                insights.push(`Cluster: ${cluster.interests.join(', ')} (cohesion: ${cluster.cohesion.toFixed(2)})`);
            });
        }
        
        const independentInterests = this.interestCategories.filter(interest => {
            const idx = this.interestCategories.indexOf(interest);
            const maxCorrelation = Math.max(...correlations.matrix[idx].filter((_, j) => j !== idx));
            return maxCorrelation < 0.3;
        });
        
        if (independentInterests.length > 0) {
            insights.push(`Independent interests: ${independentInterests.join(', ')}`);
        }
        
        return insights;
    }

    generateInterestPredictions(correlations, profiles) {
        const predictions = [];
        
        profiles.forEach(profile => {
            const missingInterests = this.interestCategories.filter(cat => 
                !profile.interests || profile.interests[cat] < 20
            );
            
            missingInterests.forEach(missingInterest => {
                const predictedScore = this.predictInterestScore(
                    profile,
                    missingInterest,
                    correlations.strongPositive
                );
                
                if (predictedScore > 50) {
                    predictions.push({
                        profile: profile.name,
                        interest: missingInterest,
                        predictedScore: predictedScore,
                        confidence: this.calculatePredictionConfidence(profile, missingInterest, correlations),
                        reason: 'Based on correlated interests'
                    });
                }
            });
        });
        
        return predictions.sort((a, b) => b.confidence - a.confidence).slice(0, 10);
    }

    predictInterestScore(profile, targetInterest, correlations) {
        let totalScore = 0;
        let weights = 0;
        
        correlations.forEach(corr => {
            if (corr.interest1 === targetInterest || corr.interest2 === targetInterest) {
                const otherInterest = corr.interest1 === targetInterest ? corr.interest2 : corr.interest1;
                const profileScore = profile.interests?.[otherInterest] || 0;
                
                if (profileScore > 0) {
                    totalScore += profileScore * corr.correlation;
                    weights += corr.correlation;
                }
            }
        });
        
        return weights > 0 ? totalScore / weights : 0;
    }

    calculatePredictionConfidence(profile, targetInterest, correlations) {
        const relevantCorrelations = correlations.strongPositive.filter(corr => 
            corr.interest1 === targetInterest || corr.interest2 === targetInterest
        );
        
        const dataPoints = relevantCorrelations.filter(corr => {
            const otherInterest = corr.interest1 === targetInterest ? corr.interest2 : corr.interest1;
            return profile.interests?.[otherInterest] > 0;
        }).length;
        
        return Math.min(100, dataPoints * 20 + relevantCorrelations.length * 10);
    }

    // Additional Analysis Methods

    async runComprehensiveAnalysis(profiles) {
        const results = {
            summary: {
                totalProfiles: profiles.length,
                averageInterests: this.calculateAverageInterests(profiles),
                topSkills: this.getTopSkills(profiles),
                timestamp: Date.now()
            },
            clusters: await this.findInterestClusters(profiles),
            insights: await this.generateComprehensiveInsights(profiles)
        };
        
        return results;
    }

    calculateAverageInterests(profiles) {
        const totals = {};
        const counts = {};
        
        profiles.forEach(profile => {
            Object.entries(profile.interests || {}).forEach(([category, score]) => {
                totals[category] = (totals[category] || 0) + score;
                counts[category] = (counts[category] || 0) + 1;
            });
        });
        
        const averages = {};
        Object.keys(totals).forEach(category => {
            averages[category] = Math.round(totals[category] / counts[category]);
        });
        
        return averages;
    }

    getTopSkills(profiles) {
        const skillCounts = {};
        
        profiles.forEach(profile => {
            (profile.skills || []).forEach(skill => {
                const skillName = typeof skill === 'string' ? skill : skill.name;
                skillCounts[skillName] = (skillCounts[skillName] || 0) + 1;
            });
        });
        
        return Object.entries(skillCounts)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 10)
            .map(([skill, count]) => ({ skill, count, percentage: (count / profiles.length) * 100 }));
    }

    async findInterestClusters(profiles) {
        // K-means clustering based on interests
        const k = Math.min(5, Math.ceil(profiles.length / 3));
        const clusters = this.kMeansClustering(profiles, k);
        
        return clusters.map((cluster, index) => ({
            id: index,
            profiles: cluster.profiles,
            centroid: cluster.centroid,
            characteristics: this.describeCluster(cluster)
        }));
    }

    kMeansClustering(profiles, k) {
        // Simple k-means implementation
        const vectors = profiles.map(p => 
            this.interestCategories.map(cat => p.interests?.[cat] || 0)
        );
        
        // Initialize centroids randomly
        const centroids = [];
        for (let i = 0; i < k; i++) {
            const randomIndex = Math.floor(Math.random() * vectors.length);
            centroids.push([...vectors[randomIndex]]);
        }
        
        let clusters = [];
        let iterations = 0;
        const maxIterations = 50;
        
        while (iterations < maxIterations) {
            // Assign profiles to nearest centroid
            clusters = centroids.map(() => ({ profiles: [], vectors: [] }));
            
            vectors.forEach((vector, index) => {
                let minDistance = Infinity;
                let assignedCluster = 0;
                
                centroids.forEach((centroid, clusterIndex) => {
                    const distance = this.euclideanDistance(vector, centroid);
                    if (distance < minDistance) {
                        minDistance = distance;
                        assignedCluster = clusterIndex;
                    }
                });
                
                clusters[assignedCluster].profiles.push(profiles[index]);
                clusters[assignedCluster].vectors.push(vector);
            });
            
            // Update centroids
            let changed = false;
            centroids.forEach((centroid, index) => {
                if (clusters[index].vectors.length > 0) {
                    const newCentroid = this.calculateCentroid(clusters[index].vectors);
                    if (!this.arraysEqual(centroid, newCentroid)) {
                        changed = true;
                        centroids[index] = newCentroid;
                    }
                }
            });
            
            if (!changed) break;
            iterations++;
        }
        
        // Add centroid info to clusters
        clusters.forEach((cluster, index) => {
            cluster.centroid = centroids[index];
        });
        
        return clusters.filter(c => c.profiles.length > 0);
    }

    euclideanDistance(v1, v2) {
        return Math.sqrt(v1.reduce((sum, val, i) => sum + Math.pow(val - v2[i], 2), 0));
    }

    calculateCentroid(vectors) {
        const dimensions = vectors[0].length;
        const centroid = new Array(dimensions).fill(0);
        
        vectors.forEach(vector => {
            vector.forEach((val, i) => {
                centroid[i] += val;
            });
        });
        
        return centroid.map(val => val / vectors.length);
    }

    arraysEqual(a1, a2) {
        return a1.length === a2.length && a1.every((val, i) => Math.abs(val - a2[i]) < 0.01);
    }

    describeCluster(cluster) {
        const avgInterests = {};
        this.interestCategories.forEach((cat, i) => {
            avgInterests[cat] = Math.round(cluster.centroid[i]);
        });
        
        const topInterests = Object.entries(avgInterests)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 3)
            .map(([cat]) => cat);
            
        return {
            size: cluster.profiles.length,
            topInterests,
            avgInterests
        };
    }

    async generateComprehensiveInsights(profiles) {
        const insights = [];
        
        // Talent distribution
        const interestDistribution = {};
        this.interestCategories.forEach(cat => {
            interestDistribution[cat] = profiles.filter(p => (p.interests?.[cat] || 0) > 70).length;
        });
        
        const topTalentAreas = Object.entries(interestDistribution)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 3);
            
        insights.push(`Top talent areas: ${topTalentAreas.map(([cat, count]) => `${cat} (${count} experts)`).join(', ')}`);
        
        // Skill gaps
        const allPossibleSkills = new Set(['JavaScript', 'Python', 'Leadership', 'Data Science', 'Design', 'Marketing']);
        const existingSkills = new Set();
        profiles.forEach(p => {
            (p.skills || []).forEach(skill => {
                const skillName = typeof skill === 'string' ? skill : skill.name;
                existingSkills.add(skillName);
            });
        });
        
        const missingSkills = [...allPossibleSkills].filter(skill => !existingSkills.has(skill));
        if (missingSkills.length > 0) {
            insights.push(`Potential skill gaps: ${missingSkills.join(', ')}`);
        }
        
        // Team composition
        const avgInterests = this.calculateAverageInterests(profiles);
        const balancedCategories = Object.entries(avgInterests)
            .filter(([, score]) => score > 40 && score < 60)
            .map(([cat]) => cat);
            
        if (balancedCategories.length > 3) {
            insights.push('Well-balanced team across multiple interest areas');
        }
        
        return insights;
    }

    // Network Analysis
    async buildProfessionalNetwork(profiles) {
        const nodes = profiles.map(profile => ({
            id: profile.id,
            name: profile.name,
            group: this.determineProfileGroup(profile),
            interests: profile.interests,
            skills: profile.skills
        }));
        
        const links = [];
        
        // Create links based on similarity
        for (let i = 0; i < profiles.length; i++) {
            for (let j = i + 1; j < profiles.length; j++) {
                const similarity = this.calculateProfileSimilarity(profiles[i], profiles[j]);
                if (similarity > 0.5) {
                    links.push({
                        source: profiles[i].id,
                        target: profiles[j].id,
                        value: similarity,
                        type: this.determineLinkType(profiles[i], profiles[j])
                    });
                }
            }
        }
        
        // Calculate network metrics
        const metrics = {
            density: (2 * links.length) / (nodes.length * (nodes.length - 1)),
            avgDegree: (2 * links.length) / nodes.length,
            clusters: this.detectNetworkClusters(nodes, links)
        };
        
        return {
            nodes,
            links,
            metrics,
            insights: this.generateNetworkInsights(nodes, links, metrics)
        };
    }

    determineProfileGroup(profile) {
        const interests = profile.interests || {};
        const topInterest = Object.entries(interests)
            .sort(([, a], [, b]) => b - a)[0];
            
        return topInterest ? topInterest[0] : 'general';
    }

    determineLinkType(profile1, profile2) {
        const sharedSkills = this.findSharedSkills(profile1, profile2);
        const sharedInterests = this.findSharedTopInterests(profile1, profile2);
        
        if (sharedSkills.length > 3) return 'strong-skill-match';
        if (sharedInterests.length > 2) return 'interest-alignment';
        return 'general-similarity';
    }

    findSharedSkills(profile1, profile2) {
        const skills1 = new Set((profile1.skills || []).map(s => typeof s === 'string' ? s : s.name));
        const skills2 = new Set((profile2.skills || []).map(s => typeof s === 'string' ? s : s.name));
        
        return [...skills1].filter(skill => skills2.has(skill));
    }

    findSharedTopInterests(profile1, profile2) {
        const top1 = Object.entries(profile1.interests || {})
            .filter(([, score]) => score > 70)
            .map(([cat]) => cat);
            
        const top2 = Object.entries(profile2.interests || {})
            .filter(([, score]) => score > 70)
            .map(([cat]) => cat);
            
        return top1.filter(interest => top2.includes(interest));
    }

    detectNetworkClusters(nodes, links) {
        // Simple community detection
        const adjacency = {};
        nodes.forEach(node => {
            adjacency[node.id] = new Set();
        });
        
        links.forEach(link => {
            adjacency[link.source].add(link.target);
            adjacency[link.target].add(link.source);
        });
        
        const visited = new Set();
        const clusters = [];
        
        nodes.forEach(node => {
            if (!visited.has(node.id)) {
                const cluster = this.dfs(node.id, adjacency, visited);
                if (cluster.length > 1) {
                    clusters.push(cluster);
                }
            }
        });
        
        return clusters;
    }

    dfs(nodeId, adjacency, visited) {
        const stack = [nodeId];
        const cluster = [];
        
        while (stack.length > 0) {
            const current = stack.pop();
            if (!visited.has(current)) {
                visited.add(current);
                cluster.push(current);
                adjacency[current].forEach(neighbor => {
                    if (!visited.has(neighbor)) {
                        stack.push(neighbor);
                    }
                });
            }
        }
        
        return cluster;
    }

    generateNetworkInsights(nodes, links, metrics) {
        const insights = [];
        
        insights.push(`Network density: ${(metrics.density * 100).toFixed(1)}%`);
        insights.push(`Average connections per profile: ${metrics.avgDegree.toFixed(1)}`);
        
        if (metrics.clusters.length > 1) {
            insights.push(`Found ${metrics.clusters.length} distinct professional clusters`);
        }
        
        // Find key connectors (highest degree)
        const degrees = {};
        links.forEach(link => {
            degrees[link.source] = (degrees[link.source] || 0) + 1;
            degrees[link.target] = (degrees[link.target] || 0) + 1;
        });
        
        const keyConnectors = Object.entries(degrees)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 3)
            .map(([id]) => nodes.find(n => n.id === id)?.name)
            .filter(Boolean);
            
        if (keyConnectors.length > 0) {
            insights.push(`Key connectors: ${keyConnectors.join(', ')}`);
        }
        
        return insights;
    }
} 