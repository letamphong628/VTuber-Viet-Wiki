/* ==========================================================================
   VTuber Việt Wiki — Interactive UI Preferences & Reading Utilities
   Compatible with MkDocs Material instant navigation (document$).
   ========================================================================== */

(function () {
  "use strict";

  var STORAGE_KEY = "vvw_settings_v1";
  var DEFAULTS = {
    radius: "rounded",
    avatar: "rounded",
    accent: "indigo",
    font: "md",
    motion: true,
    wide: false,
    progress: true,
  };

  var ACCENTS = [
    { id: "indigo", label: "Chàm xanh", color: "#3f51b5" },
    { id: "teal", label: "Ngọc lam", color: "#0f766e" },
    { id: "blue", label: "Xanh biển", color: "#2563eb" },
    { id: "rose", label: "Hồng đào", color: "#be123c" },
    { id: "amber", label: "Hổ phách", color: "#b45309" },
  ];

  function loadSettings() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return Object.assign({}, DEFAULTS);
      var parsed = JSON.parse(raw);
      return Object.assign({}, DEFAULTS, parsed || {});
    } catch (err) {
      return Object.assign({}, DEFAULTS);
    }
  }

  function saveSettings(settings) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch (err) {
      /* Storage unavailable (private mode, quota, etc.) */
    }
  }

  function applySettings(settings) {
    var root = document.documentElement;
    root.setAttribute("data-vvw-radius", settings.radius);
    root.setAttribute("data-vvw-avatar", settings.avatar);
    root.setAttribute("data-vvw-accent", settings.accent);
    root.setAttribute("data-vvw-font", settings.font);
    root.setAttribute("data-vvw-motion", settings.motion ? "on" : "off");
    root.setAttribute("data-vvw-wide", settings.wide ? "on" : "off");
    root.setAttribute("data-vvw-progress", settings.progress ? "on" : "off");
  }

  var settings = loadSettings();
  applySettings(settings);

  var toastTimer = null;
  function showToast(message) {
    var toast = document.getElementById("vvw-toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "vvw-toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("is-visible");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 2200);
  }

  /* ========================================================================
     Reading Progress Bar
     ======================================================================== */
  var scrollRaf = null;
  function updateProgressBar() {
    scrollRaf = null;
    var bar = document.getElementById("vvw-progress-bar");
    if (!bar) return;
    var docEl = document.documentElement;
    var scrollTop = window.scrollY || docEl.scrollTop || 0;
    var scrollHeight = docEl.scrollHeight - docEl.clientHeight;
    var ratio = scrollHeight > 0 ? Math.min(1, Math.max(0, scrollTop / scrollHeight)) : 0;
    bar.style.transform = "scaleX(" + ratio.toFixed(4) + ")";
  }

  function ensureProgressBar() {
    if (!document.getElementById("vvw-progress-bar")) {
      var bar = document.createElement("div");
      bar.id = "vvw-progress-bar";
      bar.setAttribute("aria-hidden", "true");
      document.body.appendChild(bar);
    }
    updateProgressBar();
  }

  window.addEventListener(
    "scroll",
    function () {
      if (!scrollRaf) {
        scrollRaf = window.requestAnimationFrame(updateProgressBar);
      }
    },
    { passive: true }
  );

  window.addEventListener(
    "resize",
    function () {
      if (!scrollRaf) {
        scrollRaf = window.requestAnimationFrame(updateProgressBar);
      }
    },
    { passive: true }
  );

  /* ========================================================================
     Settings Button & Slide-over Panel
     ======================================================================== */
  function syncPanelControls() {
    var panel = document.getElementById("vvw-settings-panel");
    if (!panel) return;

    panel.querySelectorAll("[data-vvw-set]").forEach(function (btn) {
      var key = btn.getAttribute("data-vvw-set");
      var val = btn.getAttribute("data-vvw-val");
      var active = String(settings[key]) === val;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });

    panel.querySelectorAll("input[data-vvw-toggle]").forEach(function (input) {
      var key = input.getAttribute("data-vvw-toggle");
      input.checked = Boolean(settings[key]);
    });
  }

  function openSettingsPanel() {
    var overlay = document.getElementById("vvw-settings-overlay");
    var panel = document.getElementById("vvw-settings-panel");
    if (!overlay || !panel) return;
    syncPanelControls();
    overlay.classList.add("is-open");
    panel.classList.add("is-open");
    panel.setAttribute("aria-hidden", "false");
    var closeBtn = document.getElementById("vvw-settings-close");
    if (closeBtn) closeBtn.focus();
  }

  function closeSettingsPanel() {
    var overlay = document.getElementById("vvw-settings-overlay");
    var panel = document.getElementById("vvw-settings-panel");
    if (!overlay || !panel) return;
    overlay.classList.remove("is-open");
    panel.classList.remove("is-open");
    panel.setAttribute("aria-hidden", "true");
    var trigger = document.getElementById("vvw-settings-btn");
    if (trigger) trigger.focus();
  }

  function navigateToRandomVtuber() {
    var links = Array.prototype.slice.call(
      document.querySelectorAll(".md-nav--primary a.md-nav__link[href]")
    );
    var currentPath = window.location.pathname.replace(/\/+$/, "");
    var candidates = [];
    var seen = {};

    links.forEach(function (a) {
      try {
        var url = new URL(a.href, window.location.href);
        if (url.origin !== window.location.origin) return;
        var normPath = url.pathname.replace(/\/+$/, "");
        var isProfile =
          /-(vtuber|support)$/.test(normPath) || /\/07-iris-ch$/.test(normPath);
        if (!isProfile) return;
        if (seen[normPath]) return;
        seen[normPath] = true;
        if (normPath !== currentPath) {
          candidates.push(url.href);
        }
      } catch (err) {
        /* Skip malformed link */
      }
    });

    if (candidates.length === 0) {
      showToast("Chưa tìm thấy hồ sơ VTuber khác để chuyển đến");
      return;
    }

    var target = candidates[Math.floor(Math.random() * candidates.length)];
    closeSettingsPanel();
    window.location.href = target;
  }

  function buildPanelMarkup() {
    var swatchesHtml = ACCENTS.map(function (item) {
      return (
        '<button type="button" class="vvw-swatch" ' +
        'data-vvw-set="accent" data-vvw-val="' + item.id + '" ' +
        'style="background:' + item.color + '" ' +
        'title="' + item.label + '" aria-label="Màu nhấn ' + item.label + '" ' +
        'aria-pressed="false"></button>'
      );
    }).join("");

    return (
      '<div class="vvw-panel-header">' +
      '  <div class="vvw-panel-title-group">' +
      '    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
      '      <path d="M12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7m7.43-2.53c.04-.32.07-.64.07-.97s-.03-.66-.07-1l2.11-1.63a.5.5 0 0 0 .12-.64l-2-3.46a.5.5 0 0 0-.61-.22l-2.49 1a7.03 7.03 0 0 0-1.69-.98l-.38-2.65A.49.49 0 0 0 14 2h-4a.49.49 0 0 0-.49.42l-.38 2.65c-.61.25-1.17.59-1.69.98l-2.49-1a.5.5 0 0 0-.61.22l-2 3.46a.5.5 0 0 0 .12.64L4.57 11c-.04.34-.07.67-.07 1s.03.65.07.97l-2.11 1.66a.5.5 0 0 0-.12.64l2 3.46a.5.5 0 0 0 .61.22l2.49-1.01c.52.4 1.08.73 1.69.98l.38 2.65c.03.24.24.42.49.42h4c.25 0 .46-.18.49-.42l.38-2.65c.61-.25 1.17-.59 1.69-.98l2.49 1.01c.23.09.49 0 .61-.22l2-3.46a.5.5 0 0 0-.12-.64l-2.11-1.66Z"/>' +
      '    </svg>' +
      '    <div>' +
      '      <p class="vvw-panel-title">Cài đặt giao diện</p>' +
      '      <p class="vvw-panel-subtitle">Tùy chỉnh trải nghiệm đọc Wiki của bạn</p>' +
      '    </div>' +
      '  </div>' +
      '  <button type="button" id="vvw-settings-close" aria-label="Đóng cài đặt">&times;</button>' +
      '</div>' +
      '<div class="vvw-panel-body">' +
      '  <div class="vvw-setting-group">' +
      '    <span class="vvw-setting-label">Độ bo góc</span>' +
      '    <div class="vvw-segmented" role="group" aria-label="Độ bo góc">' +
      '      <button type="button" class="vvw-seg-btn" data-vvw-set="radius" data-vvw-val="soft">Nhẹ</button>' +
      '      <button type="button" class="vvw-seg-btn" data-vvw-set="radius" data-vvw-val="rounded">Vừa</button>' +
      '      <button type="button" class="vvw-seg-btn" data-vvw-set="radius" data-vvw-val="pill">Mềm mại</button>' +
      '    </div>' +
      '  </div>' +
      '  <div class="vvw-setting-group">' +
      '    <span class="vvw-setting-label">Khung ảnh đại diện</span>' +
      '    <div class="vvw-segmented" role="group" aria-label="Khung ảnh đại diện">' +
      '      <button type="button" class="vvw-seg-btn" data-vvw-set="avatar" data-vvw-val="rounded">Vuông bo góc</button>' +
      '      <button type="button" class="vvw-seg-btn" data-vvw-set="avatar" data-vvw-val="circle">Hình tròn</button>' +
      '    </div>' +
      '  </div>' +
      '  <div class="vvw-setting-group">' +
      '    <span class="vvw-setting-label">Tông màu nhấn</span>' +
      '    <div class="vvw-swatches" role="group" aria-label="Tông màu nhấn">' +
      swatchesHtml +
      '    </div>' +
      '  </div>' +
      '  <div class="vvw-setting-group">' +
      '    <span class="vvw-setting-label">Cỡ chữ đọc bài</span>' +
      '    <div class="vvw-segmented" role="group" aria-label="Cỡ chữ đọc bài">' +
      '      <button type="button" class="vvw-seg-btn" data-vvw-set="font" data-vvw-val="sm">Nhỏ</button>' +
      '      <button type="button" class="vvw-seg-btn" data-vvw-set="font" data-vvw-val="md">Chuẩn</button>' +
      '      <button type="button" class="vvw-seg-btn" data-vvw-set="font" data-vvw-val="lg">Lớn</button>' +
      '      <button type="button" class="vvw-seg-btn" data-vvw-set="font" data-vvw-val="xl">Rất lớn</button>' +
      '    </div>' +
      '  </div>' +
      '  <div class="vvw-setting-group">' +
      '    <span class="vvw-setting-label">Trải nghiệm đọc</span>' +
      '    <div class="vvw-toggle-list">' +
      '      <label class="vvw-toggle-row">' +
      '        <span class="vvw-toggle-info">' +
      '          <span class="vvw-toggle-name">Hiệu ứng chuyển động</span>' +
      '          <span class="vvw-toggle-desc">Mở trang và rê chuột mượt mà</span>' +
      '        </span>' +
      '        <span class="vvw-switch">' +
      '          <input type="checkbox" data-vvw-toggle="motion" />' +
      '          <span class="vvw-switch-track"></span>' +
      '        </span>' +
      '      </label>' +
      '      <label class="vvw-toggle-row">' +
      '        <span class="vvw-toggle-info">' +
      '          <span class="vvw-toggle-name">Chế độ đọc rộng</span>' +
      '          <span class="vvw-toggle-desc">Mở rộng khung nội dung trên màn hình lớn</span>' +
      '        </span>' +
      '        <span class="vvw-switch">' +
      '          <input type="checkbox" data-vvw-toggle="wide" />' +
      '          <span class="vvw-switch-track"></span>' +
      '        </span>' +
      '      </label>' +
      '      <label class="vvw-toggle-row">' +
      '        <span class="vvw-toggle-info">' +
      '          <span class="vvw-toggle-name">Thanh tiến trình đọc</span>' +
      '          <span class="vvw-toggle-desc">Hiển thị vạch theo dõi vị trí cuộn trang</span>' +
      '        </span>' +
      '        <span class="vvw-switch">' +
      '          <input type="checkbox" data-vvw-toggle="progress" />' +
      '          <span class="vvw-switch-track"></span>' +
      '        </span>' +
      '      </label>' +
      '    </div>' +
      '  </div>' +
      '</div>' +
      '<div class="vvw-panel-footer">' +
      '  <button type="button" id="vvw-random-vtuber" class="vvw-action-btn vvw-action-btn--primary">' +
      '    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
      '      <path d="M14.83 13.41 13.42 14.82l3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13M14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5m-9.08 0L4 5.41l5.17 5.17 1.41-1.41L5.42 4Z"/>' +
      '    </svg>' +
      '    Khám phá VTuber ngẫu nhiên' +
      '  </button>' +
      '  <button type="button" id="vvw-reset-settings" class="vvw-action-btn vvw-action-btn--ghost">' +
      '    Khôi phục mặc định' +
      '  </button>' +
      '</div>'
    );
  }

  function ensureSettingsUI() {
    /* Header trigger button */
    if (!document.getElementById("vvw-settings-btn")) {
      var headerInner = document.querySelector(".md-header__inner");
      if (headerInner) {
        var btn = document.createElement("button");
        btn.type = "button";
        btn.id = "vvw-settings-btn";
        btn.className = "md-header__button md-icon";
        btn.setAttribute("aria-label", "Cài đặt giao diện");
        btn.setAttribute("title", "Cài đặt giao diện");
        btn.innerHTML =
          '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
          '<path d="M12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7m7.43-2.53c.04-.32.07-.64.07-.97s-.03-.66-.07-1l2.11-1.63a.5.5 0 0 0 .12-.64l-2-3.46a.5.5 0 0 0-.61-.22l-2.49 1a7.03 7.03 0 0 0-1.69-.98l-.38-2.65A.49.49 0 0 0 14 2h-4a.49.49 0 0 0-.49.42l-.38 2.65c-.61.25-1.17.59-1.69.98l-2.49-1a.5.5 0 0 0-.61.22l-2 3.46a.5.5 0 0 0 .12.64L4.57 11c-.04.34-.07.67-.07 1s.03.65.07.97l-2.11 1.66a.5.5 0 0 0-.12.64l2 3.46a.5.5 0 0 0 .61.22l2.49-1.01c.52.4 1.08.73 1.69.98l.38 2.65c.03.24.24.42.49.42h4c.25 0 .46-.18.49-.42l.38-2.65c.61-.25 1.17-.59 1.69-.98l2.49 1.01c.23.09.49 0 .61-.22l2-3.46a.5.5 0 0 0-.12-.64l-2.11-1.66Z"/>' +
          "</svg>";
        btn.addEventListener("click", openSettingsPanel);
        headerInner.appendChild(btn);
      }
    }

    /* Overlay & Slide-over Panel */
    if (!document.getElementById("vvw-settings-overlay")) {
      var overlay = document.createElement("div");
      overlay.id = "vvw-settings-overlay";
      overlay.addEventListener("click", closeSettingsPanel);
      document.body.appendChild(overlay);
    }

    if (!document.getElementById("vvw-settings-panel")) {
      var panel = document.createElement("aside");
      panel.id = "vvw-settings-panel";
      panel.setAttribute("role", "dialog");
      panel.setAttribute("aria-modal", "true");
      panel.setAttribute("aria-label", "Cài đặt giao diện");
      panel.setAttribute("aria-hidden", "true");
      panel.innerHTML = buildPanelMarkup();
      document.body.appendChild(panel);

      panel.querySelector("#vvw-settings-close").addEventListener("click", closeSettingsPanel);

      panel.querySelectorAll("[data-vvw-set]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var key = btn.getAttribute("data-vvw-set");
          var val = btn.getAttribute("data-vvw-val");
          settings[key] = val;
          saveSettings(settings);
          applySettings(settings);
          syncPanelControls();
        });
      });

      panel.querySelectorAll("input[data-vvw-toggle]").forEach(function (input) {
        input.addEventListener("change", function () {
          var key = input.getAttribute("data-vvw-toggle");
          settings[key] = Boolean(input.checked);
          saveSettings(settings);
          applySettings(settings);
          if (key === "progress") updateProgressBar();
        });
      });

      panel
        .querySelector("#vvw-random-vtuber")
        .addEventListener("click", navigateToRandomVtuber);

      panel
        .querySelector("#vvw-reset-settings")
        .addEventListener("click", function () {
          settings = Object.assign({}, DEFAULTS);
          saveSettings(settings);
          applySettings(settings);
          syncPanelControls();
          updateProgressBar();
          showToast("Đã khôi phục cài đặt mặc định");
        });

      syncPanelControls();
    }
  }

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      var panel = document.getElementById("vvw-settings-panel");
      if (panel && panel.classList.contains("is-open")) {
        closeSettingsPanel();
      }
    }
  });

  /* ========================================================================
     Quick Filter Bar on Directory Page (cac-vtuber-vietnam)
     ======================================================================== */
  function normalizeText(str) {
    return (str || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d");
  }

  function setupDirectoryFilter() {
    if (window.location.pathname.indexOf("cac-vtuber-vietnam") === -1) return;
    if (document.querySelector(".vvw-filter-bar")) return;

    var article = document.querySelector(".md-content__inner");
    if (!article) return;

    var tables = Array.prototype.slice.call(
      article.querySelectorAll(".md-typeset table:not([class])")
    );
    if (tables.length === 0) return;

    var totalRows = 0;
    tables.forEach(function (tbl) {
      totalRows += tbl.querySelectorAll("tbody tr").length;
    });

    var bar = document.createElement("div");
    bar.className = "vvw-filter-bar";
    bar.innerHTML =
      '<div class="vvw-filter-input-wrap">' +
      '  <svg class="vvw-filter-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '    <circle cx="11" cy="11" r="8"></circle>' +
      '    <path d="m21 21-4.3-4.3"></path>' +
      '  </svg>' +
      '  <input type="text" id="vvw-filter-input" placeholder="Lọc nhanh tên VTuber, nhóm hoặc nền tảng (hỗ trợ không dấu)..." aria-label="Lọc nhanh danh sách VTuber" />' +
      '  <button type="button" id="vvw-filter-clear" aria-label="Xóa từ khóa lọc">&times;</button>' +
      '</div>' +
      '<span class="vvw-filter-count" id="vvw-filter-count">Hiển thị ' + totalRows + " mục</span>";

    var firstH2 = article.querySelector("h2");
    if (firstH2 && firstH2.parentNode) {
      firstH2.parentNode.insertBefore(bar, firstH2);
    } else {
      article.insertBefore(bar, article.firstChild);
    }

    var input = bar.querySelector("#vvw-filter-input");
    var clearBtn = bar.querySelector("#vvw-filter-clear");
    var countEl = bar.querySelector("#vvw-filter-count");

    function runFilter() {
      var q = normalizeText(input.value.trim());
      clearBtn.classList.toggle("is-visible", q.length > 0);
      var matched = 0;

      tables.forEach(function (tbl) {
        var rows = tbl.querySelectorAll("tbody tr");
        var visibleInTable = 0;
        rows.forEach(function (row) {
          var haystack = normalizeText(row.textContent || "");
          var hit = !q || haystack.indexOf(q) !== -1;
          row.classList.toggle("vvw-filter-hidden", !hit);
          if (hit) {
            matched += 1;
            visibleInTable += 1;
          }
        });

        var wrapper = tbl.closest(".md-typeset__scrollwrap") || tbl.parentElement;
        if (wrapper && wrapper.classList.contains("md-typeset__scrollwrap")) {
          wrapper.classList.toggle("vvw-filter-hidden", q.length > 0 && visibleInTable === 0);
        } else {
          tbl.classList.toggle("vvw-filter-hidden", q.length > 0 && visibleInTable === 0);
        }
      });

      countEl.textContent = q
        ? "Tìm thấy " + matched + " / " + totalRows + " mục"
        : "Hiển thị " + totalRows + " mục";
    }

    input.addEventListener("input", runFilter);
    clearBtn.addEventListener("click", function () {
      input.value = "";
      runFilter();
      input.focus();
    });
  }

  /* ========================================================================
     Lifecycle Initialization (supports both instant navigation & full load)
     ======================================================================== */
  function initPage() {
    applySettings(settings);
    ensureProgressBar();
    ensureSettingsUI();
    setupDirectoryFilter();
    updateProgressBar();
  }

  if (typeof window.document$ !== "undefined" && window.document$.subscribe) {
    window.document$.subscribe(function () {
      initPage();
    });
  } else if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initPage);
  } else {
    initPage();
  }
})();
