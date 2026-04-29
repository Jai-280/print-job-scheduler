// API Base URL
const API_BASE = '';

// State management
let updateInterval = null;

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
});

function initializeApp() {
    // Load initial data
    loadQueue();
    loadStatus();
    loadHistory();
    
    // Set up event listeners
    setupEventListeners();
    
    // Start auto-refresh
    startAutoRefresh();
}

function setupEventListeners() {
    // Add job form
    const addJobForm = document.getElementById('add-job-form');
    addJobForm.addEventListener('submit', handleAddJob);
    
    // Process next job button
    const processBtn = document.getElementById('process-btn');
    processBtn.addEventListener('click', handleProcessJob);
    
    // Clear queue button
    const clearBtn = document.getElementById('clear-btn');
    clearBtn.addEventListener('click', handleClearQueue);
}

// API Functions
async function fetchAPI(endpoint, options = {}) {
    try {
        const response = await fetch(`${API_BASE}${endpoint}`, {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Request failed');
        }
        
        return await response.json();
    } catch (error) {
        console.error('API Error:', error);
        showToast(error.message, 'error');
        throw error;
    }
}

// Load queue and display jobs
async function loadQueue() {
    try {
        const data = await fetchAPI('/api/jobs');
        displayQueue(data.jobs);
        updateQueueBadge(data.queue_size);
        updateButtonStates(data.queue_size);
    } catch (error) {
        console.error('Failed to load queue:', error);
    }
}

// Load status and update statistics
async function loadStatus() {
    try {
        const status = await fetchAPI('/api/queue/status');
        updateStatistics(status);
    } catch (error) {
        console.error('Failed to load status:', error);
    }
}

// Display queue visualization
function displayQueue(jobs) {
    const queueLine = document.getElementById('queue-line');
    const queueEmpty = document.getElementById('queue-empty');
    
    if (jobs.length === 0) {
        queueLine.innerHTML = '';
        queueLine.appendChild(queueEmpty);
        queueEmpty.style.display = 'block';
        return;
    }
    
    queueEmpty.style.display = 'none';
    
    // Animate queue updates
    const existingCards = queueLine.querySelectorAll('.job-card');
    const existingIds = Array.from(existingCards).map(card => card.dataset.jobId);
    const newIds = jobs.map(job => job.job_id);
    
    // Remove cards that are no longer in queue
    existingCards.forEach(card => {
        if (!newIds.includes(card.dataset.jobId)) {
            card.style.animation = 'slideOut 0.3s ease-out';
            setTimeout(() => card.remove(), 300);
        }
    });
    
    // Add new cards with animation
    jobs.forEach((job, index) => {
        const existingCard = queueLine.querySelector(`[data-job-id="${job.job_id}"]`);
        if (!existingCard) {
            const jobCard = createJobCard(job, index === 0);
            jobCard.style.opacity = '0';
            jobCard.style.transform = 'translateX(-20px)';
            queueLine.appendChild(jobCard);
            // Animate in
            setTimeout(() => {
                jobCard.style.transition = 'all 0.3s ease-out';
                jobCard.style.opacity = '1';
                jobCard.style.transform = 'translateX(0)';
            }, 50);
        } else {
            // Update existing card if it's the next job
            if (index === 0) {
                existingCard.querySelector('.job-details').innerHTML = `
                    <div class="job-pages">
                        <span>📄</span>
                        <span>${job.pages} page${job.pages !== 1 ? 's' : ''}</span>
                    </div>
                    <div class="job-time">${new Date(job.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</div>
                    <div style="color: var(--warning-color); font-weight: 600; margin-top: 5px;">⏭️ Next</div>
                `;
            }
        }
    });
}

// Create job card element
function createJobCard(job, isNext) {
    const card = document.createElement('div');
    card.className = `job-card ${job.status === 'printing' ? 'processing' : ''}`;
    card.dataset.jobId = job.job_id;
    
    const time = new Date(job.timestamp);
    const timeStr = time.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
    
    card.innerHTML = `
        <div class="job-header">
            <div class="job-name">${escapeHtml(job.document_name)}</div>
            <button class="job-cancel" onclick="handleCancelJob('${job.job_id}')" title="Cancel job">
                ✕
            </button>
        </div>
        <div class="job-details">
            <div class="job-pages">
                <span>📄</span>
                <span>${job.pages} page${job.pages !== 1 ? 's' : ''}</span>
            </div>
            <div class="job-time">${timeStr}</div>
            ${isNext ? '<div style="color: var(--warning-color); font-weight: 600; margin-top: 5px;">⏭️ Next</div>' : ''}
        </div>
    `;
    
    return card;
}

// Handle add job
async function handleAddJob(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const documentName = formData.get('document_name');
    const pages = parseInt(formData.get('pages'));
    
    if (!documentName || !pages || pages <= 0) {
        showToast('Please fill in all fields correctly', 'error');
        return;
    }
    
    showLoading(true);
    
    try {
        await fetchAPI('/api/jobs', {
            method: 'POST',
            body: JSON.stringify({
                document_name: documentName,
                pages: pages
            })
        });
        
        showToast('Job added to queue successfully!', 'success');
        e.target.reset();
        await loadQueue();
        await loadStatus();
        
        // Animate stat cards
        animateStatUpdate('queue-size');
    } catch (error) {
        // Error already shown in fetchAPI
    } finally {
        showLoading(false);
    }
}

// Handle process next job
async function handleProcessJob() {
    if (confirm('Process the next job in the queue?')) {
        showLoading(true);
        
        try {
            const result = await fetchAPI('/api/jobs/process', {
                method: 'POST'
            });
            
            showToast(`Processing: ${result.job.document_name}`, 'success');
            
            // Update printer status with animation
            updatePrinterStatus('Printing...', result.job);
            simulatePrinting(result.job);
            
            // Reload queue and status after simulation
            setTimeout(async () => {
                await loadQueue();
                await loadStatus();
                await loadHistory();
                updatePrinterStatus('Ready');
            }, result.job.pages * 200 + 1000); // Simulate based on pages
            
        } catch (error) {
            // Error already shown
        } finally {
            showLoading(false);
        }
    }
}

// Simulate printing process
function simulatePrinting(job) {
    const printerDisplay = document.querySelector('.printer-display');
    const printerIcon = document.querySelector('.printer-icon-large');
    
    // Add printing animation
    printerDisplay.style.animation = 'printPulse 0.5s infinite';
    printerIcon.textContent = '🖨️💨';
    
    // Create progress indicator
    const progressBar = document.createElement('div');
    progressBar.className = 'print-progress';
    progressBar.innerHTML = `
        <div class="progress-bar">
            <div class="progress-fill" style="width: 0%"></div>
        </div>
        <div class="progress-text">Printing ${job.document_name}...</div>
    `;
    printerDisplay.appendChild(progressBar);
    
    // Animate progress
    let progress = 0;
    const interval = setInterval(() => {
        progress += 100 / (job.pages * 2);
        if (progress >= 100) {
            progress = 100;
            clearInterval(interval);
            setTimeout(() => {
                progressBar.remove();
                printerDisplay.style.animation = '';
                printerIcon.textContent = '🖨️';
            }, 500);
        }
        progressBar.querySelector('.progress-fill').style.width = progress + '%';
    }, 200);
}

// Handle cancel job
async function handleCancelJob(jobId) {
    if (confirm('Cancel this print job?')) {
        try {
            await fetchAPI(`/api/jobs/${jobId}`, {
                method: 'DELETE'
            });
            
            showToast('Job cancelled successfully', 'success');
            await loadQueue();
            await loadStatus();
        } catch (error) {
            // Error already shown
        }
    }
}

// Handle clear queue
async function handleClearQueue() {
    if (confirm('Clear all jobs from the queue? This action cannot be undone.')) {
        showLoading(true);
        
        try {
            await fetchAPI('/api/jobs/clear', {
                method: 'DELETE'
            });
            
            showToast('Queue cleared successfully', 'success');
            await loadQueue();
            await loadStatus();
        } catch (error) {
            // Error already shown
        } finally {
            showLoading(false);
        }
    }
}

// Update statistics
function updateStatistics(status) {
    updateStatValue('queue-size', status.queue_size);
    updateStatValue('processed-count', status.processed_count);
    updateStatValue('total-pages', status.total_pages);
    updateStatValue('avg-pages', status.average_pages);
}

// Update stat value with animation
function updateStatValue(id, value) {
    const element = document.getElementById(id);
    const oldValue = parseInt(element.textContent) || 0;
    const newValue = typeof value === 'number' ? value : parseFloat(value) || 0;
    
    if (oldValue !== newValue) {
        element.style.transform = 'scale(1.2)';
        element.style.color = 'var(--success-color)';
        setTimeout(() => {
            element.textContent = value;
            element.style.transform = 'scale(1)';
            element.style.color = '';
        }, 150);
    } else {
        element.textContent = value;
    }
}

// Animate stat card update
function animateStatUpdate(statId) {
    const statCard = document.getElementById(statId).closest('.stat-card');
    if (statCard) {
        statCard.style.animation = 'statPulse 0.5s ease-out';
        setTimeout(() => {
            statCard.style.animation = '';
        }, 500);
    }
}

// Update queue badge
function updateQueueBadge(size) {
    document.getElementById('queue-badge').textContent = size;
}

// Update button states
function updateButtonStates(queueSize) {
    const processBtn = document.getElementById('process-btn');
    const clearBtn = document.getElementById('clear-btn');
    
    processBtn.disabled = queueSize === 0;
    clearBtn.disabled = queueSize === 0;
}

// Update printer status
function updatePrinterStatus(status, job = null) {
    const statusElement = document.getElementById('printer-status');
    statusElement.textContent = status;
    
    if (job) {
        // Could add more visual feedback here
    }
}

// Show/hide loading overlay
function showLoading(show) {
    const overlay = document.getElementById('loading-overlay');
    if (show) {
        overlay.classList.add('show');
    } else {
        overlay.classList.remove('show');
    }
}

// Show toast notification
function showToast(message, type = 'success') {
    const toast = document.getElementById('toast');
    const toastMessage = document.getElementById('toast-message');
    
    toastMessage.textContent = message;
    toast.className = `toast ${type}`;
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Start auto-refresh
function startAutoRefresh() {
    updateInterval = setInterval(() => {
        loadQueue();
        loadStatus();
    }, 3000); // Refresh every 3 seconds
}

// Stop auto-refresh (if needed)
function stopAutoRefresh() {
    if (updateInterval) {
        clearInterval(updateInterval);
        updateInterval = null;
    }
}

// Load job history
async function loadHistory() {
    try {
        const data = await fetchAPI('/api/jobs/history');
        displayHistory(data.history);
    } catch (error) {
        console.error('Failed to load history:', error);
    }
}

// Display job history
function displayHistory(history) {
    const historyContainer = document.getElementById('history-container');
    
    if (history.length === 0) {
        historyContainer.innerHTML = '<p class="no-history">No jobs processed yet.</p>';
        return;
    }
    
    historyContainer.innerHTML = '';
    
    history.reverse().forEach(job => {
        const historyItem = document.createElement('div');
        historyItem.className = 'history-item';
        
        const time = new Date(job.timestamp);
        const timeStr = time.toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        
        historyItem.innerHTML = `
            <div class="history-item-info">
                <div class="history-item-name">${escapeHtml(job.document_name)}</div>
                <div class="history-item-details">
                    ${job.pages} page${job.pages !== 1 ? 's' : ''} • ${timeStr}
                </div>
            </div>
            <div class="history-item-status">
                <span class="status-badge completed">✓ Completed</span>
            </div>
        `;
        
        historyContainer.appendChild(historyItem);
    });
}

// Utility: Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

