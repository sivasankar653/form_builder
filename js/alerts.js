/**
 * Form Builder - Alerts Module
 * Handles all alert/confirmation dialogs using SweetAlert2
 */

/**
 * Shows a success alert
 * @param {string} title - Alert title
 * @param {string} [text] - Optional description text
 * @returns {Promise} SweetAlert2 promise
 */
function showSuccessAlert(title, text = '') {
    return Swal.fire({
        icon: 'success',
        title: title,
        text: text,
        timer: 2500,
        timerProgressBar: true,
        showConfirmButton: false
    });
}

/**
 * Shows an error alert
 * @param {string} title - Alert title
 * @param {string} [text] - Optional description text
 * @returns {Promise} SweetAlert2 promise
 */
function showErrorAlert(title, text = '') {
    return Swal.fire({
        icon: 'error',
        title: title,
        text: text,
        confirmButtonText: 'OK',
        confirmButtonColor: '#dc3545'
    });
}

/**
 * Shows a warning alert
 * @param {string} title - Alert title
 * @param {string} [text] - Optional description text
 * @returns {Promise} SweetAlert2 promise
 */
function showWarningAlert(title, text = '') {
    return Swal.fire({
        icon: 'warning',
        title: title,
        text: text,
        confirmButtonText: 'OK',
        confirmButtonColor: '#ffc107'
    });
}

/**
 * Shows an info alert
 * @param {string} title - Alert title
 * @param {string} [text] - Optional description text
 * @returns {Promise} SweetAlert2 promise
 */
function showInfoAlert(title, text = '') {
    return Swal.fire({
        icon: 'info',
        title: title,
        text: text,
        confirmButtonText: 'OK',
        confirmButtonColor: '#0d6efd'
    });
}

/**
 * Shows a confirmation dialog
 * @param {string} title - Confirmation title
 * @param {string} [text] - Optional description text
 * @param {string} [confirmText='Yes'] - Confirm button text
 * @param {string} [cancelText='Cancel'] - Cancel button text
 * @returns {Promise<boolean>} Resolves to true if confirmed, false otherwise
 */
async function showConfirmDialog(title, text = '', confirmText = 'Yes', cancelText = 'Cancel') {
    const result = await Swal.fire({
        icon: 'question',
        title: title,
        text: text,
        showCancelButton: true,
        confirmButtonText: confirmText,
        cancelButtonText: cancelText,
        confirmButtonColor: '#0d6efd',
        cancelButtonColor: '#6c757d',
        reverseButtons: true
    });
    return result.isConfirmed;
}

/**
 * Shows a delete confirmation dialog (red themed)
 * @param {string} title - Confirmation title
 * @param {string} [text] - Optional description text
 * @returns {Promise<boolean>} Resolves to true if confirmed
 */
async function showDeleteConfirm(title, text = 'This action cannot be undone.') {
    const result = await Swal.fire({
        icon: 'warning',
        title: title,
        text: text,
        showCancelButton: true,
        confirmButtonText: 'Delete',
        cancelButtonText: 'Cancel',
        confirmButtonColor: '#dc3545',
        cancelButtonColor: '#6c757d',
        reverseButtons: true
    });
    return result.isConfirmed;
}

/**
 * Shows a prompt dialog for user input
 * @param {string} title - Prompt title
 * @param {string} [placeholder] - Input placeholder
 * @param {string} [defaultValue] - Default input value
 * @returns {Promise<string|null>} User input or null if cancelled
 */
async function showPromptDialog(title, placeholder = '', defaultValue = '') {
    const result = await Swal.fire({
        title: title,
        input: 'text',
        inputPlaceholder: placeholder,
        inputValue: defaultValue,
        showCancelButton: true,
        confirmButtonText: 'OK',
        cancelButtonText: 'Cancel',
        confirmButtonColor: '#0d6efd',
        inputValidator: (value) => {
            if (!value || !value.trim()) {
                return 'Please enter a value';
            }
        }
    });
    return result.isConfirmed ? result.value : null;
}

/**
 * Shows a restore confirmation dialog for auto-save
 * @param {string} timeStr - Time string when form was saved
 * @param {number} elementCount - Number of elements in saved form
 * @returns {Promise<boolean>} True if user wants to restore
 */
async function showRestoreConfirm(timeStr, elementCount) {
    const result = await Swal.fire({
        icon: 'info',
        title: 'Restore Previous Work?',
        html: `
            <p>Found auto-saved form from:</p>
            <p><strong>${timeStr}</strong></p>
            <p class="text-muted">${elementCount} element(s)</p>
        `,
        showCancelButton: true,
        confirmButtonText: 'Restore',
        cancelButtonText: 'Discard',
        confirmButtonColor: '#0d6efd',
        cancelButtonColor: '#dc3545'
    });
    return result.isConfirmed;
}

/**
 * Shows a form saved confirmation
 * @param {string} formName - Name of the saved form
 * @returns {Promise} SweetAlert2 promise
 */
function showFormSavedAlert(formName) {
    return Swal.fire({
        icon: 'success',
        title: 'Form Saved!',
        text: `"${formName}" has been saved successfully.`,
        timer: 2000,
        timerProgressBar: true,
        showConfirmButton: false
    });
}

/**
 * Shows a loading indicator
 * @param {string} [title='Loading...'] - Loading message
 * @returns {void}
 */
function showLoading(title = 'Loading...') {
    Swal.fire({
        title: title,
        allowOutsideClick: false,
        allowEscapeKey: false,
        didOpen: () => {
            Swal.showLoading();
        }
    });
}

/**
 * Closes any open SweetAlert dialog
 * @returns {void}
 */
function closeAlert() {
    Swal.close();
}

/**
 * Shows a toast notification (small, non-blocking)
 * @param {string} message - Toast message
 * @param {string} [icon='success'] - Icon type
 * @returns {void}
 */
function showSwalToast(message, icon = 'success') {
    const Toast = Swal.mixin({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        timerProgressBar: true,
        didOpen: (toast) => {
            toast.addEventListener('mouseenter', Swal.stopTimer);
            toast.addEventListener('mouseleave', Swal.resumeTimer);
        }
    });
    
    Toast.fire({
        icon: icon,
        title: message
    });
}
