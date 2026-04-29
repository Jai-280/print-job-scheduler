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
    loadParking();
    loadStatus();
    loadHistory();
    
    // Set up event listeners
    setupEventListeners();
    
    // Start auto-refresh
    startAutoRefresh();
}

function setupEventListeners() {
    // Park vehicle form
    const parkForm = document.getElementById('park-vehicle-form');
    parkForm.addEventListener('submit', handleParkVehicle);
    
    // Exit vehicle button
    const exitBtn = document.getElementById('exit-btn');
    exitBtn.addEventListener('click', handleExitVehicle);
    
    // Clear parking button
    const clearBtn = document.getElementById('clear-btn');
    clearBtn.addEventListener('click', handleClearParking);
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

// Load parking queue and display vehicles
async function loadParking() {
    try {
        const data = await fetchAPI('/api/vehicles');
        displayParking(data.vehicles);
        updateQueueBadge(data.queue_size);
        updateButtonStates(data.queue_size);
    } catch (error) {
        console.error('Failed to load parking:', error);
    }
}

// Load status and update statistics
async function loadStatus() {
    try {
        const status = await fetchAPI('/api/parking/status');
        updateStatistics(status);
    } catch (error) {
        console.error('Failed to load status:', error);
    }
}

// Display parking queue visualization
function displayParking(vehicles) {
    const parkingLot = document.getElementById('parking-lot');
    const parkingEmpty = document.getElementById('parking-empty');
    
    if (vehicles.length === 0) {
        parkingLot.innerHTML = '';
        parkingLot.appendChild(parkingEmpty);
        parkingEmpty.style.display = 'block';
        return;
    }
    
    parkingEmpty.style.display = 'none';
    
    // Animate parking updates
    const existingCards = parkingLot.querySelectorAll('.vehicle-card');
    const existingIds = Array.from(existingCards).map(card => card.dataset.vehicleId);
    const newIds = vehicles.map(v => v.vehicle_id);
    
    // Remove cards that are no longer in parking
    existingCards.forEach(card => {
        if (!newIds.includes(card.dataset.vehicleId)) {
            card.style.animation = 'slideOut 0.3s ease-out';
            setTimeout(() => card.remove(), 300);
        }
    });
    
    // Add new cards with animation
    vehicles.forEach((vehicle, index) => {
        const existingCard = parkingLot.querySelector(`[data-vehicle-id="${vehicle.vehicle_id}"]`);
        if (!existingCard) {
            const vehicleCard = createVehicleCard(vehicle, index === 0);
            vehicleCard.style.opacity = '0';
            vehicleCard.style.transform = 'translateX(-20px)';
            parkingLot.appendChild(vehicleCard);
            // Animate in
            setTimeout(() => {
                vehicleCard.style.transition = 'all 0.3s ease-out';
                vehicleCard.style.opacity = '1';
                vehicleCard.style.transform = 'translateX(0)';
            }, 50);
        } else {
            // Update existing card if it's next to exit
            if (index === 0) {
                existingCard.classList.add('next-exit');
            } else {
                existingCard.classList.remove('next-exit');
            }
        }
    });
}

// Create vehicle card element
function createVehicleCard(vehicle, isNext) {
    const card = document.createElement('div');
    card.className = `vehicle-card ${isNext ? 'next-exit' : ''}`;
    card.dataset.vehicleId = vehicle.vehicle_id;
    
    const entryTime = new Date(vehicle.entry_time);
    const timeStr = entryTime.toLocaleTimeString('en-US', { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
    const dateStr = entryTime.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
    
    const vehicleTypeIcons = {
        'Car': '🚗',
        'Motorcycle': '🏍️',
        'SUV': '🚙',
        'Truck': '🚚',
        'Van': '🚐'
    };
    
    card.innerHTML = `
        <div class="vehicle-header">
            <div class="vehicle-plate">${escapeHtml(vehicle.license_plate)}</div>
            <button class="vehicle-remove" onclick="handleRemoveVehicle('${vehicle.license_plate}')" title="Remove vehicle">
                ✕
            </button>
        </div>
        <div class="vehicle-details">
            <div class="vehicle-type">
                <span>${vehicleTypeIcons[vehicle.vehicle_type] || '🚗'}</span>
                <span>${escapeHtml(vehicle.vehicle_type)}</span>
            </div>
            ${vehicle.owner_name ? `<div style="font-weight: 600;">👤 ${escapeHtml(vehicle.owner_name)}</div>` : ''}
            <div class="vehicle-time">⏰ ${timeStr}</div>
            <div class="vehicle-date">📅 ${dateStr}</div>
            ${isNext ? '<div style="color: var(--warning-color); font-weight: 600; margin-top: 5px;">⏭️ Next to Exit</div>' : ''}
        </div>
    `;
    
    return card;
}

// Handle park vehicle
async function handleParkVehicle(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const licensePlate = formData.get('license_plate').trim().toUpperCase();
    const vehicleType = formData.get('vehicle_type');
    const ownerName = formData.get('owner_name').trim();
    
    if (!licensePlate) {
        showToast('Please enter a license plate number', 'error');
        return;
    }
    
    showLoading(true);
    
    try {
        const result = await fetchAPI('/api/vehicles', {
            method: 'POST',
            body: JSON.stringify({
                license_plate: licensePlate,
                vehicle_type: vehicleType,
                owner_name: ownerName
            })
        });
        
        showToast(`Vehicle ${licensePlate} parked successfully! Position: ${result.position}`, 'success');
        e.target.reset();
        await loadParking();
        await loadStatus();
        animateStatUpdate('parked-count');
    } catch (error) {
        // Error already shown in fetchAPI
    } finally {
        showLoading(false);
    }
}

// Handle exit vehicle (FIFO)
async function handleExitVehicle() {
    if (confirm('Exit the first vehicle that entered (FIFO)?')) {
        showLoading(true);
        
        try {
            const result = await fetchAPI('/api/vehicles/exit', {
                method: 'POST'
            });
            
            const vehicle = result.vehicle;
            const duration = vehicle.parking_duration || 0;
            const hours = Math.floor(duration / 60);
            const minutes = duration % 60;
            const durationStr = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
            
            showToast(`Vehicle ${vehicle.license_plate} exited. Duration: ${durationStr}`, 'success');
            
            // Update gate status
            updateGateStatus('Exiting...', vehicle);
            
            // Reload after delay
            setTimeout(async () => {
                await loadParking();
                await loadStatus();
                await loadHistory();
                updateGateStatus('Ready');
            }, 2000);
            
        } catch (error) {
            // Error already shown
        } finally {
            showLoading(false);
        }
    }
}

// Handle remove vehicle
async function handleRemoveVehicle(licensePlate) {
    if (confirm(`Remove vehicle ${licensePlate} from parking?`)) {
        try {
            await fetchAPI(`/api/vehicles/${licensePlate}`, {
                method: 'DELETE'
            });
            
            showToast(`Vehicle ${licensePlate} removed successfully`, 'success');
            await loadParking();
            await loadStatus();
            await loadHistory();
        } catch (error) {
            // Error already shown
        }
    }
}

// Handle clear parking
async function handleClearParking() {
    if (confirm('Clear all vehicles from parking? This action cannot be undone.')) {
        showLoading(true);
        
        try {
            await fetchAPI('/api/vehicles/clear', {
                method: 'DELETE'
            });
            
            showToast('Parking cleared successfully', 'success');
            await loadParking();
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
    updateStatValue('parked-count', status.parked_count);
    updateStatValue('available-spots', status.available_spots);
    updateStatValue('total-served', status.total_served);
    updateStatValue('utilization', status.utilization_percent + '%');
}

// Update stat value with animation
function updateStatValue(id, value) {
    const element = document.getElementById(id);
    const oldValue = element.textContent;
    
    if (oldValue !== String(value)) {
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

// Update queue badge
function updateQueueBadge(size) {
    document.getElementById('queue-badge').textContent = size;
}

// Update button states
function updateButtonStates(parkedCount) {
    const exitBtn = document.getElementById('exit-btn');
    const clearBtn = document.getElementById('clear-btn');
    
    exitBtn.disabled = parkedCount === 0;
    clearBtn.disabled = parkedCount === 0;
}

// Update gate status
function updateGateStatus(status, vehicle = null) {
    const statusElement = document.getElementById('gate-status');
    statusElement.textContent = status;
    
    if (vehicle) {
        // Could add more visual feedback here
    }
}

// Load vehicle history
async function loadHistory() {
    try {
        const data = await fetchAPI('/api/vehicles/history');
        displayHistory(data.history);
    } catch (error) {
        console.error('Failed to load history:', error);
    }
}

// Display vehicle history
function displayHistory(history) {
    const historyContainer = document.getElementById('history-container');
    
    if (history.length === 0) {
        historyContainer.innerHTML = '<p class="no-history">No vehicles have exited yet.</p>';
        return;
    }
    
    historyContainer.innerHTML = '';
    
    history.reverse().forEach(vehicle => {
        const historyItem = document.createElement('div');
        historyItem.className = 'history-item';
        
        const entryTime = new Date(vehicle.entry_time);
        const exitTime = vehicle.exit_time ? new Date(vehicle.exit_time) : null;
        const duration = vehicle.parking_duration || 0;
        const hours = Math.floor(duration / 60);
        const minutes = duration % 60;
        const durationStr = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
        
        const timeStr = entryTime.toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
        const dateStr = entryTime.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric'
        });
        
        historyItem.innerHTML = `
            <div class="history-item-info">
                <div class="history-item-plate">${escapeHtml(vehicle.license_plate)}</div>
                <div class="history-item-details">
                    ${vehicle.vehicle_type} • Parked: ${dateStr} ${timeStr} • Duration: ${durationStr}
                </div>
            </div>
            <div class="history-item-status">
                <span class="status-badge completed">✓ Exited</span>
            </div>
        `;
        
        historyContainer.appendChild(historyItem);
    });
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
        loadParking();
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

// Utility: Escape HTML to prevent XSS
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

