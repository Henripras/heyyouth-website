/* =============================================================================
   HEY YOUTH! CMS — Pengaturan Situs Global & Webhook (v3.2 - Wildan)
   ============================================================================= */

(function () {
    'use strict';

    var SITE_SETTINGS_CACHE_KEY = 'hey_youth_site_settings';

    /**
     * Normalisasi nomor WhatsApp ke format internasional 62xxx.
     * Menghapus spasi, tanda hubung, tanda kurung, '+', dan mengubah awalan '0' menjadi '62'.
     */
    function normalizeWhatsappNumber(raw) {
        if (!raw) return '';
        var digits = String(raw).replace(/[^0-9]/g, '');
        if (!digits) return '';
        if (digits.startsWith('0')) {
            digits = '62' + digits.slice(1);
        }
        return digits;
    }

    function showStatusToast(message, type) {
        if (typeof window.showToast === 'function') {
            window.showToast(message, type);
            return;
        }
        var toast = document.getElementById('toast');
        var inner = document.getElementById('toast-inner');
        var icon = document.getElementById('toast-icon');
        var text = document.getElementById('toast-text');
        if (!toast || !inner || !text) return;

        text.textContent = message;
        if (type === 'success') {
            inner.className = 'flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg text-sm font-medium bg-green-600 text-white toast-enter';
            if (icon) icon.className = 'fas fa-check-circle';
        } else {
            inner.className = 'flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg text-sm font-medium bg-red-500 text-white toast-enter';
            if (icon) icon.className = 'fas fa-exclamation-circle';
        }
        toast.classList.remove('hidden');
        setTimeout(function () {
            toast.classList.add('hidden');
        }, 3000);
    }

    function updateWhatsappPreview() {
        var input = document.getElementById('ss-official-whatsapp');
        var preview = document.getElementById('ss-whatsapp-preview');
        if (!input || !preview) return;
        var normalized = normalizeWhatsappNumber(input.value);
        preview.textContent = normalized ? 'https://wa.me/' + normalized : '-';
    }

    function formatUpdatedAt(isoString) {
        if (!isoString) return '-';
        try {
            var date = new Date(isoString);
            if (isNaN(date.getTime())) return '-';
            return date.toLocaleString('id-ID', {
                dateStyle: 'medium',
                timeStyle: 'short'
            });
        } catch (e) {
            return '-';
        }
    }

    function populateSiteSettingsForm(data) {
        if (!data) return;
        var enabledEl = document.getElementById('ss-announcement-enabled');
        var textIdEl = document.getElementById('ss-announcement-text-id');
        var textEnEl = document.getElementById('ss-announcement-text-en');
        var linkEl = document.getElementById('ss-announcement-link');
        var waEl = document.getElementById('ss-official-whatsapp');
        var instagramEl = document.getElementById('ss-instagram-url');
        var maintenanceEl = document.getElementById('ss-maintenance-mode');
        var updatedAtEl = document.getElementById('ss-updated-at');

        if (enabledEl) enabledEl.checked = Boolean(data.announcement_enabled);
        if (textIdEl) textIdEl.value = data.announcement_text_id || '';
        if (textEnEl) textEnEl.value = data.announcement_text_en || '';
        if (linkEl) linkEl.value = data.announcement_link || '';
        if (waEl) waEl.value = data.official_whatsapp || '';
        if (instagramEl) instagramEl.value = data.instagram_url || '';
        if (maintenanceEl) maintenanceEl.checked = Boolean(data.maintenance_mode);
        if (updatedAtEl) updatedAtEl.textContent = formatUpdatedAt(data.updated_at);

        updateWhatsappPreview();
    }

    /**
     * Memuat pengaturan situs dari Supabase (row singleton id = 1)
     * dan menyimpannya ke cache localStorage.
     */
    async function loadSiteSettings() {
        var client = window.supabaseClient || window.supabase;
        if (!client) {
            showStatusToast('Koneksi Supabase belum siap.', 'error');
            return null;
        }

        // Render dari cache terlebih dahulu agar UI terasa responsif
        try {
            var cachedRaw = localStorage.getItem(SITE_SETTINGS_CACHE_KEY);
            if (cachedRaw) {
                populateSiteSettingsForm(JSON.parse(cachedRaw));
            }
        } catch (cacheErr) {
            console.warn('Gagal membaca cache site_settings:', cacheErr);
        }

        try {
            var result = await client
                .from('site_settings')
                .select('id, announcement_enabled, announcement_text_id, announcement_text_en, announcement_link, official_whatsapp, instagram_url, maintenance_mode, updated_at')
                .eq('id', 1)
                .maybeSingle();

            if (result.error) {
                throw result.error;
            }

            if (result.data) {
                populateSiteSettingsForm(result.data);
                try {
                    localStorage.setItem(SITE_SETTINGS_CACHE_KEY, JSON.stringify(result.data));
                } catch (e) {
                    console.warn('Gagal menyimpan cache site_settings:', e);
                }
            }
            return result.data || null;
        } catch (err) {
            console.error('Gagal memuat site_settings:', err);
            showStatusToast('Gagal memuat pengaturan situs: ' + (err.message || 'Unknown error'), 'error');
            return null;
        }
    }

    /**
     * Menyimpan pengaturan situs ke Supabase (UPDATE row id = 1)
     * dan memperbarui cache localStorage.
     */
    async function saveSiteSettings(event) {
        if (event && typeof event.preventDefault === 'function') {
            event.preventDefault();
        }

        var client = window.supabaseClient || window.supabase;
        if (!client) {
            showStatusToast('Koneksi Supabase belum siap.', 'error');
            return false;
        }

        var saveBtn = document.getElementById('ss-save-btn');
        var enabledEl = document.getElementById('ss-announcement-enabled');
        var textIdEl = document.getElementById('ss-announcement-text-id');
        var textEnEl = document.getElementById('ss-announcement-text-en');
        var linkEl = document.getElementById('ss-announcement-link');
        var waEl = document.getElementById('ss-official-whatsapp');
        var instagramEl = document.getElementById('ss-instagram-url');
        var maintenanceEl = document.getElementById('ss-maintenance-mode');

        var linkValue = linkEl ? linkEl.value.trim() : '';
        if (linkValue && !/^(https?:\/\/|\/)/i.test(linkValue)) {
            showStatusToast('Link pengumuman harus diawali https://, http://, atau /.', 'error');
            return false;
        }

        var instagramValue = instagramEl ? instagramEl.value.trim() : '';
        if (instagramValue && !/^https?:\/\//i.test(instagramValue)) {
            showStatusToast('URL Instagram harus diawali https:// atau http://.', 'error');
            return false;
        }

        var normalizedWa = normalizeWhatsappNumber(waEl ? waEl.value : '');
        var payload = {
            announcement_enabled: enabledEl ? Boolean(enabledEl.checked) : false,
            announcement_text_id: textIdEl ? textIdEl.value.trim() : '',
            announcement_text_en: textEnEl ? textEnEl.value.trim() : '',
            announcement_link: linkValue,
            official_whatsapp: normalizedWa,
            instagram_url: instagramValue,
            maintenance_mode: maintenanceEl ? Boolean(maintenanceEl.checked) : false,
            updated_at: new Date().toISOString()
        };

        if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin mr-1.5"></i> Menyimpan...';
        }

        try {
            var result = await client
                .from('site_settings')
                .update(payload)
                .eq('id', 1)
                .select()
                .single();

            if (result.error) {
                throw result.error;
            }

            if (result.data) {
                populateSiteSettingsForm(result.data);
                try {
                    localStorage.setItem(SITE_SETTINGS_CACHE_KEY, JSON.stringify(result.data));
                } catch (e) {
                    console.warn('Gagal memperbarui cache site_settings:', e);
                }
            }

            showStatusToast('Pengaturan situs berhasil disimpan!', 'success');
            return true;
        } catch (err) {
            console.error('Gagal menyimpan site_settings:', err);
            showStatusToast('Gagal menyimpan pengaturan situs: ' + (err.message || 'Unknown error'), 'error');
            return false;
        } finally {
            if (saveBtn) {
                saveBtn.disabled = false;
                saveBtn.innerHTML = '<i class="fas fa-save mr-1.5"></i> Simpan Pengaturan Situs';
            }
        }
    }

    function bindSiteSettingsEvents() {
        var form = document.getElementById('site-settings-form');
        if (form && !form.dataset.bound) {
            form.addEventListener('submit', saveSiteSettings);
            form.dataset.bound = 'true';
        }

        var waInput = document.getElementById('ss-official-whatsapp');
        if (waInput && !waInput.dataset.bound) {
            waInput.addEventListener('input', updateWhatsappPreview);
            waInput.dataset.bound = 'true';
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', loadSiteSettings);
        document.addEventListener('DOMContentLoaded', bindSiteSettingsEvents);
    } else {
        loadSiteSettings();
        bindSiteSettingsEvents();
    }

    window.loadSiteSettings = loadSiteSettings;
    window.saveSiteSettings = saveSiteSettings;
    window.normalizeWhatsappNumber = normalizeWhatsappNumber;
})();
