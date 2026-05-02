/**
 * Form Builder - Properties Module
 * Handles properties panel, conditions, and validation management
 */

/**
 * Attaches all event handlers for the form builder UI
 * Includes handlers for element clicks, property changes, conditions, and validation
 * @returns {void}
 */
function attachEventHandlers() {
    // Click to add elements
    $('.element-item').on('click', function() {
        const type = $(this).data('type');
        const elementType = $(this).data('element-type') || '';
        createElementInSection(type, elementType, currentSectionId);
    });
    
    // Handle element selection
    $(document).on('click', '.canvas-element', function(e) {
        // Prevent triggering when clicking on buttons
        if (!$(e.target).closest('.element-actions').length && !$(e.target).closest('.nested-element').length) {
            selectElement($(this));
        }
    });
    
    // Handle nested element click in columns (show info message)
    $(document).on('click', '.nested-element', function(e) {
        e.stopPropagation();
        if ($(e.target).closest('.nested-delete-btn').length) return;
        
        const columnLayoutId = $(this).data('column-layout-id');
        const columnIndex = $(this).data('column-index');
        const nestedIndex = $(this).data('nested-index');
        
        // Get the nested element data
        const columnLayout = formElements[columnLayoutId];
        if (columnLayout && columnLayout.columns && columnLayout.columns[columnIndex]) {
            const nestedElement = columnLayout.columns[columnIndex].elements[nestedIndex];
            if (nestedElement) {
                // Highlight the nested element
                $('.nested-element').removeClass('selected');
                $(this).addClass('selected');
                
                // Show properties for the nested element
                loadNestedElementProperties(columnLayoutId, columnIndex, nestedIndex, nestedElement);
            }
        }
    });
    
    // Handle element deletion
    $(document).on('click', '.delete-element', function() {
        const elementId = $(this).closest('.canvas-element').attr('id');
        deleteElement(elementId);
    });
    
    // Handle element duplication
    $(document).on('click', '.duplicate-element', function() {
        const elementId = $(this).closest('.canvas-element').attr('id');
        duplicateElement(elementId);
    });
    
    // Handle element copy
    $(document).on('click', '.copy-element', function() {
        const elementId = $(this).closest('.canvas-element').attr('id');
        copyElement(elementId);
    });
    
    // Handle element move up
    $(document).on('click', '.move-element-up', function() {
        const elementId = $(this).closest('.canvas-element').attr('id');
        moveElementUp(elementId);
    });
    
    // Handle element move down
    $(document).on('click', '.move-element-down', function() {
        const elementId = $(this).closest('.canvas-element').attr('id');
        moveElementDown(elementId);
    });

    // Get JSON button
    $('#get-json').click(function() {
        showJsonOutput();
    });
    
    // Clear canvas button
    $('#clear-canvas').click(function() {
        clearCanvas();
    });
    
    // Load example button
    $('#load-example').click(function() {
        loadExampleForm();
    });
    
    // Preview Form button
    $('#preview-form').click(function() {
        previewForm();
    });
    
    // Copy JSON button
    $('#copy-json').click(function() {
        copyJsonToClipboard();
    });
    
    // Handle property changes
    $(document).on('change', '#element-properties input, #element-properties select, #element-properties textarea', function() {
        if (selectedElement) {
            updateElementProperties();
        }
    });
    
    // Repeater field configuration changes
    $(document).on('change', '.repeater-field-label', function() {
        const fieldIndex = parseInt($(this).data('field-index'));
        updateRepeaterField(fieldIndex, 'label', $(this).val());
    });
    
    $(document).on('change', '.repeater-field-type', function() {
        const fieldIndex = parseInt($(this).data('field-index'));
        updateRepeaterField(fieldIndex, 'type', $(this).val());
        loadElementProperties(); // Reload to show/hide input type
    });
    
    $(document).on('change', '.repeater-field-input-type', function() {
        const fieldIndex = parseInt($(this).data('field-index'));
        updateRepeaterField(fieldIndex, 'inputType', $(this).val());
    });
    
    // Add attribute button
    $(document).on('click', '#add-attribute', function() {
        addCustomAttribute();
    });
    
    // Remove attribute button
    $(document).on('click', '.remove-attribute', function() {
        $(this).closest('.attribute-row').remove();
        updateElementProperties();
    });
    
    // Add option button
    $(document).on('click', '#add-option', function() {
        addOption();
    });
    
    // Process bulk options button
    $(document).on('click', '#process-bulk-options', function() {
        processBulkOptions();
    });
    
    // Remove option button
    $(document).on('click', '.remove-option', function() {
        $(this).closest('.option-item').remove();
        updateElementProperties();
    });
    
    // Add single condition button within a group
    $(document).on('click', '.add-condition', function() {
        const $group = $(this).closest('.condition-group');
        const $rows = $group.find('.condition-rows');
        
        // Create and add the condition
        const $newRow = addConditionRow();
        $rows.append($newRow);
        
        // Clear placeholder if it exists
        $rows.find('.empty-conditions-placeholder').hide();
        
        updateElementConditions();
        updateConditionPreview();
    });
    
    // Add condition group button (for complex logic)
    $(document).on('click', '#add-condition-group', function() {
        const $container = $('#condition-groups-container');
        const groupCount = $container.find('.condition-group').length + 1;
        
        // Create a new condition group
        const $newGroup = $(`
            <div class="condition-group bg-white p-3 border rounded shadow-sm mb-3">
                <div class="condition-group-header d-flex align-items-center mb-3 pb-2 border-bottom">
                    <span class="badge bg-info p-2 me-2">Group ${groupCount}</span>
                    <select class="group-operator form-select form-select-sm" style="width: auto">
                        <option value="AND">AND</option>
                        <option value="OR">OR</option>
                    </select>
                    <button class="btn btn-sm btn-outline-danger ms-auto remove-group">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                
                <div class="condition-rows">
                    <div class="empty-conditions-placeholder text-center p-3 mb-3 rounded bg-light">
                        <i class="fas fa-plus-circle fa-2x mb-2 text-muted"></i>
                        <p class="mb-0 text-muted">No conditions in this group. Add your first condition below.</p>
                    </div>
                </div>
                
                <button class="btn btn-sm btn-outline-primary add-condition">
                    <i class="fas fa-plus me-1"></i> Add Condition
                </button>
            </div>
        `);
        
        $container.append($newGroup);
        
        // Show remove buttons for all groups if more than one exists
        if (groupCount > 1) {
            $('.remove-group').show();
        }
        
        updateElementConditions();
        updateConditionPreview();
    });
    
    // Remove condition group
    $(document).on('click', '.remove-group', function() {
        const $group = $(this).closest('.condition-group');
        $group.remove();
        
        // Rename remaining groups sequentially
        $('#condition-groups-container .condition-group').each(function(index) {
            $(this).find('.condition-group-header .badge').text(`Group ${index + 1}`);
        });
        
        // Hide remove buttons if only one group remains
        if ($('#condition-groups-container .condition-group').length <= 1) {
            $('.remove-group').hide();
        }
        
        updateElementConditions();
        updateConditionPreview();
    });
    
    // Remove condition button
    $(document).on('click', '.remove-condition', function() {
        const $row = $(this).closest('.condition-row');
        const $rows = $row.closest('.condition-rows');
        
        $row.remove();
        
        // Show placeholder if no conditions remain in this group
        if ($rows.find('.condition-row').length === 0) {
            $rows.find('.empty-conditions-placeholder').show();
        }
        
        updateElementConditions();
        updateConditionPreview();
    });
    
    // Toggle conditions
    $(document).on('change', '#enable-conditions', function() {
        if ($(this).is(':checked')) {
            $('#conditions-container').show();
        } else {
            $('#conditions-container').hide();
        }
        updateElementConditions();
        updateConditionPreview();
        
        // Fix: Ensure tabs can still be clicked after enabling conditions
        $('.nav-link[data-bs-toggle="tab"]').off('click.conditions').on('click.conditions', function() {
            if ($(this).attr('id').startsWith('section-')) {
                currentSectionId = $(this).attr('id').replace('section-', '').replace('-tab', '');
            }
        });
    });
    
    // Test condition button - shows real-time preview with sample values
    $(document).on('click', '#test-condition', function() {
        const $livePreview = $('#condition-live-preview');
        
        if ($livePreview.is(':visible')) {
            $livePreview.slideUp(200);
            $(this).html('<i class="fas fa-flask me-1"></i> Test');
        } else {
            // Show the live preview
            $livePreview.slideDown(200);
            $(this).html('<i class="fas fa-times me-1"></i> Close');
            
            // Evaluate conditions with current values
            evaluateConditionsPreview();
        }
    });
    
    // Add change handlers for all condition-related fields to automatically update
    $(document).on('change', '#condition-logic, .group-operator, .condition-element, .condition-operator, .condition-value', function() {
        updateElementConditions();
        updateConditionPreview();
        
        // Update the live preview if it's visible
        if ($('#condition-live-preview').is(':visible')) {
            evaluateConditionsPreview();
        }
    });
    
    // Toggle validation
    $(document).on('change', '#enable-custom-validation', function() {
        if ($(this).is(':checked')) {
            $('#validation-container').show();
        } else {
            $('#validation-container').hide();
        }
        updateElementValidation();
    });
    
    // Preset validation selection
    $(document).on('change', '#validation-preset', function() {
        const preset = $(this).val();
        if (preset && VALIDATION_PRESETS[preset]) {
            $('#validation-pattern').val(VALIDATION_PRESETS[preset].pattern);
            $('#validation-message').val(VALIDATION_PRESETS[preset].message);
        }
        updateElementValidation();
    });
    
    // Validation field changes
    $(document).on('input change', '#validation-pattern, #validation-message, #validation-min-length, #validation-max-length, #validation-live', function() {
        updateElementValidation();
    });
    
    // Data Prefill source toggle
    $(document).on('change', '#prefill-source', function() {
        const source = $(this).val();
        $('#prefill-url-options').toggleClass('d-none', source !== 'url');
        $('#prefill-api-options').toggleClass('d-none', source !== 'api');
        updateElementProperties();
    });
    
    // Data Prefill field changes
    $(document).on('input change', '#prefill-url-param, #prefill-api-url, #prefill-api-field, #prefill-api-method, #prefill-api-headers', function() {
        updateElementProperties();
    });
    
    // Options Source change - toggle between static and API
    $(document).on('change', '#options-source', function() {
        const source = $(this).val();
        if (source === 'api') {
            $('#options-api-config').removeClass('d-none');
            $('#options-static-config').addClass('d-none');
        } else {
            $('#options-api-config').addClass('d-none');
            $('#options-static-config').removeClass('d-none');
        }
        updateElementProperties();
    });
    
    // Options API fields change
    $(document).on('input change', '#options-api-url, #options-api-method, #options-api-data-path, #options-api-value-field, #options-api-label-field, #options-api-headers', function() {
        updateElementProperties();
    });
    
    // Dependent dropdown parent change - refresh properties panel
    $(document).on('change', '#dependent-parent', function() {
        const hasDependentParent = $(this).val();
        const element = formElements[selectedElement];
        
        // Update all existing option items to show/hide parent value field
        $('#options-container .option-item').each(function() {
            const $item = $(this);
            const $valueInput = $item.find('.option-value');
            const $displayInput = $item.find('.option-display');
            const $existingParentInput = $item.find('.option-parent-value');
            
            if (hasDependentParent) {
                // Add parent value field if not exists
                if ($existingParentInput.length === 0) {
                    const index = $valueInput.data('index');
                    const $parentInput = $(`<input type="text" class="form-control form-control-sm option-parent-value" 
                        placeholder="Parent Value" data-index="${index}" value="" title="Show when parent equals this value">`);
                    $item.prepend($parentInput);
                }
                $item.addClass('has-parent');
            } else {
                // Remove parent value field
                $existingParentInput.remove();
                $item.removeClass('has-parent');
            }
        });
        
        // Update the bulk options placeholder text
        const $bulkOptions = $('#bulk-options');
        if (hasDependentParent) {
            $bulkOptions.attr('placeholder', 'parentValue|value|Label\nusa|ny|New York\nusa|ca|California');
            $bulkOptions.next('small').text('Format: parentValue|value|label (one per line)');
        } else {
            $bulkOptions.attr('placeholder', 'value|Label 1\nvalue2|Label 2');
            $bulkOptions.next('small').text('Format: value|label (one per line)');
        }
        
        // Update the API URL placeholder hint
        const $apiUrlHint = $('#options-api-url').next('small');
        if ($apiUrlHint.length) {
            if (hasDependentParent) {
                $apiUrlHint.html('Use <code>{parentValue}</code> placeholder: <code>/api/states?country={parentValue}</code>');
            } else {
                $apiUrlHint.text('URL to fetch options from');
            }
        }
        
        // Save the dependent parent selection
        if (element) {
            element.dependentOn = hasDependentParent || null;
        }
        
        updateElementProperties();
    });
    
    // Test validation button
    $(document).on('click', '#test-validation', function() {
        testValidation();
    });
    
    // Live validation test on input
    $(document).on('input', '#validation-test-input', function() {
        // Auto-test as user types
        testValidation();
    });

    // Add new section button
    $('#add-section').click(function() {
        addNewSection();
    });
    
    // Add new step button - use event delegation
    $(document).on('click', '#add-step-button', function() {
        addNewStep();
    });
    
    // Tab events
    $(document).on('click', '.nav-link[data-bs-toggle="tab"]', function() {
        if ($(this).attr('id').startsWith('section-')) {
            // Get the section id from the tab
            currentSectionId = $(this).attr('id').replace('section-', '').replace('-tab', '');
        }
    });
    
    // Delete section button
    $(document).on('click', '.delete-section', function(e) {
        e.preventDefault();
        e.stopPropagation();
        const sectionId = $(this).data('section-id');
        deleteSection(sectionId);
    });
    
    // Edit section name button
    $(document).on('click', '.edit-section-name', function(e) {
        e.preventDefault();
        e.stopPropagation();
        const sectionId = $(this).data('section-id');
        editSectionName(sectionId);
    });
    
    // Repeater: Add row button
    $(document).on('click', '.repeater-add-row', function(e) {
        e.preventDefault();
        e.stopPropagation();
        const $element = $(this).closest('.canvas-element');
        const elementId = $element.attr('id');
        addRepeaterRow(elementId);
    });
    
    // Repeater: Remove row button
    $(document).on('click', '.repeater-remove-row', function(e) {
        e.preventDefault();
        e.stopPropagation();
        const $element = $(this).closest('.canvas-element');
        const elementId = $element.attr('id');
        const rowIndex = parseInt($(this).data('row-index'));
        removeRepeaterRow(elementId, rowIndex);
    });
    
    // Repeater: Add field button (in properties panel)
    $(document).on('click', '#add-repeater-field', function() {
        addRepeaterField();
    });
    
    // Repeater: Remove field button (in properties panel)
    $(document).on('click', '.remove-repeater-field', function() {
        const fieldIndex = parseInt($(this).data('field-index'));
        removeRepeaterField(fieldIndex);
    });
}

/**
 * Loads the selected element's properties into the properties panel
 * Generates appropriate form fields based on element type
 * @returns {void}
 */
function loadElementProperties() {
    // Show properties panel and hide "no selection" message
    $cache.$noSelection.hide();
    $cache.$elementProperties.show();
    $cache.$noConditionsSelection.hide();
    $cache.$elementConditions.show();
    $cache.$noValidationSelection.hide();
    $cache.$elementValidation.show();
    
    // Get element data
    const element = formElements[selectedElement];
    
    if (!element) return;
    
    // Ensure attributes object exists for elements that need it
    if (!element.attributes) {
        element.attributes = {};
    }
    
    // Generate properties form based on element type
    let propertiesHtml = `
        <div class="mb-3">
            <label class="form-label">Element Label</label>
            <input type="text" id="element-label" class="form-control form-control-sm" value="${element.label || ''}">
        </div>`;
    
    if (element.type === 'input' || element.type === 'textarea' || element.type === 'select' || element.type === 'radio' || element.type === 'checkbox') {
        propertiesHtml += `
            <div class="mb-3 form-check">
                <input type="checkbox" id="element-required" class="form-check-input" ${element.required ? 'checked' : ''}>
                <label class="form-check-label" for="element-required">Required Field</label>
            </div>`;
    }
    
    if (element.type === 'input') {
        propertiesHtml += `
            <div class="mb-3">
                <label class="form-label">Placeholder</label>
                <input type="text" id="element-placeholder" class="form-control form-control-sm" value="${element.attributes.placeholder || ''}">
            </div>`;
        
        // Type-specific properties
        if (element.attributes.type === 'number') {
            propertiesHtml += `
                <div class="mb-3">
                    <label class="form-label">Step</label>
                    <input type="text" id="element-step" class="form-control form-control-sm" value="${element.attributes.step || 'any'}">
                </div>
                <div class="mb-3">
                    <label class="form-label">Min Value</label>
                    <input type="number" id="element-min" class="form-control form-control-sm" value="${element.attributes.min || ''}">
                </div>
                <div class="mb-3">
                    <label class="form-label">Max Value</label>
                    <input type="number" id="element-max" class="form-control form-control-sm" value="${element.attributes.max || ''}">
                </div>`;
        } else if (element.attributes.type === 'date' || element.attributes.type === 'time') {
            propertiesHtml += `
                <div class="mb-3">
                    <label class="form-label">Min Date/Time</label>
                    <input type="${element.attributes.type}" id="element-min" class="form-control form-control-sm" value="${element.attributes.min || ''}">
                </div>
                <div class="mb-3">
                    <label class="form-label">Max Date/Time</label>
                    <input type="${element.attributes.type}" id="element-max" class="form-control form-control-sm" value="${element.attributes.max || ''}">
                </div>`;
        }
    } else if (element.type === 'textarea') {
        propertiesHtml += `
            <div class="mb-3">
                <label class="form-label">Placeholder</label>
                <input type="text" id="element-placeholder" class="form-control form-control-sm" value="${element.attributes.placeholder || ''}">
            </div>
            <div class="mb-3">
                <label class="form-label">Rows</label>
                <input type="number" id="element-rows" class="form-control form-control-sm" value="${element.attributes.rows || '4'}">
            </div>`;
    } else if (element.type === 'select' || element.type === 'radio' || element.type === 'checkbox') {
        // Dependent/Chained dropdown option (only for select)
        if (element.type === 'select') {
            // Get available select elements that can be parent
            const availableParents = [];
            Object.values(formElements).forEach(el => {
                if (el.type === 'select' && el.id !== element.id) {
                    availableParents.push({ id: el.id, label: el.label });
                }
            });
            
            propertiesHtml += `
                <div class="mb-3">
                    <label class="form-label">Dependent On (Chain To)</label>
                    <select id="dependent-parent" class="form-select form-select-sm">
                        <option value="">None (Independent)</option>
                        ${availableParents.map(p => 
                            `<option value="${p.id}" ${element.dependentOn === p.id || element.dependentOn === p.label ? 'selected' : ''}>${p.label}</option>`
                        ).join('')}
                    </select>
                    <small class="text-muted">Options will filter based on parent selection</small>
                </div>`;
        }
        
        // Options Source selector
        propertiesHtml += `
            <div class="mb-3">
                <label class="form-label">Options Source</label>
                <select id="options-source" class="form-select form-select-sm">
                    <option value="static" ${element.optionsSource !== 'api' ? 'selected' : ''}>Static (Manual Entry)</option>
                    <option value="api" ${element.optionsSource === 'api' ? 'selected' : ''}>API Endpoint</option>
                </select>
            </div>`;
        
        // API Options Configuration
        const showApiConfig = element.optionsSource === 'api';
        propertiesHtml += `
            <div id="options-api-config" class="${showApiConfig ? '' : 'd-none'}">
                <div class="card card-body bg-light p-2 mb-3">
                    <div class="mb-2">
                        <label class="form-label small">API Endpoint URL</label>
                        <input type="text" id="options-api-url" class="form-control form-control-sm" 
                            placeholder="https://api.example.com/options" value="${element.optionsApi?.url || ''}">
                        <small class="text-muted">${element.dependentOn 
                            ? 'Use <code>{parentValue}</code> placeholder: <code>/api/states?country={parentValue}</code>' 
                            : 'URL to fetch options from'}</small>
                    </div>
                    <div class="mb-2">
                        <label class="form-label small">HTTP Method</label>
                        <select id="options-api-method" class="form-select form-select-sm">
                            <option value="GET" ${element.optionsApi?.method !== 'POST' ? 'selected' : ''}>GET</option>
                            <option value="POST" ${element.optionsApi?.method === 'POST' ? 'selected' : ''}>POST</option>
                        </select>
                    </div>
                    <div class="mb-2">
                        <label class="form-label small">Response Data Path</label>
                        <input type="text" id="options-api-data-path" class="form-control form-control-sm" 
                            placeholder="data.items or leave empty for root array" value="${element.optionsApi?.dataPath || ''}">
                    </div>
                    <div class="row">
                        <div class="col-6">
                            <label class="form-label small">Value Field</label>
                            <input type="text" id="options-api-value-field" class="form-control form-control-sm" 
                                placeholder="id" value="${element.optionsApi?.valueField || 'id'}">
                        </div>
                        <div class="col-6">
                            <label class="form-label small">Label Field</label>
                            <input type="text" id="options-api-label-field" class="form-control form-control-sm" 
                                placeholder="name" value="${element.optionsApi?.labelField || 'name'}">
                        </div>
                    </div>
                    <div class="mb-2 mt-2">
                        <label class="form-label small">Request Headers (JSON)</label>
                        <textarea id="options-api-headers" class="form-control form-control-sm" rows="2" 
                            placeholder='{"Authorization": "Bearer token"}'>${element.optionsApi?.headers || ''}</textarea>
                    </div>
                    <hr class="my-2">
                    <div class="api-response-example">
                        <label class="form-label small">Expected API Response Format:</label>
                        <pre class="bg-dark text-light p-2 rounded small mb-0" style="font-size: 11px;">${element.dependentOn 
? `// For chained dropdown
// URL: /api/states?country={parentValue}
// When parent="usa" → /api/states?country=usa
{
  "data": [
    {"id": "ny", "name": "New York"},
    {"id": "ca", "name": "California"}
  ]
}`
: `// Simple dropdown options
{
  "data": [
    {"id": "opt1", "name": "Option 1"},
    {"id": "opt2", "name": "Option 2"}
  ]
}`}</pre>
                    </div>
                </div>
            </div>`;
        
        // Static Options list (only show if not using API)
        propertiesHtml += `
            <div id="options-static-config" class="${showApiConfig ? 'd-none' : ''}">
                <label class="form-label">Options</label>
                <div id="options-container">`;
        
        if (element.options && element.options.length) {
            element.options.forEach((option, index) => {
                // Skip the first option for select (placeholder)
                if (element.type === 'select' && index === 0) {
                    propertiesHtml += `
                        <div class="mb-2">
                            <label class="form-label small">Placeholder Text</label>
                            <input type="text" class="form-control form-control-sm option-display" 
                                data-index="${index}" value="${option.displayValue || 'Choose'}">
                        </div>`;
                } else {
                    const showParentValue = element.type === 'select' && element.dependentOn;
                    propertiesHtml += `
                        <div class="option-item ${showParentValue ? 'has-parent' : ''}">
                            ${showParentValue ? `
                            <input type="text" class="form-control form-control-sm option-parent-value" 
                                placeholder="Parent Value" data-index="${index}" value="${option.parentValue || ''}" title="Show when parent equals this value">
                            ` : ''}
                            <input type="text" class="form-control form-control-sm option-value" 
                                placeholder="Value" data-index="${index}" value="${option.value || ''}">
                            <input type="text" class="form-control form-control-sm option-display" 
                                placeholder="Display Text" data-index="${index}" value="${option.displayValue || ''}">
                            <button class="btn btn-sm btn-outline-danger remove-option">
                                <i class="fas fa-times"></i>
                            </button>
                        </div>`;
                }
            });
        }
        
        propertiesHtml += `
                </div>
                <button id="add-option" class="btn btn-sm btn-outline-primary mt-2">
                    <i class="fas fa-plus"></i> Add Option
                </button>
                <div class="bulk-options-input mt-3">
                    <label class="form-label small">Bulk Add Options</label>
                    <textarea id="bulk-options" class="form-control form-control-sm" rows="3" 
                        placeholder="${element.type === 'select' && element.dependentOn 
                            ? 'parentValue|value|Label&#10;usa|ny|New York&#10;usa|ca|California' 
                            : 'value|Label 1&#10;value2|Label 2'}"></textarea>
                    <small class="text-muted">${element.type === 'select' && element.dependentOn 
                        ? 'Format: parentValue|value|label (one per line)' 
                        : 'Format: value|label (one per line)'}</small>
                    <button id="process-bulk-options" class="btn btn-sm btn-outline-secondary mt-2 w-100">Process Bulk Options</button>
                </div>
            </div>
        </div>`;
    } else if (element.type === 'header') {
        propertiesHtml += `
            <div class="mb-3">
                <label class="form-label">Header Content</label>
                <input type="text" id="element-content" class="form-control form-control-sm" value="${element.content || ''}">
            </div>
            <div class="mb-3">
                <label class="form-label">Header Size</label>
                <select id="element-tag" class="form-select form-select-sm">
                    <option value="h1" ${element.tag === 'h1' ? 'selected' : ''}>H1 - Largest</option>
                    <option value="h2" ${element.tag === 'h2' ? 'selected' : ''}>H2 - Large</option>
                    <option value="h3" ${element.tag === 'h3' ? 'selected' : ''}>H3 - Medium</option>
                    <option value="h4" ${element.tag === 'h4' ? 'selected' : ''}>H4 - Small</option>
                    <option value="h5" ${element.tag === 'h5' ? 'selected' : ''}>H5 - Smaller</option>
                    <option value="h6" ${element.tag === 'h6' ? 'selected' : ''}>H6 - Smallest</option>
                </select>
            </div>`;
    } else if (element.type === 'paragraph') {
        propertiesHtml += `
            <div class="mb-3">
                <label class="form-label">Paragraph Content</label>
                <textarea id="element-content" class="form-control form-control-sm" rows="4">${element.content || ''}</textarea>
            </div>`;
    } else if (element.type === 'repeater') {
        propertiesHtml += `
            <div class="mb-3">
                <label class="form-label">Minimum Rows</label>
                <input type="number" id="repeater-min-rows" class="form-control form-control-sm" value="${element.minRows || 1}" min="0" max="20">
            </div>
            <div class="mb-3">
                <label class="form-label">Maximum Rows</label>
                <input type="number" id="repeater-max-rows" class="form-control form-control-sm" value="${element.maxRows || 10}" min="1" max="50">
            </div>
            <div class="mb-3">
                <label class="form-label">Add Button Text</label>
                <input type="text" id="repeater-add-text" class="form-control form-control-sm" value="${element.addButtonText || 'Add Row'}">
            </div>
            <hr>
            <h6 class="mb-3">
                <i class="fas fa-columns me-1"></i> Repeater Fields
            </h6>
            <div id="repeater-fields-container">
                ${(element.fields || []).map((field, idx) => `
                    <div class="repeater-field-config card card-body p-2 mb-2" data-field-index="${idx}">
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <strong class="small">Field ${idx + 1}</strong>
                            <button class="btn btn-sm btn-outline-danger remove-repeater-field" data-field-index="${idx}">
                                <i class="fas fa-times"></i>
                            </button>
                        </div>
                        <div class="mb-2">
                            <label class="form-label small">Label</label>
                            <input type="text" class="form-control form-control-sm repeater-field-label" value="${field.label || ''}" data-field-index="${idx}">
                        </div>
                        <div class="mb-2">
                            <label class="form-label small">Type</label>
                            <select class="form-select form-select-sm repeater-field-type" data-field-index="${idx}">
                                <option value="input" ${field.type === 'input' ? 'selected' : ''}>Text Input</option>
                                <option value="select" ${field.type === 'select' ? 'selected' : ''}>Dropdown</option>
                                <option value="textarea" ${field.type === 'textarea' ? 'selected' : ''}>Text Area</option>
                            </select>
                        </div>
                        ${field.type === 'input' ? `
                        <div class="mb-2">
                            <label class="form-label small">Input Type</label>
                            <select class="form-select form-select-sm repeater-field-input-type" data-field-index="${idx}">
                                <option value="text" ${field.inputType === 'text' ? 'selected' : ''}>Text</option>
                                <option value="number" ${field.inputType === 'number' ? 'selected' : ''}>Number</option>
                                <option value="email" ${field.inputType === 'email' ? 'selected' : ''}>Email</option>
                                <option value="tel" ${field.inputType === 'tel' ? 'selected' : ''}>Phone</option>
                                <option value="date" ${field.inputType === 'date' ? 'selected' : ''}>Date</option>
                            </select>
                        </div>
                        ` : ''}
                    </div>
                `).join('')}
            </div>
            <button id="add-repeater-field" class="btn btn-sm btn-outline-primary w-100">
                <i class="fas fa-plus me-1"></i> Add Field
            </button>`;
    } else if (element.type === 'switch') {
        // Switch/Toggle properties
        propertiesHtml += `
            <div class="mb-3 form-check">
                <input type="checkbox" id="element-checked" class="form-check-input" ${element.checked ? 'checked' : ''}>
                <label class="form-check-label" for="element-checked">Default Checked</label>
            </div>
            <div class="mb-3">
                <label class="form-label">On Label</label>
                <input type="text" id="switch-on-label" class="form-control form-control-sm" value="${element.onLabel || 'On'}">
            </div>
            <div class="mb-3">
                <label class="form-label">Off Label</label>
                <input type="text" id="switch-off-label" class="form-control form-control-sm" value="${element.offLabel || 'Off'}">
            </div>`;
    } else if (element.type === 'autocomplete') {
        // Autocomplete properties
        propertiesHtml += `
            <div class="mb-3">
                <label class="form-label">Placeholder</label>
                <input type="text" id="element-placeholder" class="form-control form-control-sm" value="${element.attributes.placeholder || ''}">
            </div>
            <div class="mb-3">
                <label class="form-label">Minimum Characters</label>
                <input type="number" id="autocomplete-min-chars" class="form-control form-control-sm" value="${element.minChars || 1}" min="0" max="10">
            </div>
            <div class="mb-3">
                <label class="form-label">Suggestions (one per line)</label>
                <textarea id="autocomplete-datalist" class="form-control form-control-sm" rows="4">${(element.datalist || []).join('\n')}</textarea>
            </div>
            <div class="mb-3 form-check">
                <input type="checkbox" id="element-required" class="form-check-input" ${element.required ? 'checked' : ''}>
                <label class="form-check-label" for="element-required">Required Field</label>
            </div>`;
    } else if (element.type === 'button') {
        // Button properties
        propertiesHtml += `
            <div class="mb-3">
                <label class="form-label">Button Text</label>
                <input type="text" id="button-text" class="form-control form-control-sm" value="${element.buttonText || 'Submit'}">
            </div>
            <div class="mb-3">
                <label class="form-label">Button Type</label>
                <select id="button-type" class="form-select form-select-sm">
                    <option value="submit" ${element.buttonType === 'submit' ? 'selected' : ''}>Submit</option>
                    <option value="button" ${element.buttonType === 'button' ? 'selected' : ''}>Button</option>
                    <option value="reset" ${element.buttonType === 'reset' ? 'selected' : ''}>Reset</option>
                </select>
            </div>
            <div class="mb-3">
                <label class="form-label">Button Style</label>
                <select id="button-style" class="form-select form-select-sm">
                    <option value="primary" ${element.buttonStyle === 'primary' ? 'selected' : ''}>Primary</option>
                    <option value="secondary" ${element.buttonStyle === 'secondary' ? 'selected' : ''}>Secondary</option>
                    <option value="success" ${element.buttonStyle === 'success' ? 'selected' : ''}>Success</option>
                    <option value="danger" ${element.buttonStyle === 'danger' ? 'selected' : ''}>Danger</option>
                    <option value="warning" ${element.buttonStyle === 'warning' ? 'selected' : ''}>Warning</option>
                    <option value="info" ${element.buttonStyle === 'info' ? 'selected' : ''}>Info</option>
                    <option value="light" ${element.buttonStyle === 'light' ? 'selected' : ''}>Light</option>
                    <option value="dark" ${element.buttonStyle === 'dark' ? 'selected' : ''}>Dark</option>
                    <option value="outline-primary" ${element.buttonStyle === 'outline-primary' ? 'selected' : ''}>Outline Primary</option>
                    <option value="outline-secondary" ${element.buttonStyle === 'outline-secondary' ? 'selected' : ''}>Outline Secondary</option>
                </select>
            </div>`;
    } else if (element.type === 'hidden') {
        // Hidden field properties
        propertiesHtml += `
            <div class="alert alert-info small">
                <i class="fas fa-info-circle me-1"></i> Hidden fields are not visible to users but store data.
            </div>
            <div class="mb-3">
                <label class="form-label">Default Value</label>
                <input type="text" id="hidden-default-value" class="form-control form-control-sm" value="${element.defaultValue || ''}">
            </div>`;
    } else if (element.type === 'rating') {
        // Rating properties
        propertiesHtml += `
            <div class="mb-3">
                <label class="form-label">Maximum Stars</label>
                <input type="number" id="rating-max-stars" class="form-control form-control-sm" value="${element.maxStars || 5}" min="3" max="10">
            </div>
            <div class="mb-3">
                <label class="form-label">Default Value</label>
                <input type="number" id="rating-default-value" class="form-control form-control-sm" value="${element.defaultValue || 0}" min="0" max="${element.maxStars || 5}">
            </div>
            <div class="mb-3 form-check">
                <input type="checkbox" id="rating-allow-half" class="form-check-input" ${element.allowHalf ? 'checked' : ''}>
                <label class="form-check-label" for="rating-allow-half">Allow Half Stars</label>
            </div>
            <div class="mb-3 form-check">
                <input type="checkbox" id="element-required" class="form-check-input" ${element.required ? 'checked' : ''}>
                <label class="form-check-label" for="element-required">Required Field</label>
            </div>`;
    } else if (element.type === 'signature') {
        // Signature properties
        propertiesHtml += `
            <div class="mb-3">
                <label class="form-label">Pen Color</label>
                <input type="color" id="signature-pen-color" class="form-control form-control-sm form-control-color" value="${element.penColor || '#000000'}">
            </div>
            <div class="mb-3">
                <label class="form-label">Background Color</label>
                <input type="color" id="signature-bg-color" class="form-control form-control-sm form-control-color" value="${element.backgroundColor || '#ffffff'}">
            </div>
            <div class="row mb-3">
                <div class="col-6">
                    <label class="form-label">Width (px)</label>
                    <input type="number" id="signature-width" class="form-control form-control-sm" value="${element.width || 400}" min="200" max="800">
                </div>
                <div class="col-6">
                    <label class="form-label">Height (px)</label>
                    <input type="number" id="signature-height" class="form-control form-control-sm" value="${element.height || 150}" min="100" max="400">
                </div>
            </div>
            <div class="mb-3 form-check">
                <input type="checkbox" id="element-required" class="form-check-input" ${element.required ? 'checked' : ''}>
                <label class="form-check-label" for="element-required">Required Field</label>
            </div>`;
    } else if (element.type === 'divider') {
        // Divider properties
        propertiesHtml += `
            <div class="mb-3">
                <label class="form-label">Line Style</label>
                <select id="divider-style" class="form-select form-select-sm">
                    <option value="solid" ${element.style === 'solid' ? 'selected' : ''}>Solid</option>
                    <option value="dashed" ${element.style === 'dashed' ? 'selected' : ''}>Dashed</option>
                    <option value="dotted" ${element.style === 'dotted' ? 'selected' : ''}>Dotted</option>
                    <option value="double" ${element.style === 'double' ? 'selected' : ''}>Double</option>
                </select>
            </div>
            <div class="mb-3">
                <label class="form-label">Thickness (px)</label>
                <input type="number" id="divider-thickness" class="form-control form-control-sm" value="${element.thickness || 1}" min="1" max="10">
            </div>
            <div class="mb-3">
                <label class="form-label">Color</label>
                <input type="color" id="divider-color" class="form-control form-control-sm form-control-color" value="${element.color || '#dee2e6'}">
            </div>`;
    } else if (element.type === 'columns') {
        // Columns layout properties
        propertiesHtml += `
            <div class="alert alert-info small">
                <i class="fas fa-info-circle me-1"></i> Drag elements into the column drop zones to add content.
            </div>
            <div class="mb-3">
                <label class="form-label">Number of Columns</label>
                <select id="column-count" class="form-select form-select-sm">
                    <option value="2" ${element.columnCount === 2 ? 'selected' : ''}>2 Columns</option>
                    <option value="3" ${element.columnCount === 3 ? 'selected' : ''}>3 Columns</option>
                    <option value="4" ${element.columnCount === 4 ? 'selected' : ''}>4 Columns</option>
                </select>
            </div>`;
    }
    
    // HTML Attributes section - only show for form elements that need attributes
    const elementsWithAttributes = ['input', 'textarea', 'select', 'checkbox', 'radio', 'button', 'hidden', 'switch', 'autocomplete', 'rating', 'signature'];
    
    if (elementsWithAttributes.includes(element.type)) {
        propertiesHtml += `
            <div class="attributes-section">
                <h6>HTML Attributes</h6>
                <div class="mb-2">
                    <label class="form-label small">Name</label>
                    <input type="text" id="attr-name" class="form-control form-control-sm" value="${element.attributes?.name || ''}">
                </div>
                <div class="mb-2">
                    <label class="form-label small">ID</label>
                    <input type="text" id="attr-id" class="form-control form-control-sm" value="${element.attributes?.id || ''}">
                </div>
                <div class="mb-2">
                    <label class="form-label small">CSS Classes</label>
                    <input type="text" id="attr-class" class="form-control form-control-sm" value="${element.attributes?.class || ''}">
                </div>
                <div id="custom-attributes">`;
        
        // Add custom attributes
        if (element.attributes) {
        const standardAttrs = ['name', 'id', 'class', 'type', 'placeholder', 'rows', 'min', 'max', 'step', 'pattern'];
        let customAttrCount = 0;
        
        for (const [key, value] of Object.entries(element.attributes)) {
            if (!standardAttrs.includes(key)) {
                customAttrCount++;
                propertiesHtml += `
                    <div class="attribute-row mb-2 d-flex gap-2 align-items-end">
                        <div class="flex-grow-1">
                            <input type="text" class="form-control form-control-sm attr-key" placeholder="Attribute" value="${key}">
                        </div>
                        <div class="flex-grow-1">
                            <input type="text" class="form-control form-control-sm attr-value" placeholder="Value" value="${value}">
                        </div>
                        <button type="button" class="btn btn-sm btn-outline-danger remove-attribute" title="Remove attribute">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>`;
            }
        }
    }
    
        propertiesHtml += `
                </div>
                <button type="button" id="add-attribute" class="btn btn-sm btn-outline-primary mt-2">
                    <i class="fas fa-plus me-1"></i> Add Custom Attribute
                </button>
            </div>`;
        
        // Data Prefill section
        propertiesHtml += `
            <div class="prefill-section mt-3">
                <h6>Data Prefill</h6>
                <div class="mb-2">
                    <label class="form-label small">Prefill Source</label>
                    <select id="prefill-source" class="form-select form-select-sm">
                        <option value="" ${!element.prefill?.source ? 'selected' : ''}>None</option>
                        <option value="url" ${element.prefill?.source === 'url' ? 'selected' : ''}>URL Parameter</option>
                        <option value="api" ${element.prefill?.source === 'api' ? 'selected' : ''}>API Endpoint</option>
                    </select>
                </div>
                <div id="prefill-url-options" class="${element.prefill?.source === 'url' ? '' : 'd-none'}">
                    <div class="mb-2">
                        <label class="form-label small">URL Parameter Name</label>
                        <input type="text" id="prefill-url-param" class="form-control form-control-sm" 
                            placeholder="e.g., email, name, id" value="${element.prefill?.urlParam || ''}">
                        <small class="text-muted">Parameter from URL: ?${element.prefill?.urlParam || 'param'}=value</small>
                    </div>
                </div>
                <div id="prefill-api-options" class="${element.prefill?.source === 'api' ? '' : 'd-none'}">
                    <div class="mb-2">
                        <label class="form-label small">API Endpoint URL</label>
                        <input type="text" id="prefill-api-url" class="form-control form-control-sm" 
                            placeholder="https://api.example.com/data" value="${element.prefill?.apiUrl || ''}">
                    </div>
                    <div class="mb-2">
                        <label class="form-label small">JSON Field Path</label>
                        <input type="text" id="prefill-api-field" class="form-control form-control-sm" 
                            placeholder="e.g., data.user.email" value="${element.prefill?.apiField || ''}">
                        <small class="text-muted">Dot notation path to extract value</small>
                    </div>
                    <div class="mb-2">
                        <label class="form-label small">HTTP Method</label>
                        <select id="prefill-api-method" class="form-select form-select-sm">
                            <option value="GET" ${element.prefill?.apiMethod !== 'POST' ? 'selected' : ''}>GET</option>
                            <option value="POST" ${element.prefill?.apiMethod === 'POST' ? 'selected' : ''}>POST</option>
                        </select>
                    </div>
                    <div class="mb-2">
                        <label class="form-label small">Request Headers (JSON)</label>
                        <textarea id="prefill-api-headers" class="form-control form-control-sm" rows="2" 
                            placeholder='{"Authorization": "Bearer token"}'>${element.prefill?.apiHeaders || ''}</textarea>
                    </div>
                </div>
            </div>`;
    } // End of elementsWithAttributes check
    
    // Set HTML content
    $cache.$elementProperties.html(propertiesHtml);
    
    // Set up conditions panel
    setupConditionsPanel(element);
    
    // Set up validation panel
    setupValidationPanel(element);
}

/**
 * Loads properties for a nested element within a column layout
 * @param {string} columnLayoutId - The ID of the parent column layout
 * @param {number} columnIndex - The index of the column
 * @param {number} nestedIndex - The index of the nested element
 * @param {Object} nestedElement - The nested element data
 */
function loadNestedElementProperties(columnLayoutId, columnIndex, nestedIndex, nestedElement) {
    // Clear regular element selection
    $('.canvas-element').removeClass('selected').attr('aria-selected', 'false');
    selectedElement = null;
    
    // Show properties panel
    $cache.$noSelection.hide();
    $cache.$elementProperties.show();
    $cache.$noConditionsSelection.show();
    $cache.$elementConditions.hide();
    
    // Build properties HTML for nested element
    let propertiesHtml = `
        <div class="alert alert-info mb-3">
            <i class="fas fa-info-circle me-2"></i>
            <strong>Column Element</strong> - This element is inside a column layout.
        </div>
        <div class="mb-3">
            <label class="form-label">Label</label>
            <input type="text" id="nested-element-label" class="form-control form-control-sm" 
                   value="${nestedElement.label || ''}"
                   data-column-layout-id="${columnLayoutId}"
                   data-column-index="${columnIndex}"
                   data-nested-index="${nestedIndex}">
        </div>
        <div class="mb-3">
            <label class="form-label">Type</label>
            <input type="text" class="form-control form-control-sm" value="${nestedElement.type || 'Unknown'}" readonly disabled>
        </div>`;
    
    // Add type-specific fields
    if (nestedElement.type === 'input') {
        propertiesHtml += `
            <div class="mb-3">
                <label class="form-label">Input Type</label>
                <select id="nested-element-input-type" class="form-select form-select-sm"
                        data-column-layout-id="${columnLayoutId}"
                        data-column-index="${columnIndex}"
                        data-nested-index="${nestedIndex}">
                    <option value="text" ${nestedElement.inputType === 'text' ? 'selected' : ''}>Text</option>
                    <option value="email" ${nestedElement.inputType === 'email' ? 'selected' : ''}>Email</option>
                    <option value="number" ${nestedElement.inputType === 'number' ? 'selected' : ''}>Number</option>
                    <option value="tel" ${nestedElement.inputType === 'tel' ? 'selected' : ''}>Phone</option>
                    <option value="url" ${nestedElement.inputType === 'url' ? 'selected' : ''}>URL</option>
                </select>
            </div>
            <div class="mb-3">
                <label class="form-label">Placeholder</label>
                <input type="text" id="nested-element-placeholder" class="form-control form-control-sm" 
                       value="${nestedElement.placeholder || ''}"
                       data-column-layout-id="${columnLayoutId}"
                       data-column-index="${columnIndex}"
                       data-nested-index="${nestedIndex}">
            </div>`;
    }
    
    propertiesHtml += `
        <div class="form-check mb-3">
            <input type="checkbox" class="form-check-input" id="nested-element-required"
                   ${nestedElement.required ? 'checked' : ''}
                   data-column-layout-id="${columnLayoutId}"
                   data-column-index="${columnIndex}"
                   data-nested-index="${nestedIndex}">
            <label class="form-check-label" for="nested-element-required">Required</label>
        </div>`;
    
    $cache.$elementProperties.html(propertiesHtml);
}

// Handle nested element property changes
$(document).on('change input', '#nested-element-label, #nested-element-input-type, #nested-element-placeholder, #nested-element-required', function() {
    const columnLayoutId = $(this).data('column-layout-id');
    const columnIndex = $(this).data('column-index');
    const nestedIndex = $(this).data('nested-index');
    
    const columnLayout = formElements[columnLayoutId];
    if (!columnLayout || !columnLayout.columns || !columnLayout.columns[columnIndex]) return;
    
    const nestedElement = columnLayout.columns[columnIndex].elements[nestedIndex];
    if (!nestedElement) return;
    
    // Update the property based on which field changed
    const fieldId = $(this).attr('id');
    if (fieldId === 'nested-element-label') {
        nestedElement.label = $(this).val();
    } else if (fieldId === 'nested-element-input-type') {
        nestedElement.inputType = $(this).val();
    } else if (fieldId === 'nested-element-placeholder') {
        nestedElement.placeholder = $(this).val();
    } else if (fieldId === 'nested-element-required') {
        nestedElement.required = $(this).is(':checked');
    }
    
    // Re-render the column content
    if (typeof renderColumnContent === 'function') {
        renderColumnContent(columnLayoutId, columnIndex);
    }
});

/**
 * Sets up the conditions panel with the element's existing conditions
 * @param {Object} element - The element data object
 * @param {Object} [element.conditions] - Conditions configuration
 * @param {boolean} [element.conditions.enabled] - Whether conditions are enabled
 * @param {Array} [element.conditions.groups] - Condition groups
 * @returns {void}
 */
let isRestoringConditions = false;

function setupConditionsPanel(element) {
    const $container = $('#condition-groups-container');

    isRestoringConditions = true;
    $container.empty();

    // Normalize conditions
    if (!element.conditions) {
        element.conditions = {
            enabled: false,
            logic: 'all',
            groups: []
        };
    }

    $('#enable-conditions').prop('checked', element.conditions.enabled);
    $('#conditions-container').toggle(element.conditions.enabled);

    if (!element.conditions.enabled) {
        isRestoringConditions = false;
        return;
    }

    const groups = element.conditions.groups;

    // 🔴 ALWAYS create at least ONE group
    if (!groups || groups.length === 0) {
        $container.append(createConditionGroup(1, 'AND'));
        isRestoringConditions = false;
        return;
    }

    groups.forEach((group, index) => {
        const $group = createConditionGroup(index + 1, group.operator);
        const $rows = $group.find('.condition-rows');

        group.conditions.forEach(condition => {
            $rows.append(addConditionRow(condition));
        });

        if (group.conditions.length > 0) {
            $group.find('.empty-conditions-placeholder').hide();
        }

        $container.append($group);
    });

    isRestoringConditions = false;
}

function createConditionGroup(index, operator = 'AND') {
    const $group = $(`
        <div class="condition-group bg-white p-3 border rounded mb-3">
            <div class="condition-group-header d-flex align-items-center mb-2">
                <span class="badge bg-info me-2">Group ${index}</span>

                <select class="group-operator form-select form-select-sm" style="width:auto">
                    <option value="AND">AND</option>
                    <option value="OR">OR</option>
                </select>

                <button type="button" class="btn btn-sm btn-outline-danger ms-auto remove-group">
                    <i class="fas fa-times"></i>
                </button>
            </div>

            <div class="condition-rows">
                <div class="empty-conditions-placeholder text-muted text-center p-2">
                    No conditions yet
                </div>
            </div>

            <button type="button" class="btn btn-sm btn-outline-primary add-condition mt-2">
                <i class="fas fa-plus"></i> Add Condition
            </button>
        </div>
    `);

    $group.find('.group-operator').val(operator);
    return $group;
}


/**
 * Preset validation patterns for common data types
 * @type {Object.<string, {pattern: string, message: string}>}
 */
const VALIDATION_PRESETS = {
    email: {
        pattern: '^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$',
        message: 'Please enter a valid email address'
    },
    phone: {
        pattern: '^[\\+]?[(]?[0-9]{3}[)]?[-\\s\\.]?[0-9]{3}[-\\s\\.]?[0-9]{4,6}$',
        message: 'Please enter a valid phone number'
    },
    mobile_india: {
        pattern: '^[6-9]\\d{9}$',
        message: 'Please enter a valid 10-digit Indian mobile number'
    },
    url: {
        pattern: '^(https?:\\/\\/)?([\\da-z\\.-]+)\\.([a-z\\.]{2,6})([\\/\\w \\.-]*)*\\/?$',
        message: 'Please enter a valid URL'
    },
    number: {
        pattern: '^-?\\d*\\.?\\d+$',
        message: 'Please enter a valid number'
    },
    alpha: {
        pattern: '^[a-zA-Z]+$',
        message: 'Please enter letters only'
    },
    alphanumeric: {
        pattern: '^[a-zA-Z0-9]+$',
        message: 'Please enter letters and numbers only'
    },
    pincode: {
        pattern: '^[1-9][0-9]{5}$',
        message: 'Please enter a valid 6-digit PIN code'
    },
    aadhar: {
        pattern: '^[2-9]{1}[0-9]{3}\\s?[0-9]{4}\\s?[0-9]{4}$',
        message: 'Please enter a valid 12-digit Aadhar number'
    },
    pan: {
        pattern: '^[A-Z]{5}[0-9]{4}[A-Z]{1}$',
        message: 'Please enter a valid PAN number (e.g., ABCDE1234F)'
    },
    gstin: {
        pattern: '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$',
        message: 'Please enter a valid GSTIN number'
    },
    ifsc: {
        pattern: '^[A-Z]{4}0[A-Z0-9]{6}$',
        message: 'Please enter a valid IFSC code'
    },
    vehicle_india: {
        pattern: '^[A-Z]{2}[0-9]{1,2}[A-Z]{1,2}[0-9]{4}$',
        message: 'Please enter a valid Indian vehicle number'
    },
    creditcard: {
        pattern: '^(?:4[0-9]{12}(?:[0-9]{3})?|5[1-5][0-9]{14}|3[47][0-9]{13}|6(?:011|5[0-9]{2})[0-9]{12})$',
        message: 'Please enter a valid credit card number'
    },
    date: {
        pattern: '^\\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$',
        message: 'Please enter a valid date (YYYY-MM-DD)'
    },
    time: {
        pattern: '^([01]?[0-9]|2[0-3]):[0-5][0-9]$',
        message: 'Please enter a valid time (HH:MM)'
    },
    ip: {
        pattern: '^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$',
        message: 'Please enter a valid IP address'
    }
};

/**
 * Sets up the validation panel with the element's existing validation rules
 * @param {Object} element - The element data object
 * @param {Object} [element.validation] - Validation configuration
 * @param {boolean} [element.validation.enabled] - Whether custom validation is enabled
 * @param {string} [element.validation.pattern] - Regex pattern for validation
 * @param {string} [element.validation.message] - Custom error message
 * @returns {void}
 */
function setupValidationPanel(element) {
    // Set the enable switch based on if validation is enabled
    const validationEnabled = element.validation && element.validation.enabled;
    $('#enable-custom-validation').prop('checked', validationEnabled);
    $('#validation-container').toggle(validationEnabled);
    
    // Set validation values
    if (element.validation) {
        $('#validation-pattern').val(element.validation.pattern || '');
        $('#validation-message').val(element.validation.message || '');
        $('#validation-min-length').val(element.validation.minLength || '');
        $('#validation-max-length').val(element.validation.maxLength || '');
        $('#validation-live').prop('checked', element.validation.liveValidation !== false);
        $('#validation-preset').val(element.validation.preset || '');
    } else {
        // Reset to defaults
        $('#validation-pattern').val('');
        $('#validation-message').val('');
        $('#validation-min-length').val('');
        $('#validation-max-length').val('');
        $('#validation-live').prop('checked', true);
        $('#validation-preset').val('');
    }
}

/**
 * Adds a new condition row to the conditions panel
 * @param {Object|null} [condition=null] - Existing condition data to populate, or null for empty row
 * @param {string} [condition.element] - Target element ID
 * @param {string} [condition.operator] - Comparison operator
 * @param {string} [condition.value] - Value to compare against
 * @returns {jQuery} jQuery object of the created condition row
 */
function addConditionRow(condition = null) {
    // Get available form elements for condition
    const availableElements = getAvailableElementsForCondition();

    // ✅ Unique ID (prevents collision + reset bugs)
    const conditionId = `condition-${crypto.randomUUID()}`;

    const $row = $('<div>')
        .addClass('condition-row border rounded p-2 mb-2')
        .attr('id', conditionId);

    // Element selection dropdown
    const $elementSelect = $('<select>')
        .addClass('form-select form-select-sm condition-element');

    $elementSelect.append(
        $('<option>').val('').text('-- Select Element --')
    );

    const elementIds = new Set(availableElements.map(e => e.id));

	availableElements.forEach(elem => {
		$elementSelect.append(
			$('<option>')
				.val(elem.id)
				.text(elem.label)
		);
	});

	// 🔒 Ensure saved element is preserved
	if (condition?.element && !elementIds.has(condition.element)) {
		const saved = formElements[condition.element];
		if (saved) {
			$elementSelect.append(
				$('<option>')
					.val(saved.id)
					.text(saved.label + ' (previous)')
			);
		}
	}

	$elementSelect.val(condition?.element || '');


    // Operator dropdown
    const operators = [
        { value: "equals", text: "Equals" },
        { value: "not_equals", text: "Not Equals" },
        { value: "contains", text: "Contains" },
        { value: "not_contains", text: "Does Not Contain" },
        { value: "starts_with", text: "Starts With" },
        { value: "ends_with", text: "Ends With" },
        { value: "greater_than", text: "Greater Than" },
        { value: "less_than", text: "Less Than" },
        { value: "is_empty", text: "Is Empty" },
        { value: "is_not_empty", text: "Is Not Empty" },
        { value: "is_checked", text: "Is Checked" },
        { value: "is_not_checked", text: "Is Not Checked" }
    ];

    const $operatorSelect = $('<select>')
        .addClass('form-select form-select-sm condition-operator');

    operators.forEach(op => {
        $operatorSelect.append(
            $('<option>')
                .val(op.value)
                .text(op.text)
                .prop('selected', condition?.operator === op.value)
        );
    });

    // Value input
    const $valueInput = $('<input>')
        .attr('type', 'text')
        .addClass('form-control form-control-sm condition-value')
        .val(condition?.value ?? '');

    // Remove button
    const $deleteBtn = $('<button>')
        .addClass('btn btn-sm btn-outline-danger remove-condition mt-2')
        .html('<i class="fas fa-times"></i> Remove');

    // Assemble row
    $row.append(
        $('<div class="mb-2">').append('<label class="form-label small">Element</label>', $elementSelect),
        $('<div class="mb-2">').append('<label class="form-label small">Operator</label>', $operatorSelect),
        $('<div class="mb-2 value-wrapper">').append('<label class="form-label small">Value</label>', $valueInput),
        $deleteBtn
    );

    // Toggle value input visibility
    const toggleValueInput = () => {
        const op = $operatorSelect.val();
        const noValueOperators = ['is_checked', 'is_not_checked', 'is_empty', 'is_not_empty'];
        if (noValueOperators.includes(op)) {
            $valueInput.closest('.value-wrapper').hide();
        } else {
            $valueInput.closest('.value-wrapper').show();
        }
    };

    $operatorSelect.on('change', function () {
        toggleValueInput();
        updateElementConditions();
    });

    toggleValueInput(); // init state

    return $row; // ✅ caller decides where to append
}

/**
 * Gets elements that can be used as condition sources for the selected element
 * Only returns elements that appear before the current element in the form flow
 * @returns {Array<Object>} Array of element objects that can be used in conditions
 */
function getAvailableElementsForCondition() {
    const elements = [];
    
    // Get current element's section and position
    const currentElement = formElements[selectedElement];
    const currentSectionId = currentElement.section;
    const sections = Object.keys(formSections).map(Number).sort((a, b) => a - b);
    
    // Get all elements from sections before this one and elements before this one in current section
    for (const sectionId of sections) {
        const sectionElements = formSections[sectionId].elements || [];
        
        if (sectionId < currentSectionId) {
            // Include all elements from previous sections
            sectionElements.forEach(elemId => {
                if (formElements[elemId] && isUsableInCondition(formElements[elemId])) {
                    elements.push(formElements[elemId]);
                }
            });
        } else if (sectionId === currentSectionId) {
            // Include only elements that come before current element in same section
            const currentIndex = sectionElements.indexOf(selectedElement);
            
            for (let i = 0; i < currentIndex; i++) {
                const elemId = sectionElements[i];
                if (formElements[elemId] && isUsableInCondition(formElements[elemId])) {
                    elements.push(formElements[elemId]);
                }
            }
            
            break; // Stop after current section
        }
    }
    
    return elements;
}

/**
 * Checks if an element type can be used as a condition source
 * @param {Object} element - The element to check
 * @param {string} element.type - Element type
 * @returns {boolean} True if element can be used in conditions
 */
function isUsableInCondition(element) {
    const usableTypes = ['input', 'select', 'textarea', 'radio', 'checkbox'];
    return usableTypes.includes(element.type);
}

/**
 * Saves changes from the properties panel back to the element data
 * Updates formElements and refreshes the canvas display
 * @returns {void}
 */
function updateElementProperties() {
    if (!selectedElement) return;
    
    // Save the current state for undo
    saveToHistory();
    
    const element = formElements[selectedElement];
    
    // Update basic properties
    element.label = $('#element-label').val();
    element.required = $('#element-required').is(':checked');
    
    // Update type-specific properties
    if (element.type === 'input') {
        element.attributes.placeholder = $('#element-placeholder').val();
        
        if (element.attributes.type === 'number') {
            element.attributes.step = $('#element-step').val();
            element.attributes.min = $('#element-min').val();
            element.attributes.max = $('#element-max').val();
        } else if (element.attributes.type === 'date' || element.attributes.type === 'time') {
            element.attributes.min = $('#element-min').val();
            element.attributes.max = $('#element-max').val();
        }
    } else if (element.type === 'textarea') {
        element.attributes.placeholder = $('#element-placeholder').val();
        element.attributes.rows = $('#element-rows').val();
    } else if (element.type === 'select' || element.type === 'radio' || element.type === 'checkbox') {
        // Update dependent parent for select
        if (element.type === 'select') {
            element.dependentOn = $('#dependent-parent').val() || null;
        }
        
        // Update options source
        element.optionsSource = $('#options-source').val() || 'static';
        
        // Update API options config if using API
        if (element.optionsSource === 'api') {
            element.optionsApi = {
                url: $('#options-api-url').val() || '',
                method: $('#options-api-method').val() || 'GET',
                dataPath: $('#options-api-data-path').val() || '',
                valueField: $('#options-api-value-field').val() || 'id',
                labelField: $('#options-api-label-field').val() || 'name',
                headers: $('#options-api-headers').val() || ''
            };
        }
        
        // Update options
        const options = [];
        
        // For select, get the placeholder option first
        if (element.type === 'select') {
            options.push({
                value: "",
                displayValue: $('.option-display[data-index="0"]').val() || "Choose"
            });
        }
        
        // Get all other options (including parent value for dependent dropdowns)
        $('.option-value').each(function(index) {
            const $item = $(this).closest('.option-item');
            const value = $(this).val();
            const displayValue = $item.find('.option-display').val();
            const parentValue = $item.find('.option-parent-value').val() || '';
            
            const option = {
                value: value,
                displayValue: displayValue
            };
            
            // Add parentValue if this is a dependent dropdown
            if (element.type === 'select' && element.dependentOn && parentValue) {
                option.parentValue = parentValue;
            }
            
            options.push(option);
        });
        
        element.options = options;
    } else if (element.type === 'autocomplete') {
        element.attributes.placeholder = $('#element-placeholder').val();
        element.minChars = parseInt($('#autocomplete-min-chars').val()) || 1;
        // Store as array
        const datalistText = $('#autocomplete-datalist').val() || '';
        element.datalist = datalistText.split('\n').filter(item => item.trim());
    } else if (element.type === 'button') {
        element.buttonText = $('#button-text').val();
        element.buttonType = $('#button-type').val();
        element.buttonStyle = $('#button-style').val();
    } else if (element.type === 'header') {
        element.content = $('#element-content').val();
        element.tag = $('#element-tag').val();
    } else if (element.type === 'paragraph') {
        element.content = $('#element-content').val();
    } else if (element.type === 'repeater') {
        element.minRows = parseInt($('#repeater-min-rows').val()) || 1;
        element.maxRows = parseInt($('#repeater-max-rows').val()) || 10;
        element.addButtonText = $('#repeater-add-text').val() || 'Add Row';
        
        // Ensure min/max are valid
        if (element.minRows > element.maxRows) {
            element.minRows = element.maxRows;
            $('#repeater-min-rows').val(element.minRows);
        }
        
        // Adjust current rows if needed
        while (element.rows.length < element.minRows) {
            element.rows.push({ id: 'row-' + Date.now() + '-' + element.rows.length });
        }
        while (element.rows.length > element.maxRows) {
            element.rows.pop();
        }
    }
    
    // Update HTML attributes
    element.attributes.name = $('#attr-name').val();
    element.attributes.id = $('#attr-id').val();
    element.attributes.class = $('#attr-class').val();
    
    // Get existing custom attribute keys before update
    const standardAttrs = ['name', 'id', 'class', 'type', 'placeholder', 'rows', 'min', 'max', 'step', 'pattern'];
    const existingCustomKeys = new Set(
        Object.keys(element.attributes).filter(key => !standardAttrs.includes(key))
    );
    
    // Remove attributes that are no longer in the UI
    existingCustomKeys.forEach(key => {
        delete element.attributes[key];
    });
    
    // Handle custom attributes from current UI
    $('.attr-key').each(function() {
        const key = $(this).val();
        const value = $(this).closest('.attribute-row').find('.attr-value').val();
        if (key) {
            element.attributes[key] = value;
        }
    });
    
    // Update Data Prefill settings
    const prefillSource = $('#prefill-source').val();
    if (prefillSource) {
        element.prefill = {
            source: prefillSource,
            urlParam: $('#prefill-url-param').val() || '',
            apiUrl: $('#prefill-api-url').val() || '',
            apiField: $('#prefill-api-field').val() || '',
            apiMethod: $('#prefill-api-method').val() || 'GET',
            apiHeaders: $('#prefill-api-headers').val() || ''
        };
    } else {
        element.prefill = null;
    }
    
    // Update the canvas element with new details
    updateCanvasElement(element);
}

/**
 * Updates the element's conditions from the conditions panel
 * Saves condition groups and updates visual indicators
 * @returns {void}
 */
function updateElementConditions() {
    if (isRestoringConditions) return; // 🚫 CRITICAL
    if (!selectedElement) return;

    const element = formElements[selectedElement];

    const conditionsData = {
        enabled: $('#enable-conditions').is(':checked'),
        logic: $('#condition-logic').val() || 'all',
        groups: []
    };

    if (conditionsData.enabled) {
        $('#condition-groups-container .condition-group').each(function () {
            const groupOperator = $(this).find('.group-operator').val() || 'AND';
            const groupConditions = [];

            $(this).find('.condition-row').each(function () {
                const elementId = $(this).find('.condition-element').val();
                if (!elementId) return;

                groupConditions.push({
                    element: elementId,
                    operator: $(this).find('.condition-operator').val(),
                    value: $(this).find('.condition-value').val()
                });
            });

            if (groupConditions.length > 0) {
                conditionsData.groups.push({
                    operator: groupOperator,
                    conditions: groupConditions
                });
            }
        });
    }

    element.conditions = conditionsData;
}

// Update element visibility in canvas based on conditions
function updateElementVisibilityInCanvas() {
    // Loop through all elements and update their visibility
    Object.keys(formElements).forEach(elemId => {
        const element = formElements[elemId];
        if (element.conditions && element.conditions.enabled && element.conditions.groups.length > 0) {
            // This element has conditions, evaluate them
            const $canvasElement = $(`#${elemId}`);
            const isVisible = evaluateElementConditions(element);
            
            // Apply a visual indication of conditional visibility
            if (isVisible) {
                $canvasElement.removeClass('conditional-hidden')
                    .addClass('conditional-visible');
            } else {
                $canvasElement.removeClass('conditional-visible')
                    .addClass('conditional-hidden');
            }
            
            // Add an indicator that this element has conditions
            if (!$canvasElement.find('.conditional-indicator').length) {
                $canvasElement.find('.element-header').append(
                    $('<span class="conditional-indicator ms-2">')
                        .html('<i class="fas fa-code-branch text-primary" title="Has conditions"></i>')
                );
            }
        }
    });
}

// Evaluate if element conditions are met
function evaluateElementConditions(element) {
    if (!element.conditions || !element.conditions.enabled) {
        return true; // No conditions means always visible
    }
    
    const conditionsData = element.conditions;
    if (!conditionsData.groups || conditionsData.groups.length === 0) {
        return true; // No condition groups means always visible
    }
    
    // Get current form values for evaluation
    // In a real implementation, this would get actual user input values
    // For this demo, we'll assume conditions match
    return true;
}

/**
 * Updates the element's validation settings from the validation panel
 * @returns {void}
 */
function updateElementValidation() {
    if (!selectedElement) return;
    
    const element = formElements[selectedElement];
    
    element.validation = {
        enabled: $('#enable-custom-validation').is(':checked'),
        preset: $('#validation-preset').val(),
        pattern: $('#validation-pattern').val(),
        message: $('#validation-message').val(),
        minLength: $('#validation-min-length').val() ? parseInt($('#validation-min-length').val()) : null,
        maxLength: $('#validation-max-length').val() ? parseInt($('#validation-max-length').val()) : null,
        liveValidation: $('#validation-live').is(':checked')
    };
}

/**
 * Validates a value against the current validation rules
 * @param {string} value - The value to validate
 * @param {Object} validation - Validation rules object
 * @returns {{valid: boolean, message: string}} Validation result
 */
function validateValue(value, validation) {
    if (!validation || !validation.enabled) {
        return { valid: true, message: '' };
    }
    
    // Check min length
    if (validation.minLength && value.length < validation.minLength) {
        return { 
            valid: false, 
            message: `Minimum length is ${validation.minLength} characters` 
        };
    }
    
    // Check max length
    if (validation.maxLength && value.length > validation.maxLength) {
        return { 
            valid: false, 
            message: `Maximum length is ${validation.maxLength} characters` 
        };
    }
    
    // Check pattern
    const pattern = validation.pattern;
    if (pattern) {
        try {
            const regex = new RegExp(pattern);
            if (!regex.test(value)) {
                return { 
                    valid: false, 
                    message: validation.message || 'Invalid format' 
                };
            }
        } catch (e) {
            console.error('Invalid regex pattern:', pattern, e);
            return { valid: true, message: '' }; // Don't block on invalid regex
        }
    }
    
    return { valid: true, message: '' };
}

/**
 * Tests the current validation pattern with the test input
 * @returns {void}
 */
function testValidation() {
    const testValue = $('#validation-test-input').val();
    const pattern = $('#validation-pattern').val();
    const customMessage = $('#validation-message').val();
    const minLength = $('#validation-min-length').val();
    const maxLength = $('#validation-max-length').val();
    
    const validation = {
        enabled: true,
        pattern: pattern,
        message: customMessage,
        minLength: minLength ? parseInt(minLength) : null,
        maxLength: maxLength ? parseInt(maxLength) : null
    };
    
    const result = validateValue(testValue, validation);
    const $resultDiv = $('#validation-test-result');
    
    $resultDiv.show();
    
    if (result.valid) {
        $resultDiv
            .removeClass('alert-danger')
            .addClass('alert alert-success')
            .html('<i class="fas fa-check-circle me-2"></i>Valid!');
    } else {
        $resultDiv
            .removeClass('alert-success')
            .addClass('alert alert-danger')
            .html(`<i class="fas fa-times-circle me-2"></i>${result.message}`);
    }
}

/**
 * Adds a new option to a select/radio/checkbox element
 * @returns {void}
 */
function addOption() {
    const optionIndex = $('.option-value').length + 1;
    const $optionItem = $('<div>').addClass('option-item');
    
    // Check if this is a dependent select
    const element = formElements[selectedElement];
    const hasDependentParent = element && element.type === 'select' && $('#dependent-parent').val();
    
    if (hasDependentParent) {
        $optionItem.addClass('has-parent');
        $optionItem.html(`
            <input type="text" class="form-control form-control-sm option-parent-value" 
                placeholder="Parent Value" data-index="${optionIndex}" value="" title="Show when parent equals this value">
            <input type="text" class="form-control form-control-sm option-value" 
                placeholder="Value" data-index="${optionIndex}" value="option${optionIndex}">
            <input type="text" class="form-control form-control-sm option-display" 
                placeholder="Display Text" data-index="${optionIndex}" value="Option ${optionIndex}">
            <button class="btn btn-sm btn-outline-danger remove-option">
                <i class="fas fa-times"></i>
            </button>
        `);
    } else {
        $optionItem.html(`
            <input type="text" class="form-control form-control-sm option-value" 
                placeholder="Value" data-index="${optionIndex}" value="option${optionIndex}">
            <input type="text" class="form-control form-control-sm option-display" 
                placeholder="Display Text" data-index="${optionIndex}" value="Option ${optionIndex}">
            <button class="btn btn-sm btn-outline-danger remove-option">
                <i class="fas fa-times"></i>
            </button>
        `);
    }
    
    $('#options-container').append($optionItem);
    updateElementProperties();
}

/**
 * Processes bulk-entered options from a textarea
 * Format: one option per line, use | to separate value and label
 * @returns {void}
 */
function processBulkOptions() {
    const bulkText = $('#bulk-options').val();
    if (!bulkText.trim()) return;
    
    const lines = bulkText.split('\n');
    
    // Clear existing options except first placeholder for select
    const element = formElements[selectedElement];
    const hasDependentParent = element && element.type === 'select' && $('#dependent-parent').val();
    
    if (element.type === 'select') {
        $('#options-container').find('.option-item').remove();
        element.options = [element.options[0]]; // Keep the first "Choose" option
    } else {
        $('#options-container').empty();
        element.options = [];
    }
    
    // Add each line as an option
    lines.forEach((line, index) => {
        let parentValue = '';
        let value = line.trim();
        let displayValue = line.trim();
        
        // Check if line contains separator
        if (line.includes('|')) {
            const parts = line.split('|');
            if (hasDependentParent && parts.length >= 3) {
                // Format: parentValue|value|label for dependent selects
                parentValue = parts[0].trim();
                value = parts[1].trim();
                displayValue = parts[2].trim();
            } else {
                // Format: value|label for regular options
                value = parts[0].trim();
                displayValue = parts[1] ? parts[1].trim() : value;
            }
        }
        
        if (value) {
            const optionIndex = element.options.length;
            
            // Add to DOM
            const $optionItem = $('<div>').addClass('option-item');
            
            if (hasDependentParent) {
                $optionItem.addClass('has-parent');
                $optionItem.html(`
                    <input type="text" class="form-control form-control-sm option-parent-value" 
                        placeholder="Parent Value" data-index="${optionIndex}" value="${parentValue}" title="Show when parent equals this value">
                    <input type="text" class="form-control form-control-sm option-value" 
                        placeholder="Value" data-index="${optionIndex}" value="${value}">
                    <input type="text" class="form-control form-control-sm option-display" 
                        placeholder="Display Text" data-index="${optionIndex}" value="${displayValue}">
                    <button class="btn btn-sm btn-outline-danger remove-option">
                        <i class="fas fa-times"></i>
                    </button>
                `);
            } else {
                $optionItem.html(`
                    <input type="text" class="form-control form-control-sm option-value" 
                        placeholder="Value" data-index="${optionIndex}" value="${value}">
                    <input type="text" class="form-control form-control-sm option-display" 
                        placeholder="Display Text" data-index="${optionIndex}" value="${displayValue}">
                    <button class="btn btn-sm btn-outline-danger remove-option">
                        <i class="fas fa-times"></i>
                    </button>
                `);
            }
            
            $('#options-container').append($optionItem);
            
            // Add to element options
            const optionData = {
                value: value,
                displayValue: displayValue
            };
            if (hasDependentParent && parentValue) {
                optionData.parentValue = parentValue;
            }
            element.options.push(optionData);
        }
    });
    
    // Clear the bulk input field
    $('#bulk-options').val('');
    
    // Update preview
    updateCanvasElement(element);
}

/**
 * Adds a new custom HTML attribute row to the properties panel
 * @returns {void}
 */
function addCustomAttribute() {
    const $attributeRow = $('<div>').addClass('attribute-row mb-2 d-flex gap-2 align-items-end');
    
    $attributeRow.html(`
        <div class="flex-grow-1">
            <input type="text" class="form-control form-control-sm attr-key" placeholder="Attribute name" autocomplete="off">
        </div>
        <div class="flex-grow-1">
            <input type="text" class="form-control form-control-sm attr-value" placeholder="Attribute value" autocomplete="off">
        </div>
        <button type="button" class="btn btn-sm btn-outline-danger remove-attribute" title="Remove attribute">
            <i class="fas fa-trash"></i>
        </button>
    `);
    
    $('#custom-attributes').append($attributeRow);
    
    // Focus on the key input for better UX
    $attributeRow.find('.attr-key').focus();
}

/**
 * Updates the visual preview of conditions in the conditions panel
 * Shows a formatted summary of all condition groups and their logic
 * @returns {void}
 */
function updateConditionPreview() {
    // Check if conditions are enabled
    if (!$('#enable-conditions').is(':checked')) {
        $('#condition-preview').html('<span class="text-muted">Conditions are disabled</span>');
        return;
    }
    
    // Get all condition groups
    const groups = [];
    $('#condition-groups-container .condition-group').each(function() {
        const groupOperator = $(this).find('.group-operator').val() || 'AND';
        const conditions = [];
        
        $(this).find('.condition-row').each(function() {
            const elementSelect = $(this).find('.condition-element');
            const elementId = elementSelect.val();
            
            if (!elementId) {
                return; // Skip incomplete conditions
            }
            
            const elementText = elementSelect.find('option:selected').text();
            const operatorSelect = $(this).find('.condition-operator');
            const operator = operatorSelect.val();
            const operatorText = operatorSelect.find('option:selected').text();
            const value = $(this).find('.condition-value').val() || '';
            
            conditions.push({
                element: elementId,
                elementLabel: elementText,
                operator: operator,
                operatorLabel: operatorText,
                value: value
            });
        });
        
        if (conditions.length > 0) {
            groups.push({
                operator: groupOperator,
                conditions: conditions
            });
        }
    });
    
    if (groups.length === 0) {
        $('#condition-preview').html('<span class="text-muted">No conditions defined yet</span>');
        return;
    }
    
    // Get the main condition logic (AND/OR between groups)
    const mainLogic = $('#condition-logic').val() || 'all';
    const mainLogicText = mainLogic === 'all' ? 'ALL' : 'ANY';
    
    // Build fancy preview HTML with proper formatting
    let previewHTML = `<div class="condition-preview-logic mb-2">
        <span class="badge bg-primary">${mainLogicText}</span> of the following groups must be true:
    </div>`;
    
    previewHTML += '<div class="condition-groups-preview">';
    
    groups.forEach((group, groupIndex) => {
        previewHTML += `<div class="condition-group-preview mb-2 p-2 border rounded">
            <div class="group-preview-header d-flex mb-1">
                <span class="badge bg-info me-2">Group ${groupIndex + 1}</span>
                <span class="badge ${group.operator === 'AND' ? 'bg-primary' : 'bg-warning'}">${group.operator}</span>
            </div>
            <ul class="mb-0 mt-1 ps-3 small">`;
        
        group.conditions.forEach(condition => {
            // Format the condition nicely
            let formattedValue = '';
            
            if (condition.operator === 'is_checked' || condition.operator === 'is_not_checked') {
                formattedValue = '';
            } else {
                formattedValue = `<span class="text-primary">"${condition.value}"</span>`;
            }
            
            previewHTML += `<li class="mb-1">
                <code><span class="text-success">${condition.elementLabel}</span> 
                <span class="text-danger">${condition.operatorLabel}</span> 
                ${formattedValue}</code>
            </li>`;
        });
        
        previewHTML += `</ul></div>`;
    });
    
    previewHTML += '</div>';
    
    // Add a visual representation of the flow logic
    previewHTML += `<div class="flow-logic-preview mt-3 small">
        <div class="d-flex align-items-center text-muted">
            <i class="fas fa-info-circle me-1"></i> 
            This condition will display the element only when ${mainLogicText.toLowerCase()} 
            of the condition groups are satisfied.
        </div>
    </div>`;
    
    $('#condition-preview').html(previewHTML);
}

/**
 * Evaluates conditions with test values and shows real-time results
 * Used for testing condition logic before preview
 * @returns {void}
 */
function evaluateConditionsPreview() {
    // Check if conditions are enabled
    if (!$('#enable-conditions').is(':checked')) {
        $('#preview-result-badge').removeClass('bg-success bg-danger').addClass('bg-secondary').text('Disabled');
        $('#condition-evaluation-result').html('<div class="text-muted">Conditions are disabled for this element.</div>');
        return;
    }
    
    // Get all condition groups
    const groups = [];
    $('#condition-groups-container .condition-group').each(function() {
        const groupOperator = $(this).find('.group-operator').val() || 'AND';
        const conditions = [];
        
        $(this).find('.condition-row').each(function() {
            const elementId = $(this).find('.condition-element').val();
            if (elementId) {
                conditions.push({
                    element: elementId,
                    elementLabel: $(this).find('.condition-element option:selected').text(),
                    operator: $(this).find('.condition-operator').val(),
                    value: $(this).find('.condition-value').val() || ''
                });
            }
        });
        
        if (conditions.length > 0) {
            groups.push({
                operator: groupOperator,
                conditions: conditions
            });
        }
    });
    
    if (groups.length === 0) {
        $('#preview-result-badge').removeClass('bg-success bg-danger').addClass('bg-secondary').text('No conditions');
        $('#condition-evaluation-result').html('<div class="text-muted">No conditions defined to evaluate.</div>');
        return;
    }
    
    // Generate sample test values for evaluation
    const testValues = {};
    let resultHTML = '<div class="test-values mb-3">';
    resultHTML += '<h6 class="mb-2">Test Values:</h6>';
    resultHTML += '<div class="row g-2">';
    
    // Collect all unique elements used in conditions
    const usedElements = new Set();
    groups.forEach(group => {
        group.conditions.forEach(condition => {
            usedElements.add(condition.element);
        });
    });
    
    // Generate test inputs for each element
    usedElements.forEach(elementId => {
        const sourceElement = formElements[elementId];
        if (sourceElement) {
            // Generate a sample test value
            let testValue = '';
            
            if (sourceElement.type === 'checkbox') {
                testValue = Math.random() > 0.5 ? 'true' : 'false';
            } else if (sourceElement.type === 'input' && sourceElement.attributes && sourceElement.attributes.type === 'number') {
                testValue = Math.floor(Math.random() * 100).toString();
            } else {
                testValue = 'test value';
            }
            
            testValues[elementId] = testValue;
            
            resultHTML += `<div class="col-md-6 mb-2">
                <div class="input-group input-group-sm">
                    <span class="input-group-text">${sourceElement.label}</span>
                    <input type="text" class="form-control test-value-input" 
                        data-element-id="${elementId}" value="${testValue}">
                </div>
            </div>`;
        }
    });
    
    resultHTML += '</div></div>';
    
    // Evaluate each group with the test values
    const mainLogic = $('#condition-logic').val() || 'all';
    let groupResults = [];
    
    resultHTML += '<div class="evaluation-results">';
    resultHTML += '<h6 class="mb-2">Evaluation Results:</h6>';
    
    groups.forEach((group, groupIndex) => {
        resultHTML += `<div class="group-result p-2 border rounded mb-2">
            <div class="group-header mb-2 pb-1 border-bottom d-flex align-items-center">
                <span class="badge bg-info me-2">Group ${groupIndex + 1}</span>
                <span class="badge ${group.operator === 'AND' ? 'bg-primary' : 'bg-warning'}">${group.operator}</span>
            </div>
            <ul class="mb-2 ps-3 small">`;
        
        let conditionResults = [];
        
        group.conditions.forEach(condition => {
            const testValue = testValues[condition.element];
            const result = evaluateCondition(condition, testValue);
            conditionResults.push(result);
            
            resultHTML += `<li class="mb-1 ${result ? 'text-success' : 'text-danger'}">
                <i class="fas ${result ? 'fa-check-circle' : 'fa-times-circle'} me-1"></i>
                <code>${condition.elementLabel} ${getOperatorLabel(condition.operator)} "${condition.value}"</code>
                <span class="ms-1 badge ${result ? 'bg-success' : 'bg-danger'}">${result ? 'PASS' : 'FAIL'}</span>
            </li>`;
        });
        
        // Determine group result based on group operator
        const groupResult = group.operator === 'AND'
            ? conditionResults.every(r => r)
            : conditionResults.some(r => r);
        
        groupResults.push(groupResult);
        
        resultHTML += `</ul>
            <div class="group-result-summary p-1 rounded ${groupResult ? 'bg-success' : 'bg-danger'} bg-opacity-10">
                <i class="fas ${groupResult ? 'fa-check-circle' : 'fa-times-circle'} me-1"></i>
                Group result: <span class="fw-bold">${groupResult ? 'TRUE' : 'FALSE'}</span>
            </div>
        </div>`;
    });
    
    // Determine final result based on main logic
    const finalResult = mainLogic === 'all'
        ? groupResults.every(r => r)
        : groupResults.some(r => r);
    
    // Show the final result
    resultHTML += `<div class="final-result mt-3 p-3 rounded ${finalResult ? 'bg-success' : 'bg-danger'} bg-opacity-10">
        <div class="d-flex align-items-center">
            <i class="fas ${finalResult ? 'fa-check-circle' : 'fa-times-circle'} me-2 ${finalResult ? 'text-success' : 'text-danger'} fa-lg"></i>
            <div>
                <div class="fw-bold mb-1">Final Result: ${finalResult ? 'CONDITIONS MET' : 'CONDITIONS NOT MET'}</div>
                <div class="small">This element will be <span class="fw-bold">${finalResult ? 'SHOWN' : 'HIDDEN'}</span> based on current test values.</div>
            </div>
        </div>
    </div>`;
    
    resultHTML += '</div>';
    
    // Add event listener for test value inputs to update results in real-time
    $('#condition-evaluation-result').html(resultHTML);
    
    $('#preview-result-badge')
        .removeClass('bg-secondary')
        .addClass(finalResult ? 'bg-success' : 'bg-danger')
        .text(finalResult ? 'Conditions Met' : 'Conditions Not Met');
    
    // Add event listeners for real-time updates when test values change
    $('.test-value-input').off('input').on('input', function() {
        const elementId = $(this).data('element-id');
        testValues[elementId] = $(this).val();
        updateTestResults(testValues);
    });
}

/**
 * Gets the human-readable label for a condition operator
 * @param {string} operator - The operator key (equals, not_equals, contains, etc.)
 * @returns {string} Human-readable operator description
 */
function getOperatorLabel(operator) {
    switch (operator) {
        case 'equals': return 'equals';
        case 'not_equals': return 'does not equal';
        case 'contains': return 'contains';
        case 'not_contains': return 'does not contain';
        case 'starts_with': return 'starts with';
        case 'ends_with': return 'ends with';
        case 'greater_than': return 'is greater than';
        case 'less_than': return 'is less than';
        case 'is_checked': return 'is checked';
        case 'is_not_checked': return 'is not checked';
        case 'is_empty': return 'is empty';
        case 'is_not_empty': return 'is not empty';
        default: return operator;
    }
}

/**
 * Evaluates a single condition against a test value
 * @param {Object} condition - The condition to evaluate
 * @param {string} condition.operator - Comparison operator
 * @param {string} condition.value - Expected value
 * @param {string} testValue - The value to test against
 * @returns {boolean} True if condition is met
 */
function evaluateCondition(condition, testValue) {
    switch (condition.operator) {
        case 'equals':
            return testValue === condition.value;
        case 'not_equals':
            return testValue !== condition.value;
        case 'contains':
            return testValue.includes(condition.value);
        case 'not_contains':
            return !testValue.includes(condition.value);
        case 'starts_with':
            return testValue.startsWith(condition.value);
        case 'ends_with':
            return testValue.endsWith(condition.value);
        case 'greater_than':
            return parseFloat(testValue) > parseFloat(condition.value);
        case 'less_than':
            return parseFloat(testValue) < parseFloat(condition.value);
        case 'is_checked':
            return testValue === 'true';
        case 'is_not_checked':
            return testValue !== 'true';
        case 'is_empty':
            return !testValue || testValue.trim() === '';
        case 'is_not_empty':
            return testValue && testValue.trim() !== '';
        default:
            return false;
    }
}

/**
 * Updates test results when test input values change
 * @param {Object} testValues - Map of element IDs to test values
 * @returns {void}
 */
function updateTestResults(testValues) {
    // For simplicity in this implementation, we'll just call the full evaluation function
    evaluateConditionsPreview();
}

// ============================================
// CUSTOM CSS PER ELEMENT
// ============================================

/**
 * Loads custom styling values for selected element
 * @param {string} elementId - The element ID
 */
function loadElementStyling(elementId) {
    const element = formElements[elementId];
    if (!element) return;
    
    const styling = element.customStyling || {};
    
    $('#element-custom-class').val(styling.classes || '');
    $('#element-custom-css').val(styling.inlineCSS || '');
    $('#element-width').val(styling.width || '');
    $('#element-margin').val(styling.margin || '');
}

/**
 * Saves custom styling for the selected element
 */
function saveElementStyling() {
    if (!selectedElement || !formElements[selectedElement]) return;
    
    const styling = {
        classes: $('#element-custom-class').val().trim(),
        inlineCSS: $('#element-custom-css').val().trim(),
        width: $('#element-width').val(),
        margin: $('#element-margin').val()
    };
    
    formElements[selectedElement].customStyling = styling;
    
    // Apply styling to the element in the canvas
    applyElementStyling(selectedElement);
}

/**
 * Applies custom styling to an element in the canvas
 * @param {string} elementId - The element ID
 */
function applyElementStyling(elementId) {
    const element = formElements[elementId];
    if (!element || !element.customStyling) return;
    
    const $elem = $(`#${elementId}`);
    const styling = element.customStyling;
    
    // Remove previous custom classes (keep framework classes)
    const currentClasses = $elem.attr('class').split(' ').filter(c => 
        c.startsWith('canvas-element') || 
        c.startsWith('form-element') || 
        c.startsWith('element-') ||
        c.startsWith('ui-') ||
        c.startsWith('bulk-') ||
        c.startsWith('search-')
    );
    $elem.attr('class', currentClasses.join(' '));
    
    // Add custom classes
    if (styling.classes) {
        $elem.addClass(styling.classes);
    }
    
    // Build style string
    let styleStr = '';
    
    if (styling.width) {
        styleStr += `width: ${styling.width}; `;
    }
    
    if (styling.margin) {
        styleStr += `margin-bottom: ${styling.margin}; `;
    }
    
    if (styling.inlineCSS) {
        styleStr += styling.inlineCSS;
    }
    
    // Apply or remove style attribute
    if (styleStr) {
        $elem.attr('style', styleStr);
    } else {
        $elem.removeAttr('style');
    }
}

// Custom styling event handlers
$(document).ready(function() {
    // Debounced save for styling inputs
    let stylingTimeout;
    
    $('#element-custom-class, #element-custom-css').on('input', function() {
        clearTimeout(stylingTimeout);
        stylingTimeout = setTimeout(() => {
            saveElementStyling();
        }, 300);
    });
    
    $('#element-width, #element-margin').on('change', function() {
        saveElementStyling();
    });
    
    // Load styling when element is selected (extend existing selectElement function)
    const originalSelectElement = typeof selectElement === 'function' ? selectElement : null;
    
    // Hook into element selection to load styling
    $(document).on('click', '.canvas-element, .form-element', function() {
        const elementId = $(this).attr('id');
        if (elementId) {
            setTimeout(() => loadElementStyling(elementId), 100);
        }
    });
});
