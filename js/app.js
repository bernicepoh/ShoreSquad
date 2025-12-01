/**
 * ShoreSquad - Main Application JavaScript
 * Features: Maps, Weather, Crew Management, Social Features
 * Performance: Lazy loading, event delegation, throttling
 */

// ========================================
// 1. UTILITY FUNCTIONS
// ========================================

/**
 * Throttle function to limit function execution
 * Prevents excessive DOM updates and API calls
 */
function throttle(func, limit) {
    let inThrottle;
    return function (...args) {
        if (!inThrottle) {
            func.apply(this, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

/**
 * Debounce function for delayed execution
 * Waits for user to finish typing/interacting
 */
function debounce(func, delay) {
    let timeoutId;
    return function (...args) {
        clearTimeout(timeoutId);
        timeoutId = setTimeout(() => func.apply(this, args), delay);
    };
}

/**
 * Get DOM element safely
 */
function getElement(selector) {
    return document.querySelector(selector);
}

/**
 * Get all DOM elements matching selector
 */
function getElements(selector) {
    return document.querySelectorAll(selector);
}

/**
 * Create DOM element with options
 */
function createElement(tag, options = {}) {
    const el = document.createElement(tag);
    if (options.text) el.textContent = options.text;
    if (options.html) el.innerHTML = options.html;
    if (options.className) el.className = options.className;
    if (options.id) el.id = options.id;
    if (options.attributes) {
        Object.entries(options.attributes).forEach(([key, value]) => {
            el.setAttribute(key, value);
        });
    }
    return el;
}

/**
 * Performance: Use requestAnimationFrame for smooth animations
 */
function animateValue(element, start, end, duration) {
    let startTimestamp = null;
    
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        element.textContent = Math.floor(start + (end - start) * progress);
        if (progress < 1) {
            requestAnimationFrame(step);
        }
    };
    
    requestAnimationFrame(step);
}

// ========================================
// 2. MOBILE NAVIGATION
// ========================================

class MobileNav {
    constructor() {
        this.menuToggle = getElement('#menu-toggle');
        this.navMenu = getElement('#nav-menu');
        this.isOpen = false;
        
        if (this.menuToggle) {
            this.menuToggle.addEventListener('click', () => this.toggle());
            // Close menu when clicking on a link
            getElements('#nav-menu a').forEach(link => {
                link.addEventListener('click', () => this.close());
            });
        }
    }
    
    toggle() {
        this.isOpen ? this.close() : this.open();
    }
    
    open() {
        this.isOpen = true;
        this.navMenu.classList.add('active');
        this.menuToggle.setAttribute('aria-expanded', 'true');
    }
    
    close() {
        this.isOpen = false;
        this.navMenu.classList.remove('active');
        this.menuToggle.setAttribute('aria-expanded', 'false');
    }
}

// ========================================
// 3. CREW MANAGEMENT
// ========================================

class CrewManager {
    constructor() {
        this.crews = this.loadCrews();
        this.form = getElement('#crew-form');
        this.crewsList = getElement('#crews-list');
        
        if (this.form) {
            this.form.addEventListener('submit', (e) => this.handleAddCrew(e));
        }
        
        this.renderCrews();
    }
    
    /**
     * Create a new crew
     */
    handleAddCrew(e) {
        e.preventDefault();
        
        const nameInput = getElement('#crew-name');
        const descInput = getElement('#crew-description');
        
        const crew = {
            id: Date.now(),
            name: nameInput.value.trim(),
            description: descInput.value.trim(),
            members: 1,
            created: new Date().toLocaleDateString(),
        };
        
        if (crew.name && crew.description) {
            this.crews.push(crew);
            this.saveCrews();
            this.renderCrews();
            this.form.reset();
            
            // Show success feedback
            this.showNotification('Crew created successfully! 🎉', 'success');
        }
    }
    
    /**
     * Render all crews in the list
     */
    renderCrews() {
        this.crewsList.innerHTML = '';
        
        if (this.crews.length === 0) {
            this.crewsList.innerHTML = '<p class="placeholder">No crews yet. Create one to get started!</p>';
            return;
        }
        
        this.crews.forEach(crew => {
            const crewElement = createElement('div', {
                className: 'crew-item',
                html: `
                    <h4>${this.escapeHtml(crew.name)}</h4>
                    <p>${this.escapeHtml(crew.description)}</p>
                    <small style="color: var(--neutral-600);">👥 ${crew.members} member(s) • Created ${crew.created}</small>
                `
            });
            this.crewsList.appendChild(crewElement);
        });
    }
    
    /**
     * Load crews from localStorage
     */
    loadCrews() {
        const stored = localStorage.getItem('shoresquad_crews');
        return stored ? JSON.parse(stored) : [];
    }
    
    /**
     * Save crews to localStorage
     */
    saveCrews() {
        localStorage.setItem('shoresquad_crews', JSON.stringify(this.crews));
    }
    
    /**
     * Show notification message
     */
    showNotification(message, type = 'info') {
        const notification = createElement('div', {
            className: `notification notification-${type}`,
            text: message
        });
        
        document.body.appendChild(notification);
        
        // Auto-remove after 3 seconds
        setTimeout(() => notification.remove(), 3000);
    }
    
    /**
     * Prevent XSS attacks
     */
    escapeHtml(text) {
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return text.replace(/[&<>"']/g, m => map[m]);
    }
}

// ========================================
// 4. WEATHER MANAGEMENT
// ========================================

class WeatherManager {
    constructor() {
        this.weatherDisplay = getElement('#weather-display');
        this.locateBtn = getElement('#locate-btn');
        
        if (this.locateBtn) {
            this.locateBtn.addEventListener('click', () => this.getLocation());
        }
        
        // Auto-attempt to get location on page load
        this.attemptLocationAccess();
    }
    
    /**
     * Get user location using Geolocation API
     */
    getLocation() {
        if (!navigator.geolocation) {
            this.showError('Geolocation is not supported by your browser');
            return;
        }
        
        this.locateBtn.disabled = true;
        this.locateBtn.textContent = '📍 Finding location...';
        
        navigator.geolocation.getCurrentPosition(
            (position) => this.handleLocationSuccess(position),
            (error) => this.handleLocationError(error),
            { timeout: 10000 }
        );
    }
    
    /**
     * Handle successful location retrieval
     */
    handleLocationSuccess(position) {
        const { latitude, longitude } = position.coords;
        this.getWeather(latitude, longitude);
        this.locateBtn.disabled = false;
        this.locateBtn.textContent = '📍 Find Me';
    }
    
    /**
     * Handle location error
     */
    handleLocationError(error) {
        this.locateBtn.disabled = false;
        this.locateBtn.textContent = '📍 Find Me';
        this.showError(`Location error: ${error.message}`);
    }
    
    /**
     * Auto-attempt location on page load
     */
    attemptLocationAccess() {
        if (navigator.geolocation && localStorage.getItem('location_permission') === 'granted') {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    this.getWeather(latitude, longitude);
                },
                () => { /* Silent fail - user can click button */ },
                { timeout: 5000 }
            );
        }
    }
    
    /**
     * Fetch weather data (using mock data for demo)
     */
    getWeather(lat, lon) {
        // Mock weather data - In production, use real API like OpenWeatherMap
        const mockWeather = {
            temperature: Math.round(Math.random() * 10 + 20),
            condition: ['Sunny', 'Partly Cloudy', 'Cloudy', 'Windy'][Math.floor(Math.random() * 4)],
            windSpeed: Math.round(Math.random() * 15 + 5),
            waveHeight: Math.round(Math.random() * 4 + 1),
            uvIndex: Math.round(Math.random() * 8 + 2),
            location: `Beach (${lat.toFixed(2)}, ${lon.toFixed(2)})`
        };
        
        this.displayWeather(mockWeather);
        localStorage.setItem('location_permission', 'granted');
    }
    
    /**
     * Display weather information
     */
    displayWeather(weather) {
        this.weatherDisplay.innerHTML = `
            <div class="weather-item">
                <div class="weather-stat">
                    <label>Temperature</label>
                    <value>${weather.temperature}°C</value>
                </div>
                <div class="weather-stat">
                    <label>Condition</label>
                    <value>${weather.condition}</value>
                </div>
                <div class="weather-stat">
                    <label>Wind Speed</label>
                    <value>${weather.windSpeed} km/h</value>
                </div>
                <div class="weather-stat">
                    <label>Wave Height</label>
                    <value>${weather.waveHeight}ft</value>
                </div>
                <div class="weather-stat">
                    <label>UV Index</label>
                    <value>${weather.uvIndex}</value>
                </div>
                <div class="weather-stat">
                    <label>Location</label>
                    <value style="font-size: 0.875rem;">${weather.location}</value>
                </div>
            </div>
        `;
    }
    
    /**
     * Show error message
     */
    showError(message) {
        this.weatherDisplay.innerHTML = `
            <p class="placeholder" style="color: var(--warning);">⚠️ ${message}</p>
        `;
    }
}

// ========================================
// 5. MAP MANAGEMENT
// ========================================

class MapManager {
    constructor() {
        this.mapContainer = getElement('#map');
        this.createEventBtn = getElement('#create-event-btn');
        this.events = this.loadEvents();
        
        if (this.createEventBtn) {
            this.createEventBtn.addEventListener('click', () => this.createEvent());
        }
        
        this.renderMap();
    }
    
    /**
     * Initialize and render map (mock implementation)
     */
    renderMap() {
        // In production, integrate with Leaflet.js or Google Maps API
        const html = `
            <div style="padding: 20px; text-align: center;">
                <h3>Interactive Beach Cleanup Map</h3>
                <p style="color: var(--neutral-600); margin: 20px 0;">
                    📍 ${this.events.length} cleanup events nearby
                </p>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px;">
                    ${this.events.map((event, idx) => `
                        <div style="padding: 10px; background: var(--accent-light); border-radius: 8px;">
                            <strong>${event.name}</strong>
                            <p style="font-size: 0.875rem; color: var(--neutral-600); margin: 5px 0;">
                                ${event.date}
                            </p>
                            <small style="color: var(--primary);">👥 ${event.attendees}</small>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
        this.mapContainer.innerHTML = html;
    }
    
    /**
     * Create a new cleanup event
     */
    createEvent() {
        const eventName = prompt('Enter cleanup event name (e.g., "Sunset Beach Cleanup"):');
        if (!eventName) return;
        
        const event = {
            id: Date.now(),
            name: eventName,
            date: new Date().toLocaleDateString(),
            attendees: Math.floor(Math.random() * 20 + 5),
            latitude: Math.random() * 180 - 90,
            longitude: Math.random() * 360 - 180
        };
        
        this.events.push(event);
        this.saveEvents();
        this.renderMap();
    }
    
    /**
     * Load events from localStorage
     */
    loadEvents() {
        const stored = localStorage.getItem('shoresquad_events');
        return stored ? JSON.parse(stored) : [
            { id: 1, name: 'Coastal Cleanup', date: '12/15/2024', attendees: 12, latitude: -33.8688, longitude: 151.2093 },
            { id: 2, name: 'Ocean Warriors', date: '12/20/2024', attendees: 8, latitude: -34.0195, longitude: 151.1953 }
        ];
    }
    
    /**
     * Save events to localStorage
     */
    saveEvents() {
        localStorage.setItem('shoresquad_events', JSON.stringify(this.events));
    }
}

// ========================================
// 6. ANALYTICS & PERFORMANCE
// ========================================

class Analytics {
    constructor() {
        this.trackPageView();
        this.trackInteractions();
        this.monitorPerformance();
    }
    
    /**
     * Track page view
     */
    trackPageView() {
        if (typeof console !== 'undefined') {
            console.log(`📊 ShoreSquad page loaded at ${new Date().toISOString()}`);
        }
    }
    
    /**
     * Track user interactions using event delegation
     */
    trackInteractions() {
        document.addEventListener('click', (e) => {
            if (e.target.matches('.btn')) {
                const label = e.target.textContent.trim();
                if (typeof console !== 'undefined') {
                    console.log(`🖱️ Button clicked: ${label}`);
                }
            }
        });
    }
    
    /**
     * Monitor performance metrics
     */
    monitorPerformance() {
        if (window.performance && performance.timing) {
            window.addEventListener('load', () => {
                const loadTime = performance.timing.loadEventEnd - performance.timing.navigationStart;
                if (typeof console !== 'undefined') {
                    console.log(`⏱️ Page load time: ${loadTime}ms`);
                }
            });
        }
    }
}

// ========================================
// 7. LAZY LOADING & IMAGE OPTIMIZATION
// ========================================

class LazyLoader {
    constructor() {
        this.initLazyLoading();
    }
    
    /**
     * Initialize Intersection Observer for lazy loading
     */
    initLazyLoading() {
        if ('IntersectionObserver' in window) {
            const imageObserver = new IntersectionObserver((entries, observer) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        const img = entry.target;
                        img.src = img.dataset.src;
                        img.classList.add('loaded');
                        observer.unobserve(img);
                    }
                });
            });
            
            getElements('img[data-src]').forEach(img => imageObserver.observe(img));
        }
    }
}

// ========================================
// 8. ACCESSIBILITY FEATURES
// ========================================

class AccessibilityManager {
    constructor() {
        this.setupKeyboardNavigation();
        this.announceUpdates();
    }
    
    /**
     * Setup keyboard navigation
     */
    setupKeyboardNavigation() {
        document.addEventListener('keydown', (e) => {
            // Escape to close mobile menu
            if (e.key === 'Escape') {
                const mobileNav = document.querySelector('.mobile-nav');
                if (mobileNav && mobileNav.classList.contains('active')) {
                    mobileNav.classList.remove('active');
                }
            }
        });
    }
    
    /**
     * Announce dynamic content updates to screen readers
     */
    announceUpdates() {
        const ariaLive = document.querySelector('[aria-live]');
        if (ariaLive) {
            const observer = new MutationObserver(() => {
                // Content has been updated - screen readers will announce
            });
            
            observer.observe(ariaLive, {
                childList: true,
                characterData: true,
                subtree: true
            });
        }
    }
}

// ========================================
// 9. SERVICE WORKER REGISTRATION (Optional PWA)
// ========================================

function registerServiceWorker() {
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js').catch(err => {
            // Service worker registration failed - app still works
            if (typeof console !== 'undefined') {
                console.log('Service Worker registration optional:', err);
            }
        });
    }
}

// ========================================
// 10. INITIALIZATION
// ========================================

document.addEventListener('DOMContentLoaded', () => {
    // Initialize all components
    new MobileNav();
    new CrewManager();
    new WeatherManager();
    new MapManager();
    new Analytics();
    new LazyLoader();
    new AccessibilityManager();
    
    // Optional: Register service worker for offline support
    // registerServiceWorker();
    
    console.log('🌊 ShoreSquad initialized successfully!');
});

// ========================================
// 11. EXPORT FOR TESTING
// ========================================

// Uncomment for testing in Node.js environment
// if (typeof module !== 'undefined' && module.exports) {
//     module.exports = { throttle, debounce, CrewManager, WeatherManager, MapManager };
// }
