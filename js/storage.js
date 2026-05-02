/**
 * Form Builder - Storage Module
 * Handles save/load, import/export, templates, and history management
 */

// History management
let formHistory = [];
let currentHistoryIndex = -1;

// Auto-save configuration
const AUTO_SAVE_KEY = 'formBuilder_autoSave';
const AUTO_SAVE_INTERVAL = 30000; // 30 seconds
let autoSaveTimer = null;
let lastAutoSaveTime = null;

// Version history configuration
const VERSION_HISTORY_KEY = 'formBuilder_versions';
const MAX_VERSIONS = 20; // Maximum number of versions to keep

/**
 * Starts the auto-save timer
 * @returns {void}
 */
function startAutoSave() {
    // Clear any existing timer
    if (autoSaveTimer) {
        clearInterval(autoSaveTimer);
    }
    
    // Start new timer
    autoSaveTimer = setInterval(function() {
        performAutoSave();
    }, AUTO_SAVE_INTERVAL);
    
    console.log('Auto-save started (every 30 seconds)');
}

/**
 * Stops the auto-save timer
 * @returns {void}
 */
function stopAutoSave() {
    if (autoSaveTimer) {
        clearInterval(autoSaveTimer);
        autoSaveTimer = null;
    }
    console.log('Auto-save stopped');
}

/**
 * Performs an auto-save of the current form state to localStorage
 * Also saves a version every 5th auto-save
 * @returns {void}
 */
let autoSaveCount = 0;
function performAutoSave() {
    try {
        // Only save if there are elements in the form
        const hasElements = Object.keys(formElements).length > 0;
        
        if (!hasElements) {
            console.log('Auto-save skipped: no elements in form');
            return;
        }
        
        const autoSaveData = {
            timestamp: new Date().toISOString(),
            formElements: formElements,
            formSections: formSections,
            elementCounter: elementCounter,
            sectionCounter: sectionCounter
        };
        
        localStorage.setItem(AUTO_SAVE_KEY, JSON.stringify(autoSaveData));
        lastAutoSaveTime = new Date();
        
        // Update auto-save indicator
        updateAutoSaveIndicator();
        
        // Save version every 5th auto-save (every 2.5 minutes)
        autoSaveCount++;
        if (autoSaveCount >= 5) {
            saveVersion('Auto Save', false);
            autoSaveCount = 0;
        }
        
        console.log('Auto-save completed at', lastAutoSaveTime.toLocaleTimeString());
    } catch (error) {
        console.error('Auto-save failed:', error);
    }
}

/**
 * Updates the auto-save indicator in the UI with current time
 * @returns {void}
 */
function updateAutoSaveIndicator() {
    const $status = $('#auto-save-status');
    const $time = $('#auto-save-time');
    const $indicator = $('#auto-save-indicator');
    
    if (lastAutoSaveTime) {
        const timeStr = lastAutoSaveTime.toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit',
            second: '2-digit'
        });
        
        $status.html('<i class="fas fa-check-circle me-1"></i>Saved');
        $time.text(`Last saved: ${timeStr}`);
        
        // Flash effect to show save happened
        $indicator.addClass('saved');
        setTimeout(() => {
            $indicator.removeClass('saved');
        }, 2000);
    }
}

/**
 * Checks for and restores auto-saved data on page load
 * @returns {Promise<boolean>} True if auto-save was restored
 */
async function checkAutoSave() {
    try {
        const savedData = localStorage.getItem(AUTO_SAVE_KEY);
        
        if (!savedData) {
            return false;
        }
        
        const autoSaveData = JSON.parse(savedData);
        const savedTime = new Date(autoSaveData.timestamp);
        const now = new Date();
        const hoursSinceSave = (now - savedTime) / (1000 * 60 * 60);
        
        // Only offer to restore if saved within last 24 hours
        if (hoursSinceSave > 24) {
            console.log('Auto-save data too old, clearing');
            localStorage.removeItem(AUTO_SAVE_KEY);
            return false;
        }
        
        // Check if there's actual content
        if (!autoSaveData.formElements || Object.keys(autoSaveData.formElements).length === 0) {
            return false;
        }
        
        const timeStr = savedTime.toLocaleString();
        const elementCount = Object.keys(autoSaveData.formElements).length;
        
        // Use SweetAlert2 for restore confirmation
        const shouldRestore = await showRestoreConfirm(timeStr, elementCount);
        
        if (shouldRestore) {
            restoreAutoSave(autoSaveData);
            return true;
        }
        
        return false;
    } catch (error) {
        console.error('Error checking auto-save:', error);
        return false;
    }
}

/**
 * Restores form state from auto-save data
 * @param {Object} autoSaveData - The auto-save data object
 * @returns {void}
 */
function restoreAutoSave(autoSaveData) {
    try {
        // Restore state
        formElements = autoSaveData.formElements || {};
        formSections = autoSaveData.formSections || { 1: { title: "Section 1", elements: [] } };
        elementCounter = autoSaveData.elementCounter || 0;
        sectionCounter = autoSaveData.sectionCounter || 1;
        
        // Reset selection state
        selectedElement = null;
        
        // Set current section to first available section
        const sectionIds = Object.keys(formSections).map(Number).filter(n => !isNaN(n)).sort((a, b) => a - b);
        currentSectionId = sectionIds[0] || 1;
        
        // Rebuild UI
        rebuildFromState();
        
        // Reset history with restored state
        formHistory = [];
        currentHistoryIndex = -1;
        saveToHistory();
        
        if (typeof showToast === 'function') {
            showToast('Form restored from auto-save', 'success');
        }
        
        console.log('Auto-save restored successfully');
    } catch (error) {
        console.error('Error restoring auto-save:', error);
        if (typeof showToast === 'function') {
            showToast('Failed to restore auto-save', 'error');
        }
    }
}

/**
 * Clears the auto-save data from localStorage
 * @returns {void}
 */
function clearAutoSave() {
    localStorage.removeItem(AUTO_SAVE_KEY);
    console.log('Auto-save data cleared');
}

/**
 * Saves the current form state to history for undo/redo functionality
 * Automatically limits history size to 30 states to prevent memory issues
 * @returns {void}
 */
function saveToHistory() {
    try {
        console.log("Saving state to history. Current index:", currentHistoryIndex, "History length:", formHistory.length);
        
        // Remove any "future" states if we're not at the end of the history
        if (currentHistoryIndex < formHistory.length - 1) {
            console.log("Truncating future history states");
            formHistory = formHistory.slice(0, currentHistoryIndex + 1);
        }
        
        // Create a deep copy of the current state
        const currentState = {
            elements: JSON.parse(JSON.stringify(formElements || {})),
            sections: JSON.parse(JSON.stringify(formSections || {})),
            counter: elementCounter || 0,
            sectionCounter: sectionCounter || 0
        };
        
        // Add to history
        formHistory.push(currentState);
        currentHistoryIndex = formHistory.length - 1;
        
        console.log("State saved. New index:", currentHistoryIndex, "New length:", formHistory.length);
        
        // Limit history size to prevent memory issues
        if (formHistory.length > 30) {
            console.log("Trimming history size");
            formHistory.shift();
            // If we removed the first item, adjust index
            currentHistoryIndex = Math.max(0, currentHistoryIndex - 1);
        }
        
        // Update undo/redo buttons
        updateHistoryButtons();
    } catch (error) {
        console.error("Error saving history:", error);
    }
}

/**
 * Updates the enabled/disabled state of undo and redo buttons
 * @returns {void}
 */
function updateHistoryButtons() {
    // Enable/disable undo button
    if (currentHistoryIndex > 0) {
        $cache.$undoAction.prop('disabled', false).addClass('active');
    } else {
        $cache.$undoAction.prop('disabled', true).removeClass('active');
    }
    
    // Enable/disable redo button
    if (currentHistoryIndex < formHistory.length - 1) {
        $cache.$redoAction.prop('disabled', false).addClass('active');
    } else {
        $cache.$redoAction.prop('disabled', true).removeClass('active');
    }
}

/**
 * Restores the form state from the current history index
 * @returns {void}
 */
function restoreFromHistory() {
    try {
        if (currentHistoryIndex < 0 || currentHistoryIndex >= formHistory.length) {
            console.error('Invalid history index:', currentHistoryIndex);
            return;
        }
        
        const state = formHistory[currentHistoryIndex];
        
        if (!state || !state.elements || !state.sections) {
            console.error('Invalid history state at index:', currentHistoryIndex);
            showToast('Error: Invalid history state', 'error');
            return;
        }
        
        // Restore state with deep copy
        formElements = JSON.parse(JSON.stringify(state.elements));
        formSections = JSON.parse(JSON.stringify(state.sections));
        elementCounter = state.counter || 0;
        sectionCounter = state.sectionCounter || 0;
        
        // Rebuild UI
        rebuildFromState();
        
        // Update history buttons
        updateHistoryButtons();
    } catch (error) {
        console.error('Error restoring from history:', error);
        showToast('Error restoring form state', 'error');
    }
}

/**
 * Rebuilds the entire form UI from the current data state
 * Recreates all sections, tabs, and elements from formSections/formElements
 * @returns {void}
 */
function rebuildFromState() {
    // Clear canvas
    $('#form-sections-tabs').empty();
    $('#form-sections-content').empty();
    
    // Rebuild sections
    const sortedSectionIds = Object.keys(formSections)
        .map(Number)
        .sort((a, b) => a - b);
    
    sortedSectionIds.forEach((sectionId, index) => {
        const section = formSections[sectionId];
        
        // Create tab
        const $tabItem = $('<li>').addClass('nav-item').attr('role', 'presentation');
        const $tabButton = $('<button>')
            .addClass(`nav-link ${index === 0 ? 'active' : ''}`)
            .attr({
                'id': `section-${sectionId}-tab`,
                'data-bs-toggle': 'tab',
                'data-bs-target': `#section-${sectionId}`,
                'type': 'button',
                'role': 'tab',
                'aria-controls': `section-${sectionId}`,
                'aria-selected': index === 0 ? 'true' : 'false'
            })
            .html(`
                <span class="badge-step ${index === 0 ? 'active' : ''}">${sectionId}</span>
                <span class="section-title">${section.title}</span>
                <span class="ms-2">
                    <i class="fas fa-edit edit-section-name" data-section-id="${sectionId}" title="Edit Section Name"></i>
                    <i class="fas fa-trash delete-section" data-section-id="${sectionId}" title="Delete Section"></i>
                </span>
            `);
        
        $tabItem.append($tabButton);
        
        // Create tab content
        const $tabContent = $('<div>')
            .addClass(`tab-pane fade ${index === 0 ? 'show active' : ''}`)
            .attr({
                'id': `section-${sectionId}`,
                'role': 'tabpanel',
                'aria-labelledby': `section-${sectionId}-tab`
            });
        
        const $formSection = $('<div>')
            .addClass('form-section')
            .attr('data-section-id', sectionId);
        
        $tabContent.append($formSection);
        
        // Add to DOM
        $('#form-sections-tabs').append($tabItem);
        $('#form-sections-content').append($tabContent);
    });
    
    // Add the "Add Step" button
    $('#form-sections-tabs').append(`
        <li class="nav-item ms-auto" role="presentation">
            <button class="btn btn-sm btn-outline-primary" id="add-step-button" type="button">
                <i class="fas fa-plus"></i> Add Step
            </button>
        </li>
    `);
    
    // Rebuild elements
    sortedSectionIds.forEach(sectionId => {
        const section = formSections[sectionId];
        
        if (section.elements && section.elements.length > 0) {
            // Add each element to the section
            section.elements.forEach(elementId => {
                const element = formElements[elementId];
                if (element) {
                    const $element = createCanvasElement(element);
                    $(`.form-section[data-section-id="${sectionId}"]`).append($element);
                }
            });
        } else {
            // Add placeholder for empty section
            addSectionPlaceholder(sectionId);
        }
    });
    
    // Reset selection
    selectedElement = null;
    $cache.$noSelection.show();
    $cache.$elementProperties.hide();
    $cache.$noConditionsSelection.show();
    $cache.$elementConditions.hide();
    $cache.$noValidationSelection.show();
    $cache.$elementValidation.hide();
    
    // Reinitialize drag/drop and sorting
    initializeDragDrop();
}

/**
 * Initializes dependent dropdowns in the canvas (for form builder)
 */
function initializeDependentDropdownsInCanvas() {
    // Find all dependent selects in the canvas
    const $dependentSelects = $('.form-canvas select[data-dependent-on]');
    
    $dependentSelects.each(function() {
        const $childSelect = $(this);
        const parentLabel = $childSelect.attr('data-dependent-on');
        
        if (!parentLabel) return;
        
        // Find the parent select by matching the label
        let $parentSelect = null;
        $('.form-canvas select').each(function() {
            const $select = $(this);
            const $preview = $select.closest('.form-element-preview');
            const label = $preview.find('label').first().text().trim().replace('*', '').trim();
            if (label === parentLabel) {
                $parentSelect = $select;
                return false; // break
            }
        });
        
        if (!$parentSelect || $parentSelect.length === 0) {
            console.warn('Parent select not found for:', parentLabel);
            return;
        }
        
        // Store all options with their parent values
        const allOptions = [];
        $childSelect.find('option').each(function() {
            const $opt = $(this);
            allOptions.push({
                value: $opt.attr('value'),
                text: $opt.text(),
                parentValue: $opt.attr('data-parent-value')
            });
        });
        
        // Function to update child options based on parent value
        function updateChildOptions() {
            const parentValue = $parentSelect.val();
            
            // Clear child select
            $childSelect.empty();
            
            if (!parentValue) {
                $childSelect.append('<option value="">Select ' + parentLabel + ' first...</option>');
                $childSelect.prop('disabled', true);
                return;
            }
            
            // Add default option
            $childSelect.append('<option value="">Choose an option</option>');
            
            // Filter and add relevant options
            const relevantOptions = allOptions.filter(opt => 
                opt.parentValue === parentValue || !opt.parentValue
            );
            
            relevantOptions.forEach(opt => {
                if (opt.value) { // Skip empty value options
                    $childSelect.append(
                        $('<option>')
                            .attr('value', opt.value)
                            .attr('data-parent-value', opt.parentValue || '')
                            .text(opt.text)
                    );
                }
            });
            
            $childSelect.prop('disabled', false);
        }
        
        // Attach change event to parent
        $parentSelect.off('change.dependent').on('change.dependent', updateChildOptions);
        
        // Initialize on load
        updateChildOptions();
    });
}

/**
 * Clears the entire form canvas after user confirmation
 * Resets all data structures and reinitializes drag/drop
 * @returns {void}
 */
async function clearCanvas() {
    const confirmed = await showDeleteConfirm(
        'Clear Form?',
        'All elements will be removed. This action cannot be undone.'
    );
    
    if (!confirmed) {
        return;
    }
    
    // Reset data
    formElements = {};
    formSections = {
        1: {
            title: "Section 1",
            elements: []
        }
    };
    elementCounter = 0;
    sectionCounter = 1;
    currentSectionId = 1;
    selectedElement = null;
    
    // Reset UI
    $('#form-sections-tabs').html(`
        <li class="nav-item" role="presentation">
            <button class="nav-link active" id="section-1-tab" data-bs-toggle="tab" data-bs-target="#section-1" type="button" role="tab" aria-controls="section-1" aria-selected="true">
                <span class="badge-step active">1</span>Section 1
            </button>
        </li>
        <li class="nav-item ms-auto" role="presentation">
            <button class="btn btn-sm btn-outline-primary" id="add-step-button" type="button">
                <i class="fas fa-plus"></i> Add Step
            </button>
        </li>
    `);
    
    $('#form-sections-content').html(`
        <div class="tab-pane fade show active" id="section-1" role="tabpanel" aria-labelledby="section-1-tab">
            <div class="form-section" data-section-id="1">
                <div class="canvas-placeholder">
                    <i class="fas fa-arrows-alt fa-2x mb-3"></i>
                    <h5>Drag elements here to build your form</h5>
                    <p>Select any element to configure its properties</p>
                </div>
            </div>
        </div>
    `);
    
    // Reset properties panel
    $cache.$noSelection.show();
    $cache.$elementProperties.hide();
    $cache.$noConditionsSelection.show();
    $cache.$elementConditions.hide();
    $cache.$noValidationSelection.show();
    $cache.$elementValidation.hide();
    
    // Clear auto-save since form was cleared
    clearAutoSave();
    
    // Reinitialize drag-drop
    initializeDragDrop();
}

/**
 * Shows the JSON output modal with the current form's JSON representation
 * @returns {void}
 */
function showJsonOutput() {
    const formData = generateFormJSON();
    const jsonString = JSON.stringify(formData, null, 2);
    
    $('#json-content').text(jsonString);
    new bootstrap.Modal(document.getElementById('jsonModal')).show();
}

/**
 * Copies the JSON output to the clipboard
 * @returns {void}
 */
function copyJsonToClipboard() {
    const jsonContent = $('#json-content').text();
    
    // Use modern Clipboard API with fallback
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(jsonContent).then(() => {
            showCopySuccess();
        }).catch(err => {
            console.error('Clipboard API failed:', err);
            fallbackCopyToClipboard(jsonContent);
        });
    } else {
        fallbackCopyToClipboard(jsonContent);
    }
}

/**
 * Fallback copy method for older browsers or non-secure contexts
 * @param {string} text - Text to copy
 */
function fallbackCopyToClipboard(text) {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    textArea.style.position = 'fixed';
    textArea.style.left = '-9999px';
    textArea.style.top = '0';
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    try {
        const successful = document.execCommand('copy');
        if (successful) {
            showCopySuccess();
        } else {
            showToast('Copy failed. Please select and copy manually.', 'error');
        }
    } catch (err) {
        console.error('Fallback copy failed:', err);
        showToast('Copy failed. Please select and copy manually.', 'error');
    }
    
    document.body.removeChild(textArea);
}

/**
 * Shows copy success feedback on button
 */
function showCopySuccess() {
    const $copyBtn = $('#copy-json');
    const originalHtml = $copyBtn.html();
    
    $copyBtn.html('<i class="fas fa-check me-1"></i>Copied!');
    $copyBtn.removeClass('btn-outline-primary').addClass('btn-success');
    
    setTimeout(() => {
        $copyBtn.html(originalHtml);
        $copyBtn.removeClass('btn-success').addClass('btn-outline-primary');
    }, 2000);
    
    showToast('JSON copied to clipboard!', 'success');
}

/**
 * Loads a form from a data object (used for imports and templates)
 * @param {Object} formData - The form data to load
 * @param {Array<Object>} formData.sections - Array of section definitions
 * @param {Object} formData.elements - Map of element IDs to element data
 * @returns {void}
 */
function loadFormFromData(formData) {
    // Clear current form
    clearCanvas();
    
    // Handle both old and new format
    const hasNewFormat = formData.formSections && formData.formElements;
    const hasOldFormat = formData.sections && formData.elements;
    
    // Load sections
    formSections = {};
    sectionCounter = 0;
    
    if (hasNewFormat) {
        // New format: { formTitle, formSections: { id: { title, elements } }, formElements }
        for (const [sectionId, section] of Object.entries(formData.formSections)) {
            const id = parseInt(sectionId) || 1;
            sectionCounter = Math.max(sectionCounter, id);
            formSections[id] = {
                title: section.title || `Section ${id}`,
                elements: Array.isArray(section.elements) ? [...section.elements] : []
            };
        }
        
        // Load elements
        formElements = {};
        elementCounter = 0;
        
        for (const [id, element] of Object.entries(formData.formElements)) {
            formElements[id] = { ...element };
            // Extract element number from ID (handle both "element-1" and numeric formats)
            const idStr = String(id);
            const idNumber = parseInt(idStr.replace(/\D/g, '')) || 0;
            if (idNumber > elementCounter) {
                elementCounter = idNumber;
            }
        }
        
        // Update section counter
        const maxSectionId = Math.max(...Object.keys(formSections).map(Number));
        sectionCounter = maxSectionId || 1;
        
        // Set form title and description
        if (formData.formTitle) {
            $("#formTitle").val(formData.formTitle);
            $("#form-title").val(formData.formTitle);
        }
        if (formData.formDescription) {
            $("#formDescription").val(formData.formDescription);
            $("#form-description").val(formData.formDescription);
            // Trigger auto-resize for description
            $("#formDescription").trigger('input');
        }
        
        // Set current section
        const sectionIds = Object.keys(formSections).map(Number).sort((a, b) => a - b);
        currentSectionId = sectionIds[0] || 1;
    } else if (hasOldFormat) {
        // Old format: { title, sections: [{id, title, elements}], elements }
        formData.sections.forEach(section => {
            sectionCounter = Math.max(sectionCounter, section.id);
            formSections[section.id] = {
                title: section.title,
                elements: []
            };
        });
        
        // Load elements
        formElements = {};
        elementCounter = 0;
        
        for (const [id, element] of Object.entries(formData.elements)) {
            formElements[id] = element;
            elementCounter++;
            
            // Add to section
            if (formSections[element.section]) {
                formSections[element.section].elements.push(id);
            }
        }
        
        // Set current section
        currentSectionId = formData.sections[0]?.id || 1;
    } else {
        console.error('Invalid form data format');
        showToast('Error loading form data', 'error');
        return;
    }
    
    // Rebuild UI
    rebuildFromState();
    
    // Reset history
    formHistory = [];
    currentHistoryIndex = -1;
    saveToHistory();
}

/**
 * Loads a pre-defined example form for demonstration purposes
 * @returns {void}
 */
function loadExampleForm() {
    clearCanvas();
    
    // Create example form with different elements
    const exampleForm = {
        sections: [
            {
                id: 1,
                title: "Personal Information",
                elements: ["name", "email", "phone"]
            },
            {
                id: 2,
                title: "Additional Information",
                elements: ["message", "preferences", "terms"]
            }
        ],
        elements: {
            name: {
                id: "name",
                type: "input",
                attributes: {
                    type: "text",
                    name: "name",
                    id: "field-name",
                    class: "form-control",
                    placeholder: "Enter your full name"
                },
                label: "Full Name",
                required: true,
                section: 1,
                conditions: []
            },
            email: {
                id: "email",
                type: "input",
                attributes: {
                    type: "email",
                    name: "email",
                    id: "field-email",
                    class: "form-control",
                    placeholder: "Enter your email address"
                },
                label: "Email Address",
                required: true,
                section: 1,
                conditions: []
            },
            phone: {
                id: "phone",
                type: "input",
                attributes: {
                    type: "tel",
                    name: "phone",
                    id: "field-phone",
                    class: "form-control",
                    placeholder: "123-456-7890",
                    pattern: "[0-9]{3}-[0-9]{3}-[0-9]{4}"
                },
                label: "Phone Number",
                required: false,
                section: 1,
                conditions: []
            },
            message: {
                id: "message",
                type: "textarea",
                attributes: {
                    name: "message",
                    id: "field-message",
                    class: "form-control",
                    rows: "4",
                    placeholder: "Type your message here"
                },
                label: "Message",
                required: true,
                section: 2,
                conditions: []
            },
            preferences: {
                id: "preferences",
                type: "checkbox",
                attributes: {
                    name: "preferences",
                    id: "field-preferences",
                    class: "form-control"
                },
                label: "Interests",
                required: false,
                section: 2,
                options: [
                    { value: "", displayValue: "Choose" },
                    { value: "tech", displayValue: "Technology" },
                    { value: "sports", displayValue: "Sports" },
                    { value: "music", displayValue: "Music" },
                    { value: "art", displayValue: "Art" }
                ],
                conditions: []
            },
            terms: {
                id: "terms",
                type: "checkbox",
                attributes: {
                    name: "terms",
                    id: "field-terms",
                    class: "form-control"
                },
                label: "Terms and Conditions",
                required: true,
                section: 2,
                options: [
                    { value: "", displayValue: "Choose" },
                    { value: "agree", displayValue: "I agree to the terms and conditions" }
                ],
                conditions: []
            }
        }
    };
    
    // Create a section tab for each section
    sectionCounter = 0;
    $('#form-sections-tabs').empty();
    $('#form-sections-content').empty();
    
    exampleForm.sections.forEach((section, index) => {
        sectionCounter = Math.max(sectionCounter, section.id);
        
        // Create tab
        const $tabItem = $('<li>').addClass('nav-item').attr('role', 'presentation');
        const $tabButton = $('<button>')
            .addClass(`nav-link ${index === 0 ? 'active' : ''}`)
            .attr({
                'id': `section-${section.id}-tab`,
                'data-bs-toggle': 'tab',
                'data-bs-target': `#section-${section.id}`,
                'type': 'button',
                'role': 'tab',
                'aria-controls': `section-${section.id}`,
                'aria-selected': index === 0 ? 'true' : 'false'
            })
            .html(`<span class="badge-step ${index === 0 ? 'active' : ''}">${section.id}</span>${section.title}`);
        
        $tabItem.append($tabButton);
        
        // Create tab content
        const $tabContent = $('<div>')
            .addClass(`tab-pane fade ${index === 0 ? 'show active' : ''}`)
            .attr({
                'id': `section-${section.id}`,
                'role': 'tabpanel',
                'aria-labelledby': `section-${section.id}-tab`
            });
        
        const $formSection = $('<div>')
            .addClass('form-section')
            .attr('data-section-id', section.id);
        
        $tabContent.append($formSection);
        
        // Add to DOM
        $('#form-sections-tabs').append($tabItem);
        $('#form-sections-content').append($tabContent);
        
        // Save section in formSections
        formSections[section.id] = {
            title: section.title,
            elements: []
        };
    });
    
    // Add the "Add Step" button
    $('#form-sections-tabs').append(`
        <li class="nav-item ms-auto" role="presentation">
            <button class="btn btn-sm btn-outline-primary" id="add-step-button" type="button">
                <i class="fas fa-plus"></i> Add Step
            </button>
        </li>
    `);
    
    // Load elements
    elementCounter = 0;
    formElements = {};
    
    for (const [id, element] of Object.entries(exampleForm.elements)) {
        elementCounter++;
        formElements[id] = element;
        
        // Add to section elements array
        formSections[element.section].elements.push(id);
        
        // Create DOM element
        const $element = createCanvasElement(element);
        $(`.form-section[data-section-id="${element.section}"]`).append($element);
    }
    
    // After all elements are added, ensure sorting is enabled
    setTimeout(function() {
        enableSectionSorting();
        // Initialize column drop zones for any column layouts
        if (typeof initializeColumnDropZones === 'function') {
            initializeColumnDropZones();
        }
        console.log("Sorting re-enabled after example load");
    }, 100);
    
    // Set current section
    currentSectionId = 1;
}

/**
 * Exports the current form to a JSON file download
 * @returns {void}
 */
function exportFormToJson() {
    // Use the same generateFormJSON function for consistency
    const formData = generateFormJSON();
    
    const jsonStr = JSON.stringify(formData, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.href = url;
    link.download = "form_" + new Date().getTime() + ".json";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showSuccessAlert('Export Complete', 'Form exported as JSON successfully!');
}

/**
 * Exports the current form to a standalone HTML file
 * @returns {void}
 */
function exportFormToHtml() {
    const formData = generateFormJSON();
    const formTitle = $('#formTitle').val() || 'My Form';
    const formDescription = $('#formDescription').val() || '';
    
    // Convert new format if needed
    let sections = [];
    let elements = {};
    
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
            elements = formData.formElements;
        }
    } else if (formData.sections) {
        sections = formData.sections;
        elements = formData.elements || {};
    }
    
    // Build conditions data for JavaScript - keyed by internal element ID
    const conditionsData = {};
    Object.entries(elements).forEach(([id, elem]) => {
        if (elem.conditions && ((elem.conditions.enabled && elem.conditions.groups?.length > 0) || 
            (Array.isArray(elem.conditions) && elem.conditions.length > 0))) {
            conditionsData[id] = elem.conditions;
        }
    });
    
    // Build validation data for JavaScript - keyed by HTML attribute ID for input lookup
    const validationData = {};
    Object.entries(elements).forEach(([id, elem]) => {
        // Use the element's attribute ID if available for direct input lookup
        const htmlId = elem.attributes?.id || id;
        if (elem.validation && elem.validation.enabled) {
            validationData[htmlId] = {
                ...elem.validation,
                required: elem.required
            };
        } else if (elem.required) {
            validationData[htmlId] = { required: true };
        }
    });
    
    // Build element ID mapping for condition evaluation (internal ID -> HTML ID)
    const elementIdMap = {};
    Object.entries(elements).forEach(([id, elem]) => {
        elementIdMap[id] = elem.attributes?.id || id;
    });
    
    // Build prefill data for form pre-population
    const prefillData = {};
    Object.entries(elements).forEach(([id, elem]) => {
        const htmlId = elem.attributes?.id || id;
        if (elem.prefill && elem.prefill.source) {
            prefillData[htmlId] = {
                source: elem.prefill.source,
                urlParam: elem.prefill.urlParam || '',
                apiUrl: elem.prefill.apiUrl || '',
                apiField: elem.prefill.apiField || '',
                apiMethod: elem.prefill.apiMethod || 'GET',
                apiHeaders: elem.prefill.apiHeaders || ''
            };
        }
    });
    
    let html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${escapeHtml(formTitle)}</title>
    <link href="https://cdnjs.cloudflare.com/ajax/libs/bootstrap/5.3.0/css/bootstrap.min.css" rel="stylesheet">
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" rel="stylesheet">
    <style>
        :root {
            --primary-color: #4361ee;
            --primary-hover: #3651d4;
            --success-color: #10b981;
            --danger-color: #ef4444;
            --warning-color: #f59e0b;
            --gray-100: #f8fafc;
            --gray-200: #e2e8f0;
            --gray-300: #cbd5e1;
            --gray-600: #475569;
            --gray-800: #1e293b;
        }
        
        * {
            box-sizing: border-box;
        }
        
        body { 
            padding: 0;
            margin: 0;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
        }
        
        .form-wrapper {
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 40px 20px;
        }
        
        .form-container { 
            max-width: 720px;
            width: 100%;
            margin: 0 auto;
            background: white;
            padding: 0;
            border-radius: 20px;
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
            overflow: hidden;
        }
        
        .form-header {
            background: linear-gradient(135deg, var(--primary-color) 0%, #6366f1 100%);
            color: white;
            padding: 40px;
            text-align: center;
        }
        
        .form-header h1 {
            margin: 0;
            font-size: 2rem;
            font-weight: 700;
        }
        
        .form-header p {
            margin: 10px 0 0;
            opacity: 0.9;
        }
        
        .form-body {
            padding: 40px;
        }
        
        /* Step Navigation */
        .step-navigation {
            display: flex;
            justify-content: center;
            gap: 8px;
            margin-bottom: 30px;
            flex-wrap: wrap;
        }
        
        .step-btn {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 10px 20px;
            border: 2px solid var(--gray-200);
            background: white;
            border-radius: 50px;
            cursor: pointer;
            transition: all 0.3s ease;
            font-weight: 500;
            color: var(--gray-600);
        }
        
        .step-btn:hover {
            border-color: var(--primary-color);
            color: var(--primary-color);
        }
        
        .step-btn.active {
            background: var(--primary-color);
            border-color: var(--primary-color);
            color: white;
        }
        
        .step-btn .step-number {
            width: 28px;
            height: 28px;
            border-radius: 50%;
            background: var(--gray-200);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 14px;
            font-weight: 600;
        }
        
        .step-btn.active .step-number {
            background: rgba(255,255,255,0.2);
        }
        
        .step-btn.completed .step-number {
            background: var(--success-color);
            color: white;
        }
        
        .step-content {
            display: none;
        }
        
        .step-content.active {
            display: block;
            animation: fadeIn 0.3s ease;
        }
        
        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
        }
        
        /* Form Elements */
        .form-group {
            margin-bottom: 24px;
        }
        
        .form-label {
            display: block;
            margin-bottom: 8px;
            font-weight: 600;
            color: var(--gray-800);
            font-size: 0.95rem;
        }
        
        .required-indicator {
            color: var(--danger-color);
            margin-left: 4px;
        }
        
        .form-control, .form-select {
            width: 100%;
            padding: 12px 16px;
            border: 2px solid var(--gray-200);
            border-radius: 10px;
            font-size: 1rem;
            transition: all 0.2s ease;
            background: white;
        }
        
        .form-control:focus, .form-select:focus {
            outline: none;
            border-color: var(--primary-color);
            box-shadow: 0 0 0 4px rgba(67, 97, 238, 0.1);
        }
        
        .form-control.is-invalid, .form-select.is-invalid {
            border-color: var(--danger-color);
        }
        
        .form-control.is-valid, .form-select.is-valid {
            border-color: var(--success-color);
        }
        
        .invalid-feedback {
            display: none;
            color: var(--danger-color);
            font-size: 0.85rem;
            margin-top: 6px;
        }
        
        .form-control.is-invalid + .invalid-feedback,
        .form-select.is-invalid + .invalid-feedback {
            display: block;
        }
        
        textarea.form-control {
            resize: vertical;
            min-height: 120px;
        }
        
        /* Checkbox & Radio */
        .form-check-group {
            display: flex;
            flex-direction: column;
            gap: 12px;
        }
        
        .form-check {
            display: flex;
            align-items: center;
            padding: 12px 16px;
            border: 2px solid var(--gray-200);
            border-radius: 10px;
            cursor: pointer;
            transition: all 0.2s ease;
        }
        
        .form-check:hover {
            border-color: var(--primary-color);
            background: var(--gray-100);
        }
        
        .form-check-input {
            width: 20px;
            height: 20px;
            margin-right: 12px;
            cursor: pointer;
        }
        
        .form-check-input:checked {
            background-color: var(--primary-color);
            border-color: var(--primary-color);
        }
        
        .form-check-label {
            cursor: pointer;
            flex: 1;
        }
        
        /* Headers & Content */
        .form-header-element {
            margin: 30px 0 20px;
            padding-bottom: 10px;
            border-bottom: 2px solid var(--gray-200);
        }
        
        .form-header-element:first-child {
            margin-top: 0;
        }
        
        .form-paragraph {
            color: var(--gray-600);
            line-height: 1.7;
            margin-bottom: 20px;
        }
        
        .form-divider {
            border: none;
            border-top: 2px solid var(--gray-200);
            margin: 30px 0;
        }
        
        /* Buttons */
        .form-footer {
            margin-top: 40px;
            padding-top: 30px;
            border-top: 2px solid var(--gray-100);
            display: flex;
            justify-content: space-between;
            gap: 16px;
        }
        
        .btn {
            padding: 14px 28px;
            border-radius: 10px;
            font-weight: 600;
            font-size: 1rem;
            cursor: pointer;
            transition: all 0.2s ease;
            display: inline-flex;
            align-items: center;
            gap: 8px;
            border: none;
        }
        
        .btn-primary {
            background: var(--primary-color);
            color: white;
        }
        
        .btn-primary:hover {
            background: var(--primary-hover);
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(67, 97, 238, 0.4);
        }
        
        .btn-secondary {
            background: var(--gray-200);
            color: var(--gray-600);
        }
        
        .btn-secondary:hover {
            background: var(--gray-300);
        }
        
        .btn-success {
            background: var(--success-color);
            color: white;
        }
        
        .btn-success:hover {
            background: #059669;
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(16, 185, 129, 0.4);
        }
        
        /* Conditional Elements */
        .conditional-element {
            transition: all 0.3s ease;
        }
        
        .conditional-element.hidden {
            display: none;
        }
        
        /* Success Message */
        .success-message {
            display: none;
            text-align: center;
            padding: 60px 40px;
        }
        
        .success-message.show {
            display: block;
        }
        
        .success-icon {
            width: 80px;
            height: 80px;
            border-radius: 50%;
            background: var(--success-color);
            color: white;
            font-size: 40px;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 24px;
        }
        
        .success-message h2 {
            color: var(--gray-800);
            margin-bottom: 12px;
        }
        
        .success-message p {
            color: var(--gray-600);
        }
        
        /* Responsive */
        @media (max-width: 640px) {
            .form-wrapper {
                padding: 20px 10px;
            }
            
            .form-header, .form-body {
                padding: 24px;
            }
            
            .step-navigation {
                gap: 6px;
            }
            
            .step-btn {
                padding: 8px 14px;
                font-size: 0.9rem;
            }
            
            .step-btn .step-text {
                display: none;
            }
            
            .form-footer {
                flex-direction: column;
            }
            
            .btn {
                width: 100%;
                justify-content: center;
            }
        }
    </style>
</head>
<body>
    <div class="form-wrapper">
        <div class="form-container">
            <div class="form-header">
                <h1>${escapeHtml(formTitle)}</h1>
                ${formDescription ? `<p class="form-description">${escapeHtml(formDescription)}</p>` : ''}
            </div>
            <div class="form-body">
                <form id="generated-form" novalidate>
`;

    // Generate step navigation if multiple sections
    if (sections.length > 1) {
        html += `                    <div class="step-navigation">\n`;
        sections.forEach((section, index) => {
            html += `                        <button type="button" class="step-btn ${index === 0 ? 'active' : ''}" data-step="${index}">
                            <span class="step-number">${index + 1}</span>
                            <span class="step-text">${escapeHtml(section.title)}</span>
                        </button>\n`;
        });
        html += `                    </div>\n`;
    }

    // Generate form sections
    sections.forEach((section, sectionIndex) => {
        if (sections.length > 1) {
            html += `                    <div class="step-content ${sectionIndex === 0 ? 'active' : ''}" data-step="${sectionIndex}">\n`;
        }
        
        // Generate elements for this section
        section.elements.forEach(elemId => {
            const element = elements[elemId];
            if (element) {
                html += generateEnhancedHtmlElement(element, conditionsData, elements);
            }
        });
        
        // Add navigation buttons for multi-step
        if (sections.length > 1) {
            html += `                        <div class="form-footer">\n`;
            if (sectionIndex > 0) {
                html += `                            <button type="button" class="btn btn-secondary prev-btn" data-step="${sectionIndex - 1}">
                                <i class="fas fa-arrow-left"></i> Previous
                            </button>\n`;
            } else {
                html += `                            <div></div>\n`;
            }
            
            if (sectionIndex < sections.length - 1) {
                html += `                            <button type="button" class="btn btn-primary next-btn" data-step="${sectionIndex + 1}">
                                Next <i class="fas fa-arrow-right"></i>
                            </button>\n`;
            } else {
                html += `                            <button type="submit" class="btn btn-success">
                                <i class="fas fa-check"></i> Submit
                            </button>\n`;
            }
            html += `                        </div>\n`;
            html += `                    </div>\n`;
        }
    });

    // Single section submit button
    if (sections.length <= 1) {
        html += `
                    <div class="form-footer">
                        <button type="reset" class="btn btn-secondary">
                            <i class="fas fa-redo"></i> Reset
                        </button>
                        <button type="submit" class="btn btn-success">
                            <i class="fas fa-check"></i> Submit Form
                        </button>
                    </div>
`;
    }

    html += `                </form>
                <div class="success-message" id="success-message">
                    <div class="success-icon">
                        <i class="fas fa-check"></i>
                    </div>
                    <h2>Thank You!</h2>
                    <p>Your form has been submitted successfully.</p>
                    <button type="button" class="btn btn-primary" onclick="location.reload()" style="margin-top: 20px;">
                        <i class="fas fa-redo"></i> Submit Another Response
                    </button>
                </div>
            </div>
        </div>
    </div>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/bootstrap/5.3.0/js/bootstrap.bundle.min.js"></script>
    <script>
        // Form data
        const elementsData = ${JSON.stringify(elements)};
        const conditionsData = ${JSON.stringify(conditionsData)};
        const validationData = ${JSON.stringify(validationData)};
        const elementIdMap = ${JSON.stringify(elementIdMap)};
        const prefillData = ${JSON.stringify(prefillData)};
        
        // Initialize form
        document.addEventListener('DOMContentLoaded', function() {
            const form = document.getElementById('generated-form');
            
            // Prefill from URL parameters and API
            prefillFormData();
            
            // Step navigation
            const stepBtns = document.querySelectorAll('.step-btn');
            const stepContents = document.querySelectorAll('.step-content');
            const nextBtns = document.querySelectorAll('.next-btn');
            const prevBtns = document.querySelectorAll('.prev-btn');
            
            function goToStep(stepIndex) {
                stepBtns.forEach((btn, i) => {
                    btn.classList.toggle('active', i === stepIndex);
                    if (i < stepIndex) btn.classList.add('completed');
                });
                stepContents.forEach((content, i) => {
                    content.classList.toggle('active', i === stepIndex);
                });
            }
            
            stepBtns.forEach(btn => {
                btn.addEventListener('click', () => goToStep(parseInt(btn.dataset.step)));
            });
            
            nextBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    const currentStep = parseInt(btn.dataset.step) - 1;
                    if (validateStep(currentStep)) {
                        goToStep(parseInt(btn.dataset.step));
                    }
                });
            });
            
            prevBtns.forEach(btn => {
                btn.addEventListener('click', () => goToStep(parseInt(btn.dataset.step)));
            });
            
            // Validation
            function validateStep(stepIndex) {
                const stepContent = document.querySelector('.step-content[data-step="' + stepIndex + '"]');
                if (!stepContent) return true;
                
                let isValid = true;
                stepContent.querySelectorAll('input, select, textarea').forEach(input => {
                    if (!validateField(input)) isValid = false;
                });
                return isValid;
            }
            
            function validateField(input) {
                const elementId = input.id;
                const value = input.value;
                const validation = validationData[elementId];
                
                input.classList.remove('is-valid', 'is-invalid');
                
                if (!validation) {
                    if (input.hasAttribute('required') && !value) {
                        input.classList.add('is-invalid');
                        return false;
                    }
                    return true;
                }
                
                // Required check
                if (validation.required && !value) {
                    input.classList.add('is-invalid');
                    setErrorMessage(input, 'This field is required');
                    return false;
                }
                
                if (!value) return true;
                
                // Min length
                if (validation.minLength && value.length < validation.minLength) {
                    input.classList.add('is-invalid');
                    setErrorMessage(input, 'Minimum ' + validation.minLength + ' characters required');
                    return false;
                }
                
                // Max length
                if (validation.maxLength && value.length > validation.maxLength) {
                    input.classList.add('is-invalid');
                    setErrorMessage(input, 'Maximum ' + validation.maxLength + ' characters allowed');
                    return false;
                }
                
                // Pattern
                if (validation.pattern) {
                    try {
                        const regex = new RegExp(validation.pattern);
                        if (!regex.test(value)) {
                            input.classList.add('is-invalid');
                            setErrorMessage(input, validation.message || 'Invalid format');
                            return false;
                        }
                    } catch(e) {}
                }
                
                input.classList.add('is-valid');
                return true;
            }
            
            function setErrorMessage(input, message) {
                const feedback = input.parentElement.querySelector('.invalid-feedback');
                if (feedback) feedback.textContent = message;
            }
            
            // Live validation
            form.querySelectorAll('input, select, textarea').forEach(input => {
                input.addEventListener('blur', () => validateField(input));
                input.addEventListener('input', () => {
                    if (input.classList.contains('is-invalid')) {
                        validateField(input);
                    }
                });
            });
            
            // Prefill Form Data function
            async function prefillFormData() {
                const urlParams = new URLSearchParams(window.location.search);
                const apiPromises = [];
                
                for (const [fieldId, config] of Object.entries(prefillData)) {
                    const input = document.getElementById(fieldId);
                    if (!input) continue;
                    
                    if (config.source === 'url') {
                        // URL parameter prefill
                        const paramValue = urlParams.get(config.urlParam);
                        if (paramValue !== null) {
                            setInputValue(input, paramValue);
                        }
                    } else if (config.source === 'api' && config.apiUrl) {
                        // API prefill - collect promises for parallel execution
                        apiPromises.push(
                            fetchApiData(config, input)
                        );
                    }
                }
                
                // Wait for all API requests to complete
                if (apiPromises.length > 0) {
                    try {
                        await Promise.all(apiPromises);
                    } catch (error) {
                        console.error('Error prefilling from API:', error);
                    }
                }
                
                // Re-evaluate conditions after prefill
                evaluateConditions();
            }
            
            async function fetchApiData(config, input) {
                try {
                    const options = {
                        method: config.apiMethod || 'GET',
                        headers: { 'Content-Type': 'application/json' }
                    };
                    
                    // Parse custom headers
                    if (config.apiHeaders) {
                        try {
                            const customHeaders = JSON.parse(config.apiHeaders);
                            Object.assign(options.headers, customHeaders);
                        } catch (e) {
                            console.warn('Invalid API headers JSON:', e);
                        }
                    }
                    
                    const response = await fetch(config.apiUrl, options);
                    if (!response.ok) throw new Error('API request failed');
                    
                    const data = await response.json();
                    const value = getNestedValue(data, config.apiField);
                    
                    if (value !== undefined && value !== null) {
                        setInputValue(input, value);
                    }
                } catch (error) {
                    console.warn('Failed to fetch API data for field:', input.id, error);
                }
            }
            
            function getNestedValue(obj, path) {
                if (!path) return obj;
                return path.split('.').reduce((acc, part) => {
                    if (acc && typeof acc === 'object') {
                        return acc[part];
                    }
                    return undefined;
                }, obj);
            }
            
            function setInputValue(input, value) {
                if (input.type === 'checkbox') {
                    input.checked = value === 'true' || value === true || value === '1';
                } else if (input.type === 'radio') {
                    const name = input.getAttribute('name');
                    const radio = document.querySelector('input[name="' + name + '"][value="' + value + '"]');
                    if (radio) radio.checked = true;
                } else if (input.tagName === 'SELECT') {
                    const option = input.querySelector('option[value="' + value + '"]');
                    if (option) input.value = value;
                } else {
                    input.value = value;
                }
                
                // Trigger change event for conditions
                input.dispatchEvent(new Event('change', { bubbles: true }));
            }
            
            // Conditions evaluation
            function evaluateConditions() {
                Object.keys(conditionsData).forEach(elementId => {
                    const conditions = conditionsData[elementId];
                    const element = document.querySelector('[data-element-id="' + elementId + '"]');
                    if (!element) return;
                    
                    const shouldShow = evaluateElementConditions(conditions);
                    element.classList.toggle('hidden', !shouldShow);
                    
                    // Disable hidden required fields
                    const inputs = element.querySelectorAll('input, select, textarea');
                    inputs.forEach(input => {
                        if (!shouldShow) {
                            input.removeAttribute('required');
                        }
                    });
                });
            }
            
            function evaluateElementConditions(conditions) {
                if (!conditions) return true;
                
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
                        
                        (group.conditions || []).forEach(cond => {
                            const result = evaluateSingleCondition(cond);
                            conditionResults.push(result);
                        });
                        
                        // Evaluate group result
                        const groupResult = groupOperator === 'AND'
                            ? conditionResults.every(r => r)
                            : conditionResults.some(r => r);
                        
                        groupResults.push(groupResult);
                    });
                    
                    // Evaluate final result based on main logic
                    return mainLogic === 'all'
                        ? groupResults.every(r => r)
                        : groupResults.some(r => r);
                }
                
                // Handle legacy array-based conditions
                if (Array.isArray(conditions)) {
                    if (conditions.length === 0) return true;
                    
                    // Default to AND logic for legacy
                    return conditions.every(cond => evaluateSingleCondition(cond));
                }
                
                return true;
            }
            
            function evaluateSingleCondition(condition) {
                // Get the HTML ID for the target element using the mapping
                // condition.element is the internal element ID (e.g., "element-1")
                const targetHtmlId = elementIdMap[condition.element];
                if (!targetHtmlId) {
                    console.log('Target element not found in map:', condition.element);
                    return true; // If element not found, don't block
                }
                
                const targetElement = elementsData[condition.element];
                let input = document.getElementById(targetHtmlId);
                let value = '';
                
                // Handle checkbox/radio groups
                if (targetElement && (targetElement.type === 'checkbox' || targetElement.type === 'radio')) {
                    const name = targetElement.attributes?.name;
                    if (name) {
                        const checked = document.querySelector('input[name="' + name + '"]:checked');
                        const isChecked = checked !== null;
                        
                        // Handle is_checked / is_not_checked operators
                        if (condition.operator === 'is_checked') {
                            return isChecked;
                        } else if (condition.operator === 'is_not_checked') {
                            return !isChecked;
                        }
                        
                        value = checked ? checked.value : '';
                    }
                } else if (input) {
                    if (input.type === 'checkbox') {
                        value = input.checked ? 'true' : 'false';
                    } else {
                        value = input.value || '';
                    }
                } else {
                    // Try finding by name as fallback
                    if (targetElement && targetElement.attributes?.name) {
                        const byName = document.querySelector('[name="' + targetElement.attributes.name + '"]');
                        if (byName) {
                            value = byName.value || '';
                        }
                    }
                }
                
                return evaluateConditionValue(value, condition.operator, condition.value || '');
            }
            
            function evaluateConditionValue(value, operator, condValue) {
                switch (operator) {
                    case 'equals': return value === condValue;
                    case 'not_equals': return value !== condValue;
                    case 'contains': return value.includes(condValue);
                    case 'not_contains': return !value.includes(condValue);
                    case 'starts_with': return value.startsWith(condValue);
                    case 'ends_with': return value.endsWith(condValue);
                    case 'is_empty': return !value || value === '';
                    case 'is_not_empty': return value && value !== '';
                    case 'greater_than': return parseFloat(value) > parseFloat(condValue);
                    case 'less_than': return parseFloat(value) < parseFloat(condValue);
                    case 'is_checked': return value === 'true' || value !== '';
                    case 'is_not_checked': return value === 'false' || value === '';
                    default: return true;
                }
            }
            
            // Add change listeners for conditions
            form.querySelectorAll('input, select, textarea').forEach(input => {
                input.addEventListener('change', evaluateConditions);
                input.addEventListener('input', evaluateConditions);
            });
            
            // Initial evaluation
            evaluateConditions();
            
            // Setup API-based dropdowns (non-dependent)
            async function setupApiDropdowns() {
                const apiSelects = form.querySelectorAll('select[data-options-source="api"]:not([data-dependent-on])');
                
                for (const select of apiSelects) {
                    await loadOptionsFromApi(select);
                }
            }
            
            // Load options from API for a select element
            async function loadOptionsFromApi(select, parentValue = null) {
                let url = select.getAttribute('data-api-url');
                const method = select.getAttribute('data-api-method') || 'GET';
                const dataPath = select.getAttribute('data-api-data-path');
                const valueField = select.getAttribute('data-api-value-field') || 'id';
                const labelField = select.getAttribute('data-api-label-field') || 'name';
                const headersAttr = select.getAttribute('data-api-headers');
                
                // Replace {parentValue} placeholder
                if (parentValue !== null) {
                    url = url.replace('{parentValue}', encodeURIComponent(parentValue));
                }
                
                // Show loading state
                select.innerHTML = '<option value="">Loading...</option>';
                select.disabled = true;
                
                try {
                    const headers = headersAttr ? JSON.parse(headersAttr) : {};
                    const response = await fetch(url, {
                        method: method,
                        headers: {
                            'Content-Type': 'application/json',
                            ...headers
                        }
                    });
                    
                    if (!response.ok) throw new Error('API request failed');
                    
                    const data = await response.json();
                    
                    // Get options array from data path
                    let options = data;
                    if (dataPath) {
                        const paths = dataPath.split('.');
                        for (const path of paths) {
                            options = options?.[path];
                        }
                    }
                    
                    if (!Array.isArray(options)) {
                        throw new Error('API response is not an array');
                    }
                    
                    // Populate dropdown
                    select.innerHTML = '<option value="">Select an option...</option>';
                    options.forEach(item => {
                        const option = document.createElement('option');
                        option.value = item[valueField];
                        option.textContent = item[labelField];
                        select.appendChild(option);
                    });
                    
                    select.disabled = false;
                } catch (error) {
                    console.error('Failed to load options from API:', error);
                    select.innerHTML = '<option value="">Failed to load options</option>';
                    select.disabled = true;
                }
            }
            
            // Setup dependent dropdowns (chained selects)
            function setupDependentDropdowns() {
                const dependentSelects = form.querySelectorAll('select[data-dependent-on]');
                
                dependentSelects.forEach(childSelect => {
                    const parentId = childSelect.getAttribute('data-dependent-on');
                    const parentSelect = form.querySelector('#' + parentId);
                    const usesApi = childSelect.getAttribute('data-options-source') === 'api';
                    
                    if (!parentSelect) return;
                    
                    if (usesApi) {
                        // API-based dependent dropdown
                        async function loadFromApi() {
                            const parentValue = parentSelect.value;
                            
                            if (!parentValue) {
                                childSelect.innerHTML = '<option value="">Select parent first...</option>';
                                childSelect.disabled = true;
                                childSelect.dispatchEvent(new Event('change'));
                                return;
                            }
                            
                            await loadOptionsFromApi(childSelect, parentValue);
                            childSelect.dispatchEvent(new Event('change'));
                        }
                        
                        parentSelect.addEventListener('change', loadFromApi);
                        
                        // Initial state
                        if (parentSelect.value) {
                            loadFromApi();
                        } else {
                            childSelect.innerHTML = '<option value="">Select parent first...</option>';
                            childSelect.disabled = true;
                        }
                    } else {
                        // Static options - filter based on parent value
                        const allOptions = Array.from(childSelect.options).map(opt => ({
                            value: opt.value,
                            text: opt.textContent,
                            parentValue: opt.getAttribute('data-parent-value') || ''
                        }));
                        childSelect.allOptions = allOptions;
                        
                        function filterOptions() {
                            const parentValue = parentSelect.value;
                            childSelect.innerHTML = '';
                            
                            // Add placeholder option if exists
                            const placeholder = allOptions.find(opt => opt.value === '');
                            if (placeholder) {
                                const option = document.createElement('option');
                                option.value = '';
                                option.textContent = placeholder.text;
                                childSelect.appendChild(option);
                            }
                            
                            // Filter options by parent value
                            allOptions.forEach(opt => {
                                if (opt.value === '') return;
                                
                                if (!opt.parentValue || opt.parentValue === parentValue) {
                                    const option = document.createElement('option');
                                    option.value = opt.value;
                                    option.textContent = opt.text;
                                    if (opt.parentValue) {
                                        option.setAttribute('data-parent-value', opt.parentValue);
                                    }
                                    childSelect.appendChild(option);
                                }
                            });
                            
                            childSelect.dispatchEvent(new Event('change'));
                        }
                        
                        parentSelect.addEventListener('change', filterOptions);
                        filterOptions();
                    }
                });
            }
            
            // Initialize
            setupApiDropdowns().then(() => {
                setupDependentDropdowns();
            });
            
            // Form submission
            form.addEventListener('submit', function(e) {
                e.preventDefault();
                
                let isValid = true;
                form.querySelectorAll('input, select, textarea').forEach(input => {
                    // Skip hidden conditional elements and their inputs
                    const parentGroup = input.closest('.form-group');
                    if (parentGroup && parentGroup.classList.contains('hidden')) {
                        return;
                    }
                    if (!validateField(input)) {
                        isValid = false;
                    }
                });
                
                if (isValid) {
                    form.style.display = 'none';
                    document.getElementById('success-message').classList.add('show');
                } else {
                    const firstInvalid = form.querySelector('.is-invalid');
                    if (firstInvalid) {
                        firstInvalid.focus();
                        firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                }
            });
        });
    </script>
</body>
</html>`;

    // Download the HTML file
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${formTitle.replace(/[^a-z0-9]/gi, '_')}_form.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    showSuccessAlert('Export Complete', 'Form exported as HTML successfully!');
}

/**
 * Generates enhanced HTML markup for a single form element
 * @param {Object} element - Element data object
 * @param {Object} conditionsData - Conditions data for conditional elements
 * @param {Object} formData - All form elements (for looking up related elements)
 * @returns {string} HTML string for the element
 */
function generateEnhancedHtmlElement(element, conditionsData, formData = {}) {
    const requiredAttr = element.required ? 'required' : '';
    const requiredIndicator = element.required ? '<span class="required-indicator">*</span>' : '';
    const hasConditions = conditionsData && conditionsData[element.id];
    const conditionalClass = hasConditions ? 'conditional-element' : '';
    const dataAttr = hasConditions ? `data-element-id="${element.id}"` : '';
    
    let html = `                        <div class="form-group ${conditionalClass}" ${dataAttr}>\n`;
    
    switch (element.type) {
        case 'input':
            const inputType = element.attributes?.type || 'text';
            html += `                            <label class="form-label" for="${element.attributes?.id || ''}">${escapeHtml(element.label)}${requiredIndicator}</label>\n`;
            html += `                            <input type="${inputType}" class="form-control" id="${element.attributes?.id || ''}" name="${element.attributes?.name || ''}" placeholder="${escapeHtml(element.attributes?.placeholder || '')}" ${requiredAttr}>\n`;
            html += `                            <div class="invalid-feedback">Please enter a valid value</div>\n`;
            break;
            
        case 'textarea':
            html += `                            <label class="form-label" for="${element.attributes?.id || ''}">${escapeHtml(element.label)}${requiredIndicator}</label>\n`;
            html += `                            <textarea class="form-control" id="${element.attributes?.id || ''}" name="${element.attributes?.name || ''}" rows="${element.attributes?.rows || 4}" placeholder="${escapeHtml(element.attributes?.placeholder || '')}" ${requiredAttr}></textarea>\n`;
            html += `                            <div class="invalid-feedback">Please enter a valid value</div>\n`;
            break;
            
        case 'select':
            html += `                            <label class="form-label" for="${element.attributes?.id || ''}">${escapeHtml(element.label)}${requiredIndicator}</label>\n`;
            // Add dependent-on attribute if this is a chained dropdown
            // Use the parent element's HTML id attribute, not the element ID
            let dependentAttr = '';
            if (element.dependentOn) {
                const parentElement = formData[element.dependentOn];
                const parentHtmlId = parentElement?.attributes?.id || element.dependentOn;
                dependentAttr = ` data-dependent-on="${parentHtmlId}"`;
            }
            // Add API config data attributes if using API source
            let apiDataAttrs = '';
            if (element.optionsSource === 'api' && element.optionsApi) {
                apiDataAttrs = ` data-options-source="api"`;
                apiDataAttrs += ` data-api-url="${escapeHtml(element.optionsApi.url || '')}"`;
                apiDataAttrs += ` data-api-method="${element.optionsApi.method || 'GET'}"`;
                apiDataAttrs += ` data-api-data-path="${escapeHtml(element.optionsApi.dataPath || '')}"`;
                apiDataAttrs += ` data-api-value-field="${escapeHtml(element.optionsApi.valueField || 'id')}"`;
                apiDataAttrs += ` data-api-label-field="${escapeHtml(element.optionsApi.labelField || 'name')}"`;
                if (element.optionsApi.headers) {
                    apiDataAttrs += ` data-api-headers='${escapeHtml(element.optionsApi.headers)}'`;
                }
            }
            html += `                            <select class="form-select" id="${element.attributes?.id || ''}" name="${element.attributes?.name || ''}" ${requiredAttr}${dependentAttr}${apiDataAttrs}>\n`;
            // For API source, just show placeholder; options will be loaded dynamically
            if (element.optionsSource === 'api') {
                html += `                                <option value="">${element.dependentOn ? 'Select parent first...' : 'Loading...'}</option>\n`;
            } else {
                html += `                                <option value="">Select an option...</option>\n`;
                if (element.options) {
                    element.options.forEach(opt => {
                        // Add parent-value attribute for dependent options
                        const parentValueAttr = opt.parentValue ? ` data-parent-value="${escapeHtml(opt.parentValue)}"` : '';
                        html += `                                <option value="${escapeHtml(opt.value)}"${parentValueAttr}>${escapeHtml(opt.displayValue)}</option>\n`;
                    });
                }
            }
            html += `                            </select>\n`;
            html += `                            <div class="invalid-feedback">Please select an option</div>\n`;
            break;
            
        case 'checkbox':
            html += `                            <label class="form-label">${escapeHtml(element.label)}${requiredIndicator}</label>\n`;
            html += `                            <div class="form-check-group">\n`;
            if (element.options) {
                element.options.forEach((opt, idx) => {
                    html += `                                <div class="form-check">
                                    <input class="form-check-input" type="checkbox" id="${element.attributes?.id || ''}_${idx}" name="${element.attributes?.name || ''}" value="${escapeHtml(opt.value)}">
                                    <label class="form-check-label" for="${element.attributes?.id || ''}_${idx}">${escapeHtml(opt.displayValue)}</label>
                                </div>\n`;
                });
            }
            html += `                            </div>\n`;
            break;
            
        case 'radio':
            html += `                            <label class="form-label">${escapeHtml(element.label)}${requiredIndicator}</label>\n`;
            html += `                            <div class="form-check-group">\n`;
            if (element.options) {
                element.options.forEach((opt, idx) => {
                    html += `                                <div class="form-check">
                                    <input class="form-check-input" type="radio" id="${element.attributes?.id || ''}_${idx}" name="${element.attributes?.name || ''}" value="${escapeHtml(opt.value)}" ${idx === 0 && element.required ? requiredAttr : ''}>
                                    <label class="form-check-label" for="${element.attributes?.id || ''}_${idx}">${escapeHtml(opt.displayValue)}</label>
                                </div>\n`;
                });
            }
            html += `                            </div>\n`;
            break;
            
        case 'header':
            const tag = element.tag || 'h3';
            html = `                        <${tag} class="form-header-element" ${dataAttr}>${escapeHtml(element.content || element.label)}</${tag}>\n`;
            return html;
            
        case 'paragraph':
            html = `                        <p class="form-paragraph ${conditionalClass}" ${dataAttr}>${escapeHtml(element.content || '')}</p>\n`;
            return html;
            
        case 'divider':
            const style = element.style || 'solid';
            const thickness = element.thickness || 1;
            const color = element.color || '#e2e8f0';
            html = `                        <hr class="form-divider ${conditionalClass}" ${dataAttr} style="border-style: ${style}; border-width: ${thickness}px; border-color: ${color};">\n`;
            return html;
            
        case 'switch':
            html += `                            <div class="form-check form-switch">
                                <input class="form-check-input" type="checkbox" id="${element.attributes?.id || ''}" name="${element.attributes?.name || ''}" ${requiredAttr}>
                                <label class="form-check-label" for="${element.attributes?.id || ''}">${escapeHtml(element.label)}</label>
                            </div>\n`;
            break;
            
        case 'hidden':
            html = `                        <input type="hidden" id="${element.attributes?.id || ''}" name="${element.attributes?.name || ''}" value="${escapeHtml(element.value || '')}">\n`;
            return html;
            
        case 'button':
            const btnType = element.buttonType || 'button';
            const btnStyle = element.buttonStyle || 'primary';
            html = `                        <div class="form-group ${conditionalClass}" ${dataAttr}>
                            <button type="${btnType}" class="btn btn-${btnStyle}">${escapeHtml(element.label)}</button>
                        </div>\n`;
            return html;
            
        default:
            html += `                            <label class="form-label">${escapeHtml(element.label)}</label>\n`;
            html += `                            <input type="text" class="form-control" ${requiredAttr}>\n`;
    }
    
    html += `                        </div>\n`;
    return html;
}

/**
 * Generates HTML markup for a single form element (legacy)
 * @param {Object} element - Element data object
 * @returns {string} HTML string for the element
 */
function generateHtmlElement(element) {
    return generateEnhancedHtmlElement(element, {});
}

/**
 * Escapes HTML special characters to prevent XSS
 * @param {string} text - Text to escape
 * @returns {string} Escaped text
 */
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Exports the current form to PDF using browser print
 * @returns {void}
 */
function exportFormToPdf() {
    const formData = generateFormJSON();
    const formTitle = $('#formTitle').val() || 'My Form';
    
    // Create a new window for printing
    const printWindow = window.open('', '_blank');
    
    let html = `<!DOCTYPE html>
<html>
<head>
    <title>${escapeHtml(formTitle)}</title>
    <link href="https://cdnjs.cloudflare.com/ajax/libs/bootstrap/5.3.0/css/bootstrap.min.css" rel="stylesheet">
    <style>
        @media print {
            body { padding: 20px; }
            .no-print { display: none; }
        }
        body { padding: 20px; font-family: Arial, sans-serif; }
        .form-title { margin-bottom: 30px; }
        .section-header { background: #f0f0f0; padding: 10px 15px; margin: 20px 0; border-left: 4px solid #0d6efd; }
        .form-group { margin-bottom: 20px; }
        .form-label { font-weight: 600; display: block; margin-bottom: 5px; }
        .form-control-preview { border: 1px solid #ccc; padding: 8px 12px; border-radius: 4px; min-height: 38px; background: #fff; }
        .form-check-preview { padding: 5px 0; }
        .print-btn { margin-bottom: 20px; }
    </style>
</head>
<body>
    <button class="btn btn-primary print-btn no-print" onclick="window.print()">Print / Save as PDF</button>
    <h1 class="form-title">${escapeHtml(formTitle)}</h1>
`;

    formData.sections.forEach((section, idx) => {
        if (formData.sections.length > 1) {
            html += `<div class="section-header"><h4>Step ${idx + 1}: ${escapeHtml(section.title)}</h4></div>`;
        }
        
        section.elements.forEach(elemId => {
            const element = formData.elements[elemId];
            if (element) {
                html += generatePdfElement(element);
            }
        });
    });

    html += `</body></html>`;
    
    printWindow.document.write(html);
    printWindow.document.close();
    
    showInfoAlert('Print Preview', 'Use your browser\'s print function to save as PDF.');
}

/**
 * Generates PDF-friendly HTML for an element
 * @param {Object} element - Element data
 * @returns {string} HTML string
 */
function generatePdfElement(element) {
    const required = element.required ? ' <span style="color:red">*</span>' : '';
    let html = '<div class="form-group">';
    
    switch (element.type) {
        case 'input':
        case 'textarea':
            html += `<label class="form-label">${escapeHtml(element.label)}${required}</label>`;
            html += `<div class="form-control-preview">&nbsp;</div>`;
            break;
        case 'select':
            html += `<label class="form-label">${escapeHtml(element.label)}${required}</label>`;
            html += `<div class="form-control-preview">`;
            if (element.options) {
                html += element.options.map(o => escapeHtml(o.displayValue)).join(' / ');
            }
            html += `</div>`;
            break;
        case 'checkbox':
        case 'radio':
            html += `<label class="form-label">${escapeHtml(element.label)}${required}</label>`;
            if (element.options) {
                element.options.forEach(opt => {
                    const icon = element.type === 'checkbox' ? '☐' : '○';
                    html += `<div class="form-check-preview">${icon} ${escapeHtml(opt.displayValue)}</div>`;
                });
            }
            break;
        case 'header':
            html += `<${element.tag || 'h3'}>${escapeHtml(element.content || element.label)}</${element.tag || 'h3'}>`;
            break;
        case 'paragraph':
            html += `<p>${escapeHtml(element.content || '')}</p>`;
            break;
    }
    
    html += '</div>';
    return html;
}

/**
 * Imports a form from a JSON string
 * @param {string} jsonStr - JSON string containing form data
 * @returns {void}
 * @throws {Error} If JSON parsing fails
 */
function importFormFromJson(jsonStr) {
    const data = JSON.parse(jsonStr);
    
    // Clear current form
    $(".form-section").each(function() {
        if ($(this).attr("id") !== "section-1") {
            $(this).remove();
        } else {
            $(this).empty().append('<div class="section-empty-placeholder"><i class="fas fa-arrows-alt fa-2x mb-3"></i><h5>Drag elements here to build your form</h5><p>Select any element to configure its properties</p></div>');
        }
    });
    
    // Reset counters and state
    formElements = data.formElements || {};
    
    // Process dependent dropdowns - flatten dependencyRules into options
    for (const elementId in formElements) {
        const element = formElements[elementId];
        
        // Ensure attributes object exists with required properties
        if (!element.attributes) {
            element.attributes = {};
        }
        if (!element.attributes.name) {
            element.attributes.name = element.label ? element.label.toLowerCase().replace(/\s+/g, '_') : elementId;
        }
        if (!element.attributes.id) {
            element.attributes.id = elementId;
        }
        if (!element.attributes.placeholder && element.placeholder) {
            element.attributes.placeholder = element.placeholder;
        }
        
        if (element.type === 'select' && (element.dependsOn || element.dependentOn)) {
            const parentField = element.dependsOn || element.dependentOn;
            
            // Find parent element by ID or label
            let parentElementId = parentField;
            
            // If parentField is not a valid element ID, search by label
            if (!formElements[parentField]) {
                for (const [id, el] of Object.entries(formElements)) {
                    if (el.label === parentField) {
                        parentElementId = id;
                        break;
                    }
                }
            }
            
            // Store the parent element ID (normalize to dependentOn)
            element.dependentOn = parentElementId;
            if (element.dependsOn) delete element.dependsOn;
            
            // If has dependencyRules, flatten them into options with parentValue
            if (element.dependencyRules && typeof element.dependencyRules === 'object') {
                // Clear existing options or start fresh
                if (!element.options || element.options.length === 0) {
                    element.options = [{ value: '', displayValue: 'Choose an option' }];
                }
                
                // Flatten dependency rules into options
                for (const [parentValue, childOptions] of Object.entries(element.dependencyRules)) {
                    if (Array.isArray(childOptions)) {
                        childOptions.forEach(opt => {
                            element.options.push({
                                value: opt.value,
                                displayValue: opt.displayValue,
                                parentValue: parentValue
                            });
                        });
                    }
                }
            }
        }
    }
    
    formSections = data.formSections || {
        1: {
            title: "Section 1",
            elements: []
        }
    };
    currentSectionId = 1;
    selectedElement = null;
    
    // Update section counter to max section ID
    const sectionIds = Object.keys(formSections).map(Number).filter(n => !isNaN(n));
    sectionCounter = sectionIds.length > 0 ? Math.max(...sectionIds) : 1;
    
    // Update element counter
    elementCounter = 0;
    for (const key in formElements) {
        const idStr = String(key);
        const idNumber = parseInt(idStr.replace(/\D/g, '')) || 0;
        if (idNumber > elementCounter) {
            elementCounter = idNumber;
        }
    }
    
    // Set form title
    if (data.formTitle) {
        $("#formTitle").val(data.formTitle);
    }
    
    // Rebuild from state
    rebuildFromState();
    
    // Initialize dependent dropdowns in the canvas
    initializeDependentDropdownsInCanvas();
    
    // Enable sorting and make sections droppable again
    makeFormSectionsDroppable();
    enableSectionSorting();
    
    // Initialize column drop zones for any column layouts
    if (typeof initializeColumnDropZones === 'function') {
        initializeColumnDropZones();
    }
    
    // Add to history
    saveToHistory();
    
    if (typeof showToast === 'function') {
        showToast("Form imported successfully!", "success");
    }
}

// Store pending import data
let pendingImportData = null;

/**
 * Initializes the Import JSON Modal functionality
 */
function initializeImportJsonModal() {
    const $modal = $('#importJsonModal');
    const $dropZone = $('#import-drop-zone');
    const $fileInput = $('#import-file-input');
    const $fileInfo = $('#import-file-info');
    const $preview = $('#import-preview');
    const $confirmBtn = $('#confirm-import');
    
    // Browse files button
    $('#import-file-btn').on('click', function() {
        $fileInput.click();
    });
    
    // File input change
    $fileInput.on('change', function(e) {
        if (e.target.files.length > 0) {
            handleImportFile(e.target.files[0]);
        }
    });
    
    // Drag and drop
    $dropZone.on('dragover', function(e) {
        e.preventDefault();
        e.stopPropagation();
        $(this).addClass('drag-over');
    });
    
    $dropZone.on('dragleave', function(e) {
        e.preventDefault();
        e.stopPropagation();
        $(this).removeClass('drag-over');
    });
    
    $dropZone.on('drop', function(e) {
        e.preventDefault();
        e.stopPropagation();
        $(this).removeClass('drag-over');
        
        const files = e.originalEvent.dataTransfer.files;
        if (files.length > 0 && files[0].type === 'application/json') {
            handleImportFile(files[0]);
        } else {
            showToast('warning', 'Please drop a valid JSON file');
        }
    });
    
    // Clear file button
    $('#import-clear-file').on('click', function() {
        resetImportModal();
    });
    
    // Parse pasted JSON button
    $('#parse-pasted-json').on('click', function() {
        const jsonText = $('#import-json-textarea').val().trim();
        
        if (!jsonText) {
            showToast('warning', 'Please paste JSON content first');
            return;
        }
        
        try {
            const data = JSON.parse(jsonText);
            pendingImportData = data;
            
            // Validate structure
            const isValid = data.formElements || data.formSections;
            
            // Update preview
            $('#preview-title').text(data.formTitle || 'Untitled Form');
            $('#preview-sections').text(Object.keys(data.formSections || {}).length);
            $('#preview-elements').text(Object.keys(data.formElements || {}).length);
            $('#preview-format').removeClass('bg-danger bg-success').addClass(isValid ? 'bg-success' : 'bg-danger').text(isValid ? 'Valid' : 'Invalid');
            
            // Show preview
            $dropZone.hide();
            $preview.show();
            $confirmBtn.prop('disabled', !isValid);
            
            if (isValid) {
                showToast('success', 'JSON parsed successfully!');
            } else {
                showToast('error', 'Invalid form JSON structure');
            }
        } catch (error) {
            showToast('error', 'Invalid JSON: ' + error.message);
        }
    });
    
    // Confirm import
    $confirmBtn.on('click', function() {
        if (pendingImportData) {
            importFormFromJson(JSON.stringify(pendingImportData));
            $modal.modal('hide');
            showSuccessAlert('Import Complete', 'Form imported successfully!');
            resetImportModal();
        }
    });
    
    // Reset on modal close
    $modal.on('hidden.bs.modal', function() {
        resetImportModal();
    });
}

/**
 * Handles the imported file
 * @param {File} file - The JSON file to import
 */
function handleImportFile(file) {
    const $dropZone = $('#import-drop-zone');
    const $fileInfo = $('#import-file-info');
    const $preview = $('#import-preview');
    const $confirmBtn = $('#confirm-import');
    
    // Update file info
    $('#import-file-name').text(file.name);
    $('#import-file-size').text(formatFileSize(file.size));
    
    // Read and parse file
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = JSON.parse(e.target.result);
            pendingImportData = data;
            
            // Validate structure
            const isValid = data.formElements || data.formSections;
            
            // Update preview
            $('#preview-title').text(data.formTitle || 'Untitled Form');
            $('#preview-sections').text(Object.keys(data.formSections || {}).length);
            $('#preview-elements').text(Object.keys(data.formElements || {}).length);
            $('#preview-format').removeClass('bg-danger bg-success').addClass(isValid ? 'bg-success' : 'bg-danger').text(isValid ? 'Valid' : 'Invalid');
            
            // Show info and preview
            $dropZone.hide();
            $fileInfo.show();
            $preview.show();
            $confirmBtn.prop('disabled', !isValid);
            
        } catch (error) {
            showToast('error', 'Invalid JSON file: ' + error.message);
            resetImportModal();
        }
    };
    reader.readAsText(file);
}

/**
 * Resets the import modal to initial state
 */
function resetImportModal() {
    pendingImportData = null;
    $('#import-drop-zone').show().removeClass('drag-over');
    $('#import-file-info').hide();
    $('#import-preview').hide();
    $('#confirm-import').prop('disabled', true);
    $('#import-file-input').val('');
    $('#import-json-textarea').val('');
}

/**
 * Formats file size in human readable format
 * @param {number} bytes - File size in bytes
 * @returns {string} Formatted file size
 */
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Loads a pre-defined form template
 * @param {string} templateType - Template identifier ('contact', 'survey', etc.)
 * @returns {void}
 */
function loadFormTemplate(templateType) {
    // Define templates
    const templates = {
        contact: {
            title: "Contact Form",
            sections: [
                {
                    id: 1,
                    title: "Contact Information",
                    elements: ["name", "email", "phone", "subject", "message"]
                }
            ],
            elements: {
                name: {
                    id: "name",
                    type: "input",
                    attributes: {
                        type: "text",
                        name: "name",
                        id: "field-name",
                        class: "form-control",
                        placeholder: "Your full name"
                    },
                    label: "Full Name",
                    required: true,
                    section: 1,
                    conditions: []
                },
                email: {
                    id: "email",
                    type: "input",
                    attributes: {
                        type: "email",
                        name: "email",
                        id: "field-email",
                        class: "form-control",
                        placeholder: "your.email@example.com"
                    },
                    label: "Email Address",
                    required: true,
                    section: 1,
                    conditions: []
                },
                phone: {
                    id: "phone",
                    type: "input",
                    attributes: {
                        type: "tel",
                        name: "phone",
                        id: "field-phone",
                        class: "form-control",
                        placeholder: "123-456-7890"
                    },
                    label: "Phone Number",
                    required: false,
                    section: 1,
                    conditions: []
                },
                subject: {
                    id: "subject",
                    type: "input",
                    attributes: {
                        type: "text",
                        name: "subject",
                        id: "field-subject",
                        class: "form-control",
                        placeholder: "What is this regarding?"
                    },
                    label: "Subject",
                    required: true,
                    section: 1,
                    conditions: []
                },
                message: {
                    id: "message",
                    type: "textarea",
                    attributes: {
                        name: "message",
                        id: "field-message",
                        class: "form-control",
                        rows: "5",
                        placeholder: "Your message here..."
                    },
                    label: "Message",
                    required: true,
                    section: 1,
                    conditions: []
                }
            }
        },
        
        survey: {
            title: "Customer Survey",
            sections: [
                {
                    id: 1,
                    title: "Basic Information",
                    elements: ["header1", "name", "email"]
                },
                {
                    id: 2,
                    title: "Your Experience",
                    elements: ["header2", "satisfaction", "improvements"]
                }
            ],
            elements: {
                header1: {
                    id: "header1",
                    type: "header",
                    content: "Please tell us about yourself",
                    tag: "h3",
                    section: 1
                },
                name: {
                    id: "name",
                    type: "input",
                    attributes: {
                        type: "text",
                        name: "name",
                        id: "field-name",
                        class: "form-control"
                    },
                    label: "Your Name",
                    required: true,
                    section: 1
                },
                email: {
                    id: "email",
                    type: "input",
                    attributes: {
                        type: "email",
                        name: "email",
                        id: "field-email",
                        class: "form-control"
                    },
                    label: "Email Address",
                    required: true,
                    section: 1
                },
                header2: {
                    id: "header2",
                    type: "header",
                    content: "Rate Your Experience",
                    tag: "h3",
                    section: 2
                },
                satisfaction: {
                    id: "satisfaction",
                    type: "radio",
                    attributes: {
                        name: "satisfaction",
                        id: "field-satisfaction",
                        class: "form-control"
                    },
                    label: "How satisfied were you with our service?",
                    required: true,
                    section: 2,
                    options: [
                        { value: "", displayValue: "Choose" },
                        { value: "very_satisfied", displayValue: "Very Satisfied" },
                        { value: "satisfied", displayValue: "Satisfied" },
                        { value: "neutral", displayValue: "Neutral" },
                        { value: "dissatisfied", displayValue: "Dissatisfied" },
                        { value: "very_dissatisfied", displayValue: "Very Dissatisfied" }
                    ]
                },
                improvements: {
                    id: "improvements",
                    type: "textarea",
                    attributes: {
                        name: "improvements",
                        id: "field-improvements",
                        class: "form-control",
                        rows: "4"
                    },
                    label: "What could we improve?",
                    required: false,
                    section: 2
                }
            }
        },
        
        feedback: {
            title: "Feedback Form",
            sections: [{ id: 1, title: "Your Feedback", elements: ["rating", "category", "feedback", "contact"] }],
            elements: {
                rating: {
                    id: "rating",
                    type: "rating",
                    label: "Overall Rating",
                    max: 5,
                    required: true,
                    section: 1,
                    attributes: { name: "rating", id: "field-rating", class: "form-control" }
                },
                category: {
                    id: "category",
                    type: "select",
                    label: "Feedback Category",
                    required: true,
                    section: 1,
                    attributes: { name: "category", id: "field-category", class: "form-select" },
                    options: [
                        { value: "", displayValue: "Select category..." },
                        { value: "product", displayValue: "Product" },
                        { value: "service", displayValue: "Service" },
                        { value: "website", displayValue: "Website" },
                        { value: "other", displayValue: "Other" }
                    ]
                },
                feedback: {
                    id: "feedback",
                    type: "textarea",
                    label: "Your Feedback",
                    required: true,
                    section: 1,
                    attributes: { name: "feedback", id: "field-feedback", class: "form-control", rows: "4", placeholder: "Tell us what you think..." }
                },
                contact: {
                    id: "contact",
                    type: "input",
                    label: "Email (optional)",
                    required: false,
                    section: 1,
                    attributes: { type: "email", name: "contact", id: "field-contact", class: "form-control", placeholder: "For follow-up" }
                }
            }
        },
        
        order: {
            title: "Order Form",
            sections: [
                { id: 1, title: "Product Information", elements: ["product", "quantity", "size", "color"] },
                { id: 2, title: "Shipping Details", elements: ["name", "address", "city", "phone", "notes"] }
            ],
            elements: {
                product: {
                    id: "product",
                    type: "select",
                    label: "Select Product",
                    required: true,
                    section: 1,
                    attributes: { name: "product", id: "field-product", class: "form-select" },
                    options: [
                        { value: "", displayValue: "Choose a product..." },
                        { value: "product1", displayValue: "Product A - $49.99" },
                        { value: "product2", displayValue: "Product B - $79.99" },
                        { value: "product3", displayValue: "Product C - $99.99" }
                    ]
                },
                quantity: {
                    id: "quantity",
                    type: "input",
                    label: "Quantity",
                    required: true,
                    section: 1,
                    attributes: { type: "number", name: "quantity", id: "field-quantity", class: "form-control", min: "1", max: "100" }
                },
                size: {
                    id: "size",
                    type: "select",
                    label: "Size",
                    required: false,
                    section: 1,
                    attributes: { name: "size", id: "field-size", class: "form-select" },
                    options: [
                        { value: "", displayValue: "Select size..." },
                        { value: "s", displayValue: "Small" },
                        { value: "m", displayValue: "Medium" },
                        { value: "l", displayValue: "Large" },
                        { value: "xl", displayValue: "X-Large" }
                    ]
                },
                color: {
                    id: "color",
                    type: "radio",
                    label: "Color",
                    required: false,
                    section: 1,
                    attributes: { name: "color", id: "field-color" },
                    options: [
                        { value: "", displayValue: "Choose" },
                        { value: "red", displayValue: "Red" },
                        { value: "blue", displayValue: "Blue" },
                        { value: "black", displayValue: "Black" }
                    ]
                },
                name: {
                    id: "name",
                    type: "input",
                    label: "Full Name",
                    required: true,
                    section: 2,
                    attributes: { type: "text", name: "name", id: "field-name", class: "form-control" }
                },
                address: {
                    id: "address",
                    type: "textarea",
                    label: "Shipping Address",
                    required: true,
                    section: 2,
                    attributes: { name: "address", id: "field-address", class: "form-control", rows: "3" }
                },
                city: {
                    id: "city",
                    type: "input",
                    label: "City",
                    required: true,
                    section: 2,
                    attributes: { type: "text", name: "city", id: "field-city", class: "form-control" }
                },
                phone: {
                    id: "phone",
                    type: "input",
                    label: "Phone Number",
                    required: true,
                    section: 2,
                    attributes: { type: "tel", name: "phone", id: "field-phone", class: "form-control" }
                },
                notes: {
                    id: "notes",
                    type: "textarea",
                    label: "Special Instructions",
                    required: false,
                    section: 2,
                    attributes: { name: "notes", id: "field-notes", class: "form-control", rows: "2", placeholder: "Any special requests?" }
                }
            }
        },
        
        newsletter: {
            title: "Newsletter Signup",
            sections: [{ id: 1, title: "Subscribe", elements: ["email", "name", "interests"] }],
            elements: {
                email: {
                    id: "email",
                    type: "input",
                    label: "Email Address",
                    required: true,
                    section: 1,
                    attributes: { type: "email", name: "email", id: "field-email", class: "form-control", placeholder: "your@email.com" }
                },
                name: {
                    id: "name",
                    type: "input",
                    label: "Your Name",
                    required: false,
                    section: 1,
                    attributes: { type: "text", name: "name", id: "field-name", class: "form-control", placeholder: "Optional" }
                },
                interests: {
                    id: "interests",
                    type: "checkbox",
                    label: "I'm interested in...",
                    required: false,
                    section: 1,
                    attributes: { name: "interests", id: "field-interests" },
                    options: [
                        { value: "", displayValue: "Choose" },
                        { value: "news", displayValue: "Company News" },
                        { value: "products", displayValue: "New Products" },
                        { value: "tips", displayValue: "Tips & Tutorials" },
                        { value: "promotions", displayValue: "Promotions & Offers" }
                    ]
                }
            }
        },
        
        support: {
            title: "Support Request",
            sections: [{ id: 1, title: "Support Ticket", elements: ["subject", "category", "priority", "description", "email", "attachment"] }],
            elements: {
                subject: {
                    id: "subject",
                    type: "input",
                    label: "Subject",
                    required: true,
                    section: 1,
                    attributes: { type: "text", name: "subject", id: "field-subject", class: "form-control", placeholder: "Brief description of your issue" }
                },
                category: {
                    id: "category",
                    type: "select",
                    label: "Category",
                    required: true,
                    section: 1,
                    attributes: { name: "category", id: "field-category", class: "form-select" },
                    options: [
                        { value: "", displayValue: "Select category..." },
                        { value: "technical", displayValue: "Technical Issue" },
                        { value: "billing", displayValue: "Billing" },
                        { value: "account", displayValue: "Account" },
                        { value: "feedback", displayValue: "Feedback" },
                        { value: "other", displayValue: "Other" }
                    ]
                },
                priority: {
                    id: "priority",
                    type: "radio",
                    label: "Priority",
                    required: true,
                    section: 1,
                    attributes: { name: "priority", id: "field-priority" },
                    options: [
                        { value: "", displayValue: "Choose" },
                        { value: "low", displayValue: "Low - General question" },
                        { value: "medium", displayValue: "Medium - Issue affecting work" },
                        { value: "high", displayValue: "High - Critical problem" }
                    ]
                },
                description: {
                    id: "description",
                    type: "textarea",
                    label: "Description",
                    required: true,
                    section: 1,
                    attributes: { name: "description", id: "field-description", class: "form-control", rows: "5", placeholder: "Please describe your issue in detail..." }
                },
                email: {
                    id: "email",
                    type: "input",
                    label: "Email for Response",
                    required: true,
                    section: 1,
                    attributes: { type: "email", name: "email", id: "field-email", class: "form-control" }
                },
                attachment: {
                    id: "attachment",
                    type: "input",
                    label: "Attachment (optional)",
                    required: false,
                    section: 1,
                    attributes: { type: "file", name: "attachment", id: "field-attachment", class: "form-control" }
                }
            }
        }
    };
    
    // Load the selected template
    const selectedTemplate = templates[templateType];
    if (selectedTemplate) {
        loadFormFromData(selectedTemplate);
        showSuccessAlert('Template Loaded', `${templateType.charAt(0).toUpperCase() + templateType.slice(1)} template loaded successfully!`);
    } else {
        showErrorAlert('Template Error', 'Template not found.');
    }
}

// Initialize storage-related event handlers
$(document).ready(function() {
    // Check for auto-saved data on page load
    setTimeout(function() {
        checkAutoSave();
        // Start auto-save timer after check
        startAutoSave();
    }, 500);
    
    // Save on page unload as well
    $(window).on('beforeunload', function() {
        performAutoSave();
    });
    
    // Undo action
    $('#undo-action').on('click', function() {
        try {
            console.log("Undo clicked. Current history index:", currentHistoryIndex, "History length:", formHistory.length);
            
            if (currentHistoryIndex > 0) {
                currentHistoryIndex--;
                console.log("Undoing to index:", currentHistoryIndex);
                restoreFromHistory();
                announceToScreenReader('Action undone');
                if (typeof showToast === 'function') {
                    showToast('Action undone', 'info');
                }
            } else {
                console.log("Cannot undo - at oldest state");
                if (typeof showToast === 'function') {
                    showToast('Nothing to undo', 'warning');
                }
            }
        } catch (error) {
            console.error('Error during undo:', error);
            showToast('Undo failed: ' + error.message, 'error');
        }
    });
    
    // Redo action
    $('#redo-action').on('click', function() {
        try {
            console.log("Redo clicked. Current history index:", currentHistoryIndex, "History length:", formHistory.length);
            
            if (currentHistoryIndex < formHistory.length - 1) {
                currentHistoryIndex++;
                console.log("Redoing to index:", currentHistoryIndex);
                restoreFromHistory();
                announceToScreenReader('Action redone');
                if (typeof showToast === 'function') {
                    showToast('Action redone', 'info');
                }
            } else {
                console.log("Cannot redo - at newest state");
                if (typeof showToast === 'function') {
                    showToast('Nothing to redo', 'warning');
                }
            }
        } catch (error) {
            console.error('Error during redo:', error);
            showToast('Redo failed: ' + error.message, 'error');
        }
    });
    
    // Save form to localStorage
    $('#save-form').on('click', function() {
        $('#saveFormModal').modal('show');
    });
    
    $('#confirm-save-form').on('click', async function() {
        try {
            const formName = $('#save-form-name').val().trim() || 'Untitled Form';
            const formDescription = $('#save-form-description').val().trim() || '';
            
            // Validate form name
            if (formName.length > 100) {
                showWarningAlert('Name Too Long', 'Form name must be 100 characters or less.');
                return;
            }
            
            // Generate form data
            const formData = generateFormJSON();
            
            // Validate form has content
            if (!formData.sections || formData.sections.length === 0) {
                showWarningAlert('Empty Form', 'Cannot save an empty form. Add some elements first.');
                return;
            }
            
            formData.meta = {
                name: formName,
                description: formDescription,
                date: new Date().toISOString(),
                version: '1.0'
            };
            
            // Get existing saved forms with error handling
            let savedForms = [];
            try {
                savedForms = JSON.parse(localStorage.getItem('savedForms') || '[]');
                if (!Array.isArray(savedForms)) {
                    console.warn('savedForms was not an array, resetting');
                    savedForms = [];
                }
            } catch (parseError) {
                console.error('Error parsing saved forms:', parseError);
                savedForms = [];
            }
            
            // Check if a form with this name already exists
            const existingIndex = savedForms.findIndex(f => f.meta && f.meta.name === formName);
            if (existingIndex >= 0) {
                const shouldReplace = await showConfirmDialog(
                    'Replace Existing Form?',
                    `A form named "${formName}" already exists.`,
                    'Replace',
                    'Cancel'
                );
                if (shouldReplace) {
                    savedForms[existingIndex] = formData;
                } else {
                    return;
                }
            } else {
                // Add new form
                savedForms.push(formData);
            }
            
            // Save back to localStorage
            try {
                localStorage.setItem('savedForms', JSON.stringify(savedForms));
            } catch (storageError) {
                if (storageError.name === 'QuotaExceededError') {
                    showErrorAlert('Storage Full', 'Please delete some saved forms to free up space.');
                } else {
                    showErrorAlert('Save Failed', storageError.message);
                }
                return;
            }
            
            // Clear auto-save since we just saved manually
            clearAutoSave();
            
            // Close modal and show confirmation
            $('#saveFormModal').modal('hide');
            showFormSavedAlert(formName);
            announceToScreenReader(`Form ${formName} saved`);
        } catch (error) {
            console.error('Error saving form:', error);
            showErrorAlert('Save Failed', error.message);
        }
    });
    
    // Load form from localStorage
    $('#load-form').on('click', function() {
        // Get saved forms
        const savedForms = JSON.parse(localStorage.getItem('savedForms') || '[]');
        
        // Update the saved forms list
        const $list = $('#saved-forms-list');
        $list.empty();
        
        if (savedForms.length === 0) {
            $list.html('<p class="text-muted text-center">No saved forms found</p>');
        } else {
            const $ul = $('<ul>').addClass('list-group');
            
            savedForms.forEach((form, index) => {
                const date = new Date(form.meta.date).toLocaleDateString();
                const $item = $(`
                    <li class="list-group-item d-flex justify-content-between align-items-center">
                        <div>
                            <h6 class="mb-0">${form.meta.name}</h6>
                            <small class="text-muted">${date}</small>
                            ${form.meta.description ? `<p class="small mb-0 text-muted">${form.meta.description}</p>` : ''}
                        </div>
                        <div>
                            <button class="btn btn-sm btn-primary load-saved-form" data-index="${index}">Load</button>
                            <button class="btn btn-sm btn-outline-danger delete-saved-form" data-index="${index}">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </li>
                `);
                
                $ul.append($item);
            });
            
            $list.append($ul);
        }
        
        // Show modal
        $('#loadFormModal').modal('show');
    });
    
    // Load a saved form
    $(document).on('click', '.load-saved-form', function() {
        const index = $(this).data('index');
        const savedForms = JSON.parse(localStorage.getItem('savedForms') || '[]');
        
        if (index >= 0 && index < savedForms.length) {
            if (confirm('Loading a form will replace your current form. Continue?')) {
                const formData = savedForms[index];
                loadFormFromData(formData);
                $('#loadFormModal').modal('hide');
            }
        }
    });
    
    // Delete a saved form
    $(document).on('click', '.delete-saved-form', function() {
        const index = $(this).data('index');
        const savedForms = JSON.parse(localStorage.getItem('savedForms') || '[]');
        
        if (index >= 0 && index < savedForms.length) {
            if (confirm(`Are you sure you want to delete "${savedForms[index].meta.name}"?`)) {
                savedForms.splice(index, 1);
                localStorage.setItem('savedForms', JSON.stringify(savedForms));
                
                // Refresh the list
                $(this).closest('li').remove();
                
                if (savedForms.length === 0) {
                    $('#saved-forms-list').html('<p class="text-muted text-center">No saved forms found</p>');
                }
            }
        }
    });
    
    // Import form from file
    $('#import-form-btn').on('click', function() {
        $('#import-form-file').click();
    });
    
    $('#import-form-file').on('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(event) {
                try {
                    const formData = JSON.parse(event.target.result);
                    if (confirm('Importing this form will replace your current form. Continue?')) {
                        loadFormFromData(formData);
                        $('#loadFormModal').modal('hide');
                    }
                } catch (error) {
                    showErrorAlert('Import Error', 'Error parsing form file: ' + error.message);
                }
            };
            reader.readAsText(file);
        }
    });
    
    // Export JSON button
    $("#exportJsonBtn").on("click", function() {
        exportFormToJson();
    });
    
    // Export HTML button
    $("#exportHtmlBtn").on("click", function() {
        exportFormToHtml();
    });
    
    // Export PDF button
    $("#exportPdfBtn").on("click", function() {
        exportFormToPdf();
    });
    
    // Import JSON Modal - Initialize
    initializeImportJsonModal();
    
    // Templates button
    $('#templates-btn').on('click', function() {
        $('#templatesModal').modal('show');
    });
    
    // Template selection
    $('.template-item').on('click', function() {
        $('.template-item').removeClass('selected');
        $(this).addClass('selected');
        $('#apply-template').prop('disabled', false);
    });
    
    // Apply template
    $('#apply-template').on('click', function() {
        const templateType = $('.template-item.selected').data('template');
        
        if (templateType && confirm('Applying a template will replace your current form. Continue?')) {
            loadFormTemplate(templateType);
            $('#templatesModal').modal('hide');
        }
    });
    
    // Form Settings
    $('#form-settings').on('click', function() {
        $('#settingsModal').modal('show');
    });
    
    // Theme selection
    $('.theme-option').on('click', function() {
        $('.theme-option').removeClass('selected');
        $(this).addClass('selected');
    });
    
    // Apply settings
    $('#apply-settings').on('click', function() {
        const formTitle = $('#form-title').val();
        const formDescription = $('#form-description').val();
        const formTheme = $('.theme-option.selected').data('theme');
        const formWidth = $('#form-width').val();
        const showProgress = $('#form-show-progress').is(':checked');
        const showSubmitButton = $('#form-submit-button').is(':checked');
        
        // Apply settings to the form preview
        applyFormSettings({
            title: formTitle,
            description: formDescription,
            theme: formTheme,
            width: formWidth,
            showProgress: showProgress,
            showSubmitButton: showSubmitButton
        });
        
        $('#settingsModal').modal('hide');
    });
});

/**
 * Applies form-level settings (title, description, theme, etc.)
 * @param {Object} settings - Settings object
 * @param {string} [settings.title] - Form title
 * @param {string} [settings.description] - Form description
 * @param {string} [settings.theme] - Theme name
 * @param {string} [settings.width] - Form width setting
 * @param {boolean} [settings.showProgress] - Whether to show progress indicator
 * @param {boolean} [settings.showSubmitButton] - Whether to show submit button
 * @returns {void}
 */
function applyFormSettings(settings) {
    // Save settings to form data
    const formData = generateFormJSON();
    formData.settings = settings;
    
    // Apply settings visually when previewing
    console.log("Applied settings:", settings);
}

// ============================================
// VERSION HISTORY MANAGEMENT
// ============================================

/**
 * Gets all saved versions from localStorage
 * @returns {Array} Array of version objects
 */
function getVersionHistory() {
    try {
        const versions = localStorage.getItem(VERSION_HISTORY_KEY);
        return versions ? JSON.parse(versions) : [];
    } catch (e) {
        console.error('Error loading version history:', e);
        return [];
    }
}

/**
 * Saves a new version to history
 * @param {string} [label] - Optional label for the version
 * @param {boolean} [isManual=false] - Whether this is a manual save
 * @returns {Object} The saved version object
 */
function saveVersion(label, isManual = false) {
    const versions = getVersionHistory();
    
    const formData = {
        formTitle: $('#formTitle').val(),
        formSections: JSON.parse(JSON.stringify(formSections)),
        formElements: JSON.parse(JSON.stringify(formElements))
    };
    
    const version = {
        id: Date.now(),
        timestamp: new Date().toISOString(),
        label: label || (isManual ? 'Manual Save' : 'Auto Save'),
        isManual: isManual,
        elementCount: Object.keys(formElements).length,
        sectionCount: Object.keys(formSections).length,
        data: formData,
        size: new Blob([JSON.stringify(formData)]).size
    };
    
    // Add to beginning of array
    versions.unshift(version);
    
    // Keep only MAX_VERSIONS
    if (versions.length > MAX_VERSIONS) {
        versions.splice(MAX_VERSIONS);
    }
    
    try {
        localStorage.setItem(VERSION_HISTORY_KEY, JSON.stringify(versions));
        console.log('Version saved:', version.label);
    } catch (e) {
        console.error('Error saving version:', e);
        if (e.name === 'QuotaExceededError') {
            // Remove oldest versions and try again
            versions.splice(Math.floor(MAX_VERSIONS / 2));
            localStorage.setItem(VERSION_HISTORY_KEY, JSON.stringify(versions));
        }
    }
    
    return version;
}

/**
 * Restores a version from history
 * @param {number} versionId - The version ID to restore
 * @returns {boolean} Success status
 */
async function restoreVersion(versionId) {
    const versions = getVersionHistory();
    const version = versions.find(v => v.id === versionId);
    
    if (!version) {
        showErrorAlert('Error', 'Version not found.');
        return false;
    }
    
    const confirmed = await showConfirmDialog(
        'Restore Version',
        `Are you sure you want to restore this version from ${formatVersionDate(version.timestamp)}? Your current work will be saved as a new version first.`,
        'Restore',
        'Cancel'
    );
    
    if (!confirmed) return false;
    
    // Save current state first
    saveVersion('Before Restore', true);
    
    // Load the version data
    try {
        loadFormFromData(version.data);
        showSuccessAlert('Restored', `Version from ${formatVersionDate(version.timestamp)} has been restored.`);
        
        // Close modal
        bootstrap.Modal.getInstance('#versionHistoryModal')?.hide();
        
        return true;
    } catch (e) {
        console.error('Error restoring version:', e);
        showErrorAlert('Error', 'Failed to restore version: ' + e.message);
        return false;
    }
}

/**
 * Deletes a specific version
 * @param {number} versionId - The version ID to delete
 */
async function deleteVersion(versionId) {
    const confirmed = await showDeleteConfirm('Delete Version', 'Are you sure you want to delete this version?');
    if (!confirmed) return;
    
    const versions = getVersionHistory();
    const index = versions.findIndex(v => v.id === versionId);
    
    if (index > -1) {
        versions.splice(index, 1);
        localStorage.setItem(VERSION_HISTORY_KEY, JSON.stringify(versions));
        updateVersionHistoryModal();
        showSwalToast('Version deleted', 'success');
    }
}

/**
 * Clears all version history
 */
async function clearVersionHistory() {
    const confirmed = await showDeleteConfirm(
        'Clear All Versions',
        'Are you sure you want to delete ALL version history? This cannot be undone.'
    );
    
    if (!confirmed) return;
    
    localStorage.removeItem(VERSION_HISTORY_KEY);
    updateVersionHistoryModal();
    showSuccessAlert('Cleared', 'All version history has been deleted.');
}

/**
 * Formats a timestamp for display
 * @param {string} isoString - ISO date string
 * @returns {string} Formatted date string
 */
function formatVersionDate(isoString) {
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    
    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
        hour: '2-digit',
        minute: '2-digit'
    });
}

/**
 * Formats bytes to human-readable size
 * @param {number} bytes - Size in bytes
 * @returns {string} Formatted size string
 */
function formatBytes(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

/**
 * Updates the version history modal with current versions
 */
function updateVersionHistoryModal() {
    const versions = getVersionHistory();
    const $list = $('#version-list');
    const $noMsg = $('#no-versions-msg');
    
    // Calculate total storage
    let totalSize = 0;
    versions.forEach(v => totalSize += v.size || 0);
    $('#version-storage-info').text(`Storage: ${formatBytes(totalSize)}`);
    
    if (versions.length === 0) {
        $noMsg.show();
        $list.find('.version-item').remove();
        return;
    }
    
    $noMsg.hide();
    $list.find('.version-item').remove();
    
    versions.forEach(version => {
        const $item = $(`
            <div class="version-item card mb-2" data-version-id="${version.id}">
                <div class="card-body py-2 px-3">
                    <div class="d-flex justify-content-between align-items-center">
                        <div class="version-info">
                            <div class="d-flex align-items-center">
                                <i class="fas ${version.isManual ? 'fa-save text-primary' : 'fa-clock text-muted'} me-2"></i>
                                <strong>${escapeHtml(version.label)}</strong>
                                <span class="badge bg-light text-dark ms-2">${formatVersionDate(version.timestamp)}</span>
                            </div>
                            <small class="text-muted">
                                ${version.sectionCount} section(s), ${version.elementCount} element(s) • ${formatBytes(version.size)}
                            </small>
                        </div>
                        <div class="version-actions">
                            <button class="btn btn-sm btn-outline-primary restore-version-btn me-1" title="Restore this version">
                                <i class="fas fa-undo"></i>
                            </button>
                            <button class="btn btn-sm btn-outline-danger delete-version-btn" title="Delete this version">
                                <i class="fas fa-trash"></i>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `);
        
        $list.append($item);
    });
}

// Version History Event Handlers
$(document).ready(function() {
    // Update modal when opened
    $('#versionHistoryModal').on('show.bs.modal', function() {
        updateVersionHistoryModal();
    });
    
    // Manual save version
    $('#save-version-btn').on('click', function() {
        saveVersion('Manual Save', true);
        updateVersionHistoryModal();
        showSwalToast('Version saved!', 'success');
    });
    
    // Restore version
    $(document).on('click', '.restore-version-btn', function() {
        const versionId = $(this).closest('.version-item').data('version-id');
        restoreVersion(versionId);
    });
    
    // Delete version
    $(document).on('click', '.delete-version-btn', function() {
        const versionId = $(this).closest('.version-item').data('version-id');
        deleteVersion(versionId);
    });
    
    // Clear all versions
    $('#clear-versions-btn').on('click', clearVersionHistory);
});

// Save version on significant actions (called from auto-save)
const originalPerformAutoSave = typeof performAutoSave === 'function' ? performAutoSave : null;
