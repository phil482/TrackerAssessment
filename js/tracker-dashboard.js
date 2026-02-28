// Tracker Assessment Dashboard - Management Interface

class TrackerDashboard {
    constructor() {
        this.assessments = [];
        this.filteredAssessments = [];
        this.currentPage = 1;
        this.pageSize = 25;
        this.sortField = 'assessment_date';
        this.sortDirection = 'desc';
        this.selectedAssessments = new Set();
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadAssessments();
    }

    setupEventListeners() {
        // Search and filtering
        document.getElementById('searchInput').addEventListener('input', (e) => {
            this.filterAssessments();
        });

        ['qualificationFilter', 'businessTypeFilter', 'priorityFilter'].forEach(filterId => {
            document.getElementById(filterId).addEventListener('change', () => {
                this.filterAssessments();
            });
        });

        document.getElementById('clearFilters').addEventListener('click', () => {
            this.clearFilters();
        });

        // Table sorting
        document.querySelectorAll('[data-sort]').forEach(header => {
            header.addEventListener('click', (e) => {
                const field = e.target.closest('[data-sort]').dataset.sort;
                this.sortAssessments(field);
            });
        });

        // Pagination
        document.getElementById('pageSize').addEventListener('change', (e) => {
            this.pageSize = parseInt(e.target.value);
            this.currentPage = 1;
            this.renderTable();
        });

        document.getElementById('prevPage').addEventListener('click', () => {
            if (this.currentPage > 1) {
                this.currentPage--;
                this.renderTable();
            }
        });

        document.getElementById('nextPage').addEventListener('click', () => {
            const totalPages = Math.ceil(this.filteredAssessments.length / this.pageSize);
            if (this.currentPage < totalPages) {
                this.currentPage++;
                this.renderTable();
            }
        });

        // Selection
        document.getElementById('selectAll').addEventListener('change', (e) => {
            this.toggleSelectAll(e.target.checked);
        });

        // Actions
        document.getElementById('exportSelected').addEventListener('click', () => {
            this.exportSelectedAssessments();
        });

        document.getElementById('bulkActions').addEventListener('click', () => {
            this.showBulkActionsMenu();
        });

        // Modal
        document.getElementById('closeAssessmentModal').addEventListener('click', () => {
            this.closeAssessmentModal();
        });

        // Auto-refresh every 5 minutes
        setInterval(() => {
            this.loadAssessments();
        }, 5 * 60 * 1000);
    }

    async loadAssessments() {
        try {
            const response = await fetch('tables/tracker_assessments');
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const data = await response.json();
            this.assessments = data.data || [];
            this.filterAssessments();
            this.updateSummaryCards();
        } catch (error) {
            console.error('Error loading assessments:', error);
            this.showError('Failed to load assessments. Please refresh the page.');
        }
    }

    filterAssessments() {
        const searchTerm = document.getElementById('searchInput').value.toLowerCase();
        const qualificationFilter = document.getElementById('qualificationFilter').value;
        const businessTypeFilter = document.getElementById('businessTypeFilter').value;
        const priorityFilter = document.getElementById('priorityFilter').value;

        this.filteredAssessments = this.assessments.filter(assessment => {
            // Search filter
            const searchMatch = !searchTerm || 
                assessment.company_name?.toLowerCase().includes(searchTerm) ||
                assessment.contact_name?.toLowerCase().includes(searchTerm) ||
                assessment.business_type?.toLowerCase().includes(searchTerm) ||
                assessment.contact_email?.toLowerCase().includes(searchTerm);

            // Status filter
            const statusMatch = !qualificationFilter || assessment.qualification_status === qualificationFilter;

            // Business type filter
            const typeMatch = !businessTypeFilter || assessment.business_type === businessTypeFilter;

            // Priority filter
            const priorityMatch = !priorityFilter || assessment.priority_level === priorityFilter;

            return searchMatch && statusMatch && typeMatch && priorityMatch;
        });

        this.currentPage = 1;
        this.renderTable();
    }

    sortAssessments(field) {
        if (this.sortField === field) {
            this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
        } else {
            this.sortField = field;
            this.sortDirection = 'desc';
        }

        this.filteredAssessments.sort((a, b) => {
            let aVal = a[field] || '';
            let bVal = b[field] || '';

            // Handle different data types
            if (field === 'assessment_date') {
                aVal = new Date(aVal);
                bVal = new Date(bVal);
            } else if (field === 'tracker_fit_score') {
                aVal = parseFloat(aVal) || 0;
                bVal = parseFloat(bVal) || 0;
            } else {
                aVal = aVal.toString().toLowerCase();
                bVal = bVal.toString().toLowerCase();
            }

            if (aVal < bVal) return this.sortDirection === 'asc' ? -1 : 1;
            if (aVal > bVal) return this.sortDirection === 'asc' ? 1 : -1;
            return 0;
        });

        this.updateSortIcons();
        this.renderTable();
    }

    updateSortIcons() {
        // Reset all sort icons
        document.querySelectorAll('[data-sort] i').forEach(icon => {
            icon.className = 'fas fa-sort ml-1';
        });

        // Set active sort icon
        const activeHeader = document.querySelector(`[data-sort="${this.sortField}"] i`);
        if (activeHeader) {
            activeHeader.className = `fas fa-sort-${this.sortDirection === 'asc' ? 'up' : 'down'} ml-1`;
        }
    }

    renderTable() {
        const tableBody = document.getElementById('assessmentTableBody');
        const startIndex = (this.currentPage - 1) * this.pageSize;
        const endIndex = startIndex + this.pageSize;
        const pageAssessments = this.filteredAssessments.slice(startIndex, endIndex);

        if (pageAssessments.length === 0) {
            tableBody.innerHTML = `
                <tr>
                    <td colspan="9" class="px-6 py-8 text-center text-gray-500">
                        <i class="fas fa-inbox text-4xl mb-4"></i>
                        <p>No assessments found matching your criteria.</p>
                    </td>
                </tr>
            `;
        } else {
            tableBody.innerHTML = pageAssessments.map(assessment => `
                <tr class="hover:bg-gray-50 ${this.selectedAssessments.has(assessment.id) ? 'bg-blue-50' : ''}">
                    <td class="px-6 py-4 whitespace-nowrap">
                        <input type="checkbox" class="assessment-checkbox rounded border-gray-300" 
                               value="${assessment.id}" ${this.selectedAssessments.has(assessment.id) ? 'checked' : ''}>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap">
                        <div class="font-medium text-gray-900">${assessment.company_name || 'N/A'}</div>
                        <div class="text-sm text-gray-500">${this.formatVolume(assessment.monthly_volume)} orders/month</div>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap">
                        <div class="font-medium text-gray-900">${assessment.contact_name || 'N/A'}</div>
                        <div class="text-sm text-gray-500">${assessment.contact_email || 'N/A'}</div>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap">
                        <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${this.getBusinessTypeClass(assessment.business_type)}">
                            ${this.formatBusinessType(assessment.business_type)}
                        </span>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap">
                        <div class="flex items-center">
                            <div class="w-12 h-12 rounded-full flex items-center justify-center text-sm font-bold ${this.getFitScoreClass(assessment.tracker_fit_score)}">
                                ${assessment.tracker_fit_score || 0}%
                            </div>
                        </div>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap">
                        <span class="qualification-${(assessment.qualification_status || 'not-qualified').replace('_', '-')}">
                            ${this.formatQualificationStatus(assessment.qualification_status)}
                        </span>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap">
                        <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${this.getPriorityClass(assessment.priority_level)}">
                            <i class="fas fa-flag mr-1"></i>
                            ${this.formatPriority(assessment.priority_level)}
                        </span>
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        ${this.formatDate(assessment.assessment_date)}
                    </td>
                    <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                        <button onclick="dashboard.viewAssessment('${assessment.id}')" 
                                class="text-tracker-blue hover:text-tracker-navy">
                            <i class="fas fa-eye"></i> View
                        </button>
                        <button onclick="dashboard.exportAssessment('${assessment.id}')" 
                                class="text-tracker-green hover:text-green-700">
                            <i class="fas fa-download"></i> Export
                        </button>
                        <button onclick="dashboard.contactProspect('${assessment.id}')" 
                                class="text-tracker-orange hover:text-yellow-600">
                            <i class="fas fa-envelope"></i> Contact
                        </button>
                    </td>
                </tr>
            `).join('');

            // Add event listeners for checkboxes
            document.querySelectorAll('.assessment-checkbox').forEach(checkbox => {
                checkbox.addEventListener('change', (e) => {
                    if (e.target.checked) {
                        this.selectedAssessments.add(e.target.value);
                    } else {
                        this.selectedAssessments.delete(e.target.value);
                    }
                    this.updateSelectionUI();
                });
            });
        }

        this.updatePagination();
    }

    updateSummaryCards() {
        const total = this.assessments.length;
        const highFit = this.assessments.filter(a => a.qualification_status === 'high_fit').length;
        const averageFit = total > 0 ? 
            Math.round(this.assessments.reduce((sum, a) => sum + (parseFloat(a.tracker_fit_score) || 0), 0) / total) : 0;
        
        // This week count
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
        const thisWeek = this.assessments.filter(a => new Date(a.assessment_date) > oneWeekAgo).length;
        
        const urgent = this.assessments.filter(a => a.priority_level === 'urgent').length;

        document.getElementById('totalAssessments').textContent = total;
        document.getElementById('highFitCount').textContent = highFit;
        document.getElementById('averageFitScore').textContent = `${averageFit}%`;
        document.getElementById('thisWeekCount').textContent = thisWeek;
        document.getElementById('urgentCount').textContent = urgent;
    }

    updatePagination() {
        const totalPages = Math.ceil(this.filteredAssessments.length / this.pageSize);
        const startItem = (this.currentPage - 1) * this.pageSize + 1;
        const endItem = Math.min(this.currentPage * this.pageSize, this.filteredAssessments.length);

        document.getElementById('pageInfo').textContent = 
            `${startItem}-${endItem} of ${this.filteredAssessments.length} assessments`;

        document.getElementById('prevPage').disabled = this.currentPage <= 1;
        document.getElementById('nextPage').disabled = this.currentPage >= totalPages;
    }

    // Utility methods for formatting
    formatBusinessType(type) {
        const types = {
            'embroidery': 'Embroidery',
            'screenprinting': 'Screen Printing',
            'dtf': 'DTF',
            'mixed_services': 'Multi-Service',
            'vinyl': 'Vinyl',
            'sublimation': 'Sublimation',
            'other': 'Other'
        };
        return types[type] || type || 'N/A';
    }

    getBusinessTypeClass(type) {
        const classes = {
            'embroidery': 'bg-green-100 text-green-800',
            'screenprinting': 'bg-blue-100 text-blue-800',
            'dtf': 'bg-purple-100 text-purple-800',
            'mixed_services': 'bg-yellow-100 text-yellow-800',
            'vinyl': 'bg-pink-100 text-pink-800',
            'sublimation': 'bg-indigo-100 text-indigo-800',
            'other': 'bg-gray-100 text-gray-800'
        };
        return classes[type] || 'bg-gray-100 text-gray-800';
    }

    getFitScoreClass(score) {
        score = parseFloat(score) || 0;
        if (score >= 80) return 'bg-green-100 text-green-800';
        if (score >= 60) return 'bg-blue-100 text-blue-800';
        if (score >= 40) return 'bg-yellow-100 text-yellow-800';
        return 'bg-red-100 text-red-800';
    }

    formatQualificationStatus(status) {
        const statuses = {
            'high_fit': 'High Fit',
            'medium_fit': 'Medium Fit',
            'low_fit': 'Low Fit',
            'not_qualified': 'Not Qualified'
        };
        return statuses[status] || 'Unknown';
    }

    getPriorityClass(priority) {
        const classes = {
            'urgent': 'bg-red-100 text-red-800',
            'high': 'bg-orange-100 text-orange-800',
            'medium': 'bg-yellow-100 text-yellow-800',
            'low': 'bg-gray-100 text-gray-800'
        };
        return classes[priority] || 'bg-gray-100 text-gray-800';
    }

    formatPriority(priority) {
        return priority ? priority.charAt(0).toUpperCase() + priority.slice(1) : 'Low';
    }

    formatDate(dateString) {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        });
    }

    formatVolume(volume) {
        if (typeof volume === 'number') {
            if (volume < 100) return `~${volume}`;
            return `${Math.round(volume / 100) * 100}+`;
        }
        return volume || 'N/A';
    }

    // Action methods
    async viewAssessment(assessmentId) {
        try {
            const response = await fetch(`tables/tracker_assessments/${assessmentId}`);
            if (!response.ok) throw new Error('Failed to fetch assessment');
            
            const assessment = await response.json();
            this.showAssessmentModal(assessment);
        } catch (error) {
            console.error('Error loading assessment:', error);
            this.showError('Failed to load assessment details.');
        }
    }

    showAssessmentModal(assessment) {
        const modal = document.getElementById('assessmentModal');
        const content = document.getElementById('assessmentModalContent');
        
        // Parse JSON fields
        let responses = {};
        let painPoints = [];
        let recommendations = [];
        let workflowScores = {};
        
        try {
            responses = JSON.parse(assessment.responses || '{}');
            painPoints = JSON.parse(assessment.pain_points || '[]');
            recommendations = JSON.parse(assessment.recommendations || '[]');
            workflowScores = JSON.parse(assessment.workflow_scores || '{}');
        } catch (error) {
            console.error('Error parsing assessment data:', error);
        }

        content.innerHTML = `
            <div class="assessment-details">
                <!-- Header Section -->
                <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <div class="tracker-highlight">
                        <h3 class="font-semibold text-tracker-gray mb-2">Business Information</h3>
                        <p class="text-sm"><strong>Company:</strong> ${assessment.company_name}</p>
                        <p class="text-sm"><strong>Contact:</strong> ${assessment.contact_name}</p>
                        <p class="text-sm"><strong>Email:</strong> ${assessment.contact_email}</p>
                        <p class="text-sm"><strong>Phone:</strong> ${assessment.contact_phone || 'N/A'}</p>
                        <p class="text-sm"><strong>Type:</strong> ${this.formatBusinessType(assessment.business_type)}</p>
                    </div>
                    
                    <div class="tracker-highlight">
                        <h3 class="font-semibold text-tracker-gray mb-2">Assessment Results</h3>
                        <p class="text-sm"><strong>Fit Score:</strong> ${assessment.tracker_fit_score}%</p>
                        <p class="text-sm"><strong>Status:</strong> ${this.formatQualificationStatus(assessment.qualification_status)}</p>
                        <p class="text-sm"><strong>Priority:</strong> ${this.formatPriority(assessment.priority_level)}</p>
                        <p class="text-sm"><strong>Date:</strong> ${this.formatDate(assessment.assessment_date)}</p>
                    </div>
                    
                    <div class="tracker-highlight">
                        <h3 class="font-semibold text-tracker-gray mb-2">Business Metrics</h3>
                        <p class="text-sm"><strong>Volume:</strong> ${this.formatVolume(assessment.monthly_volume)} orders/month</p>
                        <p class="text-sm"><strong>Employees:</strong> ${assessment.employee_count || 'N/A'}</p>
                        <p class="text-sm"><strong>Order Tracking:</strong> ${responses.orderTracking || 'N/A'}</p>
                        <p class="text-sm"><strong>Inventory Method:</strong> ${responses.inventoryMethod || 'N/A'}</p>
                    </div>
                </div>

                <!-- Pain Points -->
                ${painPoints.length > 0 ? `
                    <div class="mb-8">
                        <h3 class="text-lg font-semibold text-tracker-gray mb-4 flex items-center">
                            <i class="fas fa-exclamation-triangle text-tracker-red mr-2"></i>
                            Identified Challenges
                        </h3>
                        <div class="space-y-3">
                            ${painPoints.map(point => `
                                <div class="border-l-4 border-tracker-red bg-red-50 p-3 rounded-r">
                                    <p class="font-medium">${point.category}: ${point.issue}</p>
                                    <p class="text-sm text-tracker-blue mt-1">
                                        <i class="fas fa-arrow-right mr-1"></i>
                                        ${point.trackerSolution}
                                    </p>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}

                <!-- Recommendations -->
                ${recommendations.length > 0 ? `
                    <div class="mb-8">
                        <h3 class="text-lg font-semibold text-tracker-gray mb-4 flex items-center">
                            <i class="fas fa-lightbulb text-tracker-green mr-2"></i>
                            Recommendations
                        </h3>
                        <div class="space-y-3">
                            ${recommendations.map(rec => `
                                <div class="border-l-4 border-tracker-green bg-green-50 p-3 rounded-r">
                                    <p class="font-medium">${rec.title}</p>
                                    <p class="text-sm mt-1">${rec.description}</p>
                                    ${rec.benefits ? `
                                        <ul class="text-sm mt-2 space-y-1">
                                            ${rec.benefits.map(benefit => `
                                                <li class="flex items-center text-gray-600">
                                                    <i class="fas fa-check text-tracker-green mr-2"></i>
                                                    ${benefit}
                                                </li>
                                            `).join('')}
                                        </ul>
                                    ` : ''}
                                </div>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}

                <!-- Action Buttons -->
                <div class="flex gap-4 pt-6 border-t">
                    <button onclick="dashboard.contactProspect('${assessment.id}')" 
                            class="px-6 py-3 bg-tracker-blue text-white rounded-md hover:bg-tracker-navy transition-colors">
                        <i class="fas fa-envelope mr-2"></i>
                        Contact Prospect
                    </button>
                    <button onclick="dashboard.exportAssessment('${assessment.id}')" 
                            class="px-6 py-3 bg-tracker-green text-white rounded-md hover:bg-green-700 transition-colors">
                        <i class="fas fa-download mr-2"></i>
                        Export Report
                    </button>
                    <button onclick="dashboard.addFollowUpNote('${assessment.id}')" 
                            class="px-6 py-3 bg-tracker-orange text-white rounded-md hover:bg-yellow-600 transition-colors">
                        <i class="fas fa-note-sticky mr-2"></i>
                        Add Follow-up Note
                    </button>
                </div>
            </div>
        `;

        modal.classList.remove('hidden');
        modal.classList.add('flex');
    }

    closeAssessmentModal() {
        document.getElementById('assessmentModal').classList.add('hidden');
        document.getElementById('assessmentModal').classList.remove('flex');
    }

    async exportAssessment(assessmentId) {
        try {
            const response = await fetch(`tables/tracker_assessments/${assessmentId}`);
            if (!response.ok) throw new Error('Failed to fetch assessment');
            
            const assessment = await response.json();
            
            // Create and download JSON file
            const dataStr = JSON.stringify(assessment, null, 2);
            const dataBlob = new Blob([dataStr], {type: 'application/json'});
            
            const link = document.createElement('a');
            link.href = URL.createObjectURL(dataBlob);
            link.download = `tracker_assessment_${assessment.company_name?.replace(/\s+/g, '_') || 'unknown'}_${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        } catch (error) {
            console.error('Error exporting assessment:', error);
            this.showError('Failed to export assessment.');
        }
    }

    contactProspect(assessmentId) {
        const assessment = this.assessments.find(a => a.id === assessmentId);
        if (!assessment) return;

        const subject = encodeURIComponent(`Follow-up: Tracker Discovery Assessment - ${assessment.company_name}`);
        const body = encodeURIComponent(`Dear ${assessment.contact_name},

Thank you for completing our Tracker Business Discovery Assessment. Based on your responses, we've identified several opportunities where Tracker could help optimize your garment decoration workflow.

Assessment Summary:
- Tracker Fit Score: ${assessment.tracker_fit_score}%
- Qualification Status: ${this.formatQualificationStatus(assessment.qualification_status)}
- Priority Level: ${this.formatPriority(assessment.priority_level)}

I'd like to schedule a brief call to discuss your assessment results and show you how Tracker can address your specific workflow challenges.

When would be a good time for a 20-minute consultation call this week?

Best regards,
Tracker Sales Team

---
This follow-up was initiated from the Tracker Assessment Dashboard.`);

        const mailtoLink = `mailto:${assessment.contact_email}?subject=${subject}&body=${body}`;
        window.location.href = mailtoLink;
    }

    // Additional utility methods
    clearFilters() {
        document.getElementById('searchInput').value = '';
        document.getElementById('qualificationFilter').value = '';
        document.getElementById('businessTypeFilter').value = '';
        document.getElementById('priorityFilter').value = '';
        this.filterAssessments();
    }

    toggleSelectAll(checked) {
        const checkboxes = document.querySelectorAll('.assessment-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.checked = checked;
            if (checked) {
                this.selectedAssessments.add(checkbox.value);
            } else {
                this.selectedAssessments.delete(checkbox.value);
            }
        });
        this.updateSelectionUI();
    }

    updateSelectionUI() {
        const exportButton = document.getElementById('exportSelected');
        exportButton.disabled = this.selectedAssessments.size === 0;
        
        const selectAllCheckbox = document.getElementById('selectAll');
        const checkboxes = document.querySelectorAll('.assessment-checkbox');
        const checkedBoxes = document.querySelectorAll('.assessment-checkbox:checked');
        
        selectAllCheckbox.indeterminate = checkedBoxes.length > 0 && checkedBoxes.length < checkboxes.length;
        selectAllCheckbox.checked = checkboxes.length > 0 && checkedBoxes.length === checkboxes.length;
    }

    showError(message) {
        // Simple error display - could be enhanced with a proper notification system
        alert(message);
    }

    exportSelectedAssessments() {
        if (this.selectedAssessments.size === 0) return;

        const selectedData = this.assessments.filter(a => this.selectedAssessments.has(a.id));
        const dataStr = JSON.stringify(selectedData, null, 2);
        const dataBlob = new Blob([dataStr], {type: 'application/json'});
        
        const link = document.createElement('a');
        link.href = URL.createObjectURL(dataBlob);
        link.download = `tracker_assessments_bulk_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    showBulkActionsMenu() {
        // Simple implementation - could be enhanced with a proper menu
        const actions = [
            'Export Selected',
            'Mark as Contacted',
            'Set Priority Level',
            'Add Bulk Notes'
        ];
        
        const action = prompt(`Available bulk actions:\n${actions.map((a, i) => `${i + 1}. ${a}`).join('\n')}\n\nEnter action number:`);
        
        if (action === '1') {
            this.exportSelectedAssessments();
        } else if (action) {
            alert('This bulk action is not yet implemented.');
        }
    }
}

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    window.dashboard = new TrackerDashboard();
});