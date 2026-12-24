/* [v3.2 - ARIEF] Moderasi komentar Field Stories untuk CMS Dashboard.
   Data: public.story_comments (story_id bigint), join field_stories(title_id).
   escapeHtml/showToast di Dashboard.js bersifat IIFE-internal (tidak di window),
   jadi file ini memakai fallback lokal bila tidak tersedia. */
(function () {
    'use strict';

    var commentsCache = [];
    var currentFilter = 'all'; // 'all' | 'pending' | 'approved'
    var searchQuery = '';

    function escapeHtml(str) {
        if (typeof window.escapeHtml === 'function') return window.escapeHtml(str);
        if (str === undefined || str === null || str === '') return '';
        var div = document.createElement('div');
        div.textContent = String(str);
        return div.innerHTML;
    }

    function escapeAttr(str) {
        if (typeof window.escapeAttr === 'function') return window.escapeAttr(str);
        if (str === undefined || str === null || str === '') return '';
        return String(str).replace(/&/g, '&amp;').replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    var toastTimer = null;
    function showToast(message, type) {
        if (typeof window.showToast === 'function') { window.showToast(message, type); return; }
        var toast = document.getElementById('toast');
        var inner = document.getElementById('toast-inner');
        var icon = document.getElementById('toast-icon');
        var text = document.getElementById('toast-text');
        if (!toast || !inner || !icon || !text) return;
        if (toastTimer) clearTimeout(toastTimer);
        text.textContent = message;
        inner.className = 'flex items-center gap-3 px-5 py-3 rounded-xl shadow-lg text-sm font-medium ' +
            (type === 'success' ? 'bg-green-600 text-white' : 'bg-red-500 text-white');
        icon.className = type === 'success' ? 'fas fa-check-circle' : 'fas fa-exclamation-circle';
        toast.classList.remove('hidden');
        toastTimer = setTimeout(function () { toast.classList.add('hidden'); }, 3000);
    }

    function logActivity(action, detail) {
        if (typeof window.addActivityLog !== 'function') return;
        try {
            var p = window.addActivityLog(action, 'story-comments', detail);
            if (p && typeof p.catch === 'function') p.catch(function () { });
        } catch (e) { /* logging is best-effort */ }
    }

    function getClient() {
        return window.supabaseClient || window.supabase || null;
    }

    function storyTitle(row) {
        return (row && row.field_stories && (row.field_stories.title_id || row.field_stories.title)) || '-';
    }

    function formatDate(value) {
        var d = new Date(value);
        if (isNaN(d.getTime())) return '-';
        return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    }

    function truncate(text, max) {
        var s = String(text || '');
        return s.length > max ? s.slice(0, max) + '…' : s;
    }

    function renderSkeletonRows(tbody) {
        var row = '<tr class="border-b border-gray-100 dark:border-[#3A3A44]">' +
            '<td class="px-4 py-3"><div class="h-3.5 w-32 bg-gray-100 dark:bg-white/10 rounded animate-pulse"></div></td>' +
            '<td class="px-4 py-3"><div class="h-3.5 w-24 bg-gray-100 dark:bg-white/10 rounded animate-pulse"></div></td>' +
            '<td class="px-4 py-3"><div class="h-3.5 w-48 bg-gray-100 dark:bg-white/10 rounded animate-pulse"></div></td>' +
            '<td class="px-4 py-3"><div class="h-3.5 w-20 bg-gray-100 dark:bg-white/10 rounded animate-pulse"></div></td>' +
            '<td class="px-4 py-3"><div class="h-5 w-20 bg-gray-100 dark:bg-white/10 rounded-full animate-pulse"></div></td>' +
            '<td class="px-4 py-3"><div class="h-7 w-16 bg-gray-100 dark:bg-white/10 rounded-lg animate-pulse"></div></td></tr>';
        tbody.innerHTML = row + row + row;
    }

    function renderMessageRow(tbody, message) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center py-8 text-sm text-gray-400">' +
            escapeHtml(message) + '</td></tr>';
    }

    function updateCounts() {
        var pending = commentsCache.filter(function (c) { return !c.is_approved; }).length;
        var approved = commentsCache.length - pending;
        var allEl = document.getElementById('story-comments-count-all');
        var pendingEl = document.getElementById('story-comments-count-pending');
        var approvedEl = document.getElementById('story-comments-count-approved');
        if (allEl) allEl.textContent = commentsCache.length;
        if (pendingEl) pendingEl.textContent = pending;
        if (approvedEl) approvedEl.textContent = approved;
        var badge = document.getElementById('count-story-comments-pending');
        if (badge) {
            badge.textContent = pending;
            badge.classList.toggle('hidden', pending === 0);
        }
    }

    function updateFilterButtons() {
        ['all', 'pending', 'approved'].forEach(function (status) {
            var btn = document.getElementById('story-filter-btn-' + status);
            if (!btn) return;
            var isActive = status === currentFilter;
            btn.classList.toggle('bg-[#00A3FF]', isActive);
            btn.classList.toggle('text-white', isActive);
            btn.classList.toggle('bg-gray-100', !isActive);
            btn.classList.toggle('dark:bg-white/10', !isActive);
            btn.classList.toggle('text-gray-600', !isActive);
            btn.classList.toggle('dark:text-gray-300', !isActive);
        });
    }

    function filteredComments() {
        return commentsCache.filter(function (c) {
            if (currentFilter === 'pending' && c.is_approved) return false;
            if (currentFilter === 'approved' && !c.is_approved) return false;
            if (searchQuery) {
                var haystack = (String(c.author_name || '') + ' ' + storyTitle(c)).toLowerCase();
                if (haystack.indexOf(searchQuery) === -1) return false;
            }
            return true;
        });
    }

    function actionButtons(row) {
        var safeId = Number(row.id);
        if (isNaN(safeId)) return '-';
        if (!row.is_approved) {
            return '<span class="inline-flex items-center gap-1.5 whitespace-nowrap">' +
                '<button type="button" title="Setujui" onclick="moderateStoryComment(' + safeId + ',true)" class="px-2 py-1 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-600 text-white transition-colors cursor-pointer"><i class="fas fa-check"></i></button>' +
                '<button type="button" title="Hapus" onclick="deleteStoryComment(' + safeId + ')" class="px-2 py-1 rounded-lg text-xs font-semibold bg-red-500 hover:bg-red-600 text-white transition-colors cursor-pointer"><i class="fas fa-times"></i></button>' +
                '</span>';
        }
        return '<span class="inline-flex items-center gap-1.5 whitespace-nowrap">' +
            '<button type="button" title="Sembunyikan" onclick="moderateStoryComment(' + safeId + ',false)" class="px-2 py-1 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-white transition-colors cursor-pointer"><i class="fas fa-eye-slash"></i></button>' +
            '<button type="button" title="Hapus" onclick="deleteStoryComment(' + safeId + ')" class="px-2 py-1 rounded-lg text-xs font-semibold bg-red-500 hover:bg-red-600 text-white transition-colors cursor-pointer"><i class="fas fa-trash-alt"></i></button>' +
            '</span>';
    }

    function renderRows() {
        var tbody = document.getElementById('story-comments-tbody');
        if (!tbody) return;
        updateCounts();
        updateFilterButtons();
        var rows = filteredComments();
        if (commentsCache.length === 0) {
            renderMessageRow(tbody, 'Belum ada komentar cerita.');
            return;
        }
        if (rows.length === 0) {
            renderMessageRow(tbody, 'Tidak ada komentar yang cocok dengan filter pencarian.');
            return;
        }
        tbody.innerHTML = rows.map(function (row) {
            var badge = row.is_approved
                ? '<span class="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">Disetujui</span>'
                : '<span class="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">Menunggu</span>';
            return '<tr class="border-b border-gray-100 dark:border-[#3A3A44] hover:bg-gray-50 dark:hover:bg-white/5 transition-colors" data-id="' + escapeAttr(row.id) + '">' +
                '<td class="px-4 py-3 text-xs font-semibold text-heading max-w-xs">' + escapeHtml(storyTitle(row)) + '</td>' +
                '<td class="px-4 py-3 text-xs text-heading whitespace-nowrap">' + escapeHtml(row.author_name || '-') + '</td>' +
                '<td class="px-4 py-3 text-xs text-gray-600 dark:text-gray-300" title="' + escapeAttr(row.comment_text || '') + '">' + escapeHtml(truncate(row.comment_text, 80)) + '</td>' +
                '<td class="px-4 py-3 text-xs text-gray-500 whitespace-nowrap">' + escapeHtml(formatDate(row.created_at)) + '</td>' +
                '<td class="px-4 py-3 whitespace-nowrap">' + badge + '</td>' +
                '<td class="px-4 py-3 text-right">' + actionButtons(row) + '</td>' +
                '</tr>';
        }).join('');
    }

    async function loadAndRenderStoryComments(filterStatus) {
        if (filterStatus === 'pending' || filterStatus === 'approved' || filterStatus === 'all') {
            currentFilter = filterStatus;
        }
        var tbody = document.getElementById('story-comments-tbody');
        if (!tbody) return;
        renderSkeletonRows(tbody);
        var sb = getClient();
        if (!sb) {
            commentsCache = [];
            updateCounts();
            renderMessageRow(tbody, 'Koneksi database tidak tersedia. Silakan muat ulang halaman.');
            return;
        }
        try {
            var res = await sb.from('story_comments')
                .select('*, field_stories(title_id)')
                .order('created_at', { ascending: false });
            if (res.error) throw res.error;
            commentsCache = Array.isArray(res.data) ? res.data : [];
            renderRows();
        } catch (e) {
            commentsCache = [];
            updateCounts();
            renderMessageRow(tbody, 'Gagal memuat komentar. Silakan coba lagi.');
        }
    }

    function setStoryCommentFilter(status) {
        currentFilter = (status === 'pending' || status === 'approved') ? status : 'all';
        if (document.getElementById('story-comments-tbody') && commentsCache.length === 0) {
            // Belum pernah dimuat: muat data dengan filter ini.
            var done = loadAndRenderStoryComments(currentFilter);
            if (done && typeof done.catch === 'function') done.catch(function () { });
            return;
        }
        renderRows();
    }

    function filterStoryCommentsBySearch(q) {
        searchQuery = String(q || '').trim().toLowerCase();
        renderRows();
    }

    async function moderateStoryComment(id, shouldApprove) {
        var sb = getClient();
        if (!sb) { showToast('Koneksi database tidak tersedia.', 'error'); return; }
        try {
            var res = await sb.from('story_comments')
                .update({ is_approved: !!shouldApprove })
                .eq('id', id)
                .select();
            if (res.error) throw res.error;
            commentsCache.forEach(function (c) {
                if (Number(c.id) === Number(id)) c.is_approved = !!shouldApprove;
            });
            logActivity('MODERATE_STORY_COMMENT',
                (shouldApprove ? 'Menyetujui' : 'Menyembunyikan') + ' komentar #' + id);
            showToast(shouldApprove ? 'Komentar berhasil disetujui.' : 'Komentar berhasil disembunyikan.', 'success');
            renderRows();
        } catch (e) {
            showToast('Gagal memperbarui komentar. Silakan coba lagi.', 'error');
        }
    }

    async function deleteStoryComment(id) {
        if (!confirm('Hapus komentar ini secara permanen?')) return;
        var sb = getClient();
        if (!sb) { showToast('Koneksi database tidak tersedia.', 'error'); return; }
        try {
            var res = await sb.from('story_comments').delete().eq('id', id);
            if (res.error) throw res.error;
            commentsCache = commentsCache.filter(function (c) { return Number(c.id) !== Number(id); });
            logActivity('DELETE_STORY_COMMENT', 'Menghapus komentar #' + id);
            showToast('Komentar berhasil dihapus.', 'success');
            renderRows();
        } catch (e) {
            showToast('Gagal menghapus komentar. Silakan coba lagi.', 'error');
        }
    }

    window.loadAndRenderStoryComments = loadAndRenderStoryComments;
    window.moderateStoryComment = moderateStoryComment;
    window.deleteStoryComment = deleteStoryComment;
    window.setStoryCommentFilter = setStoryCommentFilter;
    window.filterStoryCommentsBySearch = filterStoryCommentsBySearch;
})();
