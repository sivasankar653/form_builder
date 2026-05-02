/**
 * Form Builder - Core Module
 * Handles initialization, state management, and global variables
 */

// Global state variables
let elementCounter = 0;
let selectedElement = null;
let formElements = {};

/**
 * Clipboard for copy/paste functionality
 * Stores a deep copy of an element's data
 * @type {Object|null}
 */
let elementClipboard = null;
let formSections = {
    1: {
        title: "Section 1",
        elements: []
    }
};
let currentSectionId = 1;
let sectionCounter = 1;

/**
 * Cached jQuery selectors for frequently accessed DOM elements
 * Initialized after DOM is ready to improve performance
 * @type {Object}
 */
const $cache = {
    _initialized: false,
    
    /**
     * Initializes all cached selectors - call once after DOM ready
     */
    init: function() {
        if (this._initialized) return;
        
        // Properties panel elements
        this.$noSelection = $('#no-selection');
        this.$elementProperties = $('#element-properties');
        this.$noConditionsSelection = $('#no-conditions-selection');
        this.$elementConditions = $('#element-conditions');
        this.$noValidationSelection = $('#no-validation-selection');
        this.$elementValidation = $('#element-validation');
        
        // Form builder areas
        this.$formSectionsTabs = $('#form-sections-tabs');
        this.$formSectionsContent = $('#form-sections-content');
        this.$previewContainer = $('#preview-container');
        
        // Toolbar buttons
        this.$undoAction = $('#undo-action');
        this.$redoAction = $('#redo-action');
        
        // Panels
        this.$propertiesPanel = $('.properties-panel');
        this.$elementsPanel = $('.elements-panel');
        this.$builderArea = $('.builder-area');
        
        this._initialized = true;
        console.log('jQuery selector cache initialized');
    },
    
    /**
     * Refreshes a specific cached selector (use after dynamic content changes)
     * @param {string} key - The cache key to refresh
     * @param {string} selector - The jQuery selector string
     */
    refresh: function(key, selector) {
        this[key] = $(selector);
    }
};

/**
 * Creates a debounced version of a function that delays execution
 * @param {Function} func - The function to debounce
 * @param {number} wait - The delay in milliseconds
 * @returns {Function} Debounced function
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func.apply(this, args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * Performs the actual search filtering on element items
 * @param {string} searchTerm - The search term to filter by
 */
function performElementSearch(searchTerm) {
    searchTerm = searchTerm.toLowerCase();
    
    // Handle empty search
    if (searchTerm === '') {
        // Show all elements
        document.querySelectorAll('.element-item').forEach(function(item) {
            item.style.display = '';
            item.classList.remove('search-hidden');
        });
        
        // Reset to first tab
        var firstTab = document.querySelector('#basic-tab');
        if (firstTab && typeof bootstrap !== 'undefined') {
            var tab = new bootstrap.Tab(firstTab);
            tab.show();
        }
        return;
    }
    
    // Track which tabs have matches
    var tabsWithMatches = {
        'basic-elements': false,
        'advanced-elements': false,
        'layout-elements': false
    };
    
    var matchCount = 0;
    
    // Search across all tabs
    document.querySelectorAll('.element-item').forEach(function(item) {
        var name = item.querySelector('.element-name').textContent.toLowerCase();
        var hint = item.querySelector('.element-hint').textContent.toLowerCase();
        
        if (name.includes(searchTerm) || hint.includes(searchTerm)) {
            item.style.display = '';
            item.classList.remove('search-hidden');
            matchCount++;
            
            // Find which tab pane this element belongs to
            var tabPane = item.closest('.tab-pane');
            if (tabPane) {
                tabsWithMatches[tabPane.id] = true;
            }
        } else {
            item.style.display = 'none';
            item.classList.add('search-hidden');
        }
    });
    
    console.log('Search matches:', matchCount, 'Tabs with matches:', tabsWithMatches);
    
    // Switch to first tab with matches
    if (matchCount > 0 && typeof bootstrap !== 'undefined') {
        var tabToShow = null;
        
        if (tabsWithMatches['basic-elements']) {
            tabToShow = document.querySelector('#basic-tab');
        } else if (tabsWithMatches['advanced-elements']) {
            tabToShow = document.querySelector('#advanced-tab');
        } else if (tabsWithMatches['layout-elements']) {
            tabToShow = document.querySelector('#layout-tab');
        }
        
        if (tabToShow) {
            var tab = new bootstrap.Tab(tabToShow);
            tab.show();
        }
    }
}

// Create debounced search function (150ms delay for responsive feel)
var debouncedSearch = debounce(performElementSearch, 150);

// Initialize Bootstrap components as soon as they're loaded
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM fully loaded - initializing components');
    
    // Initialize all tabs directly
    var tabElements = document.querySelectorAll('[data-bs-toggle="tab"]');
    console.log('Found tab elements:', tabElements.length);
    
    // Initialize elements search functionality
    var searchInput = document.getElementById('elements-search');
    var clearButton = document.getElementById('clear-search');
    
    if (searchInput) {
        console.log('Setting up debounced search handler');
        searchInput.addEventListener('input', function() {
            debouncedSearch(this.value);
        });
    }
    
    if (clearButton) {
        console.log('Setting up clear button handler');
        clearButton.addEventListener('click', function() {
            if (searchInput) {
                searchInput.value = '';
                // Immediate clear, no debounce needed
                performElementSearch('');
            }
        });
    }
    
    // Re-apply search filter when tabs are switched
    document.querySelectorAll('.element-category-tabs .nav-link').forEach(function(tabLink) {
        tabLink.addEventListener('shown.bs.tab', function(e) {
            var searchInput = document.getElementById('elements-search');
            if (searchInput && searchInput.value) {
                var searchTerm = searchInput.value.toLowerCase();
                var targetPane = document.querySelector(e.target.getAttribute('data-bs-target'));
                
                if (targetPane) {
                    targetPane.querySelectorAll('.element-item').forEach(function(item) {
                        var name = item.querySelector('.element-name').textContent.toLowerCase();
                        var hint = item.querySelector('.element-hint').textContent.toLowerCase();
                        
                        if (name.includes(searchTerm) || hint.includes(searchTerm)) {
                            item.style.display = '';
                            item.classList.remove('search-hidden');
                        } else {
                            item.style.display = 'none';
                            item.classList.add('search-hidden');
                        }
                    });
                }
            }
        });
    });
});

// Main initialization
$(document).ready(function() {
    // Initialize jQuery selector cache
    $cache.init();
    
    // Add dynamic styles
    const styleElement = document.createElement('style');
    styleElement.textContent = `
        .canvas-element .element-header {
            cursor: grab;
            padding: 8px;
            background-color: #f8f9fa;
            border-bottom: 1px solid #dee2e6;
            margin: -15px -15px 15px -15px;
            border-radius: 5px 5px 0 0;
        }
        .ui-state-highlight {
            background-color: #fcf8e3 !important;
            border: 2px dashed #ffc107 !important;
            height: 80px;
            margin-bottom: 10px;
            display: flex;
            justify-content: center;
            align-items: center;
            position: relative;
        }
        .ui-state-highlight:after {
            content: "Drop here";
            color: #856404;
            font-weight: bold;
            background-color: rgba(255, 193, 7, 0.2);
            padding: 5px 15px;
            border-radius: 4px;
        }
        .being-dragged {
            z-index: 1000;
            opacity: 0.8;
        }
        .canvas-element .element-header:active {
            cursor: grabbing;
        }
        
        /* Restore the border around the entire section */
        .droppable-hover {
            background-color: rgba(232, 244, 255, 0.4) !important;
            border: 2px dashed #0d6efd !important;
            position: relative;
            transition: all 0.3s ease;
            border-radius: 5px;
        }
        
        /* Element insertion indicator */
        .element-insert-indicator {
            height: 60px;
            margin: 10px 0;
            background-color: #fcf8e3;
            border: 2px dashed #ffc107;
            border-radius: 5px;
            display: flex;
            justify-content: center;
            align-items: center;
            color: #856404;
            font-weight: bold;
        }
        
        /* Empty section message */
        .drop-zone-message {
            text-align: center;
            padding: 30px 20px;
            color: #6c757d;
            background-color: #f8f9fa;
            border: 2px dashed #dee2e6;
            border-radius: 5px;
            margin: 10px 0;
            transition: all 0.3s ease;
        }
        
        .droppable-active .drop-zone-message {
            border-color: #0d6efd;
            background-color: rgba(232, 244, 255, 0.5);
        }
        
        /* Form section highlighting */
        .form-section {
            transition: all 0.3s ease;
            min-height: 100px;
            padding: 10px;
        }
        
        .form-section.droppable-active {
            background-color: rgba(232, 244, 255, 0.2);
            border-radius: 5px;
        }
    `;
    document.head.appendChild(styleElement);
    
    // Initialize drag-drop and event handlers
    try {
        initializeDragDrop();
        initTabsElementHandlers();
    } catch (e) {
        console.error("Error initializing:", e);
    }
    
    // Event handlers
    attachEventHandlers();
    
    // Initialize history with current state
    saveToHistory();
});

// Initialize tabs for elements panel using Bootstrap's built-in functionality
function initTabsElementHandlers() {
    // Look for any tabs that need to be initialized
    console.log('Setting up tabs handlers for elements panel');
    
    // Make sure we're using Bootstrap's Tab component
    try {
        // Create new tab instances for all nav links
        $('.element-category-tabs .nav-link').each(function() {
            new bootstrap.Tab(this);
        });
        
        // Handle tab clicks
        $('.element-category-tabs .nav-link').on('click', function(e) {
            e.preventDefault();
            $(this).tab('show');
        });
        console.log('Bootstrap tabs initialized');
    } catch(err) {
        console.error('Error initializing Bootstrap tabs:', err);
    }
    
    // Make sure the first tab is active
    setTimeout(function() {
        if ($('.element-category-tabs .nav-link.active').length === 0) {
            $('.element-category-tabs .nav-link').first().tab('show');
        }
    }, 100);
}

/**
 * Gets the default label text for a form element based on its type
 * @param {string} type - The element type (input, textarea, select, checkbox, radio, header, paragraph, divider, rating, signature, calculation)
 * @returns {string} The default label text for the element
 */
function getDefaultLabelByType(type) {
    switch(type) {
        case 'input': return 'Text Field';
        case 'textarea': return 'Text Area';
        case 'select': return 'Dropdown';
        case 'checkbox': return 'Checkbox Group';
        case 'radio': return 'Radio Group';
        case 'header': return 'Section Header';
        case 'paragraph': return 'Paragraph';
        case 'divider': return 'Divider';
        case 'rating': return 'Rating';
        case 'signature': return 'Signature';
        case 'calculation': return 'Calculation Field';
        default: return 'Form Element';
    }
}

/**
 * Gets a human-readable display text for an element's type
 * @param {Object} element - The form element object
 * @param {string} element.type - The element type
 * @param {Object} [element.attributes] - Element attributes including type for inputs
 * @param {string} [element.tag] - Tag name for header elements
 * @returns {string} Human-readable type description
 */
function getElementTypeDisplay(element) {
    if (element.type === 'input') {
        return `Input (${element.attributes.type || 'text'})`;
    } else if (element.type === 'select') {
        return 'Dropdown';
    } else if (element.type === 'textarea') {
        return 'Text Area';
    } else if (element.type === 'checkbox') {
        return 'Checkbox Group';
    } else if (element.type === 'radio') {
        return 'Radio Group';
    } else if (element.type === 'header') {
        return `Heading (${element.tag || 'h3'})`;
    } else if (element.type === 'paragraph') {
        return 'Paragraph';
    } else if (element.type === 'divider') {
        return 'Divider';
    } else {
        return element.type.charAt(0).toUpperCase() + element.type.slice(1);
    }
}

/**
 * Ensures tab navigation continues to work after condition updates
 * Re-installs click handlers for section tabs with proper event namespacing
 * @returns {void}
 */
function ensureTabNavigationWorks() {
    // Use setTimeout to ensure this runs after any other event handlers
    setTimeout(function() {
        // Reinstall tab click handlers with a namespace
        $('.nav-link[data-bs-toggle="tab"]').off('click.conditions').on('click.conditions', function(e) {
            // Allow Bootstrap's tab handling to work
            if ($(this).attr('id').startsWith('section-')) {
                currentSectionId = $(this).attr('id').replace('section-', '').replace('-tab', '');
            }
            
            // Ensure tab navigation is visible and working
            $(this).removeClass('disabled');
            $($(this).data('bs-target')).addClass('tab-pane fade');
        });
    }, 10);
}

/**
 * Generates a JSON representation of the entire form for export/preview
 * @returns {Object} Form data object containing:
 *   - {string} title - Form title
 *   - {Array<Object>} sections - Array of section objects with id, title, elements
 *   - {Object} elements - Map of element IDs to element data
 */
function generateFormJSON() {
    try {
        // Create form object for export - using same format as export/import
        const formData = {
            formTitle: $("#formTitle").val() || "My Form",
            formDescription: $("#formDescription").val() || "",
            formSections: {},
            formElements: {}
        };
        
        // Validate state
        if (!formSections || typeof formSections !== 'object') {
            console.warn('formSections is invalid, using empty object');
            formData.formSections = {
                1: { title: "Section 1", elements: [] }
            };
            return formData;
        }
        
        // Copy sections
        for (const [sectionId, section] of Object.entries(formSections)) {
            formData.formSections[sectionId] = {
                title: section.title || `Section ${sectionId}`,
                elements: Array.isArray(section.elements) ? [...section.elements] : []
            };
        }
        
        // Copy elements
        for (const [elemId, element] of Object.entries(formElements)) {
            if (element) {
                formData.formElements[elemId] = { ...element };
            }
        }
        
        return formData;
    } catch (error) {
        console.error('Error generating form JSON:', error);
        showToast('Error generating form data', 'error');
        return { 
            formTitle: "Error", 
            formSections: { 1: { title: "Section 1", elements: [] } }, 
            formElements: {} 
        };
    }
}
