
/* ==========================================
   DEVOPSHUB - INTERACTIVE DASHBOARD
   Prometheus + Application Health Monitoring
========================================== */

document.addEventListener('DOMContentLoaded', () => {

    // ======================================
    // DOM ELEMENTS
    // ======================================

    const elements = {
        menuToggle: document.getElementById('menu-toggle'),
        navMenu: document.getElementById('nav-menu'),

        statusDot: document.getElementById('status-dot'),
        statusText: document.getElementById('status-text'),
        statusMessage: document.getElementById('status-message'),
        healthLabel: document.getElementById('health-label'),
        lastChecked: document.getElementById('last-checked'),

        totalRequests: document.getElementById('total-requests'),
        cpuUsage: document.getElementById('cpu-usage'),
        memoryUsage: document.getElementById('memory-usage'),
        appUptime: document.getElementById('app-uptime'),

        refreshAll: document.getElementById('refresh-all'),
        analyticsUpdated: document.getElementById('analytics-updated'),

        requestsChart: document.getElementById('requests-chart'),
        resourcesChart: document.getElementById('resources-chart')
    };

    // ======================================
    // DASHBOARD HISTORY
    // ======================================

    const history = {
        requests: [],
        cpu: [],
        memory: [],
        labels: []
    };

    const MAX_POINTS = 15;

    let lastMetrics = null;

    // ======================================
    // HELPER FUNCTIONS
    // ======================================

    function updateText(element, value) {
        if (element) {
            element.textContent = value;
        }
    }

    function animateNumber(element, newValue, decimals = 0) {

        if (!element || !Number.isFinite(newValue)) return;

        const startValue = Number(element.dataset.value || 0);
        const difference = newValue - startValue;
        const duration = 500;
        const startTime = performance.now();

        function animate(currentTime) {

            const progress = Math.min(
                (currentTime - startTime) / duration,
                1
            );

            const eased = 1 - Math.pow(1 - progress, 3);

            const currentValue =
                startValue + difference * eased;

            element.textContent =
                currentValue.toFixed(decimals);

            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                element.dataset.value = newValue;
                element.textContent = newValue.toFixed(decimals);
            }
        }

        requestAnimationFrame(animate);
    }

    function formatUptime(seconds) {

        if (!Number.isFinite(seconds) || seconds < 0) {
            return '--';
        }

        const days = Math.floor(seconds / 86400);
        const hours = Math.floor((seconds % 86400) / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = Math.floor(seconds % 60);

        if (days > 0) {
            return `${days}d ${hours}h ${minutes}m`;
        }

        if (hours > 0) {
            return `${hours}h ${minutes}m`;
        }

        if (minutes > 0) {
            return `${minutes}m ${secs}s`;
        }

        return `${secs}s`;
    }

    // ======================================
    // APPLICATION HEALTH CHECK
    // ======================================

    async function checkHealth() {

        try {

            const response = await fetch('/health', {
                cache: 'no-store'
            });

            if (!response.ok) {
                throw new Error('Health check failed');
            }

            const data = await response.json();

            elements.statusDot?.classList.remove('offline');
            elements.statusDot?.classList.add('online');

            updateText(elements.statusText, 'Application Online');
            updateText(
                elements.statusMessage,
                data.message || 'Application is healthy'
            );

            updateText(elements.healthLabel, 'ONLINE');

        } catch (error) {

            elements.statusDot?.classList.remove('online');
            elements.statusDot?.classList.add('offline');

            updateText(elements.statusText, 'Application Offline');
            updateText(
                elements.statusMessage,
                'Unable to connect to application'
            );

            updateText(elements.healthLabel, 'OFFLINE');

            console.error('Health check error:', error);

        }

        updateText(
            elements.lastChecked,
            'Last checked: ' + new Date().toLocaleTimeString()
        );
    }

    // ======================================
    // FETCH PROMETHEUS ANALYTICS
    // ======================================

    async function fetchAnalytics() {

        try {

            const response = await fetch('/api/analytics', {
                cache: 'no-store'
            });

            if (!response.ok) {
                throw new Error(
                    `Analytics request failed: ${response.status}`
                );
            }

            const data = await response.json();

            if (data.error) {
                throw new Error(data.error);
            }

            const requests = Number(data.totalRequests);
            const cpu = Number(data.cpuUsage);
            const memory = Number(data.memoryUsage);
            const uptime = Number(data.uptime);

            if (![requests, cpu, memory, uptime].every(Number.isFinite)) {
                throw new Error('Invalid analytics data received');
            }

            // Update metric cards

            animateNumber(elements.totalRequests, requests, 0);

            animateNumber(
                elements.cpuUsage,
                Math.max(0, cpu),
                2
            );

            animateNumber(
                elements.memoryUsage,
                memory / (1024 * 1024),
                2
            );

            updateText(
                elements.appUptime,
                formatUptime(uptime)
            );

            // Store real data for charts

            lastMetrics = {
                requests,
                cpu: Math.max(0, cpu),
                memory: memory / (1024 * 1024)
            };

            addHistory(lastMetrics);

            drawCharts();

            updateText(
                elements.analyticsUpdated,
                'Last updated: ' + new Date().toLocaleTimeString()
            );

        } catch (error) {

            console.error('Analytics error:', error);

            updateText(
                elements.analyticsUpdated,
                'Unable to retrieve analytics. Check Prometheus connection.'
            );
        }
    }

    // ======================================
    // STORE CHART HISTORY
    // ======================================

    function addHistory(data) {

        history.requests.push(data.requests);
        history.cpu.push(data.cpu);
        history.memory.push(data.memory);

        history.labels.push(
            new Date().toLocaleTimeString()
        );

        if (history.requests.length > MAX_POINTS) {

            history.requests.shift();
            history.cpu.shift();
            history.memory.shift();
            history.labels.shift();

        }
    }

    // ======================================
    // DRAW CHART
    // ======================================

    function drawLineChart(canvas, datasets, unit = '') {

        if (!canvas) return;

        const context = canvas.getContext('2d');

        const rect = canvas.getBoundingClientRect();

        if (!rect.width || !rect.height) return;

        const width = rect.width;
        const height = rect.height;

        const ratio = window.devicePixelRatio || 1;

        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);

        context.setTransform(ratio, 0, 0, ratio, 0, 0);

        context.clearRect(0, 0, width, height);

        const padding = {
            top: 15,
            bottom: 28,
            left: 42,
            right: 12
        };

        const chartWidth =
            width - padding.left - padding.right;

        const chartHeight =
            height - padding.top - padding.bottom;

        // Grid lines

        context.strokeStyle = 'rgba(148,163,184,0.12)';
        context.lineWidth = 1;

        context.font = '10px Inter, sans-serif';
        context.fillStyle = '#94a3b8';

        for (let i = 0; i <= 4; i++) {

            const y = padding.top + (chartHeight / 4) * i;

            context.beginPath();
            context.moveTo(padding.left, y);
            context.lineTo(width - padding.right, y);
            context.stroke();

            context.fillText(
                String(4 - i),
                8,
                y + 3
            );
        }

        // Empty chart

        if (!datasets.length || !datasets[0].values.length) {

            context.fillStyle = '#94a3b8';
            context.textAlign = 'center';

            context.fillText(
                'Collecting monitoring data...',
                width / 2,
                height / 2
            );

            return;
        }

        context.textAlign = 'left';

        datasets.forEach(dataset => {

            const values = dataset.values;

            const maxValue = Math.max(...values, 1);

            const minValue = Math.min(0, ...values);

            const range = maxValue - minValue || 1;

            const points = values.map((value, index) => {

                const x = padding.left +
                    (values.length === 1
                        ? chartWidth / 2
                        : (index / (values.length - 1)) * chartWidth);

                const y = padding.top +
                    chartHeight -
                    ((value - minValue) / range) * chartHeight;

                return { x, y };
            });

            // Area fill

            if (points.length > 1) {

                const gradient = context.createLinearGradient(
                    0,
                    padding.top,
                    0,
                    height
                );

                gradient.addColorStop(
                    0,
                    dataset.color.replace('1)', '0.22)')
                );

                gradient.addColorStop(
                    1,
                    dataset.color.replace('1)', '0)')
                );

                context.beginPath();

                context.moveTo(
                    points[0].x,
                    height - padding.bottom
                );

                points.forEach(point => {
                    context.lineTo(point.x, point.y);
                });

                context.lineTo(
                    points[points.length - 1].x,
                    height - padding.bottom
                );

                context.closePath();

                context.fillStyle = gradient;
                context.fill();
            }

            // Draw line

            context.beginPath();

            points.forEach((point, index) => {

                if (index === 0) {
                    context.moveTo(point.x, point.y);
                } else {
                    context.lineTo(point.x, point.y);
                }
            });

            context.strokeStyle = dataset.color;
            context.lineWidth = 2.5;
            context.lineJoin = 'round';
            context.lineCap = 'round';
            context.stroke();

            // Draw latest point

            const lastPoint = points[points.length - 1];

            context.beginPath();
            context.arc(lastPoint.x, lastPoint.y, 4, 0, Math.PI * 2);

            context.fillStyle = dataset.color;
            context.fill();
        });

        // Time labels

        context.fillStyle = '#94a3b8';
        context.font = '9px Inter, sans-serif';

        const labelCount = Math.min(history.labels.length, 3);

        for (let i = 0; i < labelCount; i++) {

            const index = labelCount === 1
                ? 0
                : Math.round(
                    i * (history.labels.length - 1) /
                    (labelCount - 1)
                );

            const x = padding.left +
                (history.labels.length === 1
                    ? chartWidth / 2
                    : index / (history.labels.length - 1) * chartWidth);

            context.textAlign = 'center';

            context.fillText(
                history.labels[index],
                x,
                height - 5
            );
        }
    }

    // ======================================
    // RENDER BOTH CHARTS
    // ======================================

    function drawCharts() {

        drawLineChart(
            elements.requestsChart,
            [{
                values: history.requests,
                color: 'rgba(56,189,248,1)'
            }]
        );

        // CPU and memory use separate normalized
        // visual scales to make both trends visible.

        const maxCPU = Math.max(...history.cpu, 1);
        const maxMemory = Math.max(...history.memory, 1);

        drawLineChart(
            elements.resourcesChart,
            [
                {
                    values: history.cpu.map(
                        value => (value / maxCPU) * 100
                    ),
                    color: 'rgba(167,139,250,1)'
                },
                {
                    values: history.memory.map(
                        value => (value / maxMemory) * 100
                    ),
                    color: 'rgba(52,211,153,1)'
                }
            ]
        );
    }

    // ======================================
    // MOBILE NAVIGATION
    // ======================================

    elements.menuToggle?.addEventListener('click', () => {

        elements.navMenu?.classList.toggle('open');

    });

    elements.navMenu?.querySelectorAll('a').forEach(link => {

        link.addEventListener('click', () => {
            elements.navMenu.classList.remove('open');
        });

    });

    // ======================================
    // REFRESH BUTTON
    // ======================================

    async function refreshDashboard() {

        if (elements.refreshAll) {
            elements.refreshAll.textContent = '↻ Refreshing...';
            elements.refreshAll.disabled = true;
        }

        await Promise.all([
            checkHealth(),
            fetchAnalytics()
        ]);

        if (elements.refreshAll) {
            elements.refreshAll.textContent = '↻ Refresh Data';
            elements.refreshAll.disabled = false;
        }
    }

    elements.refreshAll?.addEventListener(
        'click',
        refreshDashboard
    );

    // ======================================
    // AUTOMATIC MONITORING
    // ======================================

    async function startDashboard() {

        await refreshDashboard();

        // Refresh monitoring every 5 seconds

        setInterval(() => {
            checkHealth();
            fetchAnalytics();
        }, 5000);
    }

    // Redraw charts on window resize

    window.addEventListener('resize', drawCharts);

    // Start dashboard

    startDashboard();

});
