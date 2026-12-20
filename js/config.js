const API_BASE_URL =
    window.location.hostname === '127.0.0.1' || window.location.hostname === 'localhost'
        ? 'http://127.0.0.1:8000/api'
        : 'https://flipplay-api.cgk.apps.skalo.cloud/api';

function getToken() {
    return localStorage.getItem('token');
}

function getUserRole() {
    return localStorage.getItem('userRole');
}

function getCurrentUser() {
    const raw = localStorage.getItem('userData');
    if (!raw) return null;
    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

function saveAuthSession(token, user) {
    localStorage.setItem('token', token);
    localStorage.setItem('userRole', user.role);
    localStorage.setItem('userData', JSON.stringify(user));
}

function clearAuthSession() {
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    localStorage.removeItem('userData');
}

function isLoggedIn() {
    return Boolean(getToken());
}

function isCreator() {
    return isLoggedIn() && getUserRole() === 'creator';
}

function setAuthNotice(message, type = 'warning') {
    sessionStorage.setItem('flipplay_notice', JSON.stringify({ message, type }));
}

function consumeAuthNotice() {
    const raw = sessionStorage.getItem('flipplay_notice');
    if (!raw) return null;
    sessionStorage.removeItem('flipplay_notice');
    try {
        return JSON.parse(raw);
    } catch {
        return null;
    }
}

function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function clearFieldErrors(form) {
    if (!form) return;
    form.querySelectorAll('[id^="error-"]').forEach((el) => {
        el.textContent = '';
    });
    form.querySelectorAll('.input-invalid').forEach((el) => {
        el.classList.remove('input-invalid');
    });
}

function showFieldErrors(form, errors) {
    if (!form || !errors) return;
    Object.entries(errors).forEach(([field, messages]) => {
        const errorEl = form.querySelector(`#error-${field}`);
        const inputEl = form.querySelector(`[name="${field}"]`);
        if (errorEl) {
            errorEl.textContent = Array.isArray(messages) ? messages[0] : String(messages);
        }
        if (inputEl) {
            inputEl.classList.add('input-invalid');
        }
    });
}

function showToast(message, type = 'info') {
    let container = document.getElementById('toast-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'toast-container';
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    const icons = {
        success: '✓',
        error: '✕',
        warning: '!',
        info: 'i',
    };

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <span class="toast-icon">${icons[type] || 'i'}</span>
        <span class="toast-message">${escapeHtml(message)}</span>
        <button type="button" class="toast-close" aria-label="Tutup">&times;</button>
    `;

    toast.querySelector('.toast-close').addEventListener('click', () => {
        toast.classList.add('toast-exit');
        setTimeout(() => toast.remove(), 220);
    });

    container.appendChild(toast);

    setTimeout(() => {
        if (toast.isConnected) {
            toast.classList.add('toast-exit');
            setTimeout(() => toast.remove(), 220);
        }
    }, 4200);
}

function getFallbackGradient(id = 1) {
    const palettes = [
        'linear-gradient(135deg, #4f46e5 0%, #9333ea 55%, #ec4899 100%)',
        'linear-gradient(135deg, #0ea5e9 0%, #6366f1 55%, #8b5cf6 100%)',
        'linear-gradient(135deg, #f43f5e 0%, #e11d48 50%, #7c3aed 100%)',
        'linear-gradient(135deg, #10b981 0%, #0d9488 55%, #0284c7 100%)',
        'linear-gradient(135deg, #f59e0b 0%, #ea580c 55%, #db2777 100%)',
    ];
    return palettes[Math.abs(Number(id) || 0) % palettes.length];
}