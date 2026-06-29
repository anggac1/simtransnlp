/* ==========================================
   SIM-TRANS DASHBOARD INTERACTIVE ENGINE
   ========================================== */

document.addEventListener('DOMContentLoaded', () => {
    // 1. DATA CONFIGURATIONS
    const regionData = {
        'papua-tengah': {
            name: 'Papua Tengah',
            score: '52.38',
            status: 'Highest Priority / Spatial Isolation Zone',
            islandId: 'island-papua'
        },
        'kalimantan-timur': {
            name: 'Kalimantan Timur',
            score: '48.75',
            status: 'Balanced Critical Zone',
            islandId: 'island-kalimantan'
        },
        'jawa-barat': {
            name: 'Jawa Barat',
            score: '39.21',
            status: 'Social Disproportion Zone',
            islandId: 'island-jawa'
        },
        'kep-riau': {
            name: 'Kep. Riau',
            score: '38.12',
            status: 'Moderate Vulnerability',
            islandId: 'island-kep-riau'
        },
        'papua': {
            name: 'Papua',
            score: '30.00',
            status: 'Base Vulnerability Zone',
            islandId: 'island-papua'
        }
    };

    const nlpData = {
        alpha: {
            corpusText: 'Kami memiliki komitmen <span class="pos-tag adj-puffery" data-tag="ADJ: Puffery">kuat</span> untuk terus menjadi pionir yang <span class="pos-tag adj-puffery" data-tag="ADJ: Puffery">unggul</span> dalam pengelolaan lingkungan hidup nasional. Melalui rencana pembangunan <span class="pos-tag adj-puffery" data-tag="ADJ: Puffery">strategis</span>, kami menghadirkan kontribusi <span class="pos-tag adj-puffery" data-tag="ADJ: Puffery">istimewa</span> bagi masa depan sirkular ketenagakerjaan daerah.',
            pufferyWords: [
                { word: 'kuat', category: 'Puffery / Subjektif', freq: 5, score: '0.88' },
                { word: 'unggul', category: 'Puffery / Hiperbola', freq: 4, score: '0.92' },
                { word: 'strategis', category: 'Puffery / Vague', freq: 3, score: '0.75' },
                { word: 'istimewa', category: 'Puffery / Subjektif', freq: 2, score: '0.85' }
            ],
            sds: {
                corporate: 0.82,
                accountability: -1.00,
                discrepancy: 1.82,
                triggered: true,
                desc: 'Pemberitahuan Sistem: Anomali skor sentimen melebihi ambang kritis (+0.810). Korporasi mengklaim kedaulatan pekerja penuh secara publik (+0.82), namun data investigasi lapangan mencatat konflik pemutusan hubungan kerja sepihak secara masif (-1.00).'
            }
        },
        beta: {
            corpusText: 'Penerapan operasional kami didasarkan pada audit pihak ketiga yang <span class="pos-tag adj-puffery" data-tag="ADJ: Puffery">kredibel</span>. Meskipun menghadapi tantangan teknis yang <span class="pos-tag adj-puffery" data-tag="ADJ: Puffery">rumit</span>, kami berupaya mencapai standar yang <span class="pos-tag adj-puffery" data-tag="ADJ: Puffery">optimal</span> dengan data emisi dan penyerapan tenaga kerja lokal yang terbuka secara berkala.',
            pufferyWords: [
                { word: 'kredibel', category: 'Verified Claim', freq: 2, score: '0.35' },
                { word: 'rumit', category: 'Objective Condition', freq: 1, score: '0.20' },
                { word: 'optimal', category: 'Puffery / Vague', freq: 2, score: '0.62' }
            ],
            sds: {
                corporate: 0.25,
                accountability: -0.15,
                discrepancy: 0.40,
                triggered: false,
                desc: 'Pemberitahuan Sistem: Tingkat sentimen berada dalam batas wajar. Klaim formal korporasi (+0.25) sejalan dengan temuan media independen (-0.15). Tidak mendeteksi adanya inflasi linguistik yang mengarah pada bias informasi lingkungan.'
            }
        }
    };

    let activeRegionKey = 'papua-tengah';
    let routingActive = false;

    // 2. DOM ELEMENTS
    const tableRows = document.querySelectorAll('.interactive-row');
    const mapIslands = document.querySelectorAll('.map-island, .map-island-circle');
    const mapTooltip = document.getElementById('map-tooltip');
    const selectedTargetRegionText = document.getElementById('selected-target-region');
    
    const btnTriggerRouting = document.getElementById('btn-trigger-routing');
    const routingStatus = document.getElementById('routing-status');
    const routeLines = document.querySelectorAll('.routing-path');
    
    const corpTabs = document.querySelectorAll('.corp-tab');
    const nlpTextCorpus = document.getElementById('nlp-text-corpus');
    const pufferyTableBody = document.getElementById('puffery-table-body');
    
    const barCorporate = document.getElementById('bar-corporate');
    const barAccountability = document.getElementById('bar-accountability');
    const valCorporate = document.getElementById('val-corporate');
    const valAccountability = document.getElementById('val-accountability');
    const sdsValueNum = document.getElementById('sds-value-num');
    const greenwashingAlarm = document.getElementById('greenwashing-alarm');
    const alarmTextDesc = document.getElementById('alarm-text-desc');
    
    const substitutionSlider = document.getElementById('substitution-slider');
    const substitutionRateVal = document.getElementById('substitution-rate-val');
    const sliderTargetDisplay = document.getElementById('slider-target-display');
    const tkaDependencyVal = document.getElementById('tka-dependency-val');
    const sovereigntyTimelineVal = document.getElementById('sovereignty-timeline-val');
    const gaugeFill = document.getElementById('gauge-fill');

    // 3. TABLE-MAP SYNCHRONIZATION FUNCTION
    function selectRegion(regionKey) {
        if (!regionData[regionKey]) return;
        activeRegionKey = regionKey;
        const data = regionData[regionKey];

        // Update Table Rows
        tableRows.forEach(row => {
            if (row.getAttribute('data-region') === regionKey) {
                row.classList.add('active');
            } else {
                row.classList.remove('active');
            }
        });

        // Update Map Islands (Selected state)
        mapIslands.forEach(island => {
            island.classList.remove('selected');
            // Remove highlighting classes first
            island.classList.remove('highlight-papua-tengah', 'highlight-kalimantan-timur', 'highlight-jawa-barat');
        });

        // Add highlight classes based on score heatmap
        Object.keys(regionData).forEach(key => {
            const r = regionData[key];
            const el = document.getElementById(r.islandId);
            if (el) {
                el.classList.add(`highlight-${key}`);
            }
        });

        const activeIsland = document.getElementById(data.islandId);
        if (activeIsland) {
            activeIsland.classList.add('selected');
        }

        // Update Control Panel Text
        selectedTargetRegionText.innerText = `${data.name} (${data.score})`;
    }

    // Table Row Clicks
    tableRows.forEach(row => {
        row.addEventListener('click', () => {
            const regionKey = row.getAttribute('data-region');
            selectRegion(regionKey);
        });
    });

    // Map Island Clicks
    mapIslands.forEach(island => {
        island.addEventListener('click', () => {
            const id = island.getAttribute('id');
            // Find region key matching this islandId
            const regionKey = Object.keys(regionData).find(key => regionData[key].islandId === id);
            if (regionKey) {
                selectRegion(regionKey);
            }
        });

        // Tooltip Hover Effects
        island.addEventListener('mousemove', (e) => {
            const id = island.getAttribute('id');
            const regionKey = Object.keys(regionData).find(key => regionData[key].islandId === id);
            if (regionKey) {
                const data = regionData[regionKey];
                mapTooltip.style.opacity = '1';
                mapTooltip.innerHTML = `<strong>${data.name}</strong><br>Priority Score: ${data.score}<br><span style="color: #FF6B00; font-size: 0.7rem;">${data.status}</span>`;
                
                // Position tooltip near cursor
                const rect = e.currentTarget.getBoundingClientRect();
                const parentRect = e.currentTarget.parentElement.getBoundingClientRect();
                const x = e.clientX - parentRect.left + 15;
                const y = e.clientY - parentRect.top + 15;
                mapTooltip.style.left = `${x}px`;
                mapTooltip.style.top = `${y}px`;
            }
        });

        island.addEventListener('mouseleave', () => {
            mapTooltip.style.opacity = '0';
        });
    });

    // 4. CIRCULAR ROUTING LOGIC TOOL
    btnTriggerRouting.addEventListener('click', () => {
        routingActive = !routingActive;
        
        if (routingActive) {
            routingStatus.innerText = 'AKTIF';
            routingStatus.className = 'status-badge badge-active';
            btnTriggerRouting.classList.add('active');
            btnTriggerRouting.querySelector('.btn-text').innerText = 'HENTIKAN ALOKASI';
            
            // Activate SVG path animations
            routeLines.forEach(line => line.classList.add('active'));
        } else {
            routingStatus.innerText = 'NON-AKTIF';
            routingStatus.className = 'status-badge badge-inactive';
            btnTriggerRouting.classList.remove('active');
            btnTriggerRouting.querySelector('.btn-text').innerText = 'PICU ALOKASI SIRKULAR';
            
            // Deactivate SVG path animations
            routeLines.forEach(line => line.classList.remove('active'));
        }
    });

    // 5. NLP PORTAL: CORP TAB SWITCHER & SDS CHART UPDATES
    function updateNLPModule(corpKey) {
        const data = nlpData[corpKey];
        if (!data) return;

        // Update active tab button
        corpTabs.forEach(tab => {
            if (tab.getAttribute('data-corp') === corpKey) {
                tab.classList.add('active');
            } else {
                tab.classList.remove('active');
            }
        });

        // Update corpus text
        nlpTextCorpus.innerHTML = data.corpusText;

        // Update puffery frequency table
        pufferyTableBody.innerHTML = '';
        data.pufferyWords.forEach(item => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td class="font-bold text-orange">${item.word}</td>
                <td><span class="info-badge">${item.category}</span></td>
                <td class="text-right monospace">${item.freq}</td>
                <td class="text-right monospace font-bold text-yellow">${item.score}</td>
            `;
            pufferyTableBody.appendChild(row);
        });

        // Update SDS Dual-Axis Chart
        // Chart baseline y is 120 (0.0). Max height is 90 pixels (representing 1.0 or -1.0)
        const scaleFactor = 90;
        
        // Corporate Frame (positive value)
        const corpVal = data.sds.corporate;
        const corpHeight = Math.abs(corpVal) * scaleFactor;
        const corpY = 120 - corpHeight;
        
        barCorporate.setAttribute('height', corpHeight);
        barCorporate.setAttribute('y', corpY);
        valCorporate.setAttribute('y', corpY - 10);
        valCorporate.textContent = corpVal > 0 ? `+${corpVal.toFixed(2)}` : corpVal.toFixed(2);
        
        // Accountability Frame (negative value)
        const accVal = data.sds.accountability;
        const accHeight = Math.abs(accVal) * scaleFactor;
        
        barAccountability.setAttribute('height', accHeight);
        barAccountability.setAttribute('y', 120); // starts at zero line and goes down
        valAccountability.setAttribute('y', 120 + accHeight + 15);
        valAccountability.textContent = accVal.toFixed(2);

        // Update Alarm Panel
        sdsValueNum.textContent = `+${data.sds.discrepancy.toFixed(2)}`;
        alarmTextDesc.textContent = data.sds.desc;

        if (data.sds.triggered) {
            greenwashingAlarm.className = 'alarm-panel triggered';
            greenwashingAlarm.style.borderColor = 'rgba(255, 59, 48, 0.6)';
            greenwashingAlarm.style.backgroundColor = 'rgba(255, 59, 48, 0.08)';
            greenwashingAlarm.querySelector('.alarm-title').textContent = 'GREENWASHING DETECTED';
            greenwashingAlarm.querySelector('.alarm-title').style.color = 'var(--color-red)';
            greenwashingAlarm.querySelector('.alarm-icon').textContent = '⚠️';
            sdsValueNum.style.color = 'var(--color-red)';
        } else {
            greenwashingAlarm.className = 'alarm-panel';
            greenwashingAlarm.style.borderColor = 'rgba(0, 230, 118, 0.4)';
            greenwashingAlarm.style.backgroundColor = 'rgba(0, 230, 118, 0.04)';
            greenwashingAlarm.querySelector('.alarm-title').textContent = 'CREDIBILITY VALIDATED';
            greenwashingAlarm.querySelector('.alarm-title').style.color = 'var(--color-green)';
            greenwashingAlarm.querySelector('.alarm-icon').textContent = '✅';
            sdsValueNum.style.color = 'var(--color-green)';
        }
    }

    corpTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const corpKey = tab.getAttribute('data-corp');
            updateNLPModule(corpKey);
        });
    });

    // 6. LOCAL TALENT SUBSTITUTION SLIDER & GAUGE
    function updateSubstitutionRate(rate) {
        // Update texts
        substitutionRateVal.innerText = `${rate}%`;
        sliderTargetDisplay.innerText = `${rate}%`;
        
        // Update TKA Dependency
        const tkaDep = 100 - rate;
        tkaDependencyVal.innerText = `${tkaDep}%`;
        if (tkaDep > 50) {
            tkaDependencyVal.className = 'info-val text-orange';
        } else {
            tkaDependencyVal.className = 'info-val text-green';
        }

        // Update sovereignty timeline (simulation logic)
        // sovereignty timeline decreases as substitution rate increases
        const years = ((100 - rate) / 11.2).toFixed(1);
        sovereigntyTimelineVal.innerText = `${years} Tahun`;

        // Update SVG Gauge
        // Total circumference of r=50 circle is 2 * PI * 50 = 314.15
        const circumference = 314.15;
        const offset = circumference - (rate / 100) * circumference;
        gaugeFill.style.strokeDashoffset = offset;

        // Adjust gauge color based on rate
        if (rate < 45) {
            gaugeFill.style.stroke = 'var(--color-red)';
        } else if (rate < 75) {
            gaugeFill.style.stroke = 'var(--color-yellow)';
        } else {
            gaugeFill.style.stroke = 'var(--color-green)';
        }
    }

    substitutionSlider.addEventListener('input', (e) => {
        const rate = parseInt(e.target.value);
        updateSubstitutionRate(rate);
    });

    // 7. INITIAL RUN
    selectRegion(activeRegionKey);
    updateNLPModule('alpha');
    updateSubstitutionRate(35);
});
