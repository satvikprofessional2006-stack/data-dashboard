// ============================================================
// APP.JS — Dashboard Logic, Charts & Interactivity
// ============================================================

(() => {
  'use strict';

  // ---------- Global chart defaults ----------
  Chart.defaults.color = '#94a3b8';
  Chart.defaults.borderColor = 'rgba(255,255,255,0.06)';
  Chart.defaults.font.family = "'Inter', sans-serif";
  Chart.defaults.font.size = 12;
  Chart.defaults.plugins.legend.labels.usePointStyle = true;
  Chart.defaults.plugins.legend.labels.pointStyleWidth = 10;

  const chartInstances = {};

  // ---------- Utility ----------
  const $ = sel => document.querySelector(sel);
  const $$ = sel => document.querySelectorAll(sel);
  const median = arr => {
    const s = [...arr].sort((a, b) => a - b);
    const mid = Math.floor(s.length / 2);
    return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
  };
  const q1 = arr => {
    const s = [...arr].sort((a, b) => a - b);
    return s[Math.floor(s.length * 0.25)];
  };
  const q3 = arr => {
    const s = [...arr].sort((a, b) => a - b);
    return s[Math.floor(s.length * 0.75)];
  };
  const fmt = n => n == null ? '–' : n.toLocaleString('en-IN');

  // ============================================================
  // 1. OVERVIEW KPI CARDS
  // ============================================================
  function renderKPIs() {
    const kpis = [
      { icon: '📁', value: AUDIT.total, label: 'Total Records', cls: 'blue' },
      { icon: '📊', value: AUDIT.columns, label: 'Total Columns', cls: 'blue' },
      { icon: '🕳️', value: AUDIT.totalMissing, label: 'Missing Values', cls: 'red' },
      { icon: '📑', value: AUDIT.exactDups + AUDIT.nearDups, label: 'Duplicate Records', cls: 'amber' },
      { icon: '⚠️', value: AUDIT.outlierCount, label: 'Outliers Detected', cls: 'red' },
    ];
    const grid = $('#kpiGrid');
    grid.innerHTML = kpis.map(k => `
      <div class="kpi-card kpi-card--${k.cls} animate-in">
        <span class="kpi-card__icon">${k.icon}</span>
        <div class="kpi-card__value">${fmt(k.value)}</div>
        <div class="kpi-card__label">${k.label}</div>
      </div>
    `).join('');
  }

  // ============================================================
  // 2. OUTLIER CHARTS
  // ============================================================
  function renderOutlierCharts() {
    // --- Price Box Plot (simulated with bar + error bar) ---
    const prices = AUDIT.prices;
    const pMin = Math.min(...prices);
    const pQ1 = q1(prices);
    const pMed = median(prices);
    const pQ3 = q3(prices);
    const pMax = Math.max(...prices);

    chartInstances.priceBox = new Chart($('#canvasPriceBox'), {
      type: 'bar',
      data: {
        labels: ['Price (₹)'],
        datasets: [
          {
            label: 'Q1 → Median',
            data: [pMed - pQ1],
            backgroundColor: 'rgba(239, 68, 68, 0.6)',
            borderColor: 'rgba(239, 68, 68, 0.8)',
            borderWidth: 1,
            borderSkipped: false,
            base: pQ1,
          },
          {
            label: 'Median → Q3',
            data: [pQ3 - pMed],
            backgroundColor: 'rgba(239, 68, 68, 0.3)',
            borderColor: 'rgba(239, 68, 68, 0.8)',
            borderWidth: 1,
            borderSkipped: false,
            base: pMed,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: true, position: 'bottom' },
          tooltip: {
            callbacks: {
              title: () => 'Price Distribution',
              label: () => `Min: ₹${fmt(pMin)} | Q1: ₹${fmt(pQ1)} | Med: ₹${fmt(pMed)} | Q3: ₹${fmt(pQ3)} | Max: ₹${fmt(pMax)}`,
            },
          },
          annotation: {
            annotations: {
              minLine: { type: 'line', xMin: pMin, xMax: pMin, borderColor: '#ef4444', borderWidth: 2, borderDash: [4, 4], label: { display: true, content: `Min: ₹${fmt(pMin)}`, position: 'start', font: { size: 10 } } },
              maxLine: { type: 'line', xMin: pMax, xMax: pMax, borderColor: '#ef4444', borderWidth: 2, borderDash: [4, 4], label: { display: true, content: `Max: ₹${fmt(pMax)}`, position: 'end', font: { size: 10 } } },
            },
          },
        },
        scales: {
          x: { title: { display: true, text: 'Price (₹)' }, grid: { color: 'rgba(255,255,255,0.04)' } },
          y: { display: false },
        },
      },
    });

    // --- RAM Box Plot ---
    const rams = AUDIT.rams;
    const rMin = Math.min(...rams);
    const rQ1 = q1(rams);
    const rMed = median(rams);
    const rQ3 = q3(rams);
    const rMax = Math.max(...rams);

    chartInstances.ramBox = new Chart($('#canvasRAMBox'), {
      type: 'bar',
      data: {
        labels: ['RAM (GB)'],
        datasets: [
          {
            label: 'Q1 → Median',
            data: [rMed - rQ1],
            backgroundColor: 'rgba(239, 68, 68, 0.6)',
            borderColor: 'rgba(239, 68, 68, 0.8)',
            borderWidth: 1,
            base: rQ1,
          },
          {
            label: 'Median → Q3',
            data: [rQ3 - rMed],
            backgroundColor: 'rgba(239, 68, 68, 0.3)',
            borderColor: 'rgba(239, 68, 68, 0.8)',
            borderWidth: 1,
            base: rMed,
          },
        ],
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: true, position: 'bottom' },
          tooltip: {
            callbacks: {
              title: () => 'RAM Distribution',
              label: () => `Min: ${rMin} | Q1: ${rQ1} | Med: ${rMed} | Q3: ${rQ3} | Max: ${rMax} GB`,
            },
          },
          annotation: {
            annotations: {
              outlier: {
                type: 'label',
                xValue: rMax + 2,
                yValue: 0,
                content: ['⚠ Outlier: 1024 GB'],
                color: '#ef4444',
                font: { size: 11, weight: 'bold' },
              },
            },
          },
        },
        scales: {
          x: { title: { display: true, text: 'RAM (GB)' }, grid: { color: 'rgba(255,255,255,0.04)' } },
          y: { display: false },
        },
      },
    });

    // --- Weight vs RAM Scatter ---
    const scatterData = DATASET
      .filter(r => r.Ram != null && r.Weight != null)
      .map(r => ({
        x: r.Weight,
        y: r.Ram,
        id: r.id,
        company: r.Company,
        isOutlier: r.Ram === 1024 || r.Weight === 99,
      }));

    const normal = scatterData.filter(d => !d.isOutlier);
    const outliers = scatterData.filter(d => d.isOutlier);

    chartInstances.weightRam = new Chart($('#canvasWeightRAM'), {
      type: 'scatter',
      data: {
        datasets: [
          {
            label: 'Normal',
            data: normal,
            backgroundColor: 'rgba(245, 158, 11, 0.5)',
            borderColor: 'rgba(245, 158, 11, 0.7)',
            pointRadius: 3,
            pointHoverRadius: 6,
          },
          {
            label: 'Outlier',
            data: outliers,
            backgroundColor: 'rgba(239, 68, 68, 0.9)',
            borderColor: '#ef4444',
            pointRadius: 8,
            pointHoverRadius: 12,
            pointStyle: 'triangle',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          tooltip: {
            callbacks: {
              label: ctx => {
                const d = ctx.raw;
                return `ID: ${d.id} | ${d.company} | Weight: ${d.x}kg | RAM: ${d.y}GB`;
              },
            },
          },
          legend: { position: 'bottom' },
        },
        scales: {
          x: { title: { display: true, text: 'Weight (kg)' }, grid: { color: 'rgba(255,255,255,0.04)' } },
          y: { title: { display: true, text: 'RAM (GB)' }, grid: { color: 'rgba(255,255,255,0.04)' } },
        },
      },
    });

    // --- Outlier Table ---
    const flagged = DATASET.filter(r => r.Ram === 1024 || r.Weight === 99 || r.Price === 1);
    const tbody = $('#outlierTableBody');
    tbody.innerHTML = flagged.map(r => `
      <tr>
        <td>${r.id}</td>
        <td>${r.Company}</td>
        <td>${r.Ram === 1024 ? '<span class="badge badge--red">1024 GB ⚠</span>' : (r.Ram ?? '–')}</td>
        <td>${r.Weight === 99 ? '<span class="badge badge--red">99 kg ⚠</span>' : (r.Weight ?? '–')}</td>
        <td>${r.Price === 1 ? '<span class="badge badge--red">₹1 ⚠</span>' : '₹' + fmt(r.Price)}</td>
        <td><span class="annotation">Outlier</span></td>
      </tr>
    `).join('');
  }

  // ============================================================
  // 3. FORMATTING & STANDARDIZATION
  // ============================================================
  function renderFormatting() {
    const issues = [
      { before: 'Delll', after: 'Dell', count: 0 },
      { before: 'H P', after: 'HP', count: 0 },
      { before: 'Lenovoo', after: 'Lenovo', count: 0 },
    ];
    issues.forEach(iss => {
      iss.count = DATASET.filter(r => r.Company === iss.before).length;
    });

    const tbody = $('#formattingTableBody');
    tbody.innerHTML = issues.map(i => `
      <tr>
        <td><span style="color:var(--red);font-weight:600;text-decoration:line-through;">${i.before}</span></td>
        <td style="text-align:center;color:var(--text-muted);font-size:1.2rem;">→</td>
        <td><span style="color:var(--green);font-weight:600;">${i.after}</span></td>
        <td>${i.count}</td>
        <td><span class="badge badge--amber">Affects Grouping</span></td>
      </tr>
    `).join('');

    // Before/After bar chart
    const labels = issues.map(i => i.before + ' → ' + i.after);
    chartInstances.formatting = new Chart($('#canvasFormatting'), {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Before (Incorrect)',
            data: issues.map(i => i.count),
            backgroundColor: 'rgba(239, 68, 68, 0.6)',
            borderColor: 'rgba(239, 68, 68, 0.8)',
            borderWidth: 1,
            borderRadius: 6,
          },
          {
            label: 'After (Corrected)',
            data: issues.map(i => 0),
            backgroundColor: 'rgba(34, 197, 94, 0.6)',
            borderColor: 'rgba(34, 197, 94, 0.8)',
            borderWidth: 1,
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom' } },
        scales: {
          y: { title: { display: true, text: 'Count' }, grid: { color: 'rgba(255,255,255,0.04)' } },
          x: { grid: { display: false } },
        },
      },
    });
  }

  // ============================================================
  // 4. DEDUPLICATION
  // ============================================================
  function renderDuplicates() {
    $('#kpiExactDups').textContent = AUDIT.exactDups;
    $('#kpiNearDups').textContent = AUDIT.nearDups;
    $('#kpiCleanRecords').textContent = AUDIT.total - AUDIT.exactDups - AUDIT.nearDups;

    // Table
    const dups = DATASET.filter(r => r._duplicate || r._nearDuplicate).slice(0, 10);
    const tbody = $('#dupTableBody');
    tbody.innerHTML = dups.map(r => `
      <tr>
        <td>${r.id}</td>
        <td>${r.Company}</td>
        <td>${r.TypeName}</td>
        <td>${r.Ram ?? '–'}</td>
        <td>₹${fmt(r.Price)}</td>
        <td>${r._duplicate ? '<span class="badge badge--red">Exact Dup</span>' : '<span class="badge badge--amber">Near Dup</span>'}</td>
      </tr>
    `).join('');

    // Donut
    chartInstances.dupDonut = new Chart($('#canvasDupDonut'), {
      type: 'doughnut',
      data: {
        labels: ['Clean Records', 'Exact Duplicates', 'Near Duplicates'],
        datasets: [{
          data: [AUDIT.total - AUDIT.exactDups - AUDIT.nearDups, AUDIT.exactDups, AUDIT.nearDups],
          backgroundColor: [
            'rgba(34, 197, 94, 0.7)',
            'rgba(239, 68, 68, 0.7)',
            'rgba(245, 158, 11, 0.7)',
          ],
          borderColor: [
            'rgba(34, 197, 94, 1)',
            'rgba(239, 68, 68, 1)',
            'rgba(245, 158, 11, 1)',
          ],
          borderWidth: 2,
          hoverOffset: 12,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '60%',
        plugins: {
          legend: { position: 'bottom' },
          tooltip: {
            callbacks: {
              label: ctx => `${ctx.label}: ${ctx.raw} (${((ctx.raw / AUDIT.total) * 100).toFixed(1)}%)`,
            },
          },
        },
      },
    });
  }

  // ============================================================
  // 5. MISSING DATA
  // ============================================================
  function renderMissing() {
    const cols = Object.keys(AUDIT.missingByCol).filter(c => AUDIT.missingByCol[c] > 0);
    const vals = cols.map(c => AUDIT.missingByCol[c]);

    chartInstances.missing = new Chart($('#canvasMissing'), {
      type: 'bar',
      data: {
        labels: cols,
        datasets: [{
          label: 'Missing Values',
          data: vals,
          backgroundColor: vals.map(v =>
            v >= 30 ? 'rgba(239, 68, 68, 0.7)' :
            v >= 15 ? 'rgba(245, 158, 11, 0.7)' :
            'rgba(59, 130, 246, 0.7)'
          ),
          borderColor: vals.map(v =>
            v >= 30 ? 'rgba(239, 68, 68, 1)' :
            v >= 15 ? 'rgba(245, 158, 11, 1)' :
            'rgba(59, 130, 246, 1)'
          ),
          borderWidth: 1,
          borderRadius: 6,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: ctx => `${ctx.label}: ${ctx.raw} missing (${((ctx.raw / AUDIT.total) * 100).toFixed(1)}%)`,
            },
          },
        },
        scales: {
          y: { title: { display: true, text: 'Missing Count' }, grid: { color: 'rgba(255,255,255,0.04)' } },
          x: { grid: { display: false } },
        },
      },
    });

    // Completeness cards
    const allCols = ['Company', 'TypeName', 'Ram', 'Weight', 'Price', 'CPU', 'GPU', 'OS', 'IPS', 'Touchscreen', 'Ppi'];
    const container = $('#completenessCards');
    container.innerHTML = allCols.map(c => {
      const miss = AUDIT.missingByCol[c] || 0;
      const pct = ((1 - miss / AUDIT.total) * 100).toFixed(1);
      const color = pct >= 99 ? 'green' : pct >= 95 ? 'blue' : 'red';
      return `
        <div style="display:flex;align-items:center;gap:12px;padding:8px 0;border-bottom:1px solid rgba(255,255,255,0.06);">
          <span style="width:90px;font-size:0.82rem;font-weight:500;color:var(--text-secondary);">${c}</span>
          <div class="progress-bar" style="flex:1;">
            <div class="progress-bar__fill progress-bar__fill--${color}" style="width:${pct}%"></div>
          </div>
          <span style="width:50px;text-align:right;font-size:0.82rem;font-weight:600;color:var(--${color});">${pct}%</span>
          <span style="width:60px;text-align:right;font-size:0.75rem;color:var(--text-muted);">${miss} miss</span>
        </div>
      `;
    }).join('');
  }

  // ============================================================
  // 6. CATEGORICAL
  // ============================================================
  function renderCategorical() {
    // Company distribution
    const compEntries = Object.entries(AUDIT.companyDist).sort((a, b) => b[1] - a[1]);
    const compLabels = compEntries.map(e => e[0]);
    const compVals = compEntries.map(e => e[1]);
    const isBad = name => ['Delll', 'H P', 'Lenovoo'].includes(name);

    chartInstances.company = new Chart($('#canvasCompany'), {
      type: 'bar',
      data: {
        labels: compLabels,
        datasets: [{
          label: 'Count',
          data: compVals,
          backgroundColor: compLabels.map(l =>
            isBad(l) ? 'rgba(239, 68, 68, 0.7)' : 'rgba(139, 92, 246, 0.6)'
          ),
          borderColor: compLabels.map(l =>
            isBad(l) ? 'rgba(239, 68, 68, 1)' : 'rgba(139, 92, 246, 0.9)'
          ),
          borderWidth: 1,
          borderRadius: 4,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        onClick: (evt, els) => {
          if (els.length) {
            const label = compLabels[els[0].index];
            showDrillDown(label);
          }
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              afterLabel: ctx => isBad(ctx.label) ? '⚠ Inconsistent name' : '',
            },
          },
        },
        scales: {
          y: { title: { display: true, text: 'Count' }, grid: { color: 'rgba(255,255,255,0.04)' } },
          x: { grid: { display: false }, ticks: { maxRotation: 45 } },
        },
      },
    });

    // OS distribution (with Mac OS highlighting)
    const osEntries = Object.entries(AUDIT.osDist).sort((a, b) => b[1] - a[1]);
    const osLabels = osEntries.map(e => e[0]);
    const osVals = osEntries.map(e => e[1]);
    const isOsBad = l => l === 'Mac OS';

    chartInstances.os = new Chart($('#canvasOS'), {
      type: 'bar',
      data: {
        labels: osLabels,
        datasets: [{
          label: 'Count',
          data: osVals,
          backgroundColor: osLabels.map(l => isOsBad(l) ? 'rgba(239, 68, 68, 0.7)' : 'rgba(6, 182, 212, 0.6)'),
          borderColor: osLabels.map(l => isOsBad(l) ? 'rgba(239, 68, 68, 1)' : 'rgba(6, 182, 212, 0.9)'),
          borderWidth: 1,
          borderRadius: 4,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              afterLabel: ctx => isOsBad(ctx.label) ? '⚠ Inconsistent naming (should be macOS)' : '',
            },
          },
        },
        scales: {
          y: { title: { display: true, text: 'Count' }, grid: { color: 'rgba(255,255,255,0.04)' } },
          x: { grid: { display: false } },
        },
      },
    });

    // Touchscreen Distribution (Pie)
    const ctxTouch = $('#canvasTouchscreen')?.getContext('2d');
    if (ctxTouch && AUDIT.touchDist) {
      chartInstances.touchscreen = new Chart(ctxTouch, {
        type: 'pie',
        data: {
          labels: Object.keys(AUDIT.touchDist),
          datasets: [{
            data: Object.values(AUDIT.touchDist),
            backgroundColor: ['rgba(245, 158, 11, 0.6)', 'rgba(59, 130, 246, 0.6)'],
            borderColor: ['rgba(245, 158, 11, 0.9)', 'rgba(59, 130, 246, 0.9)'],
            borderWidth: 2,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'right' },
          },
        },
      });
    }

    // CPU Brand distribution
    const ctxCPU = $('#canvasCPUBrand')?.getContext('2d');
    if (ctxCPU && AUDIT.cpuDist) {
      const cpuEntries = Object.entries(AUDIT.cpuDist).sort((a, b) => b[1] - a[1]);
      chartInstances.cpuBrand = new Chart(ctxCPU, {
        type: 'bar',
        data: {
          labels: cpuEntries.map(e => e[0]),
          datasets: [{
            label: 'Count',
            data: cpuEntries.map(e => e[1]),
            backgroundColor: 'rgba(59, 130, 246, 0.6)',
            borderColor: 'rgba(59, 130, 246, 0.9)',
            borderWidth: 1,
            borderRadius: 6,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            y: { title: { display: true, text: 'Count' }, grid: { color: 'rgba(255,255,255,0.04)' } },
            x: { grid: { display: false } },
          },
        },
      });
    }
  }

  // ============================================================
  // 7. TRENDS
  // ============================================================
  function renderTrends() {
    // Price histogram
    const prices = AUDIT.prices;
    const binSize = 5000;
    const maxPrice = 175000;
    const bins = [];
    const binLabels = [];
    for (let lo = 0; lo < maxPrice; lo += binSize) {
      const hi = lo + binSize;
      bins.push(prices.filter(p => p >= lo && p < hi).length);
      binLabels.push(`₹${(lo / 1000).toFixed(0)}K`);
    }

    chartInstances.priceHist = new Chart($('#canvasPriceHist'), {
      type: 'bar',
      data: {
        labels: binLabels,
        datasets: [{
          label: 'Count',
          data: bins,
          backgroundColor: 'rgba(59, 130, 246, 0.6)',
          borderColor: 'rgba(59, 130, 246, 0.8)',
          borderWidth: 1,
          borderRadius: 2,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          annotation: {
            annotations: {
              seg1: { type: 'label', xValue: 3, yValue: Math.max(...bins) - 5, content: ['Budget'], color: '#94a3b8', font: { size: 10 } },
              seg2: { type: 'label', xValue: 10, yValue: Math.max(...bins) - 10, content: ['Mid-range'], color: '#94a3b8', font: { size: 10 } },
              seg3: { type: 'label', xValue: 20, yValue: Math.max(...bins) - 5, content: ['Premium'], color: '#94a3b8', font: { size: 10 } },
            },
          },
        },
        scales: {
          y: { title: { display: true, text: 'Count' }, grid: { color: 'rgba(255,255,255,0.04)' } },
          x: { title: { display: true, text: 'Price' }, grid: { display: false }, ticks: { maxRotation: 45 } },
        },
      },
    });

    // Weight vs Price scatter
    const wpData = DATASET
      .filter(r => r.Weight != null && r.Price != null && r.Weight < 10 && r.Price > 1)
      .map(r => ({ x: r.Weight, y: r.Price, company: r.Company }));

    chartInstances.weightPrice = new Chart($('#canvasWeightPrice'), {
      type: 'scatter',
      data: {
        datasets: [{
          label: 'Laptops',
          data: wpData,
          backgroundColor: 'rgba(139, 92, 246, 0.4)',
          borderColor: 'rgba(139, 92, 246, 0.6)',
          pointRadius: 3,
          pointHoverRadius: 7,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: ctx => `${ctx.raw.company} | Weight: ${ctx.raw.x}kg | ₹${fmt(ctx.raw.y)}`,
            },
          },
        },
        scales: {
          x: { title: { display: true, text: 'Weight (kg)' }, grid: { color: 'rgba(255,255,255,0.04)' } },
          y: { title: { display: true, text: 'Price (₹)' }, grid: { color: 'rgba(255,255,255,0.04)' } },
        },
      },
    });

    // Price vs RAM scatter
    const ctxPR = $('#canvasPriceRAM')?.getContext('2d');
    if (ctxPR) {
      const prData = DATASET
        .filter(r => r.Ram != null && r.Price != null && r.Ram < 128 && r.Price > 1)
        .map(r => ({ x: r.Ram, y: r.Price, company: r.Company }));

      chartInstances.priceRAM = new Chart(ctxPR, {
        type: 'scatter',
        data: {
          datasets: [{
            label: 'Laptops',
            data: prData,
            backgroundColor: 'rgba(245, 158, 11, 0.4)',
            borderColor: 'rgba(245, 158, 11, 0.6)',
            pointRadius: 4,
            pointHoverRadius: 8,
          }],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: ctx => `${ctx.raw.company} | RAM: ${ctx.raw.x}GB | ₹${fmt(ctx.raw.y)}`,
              },
            },
          },
          scales: {
            x: { title: { display: true, text: 'RAM (GB)' }, grid: { color: 'rgba(255,255,255,0.04)' } },
            y: { title: { display: true, text: 'Price (₹)' }, grid: { color: 'rgba(255,255,255,0.04)' } },
          },
        },
      });
    }

    // Median price by company (top 10)
    const cleanData = DATASET.filter(r => r.Price != null && r.Price > 1 && !['Delll', 'H P', 'Lenovoo'].includes(r.Company));
    const groupedByCompany = {};
    cleanData.forEach(r => {
      if (!groupedByCompany[r.Company]) groupedByCompany[r.Company] = [];
      groupedByCompany[r.Company].push(r.Price);
    });
    const medianByCompany = Object.entries(groupedByCompany)
      .map(([name, prices]) => ({ name, median: median(prices), count: prices.length }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)
      .sort((a, b) => b.median - a.median);

    chartInstances.medianCompany = new Chart($('#canvasMedianCompany'), {
      type: 'bar',
      data: {
        labels: medianByCompany.map(d => d.name),
        datasets: [{
          label: 'Median Price (₹)',
          data: medianByCompany.map(d => d.median),
          backgroundColor: 'rgba(245, 158, 11, 0.65)',
          borderColor: 'rgba(245, 158, 11, 0.9)',
          borderWidth: 1,
          borderRadius: 6,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: ctx => `Median: ₹${fmt(ctx.raw)} (${medianByCompany[ctx.dataIndex].count} laptops)`,
            },
          },
        },
        scales: {
          y: { title: { display: true, text: 'Median Price (₹)' }, grid: { color: 'rgba(255,255,255,0.04)' } },
          x: { grid: { display: false }, ticks: { maxRotation: 45 } },
        },
      },
    });

    // Median price by type
    const groupedByType = {};
    cleanData.forEach(r => {
      if (!groupedByType[r.TypeName]) groupedByType[r.TypeName] = [];
      groupedByType[r.TypeName].push(r.Price);
    });
    const medianByType = Object.entries(groupedByType)
      .map(([name, prices]) => ({ name, median: median(prices) }))
      .sort((a, b) => b.median - a.median);

    chartInstances.medianType = new Chart($('#canvasMedianType'), {
      type: 'bar',
      data: {
        labels: medianByType.map(d => d.name),
        datasets: [{
          label: 'Median Price (₹)',
          data: medianByType.map(d => d.median),
          backgroundColor: 'rgba(20, 184, 166, 0.65)',
          borderColor: 'rgba(20, 184, 166, 0.9)',
          borderWidth: 1,
          borderRadius: 6,
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: ctx => `Median: ₹${fmt(ctx.raw)}`,
            },
          },
        },
        scales: {
          y: { title: { display: true, text: 'Median Price (₹)' }, grid: { color: 'rgba(255,255,255,0.04)' } },
          x: { grid: { display: false } },
        },
      },
    });
  }

  // ============================================================
  // FILTERS
  // ============================================================
  function populateFilters() {
    const compSet = [...new Set(DATASET.map(r => r.Company).filter(Boolean))].sort();
    const osSet = [...new Set(DATASET.map(r => r.OS).filter(Boolean))].sort();

    const compSel = $('#filterCompany');
    compSet.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c;
      opt.textContent = c;
      compSel.appendChild(opt);
    });

    const osSel = $('#filterOS');
    osSet.forEach(o => {
      const opt = document.createElement('option');
      opt.value = o;
      opt.textContent = o;
      osSel.appendChild(opt);
    });
  }

  function applyFilters() {
    const company = $('#filterCompany').value;
    const os = $('#filterOS').value;
    const ramMin = parseInt($('#filterRAMMin').value);
    const ramMax = parseInt($('#filterRAMMax').value);
    const priceMax = parseInt($('#filterPriceMax').value);

    let filtered = DATASET.filter(r => {
      if (company !== 'all' && r.Company !== company) return false;
      if (os !== 'all' && r.OS !== os) return false;
      if (r.Ram != null && (r.Ram < ramMin || r.Ram > ramMax)) return false;
      if (r.Price != null && r.Price > priceMax) return false;
      return true;
    });

    // Update KPIs with filtered data
    const missing = ['Company', 'TypeName', 'Ram', 'Weight', 'Price', 'CPU', 'GPU', 'OS', 'IPS', 'Touchscreen', 'Ppi', 'SSD', 'HDD']
      .reduce((sum, col) => sum + filtered.filter(r => r[col] == null || r[col] === '').length, 0);
    const dups = filtered.filter(r => r._duplicate).length;
    const nearDups = filtered.filter(r => r._nearDuplicate).length;
    const outlierCount = filtered.filter(r => r.Ram === 1024 || r.Weight === 99 || r.Price === 1).length;

    const kpis = [
      { icon: '📁', value: filtered.length, label: 'Filtered Records', cls: 'blue' },
      { icon: '📊', value: 14, label: 'Total Columns', cls: 'blue' },
      { icon: '🕳️', value: missing, label: 'Missing Values', cls: 'red' },
      { icon: '📑', value: dups + nearDups, label: 'Duplicate Records', cls: 'amber' },
      { icon: '⚠️', value: outlierCount, label: 'Outliers Detected', cls: 'red' },
    ];

    const grid = $('#kpiGrid');
    grid.innerHTML = kpis.map(k => `
      <div class="kpi-card kpi-card--${k.cls} animate-in">
        <span class="kpi-card__icon">${k.icon}</span>
        <div class="kpi-card__value">${fmt(k.value)}</div>
        <div class="kpi-card__label">${k.label}</div>
      </div>
    `).join('');
  }

  // ============================================================
  // NAV TABS
  // ============================================================
  function setupNavTabs() {
    const sections = {
      overview: ['sec-overview'],
      outliers: ['sec-outliers'],
      formatting: ['sec-formatting'],
      duplicates: ['sec-duplicates'],
      missing: ['sec-missing'],
      categorical: ['sec-categorical'],
      trends: ['sec-trends'],
      insights: ['sec-insights', 'sec-recommendations'],
    };

    const allSections = $$('.section');

    $$('.nav-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        $$('.nav-tab').forEach(t => t.classList.remove('nav-tab--active'));
        tab.classList.add('nav-tab--active');

        const section = tab.dataset.section;
        if (section === 'all') {
          allSections.forEach(s => s.style.display = '');
        } else {
          const show = sections[section] || [];
          allSections.forEach(s => {
            s.style.display = show.includes(s.id) ? '' : 'none';
          });
        }
      });
    });
  }

  // ============================================================
  // DRILL-DOWN
  // ============================================================
  function showDrillDown(company) {
    const overlay = $('#drillOverlay');
    const title = $('#drillTitle');
    const content = $('#drillContent');

    const recs = DATASET.filter(r => r.Company === company);
    const prices = recs.filter(r => r.Price != null && r.Price > 1).map(r => r.Price);
    const avgPrice = prices.length ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length) : 0;
    const missingCount = recs.filter(r =>
      r.Ram == null || r.Weight == null || r.Price == null
    ).length;

    title.textContent = `${company} — Detailed Breakdown`;
    content.innerHTML = `
      <div class="kpi-grid" style="margin-bottom:20px;">
        <div class="kpi-card kpi-card--blue">
          <div class="kpi-card__value" style="font-size:1.5rem;">${recs.length}</div>
          <div class="kpi-card__label">Records</div>
        </div>
        <div class="kpi-card kpi-card--green">
          <div class="kpi-card__value" style="font-size:1.5rem;">₹${fmt(avgPrice)}</div>
          <div class="kpi-card__label">Avg Price</div>
        </div>
        <div class="kpi-card kpi-card--red">
          <div class="kpi-card__value" style="font-size:1.5rem;">${missingCount}</div>
          <div class="kpi-card__label">Missing Values</div>
        </div>
      </div>
      <table class="audit-table">
        <thead>
          <tr><th>ID</th><th>Type</th><th>RAM</th><th>Weight</th><th>Price</th><th>OS</th></tr>
        </thead>
        <tbody>
          ${recs.slice(0, 15).map(r => `
            <tr>
              <td>${r.id}</td>
              <td>${r.TypeName}</td>
              <td>${r.Ram ?? '–'}</td>
              <td>${r.Weight ?? '–'}</td>
              <td>${r.Price != null ? '₹' + fmt(r.Price) : '–'}</td>
              <td>${r.OS ?? '–'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      ${recs.length > 15 ? '<p style="padding:12px 0;color:var(--text-muted);font-size:0.8rem;">Showing first 15 of ' + recs.length + ' records</p>' : ''}
    `;

    overlay.classList.add('drill-overlay--active');
  }

  function setupDrillDown() {
    $('#drillClose').addEventListener('click', () => {
      $('#drillOverlay').classList.remove('drill-overlay--active');
    });
    $('#drillOverlay').addEventListener('click', e => {
      if (e.target === $('#drillOverlay')) {
        $('#drillOverlay').classList.remove('drill-overlay--active');
      }
    });
  }

  // ============================================================
  // INIT
  // ============================================================
  function init() {
    renderKPIs();
    renderOutlierCharts();
    renderFormatting();
    renderDuplicates();
    renderMissing();
    renderCategorical();
    renderTrends();
    populateFilters();
    setupNavTabs();
    setupDrillDown();

    $('#applyFilters').addEventListener('click', applyFilters);
    $('#resetFilters').addEventListener('click', () => {
      $('#filterCompany').value = 'all';
      $('#filterOS').value = 'all';
      $('#filterRAMMin').value = '0';
      $('#filterRAMMax').value = '9999';
      $('#filterPriceMax').value = '999999';
      renderKPIs();
    });

    // Intersection Observer for animations
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('animate-in');
        }
      });
    }, { threshold: 0.1 });

    $$('.chart-card, .rec-card').forEach(el => observer.observe(el));
  }

  document.addEventListener('DOMContentLoaded', init);
})();
