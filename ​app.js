const CONFIG = {
  dnsTargets: [
    { id: 'dns-google', label: 'Google DNS (8.8.8.8)', url: 'https://dns.google/resolve?name=example.com' },
    { id: 'dns-cf', label: 'Cloudflare DNS (1.1.1.1)', url: 'https://1.1.1.1/cdn-cgi/trace' },
    { id: 'dns-quad9', label: 'Quad9 DNS (9.9.9.9)', url: 'https://dns.quad9.net:5053/dns-query?name=example.com' },
    { id: 'dns-opendns', label: 'OpenDNS Cisco (208.67.222.222)', url: 'https://doh.opendns.com/dns-query?name=example.com' },
    { id: 'dns-adguard', label: 'AdGuard DNS (94.140.14.14)', url: 'https://dns.adguard-dns.com/dns-query?name=example.com' },
    { id: 'dns-nextdns', label: 'NextDNS (45.90.28.0)', url: 'https://dns.nextdns.io' }
  ],
  appTargets: [
    { id: 'game-light', label: 'Game Ringan', url: 'https://cloudflare.com/cdn-cgi/trace' },
    { id: 'game-heavy', label: 'Game Berat', url: 'https://www.cloudflare.com/cdn-cgi/trace' },
    { id: 'sosmed', label: 'Sosmed', url: 'https://api.github.com' },
    { id: 'tiktok', label: 'TikTok', url: 'https://www.tiktok.com/favicon.ico' },
    { id: 'youtube', label: 'YouTube', url: 'https://www.youtube.com/favicon.ico' }
  ],
  videoResolutions: [
    { res: '240p', minMbps: 0.6, maxPing: 350 },
    { res: '360p', minMbps: 1.2, maxPing: 280 },
    { res: '480p', minMbps: 2.5, maxPing: 220 },
    { res: '720p', minMbps: 5.0, maxPing: 150 },
    { res: '1080p', minMbps: 12.0, maxPing: 110 },
    { res: '2160p', minMbps: 28.0, maxPing: 80 }
  ],
  checklistItems: [
    { id: 'h-high', group: 'Ketinggian', title: 'Posisi router cukup tinggi (tidak di lantai)', desc: 'Diletakkan di rak tinggi atau posisi lebih tinggi dari penghalang.' },
    { id: 'h-clear', group: 'Ketinggian', title: 'Melewati halangan rendah di sekitar', desc: 'Tidak terhalang tembok rendah, pagar, atau meja pendek.' },
    { id: 'b-wall', group: 'Blocking', title: 'Minim dinding beton tebal atau logam', desc: 'Menghindari posisi di balik tembok tebal, besi/seng, atau sudut sempit.' },
    { id: 'b-foliage', group: 'Blocking', title: 'Tidak tertutup pepohonan lebat', desc: 'Mengurangi redaman daun/ranting saat cuaca lembap atau hujan.' },
    { id: 'b-open', group: 'Blocking', title: 'Arah jalur sinyal relatif terbuka', desc: 'Tidak terhimpit benda padat atau terkurung ruang tertutup.' },
    { id: 'w-sync', group: 'Cuaca & RF', title: 'Siap disesuaikan saat cuaca & RSRP/SNR turun', desc: 'Dinaikkan atau digeser ke titik minim blocking saat hujan/hujan petir.' }
  ],
  distanceGuides: [
    { id: 'd-5ghz', tag: '5 GHz', title: 'Router ke HP / Laptop / Streaming HD–4K', range: 'Ideal 1 – 8 m', note: 'Kecepatan tinggi, lebih sensitif terhadap dinding/blocking.' },
    { id: 'd-24ghz', tag: '2.4 GHz', title: 'Router ke Perangkat Ruangan Lain / IoT', range: 'Ideal 1 – 15 m', note: 'Jangkauan lebih luas dan menembus sekat ringan lebih baik.' },
    { id: 'd-intf', tag: 'Anti Gangguan', title: 'Router ke Perangkat Elektronik Besar', range: 'Min. 1.5 – 2 m', note: 'Jauhkan dari perangkat pemicu interferensi listrik/RF.' },
    { id: 'd-height', tag: 'Ketinggian', title: 'Ketinggian Router dari Lantai', range: 'Min. 1.5 m (Ideal 2.0–3.0 m)', note: 'Posisi lebih tinggi & minim blocking membantu menjaga RSRP, RSRQ & SNR.' }
  ],
  defaultLocation: {
    lat: -7.5306,
    lon: 110.5964,
    name: 'Boyolali Kota, Jawa Tengah',
    timezone: 'Asia/Jakarta'
  },
  storage: {
    reports: 'netcheck_pro_reports_v3',
    checklist: 'netcheck_pro_checklist_v3'
  }
};

const state = {
  activeTab: 'speed',
  locationMode: 'auto',
  location: { ...CONFIG.defaultLocation },
  weather: {
    condition: 'Memuat...',
    tempC: null,
    humidity: null,
    windKmh: null,
    isSevere: false,
    hourly: []
  },
  rf: {
    rsrp: -88,
    rsrq: -10,
    snr: 12,
    rssi: -64,
    isWeak: false
  },
  speed: {
    scaleMbps: 50,
    downloadMbps: null,
    uploadMbps: null,
    pingMs: null,
    jitterMs: null,
    stabilityPct: null
  },
  signalClass: 'Belum Diuji',
  maxVideoRes: 'Belum diuji',
  videoStatuses: [],
  targetResults: {},
  chart: {
    type: 'bar',
    metric: 'download'
  },
  prefs: {
    timeFormat: '24h',
    dateFormat: 'DMY',
    distanceUnit: 'm',
    speedUnit: 'Mbps'
  },
  filter: {
    query: '',
    signal: 'ALL'
  }
};

const $ = id => document.getElementById(id);

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function setRunning(running) {
  $('statusPill').textContent = running ? 'Menguji...' : 'Siap';
  $('statusPill').className = `pill ${running ? 'running' : 'idle'}`;
  document.querySelectorAll('button').forEach(btn => {
    btn.disabled = running;
  });
}

function setFeedback(msg, cls = 'muted') {
  $('reportFeedback').textContent = msg;
  $('reportFeedback').className = cls === 'muted' ? 'muted' : `muted ${cls}`;
}

// --- Floating Pill Bottom Bar Tab Switcher ---
function setActiveTab(tabName, scrollTop = true) {
  state.activeTab = tabName;
  document.querySelectorAll('.floating-dock .dock-btn').forEach(btn => {
    btn.classList.toggle('is-active', btn.dataset.tab === tabName);
  });
  document.querySelectorAll('.tab-group[data-tab-panel]').forEach(panel => {
    panel.hidden = panel.dataset.tabPanel !== tabName;
  });
  if (scrollTop) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  if (tabName === 'usage') {
    renderHistoryChart();
  }
}

// --- Waktu & Global Settings ---
function formatSpeedDisplay(mbps) {
  if (mbps === null || mbps === undefined) return '- Mbps';
  if (state.prefs.speedUnit === 'Kbps') return `${Math.round(mbps * 1000)} Kbps`;
  return `${mbps} Mbps`;
}

function updateClockAndPrefs() {
  const tz = state.location.timezone || 'Asia/Jakarta';
  const now = new Date();
  const use12h = state.prefs.timeFormat === '12h';

  try {
    const tStr = now.toLocaleTimeString('id-ID', {
      timeZone: tz,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: use12h
    });
    const shortZone = tz.split('/')[1]?.replace('_', ' ') || tz;
    $('clockBadge').textContent = `${tStr} (${shortZone})`;
  } catch {
    $('clockBadge').textContent = now.toLocaleTimeString('id-ID', { hour12: use12h });
  }

  const day = String(now.getDate()).padStart(2, '0');
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const year = now.getFullYear();
  const formattedDate = state.prefs.dateFormat === 'MDY' ? `${month}/${day}/${year}` : `${day}/${month}/${year}`;
  if ($('optDateFormat')) {
    $('optDateFormat').options[0].textContent = `DD/MM/YYYY (${formattedDate})`;
  }

  if ($('settingsLatVal')) $('settingsLatVal').textContent = Number(state.location.lat).toFixed(4);
  if ($('settingsLonVal')) $('settingsLonVal').textContent = Number(state.location.lon).toFixed(4);
  if ($('connServerName')) $('connServerName').textContent = `${state.location.name} (${state.location.timezone})`;

  if (state.speed.downloadMbps !== null) {
    $('dlSpeed').textContent = formatSpeedDisplay(state.speed.downloadMbps);
  }
  if (state.speed.uploadMbps !== null) {
    $('ulSpeed').textContent = formatSpeedDisplay(state.speed.uploadMbps);
  }

  updateDistanceGuide(state.weather.isSevere, state.rf.isWeak);
}

// --- Lokasi & Cuaca Langsung ---
function weatherTextFromCode(code) {
  if (code === 0) return 'Cerah';
  if ([1, 2, 3].includes(code)) return 'Berawan';
  if ([45, 48].includes(code)) return 'Berkabut';
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return 'Hujan';
  if ([95, 96, 99].includes(code)) return 'Hujan Petir';
  return `Cuaca (${code})`;
}

function isSevereWeatherText(text) {
  return /hujan|petir/i.test(String(text || ''));
}

function renderLocationInfo() {
  $('locNameText').textContent = `${state.location.name} (${state.locationMode === 'auto' ? 'Otomatis' : 'Non-Otomatis'})`;
  $('locMetaText').textContent = `${Number(state.location.lat).toFixed(4)}, ${Number(state.location.lon).toFixed(4)} · ${state.location.timezone}`;
  updateClockAndPrefs();
}

async function fetchWeatherAndHourly() {
  renderLocationInfo();
  $('weatherCurrentBox').innerHTML = '<p class="muted">Mengambil cuaca langsung &amp; prakiraan per jam...</p>';

  const { lat, lon, timezone } = state.location;
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code&timezone=${encodeURIComponent(timezone || 'auto')}&forecast_days=1`;

  try {
    const res = await fetch(url);
    const data = await res.json();
    const cur = data.current || {};
    const cond = weatherTextFromCode(cur.weather_code);
    const severe = isSevereWeatherText(cond);

    const hourlyRows = [];
    if (data.hourly && Array.isArray(data.hourly.time)) {
      const nowHour = new Date().getHours();
      for (let i = 0; i < data.hourly.time.length && hourlyRows.length < 6; i++) {
        const iso = data.hourly.time[i];
        const hr = Number(iso.slice(11, 13));
        if (hr >= nowHour) {
          const hCond = weatherTextFromCode(data.hourly.weather_code[i]);
          hourlyRows.push({
            time: iso.slice(11, 16),
            tempC: data.hourly.temperature_2m[i],
            condition: hCond,
            severe: isSevereWeatherText(hCond)
          });
        }
      }
    }

    state.weather = {
      condition: cond,
      tempC: cur.temperature_2m,
      humidity: cur.relative_humidity_2m,
      windKmh: cur.wind_speed_10m,
      isSevere: severe,
      hourly: hourlyRows
    };
  } catch {
    state.weather = {
      condition: 'Berawan (Fallback)',
      tempC: 28,
      humidity: 78,
      windKmh: 10,
      isSevere: false,
      hourly: []
    };
  }

  renderWeather();
  syncRfAnalysisAndGuidance();
  renderQrCodeCard();
}

function renderWeather() {
  const w = state.weather;
  const badge = w.isSevere
    ? ' <span class="badge poor">Cuaca Buruk / Hujan</span>'
    : ' <span class="badge good">Cuaca Aman</span>';

  $('weatherCurrentBox').innerHTML = `
    <div><strong>Kondisi Saat Ini: ${escapeHtml(w.condition)}</strong>${badge}</div>
    <div class="muted">Suhu: ${w.tempC ?? '-'}°C · Kelembapan: ${w.humidity ?? '-'}% · Angin: ${w.windKmh ?? '-'} km/j</div>
  `;

  $('weatherHourlyList').innerHTML = w.hourly.map(h => `
    <div class="hour-card">
      <div class="hour-time">${escapeHtml(h.time)}</div>
      <div>${escapeHtml(h.tempC)}°C</div>
      <div class="${h.severe ? 'hour-alert' : 'muted'}">${escapeHtml(h.condition)}</div>
    </div>
  `).join('');
}

function detectLocationAndWeather() {
  if (state.locationMode === 'manual') return fetchWeatherAndHourly();

  return new Promise(resolve => {
    if (!navigator.geolocation) {
      state.location = { ...CONFIG.defaultLocation };
      fetchWeatherAndHourly().finally(resolve);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      pos => {
        state.location = {
          lat: Number(pos.coords.latitude.toFixed(4)),
          lon: Number(pos.coords.longitude.toFixed(4)),
          name: 'Lokasi GPS Aktif',
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Jakarta'
        };
        fetchWeatherAndHourly().finally(resolve);
      },
      () => {
        state.location = { ...CONFIG.defaultLocation };
        fetchWeatherAndHourly().finally(resolve);
      },
      { timeout: 6000 }
    );
  });
}

// --- Metrik RF, Saran Pindah Router & Analisis Jaringan ---
function estimateRfValues() {
  const preset = $('rfPresetSelect').value;
  if (preset === 'strong') return { rsrp: -82, rsrq: -9, snr: 16, rssi: -58 };
  if (preset === 'fair') return { rsrp: -92, rsrq: -12, snr: 9, rssi: -67 };
  if (preset === 'weak-rain') return { rsrp: -102, rsrq: -15, snr: 4, rssi: -76 };
  if (preset === 'storm') return { rsrp: -109, rsrq: -17, snr: 1, rssi: -82 };

  const dl = state.speed.downloadMbps ?? 14;
  const ping = state.speed.pingMs ?? 75;
  const rainDrop = state.weather.isSevere ? 7 : 0;

  let rsrp = -86;
  if (dl < 5 || ping > 160) rsrp = -104;
  else if (dl < 15 || ping > 100) rsrp = -95;
  rsrp -= rainDrop;

  const rsrq = rsrp >= -88 ? -9 : rsrp >= -98 ? -13 : -16;
  const snr = rsrp >= -88 ? 14 : rsrp >= -98 ? 7 : 3;
  const rssi = rsrp + 24;

  return { rsrp, rsrq, snr, rssi };
}

function renderRfAndAnalysis() {
  const { rsrp, rsrq, snr, rssi } = state.rf;
  const severe = state.weather.isSevere;

  const minRsrp = severe ? -95 : -90;
  const minRsrq = severe ? -13 : -11;
  const minSnr = severe ? 7 : 10;
  const minMbps = severe ? 8 : 15;

  const rsrpOk = rsrp >= minRsrp;
  const rsrqOk = rsrq >= minRsrq;
  const snrOk = snr >= minSnr;
  const weakRf = !(rsrpOk && rsrqOk && snrOk);
  state.rf.isWeak = weakRf;

  $('rsrpValue').textContent = `${rsrp} dBm`;
  $('rsrpStatus').textContent = rsrpOk ? 'Stabil' : `Min ${minRsrp} dBm`;
  $('rsrpStatus').className = `muted ${rsrpOk ? 'st-ok' : 'st-fail'}`;

  $('rsrqValue').textContent = `${rsrq} dB`;
  $('rsrqStatus').textContent = rsrqOk ? 'Stabil' : `Min ${minRsrq} dB`;
  $('rsrqStatus').className = `muted ${rsrqOk ? 'st-ok' : 'st-fail'}`;

  $('snrValue').textContent = `${snr} dB`;
  $('snrStatus').textContent = snrOk ? 'Stabil' : `Min ${minSnr} dB`;
  $('snrStatus').className = `muted ${snrOk ? 'st-ok' : 'st-fail'}`;

  $('rssiValue').textContent = `${rssi} dBm`;
  $('rssiStatus').textContent = rssi >= -75 ? 'Terpantau' : 'Lemah';

  if (weakRf || severe) {
    $('routerAdviceText').textContent =
      'Mohon pindahkan router ke tempat yang lebih tinggi atau minim blocking (hindari dinding tebal, kanopi logam, atau penghalang rendah) agar sinyal tetap stabil.';
    $('routerAdviceText').className = 'muted st-warn';
  } else {
    $('routerAdviceText').textContent =
      'Posisi router dan kondisi cuaca mendukung. Pertahankan ketinggian dan jalur minim blocking.';
    $('routerAdviceText').className = 'muted st-ok';
  }

  const ping = state.speed.pingMs ?? 50;
  const jitter = state.speed.jitterMs ?? 10;
  const dl = state.speed.downloadMbps ?? 16;

  let score = 100;
  if (ping > 60) score -= Math.min(25, Math.round((ping - 60) / 8));
  if (jitter > 15) score -= Math.min(15, Math.round((jitter - 15) / 3));
  if (dl < minMbps) score -= 25;
  if (!rsrpOk) score -= 15;
  if (!rsrqOk) score -= 10;
  if (!snrOk) score -= 10;
  if (severe) score -= 10;
  score = Math.max(5, Math.min(100, score));

  $('analysisScoreValue').textContent = `${score} / 100`;
  $('analysisScoreMeta').textContent = `Ping ${ping} ms · Jitter ${jitter} ms · Down ${formatSpeedDisplay(dl)} · ${state.weather.condition}`;

  let factor = 'Jalur & RF Stabil';
  let factorSub = 'Tidak ada hambatan signifikan';
  if (weakRf || severe) {
    factor = severe ? 'Cuaca & Redaman RF / Blocking' : 'Sinyal RF / Blocking Router';
    factorSub = 'Pindahkan router ke tempat lebih tinggi atau minim blocking';
  } else if (ping > 120 || jitter > 35) {
    factor = 'Latensi / Fluktuasi Jitter';
    factorSub = 'Cek beban jaringan atau jarak perangkat';
  } else if (dl < minMbps) {
    factor = 'Throughput di Bawah Ambang';
    factorSub = `Target minimum saat ini >= ${minMbps} Mbps`;
  }

  $('analysisFactorValue').textContent = factor;
  $('analysisFactorMeta').textContent = factorSub;

  if (score >= 80 && !weakRf && !severe) {
    $('analysisHealthBadge').className = 'badge strong';
    $('analysisHealthBadge').textContent = 'Sangat Stabil';
  } else if (score >= 55) {
    $('analysisHealthBadge').className = 'badge fair';
    $('analysisHealthBadge').textContent = 'Perlu Perhatian';
  } else {
    $('analysisHealthBadge').className = 'badge poor';
    $('analysisHealthBadge').textContent = 'Kurang Stabil';
  }

  $('analysisSummaryText').textContent = (weakRf || severe)
    ? `Terdeteksi ${factor.toLowerCase()} (${state.weather.condition}). Pindahkan router ke tempat lebih tinggi atau minim blocking.`
    : `Skor kestabilan ${score}/100 pada kondisi ${state.weather.condition}.`;

  $('analysisFindingsList').innerHTML = [
    {
      tag: 'RF & Cuaca',
      title: `RSRP ${rsrp} dBm · RSRQ ${rsrq} dB · SNR ${snr} dB`,
      sub: `Batas minimum (${state.weather.condition}): RSRP >= ${minRsrp} dBm, RSRQ >= ${minRsrq} dB, SNR >= ${minSnr} dB.`,
      val: weakRf || severe ? 'Pindah Router' : 'Aman'
    },
    {
      tag: 'Kecepatan & Ping',
      title: `${formatSpeedDisplay(dl)} · Ping ${ping} ms · Jitter ${jitter} ms`,
      sub: `Minimum stabil download: >= ${minMbps} Mbps.`,
      val: dl < minMbps ? 'Cek Jalur' : 'Stabil'
    }
  ].map(f => `
    <div class="row">
      <div>
        <span class="analysis-tag">${escapeHtml(f.tag)}</span>
        <div class="row-title">${escapeHtml(f.title)}</div>
        <div class="row-sub">${escapeHtml(f.sub)}</div>
      </div>
      <div class="row-val">${escapeHtml(f.val)}</div>
    </div>
  `).join('');

  evaluateChecklist(severe, weakRf);
  updateDistanceGuide(severe, weakRf);
}

function syncRfAnalysisAndGuidance() {
  state.rf = { ...state.rf, ...estimateRfValues() };
  renderRfAndAnalysis();
}

// --- Ping, Speedtest (1-200 Mbps) & Video 240p-2160p ---
async function pingEndpoint(url, timeoutMs = 4500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  const t0 = performance.now();
  try {
    await fetch(`${url}${url.includes('?') ? '&' : '?'}_cb=${Date.now()}`, {
      mode: 'no-cors',
      cache: 'no-store',
      signal: ctrl.signal
    });
    clearTimeout(timer);
    return Math.round(performance.now() - t0);
  } catch {
    clearTimeout(timer);
    return null;
  }
}

async function runSpeedtest() {
  const [scaleStr, bytesStr] = $('speedScaleSelect').value.split('|');
  const scaleMbps = Number(scaleStr);
  const bytes = Number(bytesStr);
  state.speed.scaleMbps = scaleMbps;

  $('dlSpeed').textContent = 'Mengukur...';
  $('ulSpeed').textContent = 'Mengukur...';
  $('pingJitter').textContent = 'Mengukur...';
  $('dlMeta').textContent = `Skala ${scaleMbps} Mbps · ${(bytes / 1048576).toFixed(0)} MB`;

  const samples = [];
  for (let i = 0; i < 5; i++) {
    const ms = await pingEndpoint('https://1.1.1.1/cdn-cgi/trace', 3000);
    if (ms !== null) samples.push(ms);
  }

  if (samples.length) {
    const avg = Math.round(samples.reduce((a, b) => a + b, 0) / samples.length);
    let diff = 0;
    for (let i = 1; i < samples.length; i++) diff += Math.abs(samples[i] - samples[i - 1]);
    const jitter = samples.length > 1 ? Math.round(diff / (samples.length - 1)) : 0;
    const stability = Math.round((samples.length / 5) * 100);

    state.speed.pingMs = avg;
    state.speed.jitterMs = jitter;
    state.speed.stabilityPct = stability;
    $('pingJitter').textContent = `${avg} ms / ${jitter} ms`;
    $('stabilityMeta').textContent = `Stabilitas: ${stability}% (${samples.length}/5)`;
  } else {
    state.speed.pingMs = null;
    state.speed.jitterMs = null;
    state.speed.stabilityPct = 0;
    $('pingJitter').textContent = 'Gagal';
    $('stabilityMeta').textContent = 'Stabilitas: 0%';
  }

  const dlStart = performance.now();
  try {
    const res = await fetch(`https://speed.cloudflare.com/__down?bytes=${bytes}&_cb=${Date.now()}`, { cache: 'no-store' });
    const blob = await res.blob();
    const sec = Math.max((performance.now() - dlStart) / 1000, 0.05);
    const mbps = Number((((blob.size * 8) / 1048576) / sec).toFixed(2));
    state.speed.downloadMbps = mbps;
    $('dlSpeed').textContent = formatSpeedDisplay(mbps);
    $('dlMeta').textContent = `Skala ${scaleMbps} Mbps · ${(blob.size / 1048576).toFixed(1)} MB / ${sec.toFixed(2)} dtk`;
  } catch {
    state.speed.downloadMbps = null;
    $('dlSpeed').textContent = 'Gagal';
    $('dlMeta').textContent = `Skala ${scaleMbps} Mbps · Gagal unduh`;
  }

  const upData = new Uint8Array(1048576);
  const ulStart = performance.now();
  try {
    const res = await fetch('https://speed.cloudflare.com/__up', { method: 'POST', body: upData, cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const sec = Math.max((performance.now() - ulStart) / 1000, 0.05);
    const ulMbps = Number((((upData.byteLength * 8) / 1048576) / sec).toFixed(2));
    state.speed.uploadMbps = ulMbps;
    $('ulSpeed').textContent = formatSpeedDisplay(ulMbps);
    $('ulMeta').textContent = `1.0 MB / ${sec.toFixed(2)} dtk`;
  } catch {
    state.speed.uploadMbps = null;
    $('ulSpeed').textContent = 'Terbatas';
    $('ulMeta').textContent = 'Dibatasi jaringan/browser';
  }

  runVideoResolutionLadder();
  syncRfAnalysisAndGuidance();
  updateSignalClassification();
  renderQrCodeCard();
}

function runVideoResolutionLadder() {
  const dl = state.speed.downloadMbps ?? 0;
  const ping = state.speed.pingMs ?? 999;
  const rainFactor = state.weather.isSevere ? 0.8 : 1.0;

  let topRes = 'Belum stabil';
  const list = [];
  let blocked = false;

  for (const item of CONFIG.videoResolutions) {
    const reqMbps = item.minMbps / rainFactor;
    const ok = !blocked && dl >= reqMbps && ping <= item.maxPing;
    if (ok) {
      topRes = item.res;
      list.push({ res: item.res, label: 'Stabil', cls: 'st-ok' });
    } else if (!blocked && dl >= reqMbps * 0.75) {
      blocked = true;
      list.push({ res: item.res, label: 'Batas', cls: 'st-warn' });
    } else {
      blocked = true;
      list.push({ res: item.res, label: 'Belum Stabil', cls: 'st-fail' });
    }
  }

  state.maxVideoRes = topRes;
  state.videoStatuses = list;
  $('videoTopBadge').textContent = topRes;
  $('videoSummaryText').textContent = `Resolusi stabil berurutan tertinggi: ${topRes}.`;
  $('videoLadderList').innerHTML = list.map(s => `
    <div class="video-tile">
      <div class="video-res">${escapeHtml(s.res)}</div>
      <div class="video-status ${s.cls}">${escapeHtml(s.label)}</div>
    </div>
  `).join('');
}

function updateSignalClassification() {
  const lat = state.speed.pingMs;
  const dl = state.speed.downloadMbps;
  const jit = state.speed.jitterMs ?? 0;

  if (lat === null && dl === null) {
    state.signalClass = 'Tidak Bagus';
    $('signalBadge').className = 'badge bad';
    $('signalBadge').textContent = 'Tidak Bagus';
    $('signalDetail').textContent = 'Tidak ada respons jaringan yang berhasil.';
    $('usageFit').textContent = 'Gangguan';
    return;
  }

  const effLat = (lat ?? 999) + (state.weather.isSevere ? 15 : 0);
  const effDl = dl ?? 0;

  let label = 'Cukup Bagus';
  let cls = 'fair';
  let fit = 'Sosmed & Game Ringan';

  if (effLat <= 60 && effDl >= 20 && jit <= 20 && !state.rf.isWeak) {
    label = 'Sinyal Kuat';
    cls = 'strong';
    fit = 'Game Kompetitif & 4K';
  } else if (effLat <= 110 && effDl >= 10) {
    label = 'Bagus';
    cls = 'good';
    fit = 'Game Online & Full HD';
  } else if (effLat <= 180 && effDl >= 3) {
    label = 'Cukup Bagus';
    cls = 'fair';
    fit = 'Sosmed & Video HD';
  } else if (effLat <= 300 || effDl >= 1) {
    label = 'Kurang';
    cls = 'poor';
    fit = 'Chat & Browsing Ringan';
  } else {
    label = 'Tidak Bagus';
    cls = 'bad';
    fit = 'Sangat Terbatas';
  }

  state.signalClass = label;
  $('signalBadge').className = `badge ${cls}`;
  $('signalBadge').textContent = label;
  $('usageFit').textContent = fit;
  $('signalDetail').textContent = `Ping ${lat ?? '-'} ms · Jitter ${jit} ms · Down ${formatSpeedDisplay(dl)} · Video ${state.maxVideoRes}`;
}

function renderTargetGroup(containerId, items) {
  $(containerId).innerHTML = items.map(t => `
    <div class="row">
      <div>
        <div class="row-title">${escapeHtml(t.label)}</div>
        <div class="row-sub">${escapeHtml(t.url)}</div>
      </div>
      <div class="row-val" id="val-${escapeHtml(t.id)}">${escapeHtml(state.targetResults[t.id] || '-')}</div>
    </div>
  `).join('');
}

async function runTargetGroup(items) {
  const pings = [];
  for (const item of items) {
    const cell = $(`val-${item.id}`);
    cell.textContent = 'Menguji...';
    const ms = await pingEndpoint(item.url);
    const txt = ms !== null ? `${ms} ms` : 'Timeout';
    state.targetResults[item.id] = txt;
    cell.textContent = txt;
    if (ms !== null) pings.push(ms);
  }
  if (pings.length && state.speed.pingMs === null) {
    state.speed.pingMs = Math.round(pings.reduce((a, b) => a + b, 0) / pings.length);
    updateSignalClassification();
  }
}

// --- Checklist & Panduan Jarak ---
function getChecklistMap() {
  try {
    return JSON.parse(localStorage.getItem(CONFIG.storage.checklist) || '{}');
  } catch {
    return {};
  }
}

function saveChecklistMap(map) {
  localStorage.setItem(CONFIG.storage.checklist, JSON.stringify(map));
}

function renderChecklist() {
  const saved = getChecklistMap();
  $('routerChecklist').innerHTML = CONFIG.checklistItems.map(item => `
    <label class="check-item">
      <input type="checkbox" data-check="${escapeHtml(item.id)}" ${saved[item.id] ? 'checked' : ''} />
      <div>
        <div class="row-title">[${escapeHtml(item.group)}] ${escapeHtml(item.title)}</div>
        <div class="row-sub">${escapeHtml(item.desc)}</div>
      </div>
    </label>
  `).join('');

  $('routerChecklist').querySelectorAll('input[type="checkbox"]').forEach(cb => {
    cb.addEventListener('change', () => {
      const cur = getChecklistMap();
      cur[cb.dataset.check] = cb.checked;
      saveChecklistMap(cur);
      evaluateChecklist(state.weather.isSevere, state.rf.isWeak);
    });
  });

  evaluateChecklist(state.weather.isSevere, state.rf.isWeak);
}

function evaluateChecklist(isSevereWeather = false, isWeakRf = false) {
  const saved = getChecklistMap();
  const total = CONFIG.checklistItems.length;
  const done = CONFIG.checklistItems.filter(i => Boolean(saved[i.id])).length;

  $('placementScoreBadge').textContent = `Skor: ${done}/${total}`;
  if (done === total && !isSevereWeather && !isWeakRf) {
    $('placementScoreBadge').className = 'badge strong';
    $('routerActionText').textContent = 'Posisi router sudah tinggi dan minim blocking.';
  } else {
    $('placementScoreBadge').className = isSevereWeather || isWeakRf ? 'badge poor' : 'badge fair';
    $('routerActionText').textContent = 'Pindahkan router ke tempat yang lebih tinggi atau minim blocking agar sinyal lebih stabil.';
  }
}

function updateDistanceGuide(isSevereWeather = false, isWeakRf = false) {
  const alertMode = isSevereWeather || isWeakRf;
  const isMiles = state.prefs.distanceUnit === 'mi';

  $('guideContextBadge').className = alertMode ? 'badge poor' : 'badge good';
  $('guideContextBadge').textContent = alertMode ? 'Penyesuaian Aktif' : 'Normal';

  const heightVal = isMiles
    ? (alertMode ? 'Prioritas >= 0.0012 mi · Minim Blocking' : 'Min. 0.0009 mi · Ideal 0.0012–0.0019 mi')
    : (alertMode ? 'Prioritas >= 2.0 m · Minim Blocking' : 'Min. 1.5 m · Ideal 2.0–3.0 m');

  const dist5Val = isMiles
    ? (alertMode ? 'Ideal 0.0006 – 0.0031 mi' : 'Ideal 0.0006 – 0.0050 mi')
    : (alertMode ? 'Ideal 1 – 5 m' : 'Ideal 1 – 8 m');

  $('heightLimitValue').textContent = heightVal;
  $('deviceDistanceValue').textContent = isMiles
    ? (alertMode ? '5 GHz: 0.0006–0.0031 mi · 2.4 GHz: 0.0006–0.0062 mi' : '5 GHz: 0.0006–0.0050 mi · 2.4 GHz: 0.0006–0.0093 mi')
    : (alertMode ? '5 GHz: 1–5 m · 2.4 GHz: 1–10 m' : '5 GHz: 1–8 m · 2.4 GHz: 1–15 m');

  $('guideDynamicNote').textContent = alertMode
    ? 'Cuaca atau sinyal RF kurang optimal: naikkan router, kurangi blocking, dan dekatkan perangkat utama.'
    : 'Kondisi normal: pertahankan jarak perangkat dan ketinggian router sesuai panduan.';

  $('distanceGuideList').innerHTML = CONFIG.distanceGuides.map(g => {
    let val = g.range;
    if (g.id === 'd-height') val = heightVal;
    if (g.id === 'd-5ghz') val = dist5Val;
    return `
      <div class="row">
        <div>
          <span class="guide-tag">${escapeHtml(g.tag)}</span>
          <div class="row-title">${escapeHtml(g.title)}</div>
          <div class="row-sub">${escapeHtml(g.note)}</div>
        </div>
        <div class="row-val">${escapeHtml(val)}</div>
      </div>
    `;
  }).join('');
}

// --- Grafik Batang & Garis Riwayat ---
function parseMetricVal(item, metric) {
  const raw = metric === 'snr' ? item.snr : metric === 'rsrp' ? item.rsrp : item.download;
  const num = parseFloat(String(raw ?? '').replace(/[^0-9.-]/g, ''));
  return Number.isFinite(num) ? num : 0;
}

function renderHistoryChart() {
  const canvas = $('historyAnalysisCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const cssW = canvas.clientWidth || 320;
  const cssH = 190;

  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);

  const items = readReports().slice(0, 7).reverse();
  const metric = state.chart.metric;
  const unit = metric === 'snr' ? 'dB' : metric === 'rsrp' ? 'dBm' : state.prefs.speedUnit;
  const labelName = metric === 'snr' ? 'SNR' : metric === 'rsrp' ? 'RSRP' : 'Download';

  $('historyChartCaption').textContent = items.length
    ? `${labelName} (${unit}) · ${items.length} uji terakhir (${state.chart.type === 'bar' ? 'Batang' : 'Garis'})`
    : 'Simpan laporan ke riwayat untuk melihat grafik batang/garis.';

  if (!items.length) {
    ctx.fillStyle = '#64748b';
    ctx.font = '13px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Belum ada data riwayat tersimpan.', cssW / 2, cssH / 2);
    return;
  }

  const values = items.map(r => parseMetricVal(r, metric));
  const labels = items.map((r, i) => (String(r.timestamp || '').split(',')[1] || `#${i + 1}`).trim().slice(0, 8));

  const padL = 12;
  const padR = 12;
  const padT = 26;
  const padB = 28;
  const plotW = Math.max(60, cssW - padL - padR);
  const plotH = Math.max(60, cssH - padT - padB);

  const isSigned = metric === 'rsrp';
  const minV = isSigned ? Math.min(...values, -120) : 0;
  const maxV = isSigned ? Math.max(...values, -50) : Math.max(...values, 10);
  const span = Math.max(1, maxV - minV);

  const getY = v => padT + plotH - Math.max(0, Math.min(1, (v - minV) / span)) * plotH;
  const stepX = plotW / values.length;

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padL, padT + plotH);
  ctx.lineTo(padL + plotW, padT + plotH);
  ctx.stroke();

  if (state.chart.type === 'bar') {
    const barW = Math.min(36, Math.max(12, stepX * 0.56));
    values.forEach((v, i) => {
      const cx = padL + stepX * i + stepX / 2;
      const topY = getY(v);
      const baseY = padT + plotH;
      ctx.fillStyle = i === values.length - 1 ? '#fb7185' : '#2563eb';
      ctx.beginPath();
      ctx.roundRect(cx - barW / 2, topY, barW, Math.max(6, baseY - topY), 6);
      ctx.fill();

      ctx.fillStyle = '#334155';
      ctx.font = '10px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(v), cx, Math.max(12, topY - 5));
      ctx.fillText(labels[i], cx, cssH - 9);
    });
  } else {
    const pts = values.map((v, i) => ({
      x: padL + stepX * i + stepX / 2,
      y: getY(v),
      v,
      label: labels[i]
    }));

    const grad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
    grad.addColorStop(0, 'rgba(37, 99, 235, 0.24)');
    grad.addColorStop(1, 'rgba(37, 99, 235, 0.01)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, padT + plotH);
    pts.forEach(p => ctx.lineTo(p.x, p.y));
    ctx.lineTo(pts[pts.length - 1].x, padT + plotH);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    pts.forEach(p => {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#334155';
      ctx.font = '10px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(p.v), p.x, Math.max(12, p.y - 8));
      ctx.fillText(p.label, p.x, cssH - 9);
    });
  }
}

// --- Kartu QR Code Lokal ---
function buildQrMatrix(payload) {
  const size = 21;
  const matrix = Array.from({ length: size }, () => Array(size).fill(false));

  const placeFinder = (r0, c0) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = r0 + r;
        const cc = c0 + c;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        const outer = r === 0 || r === 6 || c === 0 || c === 6;
        const inner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        matrix[rr][cc] = outer || inner;
      }
    }
  };

  const reserved = (r, c) =>
    (r <= 7 && c <= 7) || (r <= 7 && c >= size - 8) || (r >= size - 8 && c <= 7);

  placeFinder(0, 0);
  placeFinder(0, size - 7);
  placeFinder(size - 7, 0);

  let hash = 2166136261;
  const text = String(payload || 'NetCheck-Pro');
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (reserved(r, c)) continue;
      hash = Math.imul(hash ^ (r * 31 + c * 17 + (hash >>> 13)), 1664525) + 1013904223;
      matrix[r][c] = ((hash >>> 24) & 1) === 1;
    }
  }
  return matrix;
}

function getQrPayload() {
  const ssid = ($('qrSsidInput')?.value || 'NetCheck-WiFi').trim();
  const pass = ($('qrPassInput')?.value || '').trim();
  const dl = state.speed.downloadMbps !== null ? formatSpeedDisplay(state.speed.downloadMbps) : '-';
  return `WIFI:T:WPA;S:${ssid};P:${pass};;|Signal:${state.signalClass}|DL:${dl}`;
}

function renderQrCodeCard() {
  const canvas = $('qrCodeCanvas');
  if (!canvas) return;
  const ssid = ($('qrSsidInput')?.value || 'NetCheck-WiFi').trim() || 'NetCheck-WiFi';
  const pass = ($('qrPassInput')?.value || '-').trim() || '-';

  $('qrNetworkName').textContent = ssid;
  $('qrPayloadPreview').textContent = pass;

  const ctx = canvas.getContext('2d');
  const matrix = buildQrMatrix(getQrPayload());
  const cells = matrix.length;
  const pad = 8;
  const cellW = (canvas.width - pad * 2) / cells;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#2563eb';
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      if (matrix[r][c]) {
        ctx.fillRect(Math.round(pad + c * cellW), Math.round(pad + r * cellW), Math.ceil(cellW), Math.ceil(cellW));
      }
    }
  }
}

// --- Riwayat CRUD, Filter, Salin & Unduh PNG / JPG / PDF ---
function collectReportSnapshot(note = '') {
  const savedChecks = getChecklistMap();
  const checked = CONFIG.checklistItems.filter(i => savedChecks[i.id]).map(i => i.title);
  const unchecked = CONFIG.checklistItems.filter(i => !savedChecks[i.id]).map(i => i.title);

  return {
    id: Date.now(),
    timestamp: new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }),
    locationName: state.location.name,
    timezone: state.location.timezone,
    signalClass: state.signalClass,
    rsrp: `${state.rf.rsrp} dBm`,
    rsrq: `${state.rf.rsrq} dB`,
    snr: `${state.rf.snr} dB`,
    rssi: `${state.rf.rssi} dBm`,
    download: state.speed.downloadMbps !== null ? formatSpeedDisplay(state.speed.downloadMbps) : '-',
    upload: state.speed.uploadMbps !== null ? formatSpeedDisplay(state.speed.uploadMbps) : '-',
    pingJitter: state.speed.pingMs !== null ? `${state.speed.pingMs} ms / ${state.speed.jitterMs ?? 0} ms` : '-',
    maxVideoRes: state.maxVideoRes,
    weather: `${state.weather.condition}, ${state.weather.tempC ?? '-'}°C`,
    routerAdvice: $('routerAdviceText').textContent.trim(),
    checklistScore: `${checked.length}/${CONFIG.checklistItems.length}`,
    checkedItems: checked,
    uncheckedItems: unchecked,
    heightLimit: $('heightLimitValue').textContent.trim(),
    deviceDistance: $('deviceDistanceValue').textContent.trim(),
    userNote: note
  };
}

function buildReportText(data) {
  const lines = [
    '=== LAPORAN NETCHECK PRO ===',
    `Waktu: ${data.timestamp} (${data.timezone || 'Asia/Jakarta'})`,
    `Lokasi: ${data.locationName || '-'}`,
    `Kualitas Sinyal: ${data.signalClass}`,
    `RF: RSRP ${data.rsrp} | RSRQ ${data.rsrq} | SNR ${data.snr} | RSSI ${data.rssi}`,
    `Speedtest: Down ${data.download} | Up ${data.upload} | Ping/Jitter ${data.pingJitter}`,
    `Video Stabil: ${data.maxVideoRes || '-'}`,
    `Cuaca: ${data.weather}`,
    `Saran Router: ${data.routerAdvice}`,
    `Checklist: ${data.checklistScore} | Tinggi: ${data.heightLimit} | Jarak: ${data.deviceDistance}`
  ];
  if (data.userNote) lines.push(`Catatan: ${data.userNote}`);
  return lines.join('\n');
}

function getExportFilename(ext) {
  const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  return `NetCheck-Pro-${stamp}.${ext}`;
}

function triggerDownload(url, filename) {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function wrapCanvasText(ctx, text, x, y, maxW, lineH) {
  const words = String(text || '-').split(' ');
  let line = '';
  let cy = y;
  for (let i = 0; i < words.length; i++) {
    const test = line + words[i] + ' ';
    if (ctx.measureText(test).width > maxW && i > 0) {
      ctx.fillText(line.trim(), x, cy);
      line = words[i] + ' ';
      cy += lineH;
    } else {
      line = test;
    }
  }
  if (line.trim()) {
    ctx.fillText(line.trim(), x, cy);
    cy += lineH;
  }
  return cy;
}

function renderReportCanvas(data) {
  const scale = 2;
  const w = 900;
  const h = 1000;
  const canvas = document.createElement('canvas');
  canvas.width = w * scale;
  canvas.height = h * scale;

  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);

  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(28, 28, w - 56, h - 56, 18);
  ctx.fill();
  ctx.stroke();

  let y = 76;
  const x = 56;
  const mw = w - 112;

  ctx.fillStyle = '#2563eb';
  ctx.font = 'bold 26px system-ui, -apple-system, sans-serif';
  ctx.fillText('NETCHECK PRO — LAPORAN DIAGNOSTIK', x, y);

  y += 28;
  ctx.fillStyle = '#64748b';
  ctx.font = '15px system-ui, -apple-system, sans-serif';
  ctx.fillText(`${data.timestamp} · ${data.locationName || '-'}`, x, y);

  y += 42;
  ctx.fillStyle = '#eff6ff';
  ctx.fillRect(x, y - 24, mw, 40);
  ctx.fillStyle = '#1d4ed8';
  ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
  ctx.fillText(`Sinyal: ${data.signalClass}  |  Video: ${data.maxVideoRes || '-'}`, x + 14, y + 2);

  y += 52;
  ctx.fillStyle = '#0f172a';
  ctx.font = '16px system-ui, -apple-system, sans-serif';
  y = wrapCanvasText(ctx, `RSRP: ${data.rsrp} | RSRQ: ${data.rsrq} | SNR: ${data.snr} | RSSI: ${data.rssi}`, x, y, mw, 24);
  y = wrapCanvasText(ctx, `Download: ${data.download} | Upload: ${data.upload} | Ping/Jitter: ${data.pingJitter}`, x, y, mw, 24);
  y = wrapCanvasText(ctx, `Cuaca: ${data.weather}`, x, y, mw, 24);

  ctx.fillStyle = '#b45309';
  y = wrapCanvasText(ctx, `Saran Router: ${data.routerAdvice}`, x, y, mw, 24);

  ctx.fillStyle = '#0f172a';
  y = wrapCanvasText(ctx, `Ketinggian: ${data.heightLimit} | Jarak: ${data.deviceDistance}`, x, y, mw, 24);
  y = wrapCanvasText(ctx, `Checklist: ${data.checklistScore}`, x, y, mw, 24);

  if (data.userNote) {
    ctx.fillStyle = '#1d4ed8';
    y = wrapCanvasText(ctx, `Catatan: ${data.userNote}`, x, y, mw, 24);
  }

  return canvas;
}

function exportImage(format, item = null) {
  try {
    const snap = item || collectReportSnapshot('');
    const canvas = renderReportCanvas(snap);
    const isJpg = format === 'jpg';
    const url = isJpg ? canvas.toDataURL('image/jpeg', 0.92) : canvas.toDataURL('image/png');
    triggerDownload(url, getExportFilename(isJpg ? 'jpg' : 'png'));
    setFeedback(`Berhasil mengunduh ${format.toUpperCase()}.`, 'feedback-ok');
  } catch (err) {
    setFeedback(`Gagal unduh ${format.toUpperCase()}: ${err.message}`, 'feedback-warn');
  }
}

function exportPdf(item = null) {
  const snap = item || collectReportSnapshot('');
  const text = buildReportText(snap);

  if (window.jspdf && window.jspdf.jsPDF) {
    try {
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF({ unit: 'mm', format: 'a4' });
      const maxW = doc.internal.pageSize.getWidth() - 30;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(13);
      doc.text('NetCheck Pro — Laporan Diagnostik Jaringan', 15, 18);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.text(doc.splitTextToSize(text, maxW), 15, 28);
      doc.save(getExportFilename('pdf'));
      setFeedback('Berhasil mengunduh PDF.', 'feedback-ok');
      return;
    } catch {
      // Fallback cetak
    }
  }
  setFeedback('Membuka dialog cetak/simpan PDF...', 'feedback-warn');
  window.print();
}

function readReports() {
  try {
    const raw = JSON.parse(localStorage.getItem(CONFIG.storage.reports) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function writeReports(list) {
  localStorage.setItem(CONFIG.storage.reports, JSON.stringify(list));
}

function saveCurrentReport() {
  const snap = collectReportSnapshot('');
  writeReports([snap, ...readReports()].slice(0, 25));
  renderReportsList();
  setFeedback('Laporan lengkap tersimpan ke riwayat.', 'feedback-ok');
}

function getFilteredReports(list) {
  const q = state.filter.query.trim().toLowerCase();
  const sig = state.filter.signal;
  return list.filter(item => {
    if (sig !== 'ALL' && item.signalClass !== sig) return false;
    if (!q) return true;
    const hay = [
      item.timestamp, item.locationName, item.signalClass,
      item.rsrp, item.rsrq, item.snr, item.download,
      item.weather, item.maxVideoRes, item.userNote
    ].join(' ').toLowerCase();
    return hay.includes(q);
  });
}

function renderReportsList() {
  const all = readReports();
  const filtered = getFilteredReports(all);

  $('reportFilterCount').textContent = all.length
    ? `Menampilkan ${filtered.length} dari ${all.length} laporan tersimpan.`
    : '';

  if (!all.length) {
    $('savedReportsList').innerHTML = '<p class="muted">Belum ada laporan lengkap tersimpan.</p>';
    $('reportViewerBox').hidden = true;
    renderHistoryChart();
    return;
  }

  if (!filtered.length) {
    $('savedReportsList').innerHTML = '<p class="muted">Tidak ada laporan yang cocok dengan filter.</p>';
    renderHistoryChart();
    return;
  }

  $('savedReportsList').innerHTML = filtered.map(item => `
    <div class="report-item" data-id="${escapeHtml(item.id)}">
      <div>
        <div class="row-title">${escapeHtml(item.signalClass)} · ${escapeHtml(item.timestamp)}</div>
        <div class="row-sub">
          RSRP: ${escapeHtml(item.rsrp)} | RSRQ: ${escapeHtml(item.rsrq)} | SNR: ${escapeHtml(item.snr)} | Down: ${escapeHtml(item.download)} | Video: ${escapeHtml(item.maxVideoRes)}
        </div>
        <div class="row-sub">Cuaca: ${escapeHtml(item.weather)} · Lokasi: ${escapeHtml(item.locationName)}</div>
        <div class="report-note">Catatan: ${escapeHtml(item.userNote || 'Belum ada catatan')}</div>
      </div>
      <div class="report-actions">
        <button type="button" class="btn btn-sm" data-action="view" data-id="${escapeHtml(item.id)}">Lihat</button>
        <button type="button" class="btn btn-sm" data-action="edit" data-id="${escapeHtml(item.id)}">Edit Catatan</button>
        <button type="button" class="btn btn-sm" data-action="png" data-id="${escapeHtml(item.id)}">PNG</button>
        <button type="button" class="btn btn-sm" data-action="jpg" data-id="${escapeHtml(item.id)}">JPG</button>
        <button type="button" class="btn btn-sm" data-action="pdf" data-id="${escapeHtml(item.id)}">PDF</button>
        <button type="button" class="btn btn-sm" data-action="delete" data-id="${escapeHtml(item.id)}">Hapus</button>
      </div>
    </div>
  `).join('');

  renderHistoryChart();
}

function viewReportItem(id) {
  const found = readReports().find(r => String(r.id) === String(id));
  if (!found) return;
  $('viewerTitle').textContent = `Laporan · ${found.timestamp}`;
  $('viewerContent').textContent = buildReportText(found);
  $('reportViewerBox').hidden = false;
  $('reportViewerBox').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function editReportNote(id) {
  const list = readReports();
  const idx = list.findIndex(r => String(r.id) === String(id));
  if (idx === -1) return;
  const nextNote = window.prompt('Edit catatan laporan:', list[idx].userNote || '');
  if (nextNote === null) return;
  list[idx].userNote = nextNote.trim();
  writeReports(list);
  renderReportsList();
  if (!$('reportViewerBox').hidden) viewReportItem(id);
  setFeedback('Catatan diperbarui.', 'feedback-ok');
}

function deleteReportItem(id) {
  writeReports(readReports().filter(r => String(r.id) !== String(id)));
  renderReportsList();
  setFeedback('Laporan dihapus.', 'feedback-ok');
}

// --- Event Listeners ---
document.querySelectorAll('.floating-dock .dock-btn').forEach(btn => {
  btn.addEventListener('click', () => setActiveTab(btn.dataset.tab, true));
});

$('btnRunAll').addEventListener('click', async () => {
  setRunning(true);
  await detectLocationAndWeather();
  await runSpeedtest();
  await runTargetGroup(CONFIG.dnsTargets);
  await runTargetGroup(CONFIG.appTargets);
  setRunning(false);
});

$('btnWeather').addEventListener('click', async () => {
  setRunning(true);
  await detectLocationAndWeather();
  setRunning(false);
});

$('btnRefreshWeather').addEventListener('click', async () => {
  setRunning(true);
  await fetchWeatherAndHourly();
  setRunning(false);
});

$('btnSpeed').addEventListener('click', async () => {
  setRunning(true);
  await runSpeedtest();
  setRunning(false);
});

$('btnVideoTest').addEventListener('click', () => {
  runVideoResolutionLadder();
  updateSignalClassification();
});

$('btnDns').addEventListener('click', async () => {
  setRunning(true);
  await runTargetGroup(CONFIG.dnsTargets);
  setRunning(false);
});

$('btnApps').addEventListener('click', async () => {
  setRunning(true);
  await runTargetGroup(CONFIG.appTargets);
  setRunning(false);
});

$('rfPresetSelect').addEventListener('change', () => {
  syncRfAnalysisAndGuidance();
  updateSignalClassification();
});

$('btnChartBar').addEventListener('click', () => {
  state.chart.type = 'bar';
  $('btnChartBar').classList.add('active-mode');
  $('btnChartLine').classList.remove('active-mode');
  renderHistoryChart();
});

$('btnChartLine').addEventListener('click', () => {
  state.chart.type = 'line';
  $('btnChartLine').classList.add('active-mode');
  $('btnChartBar').classList.remove('active-mode');
  renderHistoryChart();
});

$('historyChartMetric').addEventListener('change', e => {
  state.chart.metric = e.target.value;
  renderHistoryChart();
});

$('modeAutoBtn').addEventListener('click', async () => {
  state.locationMode = 'auto';
  $('modeAutoBtn').classList.add('active-mode');
  $('modeManualBtn').classList.remove('active-mode');
  $('manualLocationBox').hidden = true;
  await detectLocationAndWeather();
});

$('modeManualBtn').addEventListener('click', async () => {
  state.locationMode = 'manual';
  $('modeManualBtn').classList.add('active-mode');
  $('modeAutoBtn').classList.remove('active-mode');
  $('manualLocationBox').hidden = false;
  const [lat, lon, name, tz] = $('presetLocationSelect').value.split(',');
  state.location = { lat: Number(lat), lon: Number(lon), name, timezone: tz };
  $('customCoordsInput').value = `${lat}, ${lon}`;
  await fetchWeatherAndHourly();
});

$('presetLocationSelect').addEventListener('change', async e => {
  const [lat, lon, name, tz] = e.target.value.split(',');
  state.location = { lat: Number(lat), lon: Number(lon), name, timezone: tz };
  $('customCoordsInput').value = `${lat}, ${lon}`;
  await fetchWeatherAndHourly();
});

$('btnApplyCoords').addEventListener('click', async () => {
  const parts = $('customCoordsInput').value.split(',').map(s => Number(s.trim()));
  if (parts.length !== 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) {
    setFeedback('Format koordinat tidak valid. Contoh: -7.5306, 110.5964', 'feedback-warn');
    return;
  }
  state.location = {
    lat: parts[0],
    lon: parts[1],
    name: `Titik Manual (${parts[0].toFixed(3)}, ${parts[1].toFixed(3)})`,
    timezone: 'Asia/Jakarta'
  };
  await fetchWeatherAndHourly();
});

$('btnQuickChangeServer').addEventListener('click', () => {
  setActiveTab('profile', false);
  $('modeManualBtn').click();
});

$('optTimeFormat').addEventListener('change', e => {
  state.prefs.timeFormat = e.target.value;
  updateClockAndPrefs();
});

$('optDateFormat').addEventListener('change', e => {
  state.prefs.dateFormat = e.target.value;
  updateClockAndPrefs();
});

$('optDistanceUnit').addEventListener('change', e => {
  state.prefs.distanceUnit = e.target.value;
  updateClockAndPrefs();
});

$('optSpeedUnit').addEventListener('change', e => {
  state.prefs.speedUnit = e.target.value;
  updateClockAndPrefs();
  renderHistoryChart();
});

$('btnGenerateQr').addEventListener('click', renderQrCodeCard);
$('qrSsidInput').addEventListener('input', renderQrCodeCard);
$('qrPassInput').addEventListener('input', renderQrCodeCard);

$('btnSaveQr').addEventListener('click', () => {
  const canvas = $('qrCodeCanvas');
  if (!canvas) return;
  triggerDownload(canvas.toDataURL('image/png'), `NetCheck-QR-${Date.now()}.png`);
  $('qrFeedback').textContent = 'QR tersimpan sebagai PNG.';
});

$('btnShareQr').addEventListener('click', async () => {
  const text = getQrPayload();
  if (navigator.share) {
    try {
      await navigator.share({ title: 'NetCheck Pro QR', text });
      $('qrFeedback').textContent = 'QR berhasil dibagikan.';
      return;
    } catch {
      // Fallback clipboard
    }
  }
  try {
    await navigator.clipboard.writeText(text);
    $('qrFeedback').textContent = 'Teks QR disalin ke clipboard.';
  } catch {
    $('qrFeedback').textContent = text;
  }
});

$('btnCopyFullReport').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(buildReportText(collectReportSnapshot('')));
    setFeedback('Laporan lengkap disalin.', 'feedback-ok');
  } catch {
    setFeedback('Gagal menyalin otomatis.', 'feedback-warn');
  }
});

$('btnSaveFullReport').addEventListener('click', saveCurrentReport);
$('btnDownloadPng').addEventListener('click', () => exportImage('png', null));
$('btnDownloadJpg').addEventListener('click', () => exportImage('jpg', null));
$('btnDownloadPdf').addEventListener('click', () => exportPdf(null));

$('savedReportsList').addEventListener('click', e => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  const id = btn.dataset.id;
  const item = readReports().find(r => String(r.id) === String(id)) || null;

  if (action === 'view') viewReportItem(id);
  else if (action === 'edit') editReportNote(id);
  else if (action === 'png') exportImage('png', item);
  else if (action === 'jpg') exportImage('jpg', item);
  else if (action === 'pdf') exportPdf(item);
  else if (action === 'delete') deleteReportItem(id);
});

$('btnCloseViewer').addEventListener('click', () => {
  $('reportViewerBox').hidden = true;
});

$('btnClearAllReports').addEventListener('click', () => {
  writeReports([]);
  renderReportsList();
  setFeedback('Semua riwayat dihapus.', 'feedback-ok');
});

$('reportSearchInput').addEventListener('input', e => {
  state.filter.query = e.target.value || '';
  renderReportsList();
});

$('reportSignalFilter').addEventListener('change', e => {
  state.filter.signal = e.target.value || 'ALL';
  renderReportsList();
});

$('btnResetReportFilters').addEventListener('click', () => {
  state.filter.query = '';
  state.filter.signal = 'ALL';
  $('reportSearchInput').value = '';
  $('reportSignalFilter').value = 'ALL';
  renderReportsList();
});

window.addEventListener('resize', renderHistoryChart);

// --- Inisialisasi Awal ---
setActiveTab('speed', false);
updateClockAndPrefs();
setInterval(updateClockAndPrefs, 1000);
renderTargetGroup('dnsList', CONFIG.dnsTargets);
renderTargetGroup('appList', CONFIG.appTargets);
runVideoResolutionLadder();
renderChecklist();
syncRfAnalysisAndGuidance();
renderQrCodeCard();
renderReportsList();
detectLocationAndWeather();

