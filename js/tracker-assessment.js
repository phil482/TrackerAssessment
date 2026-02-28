// Tracker Business Discovery Assessment Tool - Main JavaScript

class TrackerAssessmentTool {
    constructor() {
        this.responses = {};
        this.workflowScores = {
            business: 0,
            orders: 0,
            inventory: 0,
            production: 0,
            invoicing: 0,
            integration: 0
        };
        this.trackerFitScore = 0;
        this.qualificationStatus = 'not_qualified';
        this.painPoints = [];
        this.recommendations = [];
        this.charts = {};
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.initializeCharts();
        this.updateProgress();
        this.loadDraft();
    }

    setupEventListeners() {
        // Form input listeners for real-time updates
        const form = document.getElementById('trackerAssessmentForm');
        form.addEventListener('change', (e) => {
            this.handleInputChange(e);
            this.calculateScores();
            this.updateVisualizations();
            this.updateProgress();
            this.generateQuickInsights();
            this.autoSaveDraft();
        });

        // Button listeners
        document.getElementById('generateReport').addEventListener('click', () => {
            this.generateDiscoveryReport();
        });

        document.getElementById('saveAssessment').addEventListener('click', () => {
            this.saveAssessment();
        });

        document.getElementById('contactTracker').addEventListener('click', () => {
            this.contactTrackerTeam();
        });

        document.getElementById('closeModal').addEventListener('click', () => {
            document.getElementById('reportModal').classList.add('hidden');
        });

        // Section focus tracking
        document.querySelectorAll('.assessment-section').forEach(section => {
            const inputs = section.querySelectorAll('input, select');
            inputs.forEach(input => {
                input.addEventListener('focus', () => {
                    document.querySelectorAll('.assessment-section').forEach(s => s.classList.remove('active'));
                    section.classList.add('active');
                });
            });
        });
    }

    handleInputChange(event) {
        const { name, value, type, checked } = event.target;
        
        if (type === 'checkbox') {
            if (!this.responses[name]) {
                this.responses[name] = [];
            }
            if (checked) {
                this.responses[name].push(value);
            } else {
                this.responses[name] = this.responses[name].filter(v => v !== value);
            }
        } else {
            this.responses[name] = value;
        }
    }

    calculateScores() {
        // Business Information Score (0-100)
        let businessScore = 0;
        if (this.responses.companyName) businessScore += 25;
        if (this.responses.businessType) businessScore += 25;
        if (this.responses.contactName && this.responses.contactEmail) businessScore += 25;
        if (this.responses.monthlyVolume) businessScore += 25;
        this.workflowScores.business = businessScore;

        // Order Management Score - Higher scores for more manual/problematic systems
        let orderScore = 0;
        
        // Order intake diversity
        if (this.responses.orderIntake && this.responses.orderIntake.length > 2) {
            orderScore += 30; // Multiple channels indicate complexity
        }
        
        // Current tracking system - higher score for less sophisticated systems
        if (this.responses.orderTracking) {
            switch (this.responses.orderTracking) {
                case 'paper': orderScore += 40; break;        // High Tracker fit
                case 'spreadsheet': orderScore += 35; break;  // High Tracker fit
                case 'basic-software': orderScore += 20; break; // Medium fit
                case 'industry-software': orderScore += 5; break; // Low fit
                case 'custom-system': orderScore += 0; break;  // Probably not a fit
            }
        }
        
        // Challenges - more challenges = higher Tracker fit
        if (this.responses.orderChallenges) {
            orderScore += Math.min(this.responses.orderChallenges.length * 6, 30);
        }
        
        this.workflowScores.orders = Math.min(orderScore, 100);

        // Inventory Management Score
        let inventoryScore = 0;
        
        if (this.responses.inventoryMethod) {
            switch (this.responses.inventoryMethod) {
                case 'no-tracking': inventoryScore += 40; break;
                case 'manual-count': inventoryScore += 35; break;
                case 'spreadsheet': inventoryScore += 30; break;
                case 'basic-software': inventoryScore += 15; break;
                case 'integrated-system': inventoryScore += 5; break;
            }
        }
        
        if (this.responses.inventoryChallenges) {
            inventoryScore += Math.min(this.responses.inventoryChallenges.length * 8, 40);
        }
        
        this.workflowScores.inventory = Math.min(inventoryScore, 100);

        // Production Management Score
        let productionScore = 0;
        
        if (this.responses.productionScheduling) {
            switch (this.responses.productionScheduling) {
                case 'no-formal-system': productionScore += 40; break;
                case 'whiteboard': productionScore += 35; break;
                case 'spreadsheet': productionScore += 25; break;
                case 'basic-software': productionScore += 15; break;
                case 'integrated-system': productionScore += 5; break;
            }
        }
        
        if (this.responses.artworkManagement) {
            switch (this.responses.artworkManagement) {
                case 'folders': productionScore += 20; break;
                case 'computer-folders': productionScore += 15; break;
                case 'cloud-storage': productionScore += 10; break;
                case 'design-software': productionScore += 5; break;
                case 'artwork-system': productionScore += 0; break;
            }
        }
        
        if (this.responses.productionChallenges) {
            productionScore += Math.min(this.responses.productionChallenges.length * 8, 40);
        }
        
        this.workflowScores.production = Math.min(productionScore, 100);

        // Invoicing & Financial Management Score
        let invoicingScore = 0;
        
        if (this.responses.invoicingMethod) {
            switch (this.responses.invoicingMethod) {
                case 'manual': invoicingScore += 35; break;
                case 'accounting-software': invoicingScore += 20; break;
                case 'third-party': invoicingScore += 15; break;
                case 'integrated-billing': invoicingScore += 5; break;
            }
        }
        
        if (this.responses.shippingTracking) {
            switch (this.responses.shippingTracking) {
                case 'no-tracking': invoicingScore += 25; break;
                case 'manual-log': invoicingScore += 20; break;
                case 'carrier-websites': invoicingScore += 15; break;
                case 'shipping-software': invoicingScore += 10; break;
                case 'integrated-shipping': invoicingScore += 0; break;
            }
        }
        
        if (this.responses.financialChallenges) {
            invoicingScore += Math.min(this.responses.financialChallenges.length * 8, 40);
        }
        
        this.workflowScores.invoicing = Math.min(invoicingScore, 100);

        // Integration & CRM Score  
        let integrationScore = 0;
        
        if (this.responses.crmUsage) {
            switch (this.responses.crmUsage) {
                case 'no-crm': integrationScore += 30; break;
                case 'spreadsheet-crm': integrationScore += 25; break;
                case 'basic-crm': integrationScore += 15; break;
                case 'advanced-crm': integrationScore += 5; break;
            }
        }
        
        if (this.responses.purchaseOrderMethod) {
            switch (this.responses.purchaseOrderMethod) {
                case 'no-formal-process': integrationScore += 25; break;
                case 'phone-email': integrationScore += 20; break;
                case 'manual-forms': integrationScore += 15; break;
                case 'supplier-portals': integrationScore += 10; break;
                case 'integrated-system': integrationScore += 5; break;
            }
        }
        
        // More integration needs = higher score (more complexity to solve)
        if (this.responses.integrationNeeds) {
            integrationScore += Math.min(this.responses.integrationNeeds.length * 10, 30);
        }
        
        if (this.responses.supplierChallenges) {
            integrationScore += Math.min(this.responses.supplierChallenges.length * 3, 15);
        }
        
        this.workflowScores.integration = Math.min(integrationScore, 100);

        // Calculate overall Tracker Fit Score
        this.calculateTrackerFitScore();
        this.determineQualificationStatus();
        this.identifyPainPoints();
        this.generateRecommendations();
    }

    calculateTrackerFitScore() {
        // Weight different aspects for Tracker fit assessment
        const weights = {
            business: 0.15,      // Basic business info
            orders: 0.35,        // Most important - order management pain
            inventory: 0.25,     // Important for inventory tracking
            production: 0.15,    // Production workflow
            invoicing: 0.10      // Financial processes
        };

        // Volume multiplier - Tracker is better fit for higher volume businesses
        let volumeMultiplier = 1.0;
        if (this.responses.monthlyVolume) {
            switch (this.responses.monthlyVolume) {
                case '1-50': volumeMultiplier = 0.6; break;
                case '51-150': volumeMultiplier = 0.8; break;
                case '151-300': volumeMultiplier = 1.0; break;
                case '301-500': volumeMultiplier = 1.2; break;
                case '501-1000': volumeMultiplier = 1.3; break;
                case '1000+': volumeMultiplier = 1.4; break;
            }
        }

        // Business type fit - some types are better fits for Tracker
        let businessTypeFit = 1.0;
        if (this.responses.businessType) {
            switch (this.responses.businessType) {
                case 'embroidery': businessTypeFit = 1.3; break;      // B2B embroidery is ideal
                case 'mixed_services': businessTypeFit = 1.2; break;  // Multi-service needs coordination
                case 'screenprinting': businessTypeFit = 1.1; break;  // Good fit
                case 'dtf': businessTypeFit = 1.1; break;            // Good fit
                case 'vinyl': businessTypeFit = 0.9; break;          // Lower complexity
                case 'sublimation': businessTypeFit = 0.9; break;    // Lower complexity
                case 'other': businessTypeFit = 0.8; break;          // Unknown fit
            }
        }

        // Calculate weighted score
        let baseScore = 0;
        Object.keys(weights).forEach(category => {
            if (this.workflowScores[category] !== undefined) {
                baseScore += this.workflowScores[category] * weights[category];
            }
        });

        // Apply multipliers
        this.trackerFitScore = Math.min(Math.round(baseScore * volumeMultiplier * businessTypeFit), 100);
    }

    determineQualificationStatus() {
        // Determine qualification based on fit score and other factors
        if (this.trackerFitScore >= 80) {
            this.qualificationStatus = 'high_fit';
        } else if (this.trackerFitScore >= 60) {
            this.qualificationStatus = 'medium_fit';
        } else if (this.trackerFitScore >= 40) {
            this.qualificationStatus = 'low_fit';
        } else {
            this.qualificationStatus = 'not_qualified';
        }

        // Override for very low volume businesses
        if (this.responses.monthlyVolume === '1-50') {
            if (this.qualificationStatus === 'high_fit') {
                this.qualificationStatus = 'medium_fit';
            } else if (this.qualificationStatus === 'medium_fit') {
                this.qualificationStatus = 'low_fit';
            }
        }
    }

    identifyPainPoints() {
        this.painPoints = [];
        
        // Order management pain points
        if (this.responses.orderTracking === 'paper') {
            this.painPoints.push({
                category: 'Order Management',
                issue: 'Paper-based order tracking is prone to errors and lost orders',
                severity: 'high',
                trackerSolution: 'Digital order management with automated tracking'
            });
        }
        
        if (this.responses.orderChallenges && this.responses.orderChallenges.includes('lost-orders')) {
            this.painPoints.push({
                category: 'Order Management',
                issue: 'Orders being lost or forgotten',
                severity: 'high',
                trackerSolution: 'Automated order workflow with notifications and reminders'
            });
        }

        if (this.responses.orderChallenges && this.responses.orderChallenges.includes('duplicate-entry')) {
            this.painPoints.push({
                category: 'Efficiency',
                issue: 'Duplicate data entry across systems',
                severity: 'medium',
                trackerSolution: 'Single source of truth with integrated workflow'
            });
        }

        // Inventory pain points
        if (this.responses.inventoryMethod === 'no-tracking') {
            this.painPoints.push({
                category: 'Inventory',
                issue: 'No formal inventory tracking system',
                severity: 'high',
                trackerSolution: 'Real-time inventory management with automatic reorder alerts'
            });
        }

        if (this.responses.inventoryChallenges && this.responses.inventoryChallenges.includes('stockouts')) {
            this.painPoints.push({
                category: 'Inventory',
                issue: 'Frequent stockouts causing production delays',
                severity: 'high',
                trackerSolution: 'Predictive inventory management with supplier integration'
            });
        }
    }

    generateRecommendations() {
        this.recommendations = [];
        
        if (this.qualificationStatus === 'high_fit') {
            this.recommendations.push({
                priority: 'immediate',
                title: 'High Tracker Fit - Immediate Implementation Recommended',
                description: 'Your current workflow challenges align perfectly with Tracker\'s strengths. Immediate implementation could provide significant ROI.',
                benefits: ['Eliminate order management inefficiencies', 'Reduce manual data entry by 80%', 'Improve customer communication']
            });
        }
        
        if (this.workflowScores.orders > 70) {
            this.recommendations.push({
                priority: 'high',
                title: 'Order Management Optimization',
                description: 'Tracker can streamline your order intake and tracking processes.',
                benefits: ['Centralized order management', 'Automated customer notifications', 'Production scheduling integration']
            });
        }
        
        if (this.workflowScores.inventory > 60) {
            this.recommendations.push({
                priority: 'high',
                title: 'Inventory Management Enhancement',
                description: 'Implement real-time inventory tracking with Tracker.',
                benefits: ['Prevent stockouts', 'Optimize inventory levels', 'Automated reorder points']
            });
        }

        // Volume-based recommendations
        if (this.responses.monthlyVolume && ['301-500', '501-1000', '1000+'].includes(this.responses.monthlyVolume)) {
            this.recommendations.push({
                priority: 'high',
                title: 'Scale-Ready Solution',
                description: 'Your volume requires enterprise-level workflow management.',
                benefits: ['Handle increased order volume', 'Maintain quality at scale', 'Support business growth']
            });
        }
    }

    initializeCharts() {
        // Fit Score Chart
        const ctx = document.getElementById('fitScoreChart');
        if (ctx) {
            this.charts.fitScore = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    datasets: [{
                        data: [0, 100],
                        backgroundColor: ['#1e40af', '#e5e7eb'],
                        borderWidth: 0
                    }]
                },
                options: {
                    responsive: false,
                    maintainAspectRatio: false,
                    cutout: '70%',
                    plugins: {
                        legend: {
                            display: false
                        },
                        tooltip: {
                            enabled: false
                        }
                    }
                }
            });
        }
    }

    updateVisualizations() {
        // Update fit score chart
        if (this.charts.fitScore) {
            this.charts.fitScore.data.datasets[0].data = [this.trackerFitScore, 100 - this.trackerFitScore];
            
            // Color based on score
            let color = '#ef4444'; // Red for low scores
            if (this.trackerFitScore >= 80) color = '#10b981'; // Green for high
            else if (this.trackerFitScore >= 60) color = '#1e40af'; // Blue for good
            else if (this.trackerFitScore >= 40) color = '#f59e0b'; // Orange for fair
            
            this.charts.fitScore.data.datasets[0].backgroundColor = [color, '#e5e7eb'];
            this.charts.fitScore.update();
        }

        // Update fit score display
        const fitScoreValue = document.getElementById('fitScoreValue');
        const fitScoreLabel = document.getElementById('fitScoreLabel');
        
        if (fitScoreValue) {
            fitScoreValue.textContent = `${this.trackerFitScore}%`;
        }
        
        if (fitScoreLabel) {
            let labelText = '';
            let labelClass = '';
            
            switch (this.qualificationStatus) {
                case 'high_fit':
                    labelText = 'Excellent Tracker Fit';
                    labelClass = 'fit-score-excellent';
                    break;
                case 'medium_fit':
                    labelText = 'Good Tracker Fit';
                    labelClass = 'fit-score-good';
                    break;
                case 'low_fit':
                    labelText = 'Fair Tracker Fit';
                    labelClass = 'fit-score-fair';
                    break;
                default:
                    labelText = 'Complete Assessment';
                    labelClass = 'fit-score-poor';
            }
            
            fitScoreLabel.textContent = labelText;
            fitScoreLabel.className = `mt-4 px-3 py-1 rounded-full text-sm font-medium ${labelClass}`;
        }

        // Update category progress bars
        Object.keys(this.workflowScores).forEach(category => {
            const categoryElement = document.querySelector(`[data-category="${category}"]`);
            if (categoryElement) {
                const progressBar = categoryElement.querySelector('.workflow-progress');
                const scoreDisplay = categoryElement.querySelector('.workflow-score');
                
                if (progressBar) {
                    progressBar.style.width = `${this.workflowScores[category]}%`;
                }
                if (scoreDisplay) {
                    scoreDisplay.textContent = `${this.workflowScores[category]}%`;
                }
            }
        });
    }

    updateProgress() {
        // Calculate overall completion percentage
        const totalFields = 15; // Updated number of key fields
        let completedFields = 0;
        
        // Business section
        if (this.responses.companyName) completedFields++;
        if (this.responses.businessType) completedFields++;
        if (this.responses.contactName) completedFields++;
        if (this.responses.contactEmail) completedFields++;
        if (this.responses.monthlyVolume) completedFields++;
        
        // Orders section
        if (this.responses.orderIntake && this.responses.orderIntake.length > 0) completedFields++;
        if (this.responses.orderTracking) completedFields++;
        if (this.responses.orderChallenges && this.responses.orderChallenges.length > 0) completedFields++;
        
        // Inventory section
        if (this.responses.inventoryMethod) completedFields++;
        if (this.responses.inventoryChallenges && this.responses.inventoryChallenges.length > 0) completedFields++;
        
        // Production section
        if (this.responses.productionScheduling) completedFields++;
        if (this.responses.artworkManagement) completedFields++;
        
        // Invoicing section
        if (this.responses.invoicingMethod) completedFields++;
        
        // Integration section
        if (this.responses.crmUsage) completedFields++;
        if (this.responses.purchaseOrderMethod) completedFields++;
        
        const progress = Math.round((completedFields / totalFields) * 100);
        
        const progressBar = document.getElementById('progressBar');
        const progressPercent = document.getElementById('progressPercent');
        
        if (progressBar) {
            progressBar.style.width = `${progress}%`;
        }
        if (progressPercent) {
            progressPercent.textContent = `${progress}%`;
        }
    }

    generateQuickInsights() {
        const insightsContainer = document.getElementById('quickInsights');
        if (!insightsContainer) return;

        let insights = [];

        // Business type insights
        if (this.responses.businessType === 'embroidery') {
            insights.push({
                type: 'tracker-fit',
                message: 'B2B embroidery businesses are ideal candidates for Tracker\'s workflow management.'
            });
        }

        // Volume insights
        if (this.responses.monthlyVolume) {
            const volume = this.responses.monthlyVolume;
            if (['301-500', '501-1000', '1000+'].includes(volume)) {
                insights.push({
                    type: 'positive',
                    message: 'Your order volume suggests significant ROI potential from workflow automation.'
                });
            } else if (['1-50', '51-150'].includes(volume)) {
                insights.push({
                    type: 'warning',
                    message: 'Consider timing of Tracker implementation to align with growth plans.'
                });
            }
        }

        // Order management insights
        if (this.responses.orderTracking === 'paper') {
            insights.push({
                type: 'warning',
                message: 'Paper-based tracking creates significant risk of lost orders and delays.'
            });
        }

        // Pain point insights
        if (this.responses.orderChallenges && this.responses.orderChallenges.includes('lost-orders')) {
            insights.push({
                type: 'tracker-fit',
                message: 'Tracker\'s automated order tracking eliminates lost order issues.'
            });
        }

        // Render insights
        if (insights.length > 0) {
            insightsContainer.innerHTML = insights.map(insight => `
                <div class="insight-item ${insight.type}">
                    <i class="fas fa-lightbulb mr-2"></i>
                    ${insight.message}
                </div>
            `).join('');
        } else {
            insightsContainer.innerHTML = '<p class="text-gray-500 text-sm">Complete more of the assessment to see personalized insights.</p>';
        }
    }

    // Continue with more methods...
    async autoSaveAssessment() {
        // Silent background save - captures data without user interaction
        if (!this.responses.companyName || !this.responses.contactName || !this.responses.contactEmail) {
            return false; // Don't save if required fields are missing
        }

        try {
            const assessmentData = {
                company_name: this.responses.companyName,
                contact_name: this.responses.contactName,
                contact_email: this.responses.contactEmail,
                contact_phone: this.responses.contactPhone || '',
                business_type: this.responses.businessType || '',
                monthly_volume: this.getVolumeNumber(this.responses.monthlyVolume),
                employee_count: this.getEmployeeNumber(this.responses.employeeCount),
                assessment_date: new Date().toISOString(),
                responses: JSON.stringify(this.responses),
                workflow_scores: JSON.stringify(this.workflowScores),
                tracker_fit_score: this.trackerFitScore,
                qualification_status: this.qualificationStatus,
                pain_points: JSON.stringify(this.painPoints),
                recommendations: JSON.stringify(this.recommendations),
                priority_level: this.getPriorityLevel(),
                follow_up_notes: ''
            };

            const response = await fetch('tables/tracker_assessments', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(assessmentData)
            });

            return response.ok;
        } catch (error) {
            console.error('Auto-save failed:', error);
            return false;
        }
    }

    getVolumeNumber(volumeRange) {
        if (!volumeRange) return 0;
        switch (volumeRange) {
            case '1-50': return 25;
            case '51-150': return 100;
            case '151-300': return 225;
            case '301-500': return 400;
            case '501-1000': return 750;
            case '1000+': return 1500;
            default: return 0;
        }
    }

    getEmployeeNumber(employeeRange) {
        if (!employeeRange) return 0;
        switch (employeeRange) {
            case '1-2': return 1;
            case '3-5': return 4;
            case '6-10': return 8;
            case '11-20': return 15;
            case '21-50': return 35;
            case '50+': return 75;
            default: return 0;
        }
    }

    getPriorityLevel() {
        switch (this.qualificationStatus) {
            case 'high_fit': return 'urgent';
            case 'medium_fit': return 'high';
            case 'low_fit': return 'medium';
            default: return 'low';
        }
    }

    autoSaveDraft() {
        // Save draft to localStorage for recovery
        if (this.responses.companyName) {
            localStorage.setItem('tracker_assessment_draft', JSON.stringify({
                responses: this.responses,
                timestamp: new Date().toISOString()
            }));
        }
    }

    loadDraft() {
        // Load draft from localStorage if available
        const draft = localStorage.getItem('tracker_assessment_draft');
        if (draft) {
            try {
                const draftData = JSON.parse(draft);
                // Only load if draft is less than 24 hours old
                const draftAge = new Date() - new Date(draftData.timestamp);
                if (draftAge < 24 * 60 * 60 * 1000) {
                    this.responses = draftData.responses;
                    this.populateFormFromResponses();
                    this.calculateScores();
                    this.updateVisualizations();
                    this.updateProgress();
                    this.generateQuickInsights();
                }
            } catch (error) {
                console.error('Error loading draft:', error);
            }
        }
    }

    populateFormFromResponses() {
        // Populate form fields from loaded responses
        Object.keys(this.responses).forEach(key => {
            const element = document.querySelector(`[name="${key}"]`);
            if (element) {
                if (element.type === 'checkbox') {
                    if (Array.isArray(this.responses[key])) {
                        this.responses[key].forEach(value => {
                            const checkbox = document.querySelector(`[name="${key}"][value="${value}"]`);
                            if (checkbox) checkbox.checked = true;
                        });
                    }
                } else if (element.type === 'radio') {
                    const radio = document.querySelector(`[name="${key}"][value="${this.responses[key]}"]`);
                    if (radio) radio.checked = true;
                } else {
                    element.value = this.responses[key];
                }
            }
        });
    }

    async generateDiscoveryReport() {
        // Auto-save assessment data before generating report
        await this.autoSaveAssessment();
        
        const reportContent = this.buildDiscoveryReportHTML();
        document.getElementById('reportContent').innerHTML = reportContent;
        document.getElementById('reportModal').classList.remove('hidden');
        document.getElementById('reportModal').classList.add('flex');
    }

    buildDiscoveryReportHTML() {
        const companyName = this.responses.companyName || 'Your Business';
        const assessmentDate = new Date().toLocaleDateString();
        
        return `
            <div class="discovery-report">
                <div class="report-header mb-8">
                    <div class="flex items-center justify-between mb-4 pb-4 border-b border-gray-200">
                        <div>
                            <h1 class="text-3xl font-bold text-tracker-gray mb-2">${companyName}</h1>
                            <p class="text-gray-600">Tracker Business Discovery Report</p>
                        </div>
                        <div class="text-right">
                            <div class="tracker-badge">
                                <i class="fas fa-chart-line mr-2"></i>
                                Fit Score: ${this.trackerFitScore}%
                            </div>
                            <p class="text-sm text-gray-500 mt-2">${assessmentDate}</p>
                        </div>
                    </div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <div class="tracker-highlight">
                        <h3 class="font-semibold text-tracker-gray mb-2">Business Type</h3>
                        <p class="text-sm">${this.responses.businessType || 'Not specified'}</p>
                    </div>
                    <div class="tracker-highlight">
                        <h3 class="font-semibold text-tracker-gray mb-2">Monthly Volume</h3>
                        <p class="text-sm">${this.responses.monthlyVolume || 'Not specified'}</p>
                    </div>
                    <div class="tracker-highlight">
                        <h3 class="font-semibold text-tracker-gray mb-2">Qualification Status</h3>
                        <span class="qualification-${this.qualificationStatus.replace('_', '-')}">${this.getQualificationLabel()}</span>
                    </div>
                </div>

                ${this.buildPainPointsSection()}
                ${this.buildRecommendationsSection()}
                ${this.buildWorkflowScoresSection()}
                ${this.buildNextStepsSection()}
            </div>
        `;
    }

    buildPainPointsSection() {
        if (this.painPoints.length === 0) return '';
        
        return `
            <div class="mb-8">
                <h2 class="text-2xl font-semibold text-tracker-gray mb-4 flex items-center">
                    <i class="fas fa-exclamation-triangle text-tracker-red mr-3"></i>
                    Identified Workflow Challenges
                </h2>
                <div class="space-y-4">
                    ${this.painPoints.map(point => `
                        <div class="border-l-4 border-tracker-red bg-red-50 p-4 rounded-r-lg">
                            <div class="flex justify-between items-start mb-2">
                                <h4 class="font-semibold text-gray-800">${point.category}</h4>
                                <span class="px-2 py-1 bg-tracker-red text-white text-xs rounded-full">${point.severity.toUpperCase()}</span>
                            </div>
                            <p class="text-gray-700 mb-2">${point.issue}</p>
                            <p class="text-sm text-tracker-blue font-medium">
                                <i class="fas fa-arrow-right mr-2"></i>
                                Tracker Solution: ${point.trackerSolution}
                            </p>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    buildRecommendationsSection() {
        if (this.recommendations.length === 0) return '';
        
        return `
            <div class="mb-8">
                <h2 class="text-2xl font-semibold text-tracker-gray mb-4 flex items-center">
                    <i class="fas fa-lightbulb text-tracker-green mr-3"></i>
                    Tracker Implementation Recommendations
                </h2>
                <div class="space-y-4">
                    ${this.recommendations.map(rec => `
                        <div class="border-l-4 border-tracker-green bg-green-50 p-4 rounded-r-lg">
                            <div class="flex justify-between items-start mb-2">
                                <h4 class="font-semibold text-gray-800">${rec.title}</h4>
                                <span class="px-2 py-1 bg-tracker-green text-white text-xs rounded-full">${rec.priority.toUpperCase()}</span>
                            </div>
                            <p class="text-gray-700 mb-3">${rec.description}</p>
                            <div class="grid grid-cols-1 md:grid-cols-3 gap-2">
                                ${rec.benefits.map(benefit => `
                                    <div class="flex items-center text-sm text-gray-600">
                                        <i class="fas fa-check text-tracker-green mr-2"></i>
                                        ${benefit}
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    buildWorkflowScoresSection() {
        return `
            <div class="mb-8">
                <h2 class="text-2xl font-semibold text-tracker-gray mb-4 flex items-center">
                    <i class="fas fa-chart-bar text-tracker-blue mr-3"></i>
                    Workflow Assessment Breakdown
                </h2>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    ${Object.entries(this.workflowScores).map(([category, score]) => `
                        <div class="bg-gray-50 p-4 rounded-lg">
                            <div class="flex justify-between items-center mb-2">
                                <span class="font-medium text-gray-700">${this.getCategoryDisplayName(category)}</span>
                                <span class="font-bold text-tracker-blue">${score}%</span>
                            </div>
                            <div class="bg-gray-200 rounded-full h-3">
                                <div class="bg-tracker-blue h-3 rounded-full transition-all duration-300" style="width: ${score}%"></div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    buildNextStepsSection() {
        const nextSteps = this.getNextSteps();
        
        return `
            <div class="mb-8">
                <h2 class="text-2xl font-semibold text-tracker-gray mb-4 flex items-center">
                    <i class="fas fa-road text-tracker-orange mr-3"></i>
                    Recommended Next Steps
                </h2>
                <div class="space-y-3">
                    ${nextSteps.map((step, index) => `
                        <div class="flex items-start">
                            <div class="flex-shrink-0 w-8 h-8 bg-tracker-blue text-white rounded-full flex items-center justify-center text-sm font-bold mr-3">
                                ${index + 1}
                            </div>
                            <div>
                                <h4 class="font-medium text-gray-800">${step.title}</h4>
                                <p class="text-sm text-gray-600">${step.description}</p>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
    }

    getQualificationLabel() {
        switch (this.qualificationStatus) {
            case 'high_fit': return 'Excellent Fit';
            case 'medium_fit': return 'Good Fit';
            case 'low_fit': return 'Potential Fit';
            default: return 'Needs Assessment';
        }
    }

    getCategoryDisplayName(category) {
        const names = {
            business: 'Business Information',
            orders: 'Order Management',
            inventory: 'Inventory Control',
            production: 'Production Workflow',
            invoicing: 'Invoicing & Billing',
            integration: 'System Integration'
        };
        return names[category] || category;
    }

    getNextSteps() {
        const steps = [];
        
        if (this.qualificationStatus === 'high_fit') {
            steps.push({
                title: 'Schedule Tracker Demo',
                description: 'Book a personalized demonstration to see how Tracker addresses your specific workflow challenges.'
            });
            steps.push({
                title: 'Pilot Program Assessment',
                description: 'Evaluate a 30-day pilot implementation to measure immediate impact on your operations.'
            });
        } else if (this.qualificationStatus === 'medium_fit') {
            steps.push({
                title: 'Consultation Call',
                description: 'Discuss your workflow requirements with a Tracker specialist to explore implementation options.'
            });
            steps.push({
                title: 'ROI Analysis',
                description: 'Complete a detailed cost-benefit analysis for your specific business case.'
            });
        } else {
            steps.push({
                title: 'Workflow Review',
                description: 'Consider addressing current workflow inefficiencies before evaluating software solutions.'
            });
            steps.push({
                title: 'Growth Planning',
                description: 'Develop a business growth plan that includes future technology requirements.'
            });
        }
        
        steps.push({
            title: 'Follow-up Contact',
            description: 'Our team will reach out within 24 hours to discuss your assessment results and next steps.'
        });
        
        return steps;
    }

    async saveAssessment() {
        if (!this.responses.companyName) {
            alert('Please enter a business name before saving.');
            return;
        }
        
        if (!this.responses.contactName) {
            alert('Please enter a contact name before saving.');
            return;
        }
        
        if (!this.responses.contactEmail) {
            alert('Please enter a contact email before saving.');
            return;
        }

        const button = document.getElementById('saveAssessment');
        button.classList.add('loading');
        button.textContent = 'Saving...';

        try {
            const success = await this.autoSaveAssessment();
            
            if (success) {
                alert('Assessment saved successfully! Our team will review your results and contact you soon.');
                button.classList.add('success-state');
                localStorage.removeItem('tracker_assessment_draft'); // Clear draft after successful save
                setTimeout(() => {
                    button.classList.remove('success-state');
                }, 2000);
            } else {
                throw new Error('Failed to save assessment');
            }
        } catch (error) {
            console.error('Error saving assessment:', error);
            alert('Error saving assessment. Please try again.');
            button.classList.add('error-state');
            setTimeout(() => {
                button.classList.remove('error-state');
            }, 3000);
        } finally {
            button.classList.remove('loading');
            button.textContent = 'Save Assessment';
        }
    }

    async contactTrackerTeam() {
        // Validate that assessment has minimum required information
        if (!this.responses.companyName) {
            alert('Please enter a business name before contacting us.');
            return;
        }

        // Auto-save assessment data before contacting
        await this.autoSaveAssessment();

        // Prepare email content
        const companyName = this.responses.companyName || 'Company Name Not Provided';
        const contactName = this.responses.contactName || 'Contact Name Not Provided';
        const contactEmail = this.responses.contactEmail || 'Email Not Provided';
        const contactPhone = this.responses.contactPhone || 'Phone Not Provided';
        const assessmentDate = new Date().toLocaleDateString('en-US');

        // Build email subject
        const subject = encodeURIComponent(`Tracker Discovery Assessment - ${companyName} (${this.getQualificationLabel()})`);

        // Build email body with assessment summary
        const emailBody = encodeURIComponent(`Dear Tracker Team,

I have completed the Business Discovery Assessment and would like to discuss implementing Tracker for our garment decoration business.

BUSINESS INFORMATION:
Company: ${companyName}
Contact: ${contactName}
Email: ${contactEmail}
Phone: ${contactPhone}
Business Type: ${this.responses.businessType || 'Not specified'}
Monthly Volume: ${this.responses.monthlyVolume || 'Not specified'}
Assessment Date: ${assessmentDate}

TRACKER FIT ASSESSMENT:
Overall Fit Score: ${this.trackerFitScore}%
Qualification Status: ${this.getQualificationLabel()}
Priority Level: ${this.getPriorityLevel().toUpperCase()}

KEY WORKFLOW CHALLENGES:
${this.painPoints.length > 0 ? this.painPoints.map(p => `• ${p.issue}`).join('\n') : '• See full assessment for details'}

I'm interested in learning more about how Tracker can help optimize our workflow and would appreciate scheduling a consultation to discuss implementation.

Please contact me at your earliest convenience.

Best regards,
${contactName}
${companyName}

---
This inquiry was generated by the Tracker Business Discovery Assessment Tool.`);

        // Create mailto link
        const mailtoLink = `mailto:sales@trackmybusiness.com?subject=${subject}&body=${emailBody}`;

        // Open user's email client
        try {
            window.location.href = mailtoLink;
        } catch (error) {
            // Fallback for some browsers
            window.open(mailtoLink, '_blank');
        }
    }
}

// Initialize the assessment tool when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    window.trackerAssessment = new TrackerAssessmentTool();
});