/**
 * Form Builder - Drag and Drop Module
 * Handles drag and drop functionality, sortable sections
 */

/**
 * Initializes all drag and drop functionality for the form builder
 * Sets up draggable elements, droppable sections, and sortable behavior
 * @returns {void}
 */
function initializeDragDrop() {
    // Make elements draggable
    $(".element-item").draggable({
        helper: "clone",
        appendTo: "body",
        cursor: "move",
        opacity: 0.7,
        zIndex: 1000,
        revert: "invalid",
        start: function(event, ui) {
            // Add visual feedback to the helper using blue color
            $(ui.helper).css({
                'padding': '15px',
                'background-color': '#ffffff',
                'border': '2px dashed #0d6efd',
                'box-shadow': '0 5px 15px rgba(0,0,0,0.2)',
                'border-radius': '5px',
                'width': '200px'
            });
            
            // Show drop zones in all sections
            $('.form-section').each(function() {
                $(this).addClass('droppable-active');
            });
        },
        stop: function(event, ui) {
            // Reset drop zones
            $('.form-section').each(function() {
                $(this).removeClass('droppable-active');
            });
        }
    });
    
    // Make form sections droppable
    makeFormSectionsDroppable();
    
    // Enable sorting within each section
    enableSectionSorting();
}

/**
 * Makes all form sections droppable targets for element items
 * Handles visual feedback during drag operations and element creation on drop
 * @returns {void}
 */
function makeFormSectionsDroppable() {
    $(".form-section").droppable({
        accept: ".element-item",
        tolerance: "pointer",
        hoverClass: "droppable-hover",
        activate: function(event, ui) {
            // Add a subtle highlight when drag starts
            $(this).addClass("droppable-active");
            
            // If section is empty, update the placeholder
            const isEmpty = $(this).find('.canvas-element').length === 0;
            if (isEmpty) {
                if ($(this).find('.section-empty-placeholder, .canvas-placeholder').length > 0) {
                    $(this).find('.section-empty-placeholder, .canvas-placeholder')
                        .addClass('drop-zone-active')
                        .html('<i class="fas fa-arrow-down fa-2x mb-3"></i><h5>Drop here to add element</h5>');
                } else {
                    $(this).append(`
                        <div class="drop-zone-message">
                            <i class="fas fa-arrow-down fa-2x mb-3"></i>
                            <h5>Drop here to add element</h5>
                        </div>
                    `);
                }
            }
        },
        deactivate: function(event, ui) {
            // Remove the highlight when drag ends
            $(this).removeClass("droppable-active");
            $('.element-insert-indicator').remove();
            
            // Restore original placeholder if needed
            const isEmpty = $(this).find('.canvas-element').length === 0;
            if (isEmpty) {
                if ($(this).find('.drop-zone-message').length > 0) {
                    $(this).find('.drop-zone-message').remove();
                    // Add back standard placeholder
                    $(this).append(`
                        <div class="section-empty-placeholder">
                            <i class="fas fa-arrows-alt fa-2x mb-3"></i>
                            <h5>Drag elements here to build your form</h5>
                        </div>
                    `);
                } else if ($(this).find('.section-empty-placeholder, .canvas-placeholder').length > 0) {
                    $(this).find('.section-empty-placeholder, .canvas-placeholder')
                        .removeClass('drop-zone-active')
                        .html('<i class="fas fa-arrows-alt fa-2x mb-3"></i><h5>Drag elements here to build your form</h5><p>Select any element to configure its properties</p>');
                }
            }
        },
        over: function(event, ui) {
            const $section = $(this);
            const isEmpty = $section.find('.canvas-element').length === 0;
            
            // If not empty, show a position indicator based on mouse position
            if (!isEmpty) {
                // Remove any existing indicators
                $('.element-insert-indicator').remove();
                
                // Find position to insert based on Y coordinate
                const mouseY = event.pageY;
                let inserted = false;
                
                $section.find('.canvas-element').each(function() {
                    const elementTop = $(this).offset().top;
                    const elementMiddle = elementTop + ($(this).height() / 2);
                    
                    if (mouseY < elementMiddle && !inserted) {
                        // Insert before this element
                        $('<div class="element-insert-indicator">Drop here</div>').insertBefore($(this));
                        inserted = true;
                    }
                });
                
                // If not inserted yet, append to the end
                if (!inserted) {
                    $section.append('<div class="element-insert-indicator">Drop here</div>');
                }
            }
            
            // Add an additional highlight to emphasize the droppable area
            $section.addClass("section-highlight");
        },
        out: function(event, ui) {
            // Remove position indicators when dragging out
            $('.element-insert-indicator').remove();
            $(this).removeClass("section-highlight");
        },
        drop: function(event, ui) {
            const type = ui.draggable.data('type');
            const elementType = ui.draggable.data('element-type') || '';
            const sectionId = $(this).data('section-id');
            
            // Get drop position from indicator if exists
            let $insertBefore = null;
            const $indicator = $('.element-insert-indicator');
            
            if ($indicator.length > 0) {
                $insertBefore = $indicator.next('.canvas-element');
                $indicator.remove();
            }
            
            // Create element at specific position
            createElementInSectionAtPosition(type, elementType, sectionId, $insertBefore);
            
            // Remove any lingering highlight classes and temporary drop zones
            $(this).removeClass("droppable-hover droppable-active section-highlight");
            $(this).find('.drop-zone-message').remove();
        }
    });
}

/**
 * Enables sorting of elements within and between form sections
 * Uses jQuery UI sortable with connected lists for cross-section movement
 * @returns {void}
 */
function enableSectionSorting() {
    // First destroy any existing sortable to prevent conflicts
    try {
        $(".form-section").sortable("destroy");
    } catch (e) {
        // Ignore if sortable wasn't initialized
    }
    
    // Re-initialize sortable with improved options for animation
    $(".form-section").sortable({
        items: "> .canvas-element", // Only direct children
        handle: ".element-header",
        cursor: "move",
        opacity: 0.8,
        placeholder: "ui-state-highlight", // Add a visible placeholder
        tolerance: "pointer",
        connectWith: ".form-section",
        helper: function(e, item) {
            // Create a custom helper that maintains the original width
            const $clone = item.clone();
            $clone.css({
                'width': item.width() + 'px',
                'left': 'auto', // Reset positioning
                'position': 'absolute'
            });
            return $clone;
        },
        start: function(event, ui) {
            // Create a clean starting point for dragging
            $(ui.item).addClass('being-dragged');
            ui.placeholder.height(ui.item.height());
            ui.helper.css('height', ui.item.height());
        },
        stop: function(event, ui) {
            $(ui.item).removeClass('being-dragged');
        },
        update: function(event, ui) {
            updateElementsOrder();
        }
    }).disableSelection();
    
    console.log("Section sorting enabled with improved animation");
}

/**
 * Updates the order of elements in the data model after sorting
 * Syncs DOM order with formSections and formElements data structures
 * @returns {void}
 */
function updateElementsOrder() {
    // Save the current state for undo
    saveToHistory();
    
    // Update the order of elements in each section
    $('.form-section').each(function() {
        const sectionId = $(this).data('section-id');
        const elements = [];
        
        // Get all element IDs in this section in the current order
        $(this).find('.canvas-element').each(function() {
            const elementId = $(this).attr('id');
            elements.push(elementId);
            
            // Update element's section if it moved
            if (formElements[elementId].section !== sectionId) {
                formElements[elementId].section = sectionId;
            }
        });
        
        // Update section elements array
        formSections[sectionId].elements = elements;
    });
}
/**
 * Makes column drop zones droppable for nested elements
 * This enables dragging elements into column layouts
 * @returns {void}
 */
function makeColumnDropZonesDroppable() {
    // Remove existing droppable to prevent duplicates
    try {
        $(".column-content").droppable("destroy");
    } catch (e) {
        // Ignore if droppable wasn't initialized
    }
    
    $(".column-content").droppable({
        accept: ".element-item",
        tolerance: "pointer",
        hoverClass: "drag-over",
        greedy: true, // Prevents event propagation to parent droppable
        over: function(event, ui) {
            $(this).addClass('drag-over');
        },
        out: function(event, ui) {
            $(this).removeClass('drag-over');
        },
        drop: function(event, ui) {
            event.stopPropagation();
            
            const type = ui.draggable.data('type');
            const elementType = ui.draggable.data('element-type') || '';
            const columnIndex = parseInt($(this).data('column-index'));
            
            // Find the parent column layout element
            const $columnLayout = $(this).closest('.canvas-element');
            const columnLayoutId = $columnLayout.attr('id');
            
            if (columnLayoutId && formElements[columnLayoutId]) {
                // Create nested element
                const nestedElement = createNestedElement(type, elementType);
                
                // Add to the column's elements array
                if (!formElements[columnLayoutId].columns[columnIndex].elements) {
                    formElements[columnLayoutId].columns[columnIndex].elements = [];
                }
                formElements[columnLayoutId].columns[columnIndex].elements.push(nestedElement);
                
                // Re-render the column content
                renderColumnContent(columnLayoutId, columnIndex);
                
                // Save state
                saveToHistory();
                
                showToast('success', window.i18n ? window.i18n.t('notifications.elementAdded') : 'Element added to column');
            }
            
            $(this).removeClass('drag-over');
        }
    });
}

/**
 * Creates a nested element object for column layouts
 * @param {string} type - The element type (input, textarea, select, etc.)
 * @param {string} elementType - The specific element variant
 * @returns {Object} The nested element object
 */
function createNestedElement(type, elementType) {
    const elementId = 'nested-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
    
    const element = {
        id: elementId,
        type: type,
        label: getDefaultLabel(type, elementType),
        required: false,
        attributes: {
            id: elementId,
            name: elementId,
            class: 'form-control'
        }
    };
    
    // Set type-specific defaults
    if (type === 'input') {
        element.attributes.type = elementType || 'text';
        element.attributes.placeholder = '';
    } else if (type === 'textarea') {
        element.attributes.rows = '3';
        element.attributes.placeholder = '';
    } else if (type === 'select' || type === 'radio' || type === 'checkbox') {
        element.options = [
            { value: '', displayValue: 'Choose...' },
            { value: 'option1', displayValue: 'Option 1' },
            { value: 'option2', displayValue: 'Option 2' }
        ];
    } else if (type === 'header') {
        element.tag = 'h3';
        element.content = 'Heading';
    } else if (type === 'paragraph') {
        element.content = 'Paragraph text';
    } else if (type === 'rating') {
        element.max = 5;
    }
    
    return element;
}

/**
 * Gets the default label for an element type
 * @param {string} type - The element type
 * @param {string} elementType - The specific element variant
 * @returns {string} The default label
 */
function getDefaultLabel(type, elementType) {
    const labels = {
        'input': {
            'text': 'Text Input',
            'email': 'Email',
            'number': 'Number',
            'tel': 'Phone',
            'date': 'Date',
            'time': 'Time',
            'url': 'URL',
            'password': 'Password',
            'file': 'File Upload'
        },
        'textarea': 'Text Area',
        'select': 'Dropdown',
        'radio': 'Radio Group',
        'checkbox': 'Checkbox Group',
        'header': 'Heading',
        'paragraph': 'Paragraph',
        'divider': 'Divider',
        'rating': 'Rating',
        'signature': 'Signature',
        'calculation': 'Calculation'
    };
    
    if (type === 'input' && labels.input[elementType]) {
        return labels.input[elementType];
    }
    return labels[type] || 'Field';
}

/**
 * Renders the content of a specific column in a column layout
 * @param {string} columnLayoutId - The ID of the column layout element
 * @param {number} columnIndex - The index of the column to render
 */
function renderColumnContent(columnLayoutId, columnIndex) {
    const element = formElements[columnLayoutId];
    if (!element || element.type !== 'columns') return;
    
    const $columnLayout = $(`#${columnLayoutId}`);
    const $columnContent = $columnLayout.find(`.column-content[data-column-index="${columnIndex}"]`);
    
    if ($columnContent.length === 0) return;
    
    // Clear current content
    $columnContent.empty();
    
    const columnElements = element.columns[columnIndex]?.elements || [];
    
    if (columnElements.length === 0) {
        // Show placeholder
        $columnContent.html(`<div class="text-center text-muted small py-3"><i class="fas fa-plus-circle me-1"></i>Column ${columnIndex + 1}</div>`);
    } else {
        // Render nested elements
        columnElements.forEach((nestedElement, idx) => {
            const $nestedWrapper = $('<div>')
                .addClass('nested-element mb-2 p-2 bg-white rounded border')
                .attr('data-nested-id', nestedElement.id)
                .attr('data-nested-index', idx)
                .attr('data-column-layout-id', columnLayoutId)
                .attr('data-column-index', columnIndex)
                .css('cursor', 'pointer');
            
            // Add delete button for nested element
            const $deleteBtn = $('<button>')
                .addClass('btn btn-sm btn-outline-danger float-end nested-delete-btn')
                .attr('title', 'Remove')
                .html('<i class="fas fa-times"></i>')
                .on('click', function(e) {
                    e.stopPropagation();
                    removeNestedElement(columnLayoutId, columnIndex, idx);
                });
            
            $nestedWrapper.append($deleteBtn);
            $nestedWrapper.append(generateElementPreview(nestedElement));
            $columnContent.append($nestedWrapper);
        });
    }
    
    // Re-initialize column droppable
    makeColumnDropZonesDroppable();
}

/**
 * Removes a nested element from a column
 * @param {string} columnLayoutId - The ID of the column layout
 * @param {number} columnIndex - The column index
 * @param {number} elementIndex - The index of the element to remove
 */
function removeNestedElement(columnLayoutId, columnIndex, elementIndex) {
    const element = formElements[columnLayoutId];
    if (!element || !element.columns[columnIndex]) return;
    
    // Save state for undo
    saveToHistory();
    
    // Remove the element
    element.columns[columnIndex].elements.splice(elementIndex, 1);
    
    // Re-render
    renderColumnContent(columnLayoutId, columnIndex);
    
    showToast('info', window.i18n ? window.i18n.t('notifications.elementRemoved') : 'Element removed from column');
}

/**
 * Initializes column drop zones after a column layout is created
 * Should be called after adding a column layout element
 */
function initializeColumnDropZones() {
    setTimeout(() => {
        makeColumnDropZonesDroppable();
    }, 100);
}