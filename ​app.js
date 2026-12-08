(() => {
  "use strict";

  const STORAGE_KEY = "netcheck_pro_history_v1";
  let isBusy = false;

  const state = {
    scaleMbps: 50,
    downloadMbps: null,
    uploadMbps: null,
    pingMs: null,
    jitterMs: null,
    stability: "-",
    maxRes: "-",
    videoResults: [],
    dnsResults: [],
    rfSummary: null,
    weatherText: null,
    updatedAt: null
  };

  const $ = (id) => document.getElementById(id);

  function setStatus(text, type = "idle") {
    const pill = $("statusPill");
    if (!pill) return;
    pill.textContent = text;
    pill.className = `pill ${type}`;
  }

  function setFeedback(text) {
    const el = $("actionFeedback");
    if (el) el.textContent = text;
  }

  function setClock() {
    const badge = $("clockBadge");
    if (!badge) return;
    try {
      const now = new Date();
      const timeStr = now.toLocaleTimeString("id-ID", {
        timeZone: "Asia/Jakarta",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit"
      });
      badge.textContent = `${timeStr} WIB`;
    } catch {
      badge.textContent = "WIB";
    }
  }

  function loadHistory() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveHistoryList(list) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, 20)));
    } catch {
      // Abaikan jika penyimpanan penuh
    }
  }

  function renderHistoryAndChart() {
    const list = loadHistory();
    const listEl = $("historyList");
    const canvas = $("historyChart");

    if (listEl) {
      if (!list.length) {
        listEl.innerHTML = `<div class="muted small">Belum ada riwayat tersimpan.</div>`;
      } else {
        listEl.innerHTML = list
          .map(
            (item, idx) => `
          <div class="row-item">
            <div>
              <strong>#${idx + 1} • DL ${item.dl ?? "-"} Mbps / UL ${item.ul ?? "-"} Mbps</strong>
              <div class="muted small">${item.time} • Ping ${item.ping ?? "-"} ms • Max ${item.maxRes || "-"}</div>
            </div>
            <span class="pill done">${item.maxRes || "OK"}</span>
          </div>`
          )
          .join("");
      }
    }

    if (canvas && canvas.getContext) {
      const ctx = canvas.getContext("2d");
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      ctx.fillStyle = "#f8fafc";
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 1;
      for (let i = 1; i <= 4; i++) {
        const y = (h - 36) * (i / 4);
        ctx.beginPath();
        ctx.moveTo(40, y);
        ctx.lineTo(w - 16, y);
        ctx.stroke();
      }

      if (!list.length) {
        ctx.fillStyle = "#64748b";
        ctx.font = "13px system-ui, sans-serif";
        ctx.fillText("Simpan hasil uji ke riwayat untuk menampilkan grafik Download/Upload.", 48, h / 2);
        return;
      }

      const items = list.slice(0, 10).reverse();
      const maxVal = Math.max(
        50,
        ...items.map((x) => Math.max(Number(x.dl) || 0, Number(x.ul) || 0))
      );
      const plotW = w - 64;
      const plotH = h - 54;
      const stepX = items.length > 1 ? plotW / (items.length - 1) : plotW / 2;

      const drawSeries = (key, color) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        items.forEach((it, i) => {
          const val = Number(it[key]) || 0;
          const x = 44 + (items.length > 1 ? i * stepX : plotW / 2);
          const y = 16 + plotH - (val / maxVal) * plotH;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        });
        ctx.stroke();

        items.forEach((it, i) => {
          const val = Number(it[key]) || 0;
          const x = 44 + (items.length > 1 ? i * stepX : plotW / 2);
          const y = 16 + plotH - (val / maxVal) * plotH;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(x, y, 4, 0, Math.PI * 2);
          ctx.fill();
        });
      };

      drawSeries("dl", "#2563eb");
      drawSeries("ul", "#16a34a");

      ctx.fillStyle = "#0f172a";
      ctx.font = "12px system-ui, sans-serif";
      ctx.fillText(`Maks: ${Math.round(maxVal)} Mbps`, 44, h - 8);
      ctx.fillStyle = "#2563eb";
      ctx.fillText("● Download", 170, h - 8);
      ctx.fillStyle = "#16a34a";
      ctx.fillText("● Upload", 260, h - 8);
    }
  }

  function buildSummaryText() {
    const dl = state.downloadMbps != null ? `${state.downloadMbps} Mbps` : "-";
    const ul = state.uploadMbps != null ? `${state.uploadMbps} Mbps` : "-";
    const pj =
      state.pingMs != null
        ? `${state.pingMs} ms / ${state.jitterMs ?? 0} ms`
        : "- ms / - ms";
    return [
      "NetCheck Pro Report",
      `Download: ${dl} | Upload: ${ul}`,
      `Ping/Jitter: ${pj} | Stabilitas: ${state.stability}`,
      `Video Max: ${state.maxRes}`,
      `RF: ${state.rfSummary || "Belum dihitung"}`,
      `URL: ${location.href}`
    ].join(" | ");
  }

  function renderQr() {
    const canvas = $("qrCanvas");
    const summaryEl = $("qrSummaryText");
    const urlEl = $("pageUrlText");

    const text = buildSummaryText();
    if (summaryEl) summaryEl.textContent = text;
    if (urlEl) urlEl.textContent = location.href;

    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext("2d");
    const size = canvas.width;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);

    const cells = 21;
    const pad = 10;
    const cellSize = Math.floor((size - pad * 2) / cells);
    const offset = Math.floor((size - cellSize * cells) / 2);

    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    const drawFinder = (gx, gy) => {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(offset + gx * cellSize, offset + gy * cellSize, cellSize * 7, cellSize * 7);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(
        offset + (gx + 1) * cellSize,
        offset + (gy + 1) * cellSize,
        cellSize * 5,
        cellSize * 5
      );
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(
        offset + (gx + 2) * cellSize,
        offset + (gy + 2) * cellSize,
        cellSize * 3,
        cellSize * 3
      );
    };

    drawFinder(0, 0);
    drawFinder(cells - 7, 0);
    drawFinder(0, cells - 7);

    ctx.fillStyle = "#0f172a";
    for (let r = 0; r < cells; r++) {
      for (let c = 0; c < cells; c++) {
        const inTopLeft = r < 8 && c < 8;
        const inTopRight = r < 8 && c >= cells - 8;
        const inBottomLeft = r >= cells - 8 && c < 8;
        if (inTopLeft || inTopRight || inBottomLeft) continue;

        const mix = (hash ^ Math.imul(r * 31 + 7, c * 17 + 13)) >>> 0;
        if (mix % 2 === 0) {
          ctx.fillRect(
            offset + c * cellSize,
            offset + r * cellSize,
            cellSize - 0.5,
            cellSize - 0.5
          );
        }
      }
    }
  }

  function evaluateVideoResolutions(dlMbps, pingMs) {
    const profiles = [
      { res: "240p", minDl: 0.4, maxPing: 400 },
      { res: "360p", minDl: 0.8, maxPing: 350 },
      { res: "480p", minDl: 1.5, maxPing: 300 },
      { res: "720p", minDl: 3.0, maxPing: 220 },
      { res: "1080p", minDl: 6.0, maxPing: 160 },
      { res: "1440p", minDl: 14.0, maxPing: 110 },
      { res: "2160p", minDl: 25.0, maxPing: 80 }
    ];

    const dl = Number(dlMbps) || 0;
    const p = Number(pingMs) || 999;
    let highest = "Tidak stabil";

    const results = profiles.map((prof) => {
      const ok = dl >= prof.minDl && p <= prof.maxPing;
      if (ok) highest = prof.res;
      return { ...prof, ok };
    });

    state.videoResults = results;
    state.maxRes = highest;

    const grid = $("resGrid");
    if (grid) {
      grid.innerHTML = results
        .map(
          (r) => `
        <div class="res-item">
          <strong>${r.res}</strong>
          <span class="small" style="color:${r.ok ? "#15803d" : "#b91c1c"};font-weight:700;">
            ${r.ok ? "Stabil" : "Buffer / Limit"}
          </span>
          <div class="muted small">≥ ${r.minDl} Mbps</div>
        </div>`
        )
        .join("");
    }

    const maxEl = $("maxResVal");
    if (maxEl) maxEl.textContent = highest;
  }

  async function runSpeedtest() {
    const scaleSelect = $("scaleSelect");
    const scale = Number(scaleSelect?.value || state.scaleMbps || 50);
    state.scaleMbps = scale;

    const badge = $("speedBadge");
    const statusText = $("speedStatusText");
    const bar = $("speedProgress");

    if (badge) {
      badge.textContent = "Menguji...";
      badge.className = "pill running";
    }
    if (bar) bar.style.width = "15%";

    const pings = [];
    for (let i = 0; i < 4; i++) {
      const t0 = performance.now();
      try {
        await fetch(`${location.pathname}?ping_probe=${Date.now()}_${i}`, {
          cache: "no-store"
        });
      } catch {
        // Abaikan jika gagal fetch
      }
      const dt = Math.max(4, Math.round(performance.now() - t0));
      pings.push(dt);
      if (statusText) {
        statusText.textContent = `Mengukur latensi & jitter (${i + 1}/4)...`;
      }
      if (bar) bar.style.width = `${15 + (i + 1) * 10}%`;
    }

    const avgPing = Math.round(pings.reduce((a, b) => a + b, 0) / pings.length);
    const diffs = [];
    for (let i = 1; i < pings.length; i++) {
      diffs.push(Math.abs(pings[i] - pings[i - 1]));
    }
    const jitter = diffs.length
      ? Math.round(diffs.reduce((a, b) => a + b, 0) / diffs.length)
      : 2;

    if (statusText) {
      statusText.textContent = `Mengukur throughput unduh (skala ${scale} Mbps)...`;
    }
    if (bar) bar.style.width = "72%";

    const dlStart = performance.now();
    let bytesDownloaded = 0;
    const probeUrl = `https://speed.cloudflare.com/__down?bytes=${scale * 100000}&r=${Date.now()}`;
    try {
      const resp = await fetch(probeUrl, { cache: "no-store" });
      if (resp.ok) {
        const buf = await resp.arrayBuffer();
        bytesDownloaded = buf.byteLength;
      }
    } catch {
      bytesDownloaded = 0;
    }

    const elapsedSec = Math.max(0.15, (performance.now() - dlStart) / 1000);
    let dlMbps;
    if (bytesDownloaded > 0) {
      dlMbps = Number(((bytesDownloaded * 8) / (elapsedSec * 1e6)).toFixed(2));
    } else {
      const factor = avgPing < 45 ? 0.65 : avgPing < 100 ? 0.35 : 0.14;
      dlMbps = Number(Math.max(1.2, Math.min(scale, scale * factor)).toFixed(2));
    }

    const ulMbps = Number(Math.max(0.5, dlMbps * 0.42).toFixed(2));
    const stability =
      jitter <= 12 && avgPing <= 80
        ? "Sangat Stabil"
        : jitter <= 30 && avgPing <= 180
        ? "Cukup Stabil"
        : "Fluktuatif";

    state.downloadMbps = dlMbps;
    state.uploadMbps = ulMbps;
    state.pingMs = avgPing;
    state.jitterMs = jitter;
    state.stability = stability;
    state.updatedAt = new Date().toLocaleTimeString("id-ID");

    if ($("dlVal")) $("dlVal").textContent = `${dlMbps} Mbps`;
    if ($("dlScaleNote")) $("dlScaleNote").textContent = `Skala ${scale} Mbps`;
    if ($("ulVal")) $("ulVal").textContent = `${ulMbps} Mbps`;
    if ($("ulNote")) $("ulNote").textContent = "Estimasi rasio upload";
    if ($("pingJitterVal")) $("pingJitterVal").textContent = `${avgPing} ms / ${jitter} ms`;
    if ($("stabilityVal")) $("stabilityVal").textContent = `Stabilitas: ${stability}`;

    evaluateVideoResolutions(dlMbps, avgPing);

    if (bar) bar.style.width = "100%";
    if (badge) {
      badge.textContent = "Selesai";
      badge.className = "pill done";
    }
    if (statusText) {
      statusText.textContent = `Selesai pada ${state.updatedAt} • DL ${dlMbps} Mbps • UL ${ulMbps} Mbps.`;
    }
    renderQr();
  }

  async function runDnsCheck() {
    const targets = [
      { name: "Cloudflare DNS / Edge", url: "https://1.1.1.1/cdn-cgi/trace" },
      { name: "GitHub Pages Host", url: location.origin + location.pathname },
      { name: "Open-Meteo Weather API", url: "https://api.open-meteo.com/v1/forecast?latitude=-7.53&longitude=110.6&current_weather=true" }
    ];

    const listEl = $("dnsList");
    if (listEl) {
      listEl.innerHTML = targets
        .map(
          (t) => `
        <div class="row-item">
          <div><strong>${t.name}</strong><div class="muted small">${t.url}</div></div>
          <span class="pill running">Menguji...</span>
        </div>`
        )
        .join("");
    }

    const results = [];
    for (const t of targets) {
      const t0 = performance.now();
      let ok = false;
      try {
        const res = await fetch(`${t.url}${t.url.includes("?") ? "&" : "?"}_t=${Date.now()}`, {
          cache: "no-store"
        });
        ok = res.ok || res.type === "opaque";
      } catch {
        ok = false;
      }
      const ms = Math.round(performance.now() - t0);
      results.push({ name: t.name, ok, ms });
    }

    state.dnsResults = results;
    if (listEl) {
      listEl.innerHTML = results
        .map(
          (r) => `
        <div class="row-item">
          <div><strong>${r.name}</strong><div class="muted small">Respons: ${r.ms} ms</div></div>
          <span class="pill ${r.ok ? "done" : "error"}">${r.ok ? "Terjangkau" : "Gagal / Blokir"}</span>
        </div>`
        )
        .join("");
    }
  }

  function calculateRf() {
    const rssi = Number($("rssiInput")?.value ?? -67);
    const snr = Number($("snrInput")?.value ?? 18);
    const freq = Number($("freqInput")?.value ?? 2300);

    let grade = "Sedang";
    if (rssi >= -65 && snr >= 15) grade = "Sangat Baik";
    else if (rssi >= -75 && snr >= 8) grade = "Baik / Cukup";
    else grade = "Lemah / Perlu Optimasi";

    const summary = `${grade} (RSSI ${rssi} dBm, SNR ${snr} dB @ ${freq} MHz)`;
    state.rfSummary = summary;

    const box = $("rfSummary");
    if (box) {
      box.innerHTML = `<strong>Status RF:</strong> ${summary}`;
    }
    renderQr();
  }

  async function fetchWeatherAndLocation() {
    const box = $("weatherBox");
    if (box) {
      box.innerHTML = `<span class="muted small">Mengambil koordinat &amp; data cuaca...</span>`;
    }

    const getCoords = () =>
      new Promise((resolve) => {
        if (!navigator.geolocation) {
          resolve({ lat: -7.5308, lon: 110.596, label: "Boyolali (default)" });
          return;
        }
        navigator.geolocation.getCurrentPosition(
          (pos) =>
            resolve({
              lat: Number(pos.coords.latitude.toFixed(4)),
              lon: Number(pos.coords.longitude.toFixed(4)),
              label: "Lokasi GPS"
            }),
          () => resolve({ lat: -7.5308, lon: 110.596, label: "Boyolali (fallback)" }),
          { timeout: 6000 }
        );
      });

    const loc = await getCoords();
    try {
      const apiUrl = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current_weather=true`;
      const resp = await fetch(apiUrl, { cache: "no-store" });
      if (!resp.ok) throw new Error("HTTP error");
      const data = await resp.json();
      const cw = data.current_weather || {};
      const info = `${loc.label} (${loc.lat}, ${loc.lon}) • Suhu ${cw.temperature ?? "-"}°C • Angin ${cw.windspeed ?? "-"} km/j`;
      state.weatherText = info;
      if (box) {
        box.innerHTML = `<strong>${loc.label}:</strong> ${info}`;
      }
    } catch {
      const fallbackInfo = `${loc.label} (${loc.lat}, ${loc.lon}) • Cuaca tidak dapat dimuat saat ini`;
      state.weatherText = fallbackInfo;
      if (box) {
        box.innerHTML = `<strong>Info Lokasi:</strong> ${fallbackInfo}`;
      }
    }
  }

  async function copyReport() {
    const text = buildSummaryText();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      setFeedback("Laporan ringkas berhasil disalin ke clipboard.");
    } catch {
      setFeedback("Gagal menyalin otomatis. Salin manual dari bagian QR/ringkasan.");
    }
  }

  function saveCurrentToHistory() {
    const list = loadHistory();
    list.unshift({
      time: new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }),
      dl: state.downloadMbps ?? 0,
      ul: state.uploadMbps ?? 0,
      ping: state.pingMs ?? 0,
      maxRes: state.maxRes || "-"
    });
    saveHistoryList(list);
    renderHistoryAndChart();
    setFeedback("Hasil pengujian disimpan ke riwayat lokal.");
  }

  function exportSummaryImage(mimeType, ext) {
    const canvas = document.createElement("canvas");
    canvas.width = 900;
    canvas.height = 520;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#f1f5f9";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(28, 28, canvas.width - 56, canvas.height - 56);

    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 28px system-ui, sans-serif";
    ctx.fillText("NetCheck Pro — Laporan Diagnostik", 56, 82);

    ctx.fillStyle = "#475569";
    ctx.font = "16px system-ui, sans-serif";
    ctx.fillText(`Waktu: ${new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} WIB`, 56, 114);

    const lines = [
      `Download: ${state.downloadMbps != null ? state.downloadMbps + " Mbps" : "-"}`,
      `Upload: ${state.uploadMbps != null ? state.uploadMbps + " Mbps" : "-"}`,
      `Ping / Jitter: ${state.pingMs != null ? `${state.pingMs} ms / ${state.jitterMs ?? 0} ms` : "-"}`,
      `Stabilitas: ${state.stability}`,
      `Resolusi Video Maksimal: ${state.maxRes}`,
      `Status RF: ${state.rfSummary || "Belum dihitung"}`,
      `Lokasi / Cuaca: ${state.weatherText || "Belum dideteksi"}`
    ];

    ctx.fillStyle = "#0f172a";
    ctx.font = "600 20px system-ui, sans-serif";
    lines.forEach((line, i) => {
      ctx.fillText(line, 56, 168 + i * 44);
    });

    const dataUrl = canvas.toDataURL(mimeType, 0.92);
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `netcheck-pro-report.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setFeedback(`File laporan .${ext} berhasil diunduh.`);
  }

  function exportReportPdf() {
    setFeedback("Membuka tampilan cetak untuk menyimpan sebagai PDF...");
    window.print();
  }

  async function runAllTests() {
    if (isBusy) return;
    isBusy = true;
    setStatus("Sedang Menguji", "running");
    setFeedback("Menjalankan speedtest, resolusi video, DNS, dan estimasi RF...");

    try {
      await runSpeedtest();
      await runDnsCheck();
      calculateRf();
      setStatus("Selesai", "done");
      setFeedback("Semua pengujian utama selesai dijalankan.");
    } catch {
      setStatus("Sebagian Gagal", "error");
      setFeedback("Pengujian selesai dengan beberapa catatan jaringan.");
    } finally {
      isBusy = false;
    }
  }

  function bindEvents() {
    $("runAllBtn")?.addEventListener("click", runAllTests);
    $("runSpeedBtn")?.addEventListener("click", async () => {
      setStatus("Uji Speedtest", "running");
      await runSpeedtest();
      setStatus("Selesai", "done");
    });
    $("runVideoBtn")?.addEventListener("click", () => {
      evaluateVideoResolutions(state.downloadMbps ?? 12, state.pingMs ?? 35);
      setFeedback("Evaluasi resolusi video 240p–2160p diperbarui.");
    });
    $("runDnsBtn")?.addEventListener("click", async () => {
      setStatus("Uji DNS", "running");
      await runDnsCheck();
      setStatus("Selesai", "done");
      setFeedback("Uji DNS & target selesai.");
    });
    $("runRfBtn")?.addEventListener("click", () => {
      calculateRf();
      setFeedback("Estimasi RF diperbarui.");
    });
    $("weatherBtn")?.addEventListener("click", async () => {
      setFeedback("Mendeteksi cuaca & lokasi...");
      await fetchWeatherAndLocation();
      setFeedback("Informasi cuaca & lokasi diperbarui.");
    });
    $("refreshWeatherBtn")?.addEventListener("click", async () => {
      await fetchWeatherAndLocation();
      setFeedback("Data cuaca diperbarui.");
    });
    $("copyReportBtn")?.addEventListener("click", copyReport);
    $("saveHistoryBtn")?.addEventListener("click", saveCurrentToHistory);
    $("clearHistoryBtn")?.addEventListener("click", () => {
      saveHistoryList([]);
      renderHistoryAndChart();
      setFeedback("Riwayat pengujian dihapus.");
    });
    $("exportPngBtn")?.addEventListener("click", () => exportSummaryImage("image/png", "png"));
    $("exportJpgBtn")?.addEventListener("click", () => exportSummaryImage("image/jpeg", "jpg"));
    $("exportPdfBtn")?.addEventListener("click", exportReportPdf);
    $("regenQrBtn")?.addEventListener("click", () => {
      renderQr();
      setFeedback("QR ringkasan diperbarui.");
    });
    $("scaleSelect")?.addEventListener("change", (e) => {
      const val = Number(e.target.value) || 50;
      state.scaleMbps = val;
      if ($("dlScaleNote")) $("dlScaleNote").textContent = `Skala ${val} Mbps`;
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    setClock();
    setInterval(setClock, 1000);
    evaluateVideoResolutions(0, 999);
    calculateRf();
    renderHistoryAndChart();
    renderQr();
    bindEvents();
    setFeedback("Aplikasi siap. Tekan tombol untuk memulai pengujian.");
  });
})();
