/* [v3.2 - ARIEF] Dashboard analytics: tren pendaftaran + distribusi divisi relawan.
   Sumber: localStorage event_registrations & heyyouth_volunteer_registrations.
   volunteerRegistrationsCache di Dashboard.js bersifat IIFE-internal, jadi
   diakses bila tersedia global, selain itu dari localStorage. */
(function () {
    'use strict';

    var CACHE_TTL_MS = 5 * 60 * 1000;
    var DIVISION_COLORS = ['#3B82F6', '#A855F7', '#22C55E', '#F59E0B', '#EC4899', '#14B8A6'];
    var analyticsCache = {}; // daysRange -> { timestamp, payload }

    var registrationChartInstance = null;
    var divisionChartInstance = null;
    window.registrationChartInstance = null;
    window.divisionChartInstance = null;

    function escapeHtml(str) {
        if (typeof window.escapeHtml === 'function') return window.escapeHtml(str);
        if (str === undefined || str === null || str === '') return '';
        var div = document.createElement('div');
        div.textContent = String(str);
        return div.innerHTML;
    }

    function getAnalyticsThemeConfig() {
        var isDark = document.documentElement.classList.contains('dark');
        return {
            isDark: isDark,
            gridColor: isDark ? '#374151' : '#E5E7EB',
            tickColor: isDark ? '#9CA3AF' : '#4B5563'
        };
    }

    function readJsonArray(key) {
        try {
            var parsed = JSON.parse(localStorage.getItem(key) || '[]');
            return Array.isArray(parsed) ? parsed : [];
        } catch (e) {
            return [];
        }
    }

    function getVolunteers() {
        if (typeof volunteerRegistrationsCache !== 'undefined' && Array.isArray(volunteerRegistrationsCache) && volunteerRegistrationsCache.length) {
            return volunteerRegistrationsCache;
        }
        return readJsonArray('heyyouth_volunteer_registrations');
    }

    function parseDate(value) {
        if (value === undefined || value === null || value === '') return null;
        var d = new Date(value);
        return isNaN(d.getTime()) ? null : d;
    }

    function dayKey(d) {
        return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }

    function buildPayload(daysRange) {
        var labels = [];
        var eventCounts = [];
        var volunteerCounts = [];
        var eventByDay = {};
        var volunteerByDay = {};
        var divisionCounts = {};

        var now = new Date();
        var dayKeys = [];
        for (var i = daysRange - 1; i >= 0; i--) {
            var date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
            dayKeys.push(dayKey(date));
            labels.push(date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' }));
        }

        readJsonArray('event_registrations').forEach(function (item) {
            var d = parseDate(item.registeredAt || item.created_at);
            if (!d) return;
            var key = dayKey(d);
            eventByDay[key] = (eventByDay[key] || 0) + 1;
        });

        getVolunteers().forEach(function (item) {
            var d = parseDate(item.submittedAt || item.created_at);
            if (!d) return;
            var key = dayKey(d);
            volunteerByDay[key] = (volunteerByDay[key] || 0) + 1;

            if (dayKeys.indexOf(key) === -1) return;
            var division = String(item.division_1 || item.division_choice || '').trim();
            if (!division) return;
            if (division === '-') division = 'Lainnya';
            divisionCounts[division] = (divisionCounts[division] || 0) + 1;
        });

        var totalEvents = 0;
        var totalVolunteers = 0;
        dayKeys.forEach(function (key) {
            eventCounts.push(eventByDay[key] || 0);
            volunteerCounts.push(volunteerByDay[key] || 0);
            totalEvents += eventByDay[key] || 0;
            totalVolunteers += volunteerByDay[key] || 0;
        });

        var divisionTotal = Object.keys(divisionCounts).reduce(function (sum, k) { return sum + divisionCounts[k]; }, 0);

        return {
            labels: labels,
            eventCounts: eventCounts,
            volunteerCounts: volunteerCounts,
            divisionCounts: divisionCounts,
            divisionTotal: divisionTotal,
            rangeTotal: totalEvents + totalVolunteers
        };
    }

    function destroyCharts() {
        if (registrationChartInstance) { registrationChartInstance.destroy(); registrationChartInstance = null; }
        if (divisionChartInstance) { divisionChartInstance.destroy(); divisionChartInstance = null; }
        window.registrationChartInstance = null;
        window.divisionChartInstance = null;
    }

    function setEmptyState(wrapId, emptyId, showEmpty) {
        var wrap = document.getElementById(wrapId);
        var empty = document.getElementById(emptyId);
        if (wrap) wrap.classList.toggle('hidden', showEmpty);
        if (empty) {
            empty.classList.toggle('hidden', !showEmpty);
            empty.classList.toggle('flex', showEmpty);
        }
    }

    function renderLineChart(payload, theme) {
        var canvas = document.getElementById('chart-registration-trends');
        if (!canvas || typeof Chart === 'undefined') return;
        if (registrationChartInstance) registrationChartInstance.destroy();
        registrationChartInstance = new Chart(canvas.getContext('2d'), {
            type: 'line',
            data: {
                labels: payload.labels,
                datasets: [
                    {
                        label: 'Peserta',
                        data: payload.eventCounts,
                        borderColor: '#3B82F6',
                        backgroundColor: 'rgba(59, 130, 246, 0.12)',
                        fill: true,
                        tension: 0.4,
                        borderWidth: 2,
                        pointRadius: 3,
                        pointBackgroundColor: '#3B82F6'
                    },
                    {
                        label: 'Relawan',
                        data: payload.volunteerCounts,
                        borderColor: '#22C55E',
                        backgroundColor: 'rgba(34, 197, 94, 0.10)',
                        fill: true,
                        tension: 0.4,
                        borderWidth: 2,
                        pointRadius: 3,
                        pointBackgroundColor: '#22C55E'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { mode: 'index', intersect: false },
                plugins: { legend: { labels: { color: theme.tickColor } } },
                scales: {
                    x: { grid: { color: theme.gridColor }, ticks: { color: theme.tickColor } },
                    y: { beginAtZero: true, grid: { color: theme.gridColor }, ticks: { color: theme.tickColor, precision: 0 } }
                }
            }
        });
        window.registrationChartInstance = registrationChartInstance;
    }

    function renderDivisionChart(payload, theme) {
        var canvas = document.getElementById('chart-volunteer-divisions');
        var legend = document.getElementById('volunteer-division-legend');
        var totalEl = document.getElementById('volunteer-division-total');
        var names = Object.keys(payload.divisionCounts);
        var total = names.reduce(function (sum, n) { return sum + payload.divisionCounts[n]; }, 0);
        if (totalEl) totalEl.textContent = total.toLocaleString('id-ID');

        if (legend) {
            legend.innerHTML = names.length ? names.map(function (name, idx) {
                var count = payload.divisionCounts[name];
                var pct = total ? Math.round((count / total) * 100) : 0;
                var color = DIVISION_COLORS[idx % DIVISION_COLORS.length];
                return '<div class="flex items-center gap-2 text-xs">' +
                    '<span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color:' + color + '"></span>' +
                    '<span class="text-heading font-medium truncate">' + escapeHtml(name) + '</span>' +
                    '<span class="ml-auto text-gray-500 dark:text-gray-400 whitespace-nowrap">' + pct + '% · ' + count.toLocaleString('id-ID') + '</span>' +
                    '</div>';
            }).join('') : '';
        }
        if (!canvas || typeof Chart === 'undefined' || total === 0) return;
        if (divisionChartInstance) divisionChartInstance.destroy();
        divisionChartInstance = new Chart(canvas.getContext('2d'), {
            type: 'doughnut',
            data: {
                labels: names,
                datasets: [{
                    data: names.map(function (n) { return payload.divisionCounts[n]; }),
                    backgroundColor: names.map(function (_, idx) { return DIVISION_COLORS[idx % DIVISION_COLORS.length]; }),
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '68%',
                plugins: { legend: { display: false } }
            }
        });
        window.divisionChartInstance = divisionChartInstance;
    }

    function renderDashboardAnalytics(daysRange) {
        var days = (daysRange === 30) ? 30 : 7;
        window.__analyticsDaysRange = days;

        var cached = analyticsCache[days];
        var payload;
        if (cached && (Date.now() - cached.timestamp) < CACHE_TTL_MS) {
            payload = cached.payload;
        } else {
            payload = buildPayload(days);
            analyticsCache[days] = { timestamp: Date.now(), payload: payload };
        }

        var totalEl = document.getElementById('analytics-total-registrations');
        if (totalEl) totalEl.textContent = payload.rangeTotal.toLocaleString('id-ID');
        var rangeLabel = document.getElementById('analytics-range-label');
        if (rangeLabel) rangeLabel.textContent = days + ' Hari';

        var theme = getAnalyticsThemeConfig();
        var trendsEmpty = payload.rangeTotal === 0;
        var divisionsEmpty = payload.divisionTotal === 0 || Object.keys(payload.divisionCounts).length === 0;

        if (trendsEmpty && divisionsEmpty) {
            destroyCharts();
            setEmptyState('chart-registration-trends-wrap', 'chart-registration-trends-empty', true);
            setEmptyState('chart-volunteer-divisions-wrap', 'chart-volunteer-divisions-empty', true);
            var totalCenter = document.getElementById('volunteer-division-total');
            if (totalCenter) totalCenter.textContent = '0';
            var legend = document.getElementById('volunteer-division-legend');
            if (legend) legend.innerHTML = '';
            return;
        }

        setEmptyState('chart-registration-trends-wrap', 'chart-registration-trends-empty', trendsEmpty);
        setEmptyState('chart-volunteer-divisions-wrap', 'chart-volunteer-divisions-empty', divisionsEmpty);
        if (trendsEmpty) {
            if (registrationChartInstance) { registrationChartInstance.destroy(); registrationChartInstance = null; window.registrationChartInstance = null; }
        } else {
            renderLineChart(payload, theme);
        }
        if (divisionsEmpty) {
            if (divisionChartInstance) { divisionChartInstance.destroy(); divisionChartInstance = null; window.divisionChartInstance = null; }
        } else {
            renderDivisionChart(payload, theme);
        }
    }

    function setAnalyticsRange(days, el) {
        var range = (days === 30) ? 30 : 7;
        [7, 30].forEach(function (d) {
            var btn = document.getElementById('analytics-range-' + d);
            if (!btn) return;
            var isActive = d === range;
            btn.classList.toggle('bg-[#00A3FF]', isActive);
            btn.classList.toggle('text-white', isActive);
            btn.classList.toggle('bg-gray-100', !isActive);
            btn.classList.toggle('dark:bg-white/10', !isActive);
            btn.classList.toggle('text-gray-600', !isActive);
            btn.classList.toggle('dark:text-gray-300', !isActive);
        });
        renderDashboardAnalytics(range);
    }

    window.getAnalyticsThemeConfig = getAnalyticsThemeConfig;
    window.renderDashboardAnalytics = renderDashboardAnalytics;
    window.setAnalyticsRange = setAnalyticsRange;
})();
