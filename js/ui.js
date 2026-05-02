/**
 * Form Builder - UI Module
 * Handles UI enhancements, themes, keyboard shortcuts, toasts, and device previews
 */

/**
 * Global error handler for uncaught errors
 * Logs errors and shows user-friendly messages
 */
window.onerror = function(message, source, lineno, colno, error) {
    console.error('Global error:', { message, source, lineno, colno, error });
    
    // Don't show toast for every error, only log
    // User-facing errors should be handled in try-catch blocks
    return false; // Let the error propagate for debugging
};

/**
 * Global handler for unhandled promise rejections
 */
window.onunhandledrejection = function(event) {
    console.error('Unhandled promise rejection:', event.reason);
};

/**
 * Safe wrapper for localStorage operations
 * @param {string} operation - 'get', 'set', or 'remove'
 * @param {string} key - Storage key
 * @param {*} [value] - Value to store (for 'set' operation)
 * @returns {*} Retrieved value or null on error
 */
function safeStorage(operation, key, value) {
    try {
        switch (operation) {
            case 'get':
                const item = localStorage.getItem(key);
                return item ? JSON.parse(item) : null;
            case 'set':
                localStorage.setItem(key, JSON.stringify(value));
                return true;
            case 'remove':
                localStorage.removeItem(key);
                return true;
            default:
                console.warn('Unknown storage operation:', operation);
                return null;
        }
    } catch (error) {
        console.error(`Storage ${operation} error for key "${key}":`, error);
        if (error.name === 'QuotaExceededError') {
            showToast('Storage is full. Please clear some saved data.', 'error');
        }
        return null;
    }
}

/**
 * Validates that required global variables are initialized
 * @returns {boolean} True if all required variables exist
 */
function validateGlobalState() {
    const required = ['formElements', 'formSections', 'elementCounter', 'sectionCounter'];
    const missing = required.filter(v => typeof window[v] === 'undefined');
    
    if (missing.length > 0) {
        console.error('Missing required global variables:', missing);
        return false;
    }
    return true;
}

/**
 * Announces a message to screen readers via aria-live region
 * @param {string} message - The message to announce
 * @param {string} [priority='polite'] - Priority level ('polite' or 'assertive')
 * @returns {void}
 */
function announceToScreenReader(message, priority = 'polite') {
    const $announcer = $('#sr-announcer');
    if ($announcer.length) {
        $announcer.attr('aria-live', priority);
        $announcer.text('');
        // Small delay to ensure the change is announced
        setTimeout(() => {
            $announcer.text(message);
        }, 50);
    }
}

/**
 * Displays a toast notification message
 * @param {string} message - The message to display
 * @param {string} [type='success'] - Toast type ('success', 'error', 'warning', 'info', 'danger')
 * @param {boolean} [autohide=true] - Whether the toast should auto-hide after delay
 * @returns {void}
 */
function showToast(message, type = 'success', autohide = true) {
    const toastId = 'toast-' + Date.now();
    const icons = {
        'success': 'fa-check-circle',
        'error': 'fa-exclamation-circle',
        'warning': 'fa-exclamation-triangle',
        'info': 'fa-info-circle',
        'danger': 'fa-exclamation-circle'
    };
    
    const bgClass = {
        'success': 'bg-success',
        'error': 'bg-danger',
        'warning': 'bg-warning',
        'info': 'bg-info',
        'danger': 'bg-danger'
    };
    
    // Create toast container if it doesn't exist
    if (!$('.toast-container').length) {
        $('body').append('<div class="toast-container position-fixed top-0 end-0 p-3" style="z-index: 9999;"></div>');
    }
    
    const $toast = $(`
        <div id="${toastId}" class="toast" role="alert" aria-live="assertive" aria-atomic="true" data-bs-autohide="${autohide}" data-bs-delay="3000">
            <div class="toast-header ${bgClass[type]} text-white">
                <i class="fas ${icons[type]} me-2"></i>
                <strong class="me-auto">${type.charAt(0).toUpperCase() + type.slice(1)}</strong>
                <small>just now</small>
                <button type="button" class="btn-close btn-close-white" data-bs-dismiss="toast" aria-label="Close"></button>
            </div>
            <div class="toast-body">
                ${message}
            </div>
        </div>
    `);
    
    $('.toast-container').append($toast);
    
    const toast = new bootstrap.Toast(document.getElementById(toastId));
    toast.show();
    
    // Remove toast from DOM after it's hidden
    $toast.on('hidden.bs.toast', function () {
        $(this).remove();
    });
}

// Initialize UI enhancements
$(document).ready(function() {
    // Dark mode toggle functionality
    $('#darkModeToggle').change(function() {
        if ($(this).is(':checked')) {
            $('html').attr('data-bs-theme', 'dark');
            localStorage.setItem('formBuilderTheme', 'dark');
        } else {
            $('html').attr('data-bs-theme', 'light');
            localStorage.setItem('formBuilderTheme', 'light');
        }
    });
    
    // Load theme preference from localStorage
    const savedTheme = localStorage.getItem('formBuilderTheme');
    if (savedTheme === 'dark') {
        $('#darkModeToggle').prop('checked', true).trigger('change');
    }
    
    // Device preview buttons
    $('.device-preview-buttons .btn').on('click', function() {
        const device = $(this).data('device');
        
        // Update active button
        $('.device-preview-buttons .btn').removeClass('active').attr('aria-pressed', 'false');
        $(this).addClass('active').attr('aria-pressed', 'true');
        
        // Update preview container class
        const $wrapper = $('.preview-device-wrapper');
        $wrapper.removeClass('preview-device-desktop preview-device-tablet preview-device-mobile');
        $wrapper.addClass(`preview-device-${device}`);
    });
    
    // Test Submit Action
    $('#test-submit-btn').on('click', function() {
        const $form = $('#preview-container form');
        
        // Check form validity
        if ($form[0] && $form[0].checkValidity()) {
            showSuccessAlert('Test Submission', 'Form submission successful! (This is just a test, no data was sent)');
        } else if ($form[0]) {
            // Trigger validation UI
            $form.addClass('was-validated');
            showWarningAlert('Validation Error', 'Form has validation errors. Please check the form.');
        }
    });
    
    // Preview Device Change - show validation toggle
    $('#preview-show-validation').on('change', function() {
        const showValidation = $(this).is(':checked');
        const $form = $('#preview-container form');
        
        if (showValidation) {
            // Enable live validation
            $form.removeClass('disable-validation');
            
            // Add input event listeners for validation
            $form.find('input, select, textarea').on('input change', function() {
                this.classList.remove('is-invalid');
                this.classList.remove('is-valid');
                
                if (this.checkValidity()) {
                    this.classList.add('is-valid');
                } else {
                    this.classList.add('is-invalid');
                }
            });
        } else {
            // Disable validation
            $form.addClass('disable-validation');
            $form.find('.is-invalid, .is-valid').removeClass('is-invalid is-valid');
        }
    });
    
    // Create loading overlay
    const $overlay = $('<div class="loading-overlay"><div class="loading-spinner"></div></div>');
    if ($('.builder-area').length) {
        $('.builder-area').append($overlay);
    }
    
    // Add element hover effects
    $('.elements-panel').on({
        mouseenter: function() {
            $(this).find('i').addClass('fa-bounce');
        },
        mouseleave: function() {
            $(this).find('i').removeClass('fa-bounce');
        }
    }, '.element-item');
    
    // Implement properties panel collapse/expand
    $('#collapse-properties').on('click', function() {
        const $panel = $('.properties-panel');
        if ($panel.hasClass('collapsed')) {
            $panel.removeClass('collapsed');
            $(this).find('i').removeClass('fa-chevron-left').addClass('fa-chevron-right');
        } else {
            $panel.addClass('collapsed');
            $(this).find('i').removeClass('fa-chevron-right').addClass('fa-chevron-left');
        }
    });
    
    // Implement properties panel size toggle
    $('#toggle-panel-size').on('click', function() {
        const $panel = $('.properties-panel');
        if ($panel.hasClass('expanded')) {
            $panel.removeClass('expanded');
            $(this).find('i').removeClass('fa-compress-alt').addClass('fa-expand-alt');
        } else {
            $panel.addClass('expanded');
            $(this).find('i').removeClass('fa-expand-alt').addClass('fa-compress-alt');
        }
    });
    
    // Implement property search functionality
    $('#properties-search').on('input', function() {
        const searchText = $(this).val().toLowerCase();
        
        if (searchText.length > 0) {
            // Search in all property labels and show/hide accordingly
            $('#element-properties label').each(function() {
                const labelText = $(this).text().toLowerCase();
                const $formGroup = $(this).closest('.mb-3');
                
                if (labelText.includes(searchText)) {
                    $formGroup.show();
                    // Highlight the matching text
                    const regex = new RegExp('(' + searchText + ')', 'gi');
                    const highlightedText = $(this).text().replace(regex, '<mark>$1</mark>');
                    $(this).html(highlightedText);
                } else {
                    $formGroup.hide();
                }
            });
        } else {
            // Show all and remove highlights
            $('#element-properties .mb-3').show();
            $('#element-properties label').each(function() {
                $(this).text($(this).text());
            });
        }
    });
    
    // Add validation testing functionality
    $(document).on('click', '#test-validation', function() {
        const pattern = $('#validation-pattern').val();
        const testValue = $('#validation-test-input').val();
        const $resultDiv = $('#validation-test-result');
        
        if (!pattern || !testValue) {
            $resultDiv.removeClass('valid invalid').hide();
            return;
        }
        
        try {
            const regex = new RegExp(pattern);
            const isValid = regex.test(testValue);
            
            $resultDiv.show().removeClass('valid invalid');
            
            if (isValid) {
                $resultDiv.addClass('valid').html('<i class="fas fa-check-circle me-2"></i> Valid: The input matches the pattern.');
            } else {
                $resultDiv.addClass('invalid').html('<i class="fas fa-times-circle me-2"></i> Invalid: The input does not match the pattern.');
            }
        } catch (error) {
            $resultDiv.show().removeClass('valid').addClass('invalid')
                .html(`<i class="fas fa-exclamation-triangle me-2"></i> Error in pattern: ${error.message}`);
        }
    });
    
    // Enhanced element selection with animation
    $(document).on('click', '.canvas-element', function(e) {
        if (!$(e.target).closest('.element-actions').length) {
            $('.canvas-element').removeClass('selected');
            $(this).addClass('selected');
            $('#properties-panel').addClass('has-selection');
            
            // Add subtle selection animation
            $(this).css('transform', 'scale(1.01)');
            setTimeout(() => $(this).css('transform', ''), 200);
        }
    });
    
    // Enhance button clicks with ripple effect
    $(document).on('click', '.btn', function(e) {
        const $btn = $(this);
        const x = e.pageX - $btn.offset().left;
        const y = e.pageY - $btn.offset().top;
        
        const $ripple = $('<span class="btn-ripple"></span>');
        $ripple.css({
            top: y + 'px',
            left: x + 'px'
        });
        
        $btn.append($ripple);
        
        setTimeout(() => {
            $ripple.remove();
        }, 700);
    });
    
    // NOTE: Search functionality is handled in core.js to run early before jQuery loads
    // The vanilla JS implementation there handles all search operations
    
    // Add expanded view for conditional logic - moves the actual content instead of cloning
    $(document).on('click', '#expand-conditions', function() {
        const $conditionsContainer = $('#conditions-container');
        const $originalParent = $conditionsContainer.parent();
        
        // Create the expanded view overlay
        const $expandedView = $('<div>').addClass('conditions-expanded');
        
        // Create a wrapper for the content
        const $contentWrapper = $('<div>').addClass('conditions-expanded-content');
        
        // Add header with close button
        const $header = $('<div>').addClass('conditions-expanded-header d-flex justify-content-between align-items-center mb-3');
        $header.append('<h5 class="mb-0"><i class="fas fa-code-branch me-2"></i>Conditional Logic Builder</h5>');
        
        const $closeButton = $('<button>').addClass('btn btn-sm btn-outline-danger')
            .html('<i class="fas fa-times me-1"></i> Close');
        $header.append($closeButton);
        
        $contentWrapper.append($header);
        
        // Move the actual conditions container to expanded view
        $conditionsContainer.detach().appendTo($contentWrapper);
        
        // Hide the expand button while in expanded view
        $conditionsContainer.find('#expand-conditions').closest('.expand-toggle').hide();
        
        $expandedView.append($contentWrapper);
        
        // Add overlay to the body
        $('body').append($expandedView);
        
        // Fade in
        $expandedView.hide().fadeIn(200);
        
        // Handle close action - move content back to original location
        $closeButton.on('click', function() {
            $expandedView.fadeOut(200, function() {
                // Move conditions container back to original parent
                $conditionsContainer.detach().appendTo($originalParent);
                
                // Show the expand button again
                $conditionsContainer.find('#expand-conditions').closest('.expand-toggle').show();
                
                // Remove the expanded overlay
                $expandedView.remove();
                
                // Ensure tabs are clickable again
                $('.nav-link[data-bs-toggle="tab"]').off('click.conditions').on('click.conditions', function() {
                    if ($(this).attr('id') && $(this).attr('id').startsWith('section-')) {
                        currentSectionId = $(this).attr('id').replace('section-', '').replace('-tab', '');
                    }
                });
            });
        });
        
        // Close on escape key
        $(document).on('keydown.expandedConditions', function(e) {
            if (e.key === 'Escape') {
                $closeButton.click();
                $(document).off('keydown.expandedConditions');
            }
        });
    });
});

// Custom keyboard shortcuts mapping
const KeyboardShortcuts = {
    // Alt+key combinations to avoid browser conflicts
    SAVE: { altKey: true, key: 's', description: 'Save form', action: function() { $('#save-form').click(); } },
    PREVIEW: { altKey: true, key: 'p', description: 'Preview form', action: function() { $('#preview-form').click(); } },
    JSON: { altKey: true, key: 'j', description: 'Get JSON', action: function() { $('#get-json').click(); } },
    UNDO: { altKey: true, key: 'z', description: 'Undo', action: function() { $('#undo-action').click(); } },
    REDO: { altKey: true, key: 'y', description: 'Redo', action: function() { $('#redo-action').click(); } },
    DELETE: { key: 'Delete', description: 'Delete selected element', action: function() { 
        if (selectedElement) deleteElement(selectedElement); 
    } },
    DUPLICATE: { altKey: true, key: 'd', description: 'Duplicate selected element', action: function() { 
        if (selectedElement) duplicateElement(selectedElement); 
    } },
    COPY: { altKey: true, key: 'c', description: 'Copy selected element', action: function() { 
        if (selectedElement) copyElement(selectedElement); 
    } },
    PASTE: { altKey: true, key: 'v', description: 'Paste element', action: function() { 
        pasteElement(); 
    } },
    MOVE_UP: { altKey: true, key: 'ArrowUp', description: 'Move element up', action: function() { 
        if (selectedElement) moveElementUp(selectedElement); 
    } },
    MOVE_DOWN: { altKey: true, key: 'ArrowDown', description: 'Move element down', action: function() { 
        if (selectedElement) moveElementDown(selectedElement); 
    } },
    TOGGLE_PANEL: { altKey: true, key: 'b', description: 'Toggle properties panel', action: function() { 
        $('#collapse-properties').click(); 
    } },
    TOGGLE_THEME: { altKey: true, key: 't', description: 'Toggle dark/light theme', action: function() { 
        $('#darkModeToggle').click(); 
    } },
    // Tab navigation with Alt+Shift+number
    TAB_1: { altKey: true, shiftKey: true, key: '1', description: 'Switch to Element tab', action: function() { 
        $('#properties-tabs .nav-link').eq(0).click(); 
    } },
    TAB_2: { altKey: true, shiftKey: true, key: '2', description: 'Switch to Logic tab', action: function() { 
        $('#properties-tabs .nav-link').eq(1).click(); 
    } },
    TAB_3: { altKey: true, shiftKey: true, key: '3', description: 'Switch to Validation tab', action: function() { 
        $('#properties-tabs .nav-link').eq(2).click(); 
    } },
    TAB_4: { altKey: true, shiftKey: true, key: '4', description: 'Switch to Advanced tab', action: function() { 
        $('#properties-tabs .nav-link').eq(3).click(); 
    } },
    // Ctrl+key shortcuts (common shortcuts)
    CTRL_SAVE: { ctrlKey: true, key: 's', description: 'Quick save form', action: function() { 
        performAutoSave();
        showToast('success', 'Form saved!');
    } },
    CTRL_UNDO: { ctrlKey: true, key: 'z', description: 'Undo action', action: function() { 
        $('#undo-action').click(); 
    } },
    CTRL_REDO: { ctrlKey: true, shiftKey: true, key: 'z', description: 'Redo action', action: function() { 
        $('#redo-action').click(); 
    } },
    CTRL_REDO_ALT: { ctrlKey: true, key: 'y', description: 'Redo action', action: function() { 
        $('#redo-action').click(); 
    } },
    CTRL_FIND: { ctrlKey: true, key: 'f', description: 'Search elements', action: function() { 
        $('#canvas-search').focus(); 
    } },
    CTRL_N: { ctrlKey: true, key: 'n', description: 'New form', action: function() { 
        if (confirm('Create a new form? This will clear the current form.')) {
            $('#new-form').click();
        }
    } },
    ESCAPE: { key: 'Escape', description: 'Deselect element', action: function() { 
        if (selectedElement) {
            $('.canvas-element').removeClass('selected').attr('aria-selected', 'false');
            selectedElement = null;
            $cache.$noSelection.show();
            $cache.$elementProperties.hide();
            announceToScreenReader('Element deselected');
        }
    } },
    BACKSPACE_DELETE: { key: 'Backspace', description: 'Delete selected element', action: function() { 
        if (selectedElement) deleteElement(selectedElement); 
    } },
    ADD_SECTION: { altKey: true, key: 'n', description: 'Add new section', action: function() { 
        addNewSection(); 
    } },
    HELP: { key: 'F1', description: 'Show keyboard shortcuts', action: function() { 
        $('#shortcutsModal').modal('show'); 
    } }
};

// Implement keyboard shortcuts
$(document).on('keydown', function(e) {
    // Only if no input is focused
    if (!$(e.target).is('input, textarea, select')) {
        // Check each shortcut
        for (const [name, shortcut] of Object.entries(KeyboardShortcuts)) {
            // Check if shortcut matches
            const matchesAlt = shortcut.altKey ? e.altKey : !e.altKey;
            const matchesShift = shortcut.shiftKey ? e.shiftKey : !e.shiftKey;
            const matchesCtrl = shortcut.ctrlKey ? e.ctrlKey : !e.ctrlKey;
            const matchesKey = e.key === shortcut.key;
            
            if (matchesAlt && matchesShift && matchesCtrl && matchesKey) {
                e.preventDefault();
                shortcut.action();
                return;
            }
        }
    }
});

// Canvas element keyboard navigation
$(document).on('keydown', '.canvas-element', function(e) {
    const $current = $(this);
    
    // Enter key - select/edit element
    if (e.key === 'Enter' && !e.altKey && !e.ctrlKey) {
        e.preventDefault();
        selectElement($current);
        // Focus first input in properties panel
        setTimeout(() => {
            $('#element-label-input').focus();
        }, 100);
        return;
    }
    
    // Arrow keys for navigation between elements (without Alt)
    if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && !e.altKey) {
        e.preventDefault();
        
        if (e.key === 'ArrowUp') {
            const $prev = $current.prev('.canvas-element');
            if ($prev.length) {
                $prev.focus();
                selectElement($prev);
            }
        } else {
            const $next = $current.next('.canvas-element');
            if ($next.length) {
                $next.focus();
                selectElement($next);
            }
        }
        return;
    }
    
    // Escape - deselect element
    if (e.key === 'Escape') {
        e.preventDefault();
        $('.canvas-element').removeClass('selected').attr('aria-selected', 'false');
        selectedElement = null;
        $cache.$noSelection.show();
        $cache.$elementProperties.hide();
        announceToScreenReader('Element deselected');
        return;
    }
});

/**
 * Shows a loading overlay for operations that take time
 * @param {number} [duration=400] - Duration in milliseconds to show the overlay
 * @returns {void}
 */
function showLoading(duration = 400) {
    const $overlay = $('.loading-overlay');
    if ($overlay.length) {
        $overlay.addClass('active');
        setTimeout(() => {
            $overlay.removeClass('active');
        }, duration);
    }
}

/**
 * Generates and displays a preview of the form in a modal
 * Creates functional form elements with condition evaluation
 * @returns {void}
 */
function previewForm() {
    const formData = generateFormJSON();
    const $previewContainer = $cache.$previewContainer;
    
    // Debug - log entire form structure
    console.log("Form data for preview:", JSON.stringify(formData));
    
    // Convert new format to preview format
    const sections = [];
    const elements = {};
    
    // Handle new format (formSections/formElements) 
    if (formData.formSections) {
        const sortedSectionIds = Object.keys(formData.formSections)
            .map(Number)
            .filter(n => !isNaN(n))
            .sort((a, b) => a - b);
        
        sortedSectionIds.forEach(sectionId => {
            const section = formData.formSections[sectionId];
            sections.push({
                id: sectionId,
                title: section.title || `Section ${sectionId}`,
                elements: section.elements || []
            });
        });
        
        // Copy elements
        if (formData.formElements) {
            Object.assign(elements, formData.formElements);
        }
    }
    // Handle old format (sections/elements) for backward compatibility
    else if (formData.sections) {
        sections.push(...formData.sections);
        Object.assign(elements, formData.elements || {});
    }
    
    // Clear previous preview
    $previewContainer.empty();
    
    // Add form header with title and description
    const formTitle = formData.formTitle || 'Untitled Form';
    const formDescription = formData.formDescription || '';
    
    const $header = $(`
        <div class="preview-form-header">
            <h4 class="preview-form-title">${$('<div>').text(formTitle).html()}</h4>
            ${formDescription ? `<p class="preview-form-description">${$('<div>').text(formDescription).html()}</p>` : ''}
        </div>
    `);
    $previewContainer.append($header);
    
    // Create form
    const $form = $('<form>').addClass('needs-validation').attr('novalidate', true);
    
    // Add sections/steps navigation if multiple sections
    if (sections.length > 1) {
        const $nav = $('<ul>').addClass('nav nav-pills mb-3');
        const $content = $('<div>').addClass('tab-content');
        
        sections.forEach((section, index) => {
            // Create tab
            const $tabItem = $('<li>').addClass('nav-item');
            const $tabLink = $('<button>')
                .addClass(`nav-link ${index === 0 ? 'active' : ''}`)
                .attr({
                    'id': `preview-tab-${section.id}`,
                    'data-bs-toggle': 'pill',
                    'data-bs-target': `#preview-content-${section.id}`,
                    'type': 'button',
                    'role': 'tab',
                    'aria-selected': index === 0 ? 'true' : 'false'
                })
                .html(`<span class="badge-step ${index === 0 ? 'active' : ''}">${index + 1}</span>${section.title}`);
            
            $tabItem.append($tabLink);
            $nav.append($tabItem);
            
            // Create content
            const $tabContent = $('<div>')
                .addClass(`tab-pane fade ${index === 0 ? 'show active' : ''}`)
                .attr({
                    'id': `preview-content-${section.id}`,
                    'role': 'tabpanel',
                    'aria-labelledby': `preview-tab-${section.id}`
                });
            
            // Add elements to section
            section.elements.forEach(elemId => {
                const element = elements[elemId];
                if (element) {
                    const $previewElement = generatePreviewElement(element);
                    
                    // Add data attribute for condition handling
                    // Conditions can be an object with enabled/groups or an array (legacy)
                    const hasConditions = element.conditions && 
                        ((element.conditions.enabled && element.conditions.groups && element.conditions.groups.length > 0) ||
                         (Array.isArray(element.conditions) && element.conditions.length > 0));
                    
                    if (hasConditions) {
                        console.log(`Element with conditions: ${element.id}`, JSON.stringify(element.conditions));
                        
                        $previewElement.attr('data-has-conditions', 'true');
                        $previewElement.attr('data-element-id', element.id);
                        $previewElement.hide();
                    }
                    
                    $tabContent.append($previewElement);
                }
            });
            
            $content.append($tabContent);
        });
        
        $form.append($nav, $content);
    } else if (sections.length === 1) {
        // Just add elements for single section
        const section = sections[0];
        section.elements.forEach(elemId => {
            const element = elements[elemId];
            if (element) {
                const $previewElement = generatePreviewElement(element);
                
                // Add data attribute for condition handling
                // Conditions can be an object with enabled/groups or an array (legacy)
                const hasConditions = element.conditions && 
                    ((element.conditions.enabled && element.conditions.groups && element.conditions.groups.length > 0) ||
                     (Array.isArray(element.conditions) && element.conditions.length > 0));
                
                if (hasConditions) {
                    console.log(`Element with conditions: ${element.id}`, JSON.stringify(element.conditions));
                    
                    $previewElement.attr('data-has-conditions', 'true');
                    $previewElement.attr('data-element-id', element.id);
                    $previewElement.hide();
                }
                
                $form.append($previewElement);
            }
        });
    }
    
    // Add submit button
    $form.append($('<div>').addClass('mt-4').append(
        $('<button>')
            .addClass('btn btn-primary')
            .attr('type', 'submit')
            .text('Submit')
    ));
    
    // Add form to container
    $previewContainer.append($form);
    
    // Show modal
    new bootstrap.Modal(document.getElementById('previewModal')).show();
    
    // Add event listeners for condition evaluation - pass normalized format
    const normalizedFormData = { sections, elements };
    setupConditionEvaluation(normalizedFormData);
    
    // Setup dependent/chained dropdowns
    setupDependentDropdowns($previewContainer, normalizedFormData);
    
    // Add accessibility attributes
    setTimeout(function() {
        const $previewForm = $('#preview-container form');
        
        $previewForm.find('input, select, textarea').each(function() {
            const $input = $(this);
            const $label = $previewForm.find(`label[for="${$input.attr('id')}"]`);
            
            if ($label.length) {
                $input.attr('aria-labelledby', $label.attr('id') || $input.attr('id') + '-label');
                if (!$label.attr('id')) {
                    $label.attr('id', $input.attr('id') + '-label');
                }
            }
            
            if ($input.prop('required')) {
                $input.attr('aria-required', 'true');
            }
        });
        
        // Handle checkbox/radio groups
        $previewForm.find('fieldset').each(function() {
            const $fieldset = $(this);
            const $legend = $fieldset.find('legend');
            
            if ($legend.length) {
                $fieldset.attr('role', 'group');
                $fieldset.attr('aria-labelledby', $legend.attr('id') || 'legend-' + Math.random().toString(36).substring(2, 9));
                if (!$legend.attr('id')) {
                    $legend.attr('id', $fieldset.attr('aria-labelledby'));
                }
            }
        });
        
        // Initialize validation if enabled
        setupPreviewValidation($previewForm, normalizedFormData);
    }, 100);
}

/**
 * Sets up live validation for preview form elements
 * @param {jQuery} $form - The preview form jQuery object
 * @param {Object} formData - The form data object
 * @returns {void}
 */
function setupPreviewValidation($form, formData) {
    $form.find('input, select, textarea').each(function() {
        const $input = $(this);
        const elementId = $input.attr('id');
        
        // Find the element data by matching the field id
        let elementData = null;
        for (const [id, elem] of Object.entries(formData.elements)) {
            if (elem.attributes && elem.attributes.id === elementId) {
                elementData = elem;
                break;
            }
        }
        
        if (!elementData || !elementData.validation || !elementData.validation.enabled) {
            return;
        }
        
        const validation = elementData.validation;
        
        // Add validation attributes
        if (validation.minLength) {
            $input.attr('minlength', validation.minLength);
        }
        if (validation.maxLength) {
            $input.attr('maxlength', validation.maxLength);
        }
        if (validation.pattern) {
            $input.attr('pattern', validation.pattern);
        }
        
        // Create error message container
        const $errorMsg = $('<div>')
            .addClass('invalid-feedback')
            .text(validation.message || 'Invalid input');
        $input.after($errorMsg);
        
        // Add aria attributes for accessibility
        $input.attr('aria-describedby', elementId + '-error');
        $errorMsg.attr('id', elementId + '-error');
        
        // Live validation handler
        if (validation.liveValidation !== false) {
            $input.on('input change blur', function() {
                const value = $(this).val();
                const result = validatePreviewInput(value, validation);
                
                $(this).removeClass('is-valid is-invalid');
                $errorMsg.text(validation.message || 'Invalid input');
                
                if (value === '' && !elementData.required) {
                    // Empty non-required field is neutral
                    return;
                }
                
                if (result.valid) {
                    $(this).addClass('is-valid');
                    $(this).attr('aria-invalid', 'false');
                } else {
                    $(this).addClass('is-invalid');
                    $(this).attr('aria-invalid', 'true');
                    $errorMsg.text(result.message);
                }
            });
        }
    });
    
    // Form submission validation
    $form.on('submit', function(e) {
        e.preventDefault();
        
        let isValid = true;
        $form.find('input, select, textarea').each(function() {
            const $input = $(this);
            
            // Skip hidden conditional elements
            const $parentGroup = $input.closest('[data-has-conditions="true"]');
            if ($parentGroup.length && !$parentGroup.is(':visible')) {
                return; // Skip validation for hidden elements
            }
            
            // Trigger validation
            $input.trigger('blur');
            
            if ($input.hasClass('is-invalid')) {
                isValid = false;
            }
            
            // Check required fields
            if ($input.prop('required') && !$input.val()) {
                $input.addClass('is-invalid');
                isValid = false;
            }
        });
        
        if (isValid) {
            showToast('Form validation passed!', 'success');
        } else {
            showToast('Please fix the validation errors', 'warning');
            // Focus first invalid field
            $form.find('.is-invalid').first().focus();
        }
    });
}

/**
 * Validates a preview input value against validation rules
 * @param {string} value - The value to validate
 * @param {Object} validation - Validation rules
 * @returns {{valid: boolean, message: string}} Validation result
 */
function validatePreviewInput(value, validation) {
    if (!validation || !validation.enabled) {
        return { valid: true, message: '' };
    }
    
    // Check min length
    if (validation.minLength && value.length < validation.minLength) {
        return { 
            valid: false, 
            message: `Minimum ${validation.minLength} characters required` 
        };
    }
    
    // Check max length
    if (validation.maxLength && value.length > validation.maxLength) {
        return { 
            valid: false, 
            message: `Maximum ${validation.maxLength} characters allowed` 
        };
    }
    
    // Check pattern
    if (validation.pattern && value) {
        try {
            const regex = new RegExp(validation.pattern);
            if (!regex.test(value)) {
                return { 
                    valid: false, 
                    message: validation.message || 'Invalid format' 
                };
            }
        } catch (e) {
            console.error('Invalid regex pattern:', validation.pattern);
        }
    }
    
    return { valid: true, message: '' };
}

/**
 * Sets up event listeners for real-time condition evaluation in preview
 * @param {Object} formData - The form data object
 * @param {Object} formData.elements - Map of element IDs to element data
 * @returns {void}
 */
function setupConditionEvaluation(formData) {
    // First evaluate all conditions initially
    evaluateAllConditions(formData);
    
    // Add change listeners to form fields
    $cache.$previewContainer.find('input, select, textarea').on('change', function() {
        evaluateAllConditions(formData);
    });
    
    // Also handle input for text fields to make it more responsive
    $cache.$previewContainer.find('input[type="text"], input[type="email"], input[type="number"], textarea').on('input', function() {
        evaluateAllConditions(formData);
    });
}

/**
 * Sets up dependent/chained dropdown functionality
 * When a parent dropdown changes, filter child dropdown options (static) or fetch from API
 * @param {jQuery} $container - The container with the form
 * @param {Object} formData - The form data with elements
 */
function setupDependentDropdowns($container, formData) {
    // First, load API-based options for non-dependent dropdowns
    setupApiOptionsDropdowns($container, formData);
    
    // Find all dependent dropdowns
    const $dependentSelects = $container.find('select[data-dependent-on]');
    
    $dependentSelects.each(function() {
        const $childSelect = $(this);
        const parentElementId = $childSelect.data('dependent-on');
        const childElementId = $childSelect.closest('[data-element-id]').data('element-id') || $childSelect.attr('id');
        
        // Find the child element config to check if it uses API
        const childElement = Object.values(formData.elements).find(el => 
            el.attributes?.id === childElementId || el.id === childElementId
        );
        
        // Find the parent element to get its HTML ID
        const parentElement = formData.elements[parentElementId];
        if (!parentElement) return;
        
        const parentHtmlId = parentElement.attributes?.id || parentElementId;
        const $parentSelect = $container.find(`#${parentHtmlId}`);
        
        if (!$parentSelect.length) return;
        
        // Check if child uses API for options
        if (childElement && childElement.optionsSource === 'api' && childElement.optionsApi?.url) {
            // API-based dependent dropdown
            const apiConfig = childElement.optionsApi;
            
            async function loadOptionsFromApi() {
                const parentValue = $parentSelect.val();
                
                // Replace {parentValue} placeholder in URL
                let url = apiConfig.url.replace('{parentValue}', encodeURIComponent(parentValue || ''));
                
                // Show loading
                $childSelect.html('<option value="">Loading...</option>');
                $childSelect.prop('disabled', true);
                
                if (!parentValue) {
                    $childSelect.html('<option value="">Select parent first...</option>');
                    $childSelect.prop('disabled', true);
                    return;
                }
                
                try {
                    const headers = apiConfig.headers ? JSON.parse(apiConfig.headers) : {};
                    const response = await fetch(url, {
                        method: apiConfig.method || 'GET',
                        headers: {
                            'Content-Type': 'application/json',
                            ...headers
                        }
                    });
                    
                    if (!response.ok) throw new Error('API request failed');
                    
                    const data = await response.json();
                    
                    // Get options array from data path
                    let options = data;
                    if (apiConfig.dataPath) {
                        const paths = apiConfig.dataPath.split('.');
                        for (const path of paths) {
                            options = options?.[path];
                        }
                    }
                    
                    if (!Array.isArray(options)) {
                        throw new Error('API response is not an array');
                    }
                    
                    // Populate dropdown
                    $childSelect.html('<option value="">Select an option...</option>');
                    options.forEach(item => {
                        const value = item[apiConfig.valueField || 'id'];
                        const label = item[apiConfig.labelField || 'name'];
                        $childSelect.append(`<option value="${value}">${label}</option>`);
                    });
                    
                    $childSelect.prop('disabled', false);
                } catch (error) {
                    console.error('Failed to load options from API:', error);
                    $childSelect.html('<option value="">Failed to load options</option>');
                    $childSelect.prop('disabled', true);
                }
                
                // Trigger change to cascade
                $childSelect.trigger('change');
            }
            
            // Listen to parent changes
            $parentSelect.on('change', loadOptionsFromApi);
            
            // Initial load if parent has value
            if ($parentSelect.val()) {
                loadOptionsFromApi();
            } else {
                $childSelect.html('<option value="">Select parent first...</option>');
                $childSelect.prop('disabled', true);
            }
        } else {
            // Static options - filter based on parent value
            // Store all original options
            const $allOptions = $childSelect.find('option').clone();
            $childSelect.data('all-options', $allOptions);
            
            // Function to filter options based on parent value
            function filterChildOptions() {
                const parentValue = $parentSelect.val();
                const $allOpts = $childSelect.data('all-options');
                
                // Clear current options except placeholder
                $childSelect.find('option').remove();
                
                // Add back placeholder (first option with empty value)
                const $placeholder = $allOpts.filter('[value=""]').first();
                if ($placeholder.length) {
                    $childSelect.append($placeholder.clone());
                }
                
                // Add options that match parent value or have no parent value (always visible)
                $allOpts.each(function() {
                    const $opt = $(this);
                    const optParentValue = $opt.data('parent-value');
                    const optValue = $opt.attr('value');
                    
                    // Skip placeholder (already added)
                    if (optValue === '') return;
                    
                    // Include option if it matches parent value or has no parent restriction
                    if (!optParentValue || optParentValue === parentValue) {
                        $childSelect.append($opt.clone());
                    }
                });
                
                // Reset child selection
                $childSelect.val('');
                
                // Trigger change to cascade to any further dependent dropdowns
                $childSelect.trigger('change');
            }
            
            // Listen to parent changes
            $parentSelect.on('change', filterChildOptions);
            
            // Initial filter
            filterChildOptions();
        }
    });
}

/**
 * Sets up API-based options loading for non-dependent dropdowns
 * @param {jQuery} $container - The container with the form
 * @param {Object} formData - The form data with elements
 */
function setupApiOptionsDropdowns($container, formData) {
    Object.values(formData.elements).forEach(async element => {
        // Only process non-dependent dropdowns with API source
        if (element.optionsSource === 'api' && element.optionsApi?.url && !element.dependentOn) {
            const $select = $container.find(`#${element.attributes?.id || element.id}`);
            if (!$select.length) return;
            
            const apiConfig = element.optionsApi;
            
            // Show loading
            $select.html('<option value="">Loading...</option>');
            
            try {
                const headers = apiConfig.headers ? JSON.parse(apiConfig.headers) : {};
                const response = await fetch(apiConfig.url, {
                    method: apiConfig.method || 'GET',
                    headers: {
                        'Content-Type': 'application/json',
                        ...headers
                    }
                });
                
                if (!response.ok) throw new Error('API request failed');
                
                const data = await response.json();
                
                // Get options array from data path
                let options = data;
                if (apiConfig.dataPath) {
                    const paths = apiConfig.dataPath.split('.');
                    for (const path of paths) {
                        options = options?.[path];
                    }
                }
                
                if (!Array.isArray(options)) {
                    throw new Error('API response is not an array');
                }
                
                // Populate dropdown
                $select.html('<option value="">Select an option...</option>');
                options.forEach(item => {
                    const value = item[apiConfig.valueField || 'id'];
                    const label = item[apiConfig.labelField || 'name'];
                    $select.append(`<option value="${value}">${label}</option>`);
                });
            } catch (error) {
                console.error('Failed to load options from API:', error);
                $select.html('<option value="">Failed to load options</option>');
            }
        }
    });
}

/**
 * Evaluates conditions for all conditional elements in the preview
 * Shows or hides elements based on their condition evaluation
 * @param {Object} formData - The form data object with elements
 * @returns {void}
 */
function evaluateAllConditions(formData) {
    console.log("Evaluating all conditions...");
    
    // Find all elements with conditions
    $cache.$previewContainer.find('[data-has-conditions="true"]').each(function() {
        const $element = $(this);
        const elementId = $element.attr('data-element-id');
        const element = formData.elements[elementId];
        
        console.log(`Evaluating conditions for element: ${elementId}`);
        
        if (element && element.conditions) {
            let shouldShow = evaluateConditionsForElement(element.conditions, formData, $cache.$previewContainer);
            console.log(`Element ${elementId} should show: ${shouldShow}`);
            
            if (shouldShow) {
                $element.show();
                // Re-enable required attribute when visible
                $element.find('input, select, textarea').each(function() {
                    const $input = $(this);
                    if ($input.data('was-required')) {
                        $input.prop('required', true);
                    }
                });
            } else {
                $element.hide();
                // Store and remove required attribute when hidden
                $element.find('input, select, textarea').each(function() {
                    const $input = $(this);
                    if ($input.prop('required')) {
                        $input.data('was-required', true);
                        $input.prop('required', false);
                    }
                    // Clear validation state
                    $input.removeClass('is-valid is-invalid');
                });
            }
        }
    });
}

/**
 * Evaluates conditions for a specific element
 * Supports both object-based (new) and array-based (legacy) condition formats
 * @param {Object|Array} conditions - Conditions configuration or array of conditions
 * @param {boolean} [conditions.enabled] - Whether conditions are enabled (object format)
 * @param {string} [conditions.logic] - 'all' or 'any' for group evaluation (object format)
 * @param {Array} [conditions.groups] - Condition groups (object format)
 * @param {Object} formData - The form data for looking up target elements
 * @returns {boolean} True if conditions are met (element should be shown)
 */
function evaluateConditionsForElement(conditions, formData, $container) {
    // If no conditions, always show
    if (!conditions) {
        return true;
    }
    
    console.log("Evaluating conditions:", JSON.stringify(conditions));
    
    // Handle new object-based conditions structure
    if (conditions.enabled !== undefined) {
        if (!conditions.enabled || !conditions.groups || conditions.groups.length === 0) {
            return true;
        }
        
        const mainLogic = conditions.logic || 'all';
        const groupResults = [];
        
        conditions.groups.forEach(group => {
            const groupOperator = group.operator || 'AND';
            const conditionResults = [];
            
            group.conditions.forEach(condition => {
                const result = evaluateSingleCondition(condition, formData, $container);
                conditionResults.push(result);
            });
            
            // Evaluate group result
            const groupResult = groupOperator === 'AND'
                ? conditionResults.every(r => r)
                : conditionResults.some(r => r);
            
            groupResults.push(groupResult);
        });
        
        // Evaluate final result based on main logic
        const finalResult = mainLogic === 'all'
            ? groupResults.every(r => r)
            : groupResults.some(r => r);
        
        console.log(`Final evaluation result: ${finalResult}`);
        return finalResult;
    }
    
    // Handle legacy array-based conditions
    if (Array.isArray(conditions) && conditions.length === 0) {
        return true;
    }
    
    // Default to true, ALL conditions must be met (AND logic)
    let result = true;
    
    const conditionsArray = Array.isArray(conditions) ? conditions : [];
    conditionsArray.forEach(condition => {
        const conditionMet = evaluateSingleCondition(condition, formData, $container);
        result = result && conditionMet;
    });
    
    console.log(`Final evaluation result: ${result}`);
    return result;
}

/**
 * Evaluates a single condition against form data
 * @param {Object} condition - The condition to evaluate
 * @param {string} condition.element - Target element ID
 * @param {string} condition.operator - Comparison operator
 * @param {string} condition.value - Value to compare against
 * @param {Object} formData - The form data for looking up elements
 * @returns {boolean} True if condition is met
 */
function evaluateSingleCondition(condition, formData, $container) {
    const targetElement = formData.elements[condition.element];
    if (!targetElement) {
        console.log(`Target element ${condition.element} not found`);
        return true; // If element not found, don't block
    }
    
    // Use provided container or default to preview container
    const $searchContainer = $container || $cache.$previewContainer;
    
    const targetElementId = `#${targetElement.attributes.id}`;
    const $targetField = $searchContainer.find(targetElementId);
    
    console.log(`Checking condition on field ${targetElementId}, operator: ${condition.operator}, value: ${condition.value}`);
    
    let conditionMet = false;
    let fieldValue = '';
    
    // Get field value based on type
    if (targetElement.type === 'checkbox' || targetElement.type === 'radio') {
        const name = targetElement.attributes.name;
        fieldValue = $searchContainer.find(`input[name="${name}"]:checked`).val() || '';
        const isChecked = $searchContainer.find(`input[name="${name}"]:checked`).length > 0;
        
        console.log(`Checkbox/Radio field ${name}, value: "${fieldValue}", isChecked: ${isChecked}`);
        
        if (condition.operator === 'is_checked') {
            return isChecked;
        } else if (condition.operator === 'is_not_checked') {
            return !isChecked;
        }
    } else {
        fieldValue = $targetField.val() || '';
        console.log(`Field ${targetElementId}, current value: "${fieldValue}"`);
    }
    
    // Evaluate based on operator
    switch (condition.operator) {
        case 'equals':
            conditionMet = fieldValue === condition.value;
            break;
        case 'not_equals':
            conditionMet = fieldValue !== condition.value;
            break;
        case 'contains':
            conditionMet = fieldValue.includes(condition.value);
            break;
        case 'not_contains':
            conditionMet = !fieldValue.includes(condition.value);
            break;
        case 'starts_with':
            conditionMet = fieldValue.startsWith(condition.value);
            break;
        case 'ends_with':
            conditionMet = fieldValue.endsWith(condition.value);
            break;
        case 'greater_than':
            conditionMet = parseFloat(fieldValue) > parseFloat(condition.value);
            break;
        case 'less_than':
            conditionMet = parseFloat(fieldValue) < parseFloat(condition.value);
            break;
        case 'is_empty':
            conditionMet = !fieldValue || fieldValue === '';
            break;
        case 'is_not_empty':
            conditionMet = fieldValue && fieldValue !== '';
            break;
        case 'is_checked':
            conditionMet = fieldValue === 'true' || fieldValue !== '';
            break;
        case 'is_not_checked':
            conditionMet = fieldValue === 'false' || fieldValue === '';
            break;
        default:
            conditionMet = true;
    }
    
    console.log(`Condition met: ${conditionMet}`);
    return conditionMet;
}

// Add extra CSS at runtime for the conditional logic expanded view
$('<style>')
    .text(`
        /* Enhanced Conditional Logic Area Styles */
        .conditions-expanded {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100vh;
            background-color: rgba(0,0,0,0.5);
            z-index: 1050;
            display: flex;
            align-items: center;
            justify-content: center;
        }
        
        .conditions-expanded-content {
            background-color: #f5f7fb;
            width: 90%;
            max-width: 1200px;
            max-height: 90vh;
            overflow-y: auto;
            padding: 30px;
            border-radius: 12px;
            box-shadow: 0 0 30px rgba(0,0,0,0.3);
        }
        
        .conditions-expanded-header {
            border-bottom: 1px solid #dee2e6;
            padding-bottom: 15px;
            margin-bottom: 20px;
        }
        
        .conditions-expanded .flow-canvas {
            min-height: 400px;
            padding: 40px;
        }
        
        .conditions-expanded .flow-node {
            max-width: 800px;
            margin: 0 auto;
            transition: all 0.3s ease;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
            border-radius: 10px;
        }
        
        .conditions-expanded .flow-node:hover {
            transform: translateY(-5px);
            box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
        }
        
        .conditions-expanded .condition-group {
            padding: 20px;
            margin-bottom: 20px;
        }
        
        .conditions-expanded .condition-rows {
            padding: 0 0 0 20px;
        }
        
        .conditions-expanded .condition-row {
            margin-bottom: 20px;
            padding: 20px;
        }
        
        .conditions-expanded #condition-live-preview {
            padding: 20px;
            margin-top: 30px;
        }
        
        .conditions-expanded .flow-connector {
            height: 60px;
        }
        
        .conditions-expanded .flow-connector-line {
            width: 3px;
        }
        
        .conditions-expanded .flow-connector-label {
            padding: 4px 16px;
            font-size: 13px;
        }
        
        /* Specific improvements for condition rows */
        .condition-row {
            display: flex;
            flex-wrap: wrap;
            gap: 10px;
            align-items: center;
            background-color: #f8f9fa;
            border-radius: 8px;
            padding: 15px;
            transition: all 0.2s ease;
        }
        
        .condition-row:hover {
            background-color: #f0f4ff;
            box-shadow: 0 3px 8px rgba(0,0,0,0.08);
        }
        
        .condition-row .form-select,
        .condition-row .form-control {
            flex: 1;
            min-width: 120px;
            border: 1px solid #dee2e6;
            box-shadow: none;
        }
        
        .condition-row .form-select:focus,
        .condition-row .form-control:focus {
            border-color: #4361ee;
            box-shadow: 0 0 0 3px rgba(67, 97, 238, 0.15);
        }
        
        .condition-row .remove-condition {
            flex: 0 0 auto;
        }
        
        /* Responsive adjustments for condition logic */
        @media (max-width: 768px) {
            .condition-row {
                flex-direction: column;
                align-items: stretch;
            }
            
            .condition-row .form-select,
            .condition-row .form-control {
                width: 100%;
                margin-bottom: 10px;
            }
        }
        
        /* Dark mode support for expanded view */
        body.dark-mode .conditions-expanded {
            background-color: rgba(0,0,0,0.7);
        }
        
        body.dark-mode .conditions-expanded-content {
            background-color: #121624;
            color: #e6e7ff;
        }
        
        body.dark-mode .conditions-expanded-header {
            border-color: #373e59;
        }
        
        body.dark-mode .conditions-expanded .flow-canvas {
            background-color: #232942;
        }
        
        body.dark-mode .conditions-expanded .condition-group {
            background-color: #1a1f35;
            border-color: #373e59;
        }
        
        /* Button ripple effect */
        .btn-ripple {
            position: absolute;
            width: 20px;
            height: 20px;
            background: rgba(255, 255, 255, 0.4);
            border-radius: 50%;
            transform: translate(-50%, -50%) scale(0);
            animation: ripple-animation 0.7s ease-out;
            pointer-events: none;
        }
        
        @keyframes ripple-animation {
            to {
                transform: translate(-50%, -50%) scale(20);
                opacity: 0;
            }
        }
        
        /* Loading overlay */
        .loading-overlay {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(255, 255, 255, 0.8);
            display: none;
            justify-content: center;
            align-items: center;
            z-index: 1000;
        }
        
        .loading-overlay.active {
            display: flex;
        }
        
        .loading-spinner {
            width: 40px;
            height: 40px;
            border: 4px solid #f3f3f3;
            border-top: 4px solid #4361ee;
            border-radius: 50%;
            animation: spin 1s linear infinite;
        }
        
        @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }
    `)
    .appendTo('head');

/**
 * Calculates and displays form statistics
 * @returns {Object} Statistics object
 */
function calculateFormStats() {
    const stats = {
        sections: Object.keys(formSections).length,
        elements: Object.keys(formElements).length,
        required: 0,
        conditions: 0,
        options: 0,
        elementTypes: {},
        validations: {
            pattern: 0,
            minLength: 0,
            maxLength: 0,
            min: 0,
            max: 0
        }
    };
    
    // Analyze each element
    Object.values(formElements).forEach(element => {
        // Count element types
        const type = element.type || 'unknown';
        stats.elementTypes[type] = (stats.elementTypes[type] || 0) + 1;
        
        // Count required fields
        if (element.required) {
            stats.required++;
        }
        
        // Count conditions
        if (element.conditions) {
            if (element.conditions.enabled && element.conditions.groups) {
                element.conditions.groups.forEach(group => {
                    if (group.conditions) {
                        stats.conditions += group.conditions.length;
                    }
                });
            } else if (Array.isArray(element.conditions)) {
                stats.conditions += element.conditions.length;
            }
        }
        
        // Count options (for select, radio, checkbox)
        if (element.options && Array.isArray(element.options)) {
            stats.options += element.options.length;
        }
        
        // Count validations
        if (element.validation) {
            if (element.validation.pattern) stats.validations.pattern++;
            if (element.validation.minLength) stats.validations.minLength++;
            if (element.validation.maxLength) stats.validations.maxLength++;
            if (element.validation.min) stats.validations.min++;
            if (element.validation.max) stats.validations.max++;
        }
    });
    
    // Calculate form data size
    const formData = {
        formTitle: $('#formTitle').val(),
        formSections: formSections,
        formElements: formElements
    };
    const jsonSize = new Blob([JSON.stringify(formData)]).size;
    stats.size = (jsonSize / 1024).toFixed(2);
    
    return stats;
}

/**
 * Updates the statistics modal with current form data
 */
function updateFormStatsModal() {
    const stats = calculateFormStats();
    
    // Update main stats
    $('#stat-sections').text(stats.sections);
    $('#stat-elements').text(stats.elements);
    $('#stat-required').text(stats.required);
    $('#stat-conditions').text(stats.conditions);
    $('#stat-options').text(stats.options);
    $('#stat-size').text(stats.size + ' KB');
    
    // Update element types list
    const $typesList = $('#stat-element-types').empty();
    const typeIcons = {
        input: 'fa-i-cursor',
        textarea: 'fa-align-left',
        select: 'fa-caret-square-down',
        checkbox: 'fa-check-square',
        radio: 'fa-dot-circle',
        header: 'fa-heading',
        paragraph: 'fa-paragraph',
        divider: 'fa-minus',
        button: 'fa-hand-pointer'
    };
    
    Object.entries(stats.elementTypes).forEach(([type, count]) => {
        const icon = typeIcons[type] || 'fa-cube';
        const typeName = type.charAt(0).toUpperCase() + type.slice(1);
        $typesList.append(`
            <li class="list-group-item d-flex justify-content-between align-items-center">
                <span><i class="fas ${icon} me-2 text-primary"></i>${typeName}</span>
                <span class="badge bg-primary rounded-pill">${count}</span>
            </li>
        `);
    });
    
    if (Object.keys(stats.elementTypes).length === 0) {
        $typesList.append('<li class="list-group-item text-muted text-center">No elements yet</li>');
    }
    
    // Update validations list
    const $validationsList = $('#stat-validations').empty();
    const validationLabels = {
        pattern: { label: 'Pattern Rules', icon: 'fa-fingerprint' },
        minLength: { label: 'Min Length', icon: 'fa-text-width' },
        maxLength: { label: 'Max Length', icon: 'fa-text-width' },
        min: { label: 'Min Value', icon: 'fa-less-than' },
        max: { label: 'Max Value', icon: 'fa-greater-than' }
    };
    
    let hasValidations = false;
    Object.entries(stats.validations).forEach(([key, count]) => {
        if (count > 0) {
            hasValidations = true;
            const { label, icon } = validationLabels[key];
            $validationsList.append(`
                <li class="list-group-item d-flex justify-content-between align-items-center">
                    <span><i class="fas ${icon} me-2 text-warning"></i>${label}</span>
                    <span class="badge bg-warning text-dark rounded-pill">${count}</span>
                </li>
            `);
        }
    });
    
    if (!hasValidations) {
        $validationsList.append('<li class="list-group-item text-muted text-center">No validations set</li>');
    }
}

// Form Statistics Modal handlers
$(document).ready(function() {
    // Update stats when modal opens
    $('#formStatsModal').on('show.bs.modal', function() {
        updateFormStatsModal();
    });
    
    // Refresh button
    $('#refresh-stats').on('click', function() {
        const $icon = $(this).find('i');
        $icon.addClass('fa-spin');
        
        setTimeout(() => {
            updateFormStatsModal();
            $icon.removeClass('fa-spin');
            showSwalToast('Statistics refreshed!', 'success');
        }, 300);
    });
    
    // ============================================
    // Form Header (Google Forms Style) Setup
    // ============================================
    
    // Auto-resize description textarea
    const $descTextarea = $('#formDescription');
    
    function autoResizeTextarea() {
        $descTextarea.css('height', 'auto');
        $descTextarea.css('height', $descTextarea[0].scrollHeight + 'px');
    }
    
    $descTextarea.on('input', autoResizeTextarea);
    
    // Sync form title with settings modal
    $('#formTitle').on('input', function() {
        const title = $(this).val();
        $('#form-title').val(title);
    });
    
    $('#form-title').on('input', function() {
        const title = $(this).val();
        $('#formTitle').val(title);
    });
    
    // Sync form description with settings modal
    $('#formDescription').on('input', function() {
        const desc = $(this).val();
        $('#form-description').val(desc);
    });
    
    $('#form-description').on('input', function() {
        const desc = $(this).val();
        $('#formDescription').val(desc);
        autoResizeTextarea();
    });
});

// ============================================
// BULK SELECTION OPERATIONS
// ============================================

/**
 * Track bulk selection mode state
 */
let bulkSelectMode = false;
let selectedElements = new Set();

/**
 * Toggles bulk selection mode on/off
 */
function toggleBulkSelectMode() {
    bulkSelectMode = !bulkSelectMode;
    
    if (bulkSelectMode) {
        enterBulkSelectMode();
    } else {
        exitBulkSelectMode();
    }
}

/**
 * Enters bulk selection mode
 */
function enterBulkSelectMode() {
    bulkSelectMode = true;
    selectedElements.clear();
    
    // Update UI
    $('#bulk-select-toggle').addClass('active btn-warning').removeClass('btn-outline-light');
    $('#bulk-actions-bar').slideDown(200);
    $('#form-canvas').addClass('bulk-select-mode');
    
    // Add checkboxes to all elements (use canvas-element class)
    $('.canvas-element').each(function() {
        const $elem = $(this);
        const elemId = $elem.attr('id');
        if (!$elem.find('.bulk-checkbox').length && elemId) {
            $elem.prepend(`
                <div class="bulk-checkbox-wrapper">
                    <input type="checkbox" class="bulk-checkbox form-check-input" 
                           data-element-id="${elemId}" />
                </div>
            `);
        }
        $elem.find('.bulk-checkbox-wrapper').show();
    });
    
    updateBulkSelectionCount();
    showSwalToast('Bulk select mode enabled. Click elements to select.', 'info');
}

/**
 * Exits bulk selection mode
 */
function exitBulkSelectMode() {
    bulkSelectMode = false;
    selectedElements.clear();
    
    // Update UI
    $('#bulk-select-toggle').removeClass('active btn-warning').addClass('btn-outline-light');
    $('#bulk-actions-bar').slideUp(200);
    $('#form-canvas').removeClass('bulk-select-mode');
    
    // Remove selection styling and hide checkboxes
    $('.canvas-element').removeClass('bulk-selected');
    $('.bulk-checkbox-wrapper').hide();
    $('.bulk-checkbox').prop('checked', false);
    
    updateBulkSelectionCount();
}

/**
 * Toggles selection of a single element
 * @param {string} elementId - Element ID to toggle
 */
function toggleElementSelection(elementId) {
    if (selectedElements.has(elementId)) {
        selectedElements.delete(elementId);
        $(`#${elementId}`).removeClass('bulk-selected');
        $(`.bulk-checkbox[data-element-id="${elementId}"]`).prop('checked', false);
    } else {
        selectedElements.add(elementId);
        $(`#${elementId}`).addClass('bulk-selected');
        $(`.bulk-checkbox[data-element-id="${elementId}"]`).prop('checked', true);
    }
    updateBulkSelectionCount();
}

/**
 * Selects all elements on the canvas
 */
function selectAllElements() {
    $('.canvas-element').each(function() {
        const elemId = $(this).attr('id');
        if (elemId && elemId.startsWith('element-')) {
            selectedElements.add(String(elemId));
            $(this).addClass('bulk-selected');
            $(this).find('.bulk-checkbox').prop('checked', true);
        }
    });
    updateBulkSelectionCount();
}

/**
 * Deselects all elements
 */
function deselectAllElements() {
    selectedElements.clear();
    $('.canvas-element').removeClass('bulk-selected');
    $('.bulk-checkbox').prop('checked', false);
    updateBulkSelectionCount();
}

/**
 * Updates the selected count display
 */
function updateBulkSelectionCount() {
    const count = selectedElements.size;
    $('#bulk-selected-count').text(`${count} selected`);
    
    // Enable/disable action buttons based on selection
    const hasSelection = count > 0;
    $('#bulk-duplicate, #bulk-move-section, #bulk-delete').prop('disabled', !hasSelection);
}

/**
 * Duplicates all selected elements
 */
async function bulkDuplicateElements() {
    if (selectedElements.size === 0) {
        showWarningAlert('No Selection', 'Please select elements to duplicate.');
        return;
    }
    
    saveToHistory();
    
    let duplicatedCount = 0;
    selectedElements.forEach(elemId => {
        if (formElements[elemId]) {
            duplicateElement(elemId);
            duplicatedCount++;
        }
    });
    
    showSuccessAlert('Duplicated', `${duplicatedCount} element(s) duplicated successfully.`);
    exitBulkSelectMode();
}

/**
 * Shows move to section modal
 */
function showMoveToSectionModal() {
    if (selectedElements.size === 0) {
        showWarningAlert('No Selection', 'Please select elements to move.');
        return;
    }
    
    // Populate section dropdown
    const $select = $('#bulk-target-section').empty();
    Object.keys(formSections).forEach(sectionId => {
        const section = formSections[sectionId];
        $select.append(`<option value="${sectionId}">Section ${sectionId}: ${section.title || 'Untitled'}</option>`);
    });
    
    const modal = new bootstrap.Modal('#moveSectionModal');
    modal.show();
}

/**
 * Moves selected elements to target section
 */
function bulkMoveToSection() {
    const targetSection = $('#bulk-target-section').val();
    if (!targetSection) return;
    
    saveToHistory();
    
    let movedCount = 0;
    selectedElements.forEach(elemId => {
        if (formElements[elemId]) {
            // Update element's section
            const oldSection = formElements[elemId].section;
            formElements[elemId].section = parseInt(targetSection);
            
            // Remove from old section's element list if tracked
            if (formSections[oldSection] && formSections[oldSection].elements) {
                const idx = formSections[oldSection].elements.indexOf(elemId);
                if (idx > -1) formSections[oldSection].elements.splice(idx, 1);
            }
            
            // Add to new section's element list if tracked
            if (formSections[targetSection] && formSections[targetSection].elements) {
                if (!formSections[targetSection].elements.includes(elemId)) {
                    formSections[targetSection].elements.push(elemId);
                }
            }
            
            // Move DOM element
            const $elem = $(`#${elemId}`);
            const $targetDropzone = $(`.form-section[data-section-id="${targetSection}"]`);
            if ($targetDropzone.length) {
                $elem.appendTo($targetDropzone);
            }
            
            movedCount++;
        }
    });
    
    bootstrap.Modal.getInstance('#moveSectionModal').hide();
    showSuccessAlert('Moved', `${movedCount} element(s) moved to Section ${targetSection}.`);
    exitBulkSelectMode();
    
    // Trigger auto-save
    if (typeof autoSaveForm === 'function') {
        autoSaveForm();
    }
}

/**
 * Deletes all selected elements
 */
async function bulkDeleteElements() {
    if (selectedElements.size === 0) {
        showWarningAlert('No Selection', 'Please select elements to delete.');
        return;
    }
    
    const confirmed = await showDeleteConfirm(
        'Delete Selected Elements',
        `Are you sure you want to delete ${selectedElements.size} selected element(s)? This action cannot be undone.`
    );
    
    if (!confirmed) return;
    
    saveToHistory();
    
    let deletedCount = 0;
    selectedElements.forEach(elemId => {
        if (formElements[elemId]) {
            // Remove from DOM
            $(`#${elemId}`).remove();
            
            // Remove from formElements
            delete formElements[elemId];
            
            // Remove from section's element list
            Object.values(formSections).forEach(section => {
                if (section.elements) {
                    const idx = section.elements.indexOf(elemId);
                    if (idx > -1) section.elements.splice(idx, 1);
                }
            });
            
            deletedCount++;
        }
    });
    
    showSuccessAlert('Deleted', `${deletedCount} element(s) deleted successfully.`);
    exitBulkSelectMode();
    
    // Clear selection in properties panel
    if (typeof clearElementSelection === 'function') {
        clearElementSelection();
    }
    
    // Trigger auto-save
    if (typeof autoSaveForm === 'function') {
        autoSaveForm();
    }
}

// Bulk Selection Event Handlers
$(document).ready(function() {
    // Toggle bulk select mode
    $('#bulk-select-toggle').on('click', toggleBulkSelectMode);
    
    // Keyboard shortcut Ctrl+B
    $(document).on('keydown', function(e) {
        if (e.ctrlKey && e.key === 'b') {
            e.preventDefault();
            toggleBulkSelectMode();
        }
    });
    
    // Checkbox click
    $(document).on('change', '.bulk-checkbox', function(e) {
        e.stopPropagation();
        const elemId = $(this).data('element-id');
        toggleElementSelection(String(elemId));
    });
    
    // Click on element in bulk mode
    $(document).on('click', '.canvas-element', function(e) {
        if (bulkSelectMode && !$(e.target).hasClass('bulk-checkbox')) {
            const elemId = $(this).attr('id');
            if (elemId) {
                toggleElementSelection(String(elemId));
            }
        }
    });
    
    // Select/Deselect All
    $('#bulk-select-all').on('click', selectAllElements);
    $('#bulk-deselect-all').on('click', deselectAllElements);
    
    // Bulk Actions
    $('#bulk-duplicate').on('click', bulkDuplicateElements);
    $('#bulk-move-section').on('click', showMoveToSectionModal);
    $('#bulk-move-confirm').on('click', bulkMoveToSection);
    $('#bulk-delete').on('click', bulkDeleteElements);
    
    // Cancel bulk mode
    $('#bulk-cancel').on('click', exitBulkSelectMode);
});

// Add CSS for bulk select mode
$('<style>')
    .text(`
        /* Bulk Select Mode Styles */
        .bulk-actions-bar {
            position: fixed;
            bottom: 0;
            left: 0;
            right: 0;
            background: linear-gradient(135deg, #1e3a5f 0%, #2d5a87 100%);
            padding: 12px 20px;
            box-shadow: 0 -4px 20px rgba(0,0,0,0.3);
            z-index: 1050;
            border-top: 2px solid #4a90d9;
        }
        
        .bulk-actions-bar .badge {
            font-size: 1rem;
            padding: 8px 16px;
        }
        
        #bulk-select-toggle.active {
            background: #ffc107 !important;
            border-color: #ffc107 !important;
            color: #000 !important;
        }
        
        .bulk-select-mode .canvas-element {
            cursor: pointer;
            transition: all 0.2s ease;
            position: relative;
        }
        
        .bulk-select-mode .canvas-element:hover {
            background: rgba(67, 97, 238, 0.1);
        }
        
        .bulk-select-mode .canvas-element.bulk-selected {
            background: rgba(67, 97, 238, 0.15);
            border-color: #4361ee !important;
            box-shadow: 0 0 0 2px rgba(67, 97, 238, 0.3);
        }
        
        .bulk-checkbox-wrapper {
            position: absolute;
            top: 8px;
            left: 8px;
            z-index: 10;
            display: none;
        }
        
        .bulk-select-mode .bulk-checkbox-wrapper {
            display: block;
        }
        
        .bulk-checkbox {
            width: 20px;
            height: 20px;
            cursor: pointer;
            border: 2px solid #4361ee;
        }
        
        .bulk-checkbox:checked {
            background-color: #4361ee;
            border-color: #4361ee;
        }
        
        /* Disable normal element selection in bulk mode */
        .bulk-select-mode .canvas-element .element-actions {
            pointer-events: none;
            opacity: 0.5;
        }
        
        /* Animation for bulk bar */
        .bulk-actions-bar button {
            transition: transform 0.1s ease;
        }
        
        .bulk-actions-bar button:active {
            transform: scale(0.95);
        }
        
        /* Canvas Search Styles */
        .canvas-search-bar {
            background: #f8f9fa;
            padding: 10px;
            border-radius: 8px;
            border: 1px solid #e0e0e0;
        }
        
        .canvas-element.search-highlight {
            background: rgba(255, 193, 7, 0.3) !important;
            border-color: #ffc107 !important;
            box-shadow: 0 0 0 3px rgba(255, 193, 7, 0.4);
        }
        
        .canvas-element.search-current {
            background: rgba(255, 193, 7, 0.5) !important;
            border-color: #ff9800 !important;
            box-shadow: 0 0 0 4px rgba(255, 152, 0, 0.5);
        }
        
        .canvas-element.search-hidden {
            display: none !important;
        }
        
        .search-results-info {
            display: flex;
            align-items: center;
        }
    `)
    .appendTo('head');

// ============================================
// CANVAS SEARCH FUNCTIONALITY
// ============================================

/**
 * Canvas search state
 */
let canvasSearchResults = [];
let currentSearchIndex = -1;

/**
 * Performs search on canvas elements
 * @param {string} query - Search query
 * @param {string} typeFilter - Element type filter
 */
function searchCanvasElements(query, typeFilter) {
    // Clear previous highlights
    $('.canvas-element').removeClass('search-highlight search-current search-hidden');
    canvasSearchResults = [];
    currentSearchIndex = -1;
    
    const searchQuery = query.toLowerCase().trim();
    
    // If no search criteria, show all and hide info
    if (!searchQuery && !typeFilter) {
        $('#canvas-search-info').hide();
        return;
    }
    
    // Search through form elements
    $('.canvas-element').each(function() {
        const $elem = $(this);
        const elemId = $elem.data('id');
        const elemData = formElements[elemId];
        
        if (!elemData) return;
        
        let matches = true;
        
        // Type filter
        if (typeFilter && elemData.type !== typeFilter) {
            matches = false;
        }
        
        // Text search
        if (searchQuery && matches) {
            const searchableText = [
                elemData.label || '',
                elemData.attributes?.placeholder || '',
                elemData.attributes?.name || '',
                elemData.attributes?.id || '',
                elemData.content || '',
                elemData.type || ''
            ].join(' ').toLowerCase();
            
            if (!searchableText.includes(searchQuery)) {
                matches = false;
            }
        }
        
        if (matches) {
            $elem.addClass('search-highlight');
            canvasSearchResults.push($elem);
        } else if (searchQuery || typeFilter) {
            // Only hide if there's an active filter
            $elem.addClass('search-hidden');
        }
    });
    
    // Update results info
    const count = canvasSearchResults.length;
    $('#canvas-search-count').text(count);
    $('#canvas-search-info').show();
    
    // Highlight first result
    if (count > 0) {
        navigateToSearchResult(0);
    }
}

/**
 * Navigates to a specific search result
 * @param {number} index - Result index
 */
function navigateToSearchResult(index) {
    if (canvasSearchResults.length === 0) return;
    
    // Wrap around
    if (index < 0) index = canvasSearchResults.length - 1;
    if (index >= canvasSearchResults.length) index = 0;
    
    // Remove current highlight
    $('.canvas-element').removeClass('search-current');
    
    // Add current highlight
    currentSearchIndex = index;
    const $current = canvasSearchResults[index];
    $current.addClass('search-current');
    
    // Scroll to element
    $current[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
    
    // Update counter display
    $('#canvas-search-count').text(`${index + 1}/${canvasSearchResults.length}`);
    
    // Switch to correct section tab if needed
    const sectionId = $current.closest('.form-section').data('section');
    if (sectionId) {
        $(`#section-${sectionId}-tab`).tab('show');
    }
}

/**
 * Clears canvas search
 */
function clearCanvasSearch() {
    $('#canvas-search').val('');
    $('#canvas-filter-type').val('');
    $('.canvas-element').removeClass('search-highlight search-current search-hidden');
    $('#canvas-search-info').hide();
    canvasSearchResults = [];
    currentSearchIndex = -1;
}

// Canvas Search Event Handlers
$(document).ready(function() {
    // Debounced search input
    let searchTimeout;
    $('#canvas-search').on('input', function() {
        clearTimeout(searchTimeout);
        const query = $(this).val();
        const typeFilter = $('#canvas-filter-type').val();
        
        searchTimeout = setTimeout(() => {
            searchCanvasElements(query, typeFilter);
        }, 200);
    });
    
    // Type filter change
    $('#canvas-filter-type').on('change', function() {
        const query = $('#canvas-search').val();
        const typeFilter = $(this).val();
        searchCanvasElements(query, typeFilter);
    });
    
    // Clear search
    $('#canvas-search-clear').on('click', clearCanvasSearch);
    
    // Navigate results
    $('#canvas-search-prev').on('click', function() {
        navigateToSearchResult(currentSearchIndex - 1);
    });
    
    $('#canvas-search-next').on('click', function() {
        navigateToSearchResult(currentSearchIndex + 1);
    });
    
    // Keyboard shortcuts for search
    $(document).on('keydown', function(e) {
        // Ctrl+F to focus search
        if (e.ctrlKey && e.key === 'f') {
            // Only if not in an input already
            if (!$(e.target).is('input, textarea')) {
                e.preventDefault();
                $('#canvas-search').focus().select();
            }
        }
        
        // Enter/Shift+Enter to navigate results when search is focused
        if ($('#canvas-search').is(':focus') && canvasSearchResults.length > 0) {
            if (e.key === 'Enter') {
                e.preventDefault();
                if (e.shiftKey) {
                    navigateToSearchResult(currentSearchIndex - 1);
                } else {
                    navigateToSearchResult(currentSearchIndex + 1);
                }
            }
            
            // Escape to clear search
            if (e.key === 'Escape') {
                clearCanvasSearch();
                $('#canvas-search').blur();
            }
        }
    });
});

// Version History Styles
$('<style>')
    .text(`
        /* Version History Styles */
        .version-item {
            transition: all 0.2s ease;
            border-left: 3px solid transparent;
        }
        
        .version-item:hover {
            border-left-color: #4361ee;
            background: #f8f9fa;
        }
        
        .version-item .version-actions {
            opacity: 0;
            transition: opacity 0.2s ease;
        }
        
        .version-item:hover .version-actions {
            opacity: 1;
        }
        
        .version-list {
            max-height: 400px;
            overflow-y: auto;
        }
        
        .version-info small {
            display: block;
            margin-top: 2px;
        }
        
        /* Dark mode support */
        body.dark-mode .version-item:hover {
            background: #2d3748;
        }
        
        body.dark-mode .version-item .badge.bg-light {
            background: #4a5568 !important;
            color: #e2e8f0 !important;
        }
        
        /* Element Lock Styles */
        .element-locked {
            position: relative;
            opacity: 0.85;
            border: 2px dashed #6c757d !important;
            background: repeating-linear-gradient(
                45deg,
                transparent,
                transparent 10px,
                rgba(108, 117, 125, 0.05) 10px,
                rgba(108, 117, 125, 0.05) 20px
            ) !important;
        }
        
        .element-locked::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: transparent;
            z-index: 5;
            cursor: not-allowed;
        }
        
        .element-locked .element-actions {
            z-index: 10;
        }
        
        .element-locked .lock-element {
            color: #dc3545 !important;
            background: rgba(220, 53, 69, 0.1) !important;
        }
        
        .lock-element.locked i {
            color: #dc3545;
        }
        
        .element-locked .move-element-up,
        .element-locked .move-element-down,
        .element-locked .delete-element {
            opacity: 0.4;
            pointer-events: none;
        }
        
        .element-locked::after {
            content: '\\f023';
            font-family: 'Font Awesome 5 Free';
            font-weight: 900;
            position: absolute;
            top: 8px;
            right: 8px;
            color: #6c757d;
            font-size: 12px;
            z-index: 6;
        }
        
        /* Lock indicator in properties */
        #lock-indicator {
            border-left: 4px solid #ffc107;
        }
    `)
    .appendTo('head');
// =====================================================
// DEPENDENCIES MAP FUNCTIONALITY
// =====================================================

/**
 * Initializes the dependencies map functionality
 */
function initializeDependenciesMap() {
    // View toggle buttons
    $(document).on('click', '#dep-view-list, #dep-view-diagram', function() {
        const view = $(this).data('view');
        
        // Update button states
        $('#dep-view-list, #dep-view-diagram').removeClass('active');
        $(this).addClass('active');
        
        // Show appropriate view
        if (view === 'list') {
            $('#dependencies-list-view').show();
            $('#dependencies-diagram-view').hide();
        } else {
            $('#dependencies-list-view').hide();
            $('#dependencies-diagram-view').show();
            renderDependenciesDiagram();
        }
    });
    
    // Populate when modal opens
    $('#dependenciesModal').on('show.bs.modal', function() {
        populateDependenciesMap();
    });
    
    // Navigate to element from dependencies table
    $(document).on('click', '.dep-goto-element', function() {
        const elementId = $(this).data('element-id');
        if (elementId && formElements[elementId]) {
            $('#dependenciesModal').modal('hide');
            
            // Navigate to the element's section and select it
            const element = formElements[elementId];
            if (element.section) {
                $(`#section-${element.section}-tab`).tab('show');
            }
            
            setTimeout(() => {
                const $element = $(`#${elementId}`);
                if ($element.length) {
                    $element[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
                    selectElement($element);
                }
            }, 300);
        }
    });
    
    // Edit condition from dependencies table
    $(document).on('click', '.dep-edit-condition', function() {
        const elementId = $(this).data('element-id');
        if (elementId && formElements[elementId]) {
            $('#dependenciesModal').modal('hide');
            
            const element = formElements[elementId];
            if (element.section) {
                $(`#section-${element.section}-tab`).tab('show');
            }
            
            setTimeout(() => {
                const $element = $(`#${elementId}`);
                if ($element.length) {
                    selectElement($element);
                    // Switch to conditions tab
                    $('#conditions-tab').click();
                }
            }, 300);
        }
    });
}

/**
 * Populates the dependencies map with all form dependencies
 */
function populateDependenciesMap() {
    const dependencies = getAllDependencies();
    const $tbody = $('#dependencies-table-body');
    const $noMsg = $('#no-dependencies-msg');
    
    $tbody.empty();
    
    if (dependencies.length === 0) {
        $noMsg.show();
        $('#dep-total-count').text('0');
        $('#dep-element-count').text('0');
        return;
    }
    
    $noMsg.hide();
    
    // Track unique elements with dependencies
    const elementsWithDeps = new Set();
    
    dependencies.forEach(dep => {
        elementsWithDeps.add(dep.elementId);
        
        const $row = $(`
            <tr>
                <td>
                    <div class="d-flex align-items-center">
                        <i class="fas fa-circle text-success me-2 small"></i>
                        <span class="fw-medium">${dep.elementLabel}</span>
                    </div>
                    <small class="text-muted">${dep.elementType}</small>
                </td>
                <td>
                    <div class="d-flex align-items-center">
                        <i class="fas fa-circle text-primary me-2 small"></i>
                        <span>${dep.sourceLabel}</span>
                    </div>
                    <small class="text-muted">${dep.sourceId}</small>
                </td>
                <td>
                    <span class="badge bg-light text-dark border">
                        ${formatConditionText(dep.operator, dep.value)}
                    </span>
                </td>
                <td>
                    <div class="btn-group btn-group-sm">
                        <button class="btn btn-outline-primary dep-goto-element" data-element-id="${dep.elementId}" title="Go to element">
                            <i class="fas fa-crosshairs"></i>
                        </button>
                        <button class="btn btn-outline-secondary dep-edit-condition" data-element-id="${dep.elementId}" title="Edit condition">
                            <i class="fas fa-edit"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `);
        
        $tbody.append($row);
    });
    
    $('#dep-total-count').text(dependencies.length);
    $('#dep-element-count').text(elementsWithDeps.size);
}

/**
 * Gets all dependencies from form elements
 * @returns {Array} Array of dependency objects
 */
function getAllDependencies() {
    const dependencies = [];
    
    for (const [elementId, element] of Object.entries(formElements)) {
        if (element.conditions && element.conditions.enabled) {
            // Check for groups-based conditions
            if (element.conditions.groups && element.conditions.groups.length > 0) {
                element.conditions.groups.forEach(group => {
                    if (group.conditions && group.conditions.length > 0) {
                        group.conditions.forEach(condition => {
                            if (condition.element) {
                                const sourceElement = formElements[condition.element];
                                dependencies.push({
                                    elementId: elementId,
                                    elementLabel: element.label || elementId,
                                    elementType: element.type,
                                    sourceId: condition.element,
                                    sourceLabel: sourceElement ? sourceElement.label : condition.element,
                                    operator: condition.operator,
                                    value: condition.value
                                });
                            }
                        });
                    }
                });
            }
            // Check for direct conditions array (legacy format)
            if (Array.isArray(element.conditions) && element.conditions.length > 0) {
                element.conditions.forEach(condition => {
                    if (condition.element) {
                        const sourceElement = formElements[condition.element];
                        dependencies.push({
                            elementId: elementId,
                            elementLabel: element.label || elementId,
                            elementType: element.type,
                            sourceId: condition.element,
                            sourceLabel: sourceElement ? sourceElement.label : condition.element,
                            operator: condition.operator,
                            value: condition.value
                        });
                    }
                });
            }
        }
    }
    
    return dependencies;
}

/**
 * Formats condition operator and value into readable text
 * @param {string} operator - The condition operator
 * @param {string} value - The condition value
 * @returns {string} Formatted condition text
 */
function formatConditionText(operator, value) {
    const operators = {
        'equals': '=',
        'not_equals': '≠',
        'contains': 'contains',
        'not_contains': 'not contains',
        'starts_with': 'starts with',
        'ends_with': 'ends with',
        'greater_than': '>',
        'less_than': '<',
        'is_checked': 'is checked',
        'is_not_checked': 'is not checked',
        'is_empty': 'is empty',
        'is_not_empty': 'is not empty'
    };
    
    const op = operators[operator] || operator;
    
    if (operator === 'is_checked' || operator === 'is_not_checked' || 
        operator === 'is_empty' || operator === 'is_not_empty') {
        return op;
    }
    
    return `${op} "${value || ''}"`;
}

/**
 * Renders the visual dependency diagram
 */
function renderDependenciesDiagram() {
    const dependencies = getAllDependencies();
    const $diagram = $('#dependencies-diagram');
    
    $diagram.empty();
    
    if (dependencies.length === 0) {
        $diagram.html(`
            <div class="text-center text-muted py-5">
                <i class="fas fa-unlink fa-3x mb-3 opacity-50"></i>
                <p>No dependencies to visualize.</p>
            </div>
        `);
        return;
    }
    
    // Group by source element
    const bySource = {};
    const dependents = new Set();
    
    dependencies.forEach(dep => {
        if (!bySource[dep.sourceId]) {
            bySource[dep.sourceId] = {
                label: dep.sourceLabel,
                dependents: []
            };
        }
        bySource[dep.sourceId].dependents.push(dep);
        dependents.add(dep.elementId);
    });
    
    // Build visual diagram
    const $diagramContent = $('<div>').addClass('dependency-diagram-content');
    
    Object.entries(bySource).forEach(([sourceId, sourceData]) => {
        const $sourceGroup = $('<div>').addClass('dependency-group mb-4');
        
        // Source node
        const $sourceNode = $(`
            <div class="dependency-node source-node">
                <div class="node-content">
                    <i class="fas fa-database me-2 text-primary"></i>
                    <strong>${sourceData.label}</strong>
                    <small class="d-block text-muted mt-1">${sourceId}</small>
                </div>
            </div>
        `);
        
        // Connections container
        const $connections = $('<div>').addClass('dependency-connections');
        
        sourceData.dependents.forEach(dep => {
            const $connection = $(`
                <div class="dependency-connection">
                    <div class="connection-line">
                        <i class="fas fa-long-arrow-alt-right text-muted"></i>
                        <span class="condition-badge">${formatConditionText(dep.operator, dep.value)}</span>
                        <i class="fas fa-long-arrow-alt-right text-muted"></i>
                    </div>
                    <div class="dependency-node dependent-node">
                        <div class="node-content">
                            <i class="fas fa-eye me-2 text-success"></i>
                            <span>${dep.elementLabel}</span>
                            <small class="d-block text-muted mt-1">${dep.elementType}</small>
                        </div>
                    </div>
                </div>
            `);
            $connections.append($connection);
        });
        
        $sourceGroup.append($sourceNode, $connections);
        $diagramContent.append($sourceGroup);
    });
    
    $diagram.append($diagramContent);
}

// Initialize dependencies map when document is ready
$(document).ready(function() {
    initializeDependenciesMap();
    initializeTemplateSearch();
    initializeContextMenu();
    initializeEnhancedPreview();
});

// =====================================================
// ENHANCED PREVIEW FUNCTIONALITY
// =====================================================

/**
 * Initializes enhanced preview features
 */
function initializeEnhancedPreview() {
    // Fullscreen preview button
    $(document).on('click', '#fullscreen-preview-btn', function() {
        openFullscreenPreview();
    });
    
    // Exit fullscreen button
    $(document).on('click', '#exit-fullscreen-btn', function() {
        closeFullscreenPreview();
    });
    
    // Device switching in fullscreen
    $(document).on('click', '.fullscreen-preview-toolbar [data-device]', function() {
        const device = $(this).data('device');
        $('.fullscreen-preview-toolbar [data-device]').removeClass('active');
        $(this).addClass('active');
        
        const $wrapper = $('#fullscreen-preview-container');
        $wrapper.removeClass('device-desktop device-tablet device-mobile');
        $wrapper.addClass('device-' + device);
    });
    
    // Toggle data panel
    $(document).on('click', '#toggle-data-panel', function() {
        $('#fullscreen-data-panel').toggleClass('collapsed');
        const $icon = $(this).find('i');
        if ($('#fullscreen-data-panel').hasClass('collapsed')) {
            $icon.removeClass('fa-chevron-right').addClass('fa-chevron-left');
        } else {
            $icon.removeClass('fa-chevron-left').addClass('fa-chevron-right');
        }
    });
    
    // Show/hide form data toggle in modal
    $(document).on('change', '#preview-show-data', function() {
        if ($(this).is(':checked')) {
            showFormDataPanel();
        } else {
            hideFormDataPanel();
        }
    });
    
    // Print preview button
    $(document).on('click', '#print-preview-btn', function() {
        printFormPreview();
    });
    
    // Track form data changes in preview
    $(document).on('input change', '#preview-container input, #preview-container select, #preview-container textarea', function() {
        updateLiveFormData();
    });
    
    // Track form data in fullscreen preview
    $(document).on('input change', '#fullscreen-preview-container input, #fullscreen-preview-container select, #fullscreen-preview-container textarea', function() {
        updateFullscreenFormData();
    });
    
    // ESC key to exit fullscreen
    $(document).on('keydown', function(e) {
        if (e.key === 'Escape' && $('#fullscreen-preview-overlay').is(':visible')) {
            closeFullscreenPreview();
        }
    });
}

/**
 * Opens fullscreen preview mode
 */
function openFullscreenPreview() {
    const $overlay = $('#fullscreen-preview-overlay');
    const $container = $('#fullscreen-preview-container');
    
    // Generate fresh preview content for fullscreen (don't just clone)
    const formData = generateFormJSON();
    
    // Convert new format to preview format
    const sections = [];
    const elements = {};
    
    if (formData.formSections) {
        const sortedSectionIds = Object.keys(formData.formSections)
            .map(Number)
            .filter(n => !isNaN(n))
            .sort((a, b) => a - b);
        
        sortedSectionIds.forEach(sectionId => {
            const section = formData.formSections[sectionId];
            sections.push({
                id: sectionId,
                title: section.title || `Section ${sectionId}`,
                elements: section.elements || []
            });
        });
        
        if (formData.formElements) {
            Object.assign(elements, formData.formElements);
        }
    } else if (formData.sections) {
        sections.push(...formData.sections);
        Object.assign(elements, formData.elements || {});
    }
    
    // Clear and generate content
    $container.empty();
    
    // Add form header with title and description
    const formTitle = formData.formTitle || 'Untitled Form';
    const formDescription = formData.formDescription || '';
    
    const $header = $(`
        <div class="fullscreen-form-header">
            <h1 class="fullscreen-form-title">${$('<div>').text(formTitle).html()}</h1>
            ${formDescription ? `<p class="fullscreen-form-description">${$('<div>').text(formDescription).html()}</p>` : ''}
        </div>
    `);
    $container.append($header);
    
    // Create form
    const $form = $('<form>').addClass('needs-validation fullscreen-form').attr('novalidate', true);
    
    // Add sections/steps navigation if multiple sections
    if (sections.length > 1) {
        const $nav = $('<ul>').addClass('nav nav-pills mb-4 fullscreen-nav justify-content-center');
        const $content = $('<div>').addClass('tab-content');
        
        sections.forEach((section, index) => {
            const $tabItem = $('<li>').addClass('nav-item');
            const $tabLink = $('<button>')
                .addClass(`nav-link ${index === 0 ? 'active' : ''}`)
                .attr({
                    'id': `fs-preview-tab-${section.id}`,
                    'data-bs-toggle': 'pill',
                    'data-bs-target': `#fs-preview-content-${section.id}`,
                    'type': 'button',
                    'role': 'tab',
                    'aria-selected': index === 0 ? 'true' : 'false'
                })
                .html(`<span class="badge-step ${index === 0 ? 'active' : ''}">${index + 1}</span>${section.title}`);
            
            $tabItem.append($tabLink);
            $nav.append($tabItem);
            
            const $tabContent = $('<div>')
                .addClass(`tab-pane fade ${index === 0 ? 'show active' : ''}`)
                .attr({
                    'id': `fs-preview-content-${section.id}`,
                    'role': 'tabpanel',
                    'aria-labelledby': `fs-preview-tab-${section.id}`
                });
            
            section.elements.forEach(elemId => {
                const element = elements[elemId];
                if (element) {
                    const $previewElement = generatePreviewElement(element);
                    
                    const hasConditions = element.conditions && 
                        ((element.conditions.enabled && element.conditions.groups && element.conditions.groups.length > 0) ||
                         (Array.isArray(element.conditions) && element.conditions.length > 0));
                    
                    if (hasConditions) {
                        $previewElement.attr('data-has-conditions', 'true');
                        $previewElement.attr('data-element-id', element.id);
                        $previewElement.hide();
                    }
                    
                    $tabContent.append($previewElement);
                }
            });
            
            // Add navigation buttons for multi-step
            if (sections.length > 1) {
                const $navButtons = $('<div>').addClass('d-flex justify-content-between mt-4 pt-3 border-top');
                
                if (index > 0) {
                    $navButtons.append(
                        $('<button>')
                            .addClass('btn btn-outline-secondary fs-prev-btn')
                            .attr('type', 'button')
                            .attr('data-target-index', index - 1)
                            .html('<i class="fas fa-arrow-left me-2"></i>Previous')
                    );
                } else {
                    $navButtons.append($('<div>'));
                }
                
                if (index < sections.length - 1) {
                    $navButtons.append(
                        $('<button>')
                            .addClass('btn btn-primary fs-next-btn')
                            .attr('type', 'button')
                            .attr('data-target-index', index + 1)
                            .html('Next<i class="fas fa-arrow-right ms-2"></i>')
                    );
                } else {
                    $navButtons.append(
                        $('<button>')
                            .addClass('btn btn-success')
                            .attr('type', 'submit')
                            .html('<i class="fas fa-check me-2"></i>Submit')
                    );
                }
                
                $tabContent.append($navButtons);
            }
            
            $content.append($tabContent);
        });
        
        $form.append($nav, $content);
    } else if (sections.length === 1) {
        const section = sections[0];
        section.elements.forEach(elemId => {
            const element = elements[elemId];
            if (element) {
                const $previewElement = generatePreviewElement(element);
                
                const hasConditions = element.conditions && 
                    ((element.conditions.enabled && element.conditions.groups && element.conditions.groups.length > 0) ||
                     (Array.isArray(element.conditions) && element.conditions.length > 0));
                
                if (hasConditions) {
                    $previewElement.attr('data-has-conditions', 'true');
                    $previewElement.attr('data-element-id', element.id);
                    $previewElement.hide();
                }
                
                $form.append($previewElement);
            }
        });
        
        $form.append($('<div>').addClass('mt-4').append(
            $('<button>')
                .addClass('btn btn-success btn-lg')
                .attr('type', 'submit')
                .html('<i class="fas fa-check me-2"></i>Submit')
        ));
    }
    
    $container.append($form);
    $container.addClass('device-desktop');
    
    // Reset device buttons
    $('.fullscreen-preview-toolbar [data-device]').removeClass('active');
    $('.fullscreen-preview-toolbar [data-device="desktop"]').addClass('active');
    
    // Show overlay with animation
    $overlay.fadeIn(300);
    $('body').css('overflow', 'hidden');
    
    // Setup condition evaluation and validation for fullscreen
    const normalizedFormData = { sections, elements };
    setupFullscreenConditionEvaluation(normalizedFormData);
    setupFullscreenValidation($form, normalizedFormData);
    setupFullscreenNavigation();
    
    // Setup dependent dropdowns for fullscreen
    setupDependentDropdowns($container, normalizedFormData);
    
    // Initialize form data panel if enabled
    if ($('#preview-show-data').is(':checked')) {
        $('#fullscreen-data-panel').show();
        updateFullscreenFormData();
    }
    
    // Close the modal
    bootstrap.Modal.getInstance(document.getElementById('previewModal'))?.hide();
}

/**
 * Sets up condition evaluation for fullscreen preview
 */
function setupFullscreenConditionEvaluation(formData) {
    const $container = $('#fullscreen-preview-container');
    
    // Evaluate all conditions initially
    evaluateFullscreenConditions(formData);
    
    // Add change listeners
    $container.find('input, select, textarea').on('change input', function() {
        evaluateFullscreenConditions(formData);
    });
}

/**
 * Evaluates conditions for fullscreen preview
 */
function evaluateFullscreenConditions(formData) {
    const $container = $('#fullscreen-preview-container');
    
    $container.find('[data-has-conditions="true"]').each(function() {
        const $element = $(this);
        const elementId = $element.attr('data-element-id');
        const element = formData.elements[elementId];
        
        if (element && element.conditions) {
            const shouldShow = evaluateConditionsForElement(element.conditions, formData, $container);
            
            if (shouldShow) {
                $element.slideDown(200);
                // Re-enable required attribute when visible
                $element.find('input, select, textarea').each(function() {
                    const $input = $(this);
                    if ($input.data('was-required')) {
                        $input.prop('required', true);
                    }
                });
            } else {
                $element.slideUp(200);
                // Store and remove required attribute when hidden
                $element.find('input, select, textarea').each(function() {
                    const $input = $(this);
                    if ($input.prop('required')) {
                        $input.data('was-required', true);
                        $input.prop('required', false);
                    }
                    // Clear validation state
                    $input.removeClass('is-valid is-invalid');
                });
            }
        }
    });
}

/**
 * Sets up validation for fullscreen preview
 */
function setupFullscreenValidation($form, formData) {
    $form.find('input, select, textarea').each(function() {
        const $input = $(this);
        const elementId = $input.attr('id');
        
        let elementData = null;
        for (const [id, elem] of Object.entries(formData.elements)) {
            if (elem.attributes && elem.attributes.id === elementId) {
                elementData = elem;
                break;
            }
        }
        
        if (!elementData) return;
        
        const validation = elementData.validation;
        
        // Add validation attributes
        if (validation && validation.enabled) {
            if (validation.minLength) $input.attr('minlength', validation.minLength);
            if (validation.maxLength) $input.attr('maxlength', validation.maxLength);
            if (validation.pattern) $input.attr('pattern', validation.pattern);
            
            const $errorMsg = $('<div>').addClass('invalid-feedback').text(validation.message || 'Invalid input');
            $input.after($errorMsg);
            
            // Live validation
            $input.on('input change blur', function() {
                const value = $(this).val();
                const result = validatePreviewInput(value, validation);
                
                $(this).removeClass('is-valid is-invalid');
                
                if (value === '' && !elementData.required) return;
                
                if (result.valid) {
                    $(this).addClass('is-valid').attr('aria-invalid', 'false');
                } else {
                    $(this).addClass('is-invalid').attr('aria-invalid', 'true');
                    $errorMsg.text(result.message);
                }
            });
        }
        
        // Required field validation
        if (elementData.required) {
            $input.on('blur', function() {
                if (!$(this).val()) {
                    $(this).addClass('is-invalid');
                }
            });
        }
    });
    
    // Form submit validation
    $form.on('submit', function(e) {
        e.preventDefault();
        
        let isValid = true;
        $form.find('input, select, textarea').each(function() {
            const $input = $(this);
            
            // Skip hidden conditional elements
            const $parentGroup = $input.closest('[data-has-conditions="true"]');
            if ($parentGroup.length && !$parentGroup.is(':visible')) {
                return; // Skip validation for hidden elements
            }
            
            $input.trigger('blur');
            
            if ($input.hasClass('is-invalid')) isValid = false;
            if ($input.prop('required') && !$input.val()) {
                $input.addClass('is-invalid');
                isValid = false;
            }
        });
        
        if (isValid) {
            Swal.fire({
                icon: 'success',
                title: 'Form Submitted!',
                text: 'All validations passed successfully.',
                confirmButtonColor: '#28a745'
            });
        } else {
            Swal.fire({
                icon: 'error',
                title: 'Validation Error',
                text: 'Please fix the highlighted errors before submitting.',
                confirmButtonColor: '#dc3545'
            });
            $form.find('.is-invalid').first().focus();
        }
    });
}

/**
 * Sets up navigation between sections in fullscreen preview
 */
function setupFullscreenNavigation() {
    const $container = $('#fullscreen-preview-container');
    
    // Handle next/prev buttons
    $container.on('click', '.fs-next-btn, .fs-prev-btn', function() {
        const targetIndex = $(this).data('target-index');
        const $tabs = $container.find('.nav-link');
        
        if ($tabs.length > targetIndex) {
            $tabs.eq(targetIndex).tab('show');
            
            // Update badge-step classes
            $tabs.find('.badge-step').removeClass('active');
            $tabs.eq(targetIndex).find('.badge-step').addClass('active');
            
            // Scroll to top
            $container.scrollTop(0);
        }
    });
    
    // Handle tab clicks to update badge
    $container.on('shown.bs.tab', '.nav-link', function() {
        $container.find('.badge-step').removeClass('active');
        $(this).find('.badge-step').addClass('active');
    });
}

/**
 * Closes fullscreen preview mode
 */
function closeFullscreenPreview() {
    const $overlay = $('#fullscreen-preview-overlay');
    
    $overlay.fadeOut(300, function() {
        $('#fullscreen-preview-container').empty();
        $('body').css('overflow', '');
    });
}

/**
 * Shows form data panel in preview modal
 */
function showFormDataPanel() {
    // Remove existing panel if any
    $('.preview-data-container').remove();
    
    const dataPanel = `
        <div class="preview-data-container">
            <h6><i class="fas fa-database me-2"></i>Live Form Data</h6>
            <pre id="preview-form-data">{}</pre>
        </div>
    `;
    
    $('#preview-container').after(dataPanel);
    updateLiveFormData();
}

/**
 * Hides form data panel in preview modal
 */
function hideFormDataPanel() {
    $('.preview-data-container').remove();
}

/**
 * Updates live form data display in modal
 */
function updateLiveFormData() {
    const formData = collectFormData('#preview-container form');
    const $pre = $('#preview-form-data');
    if ($pre.length) {
        $pre.text(JSON.stringify(formData, null, 2));
    }
}

/**
 * Updates form data in fullscreen preview
 */
function updateFullscreenFormData() {
    const formData = collectFormData('#fullscreen-preview-container form');
    const $pre = $('#live-form-data');
    if ($pre.length) {
        $pre.text(JSON.stringify(formData, null, 2));
    }
}

/**
 * Collects form data from a form
 * @param {string} formSelector - jQuery selector for the form
 * @returns {Object} Form data object
 */
function collectFormData(formSelector) {
    const formData = {};
    const $form = $(formSelector);
    
    if (!$form.length) return formData;
    
    $form.find('input, select, textarea').each(function() {
        const $field = $(this);
        const name = $field.attr('name');
        const type = $field.attr('type');
        
        if (!name) return;
        
        if (type === 'checkbox') {
            if (!formData[name]) formData[name] = [];
            if ($field.is(':checked')) {
                formData[name].push($field.val());
            }
        } else if (type === 'radio') {
            if ($field.is(':checked')) {
                formData[name] = $field.val();
            }
        } else if (type === 'file') {
            const files = $field[0].files;
            if (files.length > 0) {
                formData[name] = Array.from(files).map(f => f.name);
            }
        } else {
            formData[name] = $field.val();
        }
    });
    
    // Clean up empty arrays
    Object.keys(formData).forEach(key => {
        if (Array.isArray(formData[key]) && formData[key].length === 0) {
            delete formData[key];
        }
    });
    
    return formData;
}

/**
 * Prints the form preview
 */
function printFormPreview() {
    const printContent = $('#preview-container').html();
    const printWindow = window.open('', '_blank', 'width=800,height=600');
    
    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Form Preview - Print</title>
            <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
            <style>
                body { padding: 40px; }
                .form-control, .form-select { border: 1px solid #ccc !important; }
                @media print {
                    body { padding: 20px; }
                    .btn { display: none; }
                }
            </style>
        </head>
        <body>
            ${printContent}
            <script>
                window.onload = function() {
                    setTimeout(function() {
                        window.print();
                        window.close();
                    }, 500);
                }
            </script>
        </body>
        </html>
    `);
    
    printWindow.document.close();
}

// =====================================================
// CONTEXT MENU FUNCTIONALITY
// =====================================================

/**
 * Initializes the right-click context menu for elements
 */
function initializeContextMenu() {
    // Create context menu HTML
    const contextMenuHtml = `
        <div id="element-context-menu" class="context-menu" style="display: none;">
            <div class="context-menu-item" data-action="edit">
                <i class="fas fa-edit"></i> Edit Properties
            </div>
            <div class="context-menu-item" data-action="copy">
                <i class="fas fa-copy"></i> Copy <span class="shortcut">Alt+C</span>
            </div>
            <div class="context-menu-item" data-action="duplicate">
                <i class="fas fa-clone"></i> Duplicate <span class="shortcut">Alt+D</span>
            </div>
            <hr class="context-menu-divider">
            <div class="context-menu-item" data-action="move-up">
                <i class="fas fa-arrow-up"></i> Move Up <span class="shortcut">Alt+↑</span>
            </div>
            <div class="context-menu-item" data-action="move-down">
                <i class="fas fa-arrow-down"></i> Move Down <span class="shortcut">Alt+↓</span>
            </div>
            <hr class="context-menu-divider">
            <div class="context-menu-item" data-action="lock">
                <i class="fas fa-lock"></i> Lock/Unlock <span class="shortcut">Alt+L</span>
            </div>
            <hr class="context-menu-divider">
            <div class="context-menu-item text-danger" data-action="delete">
                <i class="fas fa-trash"></i> Delete <span class="shortcut">Del</span>
            </div>
        </div>
    `;
    $('body').append(contextMenuHtml);
    
    const $contextMenu = $('#element-context-menu');
    let contextElementId = null;
    
    // Show context menu on right-click
    $(document).on('contextmenu', '.canvas-element', function(e) {
        e.preventDefault();
        
        contextElementId = $(this).attr('id');
        selectElement($(this));
        
        // Position the menu
        const menuWidth = 200;
        const menuHeight = 280;
        let x = e.pageX;
        let y = e.pageY;
        
        // Adjust if near edges
        if (x + menuWidth > $(window).width()) {
            x = $(window).width() - menuWidth - 10;
        }
        if (y + menuHeight > $(window).height()) {
            y = $(window).height() - menuHeight - 10;
        }
        
        $contextMenu.css({
            left: x + 'px',
            top: y + 'px'
        }).fadeIn(150);
    });
    
    // Hide context menu on click elsewhere
    $(document).on('click', function() {
        $contextMenu.fadeOut(100);
    });
    
    // Handle context menu item click
    $contextMenu.on('click', '.context-menu-item', function() {
        const action = $(this).data('action');
        
        if (!contextElementId) return;
        
        switch (action) {
            case 'edit':
                selectElement($(`#${contextElementId}`));
                break;
            case 'copy':
                copyElement(contextElementId);
                break;
            case 'duplicate':
                duplicateElement(contextElementId);
                break;
            case 'move-up':
                moveElementUp(contextElementId);
                break;
            case 'move-down':
                moveElementDown(contextElementId);
                break;
            case 'lock':
                toggleElementLock(contextElementId);
                break;
            case 'delete':
                deleteElement(contextElementId);
                break;
        }
        
        $contextMenu.fadeOut(100);
    });
    
    // Also add paste option for section right-click
    $(document).on('contextmenu', '.form-section', function(e) {
        // Only if right-clicking on empty area, not on an element
        if ($(e.target).closest('.canvas-element').length === 0) {
            e.preventDefault();
            
            const sectionId = $(this).data('section-id');
            
            // Show simple paste menu
            $contextMenu.html(`
                <div class="context-menu-item ${!elementClipboard ? 'disabled' : ''}" data-action="paste" data-section="${sectionId}">
                    <i class="fas fa-paste"></i> Paste Element <span class="shortcut">Alt+V</span>
                </div>
            `);
            
            $contextMenu.css({
                left: e.pageX + 'px',
                top: e.pageY + 'px'
            }).fadeIn(150);
        }
    });
    
    // Handle paste action
    $contextMenu.on('click', '[data-action="paste"]', function() {
        if (!$(this).hasClass('disabled')) {
            const sectionId = $(this).data('section');
            pasteElement(sectionId);
        }
        $contextMenu.fadeOut(100);
        
        // Restore original context menu
        restoreContextMenu();
    });
}

/**
 * Restores the context menu to its original state
 */
function restoreContextMenu() {
    $('#element-context-menu').html(`
        <div class="context-menu-item" data-action="edit">
            <i class="fas fa-edit"></i> Edit Properties
        </div>
        <div class="context-menu-item" data-action="copy">
            <i class="fas fa-copy"></i> Copy <span class="shortcut">Alt+C</span>
        </div>
        <div class="context-menu-item" data-action="duplicate">
            <i class="fas fa-clone"></i> Duplicate <span class="shortcut">Alt+D</span>
        </div>
        <hr class="context-menu-divider">
        <div class="context-menu-item" data-action="move-up">
            <i class="fas fa-arrow-up"></i> Move Up <span class="shortcut">Alt+↑</span>
        </div>
        <div class="context-menu-item" data-action="move-down">
            <i class="fas fa-arrow-down"></i> Move Down <span class="shortcut">Alt+↓</span>
        </div>
        <hr class="context-menu-divider">
        <div class="context-menu-item" data-action="lock">
            <i class="fas fa-lock"></i> Lock/Unlock <span class="shortcut">Alt+L</span>
        </div>
        <hr class="context-menu-divider">
        <div class="context-menu-item text-danger" data-action="delete">
            <i class="fas fa-trash"></i> Delete <span class="shortcut">Del</span>
        </div>
    `);
}

// =====================================================
// TEMPLATE SEARCH & FILTER FUNCTIONALITY
// =====================================================

/**
 * Initializes template search and filter functionality
 */
function initializeTemplateSearch() {
    // Template search input
    $(document).on('input', '#template-search-input', function() {
        filterTemplates();
    });
    
    // Category filter buttons
    $(document).on('click', '.template-filter', function() {
        $('.template-filter').removeClass('active');
        $(this).addClass('active');
        filterTemplates();
    });
    
    // Clear search when modal opens
    $('#templatesModal').on('show.bs.modal', function() {
        $('#template-search-input').val('');
        $('.template-filter').removeClass('active');
        $('.template-filter[data-category="all"]').addClass('active');
        filterTemplates();
    });
}

/**
 * Filters templates based on search and category
 */
function filterTemplates() {
    const searchTerm = $('#template-search-input').val().toLowerCase().trim();
    const category = $('.template-filter.active').data('category') || 'all';
    
    let visibleCount = 0;
    
    $('#template-grid .col-md-4').each(function() {
        const $item = $(this).find('.template-item');
        const templateText = $item.text().toLowerCase();
        const templateCategory = $item.data('category');
        
        const matchesSearch = searchTerm === '' || templateText.includes(searchTerm);
        const matchesCategory = category === 'all' || templateCategory === category;
        
        if (matchesSearch && matchesCategory) {
            $(this).show();
            visibleCount++;
        } else {
            $(this).hide();
        }
    });
    
    // Show/hide no results message
    if (visibleCount === 0) {
        $('#no-templates-msg').show();
    } else {
        $('#no-templates-msg').hide();
    }
}

// =====================================================
// COLLABORATION FUNCTIONALITY
// =====================================================

// Store for comments
let formComments = [];

/**
 * Initializes collaboration features
 */
function initializeCollaboration() {
    // Load saved comments
    loadComments();
    
    // Generate share link button
    $(document).on('click', '#generate-share-link', function() {
        generateShareLink();
    });
    
    // Copy share link button
    $(document).on('click', '#copy-share-link', function() {
        copyShareLink();
    });
    
    // Export with comments
    $(document).on('click', '#export-with-comments', function() {
        exportWithComments();
    });
    
    // Export with history
    $(document).on('click', '#export-with-history', function() {
        exportWithHistory();
    });
    
    // Add comment button
    $(document).on('click', '#add-comment-btn', function() {
        addComment();
    });
    
    // Comment filter buttons
    $(document).on('click', '.comment-filter', function() {
        $('.comment-filter').removeClass('active');
        $(this).addClass('active');
        filterComments($(this).data('filter'));
    });
    
    // Delete comment
    $(document).on('click', '.delete-comment-btn', function() {
        const commentId = $(this).data('comment-id');
        deleteComment(commentId);
    });
    
    // Clear all comments
    $(document).on('click', '#clear-all-comments', function() {
        clearAllComments();
    });
    
    // Populate element dropdown when comments modal opens
    $('#commentsModal').on('show.bs.modal', function() {
        populateElementDropdown();
        renderComments();
    });
}

/**
 * Generates a shareable link for the form
 */
function generateShareLink() {
    const formData = {
        sections: formSections,
        elements: formElements,
        settings: formSettings || {}
    };
    
    // Create a compressed base64 encoded string
    const jsonString = JSON.stringify(formData);
    const encoded = btoa(encodeURIComponent(jsonString));
    
    // Create a simulated share link (in production, this would go to a backend)
    const permission = $('#share-permission').val();
    const expiry = $('#share-expiry').val();
    const shareId = Math.random().toString(36).substring(2, 10);
    
    // For demo purposes, create a data URL-like structure
    const shareLink = `${window.location.origin}/form/${shareId}?p=${permission}&e=${expiry}`;
    
    // Also save to localStorage with the share ID for retrieval
    localStorage.setItem(`shared_form_${shareId}`, JSON.stringify({
        formData: formData,
        permission: permission,
        expiry: expiry,
        created: new Date().toISOString()
    }));
    
    $('#share-link-input').val(shareLink);
    $('#copy-share-link').prop('disabled', false);
    
    showToast('Share link generated!', 'success');
}

/**
 * Copies the share link to clipboard
 */
function copyShareLink() {
    const $input = $('#share-link-input');
    $input.select();
    document.execCommand('copy');
    
    showToast('Link copied to clipboard!', 'success');
}

/**
 * Exports form with all comments
 */
function exportWithComments() {
    const exportData = {
        form: {
            sections: formSections,
            elements: formElements,
            settings: formSettings || {}
        },
        comments: formComments,
        exportedAt: new Date().toISOString(),
        exportType: 'with-comments'
    };
    
    downloadJSON(exportData, 'form-with-comments.json');
    showToast('Form exported with comments!', 'success');
}

/**
 * Exports form with version history
 */
function exportWithHistory() {
    const historyData = safeStorage('get', 'formBuilder_versionHistory') || [];
    
    const exportData = {
        form: {
            sections: formSections,
            elements: formElements,
            settings: formSettings || {}
        },
        versionHistory: historyData,
        exportedAt: new Date().toISOString(),
        exportType: 'with-history'
    };
    
    downloadJSON(exportData, 'form-with-history.json');
    showToast('Form exported with version history!', 'success');
}

/**
 * Downloads a JSON object as a file
 */
function downloadJSON(data, filename) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

/**
 * Populates the element dropdown in comments modal
 */
function populateElementDropdown() {
    const $select = $('#comment-element');
    $select.empty();
    $select.append('<option value="general">General (Form-wide)</option>');
    
    // Add all form elements
    Object.entries(formElements).forEach(([id, element]) => {
        const label = element.label || element.type || id;
        $select.append(`<option value="${id}">${label}</option>`);
    });
}

/**
 * Adds a new comment
 */
function addComment() {
    const elementId = $('#comment-element').val();
    const type = $('input[name="comment-type"]:checked').val();
    const text = $('#comment-text').val().trim();
    
    if (!text) {
        showToast('Please enter a comment', 'warning');
        return;
    }
    
    const comment = {
        id: 'comment-' + Date.now(),
        elementId: elementId,
        type: type,
        text: text,
        author: 'You',
        createdAt: new Date().toISOString()
    };
    
    formComments.push(comment);
    saveComments();
    
    // Clear input
    $('#comment-text').val('');
    $('input[name="comment-type"][value="comment"]').prop('checked', true);
    
    // Refresh comments list
    renderComments();
    
    showToast('Comment added!', 'success');
}

/**
 * Renders all comments
 */
function renderComments() {
    const $list = $('#comments-list');
    const $noMsg = $('#no-comments-msg');
    const $count = $('#comment-count');
    const $clearBtn = $('#clear-all-comments');
    
    // Clear existing comments (except no message)
    $list.find('.comment-item').remove();
    
    if (formComments.length === 0) {
        $noMsg.show();
        $clearBtn.hide();
        $count.text('0 comments');
        return;
    }
    
    $noMsg.hide();
    $clearBtn.show();
    $count.text(`${formComments.length} comment${formComments.length !== 1 ? 's' : ''}`);
    
    // Sort by newest first
    const sorted = [...formComments].sort((a, b) => 
        new Date(b.createdAt) - new Date(a.createdAt)
    );
    
    sorted.forEach(comment => {
        const elementLabel = comment.elementId === 'general' ? 'Form-wide' : 
            (formElements[comment.elementId]?.label || comment.elementId);
        
        const timeAgo = getTimeAgo(new Date(comment.createdAt));
        
        const typeIcons = {
            comment: 'fa-comment text-primary',
            suggestion: 'fa-lightbulb text-success',
            issue: 'fa-exclamation-triangle text-danger'
        };
        
        const $item = $(`
            <div class="comment-item type-${comment.type}" data-type="${comment.type}">
                <div class="comment-header">
                    <div class="comment-meta">
                        <div class="comment-avatar">Y</div>
                        <div class="comment-info">
                            <span class="comment-author">${comment.author}</span>
                            <span class="comment-time">${timeAgo}</span>
                        </div>
                    </div>
                    <span class="comment-element-tag">
                        <i class="fas ${typeIcons[comment.type]} me-1"></i>${elementLabel}
                    </span>
                </div>
                <div class="comment-text">${escapeHtml(comment.text)}</div>
                <div class="comment-actions">
                    <button class="btn btn-outline-danger btn-sm delete-comment-btn" data-comment-id="${comment.id}">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `);
        
        $list.append($item);
    });
}

/**
 * Filters comments by type
 */
function filterComments(type) {
    if (type === 'all') {
        $('.comment-item').show();
    } else {
        $('.comment-item').hide();
        $(`.comment-item[data-type="${type}"]`).show();
    }
}

/**
 * Deletes a comment
 */
function deleteComment(commentId) {
    formComments = formComments.filter(c => c.id !== commentId);
    saveComments();
    renderComments();
    showToast('Comment deleted', 'info');
}

/**
 * Clears all comments
 */
function clearAllComments() {
    Swal.fire({
        title: 'Clear All Comments?',
        text: 'This action cannot be undone.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#dc3545',
        confirmButtonText: 'Yes, clear all'
    }).then((result) => {
        if (result.isConfirmed) {
            formComments = [];
            saveComments();
            renderComments();
            showToast('All comments cleared', 'info');
        }
    });
}

/**
 * Saves comments to localStorage
 */
function saveComments() {
    safeStorage('set', 'formBuilder_comments', formComments);
}

/**
 * Loads comments from localStorage
 */
function loadComments() {
    formComments = safeStorage('get', 'formBuilder_comments') || [];
}

/**
 * Gets human-readable time ago string
 */
function getTimeAgo(date) {
    const seconds = Math.floor((new Date() - date) / 1000);
    
    if (seconds < 60) return 'Just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`;
    
    return date.toLocaleDateString();
}

/**
 * Escapes HTML characters
 */
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Initialize collaboration when document is ready
$(document).ready(function() {
    initializeCollaboration();
    initializeAccessibilityAudit();
});

// =====================================================
// ACCESSIBILITY AUDIT FUNCTIONALITY
// =====================================================

let auditResults = {
    passed: [],
    warnings: [],
    errors: []
};

/**
 * Initializes accessibility audit features
 */
function initializeAccessibilityAudit() {
    // Run audit button
    $(document).on('click', '#run-a11y-audit', function() {
        runAccessibilityAudit();
    });
    
    // Export report button
    $(document).on('click', '#export-a11y-report', function() {
        exportAccessibilityReport();
    });
    
    // Reset audit when modal opens
    $('#accessibilityModal').on('show.bs.modal', function() {
        resetAuditDisplay();
    });
}

/**
 * Runs the accessibility audit on all form elements
 */
function runAccessibilityAudit() {
    auditResults = {
        passed: [],
        warnings: [],
        errors: []
    };
    
    const $btn = $('#run-a11y-audit');
    $btn.prop('disabled', true).html('<i class="fas fa-spinner fa-spin me-2"></i>Analyzing...');
    
    // Simulate a brief delay for UX
    setTimeout(() => {
        // Run all audit checks
        checkLabels();
        checkRequiredFields();
        checkPlaceholders();
        checkInputTypes();
        checkFieldNames();
        checkOptionLabels();
        checkFormStructure();
        
        // Display results
        displayAuditResults();
        
        $btn.prop('disabled', false).html('<i class="fas fa-play me-2"></i>Run Accessibility Audit');
    }, 500);
}

/**
 * Checks that all fields have proper labels
 */
function checkLabels() {
    Object.entries(formElements).forEach(([id, element]) => {
        if (['input', 'select', 'textarea', 'checkbox', 'radio', 'date', 'time', 'file', 'number', 'rating'].includes(element.type)) {
            if (!element.label || element.label.trim() === '') {
                auditResults.errors.push({
                    element: id,
                    elementLabel: element.label || element.type,
                    rule: 'missing-label',
                    title: 'Missing Label',
                    description: 'This field does not have a label, making it inaccessible to screen readers.',
                    fix: 'Add a descriptive label in the Properties panel.'
                });
            } else if (element.label.length < 3) {
                auditResults.warnings.push({
                    element: id,
                    elementLabel: element.label,
                    rule: 'short-label',
                    title: 'Label Too Short',
                    description: 'The label is too short and may not be descriptive enough.',
                    fix: 'Consider using a more descriptive label.'
                });
            } else {
                auditResults.passed.push({
                    element: id,
                    elementLabel: element.label,
                    rule: 'label-present',
                    title: 'Label Present',
                    description: 'Field has a proper label.'
                });
            }
        }
    });
}

/**
 * Checks required field indicators
 */
function checkRequiredFields() {
    let requiredCount = 0;
    
    Object.entries(formElements).forEach(([id, element]) => {
        if (element.required) {
            requiredCount++;
            auditResults.passed.push({
                element: id,
                elementLabel: element.label || element.type,
                rule: 'required-marked',
                title: 'Required Field Marked',
                description: 'Field is properly marked as required.'
            });
        }
    });
    
    if (requiredCount === 0 && Object.keys(formElements).length > 0) {
        auditResults.warnings.push({
            element: 'form',
            elementLabel: 'Form',
            rule: 'no-required-fields',
            title: 'No Required Fields',
            description: 'The form has no required fields. Consider marking important fields as required.',
            fix: 'Mark essential fields as required in the Validation tab.'
        });
    }
}

/**
 * Checks for placeholder/help text
 */
function checkPlaceholders() {
    Object.entries(formElements).forEach(([id, element]) => {
        if (['input', 'textarea', 'number'].includes(element.type)) {
            if (!element.attributes?.placeholder && !element.helpText) {
                auditResults.warnings.push({
                    element: id,
                    elementLabel: element.label || element.type,
                    rule: 'no-placeholder',
                    title: 'No Placeholder or Help Text',
                    description: 'Adding placeholder or help text can guide users on expected input.',
                    fix: 'Add placeholder text in the Attributes tab or help text in the Properties panel.'
                });
            } else {
                auditResults.passed.push({
                    element: id,
                    elementLabel: element.label || element.type,
                    rule: 'has-guidance',
                    title: 'Has User Guidance',
                    description: 'Field has placeholder or help text.'
                });
            }
        }
    });
}

/**
 * Checks for proper input types
 */
function checkInputTypes() {
    Object.entries(formElements).forEach(([id, element]) => {
        if (element.type === 'input') {
            const inputType = element.attributes?.type || 'text';
            const label = (element.label || '').toLowerCase();
            
            // Check if label suggests a specific type but type is just "text"
            if (inputType === 'text') {
                if (label.includes('email')) {
                    auditResults.warnings.push({
                        element: id,
                        elementLabel: element.label,
                        rule: 'incorrect-type',
                        title: 'Consider Using Email Type',
                        description: 'Label suggests email, but input type is "text".',
                        fix: 'Change input type to "email" for better validation and mobile keyboard.'
                    });
                } else if (label.includes('phone') || label.includes('mobile')) {
                    auditResults.warnings.push({
                        element: id,
                        elementLabel: element.label,
                        rule: 'incorrect-type',
                        title: 'Consider Using Tel Type',
                        description: 'Label suggests phone number, but input type is "text".',
                        fix: 'Change input type to "tel" for numeric keyboard on mobile.'
                    });
                } else if (label.includes('password')) {
                    auditResults.errors.push({
                        element: id,
                        elementLabel: element.label,
                        rule: 'password-not-hidden',
                        title: 'Password Field Not Hidden',
                        description: 'Password fields should use type="password" to hide input.',
                        fix: 'Change input type to "password" to mask the input.'
                    });
                } else {
                    auditResults.passed.push({
                        element: id,
                        elementLabel: element.label,
                        rule: 'input-type-ok',
                        title: 'Input Type Appropriate',
                        description: 'Input type is appropriate for the field.'
                    });
                }
            }
        }
    });
}

/**
 * Checks for proper field names
 */
function checkFieldNames() {
    const names = new Set();
    
    Object.entries(formElements).forEach(([id, element]) => {
        const name = element.attributes?.name;
        
        if (!name) {
            auditResults.warnings.push({
                element: id,
                elementLabel: element.label || element.type,
                rule: 'missing-name',
                title: 'Missing Field Name',
                description: 'Field is missing a name attribute, which may cause form submission issues.',
                fix: 'Add a unique name attribute in the Attributes tab.'
            });
        } else if (names.has(name)) {
            auditResults.warnings.push({
                element: id,
                elementLabel: element.label || element.type,
                rule: 'duplicate-name',
                title: 'Duplicate Field Name',
                description: `Field name "${name}" is used by another field.`,
                fix: 'Use unique names for each field.'
            });
        } else {
            names.add(name);
        }
    });
}

/**
 * Checks that select/radio/checkbox options have labels
 */
function checkOptionLabels() {
    Object.entries(formElements).forEach(([id, element]) => {
        if (['select', 'radio', 'checkbox'].includes(element.type)) {
            if (!element.options || element.options.length === 0) {
                auditResults.errors.push({
                    element: id,
                    elementLabel: element.label || element.type,
                    rule: 'no-options',
                    title: 'No Options Defined',
                    description: 'Selection field has no options defined.',
                    fix: 'Add options in the Options tab of the Properties panel.'
                });
            } else {
                const emptyLabels = element.options.filter(opt => !opt.label || opt.label.trim() === '');
                if (emptyLabels.length > 0) {
                    auditResults.warnings.push({
                        element: id,
                        elementLabel: element.label || element.type,
                        rule: 'empty-option-labels',
                        title: 'Empty Option Labels',
                        description: `${emptyLabels.length} option(s) have empty labels.`,
                        fix: 'Ensure all options have descriptive labels.'
                    });
                } else {
                    auditResults.passed.push({
                        element: id,
                        elementLabel: element.label || element.type,
                        rule: 'options-labeled',
                        title: 'Options Properly Labeled',
                        description: 'All options have labels.'
                    });
                }
            }
        }
    });
}

/**
 * Checks overall form structure
 */
function checkFormStructure() {
    const elementCount = Object.keys(formElements).length;
    const sectionCount = Object.keys(formSections).length;
    
    if (elementCount === 0) {
        auditResults.warnings.push({
            element: 'form',
            elementLabel: 'Form',
            rule: 'empty-form',
            title: 'Empty Form',
            description: 'The form has no fields.',
            fix: 'Add form fields to your form.'
        });
    }
    
    if (elementCount > 20 && sectionCount < 2) {
        auditResults.warnings.push({
            element: 'form',
            elementLabel: 'Form Structure',
            rule: 'consider-sections',
            title: 'Consider Adding Sections',
            description: 'Large forms benefit from being broken into multiple sections.',
            fix: 'Add more sections to organize your form better.'
        });
    } else if (sectionCount > 1) {
        auditResults.passed.push({
            element: 'form',
            elementLabel: 'Form Structure',
            rule: 'good-structure',
            title: 'Good Form Structure',
            description: 'Form is organized into multiple sections.'
        });
    }
}

/**
 * Displays the audit results
 */
function displayAuditResults() {
    const total = auditResults.passed.length + auditResults.warnings.length + auditResults.errors.length;
    const score = total > 0 ? Math.round((auditResults.passed.length / total) * 100) : 100;
    
    // Update score circle
    const $scoreCircle = $('#a11y-score');
    $scoreCircle.find('.score-value').text(score + '%');
    $scoreCircle.removeClass('score-warning score-danger');
    
    if (score < 50) {
        $scoreCircle.addClass('score-danger');
    } else if (score < 80) {
        $scoreCircle.addClass('score-warning');
    }
    
    // Update stats
    $('#a11y-passed').text(auditResults.passed.length);
    $('#a11y-warnings').text(auditResults.warnings.length);
    $('#a11y-errors').text(auditResults.errors.length);
    
    // Show results section
    $('#a11y-results').show();
    
    // Build issues list
    const $issuesList = $('#a11y-issues-list');
    $issuesList.empty();
    
    // Show errors first, then warnings
    const allIssues = [
        ...auditResults.errors.map(e => ({ ...e, severity: 'error' })),
        ...auditResults.warnings.map(w => ({ ...w, severity: 'warning' }))
    ];
    
    if (allIssues.length === 0) {
        $issuesList.html(`
            <div class="text-center py-4">
                <i class="fas fa-check-circle text-success fa-3x mb-3"></i>
                <h5>Great job!</h5>
                <p class="text-muted">No accessibility issues found.</p>
            </div>
        `);
    } else {
        allIssues.forEach(issue => {
            const iconClass = issue.severity === 'error' ? 'fa-times-circle' : 'fa-exclamation-triangle';
            
            const $item = $(`
                <div class="a11y-issue-item severity-${issue.severity}">
                    <div class="a11y-issue-header">
                        <div class="a11y-issue-icon">
                            <i class="fas ${iconClass}"></i>
                        </div>
                        <h6 class="a11y-issue-title">${issue.title}</h6>
                        <span class="a11y-issue-element">${issue.elementLabel}</span>
                    </div>
                    <p class="a11y-issue-description">${issue.description}</p>
                    ${issue.fix ? `<div class="a11y-issue-fix"><strong>Fix:</strong> ${issue.fix}</div>` : ''}
                </div>
            `);
            
            $issuesList.append($item);
        });
    }
}

/**
 * Resets the audit display
 */
function resetAuditDisplay() {
    $('#a11y-score .score-value').text('--');
    $('#a11y-passed').text('0');
    $('#a11y-warnings').text('0');
    $('#a11y-errors').text('0');
    $('#a11y-results').hide();
    $('#a11y-issues-list').empty();
}

/**
 * Exports the accessibility report
 */
function exportAccessibilityReport() {
    if (auditResults.passed.length === 0 && auditResults.warnings.length === 0 && auditResults.errors.length === 0) {
        showToast('Run an audit first before exporting', 'warning');
        return;
    }
    
    const total = auditResults.passed.length + auditResults.warnings.length + auditResults.errors.length;
    const score = Math.round((auditResults.passed.length / total) * 100);
    
    const report = {
        generatedAt: new Date().toISOString(),
        score: score + '%',
        summary: {
            passed: auditResults.passed.length,
            warnings: auditResults.warnings.length,
            errors: auditResults.errors.length
        },
        details: {
            passed: auditResults.passed,
            warnings: auditResults.warnings,
            errors: auditResults.errors
        }
    };
    
    downloadJSON(report, 'accessibility-report.json');
    showToast('Accessibility report exported!', 'success');
}

// ============================================
// Context Menu System
// ============================================

let clipboardElement = null;
let contextMenuTargetId = null;

/**
 * Initialize context menu functionality
 */
function initializeContextMenu() {
    const $contextMenu = $('#context-menu');
    const $canvasContextMenu = $('#canvas-context-menu');
    
    // Hide context menus on click outside
    $(document).off('click.contextmenuhide').on('click.contextmenuhide', function(e) {
        if (!$(e.target).closest('.context-menu').length) {
            hideAllContextMenus();
        }
    });
    
    // Hide on scroll
    $(document).off('scroll.contextmenu').on('scroll.contextmenu', function() {
        hideAllContextMenus();
    });
    
    // Element context menu
    $(document).off('contextmenu.element', '.canvas-element').on('contextmenu.element', '.canvas-element', function(e) {
        e.preventDefault();
        e.stopPropagation();
        
        const elementId = $(this).attr('id');
        contextMenuTargetId = elementId;
        
        // Update lock/unlock visibility
        const element = formElements[elementId];
        if (element && element.locked) {
            $('#ctx-lock').hide();
            $('#ctx-unlock').show();
        } else {
            $('#ctx-lock').show();
            $('#ctx-unlock').hide();
        }
        
        showContextMenu($contextMenu, e.pageX, e.pageY);
        $canvasContextMenu.hide();
    });
    
    // Canvas context menu (for empty areas)
    $(document).off('contextmenu.canvas', '.form-section, .form-canvas').on('contextmenu.canvas', '.form-section, .form-canvas', function(e) {
        // Only show if not clicking on an element
        if ($(e.target).closest('.canvas-element').length === 0) {
            e.preventDefault();
            showContextMenu($canvasContextMenu, e.pageX, e.pageY);
            $contextMenu.hide();
        }
    });
    
    // Context menu actions - use .off() first to prevent duplicate bindings
    $(document).off('click.contextmenu', '.context-menu-item').on('click.contextmenu', '.context-menu-item', function(e) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        
        const action = $(this).data('action');
        hideAllContextMenus();
        
        // Use setTimeout to ensure menu is hidden before action executes
        setTimeout(function() {
            handleContextMenuAction(action);
        }, 10);
    });
    
    // Keyboard shortcuts - use namespace to prevent duplicates
    $(document).off('keydown.contextmenu').on('keydown.contextmenu', function(e) {
        // Check if focus is in an input field
        if ($(e.target).is('input, textarea, select')) return;
        
        const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
        const ctrlKey = isMac ? e.metaKey : e.ctrlKey;
        
        if (ctrlKey && e.key === 'c' && selectedElement) {
            e.preventDefault();
            handleContextMenuAction('copy');
        } else if (ctrlKey && e.key === 'x' && selectedElement) {
            e.preventDefault();
            handleContextMenuAction('cut');
        } else if (ctrlKey && e.key === 'v' && clipboardElement) {
            e.preventDefault();
            handleContextMenuAction('paste');
        } else if (ctrlKey && e.key === 'd' && selectedElement) {
            e.preventDefault();
            handleContextMenuAction('duplicate');
        } else if (e.key === 'Delete' && selectedElement) {
            e.preventDefault();
            handleContextMenuAction('delete');
        }
    });
}

/**
 * Show context menu at specified position
 */
function showContextMenu($menu, x, y) {
    // Adjust position to stay within viewport
    const menuWidth = 200;
    const menuHeight = 300;
    
    if (x + menuWidth > $(window).width()) {
        x = $(window).width() - menuWidth - 10;
    }
    if (y + menuHeight > $(window).height()) {
        y = $(window).height() - menuHeight - 10;
    }
    
    $menu.css({
        display: 'block',
        left: x + 'px',
        top: y + 'px'
    });
}

/**
 * Hide all context menus
 */
function hideAllContextMenus() {
    $('#context-menu, #canvas-context-menu').hide();
}

/**
 * Handle context menu actions
 */
function handleContextMenuAction(action) {
    switch (action) {
        case 'copy':
            if (selectedElement && formElements[selectedElement]) {
                clipboardElement = JSON.parse(JSON.stringify(formElements[selectedElement]));
                showToast('Element copied to clipboard', 'success');
            }
            break;
            
        case 'cut':
            if (selectedElement && formElements[selectedElement]) {
                clipboardElement = JSON.parse(JSON.stringify(formElements[selectedElement]));
                deleteElement(selectedElement);
                showToast('Element cut to clipboard', 'success');
            }
            break;
            
        case 'paste':
            if (clipboardElement) {
                pasteElement();
            } else {
                showToast('Nothing to paste', 'warning');
            }
            break;
            
        case 'duplicate':
            if (selectedElement) {
                duplicateElement(selectedElement);
            }
            break;
            
        case 'delete':
            if (selectedElement) {
                deleteElement(selectedElement);
            }
            break;
            
        case 'move-up':
            if (selectedElement) {
                moveElementUp(selectedElement);
            }
            break;
            
        case 'move-down':
            if (selectedElement) {
                moveElementDown(selectedElement);
            }
            break;
            
        case 'lock':
            if (contextMenuTargetId && formElements[contextMenuTargetId]) {
                formElements[contextMenuTargetId].locked = true;
                $(`#${contextMenuTargetId}`).addClass('locked');
                showToast('Element locked', 'info');
                loadElementProperties();
            }
            break;
            
        case 'unlock':
            if (contextMenuTargetId && formElements[contextMenuTargetId]) {
                formElements[contextMenuTargetId].locked = false;
                $(`#${contextMenuTargetId}`).removeClass('locked');
                showToast('Element unlocked', 'info');
                loadElementProperties();
            }
            break;
            
        case 'properties':
            if (contextMenuTargetId) {
                selectElement($(`#${contextMenuTargetId}`));
                // Switch to basic tab
                $('#properties-tabs a[href="#basic-tab"]').tab('show');
            }
            break;
            
        case 'conditions':
            if (contextMenuTargetId) {
                selectElement($(`#${contextMenuTargetId}`));
                // Switch to conditions tab
                $('#properties-tabs a[href="#conditions-tab"]').tab('show');
            }
            break;
            
        case 'add-input':
            createElementInSection('input', 'input', currentSectionId);
            break;
            
        case 'add-textarea':
            createElementInSection('textarea', 'textarea', currentSectionId);
            break;
            
        case 'add-select':
            createElementInSection('select', 'select', currentSectionId);
            break;
            
        case 'clear-section':
            clearCurrentSection();
            break;
            
        case 'select-all':
            selectAllElements();
            break;
    }
}

/**
 * Paste element from clipboard
 */
function pasteElement() {
    if (!clipboardElement) return;
    
    saveToHistory();
    
    // Create new element ID
    elementCounter++;
    const newId = `element-${elementCounter}`;
    
    // Clone element data
    const newElement = JSON.parse(JSON.stringify(clipboardElement));
    newElement.id = newId;
    newElement.section = currentSectionId;
    
    // Update attributes with new ID
    if (newElement.attributes) {
        newElement.attributes.id = `field-${newId}`;
        newElement.attributes.name = `field-${newId}`;
    }
    
    // Add to data
    formElements[newId] = newElement;
    formSections[currentSectionId].elements.push(newId);
    
    // Rebuild UI
    rebuildFromState();
    
    // Select the new element
    setTimeout(() => selectElement($(`#${newId}`)), 100);
    
    showToast('Element pasted', 'success');
}

/**
 * Duplicate element
 */
function duplicateElement(elementId) {
    if (!formElements[elementId]) return;
    
    clipboardElement = JSON.parse(JSON.stringify(formElements[elementId]));
    pasteElement();
}

/**
 * Move element up in order
 */
function moveElementUp(elementId) {
    const element = formElements[elementId];
    if (!element) return;
    
    // Find which section contains this element
    let sectionId = element.section || currentSectionId;
    let sectionElements = null;
    
    // If section not found in element, search for it
    if (!formSections[sectionId] || !formSections[sectionId].elements.includes(elementId)) {
        for (const secId in formSections) {
            if (formSections[secId].elements.includes(elementId)) {
                sectionId = secId;
                sectionElements = formSections[secId].elements;
                break;
            }
        }
    } else {
        sectionElements = formSections[sectionId].elements;
    }
    
    if (!sectionElements) return;
    
    const index = sectionElements.indexOf(elementId);
    
    if (index > 0) {
        saveToHistory();
        // Swap with previous
        [sectionElements[index], sectionElements[index - 1]] = [sectionElements[index - 1], sectionElements[index]];
        rebuildFromState();
        selectElement($(`#${elementId}`));
    }
}

/**
 * Move element down in order
 */
function moveElementDown(elementId) {
    const element = formElements[elementId];
    if (!element) return;
    
    // Find which section contains this element
    let sectionId = element.section || currentSectionId;
    let sectionElements = null;
    
    // If section not found in element, search for it
    if (!formSections[sectionId] || !formSections[sectionId].elements.includes(elementId)) {
        for (const secId in formSections) {
            if (formSections[secId].elements.includes(elementId)) {
                sectionId = secId;
                sectionElements = formSections[secId].elements;
                break;
            }
        }
    } else {
        sectionElements = formSections[sectionId].elements;
    }
    
    if (!sectionElements) return;
    
    const index = sectionElements.indexOf(elementId);
    
    if (index < sectionElements.length - 1) {
        saveToHistory();
        // Swap with next
        [sectionElements[index], sectionElements[index + 1]] = [sectionElements[index + 1], sectionElements[index]];
        rebuildFromState();
        selectElement($(`#${elementId}`));
    }
}

/**
 * Clear current section
 */
function clearCurrentSection() {
    if (!formSections[currentSectionId]) return;
    
    Swal.fire({
        title: 'Clear Section?',
        text: 'This will remove all elements from the current section.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#dc3545',
        cancelButtonColor: '#6c757d',
        confirmButtonText: 'Yes, clear it!'
    }).then((result) => {
        if (result.isConfirmed) {
            saveToHistory();
            
            // Remove all elements in section
            formSections[currentSectionId].elements.forEach(elemId => {
                delete formElements[elemId];
            });
            formSections[currentSectionId].elements = [];
            
            rebuildFromState();
            showToast('Section cleared', 'success');
        }
    });
}

/**
 * Select all elements in current section
 */
function selectAllElements() {
    if (!formSections[currentSectionId]) return;
    
    const elements = formSections[currentSectionId].elements;
    if (elements.length > 0) {
        // Select the first element (multi-select can be added later)
        selectElement($(`#${elements[0]}`));
        showToast(`${elements.length} element(s) in section`, 'info');
    }
}

// ============================================
// Panel Resize System
// ============================================

let isResizing = false;
let currentResizePanel = null;
let startX = 0;
let startWidth = 0;
let resizeAnimationFrame = null;
let pendingWidth = null;

/**
 * Initialize panel resize functionality
 * Uses event delegation for reliable binding after DOM changes
 */
function initializePanelResize() {
    const $elementsPanel = $('.elements-panel');
    const $propertiesPanel = $('.properties-panel');
    
    // Remove any existing handlers to prevent duplicates
    $(document).off('mousedown.panelresize');
    $(document).off('mousemove.panelresize');
    $(document).off('mouseup.panelresize');
    
    // Elements panel resize - use event delegation
    $(document).on('mousedown.panelresize', '#elements-resize-handle', function(e) {
        e.preventDefault();
        e.stopPropagation();
        isResizing = true;
        currentResizePanel = 'elements';
        startX = e.pageX;
        startWidth = $('.elements-panel').width();
        $('body').addClass('resizing');
        $(this).addClass('active');
    });
    
    // Properties panel resize - use event delegation
    $(document).on('mousedown.panelresize', '#properties-resize-handle', function(e) {
        e.preventDefault();
        e.stopPropagation();
        isResizing = true;
        currentResizePanel = 'properties';
        startX = e.pageX;
        startWidth = $('.properties-panel').width();
        $('body').addClass('resizing');
        $(this).addClass('active');
    });
    
    // Mouse move handler - use requestAnimationFrame for smooth performance
    $(document).on('mousemove.panelresize', function(e) {
        if (!isResizing) return;
        
        e.preventDefault();
        
        const diff = e.pageX - startX;
        
        if (currentResizePanel === 'elements') {
            pendingWidth = { panel: 'elements', width: Math.min(Math.max(startWidth + diff, 200), 500) };
        } else if (currentResizePanel === 'properties') {
            pendingWidth = { panel: 'properties', width: Math.min(Math.max(startWidth - diff, 250), 600) };
        }
        
        // Use requestAnimationFrame for smooth rendering
        if (!resizeAnimationFrame) {
            resizeAnimationFrame = requestAnimationFrame(applyPendingResize);
        }
    });
    
    // Mouse up handler
    $(document).on('mouseup.panelresize', function() {
        if (isResizing) {
            isResizing = false;
            currentResizePanel = null;
            $('body').removeClass('resizing');
            $('.panel-resize-handle').removeClass('active');
            
            // Cancel any pending animation frame
            if (resizeAnimationFrame) {
                cancelAnimationFrame(resizeAnimationFrame);
                resizeAnimationFrame = null;
            }
            
            // Apply final resize
            if (pendingWidth) {
                applyPendingResize();
            }
            
            // Save panel widths to localStorage
            localStorage.setItem('formBuilder_elementsWidth', $('.elements-panel').width());
            localStorage.setItem('formBuilder_propertiesWidth', $('.properties-panel').width());
            
            pendingWidth = null;
        }
    });
    
    // Restore saved widths
    const savedElementsWidth = localStorage.getItem('formBuilder_elementsWidth');
    const savedPropertiesWidth = localStorage.getItem('formBuilder_propertiesWidth');
    
    if (savedElementsWidth) {
        $elementsPanel.css('width', savedElementsWidth + 'px');
    }
    if (savedPropertiesWidth) {
        $propertiesPanel.css('width', savedPropertiesWidth + 'px');
    }
}

/**
 * Apply pending resize with requestAnimationFrame
 */
function applyPendingResize() {
    resizeAnimationFrame = null;
    
    if (!pendingWidth) return;
    
    if (pendingWidth.panel === 'elements') {
        $('.elements-panel').css('width', pendingWidth.width + 'px');
    } else if (pendingWidth.panel === 'properties') {
        $('.properties-panel').css('width', pendingWidth.width + 'px');
    }
}

/**
 * Reset element tabs to normal Bootstrap tab behavior
 */
function resetElementTabs() {
    // Remove 'show active' from all panes first
    $('#basic-elements, #advanced-elements, #layout-elements').removeClass('show active');
    // Reset nav links
    $('.element-category-tabs .nav-link').removeClass('active').attr('aria-selected', 'false');
    // Hide the tabs container if it was showing all
    $('.elements-container').removeClass('show-all-tabs');
}

/**
 * Show all element tab panes at once
 */
function showAllElementTabs() {
    // Add class to container to show all tabs
    $('.elements-container').addClass('show-all-tabs');
    // Make all panes visible
    $('#basic-elements, #advanced-elements, #layout-elements').addClass('show active');
    // Mark all nav links as active visually
    $('.element-category-tabs .nav-link').addClass('active');
}

// ============================================
// General Context Menu for Other Areas
// ============================================

/**
 * Initialize general context menus for navbar, elements panel, properties panel
 */
function initializeGeneralContextMenus() {
    // Navbar context menu
    $(document).off('contextmenu.navbar', '.toolbar').on('contextmenu.navbar', '.toolbar', function(e) {
        e.preventDefault();
        showGeneralContextMenu(e.pageX, e.pageY, 'navbar');
    });
    
    // Elements panel context menu (on empty space)
    $(document).off('contextmenu.elementspanel', '.elements-panel').on('contextmenu.elementspanel', '.elements-panel', function(e) {
        if (!$(e.target).closest('.element-item').length) {
            e.preventDefault();
            showGeneralContextMenu(e.pageX, e.pageY, 'elements-panel');
        }
    });
    
    // Element item context menu
    $(document).off('contextmenu.elementitem', '.element-item').on('contextmenu.elementitem', '.element-item', function(e) {
        e.preventDefault();
        e.stopPropagation();
        const elementType = $(this).data('type');
        const elementSubtype = $(this).data('element-type');
        showElementItemContextMenu(e.pageX, e.pageY, elementType, elementSubtype);
    });
    
    // Properties panel context menu
    $(document).off('contextmenu.propertiespanel', '.properties-panel').on('contextmenu.propertiespanel', '.properties-panel', function(e) {
        if (!$(e.target).is('input, textarea, select') && !$(e.target).closest('.form-control, .form-select').length) {
            e.preventDefault();
            showGeneralContextMenu(e.pageX, e.pageY, 'properties-panel');
        }
    });
}

/**
 * Show general context menu based on area
 */
function showGeneralContextMenu(x, y, area) {
    hideAllContextMenus();
    
    let menuItems = '';
    
    switch (area) {
        case 'navbar':
            menuItems = `
                <li class="context-menu-item" data-action="new-form"><i class="fas fa-file me-2"></i>New Form</li>
                <li class="context-menu-item" data-action="save-form"><i class="fas fa-save me-2"></i>Save Form<span class="shortcut">Ctrl+S</span></li>
                <li class="context-menu-divider"></li>
                <li class="context-menu-item" data-action="import-json"><i class="fas fa-file-import me-2"></i>Import JSON</li>
                <li class="context-menu-item" data-action="export-json"><i class="fas fa-file-export me-2"></i>Export JSON</li>
                <li class="context-menu-divider"></li>
                <li class="context-menu-item" data-action="preview-form"><i class="fas fa-eye me-2"></i>Preview Form</li>
                <li class="context-menu-item" data-action="show-json"><i class="fas fa-code me-2"></i>View JSON</li>
                <li class="context-menu-divider"></li>
                <li class="context-menu-item" data-action="toggle-dark"><i class="fas fa-moon me-2"></i>Toggle Dark Mode</li>
                <li class="context-menu-item" data-action="keyboard-shortcuts"><i class="fas fa-keyboard me-2"></i>Keyboard Shortcuts</li>
            `;
            break;
        case 'elements-panel':
            menuItems = `
                <li class="context-menu-item" data-action="show-basic-tab"><i class="fas fa-cube me-2"></i>Basic Elements</li>
                <li class="context-menu-item" data-action="show-advanced-tab"><i class="fas fa-sliders-h me-2"></i>Advanced Elements</li>
                <li class="context-menu-item" data-action="show-layout-tab"><i class="fas fa-columns me-2"></i>Layout Elements</li>
                <li class="context-menu-divider"></li>
                <li class="context-menu-item" data-action="expand-all"><i class="fas fa-expand-alt me-2"></i>Show All Categories</li>
                <li class="context-menu-divider"></li>
                <li class="context-menu-item" data-action="reset-panel-width"><i class="fas fa-arrows-alt-h me-2"></i>Reset Panel Width</li>
            `;
            break;
        case 'properties-panel':
            menuItems = `
                <li class="context-menu-item" data-action="reset-properties"><i class="fas fa-undo me-2"></i>Reset to Defaults</li>
                <li class="context-menu-divider"></li>
                <li class="context-menu-item" data-action="copy-element-json"><i class="fas fa-copy me-2"></i>Copy Element JSON</li>
                <li class="context-menu-divider"></li>
                <li class="context-menu-item" data-action="reset-panel-width"><i class="fas fa-arrows-alt-h me-2"></i>Reset Panel Width</li>
            `;
            break;
    }
    
    const $menu = $('<div>').addClass('context-menu general-context-menu').attr('id', 'general-context-menu').html(`
        <ul class="context-menu-list">${menuItems}</ul>
    `);
    
    // Remove existing general menu
    $('#general-context-menu').remove();
    
    // Position and show
    $('body').append($menu);
    
    // Adjust position
    const menuWidth = $menu.outerWidth();
    const menuHeight = $menu.outerHeight();
    
    if (x + menuWidth > $(window).width()) {
        x = $(window).width() - menuWidth - 10;
    }
    if (y + menuHeight > $(window).height()) {
        y = $(window).height() - menuHeight - 10;
    }
    
    $menu.css({
        display: 'block',
        left: x + 'px',
        top: y + 'px'
    });
}

/**
 * Show context menu for element items in the palette
 */
function showElementItemContextMenu(x, y, type, subtype) {
    hideAllContextMenus();
    
    const $menu = $('<div>').addClass('context-menu general-context-menu').attr('id', 'general-context-menu').html(`
        <ul class="context-menu-list">
            <li class="context-menu-item" data-action="add-element" data-type="${type}" data-subtype="${subtype || ''}">
                <i class="fas fa-plus me-2"></i>Add to Form
            </li>
            <li class="context-menu-item" data-action="add-multiple" data-type="${type}" data-subtype="${subtype || ''}">
                <i class="fas fa-layer-group me-2"></i>Add Multiple (x3)
            </li>
        </ul>
    `);
    
    $('#general-context-menu').remove();
    $('body').append($menu);
    
    const menuWidth = $menu.outerWidth();
    const menuHeight = $menu.outerHeight();
    
    if (x + menuWidth > $(window).width()) {
        x = $(window).width() - menuWidth - 10;
    }
    if (y + menuHeight > $(window).height()) {
        y = $(window).height() - menuHeight - 10;
    }
    
    $menu.css({
        display: 'block',
        left: x + 'px',
        top: y + 'px'
    });
}

/**
 * Handle general context menu actions
 */
$(document).off('click.generalcontext', '.general-context-menu .context-menu-item').on('click.generalcontext', '.general-context-menu .context-menu-item', function(e) {
    e.preventDefault();
    e.stopPropagation();
    
    const action = $(this).data('action');
    const type = $(this).data('type');
    const subtype = $(this).data('subtype');
    
    hideAllContextMenus();
    
    setTimeout(function() {
        switch (action) {
            case 'new-form':
                if (typeof clearCanvas === 'function') clearCanvas();
                break;
            case 'save-form':
                if (typeof saveForm === 'function') saveForm();
                break;
            case 'import-json':
                $('#importJsonModal').modal('show');
                break;
            case 'export-json':
                if (typeof exportFormToJson === 'function') exportFormToJson();
                break;
            case 'preview-form':
                if (typeof previewForm === 'function') previewForm();
                break;
            case 'show-json':
                if (typeof showJsonOutput === 'function') showJsonOutput();
                break;
            case 'toggle-dark':
                $('#darkModeToggle').click();
                break;
            case 'keyboard-shortcuts':
                $('#shortcutsModal').modal('show');
                break;
            case 'show-basic-tab':
                // Reset to normal tab view and show Basic
                resetElementTabs();
                $('#basic-tab').tab('show');
                break;
            case 'show-advanced-tab':
                // Reset to normal tab view and show Advanced
                resetElementTabs();
                $('#advanced-tab').tab('show');
                break;
            case 'show-layout-tab':
                // Reset to normal tab view and show Layout
                resetElementTabs();
                $('#layout-tab').tab('show');
                break;
            case 'collapse-all':
                // Collapse all element categories - show only Basic tab
                resetElementTabs();
                $('#basic-tab').tab('show');
                showToast('Showing Basic elements only', 'info');
                break;
            case 'expand-all':
                // Show all element tabs at once by making all panes visible
                showAllElementTabs();
                showToast('All element categories visible', 'info');
                break;
            case 'reset-panel-width':
                localStorage.removeItem('formBuilder_elementsWidth');
                localStorage.removeItem('formBuilder_propertiesWidth');
                $('.elements-panel').css('width', '300px');
                $('.properties-panel').css('width', '350px');
                showToast('Panel widths reset', 'success');
                break;
            case 'reset-properties':
                if (selectedElement && formElements[selectedElement]) {
                    // Reset to defaults would need implementation based on element type
                    showToast('Reset properties not yet implemented', 'info');
                }
                break;
            case 'copy-element-json':
                if (selectedElement && formElements[selectedElement]) {
                    const json = JSON.stringify(formElements[selectedElement], null, 2);
                    navigator.clipboard.writeText(json).then(() => {
                        showToast('Element JSON copied!', 'success');
                    });
                }
                break;
            case 'add-element':
                if (typeof createElementInSection === 'function') {
                    createElementInSection(type, subtype || type, currentSectionId);
                }
                break;
            case 'add-multiple':
                if (typeof createElementInSection === 'function') {
                    for (let i = 0; i < 3; i++) {
                        createElementInSection(type, subtype || type, currentSectionId);
                    }
                }
                break;
        }
    }, 10);
});

/**
 * Override hideAllContextMenus to also hide general context menu
 */
const originalHideAllContextMenus = hideAllContextMenus;
hideAllContextMenus = function() {
    $('#context-menu, #canvas-context-menu, #general-context-menu').hide();
    $('#general-context-menu').remove();
};

// Initialize context menu and panel resize when document is ready
$(document).ready(function() {
    initializeContextMenu();
    initializeGeneralContextMenus();
    initializePanelResize();
    initializeAIFormGenerator();
    initializeAIChatAssistant();
});

/**
 * Detect provider from model name
 */
function detectProviderFromModel(modelName) {
    if (!modelName || modelName === 'auto') return null;
    
    // OpenAI models
    if (modelName.startsWith('gpt-') || modelName.startsWith('o1') || modelName.startsWith('o3') || 
        modelName.startsWith('o4') || modelName.includes('chatgpt')) {
        return 'openai';
    }
    
    // Anthropic models
    if (modelName.startsWith('claude-')) {
        return 'anthropic';
    }
    
    // Google models
    if (modelName.startsWith('gemini-')) {
        return 'google';
    }
    
    // Groq models
    if (modelName.startsWith('llama-') || modelName.startsWith('mixtral-')) {
        return 'groq';
    }
    
    return null;
}

/**
 * Session usage tracking
 */
let sessionUsage = {
    tokens: 0,
    requests: 0,
    lastReset: Date.now()
};

/**
 * Load session usage from storage
 */
function loadSessionUsage() {
    const saved = localStorage.getItem('formBuilder_sessionUsage');
    if (saved) {
        try {
            sessionUsage = JSON.parse(saved);
            // Reset if older than 1 minute (for TPM tracking)
            if (Date.now() - sessionUsage.lastReset > 60000) {
                sessionUsage = { tokens: 0, requests: 0, lastReset: Date.now() };
            }
        } catch (e) {
            sessionUsage = { tokens: 0, requests: 0, lastReset: Date.now() };
        }
    }
}

/**
 * Save and update session usage
 */
function updateSessionUsage(tokens, requests = 1) {
    // Reset if more than 1 minute has passed
    if (Date.now() - sessionUsage.lastReset > 60000) {
        sessionUsage = { tokens: 0, requests: 0, lastReset: Date.now() };
    }
    
    sessionUsage.tokens += tokens;
    sessionUsage.requests += requests;
    localStorage.setItem('formBuilder_sessionUsage', JSON.stringify(sessionUsage));
}

/**
 * Get model rate limits
 */
function getModelLimits(provider, model) {
    const models = {
        openai: {
            'gpt-4o-mini': { tpm: 60000, rpm: 3, rpd: 200 },
            'gpt-4o': { tpm: 10000, rpm: 3, rpd: 200 },
            'gpt-4-turbo': { tpm: 10000, rpm: 3, rpd: 200 },
            'gpt-3.5-turbo': { tpm: 40000, rpm: 3, rpd: 200 },
            'o1': { tpm: 150000, rpm: 3, rpd: 200 },
            'o3-mini': { tpm: 1000000, rpm: 150, rpd: 200 },
            'chatgpt-4o-latest': { tpm: 10000, rpm: 3, rpd: 200 }
        },
        anthropic: {
            'claude-3-5-sonnet-20241022': { tpm: 40000, rpm: 5 },
            'claude-3-haiku-20240307': { tpm: 100000, rpm: 5 }
        },
        google: {
            'gemini-1.5-flash-latest': { rpm: 15, rpd: 1500 },
            'gemini-1.5-pro-latest': { rpm: 2, rpd: 50 },
            'gemini-flash-latest': { rpm: 15, rpd: 1500 },
            'gemini-pro-latest': { rpm: 2, rpd: 50 }
        },
        groq: {
            'llama-3.1-8b-instant': { tpm: 30000, rpm: 30 },
            'llama-3.3-70b-instruct': { tpm: 20000, rpm: 30 }
        }
    };
    
    return models[provider]?.[model] || { tpm: 150000, rpm: 3, rpd: 200 };
}

/**
 * AI Form Generator Module
 * Uses real AI APIs to generate form elements from natural language
 */
function initializeAIFormGenerator() {
    // Load saved provider first
    const savedProvider = localStorage.getItem('formBuilder_aiProvider') || 'openai';
    $('#ai-api-provider').val(savedProvider);
    
    // Load provider-specific API key
    const savedApiKey = localStorage.getItem(`formBuilder_aiApiKey_${savedProvider}`);
    const savedModel = localStorage.getItem('formBuilder_aiModel') || 'gpt-4o-mini';
    const savedEndpoint = localStorage.getItem('formBuilder_aiEndpoint') || '';
    
    if (savedApiKey) {
        $('#ai-api-key').val(savedApiKey);
    } else {
        $('#ai-api-key').val('');
    }
    $('#ai-api-model').val(savedModel);
    $('#ai-api-endpoint').val(savedEndpoint);
    
    // Update models based on provider
    updateModelOptions(savedProvider);
    
    // Provider change handler
    $('#ai-api-provider').on('change', function() {
        const provider = $(this).val();
        updateModelOptions(provider);
        updateAPIKeyHelp(provider);
        
        // Load provider-specific API key
        const providerApiKey = localStorage.getItem(`formBuilder_aiApiKey_${provider}`);
        if (providerApiKey) {
            $('#ai-api-key').val(providerApiKey);
        } else {
            $('#ai-api-key').val('');
        }
        
        if (provider === 'custom') {
            $('#custom-endpoint-wrapper').show();
        } else {
            $('#custom-endpoint-wrapper').hide();
        }
        
        localStorage.setItem('formBuilder_aiProvider', provider);
    });
    
    // Show initial help
    updateAPIKeyHelp(savedProvider);
    
    // Model change handler
    $('#ai-api-model').on('change', function() {
        localStorage.setItem('formBuilder_aiModel', $(this).val());
    });
    
    // Toggle API key visibility
    $('#toggle-api-key').on('click', function() {
        const $input = $('#ai-api-key');
        const $icon = $(this).find('i');
        
        if ($input.attr('type') === 'password') {
            $input.attr('type', 'text');
            $icon.removeClass('fa-eye').addClass('fa-eye-slash');
        } else {
            $input.attr('type', 'password');
            $icon.removeClass('fa-eye-slash').addClass('fa-eye');
        }
    });
    
    // Save API key
    $('#save-api-key').on('click', function() {
        const provider = $('#ai-api-provider').val();
        const apiKey = $('#ai-api-key').val().trim();
        const endpoint = $('#ai-api-endpoint').val().trim();
        
        if (apiKey) {
            // Save with provider-specific key
            localStorage.setItem(`formBuilder_aiApiKey_${provider}`, apiKey);
            if (endpoint) {
                localStorage.setItem('formBuilder_aiEndpoint', endpoint);
            }
            showSwalToast(`${provider.toUpperCase()} API key saved securely in browser`, 'success');
        } else {
            localStorage.removeItem(`formBuilder_aiApiKey_${provider}`);
            showSwalToast('API key removed', 'info');
        }
    });
    
    // Quick example buttons
    $('.ai-example-btn').on('click', function() {
        const example = $(this).data('example');
        const examples = {
            contact: "Create a contact form with name (required), email address (required), phone number, subject dropdown with options: General Inquiry, Support, Sales, Partnership, and a message textarea (required).",
            registration: "Create a user registration form with first name (required), last name (required), email (required), password (required), confirm password, date of birth, gender radio buttons with options: Male, Female, Other, terms and conditions checkbox (required).",
            feedback: "Create a feedback form with name, email, rating radio buttons from 1 to 5 stars, category dropdown with options: Product, Service, Website, Other, detailed feedback textarea (required), and would you recommend us checkbox.",
            order: "Create an order form with customer name (required), email (required), phone, shipping address textarea (required), product dropdown with options: Product A, Product B, Product C, quantity number field, special instructions textarea, and express shipping checkbox.",
            survey: "Create a survey form with full name, age number field, occupation, education level dropdown with options: High School, Bachelor's, Master's, PhD, satisfaction rating radio 1-5, suggestions textarea, and subscribe to newsletter checkbox.",
            booking: "Create a booking form with guest name (required), email (required), phone (required), check-in date (required), check-out date (required), number of guests number field, room type dropdown with options: Single, Double, Suite, Deluxe, special requests textarea.",
            dependent: "Create a location form with Country dropdown (USA, Canada, UK) and a dependent State dropdown that changes based on the selected country. For USA show: California, New York, Texas. For Canada show: Ontario, Quebec, British Columbia. For UK show: England, Scotland, Wales."
        };
        $('#ai-form-description').val(examples[example] || '');
    });
    
    // Generate with AI button
    $('#ai-generate-form-btn').on('click', function() {
        const description = $('#ai-form-description').val().trim();
        if (!description) {
            showSwalToast('Please enter a form description', 'warning');
            return;
        }
        
        const apiKey = $('#ai-api-key').val().trim();
        if (!apiKey) {
            showAIError('Please enter your API key to use AI generation');
            return;
        }
        
        generateFormWithAI(description);
    });
    
    // Fallback button (local parsing)
    $('#ai-fallback-btn').on('click', function() {
        const description = $('#ai-form-description').val().trim();
        if (!description) {
            showSwalToast('Please enter a form description', 'warning');
            return;
        }
        
        generateFormLocally(description);
    });
}

/**
 * Updates model options based on selected provider
 */
function updateModelOptions(provider) {
    const $modelSelect = $('#ai-api-model');
    $modelSelect.empty();
    
    const models = {
        openai: [
            { value: 'gpt-4o-mini', text: 'GPT-4o Mini (60K TPM)', limit: { tpm: 60000, rpm: 3, rpd: 200 } },
            { value: 'gpt-4o', text: 'GPT-4o (10K TPM)', limit: { tpm: 10000, rpm: 3, rpd: 200 } },
            { value: 'gpt-4-turbo', text: 'GPT-4 Turbo', limit: { tpm: 10000, rpm: 3, rpd: 200 } },
            { value: 'gpt-3.5-turbo', text: 'GPT-3.5 Turbo (40K TPM)', limit: { tpm: 40000, rpm: 3, rpd: 200 } },
            { value: 'o1', text: 'O1 Reasoning (150K TPM)', limit: { tpm: 150000, rpm: 3, rpd: 200 } },
            { value: 'o1-mini', text: 'O1 Mini (1M TPM, 150 RPM)', limit: { tpm: 1000000, rpm: 150, rpd: 200 } },
            { value: 'chatgpt-4o-latest', text: 'ChatGPT-4o Latest', limit: { tpm: 10000, rpm: 3, rpd: 200 } }
        ],
        anthropic: [
            { value: 'claude-3-5-sonnet-20241022', text: 'Claude 3.5 Sonnet (Best)', limit: { tpm: 40000, rpm: 5 } },
            { value: 'claude-3-haiku-20240307', text: 'Claude 3 Haiku (Fast)', limit: { tpm: 100000, rpm: 5 } }
        ],
        google: [
            { value: 'gemini-1.5-flash-latest', text: 'Gemini 1.5 Flash Latest (Fast)', limit: { rpm: 15, rpd: 1500 } },
            { value: 'gemini-1.5-pro-latest', text: 'Gemini 1.5 Pro Latest (Best)', limit: { rpm: 2, rpd: 50 } },
            { value: 'gemini-flash-latest', text: 'Gemini Flash Latest (Fastest)', limit: { rpm: 15, rpd: 1500 } },
            { value: 'gemini-pro-latest', text: 'Gemini Pro Latest', limit: { rpm: 2, rpd: 50 } }
        ],
        groq: [
            { value: 'llama-3.1-8b-instant', text: 'Llama 3.1 8B Instant (Fastest)', limit: { tpm: 30000, rpm: 30 } },
            { value: 'llama-3.3-70b-instruct', text: 'Llama 3.3 70B Instruct (Best)', limit: { tpm: 20000, rpm: 30 } }
        ],
        custom: [
            { value: 'custom', text: 'Custom Model' }
        ]
    };
    
    (models[provider] || models.openai).forEach(model => {
        $modelSelect.append(`<option value="${model.value}">${model.text}</option>`);
    });
}

/**
 * Updates the API key help text with links
 */
function updateAPIKeyHelp(provider) {
    const $help = $('#ai-api-help');
    const $helpText = $('#api-help-text');
    
    const helpInfo = {
        openai: '<a href="https://platform.openai.com/api-keys" target="_blank" class="alert-link">OpenAI Platform <i class="fas fa-external-link-alt fa-xs"></i></a> (Requires XAMPP due to CORS)',
        anthropic: '<a href="https://console.anthropic.com/settings/keys" target="_blank" class="alert-link">Anthropic Console <i class="fas fa-external-link-alt fa-xs"></i></a> (Requires XAMPP due to CORS)',
        google: '<a href="https://aistudio.google.com/apikey" target="_blank" class="alert-link">Google AI Studio <i class="fas fa-external-link-alt fa-xs"></i></a> (Free, works in browser)',
        groq: '<a href="https://console.groq.com/keys" target="_blank" class="alert-link">Groq Console <i class="fas fa-external-link-alt fa-xs"></i></a> (Free, works in browser - Recommended!)',
        custom: 'Enter your custom API endpoint URL below'
    };
    
    if (helpInfo[provider]) {
        $helpText.html(helpInfo[provider]);
        $help.slideDown();
    } else {
        $help.slideUp();
    }
}

/**
 * Shows error in the AI modal
 */
function showAIError(message) {
    $('#ai-error-message').text(message);
    $('#ai-error-display').show();
    setTimeout(() => {
        $('#ai-error-display').fadeOut();
    }, 5000);
}

/**
 * Generates form using AI API
 */
async function generateFormWithAI(description) {
    const $progress = $('#ai-generation-progress');
    const $status = $('#ai-generation-status');
    const $btn = $('#ai-generate-form-btn');
    const $error = $('#ai-error-display');
    
    // Hide previous errors
    $error.hide();
    
    // Show progress
    $progress.show();
    $btn.prop('disabled', true);
    $status.text('Connecting to AI...');
    
    // Get configuration
    const apiKey = $('#ai-api-key').val().trim();
    const provider = $('#ai-api-provider').val();
    const model = $('#ai-api-model').val();
    const customEndpoint = $('#ai-api-endpoint').val().trim();
    
    // Options
    const addValidation = $('#ai-add-validation').is(':checked');
    const addPlaceholders = $('#ai-add-placeholders').is(':checked');
    const replaceForm = $('#ai-replace-form').is(':checked');
    const addHeader = $('#ai-add-header').is(':checked');
    
    // Build the prompt
    const systemPrompt = buildSystemPrompt(addValidation, addPlaceholders);
    const userPrompt = description;
    
    try {
        $status.text('Sending request to AI...');
        
        const response = await callAIAPI(provider, apiKey, model, systemPrompt, userPrompt, customEndpoint);
        
        $status.text('Processing AI response...');
        
        // Parse the response
        const formData = parseAIResponse(response);
        
        if (!formData || !formData.formElements || !formData.formSections) {
            throw new Error('AI returned invalid form structure. Missing required fields.');
        }
        
        $status.text('Importing form...');
        
        // Use the existing import function which handles everything properly
        const jsonString = JSON.stringify(formData);
        importFormFromJson(jsonString);
        
        $status.text('Form generated successfully!');
        
        const elementCount = Object.keys(formData.formElements).length;
        
        setTimeout(() => {
            $progress.hide();
            $btn.prop('disabled', false);
            $('#aiGeneratorModal').modal('hide');
            showSwalToast(`Form generated with ${elementCount} fields using AI!`, 'success');
        }, 500);
        
    } catch (error) {
        console.error('AI generation error:', error);
        $progress.hide();
        $btn.prop('disabled', false);
        showAIError(error.message || 'Failed to generate form. Please check your API key and try again.');
    }
}

/**
 * Builds the system prompt for the AI
 */
function buildSystemPrompt(addValidation, addPlaceholders) {
    return `You are a form builder AI assistant. Generate a complete form JSON based on the user's description.

CRITICAL: Return ONLY valid JSON matching the EXACT structure below. NO markdown, NO code blocks, NO explanations.

⚠️ IMPORTANT: When user mentions "dependent", "cascading", "related", "based on", or "changes with" dropdowns:
YOU MUST use "dependentOn" and "dependencyRules" fields (see example #4 below)

REQUIRED JSON STRUCTURE:
{
  "formTitle": "Form Title Here",
  "formDescription": "Brief description",
  "formSections": {
    "1": {
      "title": "Section 1",
      "elements": ["element-1", "element-2"]
    }
  },
  "formElements": {
    "element-1": {
      "id": "element-1",
      "type": "input",
      "label": "Field Label",
      "value": "",
      "required": false,
      "section": 1,
      "locked": false,
      "conditions": {"enabled": false, "logic": "all", "groups": []},
      "validation": {"enabled": false, "pattern": "", "message": ""},
      "attributes": {
        "type": "text",
        "name": "field_name",
        "id": "field_name",
        "class": "form-control",
        "placeholder": "Enter text"
      }
    }
  }
}

ELEMENT TYPES & ATTRIBUTES:

1. TEXT INPUT:
{
  "type": "input",
  "label": "Field Name",
  "value": "",
  "required": ${addValidation ? 'true' : 'false'},
  "section": 1,
  "locked": false,
  "conditions": {"enabled": false, "logic": "all", "groups": []},
  "validation": {"enabled": false, "pattern": "", "message": ""},
  "attributes": {
    "type": "text|email|tel|number|date|time|password|url|file",
    "name": "field_name",
    "id": "field_id",
    "class": "form-control",
    "placeholder": "${addPlaceholders ? 'Enter value' : ''}"
  }
}

2. TEXTAREA:
{
  "type": "textarea",
  "label": "Message",
  "attributes": {
    "name": "message",
    "id": "message",
    "class": "form-control",
    "placeholder": "${addPlaceholders ? 'Enter message' : ''}",
    "rows": "4"
  }
}

3. SELECT DROPDOWN:
{
  "type": "select",
  "label": "Country",
  "options": [
    {"value": "", "displayValue": "Choose"},
    {"value": "usa", "displayValue": "United States"},
    {"value": "canada", "displayValue": "Canada"}
  ],
  "attributes": {
    "name": "country",
    "id": "country",
    "class": "form-select"
  }
}

4. DEPENDENT DROPDOWN (CRITICAL - Use when user mentions related/cascading/dependent fields):

Parent dropdown:
{
  "id": "element-1",
  "type": "select",
  "label": "Country",
  "value": "",
  "required": true,
  "section": 1,
  "locked": false,
  "conditions": {"enabled": false, "logic": "all", "groups": []},
  "validation": {"enabled": false, "pattern": "", "message": ""},
  "options": [
    {"value": "", "displayValue": "Choose Country"},
    {"value": "usa", "displayValue": "United States"},
    {"value": "canada", "displayValue": "Canada"},
    {"value": "uk", "displayValue": "United Kingdom"}
  ],
  "attributes": {"name": "country", "id": "country", "class": "form-select"}
}

Child (dependent) dropdown - MUST include dependentOn and dependencyRules:
{
  "id": "element-2",
  "type": "select",
  "label": "State",
  "value": "",
  "required": true,
  "section": 1,
  "locked": false,
  "conditions": {"enabled": false, "logic": "all", "groups": []},
  "validation": {"enabled": false, "pattern": "", "message": ""},
  "dependentOn": "Country",
  "dependencyRules": {
    "usa": [
      {"value": "ca", "displayValue": "California"},
      {"value": "ny", "displayValue": "New York"},
      {"value": "tx", "displayValue": "Texas"}
    ],
    "canada": [
      {"value": "on", "displayValue": "Ontario"},
      {"value": "qc", "displayValue": "Quebec"},
      {"value": "bc", "displayValue": "British Columbia"}
    ],
    "uk": [
      {"value": "england", "displayValue": "England"},
      {"value": "scotland", "displayValue": "Scotland"},
      {"value": "wales", "displayValue": "Wales"}
    ]
  },
  "options": [],
  "attributes": {"name": "state", "id": "state", "class": "form-select"}
}

DEPENDENT DROPDOWN RULES:
- "dependentOn" value MUST EXACTLY match parent field "label" (case-sensitive)
- "dependencyRules" keys MUST match parent "options" "value" fields
- Child dropdown "options" MUST be empty array []
- Use when user says: "dependent", "cascading", "based on", "changes with", "related to"
- Examples: Country->State, Category->Subcategory, Make->Model, Department->Position

5. RADIO BUTTONS:
{
  "type": "radio",
  "label": "Gender",
  "options": [
    {"value": "", "displayValue": ""},
    {"value": "male", "displayValue": "Male"},
    {"value": "female", "displayValue": "Female"}
  ],
  "attributes": {"name": "gender", "id": "gender", "class": "form-check-input"}
}

6. CHECKBOXES:
{
  "type": "checkbox",
  "label": "Interests",
  "options": [
    {"value": "", "displayValue": ""},
    {"value": "sports", "displayValue": "Sports"},
    {"value": "music", "displayValue": "Music"}
  ],
  "attributes": {"name": "interests", "id": "interests", "class": "form-check-input"}
}

7. HEADER:
{
  "type": "header",
  "label": "Section Title",
  "tag": "h3",
  "content": "Section Title"
}

8. PARAGRAPH:
{
  "type": "paragraph",
  "label": "Info Text",
  "content": "Description text here"
}

IMPORTANT RULES:
- Element IDs: "element-1", "element-2", etc. (sequential)
- Section reference: "section": 1 (number)
- formSections["1"].elements: ["element-1", "element-2"] (array of element IDs)
- Always include: conditions, validation, locked: false
- attributes.name and attributes.id: use lowercase with underscores
- For large datasets (countries, states): Include 5-8 examples only
- Keep response under 2000 tokens

Return ONLY the JSON object. No extra text.`;
}

/**
 * Calls the AI API through proxy or directly based on provider
 */
async function callAIAPI(provider, apiKey, model, systemPrompt, userPrompt, customEndpoint) {
    // Try PHP proxy first (for XAMPP), fallback to direct API call
    const basePath = window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/') + 1);
    const proxyUrl = basePath + 'api/ai-proxy.php';
    
    // Check if we're on localhost with PHP support
    const useProxy = window.location.port !== '5500' && window.location.port !== '5501';
    
    if (useProxy) {
        // Use PHP proxy
        console.log('Using PHP proxy at:', proxyUrl);
        
        const response = await fetch(proxyUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                provider: provider,
                apiKey: apiKey,
                model: model,
                systemPrompt: systemPrompt,
                userPrompt: userPrompt,
                customEndpoint: customEndpoint
            })
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error?.message || `API error: ${response.status} ${response.statusText}`);
        }
        
        const data = await response.json();
        
        if (data.error) {
            throw new Error(data.error.message || 'API returned an error');
        }
        
        return extractAIContent(provider, data);
    } else {
        // Direct API call (may have CORS issues with some providers)
        // Groq and Google typically allow browser requests with proper headers
        console.log('Using direct API call for provider:', provider);
        
        let endpoint, headers, body;
        
        switch (provider) {
            case 'openai':
                // OpenAI doesn't support browser CORS - suggest using Groq instead
                throw new Error('OpenAI does not support browser requests due to CORS. Please use Groq (free) or run via XAMPP Apache. Groq uses the same API format and is free!');
                
            case 'anthropic':
                throw new Error('Anthropic does not support browser requests due to CORS. Please use Groq (free) or run via XAMPP Apache.');
                
            case 'google':
                endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
                headers = { 'Content-Type': 'application/json' };
                body = {
                    contents: [{
                        parts: [{ text: `${systemPrompt}\n\nUser request: ${userPrompt}` }]
                    }],
                    generationConfig: {
                        temperature: 0.7,
                        maxOutputTokens: 16000
                    }
                };
                break;
                
            case 'groq':
                endpoint = 'https://api.groq.com/openai/v1/chat/completions';
                headers = {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                };
                body = {
                    model: model,
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: userPrompt }
                    ],
                    temperature: 0.7,
                    max_tokens: 16000
                };
                break;
                
            case 'custom':
                endpoint = customEndpoint;
                headers = {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                };
                body = {
                    model: model,
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: userPrompt }
                    ],
                    temperature: 0.7,
                    max_tokens: 16000
                };
                break;
                
            default:
                throw new Error('Unknown API provider');
        }
        
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: headers,
            body: JSON.stringify(body)
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error?.message || `API error: ${response.status} ${response.statusText}`);
        }
        
        const data = await response.json();
        return extractAIContent(provider, data);
    }
}

/**
 * Extracts content from AI response based on provider
 */
function extractAIContent(provider, data) {
    switch (provider) {
        case 'openai':
        case 'groq':
        case 'custom':
            const content = data.choices?.[0]?.message?.content || '';
            const finishReason = data.choices?.[0]?.finish_reason;
            
            // Log if response was incomplete
            if (finishReason === 'length' || finishReason === 'max_tokens') {
                console.warn(`⚠️ Response truncated due to ${finishReason}. Consider increasing max_tokens.`);
            }
            
            return content;
            
        case 'anthropic':
            return data.content?.[0]?.text || '';
            
        case 'google':
            return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
            
        default:
            return '';
    }
}

/**
 * Parses the AI response to extract form data
 */
function parseAIResponse(response) {
    // Try to extract JSON from the response
    let jsonStr = response.trim();
    
    // Remove markdown code blocks if present
    jsonStr = jsonStr.replace(/^```json?\s*\n?/i, '').replace(/\n?```\s*$/i, '');
    
    // Try to find JSON object in the response
    const jsonMatch = jsonStr.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
        jsonStr = jsonMatch[0];
    }
    
    // Fix common JSON issues from AI responses
    jsonStr = fixCommonJSONIssues(jsonStr);
    
    try {
        return JSON.parse(jsonStr);
    } catch (e) {
        console.error('Failed to parse AI response:', e);
        console.error('Problematic JSON:', jsonStr);
        
        // Try multiple aggressive fixes
        const fixes = [
            // Fix 1: Remove trailing commas
            (str) => str.replace(/,(\s*[}\]])/g, '$1'),
            
            // Fix 2: Fix unescaped quotes in strings
            (str) => str.replace(/:\s*"([^"]*)"([^",:}\]]*?)"/g, ':"$1\\"$2"'),
            
            // Fix 3: Remove incomplete last array element
            (str) => str.replace(/,\s*\{[^}]*$/, '\n]'),
            
            // Fix 4: Close unclosed strings
            (str) => {
                // Count quotes, if odd, add closing quote before next delimiter
                const lines = str.split('\n');
                return lines.map(line => {
                    const quoteCount = (line.match(/"/g) || []).length;
                    if (quoteCount % 2 !== 0 && !/[,\{\}\[\]]$/.test(line.trim())) {
                        return line + '"';
                    }
                    return line;
                }).join('\n');
            }
        ];
        
        for (const fix of fixes) {
            try {
                let fixed = jsonStr;
                for (const f of fixes) {
                    fixed = f(fixed);
                }
                const parsed = JSON.parse(fixed);
                console.log('Successfully recovered JSON with fixes');
                return parsed;
            } catch (e3) {
                continue;
            }
        }
        
        // Last resort: Try to salvage what we can
        try {
            // Try to extract formElements if the structure exists
            const elementsMatch = jsonStr.match(/"formElements"\s*:\s*\{([\s\S]*?)\}/);
            const sectionsMatch = jsonStr.match(/"formSections"\s*:\s*\{([\s\S]*?)\}/);
            
            if (elementsMatch && sectionsMatch) {
                console.log('Attempting to recover partial form data');
                return {
                    formTitle: 'Generated Form',
                    formDescription: 'AI Generated',
                    formSections: { "1": { "title": "Section 1", "elements": [] } },
                    formElements: {}
                };
            }
        } catch (e4) {
            // Give up
        }
        
        throw new Error('Failed to parse AI response. The response format is invalid. Try: 1) Using simpler descriptions, 2) Requesting fewer options, or 3) Using "Quick Generate (No API)" mode.');
    }
}

/**
 * Fixes common JSON formatting issues from AI responses
 */
function fixCommonJSONIssues(jsonStr) {
    let fixed = jsonStr
        // Remove comments (// and /* */)
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/.*/g, '')
        // Fix trailing commas before } or ]
        .replace(/,(\s*[}\]])/g, '$1')
        // Fix missing commas between properties (basic heuristic)
        .replace(/"\s*\n\s*"/g, '",\n"')
        // Fix single quotes to double quotes (in property names)
        .replace(/'([^']+)':/g, '"$1":')
        // Remove any text before first { or after last }
        .replace(/^[^{]*/, '')
        .replace(/[^}]*$/, '')
        .trim();
    
    // Fix missing commas between object elements in arrays
    // Pattern: }  { (closing brace, whitespace, opening brace without comma)
    fixed = fixed.replace(/\}(\s*)\{/g, '},\n{');
    
    // Fix missing commas between array elements
    // Pattern: ]  [ (closing bracket, whitespace, opening bracket without comma)
    fixed = fixed.replace(/\](\s*)\[/g, '],\n[');
    
    // Fix incomplete arrays/objects at the end (truncated responses)
    const openBraces = (fixed.match(/\{/g) || []).length;
    const closeBraces = (fixed.match(/\}/g) || []).length;
    const openBrackets = (fixed.match(/\[/g) || []).length;
    const closeBrackets = (fixed.match(/\]/g) || []).length;
    
    // Add missing closing brackets/braces
    for (let i = 0; i < (openBrackets - closeBrackets); i++) {
        fixed += '\n]';
    }
    for (let i = 0; i < (openBraces - closeBraces); i++) {
        fixed += '\n}';
    }
    
    // Remove incomplete last element if JSON was truncated
    // Look for patterns like: {"value": "something"  (no closing brace)
    fixed = fixed.replace(/,\s*\{[^}]*$/, '');
    fixed = fixed.replace(/,\s*\[[^\]]*$/, '');
    
    return fixed;
}

/**
 * Generates form locally without API (fallback)
 */
function generateFormLocally(description) {
    const $progress = $('#ai-generation-progress');
    const $status = $('#ai-generation-status');
    const $btn = $('#ai-fallback-btn');
    const $aiBtn = $('#ai-generate-form-btn');
    
    // Show progress
    $progress.show();
    $btn.prop('disabled', true);
    $aiBtn.prop('disabled', true);
    $status.text('Analyzing your description...');
    
    // Options
    const addValidation = $('#ai-add-validation').is(':checked');
    const addPlaceholders = $('#ai-add-placeholders').is(':checked');
    const replaceForm = $('#ai-replace-form').is(':checked');
    const addHeader = $('#ai-add-header').is(':checked');
    
    setTimeout(() => {
        $status.text('Identifying form fields...');
        
        setTimeout(() => {
            $status.text('Generating form elements...');
            
            setTimeout(() => {
                try {
                    // Parse the description
                    const elements = parseFormDescription(description, addValidation, addPlaceholders);
                    
                    if (elements.length === 0) {
                        $progress.hide();
                        $btn.prop('disabled', false);
                        $aiBtn.prop('disabled', false);
                        showSwalToast('Could not identify any form fields. Please try a more detailed description.', 'warning');
                        return;
                    }
                    
                    // Clear form if replace option is checked
                    if (replaceForm) {
                        clearCanvas();
                    }
                    
                    // Extract form title from description
                    const formTitle = extractFormTitle(description);
                    if (formTitle) {
                        $('#form-title-input').val(formTitle);
                        $('#form-desc-input').val('Generated with AI Form Generator');
                    }
                    
                    // Add header if option is checked
                    if (addHeader && formTitle) {
                        createElementFromAI({
                            type: 'header',
                            content: formTitle,
                            tag: 'h2'
                        });
                    }
                    
                    // Create each element
                    elements.forEach((el, index) => {
                        setTimeout(() => {
                            createElementFromAI(el);
                        }, index * 50);
                    });
                    
                    $status.text('Form generated successfully!');
                    
                    setTimeout(() => {
                        $progress.hide();
                        $btn.prop('disabled', false);
                        $aiBtn.prop('disabled', false);
                        $('#aiGeneratorModal').modal('hide');
                        showSwalToast(`Form generated with ${elements.length} fields (local parsing)!`, 'success');
                    }, 500);
                    
                } catch (error) {
                    console.error('Local generation error:', error);
                    $progress.hide();
                    $btn.prop('disabled', false);
                    $aiBtn.prop('disabled', false);
                    showSwalToast('Error generating form. Please try again.', 'error');
                }
            }, 300);
        }, 300);
    }, 300);
}

/**
 * Extracts form title from description
 * @param {string} description - The form description
 * @returns {string} The form title
 */
function extractFormTitle(description) {
    const patterns = [
        /create\s+(?:a|an)\s+([^,\.\n]+?)(?:\s+form|\s+with)/i,
        /build\s+(?:a|an)\s+([^,\.\n]+?)(?:\s+form|\s+with)/i,
        /make\s+(?:a|an)\s+([^,\.\n]+?)(?:\s+form|\s+with)/i,
        /([^,\.\n]+?)\s+form/i
    ];
    
    for (const pattern of patterns) {
        const match = description.match(pattern);
        if (match) {
            let title = match[1].trim();
            // Capitalize first letter of each word
            title = title.replace(/\b\w/g, c => c.toUpperCase());
            if (!title.toLowerCase().includes('form')) {
                title += ' Form';
            }
            return title;
        }
    }
    
    return 'Generated Form';
}

/**
 * Parses natural language description to identify form fields
 * @param {string} description - The form description
 * @param {boolean} addValidation - Whether to add validations
 * @param {boolean} addPlaceholders - Whether to add placeholders
 * @returns {Array} Array of element configurations
 */
function parseFormDescription(description, addValidation, addPlaceholders) {
    const elements = [];
    const descLower = description.toLowerCase();
    
    // Field patterns with their configurations
    const fieldPatterns = [
        // Email fields
        { pattern: /email\s*(?:address)?/gi, type: 'input', inputType: 'email', label: 'Email Address', placeholder: 'Enter your email' },
        
        // Name fields
        { pattern: /full\s*name/gi, type: 'input', inputType: 'text', label: 'Full Name', placeholder: 'Enter your full name' },
        { pattern: /first\s*name/gi, type: 'input', inputType: 'text', label: 'First Name', placeholder: 'Enter your first name' },
        { pattern: /last\s*name/gi, type: 'input', inputType: 'text', label: 'Last Name', placeholder: 'Enter your last name' },
        { pattern: /(?:customer|guest|user)?\s*name(?!\s*\w)/gi, type: 'input', inputType: 'text', label: 'Name', placeholder: 'Enter your name' },
        
        // Contact fields
        { pattern: /phone\s*(?:number)?/gi, type: 'input', inputType: 'tel', label: 'Phone Number', placeholder: 'Enter your phone number' },
        { pattern: /mobile\s*(?:number)?/gi, type: 'input', inputType: 'tel', label: 'Mobile Number', placeholder: 'Enter your mobile number' },
        { pattern: /website|url/gi, type: 'input', inputType: 'url', label: 'Website', placeholder: 'https://example.com' },
        
        // Password fields
        { pattern: /confirm\s*password/gi, type: 'input', inputType: 'password', label: 'Confirm Password', placeholder: 'Confirm your password' },
        { pattern: /password/gi, type: 'input', inputType: 'password', label: 'Password', placeholder: 'Enter your password' },
        
        // Date/Time fields
        { pattern: /date\s*of\s*birth|birth\s*date|dob/gi, type: 'input', inputType: 'date', label: 'Date of Birth', placeholder: '' },
        { pattern: /check[-\s]?in\s*date/gi, type: 'input', inputType: 'date', label: 'Check-in Date', placeholder: '' },
        { pattern: /check[-\s]?out\s*date/gi, type: 'input', inputType: 'date', label: 'Check-out Date', placeholder: '' },
        { pattern: /(?:availability|available)\s*date/gi, type: 'input', inputType: 'date', label: 'Availability Date', placeholder: '' },
        { pattern: /start\s*date/gi, type: 'input', inputType: 'date', label: 'Start Date', placeholder: '' },
        { pattern: /end\s*date/gi, type: 'input', inputType: 'date', label: 'End Date', placeholder: '' },
        { pattern: /(?<!check[-\s]?in\s|check[-\s]?out\s|availability\s|start\s|end\s)date(?!\s*of)/gi, type: 'input', inputType: 'date', label: 'Date', placeholder: '' },
        { pattern: /time/gi, type: 'input', inputType: 'time', label: 'Time', placeholder: '' },
        
        // Number fields
        { pattern: /(?:number\s*of\s*)?guests?/gi, type: 'input', inputType: 'number', label: 'Number of Guests', placeholder: '1' },
        { pattern: /age/gi, type: 'input', inputType: 'number', label: 'Age', placeholder: 'Enter your age' },
        { pattern: /quantity/gi, type: 'input', inputType: 'number', label: 'Quantity', placeholder: '1' },
        { pattern: /years?\s*(?:of\s*)?experience/gi, type: 'input', inputType: 'number', label: 'Years of Experience', placeholder: '0' },
        
        // File fields
        { pattern: /(?:upload\s*)?resume|cv/gi, type: 'input', inputType: 'file', label: 'Resume/CV', placeholder: '' },
        { pattern: /(?:upload\s*)?(?:profile\s*)?(?:photo|picture|image)/gi, type: 'input', inputType: 'file', label: 'Photo', placeholder: '' },
        { pattern: /(?:upload\s*)?file|attachment/gi, type: 'input', inputType: 'file', label: 'File Upload', placeholder: '' },
        
        // Textarea fields
        { pattern: /(?:detailed\s*)?message/gi, type: 'textarea', label: 'Message', placeholder: 'Enter your message' },
        { pattern: /(?:detailed\s*)?feedback/gi, type: 'textarea', label: 'Feedback', placeholder: 'Share your feedback' },
        { pattern: /cover\s*letter/gi, type: 'textarea', label: 'Cover Letter', placeholder: 'Write your cover letter' },
        { pattern: /description/gi, type: 'textarea', label: 'Description', placeholder: 'Enter description' },
        { pattern: /(?:additional\s*)?comments?/gi, type: 'textarea', label: 'Comments', placeholder: 'Enter your comments' },
        { pattern: /(?:special\s*)?(?:requests?|instructions?)/gi, type: 'textarea', label: 'Special Requests', placeholder: 'Any special requests or instructions' },
        { pattern: /suggestions?/gi, type: 'textarea', label: 'Suggestions', placeholder: 'Share your suggestions' },
        { pattern: /(?:shipping\s*|billing\s*)?address/gi, type: 'textarea', label: 'Address', placeholder: 'Enter your address' },
        { pattern: /bio(?:graphy)?/gi, type: 'textarea', label: 'Biography', placeholder: 'Tell us about yourself' },
        
        // Other input fields
        { pattern: /subject/gi, type: 'input', inputType: 'text', label: 'Subject', placeholder: 'Enter subject' },
        { pattern: /company|organization/gi, type: 'input', inputType: 'text', label: 'Company', placeholder: 'Enter company name' },
        { pattern: /occupation|job\s*title|position/gi, type: 'input', inputType: 'text', label: 'Occupation', placeholder: 'Enter your occupation' },
        { pattern: /city/gi, type: 'input', inputType: 'text', label: 'City', placeholder: 'Enter city' },
        { pattern: /country/gi, type: 'input', inputType: 'text', label: 'Country', placeholder: 'Enter country' },
        { pattern: /zip\s*(?:code)?|postal\s*code/gi, type: 'input', inputType: 'text', label: 'Zip Code', placeholder: 'Enter zip code' },
    ];
    
    // Track which patterns have been matched to avoid duplicates
    const matchedPatterns = new Set();
    
    // Find simple field matches
    fieldPatterns.forEach(fp => {
        const matches = description.match(fp.pattern);
        if (matches && !matchedPatterns.has(fp.label)) {
            matchedPatterns.add(fp.label);
            
            // Check if field is required
            const isRequired = checkIfRequired(description, fp.pattern);
            
            const element = {
                type: fp.type,
                label: fp.label,
                required: isRequired
            };
            
            if (fp.type === 'input') {
                element.inputType = fp.inputType;
            }
            
            if (addPlaceholders && fp.placeholder) {
                element.placeholder = fp.placeholder;
            }
            
            elements.push(element);
        }
    });
    
    // Find dropdown/select fields with options
    const dropdownPatterns = [
        /(\w+(?:\s+\w+)?)\s+(?:dropdown|select(?:ion)?)\s+(?:with\s+)?options?[:\s]+([^,\.\n]+(?:,\s*[^,\.\n]+)*)/gi,
        /(\w+(?:\s+\w+)?)\s+(?:dropdown|select(?:ion)?)\s+(?:with\s+)?(?:choices?|options?)\s*[:\s]+([^,\.\n]+(?:,\s*[^,\.\n]+)*)/gi
    ];
    
    dropdownPatterns.forEach(pattern => {
        let match;
        while ((match = pattern.exec(description)) !== null) {
            const fieldName = match[1].trim();
            const optionsStr = match[2];
            
            if (!matchedPatterns.has(fieldName)) {
                matchedPatterns.add(fieldName);
                
                const options = parseOptions(optionsStr);
                const isRequired = checkIfRequired(description, new RegExp(fieldName, 'gi'));
                
                elements.push({
                    type: 'select',
                    label: capitalizeWords(fieldName),
                    required: isRequired,
                    options: options
                });
            }
        }
    });
    
    // Find radio button fields
    const radioPatterns = [
        /(\w+(?:\s+\w+)?)\s+radio(?:\s+buttons?)?\s+(?:with\s+)?options?[:\s]+([^,\.\n]+(?:,\s*[^,\.\n]+)*)/gi,
        /(\w+(?:\s+\w+)?)\s+radio(?:\s+buttons?)?\s+(?:from\s+)?(\d+)\s+(?:to\s+)?(\d+)/gi
    ];
    
    radioPatterns.forEach((pattern, idx) => {
        let match;
        while ((match = pattern.exec(description)) !== null) {
            const fieldName = match[1].trim();
            
            if (!matchedPatterns.has(fieldName)) {
                matchedPatterns.add(fieldName);
                
                let options;
                if (idx === 1 && match[2] && match[3]) {
                    // Range pattern (e.g., "1 to 5")
                    const start = parseInt(match[2]);
                    const end = parseInt(match[3]);
                    options = [];
                    for (let i = start; i <= end; i++) {
                        options.push({ value: i.toString(), displayValue: i.toString() });
                    }
                } else {
                    options = parseOptions(match[2]);
                }
                
                const isRequired = checkIfRequired(description, new RegExp(fieldName, 'gi'));
                
                elements.push({
                    type: 'radio',
                    label: capitalizeWords(fieldName),
                    required: isRequired,
                    options: options
                });
            }
        }
    });
    
    // Find gender as radio (special case)
    if (/gender/i.test(description) && !matchedPatterns.has('Gender')) {
        matchedPatterns.add('Gender');
        let genderOptions = [
            { value: 'male', displayValue: 'Male' },
            { value: 'female', displayValue: 'Female' }
        ];
        
        // Check for additional options
        if (/other/i.test(description)) {
            genderOptions.push({ value: 'other', displayValue: 'Other' });
        }
        if (/prefer\s*not/i.test(description)) {
            genderOptions.push({ value: 'prefer_not', displayValue: 'Prefer not to say' });
        }
        
        elements.push({
            type: 'radio',
            label: 'Gender',
            required: checkIfRequired(description, /gender/gi),
            options: genderOptions
        });
    }
    
    // Find rating fields
    if (/rating|satisfaction/i.test(description) && !matchedPatterns.has('Rating')) {
        matchedPatterns.add('Rating');
        
        // Extract range if specified
        const ratingMatch = description.match(/rating\s+(?:from\s+)?(\d+)[-\s]+(?:to\s+)?(\d+)/i) ||
                           description.match(/(\d+)[-\s]+(?:to\s+)?(\d+)\s+(?:stars?|rating)/i);
        
        let start = 1, end = 5;
        if (ratingMatch) {
            start = parseInt(ratingMatch[1]);
            end = parseInt(ratingMatch[2]);
        }
        
        const ratingOptions = [];
        for (let i = start; i <= end; i++) {
            ratingOptions.push({ value: i.toString(), displayValue: '★'.repeat(i) + ' (' + i + ')' });
        }
        
        elements.push({
            type: 'radio',
            label: 'Rating',
            required: checkIfRequired(description, /rating/gi),
            options: ratingOptions
        });
    }
    
    // Find checkbox fields
    const checkboxPatterns = [
        /(\w+(?:\s+\w+)*)\s+checkbox/gi,
        /(terms\s*(?:and\s*)?conditions?)/gi,
        /(subscribe\s*(?:to\s*)?(?:newsletter)?)/gi,
        /(express\s*shipping)/gi,
        /(would\s*you\s*recommend)/gi,
        /(agree\s*to)/gi
    ];
    
    checkboxPatterns.forEach(pattern => {
        let match;
        while ((match = pattern.exec(description)) !== null) {
            const fieldName = match[1].trim();
            const normalizedName = capitalizeWords(fieldName);
            
            if (!matchedPatterns.has(normalizedName)) {
                matchedPatterns.add(normalizedName);
                
                const isRequired = checkIfRequired(description, pattern);
                
                elements.push({
                    type: 'checkbox',
                    label: normalizedName,
                    required: isRequired,
                    options: [{ value: 'yes', displayValue: normalizedName }]
                });
            }
        }
    });
    
    return elements;
}

/**
 * Checks if a field is required based on the description
 * @param {string} description - Full description
 * @param {RegExp} fieldPattern - Pattern for the field
 * @returns {boolean}
 */
function checkIfRequired(description, fieldPattern) {
    // Find the field mention and check nearby text for "required"
    const match = description.match(fieldPattern);
    if (!match) return false;
    
    const fieldIndex = description.toLowerCase().indexOf(match[0].toLowerCase());
    const contextStart = Math.max(0, fieldIndex - 30);
    const contextEnd = Math.min(description.length, fieldIndex + match[0].length + 30);
    const context = description.substring(contextStart, contextEnd).toLowerCase();
    
    return /\brequired\b|\bmandatory\b|\bmust\b/.test(context);
}

/**
 * Parses options string into array of option objects
 * @param {string} optionsStr - Comma-separated options
 * @returns {Array}
 */
function parseOptions(optionsStr) {
    return optionsStr.split(/[,;]/)
        .map(opt => opt.trim())
        .filter(opt => opt.length > 0)
        .map(opt => ({
            value: opt.toLowerCase().replace(/\s+/g, '_'),
            displayValue: capitalizeWords(opt)
        }));
}

/**
 * Capitalizes first letter of each word
 * @param {string} str
 * @returns {string}
 */
function capitalizeWords(str) {
    return str.replace(/\b\w/g, c => c.toUpperCase());
}

/**
 * Creates a form element from AI-generated configuration
 * @param {Object} config - Element configuration
 */
function createElementFromAI(config) {
    // Skip invalid configs
    if (!config || !config.type) {
        console.warn('Skipping invalid AI element config:', config);
        return;
    }
    
    const elementId = 'element_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5);
    
    // Ensure label exists, generate one if missing
    const label = config.label || config.content || config.type.charAt(0).toUpperCase() + config.type.slice(1) + ' Field';
    const fieldId = label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    
    const element = {
        id: elementId,
        type: config.type,
        label: label,
        required: config.required || false,
        locked: false,
        section: currentSectionId,  // Track which section this belongs to
        attributes: {
            id: fieldId || 'field_' + elementId,
            name: fieldId || 'field_' + elementId
        }
    };
    
    // Type-specific configuration
    switch (config.type) {
        case 'input':
            element.attributes.type = config.inputType || 'text';
            element.attributes.placeholder = config.placeholder || '';
            break;
            
        case 'textarea':
            element.attributes.placeholder = config.placeholder || '';
            element.attributes.rows = '4';
            break;
            
        case 'select':
            element.options = [
                { value: '', displayValue: 'Choose an option' },
                ...(config.options || [])
            ];
            // Handle dependent dropdowns
            if (config.dependsOn) {
                element.dependsOn = config.dependsOn;
                element.dependencyRules = config.dependencyRules || {};
            }
            break;
            
        case 'radio':
        case 'checkbox':
            element.options = [
                { value: '', displayValue: '' },
                ...(config.options || [])
            ];
            break;
            
        case 'header':
            element.content = config.content || config.label;
            element.tag = config.tag || 'h3';
            break;
            
        case 'paragraph':
            element.content = config.content || '';
            break;
    }
    
    // Add to form elements
    formElements[elementId] = element;
    
    // Add to current section
    if (!formSections[currentSectionId]) {
        formSections[currentSectionId] = { title: 'Section 1', elements: [] };
    }
    formSections[currentSectionId].elements.push(elementId);
    
    // Create canvas element
    const $canvasElement = createCanvasElement(element);
    
    // Find the section container using the correct selector
    let $section = $(`.form-section[data-section-id="${currentSectionId}"]`);
    
    // If section doesn't exist, try to find any section
    if ($section.length === 0) {
        $section = $('.form-section').first();
    }
    
    // If still no section, append directly to form canvas
    if ($section.length === 0) {
        $section = $('#form-canvas');
    }
    
    // Remove placeholder if exists
    $section.find('.canvas-placeholder, .section-empty-placeholder').remove();
    
    // Append element
    $section.append($canvasElement);
    
    // Make it draggable and set up interactions
    initializeCanvasElement($canvasElement);
    
    // Update history
    if (typeof saveHistory === 'function') {
        saveHistory();
    }
}

/**
 * Initializes a canvas element to make it draggable and interactive
 */
function initializeCanvasElement($element) {
    // Make element draggable
    if (typeof makeElementDraggable === 'function') {
        makeElementDraggable($element);
    } else if ($element.draggable) {
        $element.draggable({
            helper: 'clone',
            revert: 'invalid',
            containment: '.canvas-section',
            cursor: 'move',
            zIndex: 1000
        });
    }
    
    // Set up click handlers for element selection
    $element.off('click').on('click', function(e) {
        e.stopPropagation();
        
        // Remove active class from all elements
        $('.canvas-element').removeClass('active');
        
        // Add active class to this element
        $(this).addClass('active');
        
        // Get element ID and open properties panel
        const elementId = $(this).data('element-id');
        if (elementId && typeof openPropertiesPanel === 'function') {
            openPropertiesPanel(elementId);
        }
    });
    
    // Setup hover effects
    $element.off('mouseenter mouseleave')
        .on('mouseenter', function() {
            if (!$(this).hasClass('active')) {
                $(this).addClass('hover');
            }
        })
        .on('mouseleave', function() {
            $(this).removeClass('hover');
        });
}

// =====================================================
// AI CHAT ASSISTANT
// =====================================================

/**
 * Conversation history for the AI chat
 */
let chatHistory = [];
let chatSessionId = Date.now();
let contextSizeInterval = null;

/**
 * Initialize AI Chat Assistant
 */
function initializeAIChatAssistant() {
    const $toggle = $('#ai-chat-toggle');
    const $panel = $('#ai-chat-panel');
    const $close = $('#ai-chat-close');
    const $input = $('#ai-chat-input');
    const $send = $('#ai-chat-send');
    const $messages = $('#ai-chat-messages');
    
    // Toggle chat panel
    $toggle.on('click', function() {
        $panel.toggleClass('active');
        if ($panel.hasClass('active')) {
            $toggle.addClass('hidden');
            $input.focus();
        }
    });
    
    // Close chat panel
    $close.on('click', function() {
        $panel.removeClass('active');
        $toggle.removeClass('hidden');
        // Stop context size updates
        if (contextSizeInterval) {
            clearInterval(contextSizeInterval);
            contextSizeInterval = null;
        }
    });
    
    // Send message on button click
    $send.on('click', function() {
        sendChatMessage();
    });
    
    // Send message on Enter (Shift+Enter for new line)
    $input.on('keydown', function(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendChatMessage();
        }
    });
    
    // Auto-resize textarea
    $input.on('input', function() {
        this.style.height = 'auto';
        this.style.height = Math.min(this.scrollHeight, 120) + 'px';
    });
    
    // Model selector change handler
    $('#ai-chat-model-select').on('change', function() {
        const value = $(this).val();
        const $customWrapper = $('#ai-chat-custom-model-wrapper');
        
        if (value === 'custom') {
            $customWrapper.slideDown(200);
            $('#ai-chat-custom-model').focus();
        } else {
            $customWrapper.slideUp(200);
            
            // Auto-detect provider from model name and update API key
            if (value !== 'auto') {
                const detectedProvider = detectProviderFromModel(value);
                if (detectedProvider) {
                    const currentProvider = $('#ai-api-provider').val();
                    if (detectedProvider !== currentProvider) {
                        // Update provider dropdown
                        $('#ai-api-provider').val(detectedProvider);
                        
                        // Load provider-specific API key
                        const providerApiKey = localStorage.getItem(`formBuilder_aiApiKey_${detectedProvider}`);
                        if (providerApiKey) {
                            $('#ai-api-key').val(providerApiKey);
                        } else {
                            $('#ai-api-key').val('');
                        }
                        
                        // Update model options for this provider
                        updateModelOptions(detectedProvider);
                        
                        // Set the model in the main dropdown to match (after a brief delay to ensure options are populated)
                        setTimeout(() => {
                            $('#ai-api-model').val(value);
                            // If the value doesn't exist in the dropdown, it won't be set - that's okay
                        }, 50);
                        
                        // Show notification
                        addChatMessage('system', `🔄 Switched to ${detectedProvider.toUpperCase()} provider with model ${value}`);
                    }
                }
            }
        }
        
        // Save preference
        localStorage.setItem('formBuilder_chatModel', value);
        
        // Update usage display with new model limits
        updateUsageDisplay();
    });
    
    // Load saved model preference
    const savedChatModel = localStorage.getItem('formBuilder_chatModel');
    if (savedChatModel) {
        $('#ai-chat-model-select').val(savedChatModel).trigger('change');
    }
    
    // Save custom model on change
    $('#ai-chat-custom-model').on('change', function() {
        localStorage.setItem('formBuilder_chatCustomModel', $(this).val());
    });
    
    // Load saved custom model
    const savedCustomModel = localStorage.getItem('formBuilder_chatCustomModel');
    if (savedCustomModel) {
        $('#ai-chat-custom-model').val(savedCustomModel);
    }
    
    // Settings panel toggle
    let contextSizeInterval = null;
    $('#ai-chat-settings').on('click', function() {
        const $panel = $('#ai-chat-settings-panel');
        $panel.slideToggle(200, function() {
            if ($panel.is(':visible')) {
                // Update immediately
                updateContextSizeEstimate();
                // Start periodic updates every 2 seconds while open
                contextSizeInterval = setInterval(updateContextSizeEstimate, 2000);
            } else {
                // Stop periodic updates when closed
                if (contextSizeInterval) {
                    clearInterval(contextSizeInterval);
                    contextSizeInterval = null;
                }
            }
        });
    });
    
    $('#ai-chat-settings-close').on('click', function() {
        $('#ai-chat-settings-panel').slideUp(200);
        if (contextSizeInterval) {
            clearInterval(contextSizeInterval);
            contextSizeInterval = null;
        }
    });
    
    // Load saved settings
    const freeChatMode = localStorage.getItem('formBuilder_freeChatMode') === 'true';
    const fullHistory = localStorage.getItem('formBuilder_fullHistory') === 'true';
    const unlimitedContext = localStorage.getItem('formBuilder_unlimitedContext') === 'true';
    
    $('#ai-free-chat-toggle').prop('checked', freeChatMode);
    $('#ai-full-history-toggle').prop('checked', fullHistory);
    $('#ai-unlimited-context-toggle').prop('checked', unlimitedContext);
    
    // Save settings on change
    $('#ai-free-chat-toggle').on('change', function() {
        const isEnabled = $(this).prop('checked');
        localStorage.setItem('formBuilder_freeChatMode', isEnabled);
        addChatMessage('system', isEnabled ? 
            '✅ Free Chat Mode enabled - I can now answer general questions!' : 
            '🎯 Focused on form building tasks only');
        updateContextSizeEstimate();
    });
    
    $('#ai-full-history-toggle').on('change', function() {
        const isEnabled = $(this).prop('checked');
        localStorage.setItem('formBuilder_fullHistory', isEnabled);
        addChatMessage('system', isEnabled ? 
            '📚 Using full conversation history' : 
            '📖 Using last 10 messages only');
        updateContextSizeEstimate();
    });
    
    $('#ai-unlimited-context-toggle').on('change', function() {
        const isEnabled = $(this).prop('checked');
        localStorage.setItem('formBuilder_unlimitedContext', isEnabled);
        addChatMessage('system', isEnabled ? 
            '♾️ Including all form details in context' : 
            '📋 Using compact context mode');
        updateContextSizeEstimate();
    });
    
    // Update context size estimate when settings panel opens
    $('#ai-chat-settings').on('click', function() {
        setTimeout(updateContextSizeEstimate, 100);
    });
    
    // Show quick actions on first open
    setTimeout(() => addQuickActionButtons(), 500);
}

/**
 * Update context size estimate
 */
function updateContextSizeEstimate() {
    const systemPrompt = buildAdvancedChatPrompt();
    const fullHistory = localStorage.getItem('formBuilder_fullHistory') === 'true';
    const conversationMessages = fullHistory ? chatHistory : chatHistory.slice(-10);
    const totalText = systemPrompt + JSON.stringify(conversationMessages);
    const estimatedTokens = Math.ceil(totalText.length / 4);
    
    // Estimate API requests (input + expected output)
    const expectedOutputTokens = 2000;
    const totalTokens = estimatedTokens + expectedOutputTokens;
    const estimatedRequests = Math.ceil(totalTokens / 1000);
    
    const $estimate = $('#ai-context-size');
    if ($estimate.length) {
        $estimate.html(`~${estimatedTokens.toLocaleString()} tokens<br><small>(~${estimatedRequests} requests)</small>`);
        
        // Color code based on size
        if (estimatedTokens > 10000) {
            $estimate.css('color', '#dc3545'); // red
        } else if (estimatedTokens > 5000) {
            $estimate.css('color', '#ff9800'); // orange
        } else {
            $estimate.css('color', '#28a745'); // green
        }
    }
    
    // Update usage stats
    updateUsageDisplay();
    
    // Also update after any chat interaction or form change
    // This runs even if settings panel is closed (for next open)
}

/**
 * Update usage statistics display
 */
function updateUsageDisplay() {
    const provider = $('#ai-api-provider').val();
    const model = $('#ai-api-model').val();
    const limits = getModelLimits(provider, model);
    
    loadSessionUsage();
    
    // Update model name
    $('#current-model-name').text(`${provider} ${model}`);
    
    // Update tokens usage
    const tokenPercent = limits.tpm ? Math.min((sessionUsage.tokens / limits.tpm * 100), 100) : 0;
    $('#usage-tokens-text').text(`${sessionUsage.tokens.toLocaleString()} / ${limits.tpm?.toLocaleString() || 'N/A'}`);
    $('#usage-tokens-bar').css('width', tokenPercent + '%');
    
    // Color code token bar
    if (tokenPercent > 80) {
        $('#usage-tokens-bar').removeClass('warning').addClass('danger');
    } else if (tokenPercent > 60) {
        $('#usage-tokens-bar').removeClass('danger').addClass('warning');
    } else {
        $('#usage-tokens-bar').removeClass('warning danger');
    }
    
    // Update requests usage
    const requestPercent = limits.rpm ? Math.min((sessionUsage.requests / limits.rpm * 100), 100) : 0;
    $('#usage-requests-text').text(`${sessionUsage.requests} / ${limits.rpm || 'N/A'}`);
    $('#usage-requests-bar').css('width', requestPercent + '%');
    
    // Color code request bar
    if (requestPercent > 80) {
        $('#usage-requests-bar').removeClass('warning').addClass('danger');
    } else if (requestPercent > 60) {
        $('#usage-requests-bar').removeClass('danger').addClass('warning');
    } else {
        $('#usage-requests-bar').removeClass('warning danger');
    }
}

/**
 * Add quick action buttons
 */
function addQuickActionButtons() {
    const $messages = $('#ai-chat-messages');
    const $quickActions = $('<div>').addClass('quick-actions-container');
    
    const actions = [
        { icon: 'fa-plus', text: 'Add Field', prompt: 'Add a new field to my form' },
        { icon: 'fa-edit', text: 'Modify Field', prompt: 'Modify an existing field' },
        { icon: 'fa-trash', text: 'Remove Field', prompt: 'Remove a field from my form' },
        { icon: 'fa-file-import', text: 'New Form', prompt: 'Create a completely new form' },
        { icon: 'fa-link', text: 'Add Dropdown', prompt: 'Add a dependent dropdown' },
        { icon: 'fa-check-circle', text: 'Add Validation', prompt: 'Add validation rules' }
    ];
    
    actions.forEach(action => {
        const $btn = $('<button>')
            .addClass('quick-action-btn')
            .html(`<i class="fas ${action.icon}"></i> ${action.text}`)
            .on('click', function() {
                $('#ai-chat-input').val(action.prompt).focus();
            });
        $quickActions.append($btn);
    });
    
    $messages.append($quickActions);
}

/**
 * Send chat message to AI
 */
async function sendChatMessage() {
    const $input = $('#ai-chat-input');
    const $send = $('#ai-chat-send');
    const $messages = $('#ai-chat-messages');
    
    const userMessage = $input.val().trim();
    if (!userMessage) return;
    
    // Add user message to UI
    addChatMessage('user', userMessage);
    
    // Clear input
    $input.val('');
    $input.css('height', 'auto');
    
    // Add to history
    chatHistory.push({ role: 'user', content: userMessage });
    
    // Update context size estimate if settings panel is open
    updateContextSizeEstimate();
    
    // Disable send button
    $send.prop('disabled', true);
    
    // Show typing indicator
    const typingId = addTypingIndicator();
    
    try {
        // Get API configuration
        const apiConfig = getAIApiConfig();
        if (!apiConfig) {
            throw new Error('Please configure your AI API settings first. Click the "AI Form Generator" button in the toolbar to set up your API key.');
        }
        
        // Build advanced context-aware prompt
        const systemPrompt = buildAdvancedChatPrompt();
        
        // Get conversation history limit from settings
        const fullHistory = localStorage.getItem('formBuilder_fullHistory') === 'true';
        const conversationMessages = fullHistory ? chatHistory : chatHistory.slice(-10);
        
        // Estimate request size (rough token count)
        const totalText = systemPrompt + JSON.stringify(conversationMessages);
        const estimatedTokens = Math.ceil(totalText.length / 4); // ~4 chars per token
        
        // Load session usage
        loadSessionUsage();
        
        // Check rate limits
        const limits = getModelLimits(apiConfig.provider, apiConfig.model);
        const tokenPercent = limits.tpm ? (sessionUsage.tokens / limits.tpm * 100).toFixed(0) : 0;
        const requestPercent = limits.rpm ? (sessionUsage.requests / limits.rpm * 100).toFixed(0) : 0;
        
        // Warn if approaching limits
        if ((limits.tpm && tokenPercent > 80) || (limits.rpm && requestPercent > 80)) {
            console.warn(`⚠️ Approaching rate limits: ${tokenPercent}% tokens, ${requestPercent}% requests`);
            removeTypingIndicator(typingId);
            addChatMessage('system', `⚠️ **Rate Limit Warning**\n\nYou are approaching your API rate limits:\n• **${sessionUsage.tokens.toLocaleString()}** / ${limits.tpm?.toLocaleString() || 'N/A'} tokens per minute (${tokenPercent}%)\n• **${sessionUsage.requests}** / ${limits.rpm || 'N/A'} requests per minute (${requestPercent}%)\n\nWait a moment before continuing or you may get rate limited.`);
            $send.prop('disabled', false);
            return;
        }
        
        // Estimate API requests consumed
        // Google Gemini: ~1 request per 1000 tokens (input + output)
        // Approximate: input tokens + expected output (16000 max_tokens)
        const expectedOutputTokens = 2000; // Conservative estimate for typical response
        const totalTokens = estimatedTokens + expectedOutputTokens;
        const estimatedRequests = Math.ceil(totalTokens / 1000);
        
        // Warn if context is very large
        if (estimatedTokens > 10000) {
            console.warn(`⚠️ Large request: ~${estimatedTokens} tokens. Consider disabling "Unlimited Context" or "Full History" in settings.`);
            removeTypingIndicator(typingId);
            addChatMessage('system', `⚠️ **Large Context Warning**\n\nThis request will consume approximately:\n• **${estimatedTokens.toLocaleString()} input tokens**\n• **~${expectedOutputTokens.toLocaleString()} output tokens** (estimated)\n• **~${estimatedRequests} API requests** (based on token count)\n\n💡 **To reduce usage:**\n- Disable "Unlimited Context" in settings\n- Disable "Full Conversation History"\n- Keep conversations focused\n\nSend message anyway?`);
            
            // Add confirm buttons
            const $confirmBtn = $('<button>')
                .addClass('btn btn-sm btn-warning me-2 mt-2')
                .html('<i class="fas fa-check"></i> Send Anyway')
                .on('click', async function() {
                    $(this).prop('disabled', true).parent().remove();
                    const newTypingId = addTypingIndicator();
                    try {
                        const response = await callAIChatAPI(
                            apiConfig.provider,
                            apiConfig.apiKey,
                            apiConfig.model,
                            systemPrompt,
                            conversationMessages,
                            apiConfig.customEndpoint
                        );
                        removeTypingIndicator(newTypingId);
                        const result = await parseAndExecuteChatResponse(response, userMessage);
                        addChatMessage('ai', result.message);
                        chatHistory.push({ role: 'assistant', content: result.message });
                        if (result.actions && result.actions.length > 0) {
                            addActionButtons(result.actions);
                        }
                    } catch (error) {
                        removeTypingIndicator(newTypingId);
                        addChatMessage('ai', '❌ Error: ' + error.message);
                        console.error('Chat error:', error);
                    }
                });
            
            const $cancelBtn = $('<button>')
                .addClass('btn btn-sm btn-secondary mt-2')
                .html('<i class="fas fa-times"></i> Cancel')
                .on('click', function() {
                    $(this).parent().remove();
                });
            
            $('#ai-chat-messages .ai-bubble').last().append($('<div>').append($confirmBtn, $cancelBtn));
            $send.prop('disabled', false);
            return;
        }
        
        const response = await callAIChatAPI(
            apiConfig.provider,
            apiConfig.apiKey,
            apiConfig.model,
            systemPrompt,
            conversationMessages,
            apiConfig.customEndpoint
        );
        
        // Remove typing indicator
        removeTypingIndicator(typingId);
        
        // Check if response seems incomplete (ends abruptly)
        if (response && !response.endsWith('.') && !response.endsWith('!') && !response.endsWith('?') && 
            !response.includes('```') && response.length > 50) {
            console.warn('Response may be incomplete - consider enabling "Unlimited Context" off or reducing message history');
        }
        
        // Update session usage
        updateSessionUsage(estimatedTokens + expectedOutputTokens, 1);
        
        // Parse AI response and execute actions
        const result = await parseAndExecuteChatResponse(response, userMessage);
        
        // Add AI response
        addChatMessage('ai', result.message);
        chatHistory.push({ role: 'assistant', content: result.message });
        
        // Update context size estimate
        updateContextSizeEstimate();
        
        // Show action buttons if needed
        if (result.actions && result.actions.length > 0) {
            addActionButtons(result.actions);
        }
        
    } catch (error) {
        removeTypingIndicator(typingId);
        addChatMessage('ai', '❌ Error: ' + error.message);
        console.error('Chat error:', error);
    } finally {
        $send.prop('disabled', false);
    }
}

/**
 * Build advanced context-aware system prompt
 */
function buildAdvancedChatPrompt() {
    // Check if free chat mode is enabled
    const freeChatMode = localStorage.getItem('formBuilder_freeChatMode') === 'true';
    const unlimitedContext = localStorage.getItem('formBuilder_unlimitedContext') === 'true';
    
    // If free chat mode, provide a simpler, more open-ended prompt
    if (freeChatMode) {
        const elementCount = Object.keys(formElements).length;
        const basicContext = elementCount > 0 ? 
            `\n📋 Current Form: ${elementCount} field(s) in ${Object.keys(formSections).length} section(s)` : 
            '\n📋 Current Form: Empty';
        
        return `You are a helpful AI assistant with form building capabilities.${basicContext}

🎯 YOU CAN:
- Answer general questions about anything - provide COMPLETE, DETAILED responses
- Help with form building tasks (create, add, modify, remove fields)
- Provide information, explanations, and assistance
- Answer questions about API usage, limits, billing, and other topics

⚠️ IMPORTANT: Always provide COMPLETE answers. Do not stop mid-sentence. Finish your thoughts fully.

💬 RESPONSE FORMAT:
For general questions/conversations, respond naturally with FULL, COMPLETE answers.

For form building tasks, use JSON format:
\`\`\`json
{
  "action": "create|add|modify|remove|analyze|chat",
  "message": "Your response",
  "data": { /* action data if needed */ }
}
\`\`\`

📝 NOTE: When asked about API quotas, limits, or usage - explain that you don't have direct access to real-time API usage data, but you can provide general information about rate limits and best practices.

Feel free to have natural conversations and provide complete, helpful answers!`;
    }
    
    // Standard form-focused mode with detailed context
    const elementCount = Object.keys(formElements).length;
    const sectionCount = Object.keys(formSections).length;
    
    let currentFormContext = '';
    
    // If unlimited context is enabled, include full details
    if (unlimitedContext || elementCount <= 20) {
        if (elementCount > 0) {
            currentFormContext = '\n📋 CURRENT FORM STATE:\n';
            currentFormContext += `Form has ${sectionCount} section(s) with ${elementCount} field(s):\n\n`;
            
            for (const [id, element] of Object.entries(formElements)) {
                const required = element.required ? ' [REQUIRED]' : ' [OPTIONAL]';
                const dependent = element.dependentOn ? ` [DEPENDS ON: ${element.dependentOn}]` : '';
                
                currentFormContext += `📌 "${element.label}" (ID: ${id})\n`;
                currentFormContext += `   Type: ${element.type}${required}${dependent}\n`;
                
                // Include options for select/radio/checkbox
                if ((element.type === 'select' || element.type === 'radio' || element.type === 'checkbox') && element.options) {
                    const optionCount = element.options.filter(o => o.value).length;
                    const isDependentDropdown = element.dependentOn ? true : false;
                    currentFormContext += `   Options: ${optionCount} option(s)${isDependentDropdown ? ' [DEPENDENT - requires parentValue]' : ''}\n`;
                    
                    // Limit options shown to prevent massive context (show first 5 + count)
                    const visibleOptions = element.options.filter(o => o.value).slice(0, 5);
                    visibleOptions.forEach((opt, idx) => {
                        const parentInfo = opt.parentValue ? ` [parentValue: "${opt.parentValue}"]` : '';
                        currentFormContext += `      ${idx}. value="${opt.value}", display="${opt.displayValue}"${parentInfo}\n`;
                    });
                    
                    if (optionCount > 5) {
                        currentFormContext += `      ... and ${optionCount - 5} more options\n`;
                    }
                }
                
                // Include validation info
                if (element.validation && element.validation.enabled) {
                    currentFormContext += `   Validation: ${element.validation.message || 'Custom pattern'}\n`;
                }
                
                currentFormContext += '\n';
            }
        } else {
            currentFormContext = '\n📋 CURRENT FORM STATE: Empty (no fields yet)\n';
        }
    } else {
        // Compact mode - just list field labels
        currentFormContext = '\n📋 CURRENT FORM STATE:\n';
        currentFormContext += `Form has ${sectionCount} section(s) with ${elementCount} field(s):\n`;
        const labels = Object.values(formElements).map(e => `"${e.label}" (${e.type})`).join(', ');
        currentFormContext += labels + '\n';
    }
    
    return `You are an intelligent form builder assistant with direct manipulation capabilities.

${currentFormContext}

🎯 YOUR CAPABILITIES:
1. CREATE - Generate complete new forms from scratch
2. ADD - Add NEW fields to existing form
3. MODIFY - Change properties of EXISTING fields (including adding/removing options)
4. REMOVE - Delete fields from the form
5. ANALYZE - Explain form structure and suggest improvements

⚠️ CRITICAL RULES FOR UNDERSTANDING USER INTENT:

MODIFY vs ADD Detection:
- "add more options to X" = MODIFY (add options to existing field)
- "add more districts to district dropdown" = MODIFY (extend existing dropdown options)
- "update X field" = MODIFY (change existing field)
- "change X to Y" = MODIFY (alter existing field)
- "make X required/optional" = MODIFY (change property)
- "add validation to X" = MODIFY (add validation to existing field)

- "add a new email field" = ADD (create new field)
- "add email and phone" = ADD (create new fields)
- "create X field" = ADD (new field)

When user says "add more [items] to [existing field name]":
→ Use MODIFY action to extend the options array
→ Find the field by matching the label
→ Add new options to existing options array

📤 RESPONSE FORMAT:
You must respond with a JSON object wrapped in \`\`\`json code block:

\`\`\`json
{
  "action": "create|add|modify|remove|analyze|chat",
  "message": "Explain what you're doing",
  "data": { /* action-specific data */ }
}
\`\`\`

📋 ACTION DATA FORMATS:

**CREATE** - Full form JSON:
{
  "action": "create",
  "message": "Creating a contact form with 3 fields",
  "data": {
    "formTitle": "Contact Form",
    "formSections": { "1": { "title": "Section 1", "elements": ["element-1", "element-2"] } },
    "formElements": {
      "element-1": { "id": "element-1", "type": "input", "label": "Name", ... }
    }
  }
}

**ADD** - Array of new field objects:
{
  "action": "add",
  "message": "Adding email and phone fields",
  "data": [
    { "type": "input", "label": "Email", "required": true, "attributes": { "type": "email" } },
    { "type": "input", "label": "Phone", "attributes": { "type": "tel" } }
  ]
}

**MODIFY** - Array of modifications (use label OR elementId):
{
  "action": "modify",
  "message": "Adding 10 more districts to the District dropdown",
  "data": [
    {
      "elementLabel": "District",
      "changes": {
        "options": [
          { "value": "existing1", "displayValue": "Existing Option 1" },
          { "value": "new1", "displayValue": "New District 1" },
          { "value": "new2", "displayValue": "New District 2" }
        ]
      }
    }
  ]
}

**MODIFY (add options)** - When user wants to ADD more options:
{
  "action": "modify",
  "message": "Adding 5 more districts to District dropdown",
  "data": [
    {
      "elementLabel": "District",
      "operation": "addOptions",
      "newOptions": [
        { "value": "dist6", "displayValue": "District 6" },
        { "value": "dist7", "displayValue": "District 7" }
      ]
    }
  ]
}

⚠️ **CRITICAL: For DEPENDENT DROPDOWNS (when field has dependentOn):**
Each option MUST include "parentValue" field:
{
  "action": "modify",
  "message": "Adding 10 more districts for Tamil Nadu",
  "data": [
    {
      "elementLabel": "District",
      "operation": "addOptions",
      "newOptions": [
        { "value": "ariyalur", "displayValue": "Ariyalur", "parentValue": "tamil_nadu" },
        { "value": "chengalpattu", "displayValue": "Chengalpattu", "parentValue": "tamil_nadu" },
        { "value": "coimbatore", "displayValue": "Coimbatore", "parentValue": "tamil_nadu" }
      ]
    }
  ]
}

Format for dependent dropdown options:
- value: unique identifier (lowercase, no spaces)
- displayValue: human-readable label
- parentValue: MUST match the parent dropdown's option value (e.g., "tamil_nadu", "karnataka")

**MODIFY (change property)**:
{
  "action": "modify",
  "message": "Making Name field optional",
  "data": [
    { "elementLabel": "Name", "changes": { "required": false } }
  ]
}

**REMOVE** - Array of field identifiers (label or ID):
{
  "action": "remove",
  "message": "Removing the Phone field",
  "data": ["Phone"]
}

💡 EXAMPLES:

User: "add more districts to district dropdown"
Current form has: District dropdown with 5 options, depends on State field
Response:
\`\`\`json
{
  "action": "modify",
  "message": "I'll add more districts to the existing District dropdown. Since this is a dependent dropdown, I'll include the parentValue for each option.",
  "data": [
    {
      "elementLabel": "District",
      "operation": "addOptions",
      "newOptions": [
        { "value": "ariyalur", "displayValue": "Ariyalur", "parentValue": "tamil_nadu" },
        { "value": "chengalpattu", "displayValue": "Chengalpattu", "parentValue": "tamil_nadu" },
        { "value": "chennai", "displayValue": "Chennai", "parentValue": "tamil_nadu" },
        { "value": "coimbatore", "displayValue": "Coimbatore", "parentValue": "tamil_nadu" },
        { "value": "cuddalore", "displayValue": "Cuddalore", "parentValue": "tamil_nadu" },
        { "value": "dharamapuri", "displayValue": "Dharamapuri", "parentValue": "tamil_nadu" },
        { "value": "dindigul", "displayValue": "Dindigul", "parentValue": "tamil_nadu" },
        { "value": "erode", "displayValue": "Erode", "parentValue": "tamil_nadu" },
        { "value": "kallakurichi", "displayValue": "Kallakurichi", "parentValue": "tamil_nadu" },
        { "value": "kanchipuram", "displayValue": "Kanchipuram", "parentValue": "tamil_nadu" }
      ]
    }
  ]
}
\`\`\`

User: "add more options to color dropdown"
Current form has: Color dropdown with 3 options (not dependent)
Response:
\`\`\`json
{
  "action": "modify",
  "message": "Adding more color options to the Color dropdown",
  "data": [
    {
      "elementLabel": "Color",
      "operation": "addOptions",
      "newOptions": [
        { "value": "purple", "displayValue": "Purple" },
        { "value": "orange", "displayValue": "Orange" },
        { "value": "pink", "displayValue": "Pink" },
        { "value": "brown", "displayValue": "Brown" }
      ]
    }
  ]
}
\`\`\`

User: "add a new district field"
Response:
\`\`\`json
{
  "action": "add",
  "message": "Adding a new District field",
  "data": [
    { "type": "select", "label": "District", "options": [...] }
  ]
}
\`\`\`

User: "make email required"
Current form has: Email field (optional)
Response:
\`\`\`json
{
  "action": "modify",
  "message": "Making Email field required",
  "data": [
    { "elementLabel": "Email", "changes": { "required": true } }
  ]
}
\`\`\`

🎯 REMEMBER:
- Always check CURRENT FORM STATE above
- Match field labels exactly (case-insensitive)
- Use "addOptions" operation when adding to existing dropdowns
- Keep existing options when adding new ones
- **CRITICAL**: For dependent dropdowns, EVERY option MUST have "parentValue"
- When adding many options (10+), include ALL of them - don't truncate
- Generate complete responses - use all available tokens (up to 32000)
- Be conversational and friendly in messages`;
}

/**
 * Call AI API with conversation history and automatic token adjustment
 */
async function callAIChatAPI(provider, apiKey, model, systemPrompt, conversationMessages, customEndpoint, maxTokens = 32000) {
    try {
        return await callAIChatAPIInternal(provider, apiKey, model, systemPrompt, conversationMessages, customEndpoint, maxTokens);
    } catch (error) {
        // Check if error is about token limits
        const errorMsg = error.message.toLowerCase();
        if (errorMsg.includes('max_tokens') || errorMsg.includes('token') && errorMsg.includes('large')) {
            // Extract the actual max tokens from error message if possible
            const maxMatch = error.message.match(/(\d+)\s+completion tokens/i);
            const actualMax = maxMatch ? parseInt(maxMatch[1]) : Math.floor(maxTokens / 2);
            
            console.log(`Token limit exceeded. Retrying with ${actualMax} tokens...`);
            addChatMessage('system', `⚙️ Adjusting token limit to ${actualMax} and retrying...`);
            
            // Retry with adjusted token limit
            return await callAIChatAPIInternal(provider, apiKey, model, systemPrompt, conversationMessages, customEndpoint, actualMax);
        }
        throw error;
    }
}

/**
 * Internal API call function
 */
async function callAIChatAPIInternal(provider, apiKey, model, systemPrompt, conversationMessages, customEndpoint, maxTokens) {
    // Check if running on Apache/XAMPP (PHP available)
    const isXAMPP = window.location.protocol === 'http:' && 
                    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') &&
                    !window.location.port.startsWith('5');
    
    // Use PHP proxy for OpenAI, Anthropic, and optionally Google (to support all models)
    if (isXAMPP && (provider === 'openai' || provider === 'anthropic' || provider === 'google')) {
        // Use PHP proxy
        const proxyUrl = window.location.origin + window.location.pathname.replace('index.html', '') + 'api/ai-proxy.php';
        
        const response = await fetch(proxyUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                provider: provider,
                apiKey: apiKey,
                model: model,
                systemPrompt: systemPrompt,
                conversationHistory: conversationMessages,
                customEndpoint: customEndpoint,
                maxTokens: maxTokens
            })
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error?.message || `API error: ${response.status}`);
        }
        
        const data = await response.json();
        if (data.error) throw new Error(data.error.message || 'API error');
        
        return extractAIContent(provider, data);
    } else {
        // Direct API call (for Groq or when not on XAMPP)
        let endpoint, headers, body;
        
        // Build messages array with system prompt first
        const messages = [
            { role: 'system', content: systemPrompt },
            ...conversationMessages
        ];
        
        switch (provider) {
            case 'google':
                const googleModel = model || 'gemini-1.5-flash-latest';
                endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${googleModel}:generateContent?key=${apiKey}`;
                const fullPrompt = systemPrompt + '\n\n' + conversationMessages.map(m => `${m.role}: ${m.content}`).join('\n');
                body = {
                    contents: [{ parts: [{ text: fullPrompt }] }],
                    generationConfig: { temperature: 0.7, maxOutputTokens: maxTokens }
                };
                break;
                
            case 'groq':
                endpoint = 'https://api.groq.com/openai/v1/chat/completions';
                headers = {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${apiKey}`
                };
                body = {
                    model: model || 'llama-3.1-8b-instant',
                    messages: messages,
                    temperature: 0.7,
                    max_tokens: maxTokens
                };
                break;
                
            default:
                throw new Error(`${provider} requires PHP proxy. Please use Groq (free) or run via XAMPP.`);
        }
        
        const response = await fetch(endpoint, {
            method: 'POST',
            headers: headers || { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error?.message || errorData.message || `API error: ${response.status}`);
        }
        
        const data = await response.json();
        return extractAIContent(provider, data);
    }
}

/**
 * Parse AI response and execute actions
 */
async function parseAndExecuteChatResponse(response, userMessage) {
    try {
        // Extract JSON from response
        const jsonMatch = response.match(/```json\s*([\s\S]*?)\s*```/);
        if (!jsonMatch) {
            // No structured response, treat as chat
            return {
                message: response,
                actions: []
            };
        }
        
        const aiResponse = JSON.parse(jsonMatch[1]);
        const { action, message, data } = aiResponse;
        
        let actions = [];
        
        // Execute based on action type
        switch (action) {
            case 'create':
                actions.push({
                    label: 'Apply New Form',
                    icon: 'fa-check',
                    handler: () => {
                        // Convert object to JSON string since importFormFromJson expects a string
                        const jsonString = typeof data === 'string' ? data : JSON.stringify(data);
                        importFormFromJson(jsonString);
                        showToast('New form created successfully!', 'success');
                        addChatMessage('system', '✅ New form applied successfully!');
                    }
                });
                break;
                
            case 'add':
                actions.push({
                    label: 'Add Field(s)',
                    icon: 'fa-plus',
                    handler: () => {
                        executeAddFields(data);
                    }
                });
                break;
                
            case 'modify':
                actions.push({
                    label: 'Apply Changes',
                    icon: 'fa-edit',
                    handler: () => {
                        executeModifyFields(data);
                    }
                });
                break;
                
            case 'remove':
                actions.push({
                    label: 'Remove Field(s)',
                    icon: 'fa-trash',
                    handler: () => {
                        executeRemoveFields(data);
                    }
                });
                break;
                
            case 'analyze':
                // Analysis results are just displayed in message
                break;
                
            case 'chat':
            default:
                // Just conversational response
                break;
        }
        
        return { message, actions };
        
    } catch (error) {
        console.error('Error parsing AI response:', error);
        return {
            message: response,
            actions: []
        };
    }
}

/**
 * Execute add fields action
 */
function executeAddFields(fieldsData) {
    try {
        const currentSection = currentSectionId || 1;
        const addedFields = [];
        
        fieldsData.forEach(fieldDef => {
            elementCounter++;
            const elementId = `element-${elementCounter}`;
            
            const element = {
                id: elementId,
                type: fieldDef.type,
                label: fieldDef.label,
                value: fieldDef.value || '',
                required: fieldDef.required || false,
                section: currentSection,
                locked: false,
                conditions: fieldDef.conditions || { enabled: false, logic: 'all', groups: [] },
                validation: fieldDef.validation || { enabled: false, pattern: '', message: '' },
                attributes: fieldDef.attributes || {
                    name: fieldDef.label.toLowerCase().replace(/\s+/g, '_'),
                    id: elementId,
                    class: fieldDef.type === 'select' ? 'form-select' : 'form-control',
                    ...(fieldDef.attributes || {})
                }
            };
            
            // Add type-specific properties
            if (fieldDef.type === 'select' || fieldDef.type === 'radio' || fieldDef.type === 'checkbox') {
                element.options = fieldDef.options || [
                    { value: '', displayValue: 'Choose an option' },
                    { value: 'option1', displayValue: 'Option 1' }
                ];
            }
            
            if (fieldDef.dependentOn) {
                element.dependentOn = fieldDef.dependentOn;
                element.dependencyRules = fieldDef.dependencyRules || {};
            }
            
            // Add to form
            formElements[elementId] = element;
            formSections[currentSection].elements.push(elementId);
            
            // Create DOM element
            const $element = createCanvasElement(element);
            $(`.form-section[data-section-id="${currentSection}"]`).append($element);
            
            addedFields.push(fieldDef.label);
        });
        
        showToast(`Added ${addedFields.length} field(s): ${addedFields.join(', ')}`, 'success');
        addChatMessage('system', `✅ Successfully added: ${addedFields.join(', ')}`);
        
        // Re-initialize drag/drop
        if (typeof initializeDragDrop === 'function') {
            initializeDragDrop();
        }
        
    } catch (error) {
        showToast('Error adding fields: ' + error.message, 'error');
        addChatMessage('system', '❌ Error adding fields: ' + error.message);
    }
}

/**
 * Execute modify fields action
 */
function executeModifyFields(modificationsData) {
    try {
        const modifiedFields = [];
        
        modificationsData.forEach(mod => {
            let element;
            let elementId;
            
            // Find element by ID or label
            if (mod.elementId && formElements[mod.elementId]) {
                element = formElements[mod.elementId];
                elementId = mod.elementId;
            } else if (mod.elementLabel) {
                // Find by label (case-insensitive)
                for (const [id, el] of Object.entries(formElements)) {
                    if (el.label.toLowerCase() === mod.elementLabel.toLowerCase()) {
                        element = el;
                        elementId = id;
                        break;
                    }
                }
            }
            
            if (!element) {
                console.warn('Element not found:', mod);
                addChatMessage('system', `⚠️ Field "${mod.elementLabel || mod.elementId}" not found`);
                return;
            }
            
            // Handle special operations
            if (mod.operation === 'addOptions' && mod.newOptions) {
                // Add new options to existing dropdown
                if (!element.options) {
                    element.options = [{ value: '', displayValue: 'Choose an option' }];
                }
                
                // Add new options
                mod.newOptions.forEach(newOpt => {
                    // Check if option already exists
                    const exists = element.options.some(opt => opt.value === newOpt.value);
                    if (!exists) {
                        element.options.push(newOpt);
                    }
                });
                
                modifiedFields.push(`${element.label} (added ${mod.newOptions.length} options)`);
            } else if (mod.changes) {
                // Apply regular changes
                Object.assign(element, mod.changes);
                modifiedFields.push(element.label);
            }
            
            // Update DOM
            const $canvasElement = $(`#${elementId}`);
            if ($canvasElement.length) {
                const $newElement = createCanvasElement(element);
                $canvasElement.replaceWith($newElement);
            }
        });
        
        if (modifiedFields.length > 0) {
            showToast(`Modified: ${modifiedFields.join(', ')}`, 'success');
            addChatMessage('system', `✅ Successfully modified: ${modifiedFields.join(', ')}`);
        }
        
        // Re-initialize
        if (typeof initializeDragDrop === 'function') {
            initializeDragDrop();
        }
        
        // If modified dropdown with dependencies, reinitialize
        if (typeof initializeDependentDropdownsInCanvas === 'function') {
            initializeDependentDropdownsInCanvas();
        }
        
    } catch (error) {
        showToast('Error modifying fields: ' + error.message, 'error');
        addChatMessage('system', '❌ Error modifying fields: ' + error.message);
    }
}

/**
 * Execute remove fields action
 */
function executeRemoveFields(elementIds) {
    try {
        const removedFields = [];
        
        elementIds.forEach(elementId => {
            // Find by ID or label
            let targetId = elementId;
            let element = formElements[elementId];
            
            if (!element) {
                // Try to find by label
                for (const [id, el] of Object.entries(formElements)) {
                    if (el.label.toLowerCase() === elementId.toLowerCase()) {
                        targetId = id;
                        element = el;
                        break;
                    }
                }
            }
            
            if (!element) {
                console.warn('Element not found:', elementId);
                return;
            }
            
            removedFields.push(element.label);
            
            // Remove from DOM
            $(`#${targetId}`).remove();
            
            // Remove from section
            const sectionId = element.section;
            if (formSections[sectionId]) {
                formSections[sectionId].elements = formSections[sectionId].elements.filter(id => id !== targetId);
            }
            
            // Remove from formElements
            delete formElements[targetId];
        });
        
        showToast(`Removed ${removedFields.length} field(s)`, 'success');
        addChatMessage('system', `✅ Successfully removed: ${removedFields.join(', ')}`);
        
    } catch (error) {
        showToast('Error removing fields: ' + error.message, 'error');
        addChatMessage('system', '❌ Error removing fields: ' + error.message);
    }
}

/**
 * Get AI API configuration from modal
 */
function getAIApiConfig() {
    const provider = $('#ai-api-provider').val();
    const apiKey = $('#ai-api-key').val();
    
    // Check if chat model selector is being used
    const chatModelSelect = $('#ai-chat-model-select').val();
    let model;
    
    if (chatModelSelect && chatModelSelect !== 'auto') {
        // Use chat-specific model selection
        if (chatModelSelect === 'custom') {
            // For custom, get the user-entered model name
            model = $('#ai-chat-custom-model').val().trim() || $('#ai-api-model').val();
        } else {
            // Use the selected model from dropdown
            model = chatModelSelect;
        }
    } else {
        // Use API config model (auto mode)
        model = $('#ai-api-model').val();
    }
    
    const customEndpoint = $('#ai-api-endpoint').val();
    
    if (!apiKey) {
        return null;
    }
    
    // Note: provider stays the same (from main API config), only model changes
    return { provider, apiKey, model, customEndpoint };
}

/**
 * Add message to chat UI
 */
function addChatMessage(type, content) {
    const $messages = $('#ai-chat-messages');
    
    // Remove quick actions if present
    $('.quick-actions-container').remove();
    
    const $message = $('<div>').addClass(type === 'user' ? 'user-message' : type === 'system' ? 'system-message' : 'ai-message');
    
    if (type !== 'system') {
        const $avatar = $('<div>')
            .addClass(type === 'user' ? 'user-avatar' : 'ai-avatar')
            .html(`<i class="fas fa-${type === 'user' ? 'user' : 'robot'}"></i>`);
        $message.append($avatar);
    }
    
    const $bubble = $('<div>')
        .addClass(type === 'user' ? 'user-bubble' : type === 'system' ? 'system-bubble' : 'ai-bubble')
        .html(formatChatMessage(content));
    
    $message.append($bubble);
    $messages.append($message);
    
    // Scroll to bottom
    $messages.scrollTop($messages[0].scrollHeight);
}

/**
 * Add action buttons after AI response
 */
function addActionButtons(actions) {
    const $messages = $('#ai-chat-messages');
    const $lastMessage = $messages.find('.ai-message').last();
    
    const $actionContainer = $('<div>').addClass('chat-action-buttons');
    
    actions.forEach(action => {
        const $btn = $('<button>')
            .addClass('chat-action-btn')
            .html(`<i class="fas ${action.icon} me-1"></i> ${action.label}`)
            .on('click', function() {
                $(this).prop('disabled', true).html(`<i class="fas fa-check me-1"></i> Applied`);
                action.handler();
            });
        $actionContainer.append($btn);
    });
    
    $lastMessage.find('.ai-bubble').append($actionContainer);
}

/**
 * Format chat message (convert markdown, etc.)
 */
function formatChatMessage(content) {
    // Convert code blocks
    content = content.replace(/```(\w+)?\s*([\s\S]*?)\s*```/g, '<pre><code>$2</code></pre>');
    
    // Convert inline code
    content = content.replace(/`([^`]+)`/g, '<code>$1</code>');
    
    // Convert bold
    content = content.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    
    // Convert lists
    content = content.replace(/^\- (.+)$/gm, '<li>$1</li>');
    content = content.replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>');
    
    // Convert line breaks
    content = content.replace(/\n/g, '<br>');
    
    return content;
}

/**
 * Add typing indicator
 */
function addTypingIndicator() {
    const $messages = $('#ai-chat-messages');
    const typingId = 'typing-' + Date.now();
    
    const $typing = $('<div>')
        .addClass('ai-message')
        .attr('id', typingId);
    
    const $avatar = $('<div>')
        .addClass('ai-avatar')
        .html('<i class="fas fa-robot"></i>');
    
    const $indicator = $('<div>')
        .addClass('ai-bubble typing-indicator')
        .html('<span></span><span></span><span></span>');
    
    $typing.append($avatar, $indicator);
    $messages.append($typing);
    $messages.scrollTop($messages[0].scrollHeight);
    
    return typingId;
}

/**
 * Remove typing indicator
 */
function removeTypingIndicator(typingId) {
    $('#' + typingId).remove();
}

