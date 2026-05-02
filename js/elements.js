/**
 * Form Builder - Elements Module
 * Handles element creation, manipulation, and preview generation
 */

/**
 * Creates a new form element and inserts it at a specific position within a section
 * @param {string} type - Element type (input, textarea, select, checkbox, radio, header, paragraph, divider)
 * @param {string} elementType - Subtype for input elements (text, email, number, date, tel, etc.)
 * @param {number|string} sectionId - The ID of the section to add the element to
 * @param {jQuery|null} $insertBefore - jQuery element to insert before, or null to append
 * @returns {void}
 */
function createElementInSectionAtPosition(type, elementType, sectionId, $insertBefore) {
    try {
        // Validate inputs
        if (!type) {
            console.error('createElementInSectionAtPosition: type is required');
            showToast('Error: Element type is required', 'error');
            return;
        }
        
        if (!sectionId || !formSections[sectionId]) {
            console.error('createElementInSectionAtPosition: invalid sectionId', sectionId);
            showToast('Error: Invalid section', 'error');
            return;
        }
        
        // Save the current state for undo
        saveToHistory();
        
        // Find the section container
        const $section = $(`.form-section[data-section-id="${sectionId}"]`);
        
        if ($section.length === 0) {
            console.error('Section element not found:', sectionId);
            showToast('Error: Section not found in DOM', 'error');
            return;
        }
        
        // Remove placeholder if it exists in this section
        $section.find('.canvas-placeholder, .section-empty-placeholder').remove();
        
        const elementId = `element-${elementCounter++}`;
        const elementLabel = getDefaultLabelByType(type);
    
    let newElement = {
        id: elementId,
        label: elementLabel,
        value: "",
        type: type,
        section: sectionId,
        required: false,
        conditions: {
            enabled: false,
            logic: 'all',
            groups: []
        },
        validation: {
            enabled: false,
            pattern: "",
            message: ""
        },
        attributes: {
            name: `q${elementCounter - 1}`,
            id: `field-${elementCounter - 1}`,
            class: type === 'select' ? 'form-select' : 'form-control'
        }
    };
    
    // Add type-specific attributes
    if (type === 'input') {
        newElement.attributes.type = elementType || 'text';
        newElement.attributes.placeholder = "";
        
        // Add specific attributes based on input type
        if (elementType === 'number') {
            newElement.attributes.step = "any";
            newElement.attributes.min = "";
            newElement.attributes.max = "";
        } else if (elementType === 'date') {
            newElement.attributes.min = "";
            newElement.attributes.max = "";
        } else if (elementType === 'tel') {
            newElement.attributes.pattern = "[0-9]{3}-[0-9]{3}-[0-9]{4}";
            newElement.attributes.placeholder = "123-456-7890";
        }
    }
    
    if (type === 'textarea') {
        newElement.attributes.placeholder = "";
        newElement.attributes.rows = "4";
    }
    
    if (type === 'select' || type === 'radio' || type === 'checkbox') {
        newElement.options = [
            { value: "", displayValue: "Choose" },
            { value: "option1", displayValue: "Option 1" }
        ];
    }
    
    if (type === 'header') {
        newElement.tag = 'h3';
        newElement.content = 'Section Header';
    }
    
    if (type === 'paragraph') {
        newElement.content = 'Add your paragraph text here.';
    }
    
    // Handle switch/toggle element
    if (type === 'switch') {
        newElement.label = 'Toggle Switch';
        newElement.checked = false;
        newElement.onLabel = 'On';
        newElement.offLabel = 'Off';
        newElement.attributes.type = 'checkbox';
        newElement.attributes.role = 'switch';
    }
    
    // Handle autocomplete element
    if (type === 'autocomplete') {
        newElement.label = 'Autocomplete Field';
        newElement.attributes.placeholder = 'Start typing...';
        newElement.attributes.autocomplete = 'off';
        newElement.datalist = ['Option 1', 'Option 2', 'Option 3'];
        newElement.minChars = 1;
    }
    
    // Handle button element
    if (type === 'button') {
        newElement.label = 'Submit Button';
        newElement.buttonText = 'Submit';
        newElement.buttonType = 'submit';
        newElement.buttonStyle = 'primary';
        newElement.attributes.type = 'submit';
        newElement.attributes.class = 'btn btn-primary';
    }
    
    // Handle hidden field
    if (type === 'hidden') {
        newElement.label = 'Hidden Field';
        newElement.defaultValue = '';
        newElement.attributes.type = 'hidden';
    }
    
    // Handle rating element
    if (type === 'rating') {
        newElement.label = 'Rating';
        newElement.maxStars = 5;
        newElement.defaultValue = 0;
        newElement.allowHalf = false;
    }
    
    // Handle signature element
    if (type === 'signature') {
        newElement.label = 'Signature';
        newElement.penColor = '#000000';
        newElement.backgroundColor = '#ffffff';
        newElement.width = 400;
        newElement.height = 150;
    }
    
    // Handle divider element
    if (type === 'divider') {
        newElement.label = 'Divider';
        newElement.style = 'solid';
        newElement.thickness = 1;
        newElement.color = '#dee2e6';
    }
    
    // Handle column layout
    if (type === 'columns') {
        let colCount = 2;
        if (elementType === 'three-col') colCount = 3;
        else if (elementType === 'four-col') colCount = 4;
        
        newElement.columnCount = colCount;
        newElement.label = `${newElement.columnCount} Column Layout`;
        newElement.columns = [];
        for (let i = 0; i < newElement.columnCount; i++) {
            newElement.columns.push({ elements: [] });
        }
    }
    
    // Handle repeater field
    if (type === 'repeater') {
        newElement.label = 'Repeater Field';
        newElement.minRows = 1;
        newElement.maxRows = 10;
        newElement.addButtonText = 'Add Row';
        newElement.removeButtonText = 'Remove';
        newElement.fields = [
            { 
                id: 'field-1', 
                type: 'input', 
                label: 'Field 1', 
                inputType: 'text',
                placeholder: ''
            }
        ];
        newElement.rows = [{ id: 'row-1' }]; // Initial row
    }
    
    // Handle tabbed content
    if (type === 'tabbed-content') {
        newElement.label = 'Tabbed Content';
        newElement.tabs = [
            { id: 'tab-1', title: 'Tab 1', elements: [] },
            { id: 'tab-2', title: 'Tab 2', elements: [] }
        ];
        newElement.activeTab = 0;
    }
    
    // Handle accordion
    if (type === 'accordion') {
        newElement.label = 'Accordion';
        newElement.panels = [
            { id: 'panel-1', title: 'Section 1', content: '', expanded: true },
            { id: 'panel-2', title: 'Section 2', content: '', expanded: false }
        ];
        newElement.allowMultiple = false;
    }
    
    // Store the element in our collection
    formElements[elementId] = newElement;
    
    // Add to section elements array
    if (!formSections[sectionId].elements) {
        formSections[sectionId].elements = [];
    }
    
    // Create DOM element
    const $element = createCanvasElement(newElement);
    
    // Insert at the specified position or append if no position
    if ($insertBefore && $insertBefore.length > 0) {
        $element.insertBefore($insertBefore);
        
        // Update the elements array to reflect the new order
        const insertBeforeId = $insertBefore.attr('id');
        const insertIndex = formSections[sectionId].elements.indexOf(insertBeforeId);
        if (insertIndex !== -1) {
            formSections[sectionId].elements.splice(insertIndex, 0, elementId);
        } else {
            formSections[sectionId].elements.push(elementId);
        }
    } else {
        $section.append($element);
        formSections[sectionId].elements.push(elementId);
    }
    
    // Re-initialize sorting after adding new elements
    enableSectionSorting();
    
    // Initialize column drop zones if this is a columns element
    if (type === 'columns') {
        initializeColumnDropZones();
    }
    
    // Select the new element
    selectElement($element);
    
    // Announce to screen readers
    announceToScreenReader(`${elementLabel} element added`);
    
    } catch (error) {
        console.error('Error creating element:', error);
        showToast('Error creating element: ' + error.message, 'error');
    }
}

/**
 * Creates a new form element and appends it to a section
 * Simplified wrapper for createElementInSectionAtPosition
 * @param {string} type - Element type (input, textarea, select, etc.)
 * @param {string} elementType - Subtype for input elements
 * @param {number|string} sectionId - The ID of the section to add the element to
 * @returns {void}
 */
function createElementInSection(type, elementType, sectionId) {
    createElementInSectionAtPosition(type, elementType, sectionId, null);
}

/**
 * Creates the DOM structure for a canvas element (form builder representation)
 * @param {Object} element - The element data object
 * @param {string} element.id - Unique element identifier
 * @param {string} element.label - Display label for the element
 * @param {string} element.type - Element type
 * @returns {jQuery} jQuery object containing the canvas element DOM structure
 */
function createCanvasElement(element) {
    const $element = $('<div>')
        .addClass('canvas-element')
        .attr({
            'id': element.id,
            'role': 'listitem',
            'tabindex': '0',
            'aria-label': `${element.label} - ${getElementTypeDisplay(element)}. Press Enter to edit, Delete to remove.`,
            'aria-selected': 'false'
        });
    
    // Get element icon based on type
    const elementIcon = getElementIcon(element.type, element.attributes?.type);
    
    // Modern header with icon and info
    const $elementHeader = $('<div>').addClass('element-header');
    
    const $headerLeft = $('<div>').addClass('element-header-left');
    
    const $dragHandle = $('<div>')
        .addClass('element-drag-handle')
        .html('<i class="fas fa-grip-vertical"></i>')
        .attr('title', 'Drag to reorder');
    
    const $typeIcon = $('<div>')
        .addClass('element-type-icon')
        .html(`<i class="${elementIcon}"></i>`);
    
    const $headerInfo = $('<div>').addClass('element-header-info');
    const $label = $('<span>').addClass('element-label').text(element.label);
    const $typeBadge = $('<span>').addClass('element-type-badge').text(getElementTypeDisplay(element));
    $headerInfo.append($label, $typeBadge);
    
    $headerLeft.append($dragHandle, $typeIcon, $headerInfo);
    
    // Compact action buttons
    const $elementActions = $('<div>')
        .addClass('element-actions')
        .attr('role', 'toolbar')
        .attr('aria-label', 'Element actions');
    
    const $moveUpBtn = $('<button>')
        .addClass('move-element-up btn-action')
        .html('<i class="fas fa-chevron-up"></i>')
        .attr({ 'title': 'Move Up', 'type': 'button' });
    
    const $moveDownBtn = $('<button>')
        .addClass('move-element-down btn-action')
        .html('<i class="fas fa-chevron-down"></i>')
        .attr({ 'title': 'Move Down', 'type': 'button' });
    
    const $duplicateBtn = $('<button>')
        .addClass('duplicate-element btn-action')
        .html('<i class="fas fa-clone"></i>')
        .attr({ 'title': 'Duplicate', 'type': 'button' });
    
    const $lockBtn = $('<button>')
        .addClass('lock-element btn-action')
        .html('<i class="fas fa-lock-open"></i>')
        .attr({ 'title': 'Lock Element', 'type': 'button' });
    
    if (element.locked) {
        $lockBtn.html('<i class="fas fa-lock"></i>')
            .attr('title', 'Unlock Element')
            .addClass('locked');
        $element.addClass('element-locked');
    }
    
    const $deleteBtn = $('<button>')
        .addClass('delete-element btn-action btn-action-danger')
        .html('<i class="fas fa-trash-alt"></i>')
        .attr({ 'title': 'Delete', 'type': 'button' });
    
    $elementActions.append($moveUpBtn, $moveDownBtn, $duplicateBtn, $lockBtn, $deleteBtn);
    
    $elementHeader.append($headerLeft, $elementActions);
    
    // Preview area
    const $elementPreview = $('<div>').addClass('form-element-preview');
    $elementPreview.append(generateElementPreview(element));
    
    // Required indicator
    if (element.required) {
        const $requiredBadge = $('<span>').addClass('required-badge').text('Required');
        $headerInfo.append($requiredBadge);
    }
    
    // Conditional indicator
    if (element.conditions && element.conditions.groups && element.conditions.groups.length > 0) {
        const $conditionalBadge = $('<span>').addClass('conditional-badge').html('<i class="fas fa-code-branch"></i>');
        $headerInfo.append($conditionalBadge);
    }
    
    $element.append($elementHeader, $elementPreview);
    
    return $element;
}

/**
 * Gets the appropriate icon class for an element type
 * @param {string} type - Element type
 * @param {string} [inputType] - Input type for input elements
 * @returns {string} Font Awesome icon class
 */
function getElementIcon(type, inputType) {
    const iconMap = {
        'input': {
            'text': 'fas fa-font',
            'email': 'fas fa-envelope',
            'number': 'fas fa-hashtag',
            'tel': 'fas fa-phone',
            'url': 'fas fa-link',
            'password': 'fas fa-key',
            'date': 'fas fa-calendar',
            'time': 'fas fa-clock',
            'file': 'fas fa-file-upload',
            'color': 'fas fa-palette',
            'range': 'fas fa-sliders-h',
            'default': 'fas fa-edit'
        },
        'textarea': 'fas fa-align-left',
        'select': 'fas fa-caret-square-down',
        'checkbox': 'fas fa-check-square',
        'radio': 'fas fa-dot-circle',
        'header': 'fas fa-heading',
        'paragraph': 'fas fa-paragraph',
        'divider': 'fas fa-minus',
        'spacer': 'fas fa-arrows-alt-v',
        'image': 'fas fa-image',
        'html': 'fas fa-code',
        'hidden': 'fas fa-eye-slash',
        'signature': 'fas fa-signature',
        'rating': 'fas fa-star',
        'autocomplete': 'fas fa-search',
        'columns': 'fas fa-columns',
        'repeater': 'fas fa-layer-group'
    };
    
    if (type === 'input') {
        return iconMap.input[inputType] || iconMap.input.default;
    }
    return iconMap[type] || 'fas fa-cube';
}

/**
 * Generates the preview HTML for an element in the canvas
 * @param {Object} element - The element data object
 * @param {string} element.type - Element type
 * @param {string} element.label - Display label
 * @param {boolean} [element.required] - Whether field is required
 * @param {Object} [element.attributes] - HTML attributes
 * @param {Array} [element.options] - Options for select/radio/checkbox
 * @returns {jQuery} jQuery object containing the preview HTML
 */
function generateElementPreview(element) {
    const $preview = $('<div>');
    
    if (element.type === 'input') {
        const $label = $('<label>').addClass('form-label').text(element.label);
        if (element.required) $label.append(' <span class="text-danger">*</span>');
        
        const $input = $('<input>')
            .addClass('form-control form-control-sm')
            .attr('type', element.attributes.type || 'text')
            .attr('placeholder', element.attributes.placeholder || '');
        
        $preview.append($label, $input);
    } else if (element.type === 'textarea') {
        const $label = $('<label>').addClass('form-label').text(element.label);
        if (element.required) $label.append(' <span class="text-danger">*</span>');
        
        const $textarea = $('<textarea>')
            .addClass('form-control form-control-sm')
            .attr('rows', element.attributes.rows || '3')
            .attr('placeholder', element.attributes.placeholder || '');
        
        $preview.append($label, $textarea);
    } else if (element.type === 'select') {
        const $label = $('<label>').addClass('form-label').text(element.label);
        if (element.required) $label.append(' <span class="text-danger">*</span>');
        
        const $select = $('<select>').addClass('form-select form-select-sm');
        
        // Add options
        if (element.options && element.options.length) {
            element.options.forEach(option => {
                $select.append($('<option>')
                    .attr('value', option.value)
                    .text(option.displayValue));
            });
        }
        
        $preview.append($label, $select);
    } else if (element.type === 'radio' || element.type === 'checkbox') {
        const $fieldset = $('<fieldset>');
        const $legend = $('<legend>').addClass('form-label').text(element.label);
        if (element.required) $legend.append(' <span class="text-danger">*</span>');
        
        $fieldset.append($legend);
        
        // Add options
        if (element.options && element.options.length) {
            element.options.forEach((option, idx) => {
                // Skip placeholder options (empty value)
                if (!option.value && option.value !== 0) return;
                
                const $wrapper = $('<div>').addClass(`form-check`);
                
                const $input = $('<input>')
                    .addClass('form-check-input')
                    .attr('type', element.type)
                    .attr('name', element.attributes.name)
                    .attr('id', `${element.attributes.id}-${idx}`)
                    .attr('value', option.value);
                
                const $label = $('<label>')
                    .addClass('form-check-label')
                    .attr('for', `${element.attributes.id}-${idx}`)
                    .text(option.displayValue);
                
                $wrapper.append($input, $label);
                $fieldset.append($wrapper);
            });
        }
        
        $preview.append($fieldset);
    } else if (element.type === 'header') {
        const $header = $(`<${element.tag || 'h3'}>`).text(element.content);
        $preview.append($header);
    } else if (element.type === 'paragraph') {
        const $paragraph = $('<p>').text(element.content);
        $preview.append($paragraph);
    } else if (element.type === 'divider') {
        $preview.append($('<hr>'));
    } else if (element.type === 'rating') {
        const $label = $('<label>').addClass('form-label').text(element.label);
        if (element.required) $label.append(' <span class="text-danger">*</span>');
        
        const $ratingContainer = $('<div>').addClass('rating-preview');
        const maxStars = element.max || 5;
        
        for (let i = 0; i < maxStars; i++) {
            $ratingContainer.append($('<i>').addClass('fas fa-star'));
        }
        
        $preview.append($label, $ratingContainer);
    } else if (element.type === 'signature') {
        const $label = $('<label>').addClass('form-label').text(element.label);
        if (element.required) $label.append(' <span class="text-danger">*</span>');
        
        const $signatureContainer = $('<div>').addClass('signature-preview');
        const $signaturePad = $('<div>').addClass('signature-pad');
        $signatureContainer.append($signaturePad);
        
        $preview.append($label, $signatureContainer);
    } else if (element.type === 'calculation') {
        const $label = $('<label>').addClass('form-label').text(element.label);
        
        const $calcDisplay = $('<div>')
            .addClass('form-control')
            .text(element.formula || 'Calculation Result');
        
        $preview.append($label, $calcDisplay);
    } else if (element.type === 'columns') {
        const columnCount = element.columnCount || 2;
        const $columnsContainer = $('<div>').addClass('columns-layout-preview row g-2');
        
        // Calculate proper column class based on count
        let colClass;
        if (columnCount === 2) {
            colClass = 'col-6';
        } else if (columnCount === 3) {
            colClass = 'col-4';
        } else if (columnCount === 4) {
            colClass = 'col-3';
        } else {
            colClass = 'col-6';
        }
        
        for (let i = 0; i < columnCount; i++) {
            const $column = $('<div>').addClass(`${colClass} column-drop-zone`);
            const $columnContent = $('<div>')
                .addClass('column-content p-2 border border-dashed rounded')
                .attr('data-column-index', i);
            
            // If column has nested elements, render them
            if (element.columns && element.columns[i] && element.columns[i].elements && element.columns[i].elements.length > 0) {
                $columnContent.addClass('has-elements');
                element.columns[i].elements.forEach(nestedElement => {
                    const $nestedPreview = generateElementPreview(nestedElement);
                    $columnContent.append($nestedPreview);
                });
            } else {
                $columnContent.html(`<div class="text-center text-muted small py-3"><i class="fas fa-plus-circle me-1"></i>Column ${i + 1}</div>`);
            }
            
            $column.append($columnContent);
            $columnsContainer.append($column);
        }
        
        $preview.append($columnsContainer);
    } else if (element.type === 'switch') {
        const $label = $('<label>').addClass('form-label').text(element.label);
        if (element.required) $label.append(' <span class="text-danger">*</span>');
        
        const $switchContainer = $('<div>').addClass('switch-preview');
        const $formCheck = $('<div>').addClass('form-check form-switch');
        const $input = $('<input>')
            .addClass('form-check-input')
            .attr('type', 'checkbox')
            .attr('role', 'switch');
        
        if (element.checked) $input.prop('checked', true);
        
        $formCheck.append($input);
        $switchContainer.append($formCheck);
        
        if (element.onLabel || element.offLabel) {
            const $labels = $('<div>').addClass('switch-labels');
            $labels.append($('<span>').text(element.offLabel || 'Off'));
            $labels.append($('<span>').text('/'));
            $labels.append($('<span>').text(element.onLabel || 'On'));
            $switchContainer.append($labels);
        }
        
        $preview.append($label, $switchContainer);
    } else if (element.type === 'autocomplete') {
        const $label = $('<label>').addClass('form-label').text(element.label);
        if (element.required) $label.append(' <span class="text-danger">*</span>');
        
        const $autocompleteContainer = $('<div>').addClass('autocomplete-preview position-relative');
        const $input = $('<input>')
            .addClass('form-control form-control-sm')
            .attr('type', 'text')
            .attr('placeholder', element.attributes?.placeholder || 'Start typing to search...');
        
        const $icon = $('<i>').addClass('fas fa-search autocomplete-icon');
        
        $autocompleteContainer.append($input, $icon);
        $preview.append($label, $autocompleteContainer);
    } else if (element.type === 'button') {
        const $buttonContainer = $('<div>').addClass('button-preview');
        
        let btnClass = 'btn ';
        switch (element.buttonStyle) {
            case 'secondary': btnClass += 'btn-secondary'; break;
            case 'success': btnClass += 'btn-success'; break;
            case 'danger': btnClass += 'btn-danger'; break;
            case 'warning': btnClass += 'btn-warning'; break;
            case 'info': btnClass += 'btn-info'; break;
            case 'outline-primary': btnClass += 'btn-outline-primary'; break;
            default: btnClass += 'btn-primary';
        }
        
        const $button = $('<button>')
            .addClass(btnClass + ' preview-btn')
            .attr('type', element.buttonType || 'button')
            .text(element.buttonText || 'Button');
        
        $buttonContainer.append($button);
        $preview.append($buttonContainer);
    } else if (element.type === 'hidden') {
        const $hiddenContainer = $('<div>').addClass('hidden-preview');
        $hiddenContainer.append(
            $('<i>').addClass('fas fa-eye-slash'),
            $('<span>').text(`Hidden Field: ${element.label}`),
            $('<code>').addClass('ms-auto').text(element.defaultValue || 'no value')
        );
        $preview.append($hiddenContainer);
    } else if (element.type === 'tabbed-content') {
        const $tabbedContainer = $('<div>').addClass('tabbed-content-preview');
        const tabs = element.tabs || [{ title: 'Tab 1' }, { title: 'Tab 2' }];
        
        const $navTabs = $('<ul>').addClass('nav nav-tabs');
        tabs.forEach((tab, idx) => {
            const $navItem = $('<li>').addClass('nav-item');
            const $navLink = $('<a>')
                .addClass('nav-link' + (idx === 0 ? ' active' : ''))
                .attr('href', '#')
                .text(tab.title || `Tab ${idx + 1}`);
            $navItem.append($navLink);
            $navTabs.append($navItem);
        });
        
        const $tabContent = $('<div>').addClass('tab-content');
        $tabContent.html('<div class="text-muted small">Tab content area</div>');
        
        $tabbedContainer.append($navTabs, $tabContent);
        $preview.append($tabbedContainer);
    } else if (element.type === 'accordion') {
        const $accordionContainer = $('<div>').addClass('accordion-preview accordion');
        const panels = element.panels || [{ title: 'Panel 1' }, { title: 'Panel 2' }];
        
        panels.forEach((panel, idx) => {
            const $item = $('<div>').addClass('accordion-item');
            const $header = $('<h2>').addClass('accordion-header');
            const $button = $('<button>')
                .addClass('accordion-button' + (idx > 0 ? ' collapsed' : ''))
                .text(panel.title || `Panel ${idx + 1}`);
            $header.append($button);
            
            const $collapse = $('<div>').addClass('accordion-collapse collapse' + (idx === 0 ? ' show' : ''));
            const $body = $('<div>').addClass('accordion-body').text('Panel content');
            $collapse.append($body);
            
            $item.append($header, $collapse);
            $accordionContainer.append($item);
        });
        
        $preview.append($accordionContainer);
    } else if (element.type === 'repeater') {
        const $repeaterContainer = $('<div>').addClass('repeater-preview');
        
        // Repeater label
        const $label = $('<label>').addClass('form-label fw-semibold').text(element.label);
        if (element.required) $label.append(' <span class="text-danger">*</span>');
        $repeaterContainer.append($label);
        
        // Render rows
        const rows = element.rows || [{ id: 'row-1' }];
        const fields = element.fields || [];
        
        rows.forEach((row, rowIndex) => {
            const $row = $('<div>')
                .addClass('repeater-row mb-2 p-2 border rounded bg-light')
                .attr('data-row-id', row.id);
            
            // Row header
            const $rowHeader = $('<div>').addClass('d-flex justify-content-between align-items-center mb-2');
            $rowHeader.append($('<span>').addClass('badge bg-secondary').text(`Row ${rowIndex + 1}`));
            
            if (rows.length > (element.minRows || 1)) {
                const $removeBtn = $('<button>')
                    .addClass('btn btn-sm btn-outline-danger repeater-remove-row')
                    .attr('type', 'button')
                    .attr('data-row-index', rowIndex)
                    .html('<i class="fas fa-trash-alt"></i>');
                $rowHeader.append($removeBtn);
            }
            $row.append($rowHeader);
            
            // Row fields
            const $fieldsContainer = $('<div>').addClass('row g-2');
            fields.forEach(field => {
                const colSize = Math.max(3, Math.floor(12 / fields.length));
                const $fieldCol = $('<div>').addClass(`col-${colSize}`);
                
                const $fieldLabel = $('<label>').addClass('form-label small').text(field.label);
                $fieldCol.append($fieldLabel);
                
                if (field.type === 'input') {
                    const $input = $('<input>')
                        .addClass('form-control form-control-sm')
                        .attr('type', field.inputType || 'text')
                        .attr('placeholder', field.placeholder || '');
                    $fieldCol.append($input);
                } else if (field.type === 'select') {
                    const $select = $('<select>').addClass('form-select form-select-sm');
                    $select.append($('<option>').text('Select...'));
                    $fieldCol.append($select);
                } else if (field.type === 'textarea') {
                    const $textarea = $('<textarea>')
                        .addClass('form-control form-control-sm')
                        .attr('rows', '2');
                    $fieldCol.append($textarea);
                }
                
                $fieldsContainer.append($fieldCol);
            });
            $row.append($fieldsContainer);
            $repeaterContainer.append($row);
        });
        
        // Add row button
        const canAddMore = rows.length < (element.maxRows || 10);
        if (canAddMore) {
            const $addBtn = $('<button>')
                .addClass('btn btn-sm btn-outline-primary mt-2 repeater-add-row')
                .attr('type', 'button')
                .html(`<i class="fas fa-plus me-1"></i>${element.addButtonText || 'Add Row'}`);
            $repeaterContainer.append($addBtn);
        }
        
        $preview.append($repeaterContainer);
    }
    
    return $preview;
}

/**
 * Updates an existing canvas element with new property values
 * @param {Object} element - The updated element data object
 * @param {string} element.id - Element ID to update
 * @param {string} element.label - New label text
 * @returns {void}
 */
function updateCanvasElement(element) {
    // Find the DOM element
    const $canvasElement = $(`#${element.id}`);
    
    // Update header
    $canvasElement.find('.element-header span:first-child').text(element.label);
    
    // Update type display info
    $canvasElement.find('.element-header span:last-child').text(getElementTypeDisplay(element));
    
    // Update preview
    $canvasElement.find('.form-element-preview').html(generateElementPreview(element));
}

/**
 * Selects an element in the canvas and loads its properties
 * @param {jQuery} $element - jQuery object of the element to select
 * @returns {void}
 */
function selectElement($element) {
    // Deselect previously selected element
    $('.canvas-element')
        .removeClass('selected')
        .attr('aria-selected', 'false');
    
    // Select new element
    $element.addClass('selected')
        .attr('aria-selected', 'true');
    selectedElement = $element.attr('id');
    
    // Focus the element for keyboard navigation
    $element.focus();
    
    // Announce selection to screen readers
    announceToScreenReader(`Selected ${formElements[selectedElement]?.label || 'element'}`);
    
    // Load properties
    loadElementProperties();
}

/**
 * Deletes an element from the form
 * Removes from DOM, formElements, and section's elements array
 * Will not delete locked elements
 * @param {string} elementId - The ID of the element to delete
 * @returns {void}
 */
function deleteElement(elementId) {
    // Check if element is locked
    if (formElements[elementId]?.locked) {
        showWarningAlert('Element Locked', 'This element is locked and cannot be deleted. Unlock it first.');
        return;
    }
    
    // Save the current state for undo
    saveToHistory();
    
    // Get next/previous element for focus management
    const $currentElement = $(`#${elementId}`);
    const $nextElement = $currentElement.next('.canvas-element');
    const $prevElement = $currentElement.prev('.canvas-element');
    
    // Remove from DOM
    $currentElement.remove();
    
    // Remove from section elements array
    const sectionId = formElements[elementId].section;
    const elemIndex = formSections[sectionId].elements.indexOf(elementId);
    
    if (elemIndex > -1) {
        formSections[sectionId].elements.splice(elemIndex, 1);
    }
    
    // Check if section is now empty
    if (formSections[sectionId].elements.length === 0) {
        addSectionPlaceholder(sectionId);
    }
    
    // Remove from form elements object
    delete formElements[elementId];
    
    // Deselect
    selectedElement = null;
    $cache.$noSelection.show();
    $cache.$elementProperties.hide();
    $cache.$noConditionsSelection.show();
    $cache.$elementConditions.hide();
    $cache.$noValidationSelection.show();
    $cache.$elementValidation.hide();
    
    // Focus next or previous element after deletion
    if ($nextElement.length) {
        selectElement($nextElement);
    } else if ($prevElement.length) {
        selectElement($prevElement);
    }
    
    // Announce deletion to screen readers
    announceToScreenReader('Element deleted');
}

/**
 * Creates a duplicate copy of an existing element
 * @param {string} elementId - The ID of the element to duplicate
 * @returns {void}
 */
function duplicateElement(elementId) {
    // Save the current state for undo
    saveToHistory();
    
    const element = formElements[elementId];
    const sectionId = element.section;
    
    // Create a deep copy of the element
    const newElement = JSON.parse(JSON.stringify(element));
    const newId = `element-${elementCounter++}`;
    
    newElement.id = newId;
    newElement.attributes.id = `${newElement.attributes.id}-copy`;
    newElement.attributes.name = `${newElement.attributes.name}-copy`;
    
    // Store the new element
    formElements[newId] = newElement;
    
    // Add to section elements array
    formSections[sectionId].elements.push(newId);
    
    // Create DOM element
    const $newElement = createCanvasElement(newElement);
    $(`#${elementId}`).after($newElement);
    
    // Select the new element
    selectElement($newElement);
}

/**
 * Copies an element to the clipboard
 * @param {string} elementId - The ID of the element to copy
 * @returns {void}
 */
function copyElement(elementId) {
    const element = formElements[elementId];
    if (!element) {
        console.warn('Element not found for copy:', elementId);
        return;
    }
    
    // Store a deep copy in the clipboard
    elementClipboard = JSON.parse(JSON.stringify(element));
    
    // Show visual feedback
    showToast('Element copied to clipboard', 'success');
    console.log('Element copied:', elementId);
}

/**
 * Pastes an element from the clipboard into the current section
 * @param {number|string} [targetSectionId] - Optional section ID to paste into (defaults to current section)
 * @returns {void}
 */
function pasteElement(targetSectionId) {
    if (!elementClipboard) {
        showToast('Nothing to paste. Copy an element first.', 'warning');
        return;
    }
    
    // Save the current state for undo
    saveToHistory();
    
    // Use target section or current section
    const sectionId = targetSectionId || currentSectionId;
    
    // Find the section container
    const $section = $(`.form-section[data-section-id="${sectionId}"]`);
    if ($section.length === 0) {
        showToast('Target section not found', 'error');
        return;
    }
    
    // Remove placeholder if it exists in this section
    $section.find('.canvas-placeholder, .section-empty-placeholder').remove();
    
    // Create a new element from clipboard data
    const newElement = JSON.parse(JSON.stringify(elementClipboard));
    const newId = `element-${elementCounter++}`;
    
    // Update identifiers to make them unique
    newElement.id = newId;
    newElement.section = sectionId;
    newElement.attributes.id = `field-${elementCounter - 1}`;
    newElement.attributes.name = `q${elementCounter - 1}`;
    
    // Store the new element
    formElements[newId] = newElement;
    
    // Add to section elements array
    if (!formSections[sectionId].elements) {
        formSections[sectionId].elements = [];
    }
    formSections[sectionId].elements.push(newId);
    
    // Create DOM element and append to section
    const $newElement = createCanvasElement(newElement);
    $section.append($newElement);
    
    // Re-initialize sorting after adding new elements
    enableSectionSorting();
    
    // Select the new element
    selectElement($newElement);
    
    showToast('Element pasted successfully', 'success');
    console.log('Element pasted:', newId);
}

/**
 * Checks if there's an element in the clipboard
 * @returns {boolean} True if clipboard has an element
 */
function hasClipboardElement() {
    return elementClipboard !== null;
}

/**
 * Moves an element up within its section
 * @param {string} elementId - The ID of the element to move
 * @returns {void}
 */
function moveElementUp(elementId) {
    const element = formElements[elementId];
    if (!element) return;
    
    const sectionId = element.section;
    const elementsArray = formSections[sectionId].elements;
    const currentIndex = elementsArray.indexOf(elementId);
    
    // Can't move up if already at top
    if (currentIndex <= 0) {
        showToast('Element is already at the top', 'info');
        return;
    }
    
    // Save state for undo
    saveToHistory();
    
    // Swap in the array
    const temp = elementsArray[currentIndex - 1];
    elementsArray[currentIndex - 1] = elementId;
    elementsArray[currentIndex] = temp;
    
    // Move in DOM
    const $element = $(`#${elementId}`);
    const $prevElement = $element.prev('.canvas-element');
    if ($prevElement.length) {
        $element.insertBefore($prevElement);
    }
    
    // Keep element selected
    selectElement($element);
}

/**
 * Moves an element down within its section
 * @param {string} elementId - The ID of the element to move
 * @returns {void}
 */
function moveElementDown(elementId) {
    const element = formElements[elementId];
    if (!element) return;
    
    const sectionId = element.section;
    const elementsArray = formSections[sectionId].elements;
    const currentIndex = elementsArray.indexOf(elementId);
    
    // Can't move down if already at bottom
    if (currentIndex >= elementsArray.length - 1) {
        showToast('Element is already at the bottom', 'info');
        return;
    }
    
    // Save state for undo
    saveToHistory();
    
    // Swap in the array
    const temp = elementsArray[currentIndex + 1];
    elementsArray[currentIndex + 1] = elementId;
    elementsArray[currentIndex] = temp;
    
    // Move in DOM
    const $element = $(`#${elementId}`);
    const $nextElement = $element.next('.canvas-element');
    if ($nextElement.length) {
        $element.insertAfter($nextElement);
    }
    
    // Keep element selected
    selectElement($element);
}

// Add placeholder to empty section
function addSectionPlaceholder(sectionId) {
    const $section = $(`.form-section[data-section-id="${sectionId}"]`);
    
    $section.html(`
        <div class="section-empty-placeholder">
            <i class="fas fa-arrows-alt fa-2x mb-3"></i>
            <h5>Drag elements here to build your form</h5>
        </div>
    `);
}

/**
 * Generates a form element for the preview modal (actual form rendering)
 * @param {Object} element - The element data object
 * @param {string} element.type - Element type
 * @param {string} element.label - Display label
 * @param {boolean} [element.required] - Whether field is required
 * @param {Object} element.attributes - HTML attributes (id, name, class, etc.)
 * @param {Array} [element.options] - Options for select/radio/checkbox elements
 * @returns {jQuery} jQuery object containing the form element wrapper
 */
function generatePreviewElement(element) {
    const $wrapper = $('<div>').addClass('mb-3');
    
    if (element.type === 'input') {
        const $label = $('<label>')
            .addClass('form-label')
            .attr('for', element.attributes.id)
            .text(element.label);
        
        if (element.required) {
            $label.append(' <span class="text-danger">*</span>');
        }
        
        const $input = $('<input>')
            .addClass('form-control')
            .attr({
                'type': element.attributes.type || 'text',
                'id': element.attributes.id,
                'name': element.attributes.name,
                'placeholder': element.attributes.placeholder || ''
            });
        
        // Add additional attributes
        for (const [key, value] of Object.entries(element.attributes)) {
            if (!['type', 'id', 'name', 'placeholder', 'class'].includes(key)) {
                $input.attr(key, value);
            }
        }
        
        if (element.required) {
            $input.attr('required', true);
        }
        
        $wrapper.append($label, $input);
        
    } else if (element.type === 'textarea') {
        const $label = $('<label>')
            .addClass('form-label')
            .attr('for', element.attributes.id)
            .text(element.label);
        
        if (element.required) {
            $label.append(' <span class="text-danger">*</span>');
        }
        
        const $textarea = $('<textarea>')
            .addClass('form-control')
            .attr({
                'id': element.attributes.id,
                'name': element.attributes.name,
                'rows': element.attributes.rows || '3',
                'placeholder': element.attributes.placeholder || ''
            });
        
        if (element.required) {
            $textarea.attr('required', true);
        }
        
        $wrapper.append($label, $textarea);
        
    } else if (element.type === 'select') {
        const $label = $('<label>')
            .addClass('form-label')
            .attr('for', element.attributes.id)
            .text(element.label);
        
        if (element.required) {
            $label.append(' <span class="text-danger">*</span>');
        }
        
        const $select = $('<select>')
            .addClass('form-select')
            .attr({
                'id': element.attributes.id,
                'name': element.attributes.name
            });
        
        if (element.required) {
            $select.attr('required', true);
        }
        
        // Add dependent dropdown data attributes
        // Support both dependsOn and dependentOn for compatibility
        const parentField = element.dependsOn || element.dependentOn;
        if (parentField) {
            $select.attr('data-dependent-on', parentField);
            
            // If has dependencyRules, flatten them into options with parentValue
            if (element.dependencyRules && typeof element.dependencyRules === 'object') {
                // Clear existing options
                element.options = [{ value: '', displayValue: 'Choose an option' }];
                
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
        
        // Add options with parent value data for dependent dropdowns
        if (element.options && element.options.length) {
            element.options.forEach(option => {
                const $option = $('<option>')
                    .attr('value', option.value)
                    .text(option.displayValue);
                
                // Add parent value for filtering
                if (option.parentValue) {
                    $option.attr('data-parent-value', option.parentValue);
                }
                
                $select.append($option);
            });
        }
        
        $wrapper.append($label, $select);
        
    } else if (element.type === 'checkbox' || element.type === 'radio') {
        const $fieldset = $('<fieldset>');
        const $legend = $('<legend>').addClass('form-label').text(element.label);
        
        if (element.required) {
            $legend.append(' <span class="text-danger">*</span>');
        }
        
        $fieldset.append($legend);
        
        // Add options
        if (element.options && element.options.length) {
            element.options.slice(1).forEach((option, idx) => {  // Skip first "Choose" option for radio/checkbox
                const $optionDiv = $('<div>').addClass('form-check');
                
                const $input = $('<input>')
                    .addClass('form-check-input')
                    .attr({
                        'type': element.type,
                        'name': element.attributes.name,
                        'id': `${element.attributes.id}-${idx}`,
                        'value': option.value
                    });
                
                const $label = $('<label>')
                    .addClass('form-check-label')
                    .attr('for', `${element.attributes.id}-${idx}`)
                    .text(option.displayValue);
                
                $optionDiv.append($input, $label);
                $fieldset.append($optionDiv);
            });
        }
        
        $wrapper.append($fieldset);
        
    } else if (element.type === 'header') {
        const $header = $(`<${element.tag || 'h3'}>`).text(element.content);
        $wrapper.append($header);
        
    } else if (element.type === 'paragraph') {
        const $paragraph = $('<p>').text(element.content);
        $wrapper.append($paragraph);
        
    } else if (element.type === 'divider') {
        const style = element.dividerStyle || 'solid';
        const thickness = element.thickness || '1';
        const color = element.color || '#dee2e6';
        
        const $hr = $('<hr>').css({
            'border-top-style': style,
            'border-top-width': thickness + 'px',
            'border-top-color': color
        });
        $wrapper.append($hr);
        
    } else if (element.type === 'switch') {
        const $label = $('<label>')
            .addClass('form-label')
            .text(element.label);
        
        if (element.required) {
            $label.append(' <span class="text-danger">*</span>');
        }
        
        const $switchContainer = $('<div>').addClass('form-check form-switch');
        const $input = $('<input>')
            .addClass('form-check-input')
            .attr({
                'type': 'checkbox',
                'role': 'switch',
                'id': element.attributes?.id || element.id,
                'name': element.attributes?.name || element.id
            });
        
        if (element.checked) $input.prop('checked', true);
        
        const $switchLabel = $('<label>')
            .addClass('form-check-label')
            .attr('for', element.attributes?.id || element.id)
            .text(element.onLabel || 'On');
        
        $switchContainer.append($input, $switchLabel);
        $wrapper.append($label, $switchContainer);
        
    } else if (element.type === 'autocomplete') {
        const $label = $('<label>')
            .addClass('form-label')
            .attr('for', element.attributes?.id || element.id)
            .text(element.label);
        
        if (element.required) {
            $label.append(' <span class="text-danger">*</span>');
        }
        
        const $input = $('<input>')
            .addClass('form-control')
            .attr({
                'type': 'text',
                'id': element.attributes?.id || element.id,
                'name': element.attributes?.name || element.id,
                'placeholder': element.attributes?.placeholder || 'Start typing...',
                'list': `${element.id}-datalist`
            });
        
        const $datalist = $('<datalist>').attr('id', `${element.id}-datalist`);
        if (element.datalist) {
            // Handle both array and string formats
            const items = Array.isArray(element.datalist) 
                ? element.datalist 
                : element.datalist.split('\n');
            items.forEach(item => {
                const val = typeof item === 'string' ? item.trim() : item;
                if (val) {
                    $datalist.append($('<option>').attr('value', val));
                }
            });
        }
        
        $wrapper.append($label, $input, $datalist);
        
    } else if (element.type === 'button') {
        let btnClass = 'btn ';
        switch (element.buttonStyle) {
            case 'secondary': btnClass += 'btn-secondary'; break;
            case 'success': btnClass += 'btn-success'; break;
            case 'danger': btnClass += 'btn-danger'; break;
            case 'warning': btnClass += 'btn-warning'; break;
            case 'info': btnClass += 'btn-info'; break;
            case 'outline-primary': btnClass += 'btn-outline-primary'; break;
            default: btnClass += 'btn-primary';
        }
        
        const $button = $('<button>')
            .addClass(btnClass)
            .attr('type', element.buttonType || 'button')
            .text(element.buttonText || 'Submit');
        
        $wrapper.append($button);
        
    } else if (element.type === 'hidden') {
        const $input = $('<input>')
            .attr({
                'type': 'hidden',
                'id': element.attributes?.id || element.id,
                'name': element.attributes?.name || element.id,
                'value': element.defaultValue || ''
            });
        
        $wrapper.append($input);
        // Don't show anything visible for hidden fields in preview
        $wrapper.addClass('d-none');
        
    } else if (element.type === 'rating') {
        const $label = $('<label>')
            .addClass('form-label')
            .text(element.label);
        
        if (element.required) {
            $label.append(' <span class="text-danger">*</span>');
        }
        
        const $ratingContainer = $('<div>').addClass('rating-input d-flex gap-1');
        const maxStars = element.maxStars || element.max || 5;
        
        for (let i = 1; i <= maxStars; i++) {
            const $star = $('<i>')
                .addClass('fas fa-star rating-star')
                .attr('data-value', i)
                .css({ 'cursor': 'pointer', 'font-size': '24px', 'color': '#d1d5db' });
            $ratingContainer.append($star);
        }
        
        const $hiddenInput = $('<input>')
            .attr({
                'type': 'hidden',
                'name': element.attributes?.name || element.id,
                'id': element.attributes?.id || element.id
            });
        
        $wrapper.append($label, $ratingContainer, $hiddenInput);
        
    } else if (element.type === 'signature') {
        const $label = $('<label>')
            .addClass('form-label')
            .text(element.label);
        
        if (element.required) {
            $label.append(' <span class="text-danger">*</span>');
        }
        
        const width = element.width || 400;
        const height = element.height || 150;
        
        const $signatureContainer = $('<div>').addClass('signature-container');
        const $canvas = $('<canvas>')
            .addClass('signature-canvas border rounded')
            .attr({
                'width': width,
                'height': height,
                'id': `${element.id}-canvas`
            })
            .css({ 'background': element.backgroundColor || '#ffffff', 'cursor': 'crosshair' });
        
        const $clearBtn = $('<button>')
            .addClass('btn btn-sm btn-outline-secondary mt-2')
            .attr('type', 'button')
            .html('<i class="fas fa-eraser me-1"></i>Clear');
        
        const $hiddenInput = $('<input>')
            .attr({
                'type': 'hidden',
                'name': element.attributes?.name || element.id,
                'id': element.attributes?.id || element.id
            });
        
        $signatureContainer.append($canvas, $('<br>'), $clearBtn);
        $wrapper.append($label, $signatureContainer, $hiddenInput);
        
    } else if (element.type === 'columns') {
        const columnCount = element.columnCount || 2;
        const $row = $('<div>').addClass('row g-3');
        
        let colClass;
        if (columnCount === 2) colClass = 'col-md-6';
        else if (columnCount === 3) colClass = 'col-md-4';
        else if (columnCount === 4) colClass = 'col-md-3';
        else colClass = 'col-md-6';
        
        for (let i = 0; i < columnCount; i++) {
            const $col = $('<div>').addClass(colClass);
            
            if (element.columns && element.columns[i] && element.columns[i].elements) {
                element.columns[i].elements.forEach(nestedElement => {
                    const $nestedEl = generatePreviewElement(nestedElement);
                    $col.append($nestedEl);
                });
            }
            
            $row.append($col);
        }
        
        $wrapper.append($row);
        
    } else if (element.type === 'tabbed-content') {
        const tabs = element.tabs || [{ title: 'Tab 1', id: 'tab-1' }, { title: 'Tab 2', id: 'tab-2' }];
        const tabId = element.id || 'tabbed-' + Date.now();
        
        const $navTabs = $('<ul>').addClass('nav nav-tabs').attr('role', 'tablist');
        const $tabContent = $('<div>').addClass('tab-content mt-3');
        
        tabs.forEach((tab, idx) => {
            const $navItem = $('<li>').addClass('nav-item').attr('role', 'presentation');
            const $navLink = $('<button>')
                .addClass('nav-link' + (idx === 0 ? ' active' : ''))
                .attr({
                    'type': 'button',
                    'role': 'tab',
                    'data-bs-toggle': 'tab',
                    'data-bs-target': `#${tabId}-${idx}`,
                    'aria-controls': `${tabId}-${idx}`,
                    'aria-selected': idx === 0 ? 'true' : 'false'
                })
                .text(tab.title || `Tab ${idx + 1}`);
            
            $navItem.append($navLink);
            $navTabs.append($navItem);
            
            const $pane = $('<div>')
                .addClass('tab-pane fade' + (idx === 0 ? ' show active' : ''))
                .attr({
                    'id': `${tabId}-${idx}`,
                    'role': 'tabpanel'
                });
            
            if (tab.elements && tab.elements.length) {
                tab.elements.forEach(nestedElement => {
                    const $nestedEl = generatePreviewElement(nestedElement);
                    $pane.append($nestedEl);
                });
            } else {
                $pane.html('<p class="text-muted">Tab content area</p>');
            }
            
            $tabContent.append($pane);
        });
        
        $wrapper.append($navTabs, $tabContent);
        
    } else if (element.type === 'accordion') {
        const panels = element.panels || [{ title: 'Panel 1', id: 'panel-1' }, { title: 'Panel 2', id: 'panel-2' }];
        const accordionId = element.id || 'accordion-' + Date.now();
        
        const $accordion = $('<div>').addClass('accordion').attr('id', accordionId);
        
        panels.forEach((panel, idx) => {
            const panelId = `${accordionId}-${idx}`;
            const $item = $('<div>').addClass('accordion-item');
            
            const $header = $('<h2>').addClass('accordion-header');
            const $button = $('<button>')
                .addClass('accordion-button' + (idx > 0 ? ' collapsed' : ''))
                .attr({
                    'type': 'button',
                    'data-bs-toggle': 'collapse',
                    'data-bs-target': `#${panelId}`,
                    'aria-expanded': idx === 0 ? 'true' : 'false',
                    'aria-controls': panelId
                })
                .text(panel.title || `Panel ${idx + 1}`);
            $header.append($button);
            
            const $collapse = $('<div>')
                .addClass('accordion-collapse collapse' + (idx === 0 ? ' show' : ''))
                .attr({
                    'id': panelId,
                    'data-bs-parent': `#${accordionId}`
                });
            
            const $body = $('<div>').addClass('accordion-body');
            
            if (panel.elements && panel.elements.length) {
                panel.elements.forEach(nestedElement => {
                    const $nestedEl = generatePreviewElement(nestedElement);
                    $body.append($nestedEl);
                });
            } else {
                $body.html('<p class="text-muted">Panel content area</p>');
            }
            
            $collapse.append($body);
            $item.append($header, $collapse);
            $accordion.append($item);
        });
        
        $wrapper.append($accordion);
        
    } else if (element.type === 'calculation') {
        const $label = $('<label>')
            .addClass('form-label')
            .text(element.label);
        
        const $display = $('<div>')
            .addClass('form-control bg-light')
            .attr('readonly', true)
            .text(element.formula ? `= ${element.formula}` : 'Calculated value');
        
        const $hiddenInput = $('<input>')
            .attr({
                'type': 'hidden',
                'name': element.attributes?.name || element.id,
                'id': element.attributes?.id || element.id
            });
        
        $wrapper.append($label, $display, $hiddenInput);
        
    } else if (element.type === 'repeater') {
        const $label = $('<label>')
            .addClass('form-label fw-semibold')
            .text(element.label);
        
        if (element.required) {
            $label.append(' <span class="text-danger">*</span>');
        }
        
        const $repeaterContainer = $('<div>').addClass('repeater-container');
        const fields = element.fields || [];
        
        // Create one sample row
        const $row = $('<div>').addClass('repeater-row border rounded p-3 mb-2 bg-light');
        const $rowFields = $('<div>').addClass('row g-2');
        
        fields.forEach(field => {
            const colSize = Math.max(3, Math.floor(12 / fields.length));
            const $fieldCol = $('<div>').addClass(`col-${colSize}`);
            
            const $fieldLabel = $('<label>').addClass('form-label small').text(field.label);
            $fieldCol.append($fieldLabel);
            
            if (field.type === 'input') {
                const $input = $('<input>')
                    .addClass('form-control form-control-sm')
                    .attr('type', field.inputType || 'text')
                    .attr('placeholder', field.placeholder || '');
                $fieldCol.append($input);
            } else if (field.type === 'select') {
                const $select = $('<select>').addClass('form-select form-select-sm');
                $select.append($('<option>').text('Select...'));
                $fieldCol.append($select);
            } else if (field.type === 'textarea') {
                const $textarea = $('<textarea>')
                    .addClass('form-control form-control-sm')
                    .attr('rows', '2');
                $fieldCol.append($textarea);
            }
            
            $rowFields.append($fieldCol);
        });
        
        $row.append($rowFields);
        $repeaterContainer.append($row);
        
        // Add row button
        const $addBtn = $('<button>')
            .addClass('btn btn-sm btn-outline-primary mt-2')
            .attr('type', 'button')
            .html(`<i class="fas fa-plus me-1"></i>${element.addButtonText || 'Add Row'}`);
        
        $repeaterContainer.append($addBtn);
        $wrapper.append($label, $repeaterContainer);
    }
    
    return $wrapper;
}

/**
 * Adds a new section/step to the form
 * Creates tab, content area, and initializes drag/drop for the new section
 * @returns {void}
 */
function addNewSection() {
    // Save the current state for undo
    saveToHistory();
    
    sectionCounter++;
    const newSectionId = sectionCounter;
    
    // Add section to data model
    formSections[newSectionId] = {
        title: `Section ${newSectionId}`,
        elements: []
    };
    
    // Create DOM elements
    const $tabItem = $('<li>').addClass('nav-item').attr('role', 'presentation');
    const $tabButton = $('<button>')
        .addClass('nav-link')
        .attr({
            'id': `section-${newSectionId}-tab`,
            'data-bs-toggle': 'tab',
            'data-bs-target': `#section-${newSectionId}`,
            'type': 'button',
            'role': 'tab',
            'aria-controls': `section-${newSectionId}`,
            'aria-selected': 'false'
        })
        .html(`
            <span class="badge-step">${newSectionId}</span>
            <span class="section-title">Section ${newSectionId}</span>
            <span class="ms-2">
                <i class="fas fa-edit edit-section-name" data-section-id="${newSectionId}" title="Edit Section Name"></i>
                <i class="fas fa-trash delete-section" data-section-id="${newSectionId}" title="Delete Section"></i>
            </span>
        `);
    
    $tabItem.append($tabButton);
    
    // Insert before the "Add Step" button
    $('#add-step-button').parent().before($tabItem);
    
    // Create tab content
    const $tabContent = $('<div>')
        .addClass('tab-pane fade')
        .attr({
            'id': `section-${newSectionId}`,
            'role': 'tabpanel',
            'aria-labelledby': `section-${newSectionId}-tab`
        });
    
    const $formSection = $('<div>')
        .addClass('form-section')
        .attr('data-section-id', newSectionId);
    
    // Add empty placeholder
    $formSection.html(`
        <div class="section-empty-placeholder">
            <i class="fas fa-arrows-alt fa-2x mb-3"></i>
            <h5>Drag elements here to build your form</h5>
        </div>
    `);
    
    $tabContent.append($formSection);
    $('#form-sections-content').append($tabContent);
    
    // Make the section droppable and sortable
    makeFormSectionsDroppable();
    enableSectionSorting();
    
    // Activate the new tab
    const newTab = new bootstrap.Tab($tabButton[0]);
    newTab.show();
    currentSectionId = newSectionId;
    
    // Ensure sorting is enabled for the new section
    setTimeout(function() {
        enableSectionSorting();
    }, 100);
}

// Add new step (alias for addNewSection)
function addNewStep() {
    addNewSection();
}

/**
 * Deletes a section and all its elements from the form
 * Will not delete the last remaining section
 * @param {number|string} sectionId - The ID of the section to delete
 * @returns {void}
 */
async function deleteSection(sectionId) {
    // Don't allow deleting the last section
    if (Object.keys(formSections).length <= 1) {
        showWarningAlert('Cannot Delete', 'You cannot delete the last section. Forms must have at least one section.');
        return;
    }

    // Confirm deletion
    const confirmed = await showDeleteConfirm(
        'Delete Section',
        `Are you sure you want to delete Section ${sectionId}? All elements in this section will be removed.`
    );
    if (!confirmed) return;
    
    // Save the current state for undo
    saveToHistory();
    
    // Remove tab and content
    $(`#section-${sectionId}-tab`).parent().remove();
    $(`#section-${sectionId}`).remove();
    
    // Remove elements in this section from formElements
    if (formSections[sectionId] && formSections[sectionId].elements) {
        formSections[sectionId].elements.forEach(elementId => {
            delete formElements[elementId];
        });
    }
    
    // Remove section from formSections
    delete formSections[sectionId];
    
    // Activate another tab if the deleted one was active
    if (currentSectionId == sectionId) {
        const firstSectionId = Object.keys(formSections)[0];
        if (firstSectionId) {
            currentSectionId = firstSectionId;
            const tab = document.querySelector(`#section-${firstSectionId}-tab`);
            if (tab) {
                const bsTab = new bootstrap.Tab(tab);
                bsTab.show();
            }
        }
    }
}

/**
 * Opens a prompt to edit a section's name
 * Uses SweetAlert2 for better UX
 * @param {number|string} sectionId - The ID of the section to rename
 * @returns {void}
 */
async function editSectionName(sectionId) {
    const section = formSections[sectionId];
    if (!section) return;
    
    const result = await showPromptDialog(
        'Edit Section Name',
        'Enter a new name for this section:',
        section.title
    );
    
    if (result && result.trim() !== '') {
        // Save the current state for undo
        saveToHistory();
        
        // Update the section title in data model
        section.title = result.trim();
        
        // Update the section title in UI
        $(`#section-${sectionId}-tab .section-title`).text(result.trim());
        
        showSwalToast('Section renamed successfully!', 'success');
    }
}

// ============================================
// ELEMENT LOCK/UNLOCK FUNCTIONALITY
// ============================================

/**
 * Toggles the lock state of an element
 * Locked elements cannot be edited, moved, or deleted
 * @param {string} elementId - The ID of the element to lock/unlock
 * @returns {void}
 */
function toggleElementLock(elementId) {
    if (!formElements[elementId]) return;
    
    saveToHistory();
    
    const element = formElements[elementId];
    element.locked = !element.locked;
    
    const $element = $(`#${elementId}`);
    const $lockBtn = $element.find('.lock-element');
    
    if (element.locked) {
        $element.addClass('element-locked');
        $lockBtn.html('<i class="fas fa-lock" aria-hidden="true"></i>')
            .attr('title', 'Unlock Element (Alt+L)')
            .addClass('locked');
        showSwalToast('Element locked', 'info');
    } else {
        $element.removeClass('element-locked');
        $lockBtn.html('<i class="fas fa-lock-open" aria-hidden="true"></i>')
            .attr('title', 'Lock Element (Alt+L)')
            .removeClass('locked');
        showSwalToast('Element unlocked', 'success');
    }
    
    // Update properties panel if this element is selected
    if (selectedElement === elementId) {
        updateLockIndicatorInProperties(element.locked);
    }
}

/**
 * Updates the lock indicator in the properties panel
 * @param {boolean} isLocked - Whether the element is locked
 */
function updateLockIndicatorInProperties(isLocked) {
    let $indicator = $('#lock-indicator');
    
    if (!$indicator.length) {
        $indicator = $(`
            <div id="lock-indicator" class="alert alert-warning py-2 px-3 mb-3" style="display: none;">
                <i class="fas fa-lock me-2"></i>
                <strong>Element Locked</strong> - Editing is disabled
            </div>
        `);
        $('#element-properties').prepend($indicator);
    }
    
    if (isLocked) {
        $indicator.show();
        // Disable form inputs in properties panel
        $('#element-properties input, #element-properties select, #element-properties textarea')
            .not('#lock-indicator *')
            .prop('disabled', true);
    } else {
        $indicator.hide();
        // Re-enable form inputs
        $('#element-properties input, #element-properties select, #element-properties textarea')
            .prop('disabled', false);
    }
}

/**
 * Checks if element operations should be blocked due to lock
 * @param {string} elementId - The element ID to check
 * @param {string} operation - The operation being attempted
 * @returns {boolean} True if operation should be blocked
 */
function isElementOperationBlocked(elementId, operation) {
    if (!formElements[elementId]?.locked) return false;
    
    const blockedOperations = ['edit', 'delete', 'move', 'properties'];
    if (blockedOperations.includes(operation)) {
        showWarningAlert('Element Locked', `This element is locked. Unlock it to ${operation}.`);
        return true;
    }
    return false;
}

// Lock/Unlock Event Handlers
$(document).ready(function() {
    // Lock button click
    $(document).on('click', '.lock-element', function(e) {
        e.stopPropagation();
        const elementId = $(this).closest('.form-element, .canvas-element').attr('id');
        if (elementId) {
            toggleElementLock(elementId);
        }
    });
    
    // Keyboard shortcut Alt+L to toggle lock on selected element
    $(document).on('keydown', function(e) {
        if (e.altKey && e.key === 'l' && selectedElement) {
            e.preventDefault();
            toggleElementLock(selectedElement);
        }
    });
    
    // Update lock indicator when element is selected
    $(document).on('click', '.form-element, .canvas-element', function() {
        const elementId = $(this).attr('id');
        if (elementId && formElements[elementId]) {
            setTimeout(() => {
                updateLockIndicatorInProperties(formElements[elementId].locked);
            }, 50);
        }
    });
});
/**
 * Adds a new row to a repeater field
 * @param {string} elementId - The ID of the repeater element
 */
function addRepeaterRow(elementId) {
    const element = formElements[elementId];
    if (!element || element.type !== 'repeater') return;
    
    // Check max rows limit
    const maxRows = element.maxRows || 10;
    if (element.rows.length >= maxRows) {
        showToast('warning', `Maximum ${maxRows} rows allowed`);
        return;
    }
    
    // Save state for undo
    saveToHistory();
    
    // Add new row
    const newRowId = 'row-' + Date.now();
    element.rows.push({ id: newRowId });
    
    // Update the element preview
    updateCanvasElement(element);
    
    showToast('success', 'Row added');
}

/**
 * Removes a row from a repeater field
 * @param {string} elementId - The ID of the repeater element
 * @param {number} rowIndex - The index of the row to remove
 */
function removeRepeaterRow(elementId, rowIndex) {
    const element = formElements[elementId];
    if (!element || element.type !== 'repeater') return;
    
    // Check min rows limit
    const minRows = element.minRows || 1;
    if (element.rows.length <= minRows) {
        showToast('warning', `Minimum ${minRows} row(s) required`);
        return;
    }
    
    // Save state for undo
    saveToHistory();
    
    // Remove the row
    element.rows.splice(rowIndex, 1);
    
    // Update the element preview
    updateCanvasElement(element);
    
    showToast('info', 'Row removed');
}

/**
 * Adds a new field to a repeater element's field configuration
 */
function addRepeaterField() {
    if (!selectedElement || !formElements[selectedElement]) return;
    
    const element = formElements[selectedElement];
    if (element.type !== 'repeater') return;
    
    // Save state for undo
    saveToHistory();
    
    // Add new field
    const fieldId = 'field-' + (element.fields.length + 1);
    element.fields.push({
        id: fieldId,
        type: 'input',
        label: `Field ${element.fields.length + 1}`,
        inputType: 'text',
        placeholder: ''
    });
    
    // Update preview and properties panel
    updateCanvasElement(element);
    loadElementProperties();
    
    showToast('success', 'Field added to repeater');
}

/**
 * Removes a field from a repeater element's field configuration
 * @param {number} fieldIndex - The index of the field to remove
 */
function removeRepeaterField(fieldIndex) {
    if (!selectedElement || !formElements[selectedElement]) return;
    
    const element = formElements[selectedElement];
    if (element.type !== 'repeater') return;
    
    // Ensure at least one field remains
    if (element.fields.length <= 1) {
        showToast('warning', 'At least one field is required');
        return;
    }
    
    // Save state for undo
    saveToHistory();
    
    // Remove the field
    element.fields.splice(fieldIndex, 1);
    
    // Update preview and properties panel
    updateCanvasElement(element);
    loadElementProperties();
    
    showToast('info', 'Field removed from repeater');
}

/**
 * Updates a repeater field's configuration
 * @param {number} fieldIndex - The index of the field to update
 * @param {string} property - The property to update
 * @param {any} value - The new value
 */
function updateRepeaterField(fieldIndex, property, value) {
    if (!selectedElement || !formElements[selectedElement]) return;
    
    const element = formElements[selectedElement];
    if (element.type !== 'repeater' || !element.fields[fieldIndex]) return;
    
    element.fields[fieldIndex][property] = value;
    
    // Update preview
    updateCanvasElement(element);
}