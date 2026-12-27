let allMedia = [];
let userCollectionIds = new Set();
let activeFilter = 'all';
let activeGenre = 'all';
let activeSort = 'newest';
let currentQuery = '';

document.addEventListener('DOMContentLoaded', () => {
    renderNavbar();
    renderAuthNotice('page-notice');
    bindCatalogEvents();
    loadCatalog();
});

function bindCatalogEvents() {
    const searchForm = document.getElementById('search-form');
    const searchInput = document.getElementById('search-input');
    const resetBtn = document.getElementById('btn-reset-search');

    searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        currentQuery = searchInput.value.trim();
        resetBtn.classList.toggle('hidden', !currentQuery);
        loadCatalog(currentQuery);
    });

    resetBtn.addEventListener('click', () => {
        searchInput.value = '';
        currentQuery = '';
        resetBtn.classList.add('hidden');
        loadCatalog('');
    });

    document.getElementById('filter-tabs').addEventListener('click', async (e) => {
        const chip = e.target.closest('.filter-chip');
        if (!chip) return;

        const filter = chip.dataset.filter;

        if (filter === 'collection') {
            const ok = await loadUserCollection(true);
            if (!ok) return;
        }

        activeFilter = filter;
        document.querySelectorAll('.filter-chip').forEach((el) => {
            el.classList.toggle('active', el.dataset.filter === filter);
        });
        renderMediaCards();
    });

    const genreSelect = document.getElementById('genre-filter');
    if (genreSelect) {
        genreSelect.addEventListener('change', (e) => {
            activeGenre = e.target.value;
            renderMediaCards();
        });
    }

    const sortSelect = document.getElementById('sort-select');
    if (sortSelect) {
        sortSelect.addEventListener('change', (e) => {
            activeSort = e.target.value;
            renderMediaCards();
        });
    }

    document.getElementById('media-grid').addEventListener('click', (e) => {
        const detailBtn = e.target.closest('[data-action="detail"]');
        if (detailBtn) {
            openDetailModal(Number(detailBtn.dataset.id));
            return;
        }

        const collectBtn = e.target.closest('[data-action="toggle-collection"]');
        if (collectBtn) {
            toggleCollection(Number(collectBtn.dataset.id), collectBtn);
        }
    });

    // Tutup Modal
    const modal = document.getElementById('detail-modal');
    document.getElementById('modal-close').addEventListener('click', closeDetailModal);
    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeDetailModal();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeDetailModal();
    });
}

function renderSkeletons(count = 4) {
    const grid = document.getElementById('media-grid');
    const stateBox = document.getElementById('catalog-state');
    stateBox.classList.add('hidden');

    grid.innerHTML = Array.from({ length: count })
        .map(
            () => `
            <div class="skeleton-card">
                <div class="skeleton skeleton-thumb"></div>
                <div class="skeleton skeleton-line"></div>
                <div class="skeleton skeleton-line short"></div>
                <div class="skeleton skeleton-line"></div>
            </div>
        `
        )
        .join('');
}

async function loadCatalog(titleQuery = '') {
    const countEl = document.getElementById('result-count');
    const stateBox = document.getElementById('catalog-state');
    const grid = document.getElementById('media-grid');

    countEl.textContent = 'Memuat konten dari API...';
    renderSkeletons(4);

    try {
        const endpoint = titleQuery
            ? `/media?title=${encodeURIComponent(titleQuery)}`
            : '/media';

        const result = await apiFetch(endpoint);
        allMedia = result.data || [];
        populateGenreFilter(allMedia);

        if (isLoggedIn()) {
            await loadUserCollection(false);
        } else {
            userCollectionIds.clear();
        }

        renderMediaCards();
    } catch (error) {
        grid.innerHTML = '';
        countEl.textContent = 'Gagal memuat katalog';
        stateBox.classList.remove('hidden');
        stateBox.innerHTML = `
            <h3>Gagal Memuat Konten FlipPlay</h3>
            <p>${escapeHtml(error.message)}</p>
            <button type="button" class="btn btn-primary" onclick="loadCatalog(currentQuery)">
                Coba Lagi
            </button>
        `;
    }
}

async function loadUserCollection(strict = false) {
    const user = getCurrentUser();
    const userId = user?.id || 0;

    try {
        const result = await apiFetch(`/users/${userId}/collection`);
        const list = result.data || [];
        userCollectionIds = new Set(list.map((m) => Number(m.id)));
        return true;
    } catch (error) {
        if (error.status === 401) {
            return false; 
        }
        if (strict) {
            showToast(error.message || 'Gagal mengambil koleksi Anda.', 'error');
        }
        return false;
    }
}

function populateGenreFilter(items) {
    const genreSelect = document.getElementById('genre-filter');
    if (!genreSelect) return;

    const genreMap = new Map();
    items.forEach((item) => {
        (item.genre || '')
            .split(',')
            .map((g) => g.trim())
            .filter(Boolean)
            .forEach((g) => {
                const key = g.toLowerCase();
                if (!genreMap.has(key)) {
                    genreMap.set(key, g);
                }
            });
    });

    const sortedGenres = Array.from(genreMap.values()).sort((a, b) =>
        a.localeCompare(b, 'id')
    );

    genreSelect.innerHTML =
        '<option value="all">Semua Genre</option>' +
        sortedGenres
            .map(
                (genre) =>
                    `<option value="${escapeHtml(genre.toLowerCase())}">${escapeHtml(genre)}</option>`
            )
            .join('');

    if (activeGenre !== 'all' && genreMap.has(activeGenre)) {
        genreSelect.value = activeGenre;
    } else {
        activeGenre = 'all';
        genreSelect.value = 'all';
    }
}

function renderMediaCards() {
    const grid = document.getElementById('media-grid');
    const stateBox = document.getElementById('catalog-state');
    const countEl = document.getElementById('result-count');

    let filtered = [...allMedia];

    if (activeFilter === 'Ongoing' || activeFilter === 'Finished') {
        filtered = filtered.filter((item) => item.status === activeFilter);
    } else if (activeFilter === 'collection') {
        filtered = filtered.filter((item) => userCollectionIds.has(Number(item.id)));
    }

    if (activeGenre !== 'all') {
        filtered = filtered.filter((item) =>
            (item.genre || '')
                .split(',')
                .map((g) => g.trim().toLowerCase())
                .includes(activeGenre)
        );
    }

    if (activeSort === 'score_desc') {
        filtered.sort((a, b) => Number(b.score) - Number(a.score));
    } else if (activeSort === 'title_asc') {
        filtered.sort((a, b) => String(a.title || '').localeCompare(String(b.title || ''), 'id'));
    } else if (activeSort === 'episodes_desc') {
        filtered.sort((a, b) => Number(b.episodes) - Number(a.episodes));
    } else {
        filtered.sort((a, b) => Number(b.id) - Number(a.id));
    }

    countEl.textContent = `Menampilkan ${filtered.length} konten`;

    if (filtered.length === 0) {
        grid.innerHTML = '';
        stateBox.classList.remove('hidden');
        stateBox.innerHTML = `
            <h3>Belum Ada Konten yang Cocok</h3>
            <p>${
                activeFilter === 'collection'
                    ? 'Koleksi Anda masih kosong. Klik tombol "+ Koleksi" pada kartu media untuk menyimpannya.'
                    : 'Tidak ditemukan media sesuai filter atau kata kunci pencarian saat ini.'
            }</p>
        `;
        return;
    }

    stateBox.classList.add('hidden');

    grid.innerHTML = filtered
        .map((media) => {
            const inCollection = userCollectionIds.has(Number(media.id));
            const statusClass = media.status === 'Ongoing' ? 'ongoing' : 'finished';
            const genres = (media.genre || '')
                .split(',')
                .map((g) => g.trim())
                .filter(Boolean);

            const thumbHtml = media.thumbnail_url
                ? `<img src="${escapeHtml(media.thumbnail_url)}" alt="${escapeHtml(media.title)}" loading="lazy" />`
                : `<div class="thumb-placeholder" style="background: ${getFallbackGradient(media.id)}">
                        <span class="thumb-placeholder-letter">${escapeHtml(media.title.charAt(0).toUpperCase())}</span>
                        <span class="thumb-placeholder-sub">${escapeHtml(media.type || 'Media')}</span>
                   </div>`;

            return `
                <article class="media-card">
                    <div class="media-thumb">
                        ${thumbHtml}
                        <span class="badge-overlay-left status-pill ${statusClass}">
                            ${escapeHtml(media.status)}
                        </span>
                        <span class="badge-overlay-right score-pill">
                            ★ ${Number(media.score).toFixed(1)}
                        </span>
                    </div>

                    <div class="media-body">
                        <div class="media-meta-top">
                            <span>${escapeHtml(media.type || 'Media')}</span>
                            <span>${escapeHtml(media.episodes)} Episode</span>
                        </div>

                        <h2 class="media-title">${escapeHtml(media.title)}</h2>

                        <div class="media-genres">
                            ${genres
                                .map((g) => `<span class="genre-tag">${escapeHtml(g)}</span>`)
                                .join('')}
                        </div>

                        <div class="media-actions">
                            <button
                                type="button"
                                class="btn btn-secondary btn-sm"
                                data-action="detail"
                                data-id="${media.id}"
                            >
                                Detail
                            </button>
                            <button
                                type="button"
                                class="btn ${inCollection ? 'btn-success' : 'btn-primary'} btn-sm"
                                data-action="toggle-collection"
                                data-id="${media.id}"
                            >
                                ${inCollection ? '✓ Di Koleksi' : '+ Koleksi'}
                            </button>
                        </div>
                    </div>
                </article>
            `;
        })
        .join('');
}

async function toggleCollection(mediaId, buttonEl) {
    const user = getCurrentUser();
    const userId = user?.id || 0;
    const isAlreadyIn = userCollectionIds.has(mediaId);

    const originalText = buttonEl.textContent;
    buttonEl.disabled = true;
    buttonEl.textContent = 'Memproses...';

    try {
        if (isAlreadyIn) {
            await apiFetch(`/users/${userId}/collection/${mediaId}`, {
                method: 'DELETE',
            });
            userCollectionIds.delete(mediaId);
            showToast('Konten dihapus dari Koleksi Saya.', 'info');
        } else {
            await apiFetch(`/users/${userId}/collection`, {
                method: 'POST',
                body: JSON.stringify({ media_id: mediaId }),
            });
            userCollectionIds.add(mediaId);
            showToast('Konten ditambahkan ke Koleksi Saya!', 'success');
        }
        renderMediaCards();
    } catch (error) {
        if (error.status !== 401) {
            showToast(error.message || 'Gagal memperbarui koleksi.', 'error');
            buttonEl.disabled = false;
            buttonEl.textContent = originalText;
        }
    }
}

async function openDetailModal(mediaId) {
    const modal = document.getElementById('detail-modal');
    const coverEl = document.getElementById('modal-cover');
    const bodyEl = document.getElementById('modal-body');

    modal.classList.remove('hidden');
    bodyEl.innerHTML = `<p style="color: var(--text-secondary);">Memuat detail konten...</p>`;

    try {
        const result = await apiFetch(`/media/${mediaId}`);
        const media = result.data;

        const thumbHtml = media.thumbnail_url
            ? `<img src="${escapeHtml(media.thumbnail_url)}" alt="${escapeHtml(media.title)}" />`
            : `<div class="thumb-placeholder" style="background: ${getFallbackGradient(media.id)}">
                    <span class="thumb-placeholder-letter">${escapeHtml(media.title.charAt(0).toUpperCase())}</span>
                    <span class="thumb-placeholder-sub">${escapeHtml(media.type || 'Media')}</span>
               </div>`;

        coverEl.innerHTML = `
            ${thumbHtml}
            <button type="button" id="modal-close-dyn" class="modal-close-btn" aria-label="Tutup">&times;</button>
        `;
        document
            .getElementById('modal-close-dyn')
            .addEventListener('click', closeDetailModal);

        const collectors = media.collected_by_users || [];

        bodyEl.innerHTML = `
            <h2>${escapeHtml(media.title)}</h2>
            <p style="color: var(--text-secondary); font-size: 0.9rem;">
                Genre: <strong>${escapeHtml(media.genre)}</strong>
            </p>

            <div class="detail-grid">
                <div class="detail-item">
                    <small>Tipe</small>
                    <strong>${escapeHtml(media.type || 'Media')}</strong>
                </div>
                <div class="detail-item">
                    <small>Status</small>
                    <strong>${escapeHtml(media.status)}</strong>
                </div>
                <div class="detail-item">
                    <small>Jumlah Episode</small>
                    <strong>${escapeHtml(media.episodes)} Episode</strong>
                </div>
                <div class="detail-item">
                    <small>Skor Rating</small>
                    <strong>★ ${Number(media.score).toFixed(1)} / 10</strong>
                </div>
            </div>

            ${
                media.thumbnail_url
                    ? `<div style="margin-bottom: 14px;">
                            <a href="${escapeHtml(media.thumbnail_url)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm">
                                🖼 Buka Gambar Cover Asli (URL API) ↗
                            </a>
                       </div>`
                    : `<p class="form-hint" style="margin-bottom: 14px;">Konten ini belum memiliki file thumbnail custom.</p>`
            }

            <div class="detail-item">
                <small>Dikoleksi Oleh (${collectors.length} Pengguna)</small>
                <strong>${
                    collectors.length > 0
                        ? collectors.map((u) => escapeHtml(u.name)).join(', ')
                        : 'Belum ada pengguna yang mengoleksi'
                }</strong>
            </div>
        `;
    } catch (error) {
        bodyEl.innerHTML = `
            <div class="alert alert-error">${escapeHtml(error.message)}</div>
        `;
    }
}

function closeDetailModal() {
    document.getElementById('detail-modal').classList.add('hidden');
}