let studioMediaList = [];
let previewObjectUrl = null;
let editingOriginalThumbnailUrl = null;
let studioSearchQuery = '';
let pendingDelete = null;
let isDeleting = false;

if (!window.__CREATOR_GUARD_BLOCKED__ && guardCreatorPage()) {
    document.addEventListener('DOMContentLoaded', () => {
        renderNavbar();
        bindStudioEvents();
        loadStudioMedia();
    });
}

function bindStudioEvents() {
    const form = document.getElementById('media-form');
    const fileInput = document.getElementById('thumbnail');
    const cancelBtn = document.getElementById('btn-cancel-edit');
    const refreshBtn = document.getElementById('btn-refresh-studio');
    const searchInput = document.getElementById('studio-search');
    const clearSearchBtn = document.getElementById('btn-clear-studio-search');
    const deleteModal = document.getElementById('delete-modal');
    const cancelDeleteBtn = document.getElementById('btn-cancel-delete');
    const confirmDeleteBtn = document.getElementById('btn-confirm-delete');

    form.addEventListener('submit', handleMediaSubmit);
    cancelBtn.addEventListener('click', resetFormToCreateMode);
    refreshBtn.addEventListener('click', loadStudioMedia);

    fileInput.addEventListener('change', () => {
        const file = fileInput.files[0];
        if (!file) {
            restoreDefaultThumbnailPreview();
            return;
        }
        if (previewObjectUrl) {
            URL.revokeObjectURL(previewObjectUrl);
        }
        previewObjectUrl = URL.createObjectURL(file);
        setThumbnailPreview(previewObjectUrl, file.name, { canClear: true });
    });

    if (searchInput) {
        searchInput.addEventListener('input', () => {
            studioSearchQuery = searchInput.value.trim();
            if (clearSearchBtn) {
                clearSearchBtn.classList.toggle('hidden', !studioSearchQuery);
            }
            renderStudioList();
        });
    }

    if (clearSearchBtn && searchInput) {
        clearSearchBtn.addEventListener('click', () => {
            searchInput.value = '';
            studioSearchQuery = '';
            clearSearchBtn.classList.add('hidden');
            renderStudioList();
            searchInput.focus();
        });
    }

    document.getElementById('studio-media-list').addEventListener('click', (e) => {
        const editBtn = e.target.closest('[data-action="edit"]');
        if (editBtn) {
            enterEditMode(Number(editBtn.dataset.id));
            return;
        }

        const deleteBtn = e.target.closest('[data-action="delete"]');
        if (deleteBtn) {
            openDeleteModal(Number(deleteBtn.dataset.id), deleteBtn);
        }
    });

    if (cancelDeleteBtn) {
        cancelDeleteBtn.addEventListener('click', closeDeleteModal);
    }
    if (confirmDeleteBtn) {
        confirmDeleteBtn.addEventListener('click', executePendingDelete);
    }
    if (deleteModal) {
        deleteModal.addEventListener('click', (e) => {
            if (e.target === deleteModal) closeDeleteModal();
        });
    }
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeDeleteModal();
    });
}

function showStudioAlert(message, type = 'error') {
    const alertEl = document.getElementById('studio-alert');
    alertEl.className = `alert alert-${type}`;
    alertEl.textContent = message;
    alertEl.classList.remove('hidden');
}

function hideStudioAlert() {
    document.getElementById('studio-alert').classList.add('hidden');
}

function setThumbnailPreview(url, caption = '', { canClear = false } = {}) {
    const box = document.getElementById('upload-preview-box');
    if (!url) {
        box.innerHTML = `<div class="upload-preview-empty">Belum ada gambar dipilih</div>`;
        return;
    }
    box.innerHTML = `
        <img src="${escapeHtml(url)}" alt="Preview Thumbnail" />
        ${caption ? `<div class="form-hint" style="margin-top: 6px;">${escapeHtml(caption)}</div>` : ''}
        ${
            canClear
                ? `<button type="button" id="btn-clear-thumbnail" class="btn btn-secondary btn-sm preview-clear-btn">
                        &times; Batalkan Pilihan Gambar
                   </button>`
                : ''
        }
    `;

    const clearBtn = document.getElementById('btn-clear-thumbnail');
    if (clearBtn) {
        clearBtn.addEventListener('click', clearSelectedThumbnail);
    }
}

function clearSelectedThumbnail() {
    const fileInput = document.getElementById('thumbnail');
    if (fileInput) {
        fileInput.value = '';
        fileInput.classList.remove('input-invalid');
    }
    const errEl = document.getElementById('error-thumbnail');
    if (errEl) errEl.textContent = '';

    if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl);
        previewObjectUrl = null;
    }

    restoreDefaultThumbnailPreview();
}

function restoreDefaultThumbnailPreview() {
    if (editingOriginalThumbnailUrl) {
        setThumbnailPreview(
            editingOriginalThumbnailUrl,
            'Thumbnail saat ini (kosongkan jika tidak ingin mengganti)',
            { canClear: false }
        );
    } else {
        setThumbnailPreview(null);
    }
}

function renderStudioSkeletons() {
    const listEl = document.getElementById('studio-media-list');
    document.getElementById('studio-list-state').classList.add('hidden');
    listEl.innerHTML = Array.from({ length: 3 })
        .map(
            () => `
            <div class="studio-item">
                <div class="skeleton" style="width: 96px; height: 62px;"></div>
                <div>
                    <div class="skeleton" style="height: 15px; width: 65%; margin-bottom: 8px;"></div>
                    <div class="skeleton" style="height: 12px; width: 45%;"></div>
                </div>
                <div class="skeleton" style="width: 110px; height: 32px;"></div>
            </div>
        `
        )
        .join('');
}

function updateStats(items) {
    document.getElementById('stat-total').textContent = items.length;
    document.getElementById('stat-ongoing').textContent = items.filter(
        (m) => m.status === 'Ongoing'
    ).length;
    document.getElementById('stat-finished').textContent = items.filter(
        (m) => m.status === 'Finished'
    ).length;
    document.getElementById('stat-thumb').textContent = items.filter((m) =>
        Boolean(m.thumbnail_url)
    ).length;
}

async function loadStudioMedia() {
    const countEl = document.getElementById('studio-count');
    const stateEl = document.getElementById('studio-list-state');
    const listEl = document.getElementById('studio-media-list');

    hideStudioAlert();
    countEl.textContent = 'Memuat data...';
    renderStudioSkeletons();

    try {
        const result = await apiFetch('/creator/media');
        studioMediaList = result.data || [];

        updateStats(studioMediaList);
        countEl.textContent = `${studioMediaList.length} konten`;
        renderStudioList();
    } catch (error) {
        listEl.innerHTML = '';
        countEl.textContent = 'Gagal memuat';

        if (error.status === 401) {
            return; 
        }

        if (error.status === 403) {
            showStudioAlert(
                'Akses Ditolak (403 Forbidden): Server memverifikasi bahwa akun Anda tidak memiliki role Creator. Proteksi backend tetap aktif meskipun tampilan lokal dimodifikasi.',
                'error'
            );
            stateEl.classList.remove('hidden');
            stateEl.innerHTML = `
                <h3>403 Forbidden</h3>
                <p>Endpoint <code>/api/creator/media</code> hanya mengizinkan pengguna dengan role <strong>creator</strong>.</p>
                <a href="index.html" class="btn btn-secondary">Kembali ke Katalog</a>
            `;
            return;
        }

        showStudioAlert(error.message || 'Gagal memuat data Creator Studio.', 'error');
    }
}

function renderStudioList() {
    const listEl = document.getElementById('studio-media-list');
    const stateEl = document.getElementById('studio-list-state');
    const countEl = document.getElementById('studio-count');

    if (studioMediaList.length === 0) {
        if (countEl) countEl.textContent = '0 konten';
        listEl.innerHTML = '';
        stateEl.classList.remove('hidden');
        stateEl.innerHTML = `
            <h3>Belum Ada Konten</h3>
            <p>Mulai tambahkan konten media pertama melalui formulir di samping.</p>
        `;
        return;
    }

    const q = studioSearchQuery.toLowerCase();
    const filtered = q
        ? studioMediaList.filter((m) => {
              const haystack = `${m.title || ''} ${m.genre || ''} ${m.type || ''} ${m.status || ''}`.toLowerCase();
              return haystack.includes(q);
          })
        : studioMediaList;

    if (countEl) {
        countEl.textContent = q
            ? `Menampilkan ${filtered.length} dari ${studioMediaList.length} konten`
            : `${studioMediaList.length} konten`;
    }

    if (filtered.length === 0) {
        listEl.innerHTML = '';
        stateEl.classList.remove('hidden');
        stateEl.innerHTML = `
            <h3>Konten Tidak Ditemukan</h3>
            <p>Tidak ada konten studio yang cocok dengan kata kunci "<strong>${escapeHtml(studioSearchQuery)}</strong>".</p>
        `;
        return;
    }

    stateEl.classList.add('hidden');

    listEl.innerHTML = filtered
        .map((media) => {
            const thumbHtml = media.thumbnail_url
                ? `<img src="${escapeHtml(media.thumbnail_url)}" alt="${escapeHtml(media.title)}" />`
                : `<div class="thumb-placeholder" style="background: ${getFallbackGradient(media.id)}; padding: 6px;">
                        <span style="font-weight: 800; font-size: 1.2rem;">${escapeHtml(media.title.charAt(0).toUpperCase())}</span>
                   </div>`;

            return `
                <div class="studio-item">
                    <div class="studio-item-thumb">${thumbHtml}</div>
                    <div class="studio-item-info">
                        <h3>${escapeHtml(media.title)}</h3>
                        <div class="studio-item-meta">
                            <span>${escapeHtml(media.type || 'Media')}</span>
                            <span>•</span>
                            <span>${escapeHtml(media.genre)}</span>
                            <span>•</span>
                            <span>${escapeHtml(media.status)}</span>
                            <span>•</span>
                            <span>${escapeHtml(media.episodes)} Ep</span>
                            <span>•</span>
                            <span style="color: #fbbf24; font-weight: 700;">★ ${Number(media.score).toFixed(1)}</span>
                        </div>
                        ${
                            media.thumbnail_url
                                ? `<a href="${escapeHtml(media.thumbnail_url)}" target="_blank" rel="noopener noreferrer" class="studio-item-link">
                                        Buka URL Thumbnail ↗
                                   </a>`
                                : `<span class="form-hint">Tanpa thumbnail</span>`
                        }
                    </div>
                    <div class="studio-item-actions">
                        <button type="button" class="btn btn-secondary btn-sm" data-action="edit" data-id="${media.id}">
                            Edit
                        </button>
                        <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${media.id}">
                            Hapus
                        </button>
                    </div>
                </div>
            `;
        })
        .join('');
}

function enterEditMode(mediaId) {
    const media = studioMediaList.find((m) => Number(m.id) === mediaId);
    if (!media) return;

    const form = document.getElementById('media-form');
    clearFieldErrors(form);
    hideStudioAlert();

    document.getElementById('editing-id').value = media.id;
    form.elements.title.value = media.title || '';
    form.elements.type.value = media.type || '';
    form.elements.genre.value = media.genre || '';
    form.elements.status.value = media.status || 'Ongoing';
    form.elements.episodes.value = media.episodes ?? '';
    form.elements.score.value = media.score ?? '';
    form.elements.thumbnail.value = '';

    editingOriginalThumbnailUrl = media.thumbnail_url || null;
    setThumbnailPreview(
        editingOriginalThumbnailUrl,
        editingOriginalThumbnailUrl ? 'Thumbnail saat ini (kosongkan jika tidak ingin mengganti)' : '',
        { canClear: false }
    );

    document.getElementById('form-panel-title').textContent = `Edit Konten #${media.id}`;
    const badge = document.getElementById('form-mode-badge');
    badge.textContent = 'Mode Edit (PATCH)';
    badge.classList.add('editing');

    document.getElementById('btn-submit-media').textContent = 'Simpan Perubahan';
    document.getElementById('btn-cancel-edit').classList.remove('hidden');

    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function resetFormToCreateMode() {
    const form = document.getElementById('media-form');
    form.reset();
    clearFieldErrors(form);
    document.getElementById('editing-id').value = '';
    form.elements.type.value = 'Anime';
    editingOriginalThumbnailUrl = null;
    if (previewObjectUrl) {
        URL.revokeObjectURL(previewObjectUrl);
        previewObjectUrl = null;
    }
    setThumbnailPreview(null);

    document.getElementById('form-panel-title').textContent = 'Tambah Konten Baru';
    const badge = document.getElementById('form-mode-badge');
    badge.textContent = 'Mode Create (POST)';
    badge.classList.remove('editing');

    document.getElementById('btn-submit-media').textContent = 'Simpan Konten';
    document.getElementById('btn-cancel-edit').classList.add('hidden');
}

async function handleMediaSubmit(event) {
    event.preventDefault();

    const form = event.target;
    const submitBtn = document.getElementById('btn-submit-media');
    const editingId = document.getElementById('editing-id').value;
    const isEdit = Boolean(editingId);

    clearFieldErrors(form);
    hideStudioAlert();

    submitBtn.disabled = true;
    submitBtn.textContent = isEdit ? 'Memperbarui...' : 'Menyimpan...';

    try {
        const formData = new FormData(form);

        const fileInput = document.getElementById('thumbnail');
        if (!fileInput.files || fileInput.files.length === 0) {
            formData.delete('thumbnail');
        }

        let endpoint = '/creator/media';
        if (isEdit) {
            formData.append('_method', 'PATCH');
            endpoint = `/creator/media/${editingId}`;
        }

        const result = await apiFetch(endpoint, {
            method: 'POST',
            body: formData,
        });

        showToast(
            result?.message ||
                (isEdit ? 'Konten berhasil diperbarui!' : 'Konten baru berhasil ditambahkan!'),
            'success'
        );

        resetFormToCreateMode();
        await loadStudioMedia();
    } catch (error) {
        if (error.status === 401) {
            return; 
        }

        if (error.status === 422 && error.body?.errors) {
            showFieldErrors(form, error.body.errors);
            showToast('Periksa kembali input Anda. Terdapat kesalahan validasi.', 'warning');
        } else if (error.status === 403) {
            showStudioAlert(
                'Akses Ditolak (403): Anda tidak memiliki izin Creator untuk mengubah konten.',
                'error'
            );
            showToast('Akses ditolak (403 Forbidden).', 'error');
        } else {
            showStudioAlert(error.message || 'Gagal menyimpan konten.', 'error');
            showToast(error.message || 'Gagal menyimpan konten.', 'error');
        }
    } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = isEdit ? 'Simpan Perubahan' : 'Simpan Konten';
    }
}

function openDeleteModal(mediaId, triggerBtn) {
    const media = studioMediaList.find((m) => Number(m.id) === mediaId);
    const title = media ? media.title : `#${mediaId}`;

    pendingDelete = { id: mediaId, title, triggerBtn };

    const modal = document.getElementById('delete-modal');
    const nameEl = document.getElementById('delete-modal-name');
    const confirmBtn = document.getElementById('btn-confirm-delete');
    const cancelBtn = document.getElementById('btn-cancel-delete');

    if (nameEl) nameEl.textContent = `"${title}"`;
    if (confirmBtn) {
        confirmBtn.disabled = false;
        confirmBtn.textContent = 'Ya, Hapus';
    }
    if (cancelBtn) cancelBtn.disabled = false;
    if (modal) modal.classList.remove('hidden');
}

function closeDeleteModal() {
    if (isDeleting) return;
    pendingDelete = null;
    const modal = document.getElementById('delete-modal');
    if (modal) modal.classList.add('hidden');
}

async function executePendingDelete() {
    if (!pendingDelete || isDeleting) return;

    const { id: mediaId, title, triggerBtn } = pendingDelete;
    const confirmBtn = document.getElementById('btn-confirm-delete');
    const cancelBtn = document.getElementById('btn-cancel-delete');

    isDeleting = true;
    if (confirmBtn) {
        confirmBtn.disabled = true;
        confirmBtn.textContent = 'Menghapus...';
    }
    if (cancelBtn) cancelBtn.disabled = true;
    if (triggerBtn && triggerBtn.isConnected) {
        triggerBtn.disabled = true;
        triggerBtn.textContent = 'Menghapus...';
    }

    try {
        const result = await apiFetch(`/creator/media/${mediaId}`, {
            method: 'DELETE',
        });

        showToast(result?.message || `Konten "${title}" berhasil dihapus.`, 'success');

        if (document.getElementById('editing-id').value === String(mediaId)) {
            resetFormToCreateMode();
        }

        isDeleting = false;
        closeDeleteModal();
        await loadStudioMedia();
    } catch (error) {
        isDeleting = false;
        closeDeleteModal();

        if (error.status === 401) return;

        if (error.status === 403) {
            showStudioAlert('Akses Ditolak (403): Anda tidak memiliki izin menghapus konten.', 'error');
            showToast('Tidak punya akses menghapus konten (403).', 'error');
        } else if (error.status === 404) {
            showToast('Konten tidak ditemukan, mungkin sudah terhapus sebelumnya.', 'warning');
            await loadStudioMedia();
        } else {
            showToast(error.message || 'Gagal menghapus konten.', 'error');
        }
    } finally {
        isDeleting = false;
        if (confirmBtn) {
            confirmBtn.disabled = false;
            confirmBtn.textContent = 'Ya, Hapus';
        }
        if (cancelBtn) cancelBtn.disabled = false;
        if (triggerBtn && triggerBtn.isConnected) {
            triggerBtn.disabled = false;
            triggerBtn.textContent = 'Hapus';
        }
    }
}