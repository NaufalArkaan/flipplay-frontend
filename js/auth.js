function renderNavbar() {
    const creatorMenuEl = document.getElementById('creator-studio-menu');
    const authGuestEl = document.getElementById('nav-auth-guest');
    const authUserEl = document.getElementById('nav-auth-user');

    const loggedIn = isLoggedIn();
    const role = getUserRole();
    const user = getCurrentUser();

    if (creatorMenuEl) {
        if (loggedIn && role === 'creator') {
            creatorMenuEl.classList.remove('hidden');
        } else {
            creatorMenuEl.classList.add('hidden');
        }
    }

    if (authGuestEl && authUserEl) {
        if (loggedIn) {
            authGuestEl.classList.add('hidden');
            authUserEl.classList.remove('hidden');

            const nameEl = document.getElementById('nav-user-name');
            const avatarEl = document.getElementById('nav-user-avatar');
            const roleEl = document.getElementById('nav-user-role');

            const displayName = user?.name || 'Pengguna';
            if (nameEl) nameEl.textContent = displayName;
            if (avatarEl) avatarEl.textContent = displayName.charAt(0).toUpperCase();
            if (roleEl) {
                roleEl.textContent = role || 'user';
                roleEl.className = `role-badge role-${role === 'creator' ? 'creator' : 'user'}`;
            }
        } else {
            authGuestEl.classList.remove('hidden');
            authUserEl.classList.add('hidden');
        }
    }

    const logoutBtn = document.getElementById('btn-logout');
    if (logoutBtn && !logoutBtn.dataset.bound) {
        logoutBtn.dataset.bound = 'true';
        logoutBtn.addEventListener('click', logoutUser);
    }

    const checkSessionBtn = document.getElementById('btn-check-session');
    if (checkSessionBtn && !checkSessionBtn.dataset.bound) {
        checkSessionBtn.dataset.bound = 'true';
        checkSessionBtn.addEventListener('click', verifyActiveSession);
    }
}

async function verifyActiveSession() {
    try {
        const result = await apiFetch('/auth/me');
        if (result?.user) {
            localStorage.setItem('userRole', result.user.role);
            localStorage.setItem('userData', JSON.stringify(result.user));
            renderNavbar();
            showToast(
                `Sesi aktif: ${result.user.name} (role: ${result.user.role})`,
                'success'
            );
        }
    } catch (error) {
        if (error.status !== 401) {
            showToast(error.message || 'Gagal memeriksa sesi.', 'error');
        }
    }
}

function guardCreatorPage() {
    const token = getToken();
    const role = getUserRole();

    if (!token) {
        setAuthNotice(
            'Anda harus login terlebih dahulu untuk mengakses Creator Studio.',
            'warning'
        );
        window.location.href = 'login.html';
        return false;
    }

    if (role !== 'creator') {
        setAuthNotice(
            'Akses ditolak! Halaman Creator Studio khusus untuk akun dengan role Creator.',
            'error'
        );
        window.location.href = 'login.html';
        return false;
    }

    return true;
}

function renderAuthNotice(containerId = 'auth-notice') {
    const noticeEl = document.getElementById(containerId);
    if (!noticeEl) return;

    const notice = consumeAuthNotice();
    if (!notice) {
        noticeEl.classList.add('hidden');
        return;
    }

    noticeEl.className = `alert alert-${notice.type || 'info'}`;
    noticeEl.textContent = notice.message;
    noticeEl.classList.remove('hidden');
}

async function handleLoginSubmit(event) {
    event.preventDefault();

    const form = event.target;
    const submitBtn = form.querySelector('button[type="submit"]');
    const noticeEl = document.getElementById('auth-notice');

    clearFieldErrors(form);
    if (noticeEl) noticeEl.classList.add('hidden');

    const email = form.elements.email.value.trim();
    const password = form.elements.password.value;

    submitBtn.disabled = true;
    submitBtn.textContent = 'Memproses login...';

    try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email, password }),
        });

        const result = await response.json().catch(() => null);

        if (response.status === 422 && result?.errors) {
            showFieldErrors(form, result.errors);
            return;
        }

        if (!response.ok) {
            if (noticeEl) {
                noticeEl.className = 'alert alert-error';
                noticeEl.textContent =
                    result?.message || 'Email atau password salah. Silakan coba lagi.';
                noticeEl.classList.remove('hidden');
            }
            return;
        }

        saveAuthSession(result.token, result.user);

        setAuthNotice(
            `Selamat datang kembali, ${result.user.name} (${result.user.role})!`,
            'success'
        );
        window.location.href = 'index.html';
    } catch (error) {
        if (noticeEl) {
            noticeEl.className = 'alert alert-error';
            noticeEl.textContent =
                'Gagal terhubung ke server API. Pastikan backend Laravel sedang berjalan.';
            noticeEl.classList.remove('hidden');
        }
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Masuk ke FlipPlay';
    }
}

async function handleRegisterSubmit(event) {
    event.preventDefault();

    const form = event.target;
    const submitBtn = form.querySelector('button[type="submit"]');
    const noticeEl = document.getElementById('auth-notice');

    clearFieldErrors(form);
    if (noticeEl) noticeEl.classList.add('hidden');

    const payload = {
        name: form.elements.name.value.trim(),
        email: form.elements.email.value.trim(),
        password: form.elements.password.value,
    };

    submitBtn.disabled = true;
    submitBtn.textContent = 'Mendaftarkan akun...';

    try {
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
            method: 'POST',
            headers: {
                Accept: 'application/json',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
        });

        const result = await response.json().catch(() => null);

        if (response.status === 422 && result?.errors) {
            showFieldErrors(form, result.errors);
            return;
        }

        if (!response.ok) {
            if (noticeEl) {
                noticeEl.className = 'alert alert-error';
                noticeEl.textContent = result?.message || 'Registrasi gagal.';
                noticeEl.classList.remove('hidden');
            }
            return;
        }

        setAuthNotice(
            `Akun ${result.user.name} berhasil dibuat dengan role "${result.user.role}". Silakan login!`,
            'success'
        );
        window.location.href = 'login.html';
    } catch (error) {
        if (noticeEl) {
            noticeEl.className = 'alert alert-error';
            noticeEl.textContent =
                'Gagal terhubung ke server API. Pastikan backend Laravel sedang berjalan.';
            noticeEl.classList.remove('hidden');
        }
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Daftar Akun Baru';
    }
}

async function logoutUser() {
    const logoutBtn = document.getElementById('btn-logout');
    if (logoutBtn) {
        logoutBtn.disabled = true;
        logoutBtn.textContent = 'Keluar...';
    }

    try {
        await apiFetch('/auth/logout', { method: 'POST' });
    } catch (error) {
        console.warn('Logout server error:', error.message);
    } finally {
        clearAuthSession();
        setAuthNotice('Anda telah berhasil logout. Token lama sudah tidak berlaku.', 'success');
        window.location.href = 'login.html';
    }
}

function initPasswordToggles() {
    document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
        if (btn.dataset.bound) return;
        btn.dataset.bound = 'true';

        btn.addEventListener('click', () => {
            const targetId = btn.dataset.togglePassword;
            const input = document.getElementById(targetId);
            if (!input) return;

            const isHidden = input.type === 'password';
            input.type = isHidden ? 'text' : 'password';

            const eyeIcon = btn.querySelector('.icon-eye');
            const eyeOffIcon = btn.querySelector('.icon-eye-off');
            if (eyeIcon && eyeOffIcon) {
                eyeIcon.classList.toggle('hidden', isHidden);
                eyeOffIcon.classList.toggle('hidden', !isHidden);
            }

            btn.setAttribute('aria-pressed', String(isHidden));
            btn.setAttribute('aria-label', isHidden ? 'Sembunyikan password' : 'Tampilkan password');
        });
    });
}

document.addEventListener('DOMContentLoaded', initPasswordToggles);