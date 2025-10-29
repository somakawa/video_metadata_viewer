const dropZone = document.getElementById("drop-zone");
const fileInput = document.getElementById("file-input");
const resultsContent = document.getElementById("results-content");
const langButtons = document.querySelectorAll(".lang-switcher__btn");
const themeToggleButton = document.getElementById("theme-toggle");
const metaDescriptionTag = document.querySelector('meta[name="description"]');
const metaKeywordsTag = document.querySelector('meta[name="keywords"]');
const metaThemeColorTag = document.querySelector('meta[name="theme-color"]');
const twitterTitleMeta = document.querySelector('meta[name="twitter:title"]');
const twitterDescriptionMeta = document.querySelector('meta[name="twitter:description"]');
const ogTitleMeta = document.querySelector('meta[property="og:title"]');
const ogDescriptionMeta = document.querySelector('meta[property="og:description"]');
const ogUrlMeta = document.querySelector('meta[property="og:url"]');
const ogLocaleMeta = document.querySelector('meta[property="og:locale"]');
const ogLocaleAlternateMeta = document.querySelector('meta[property="og:locale:alternate"]');
const ogSiteNameMeta = document.querySelector('meta[property="og:site_name"]');
const canonicalLink = document.getElementById("canonical-link");
const altLinkJa = document.getElementById("alt-lang-ja");
const altLinkEn = document.getElementById("alt-lang-en");
const altLinkDefault = document.getElementById("alt-lang-default");
const structuredDataScript = document.getElementById("structured-data");
const structuredDataTemplate = structuredDataScript
  ? JSON.parse(structuredDataScript.textContent)
  : null;

const DEFAULT_LANG = "ja";
const SUPPORTED_LANGS = ["ja", "en"];
let currentMessages = {};
let currentLang = DEFAULT_LANG;

function t(key, fallback) {
  return currentMessages[key] ?? fallback ?? key;
}

async function copyTextToClipboard(text) {
  if (!text) {
    throw new Error("Empty clipboard payload");
  }

  if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "readonly");
  textarea.style.position = "absolute";
  textarea.style.left = "-9999px";
  document.body.appendChild(textarea);
  textarea.select();
  try {
    const successful = document.execCommand("copy");
    if (!successful) {
      throw new Error("execCommand failed");
    }
  } finally {
    document.body.removeChild(textarea);
  }
}

function getLanguageFromUrl() {
  try {
    const url = new URL(window.location.href);
    const lang = url.searchParams.get("lang")?.toLowerCase();
    if (lang && SUPPORTED_LANGS.includes(lang)) {
      return lang;
    }
  } catch (error) {
    console.warn("[i18n] Failed to parse language from URL", error);
  }
  return null;
}

function determineInitialTheme() {
  const stored = localStorage.getItem(THEME_STORAGE_KEY);
  if (stored === Theme.LIGHT || stored === Theme.DARK || stored === Theme.AUTO) {
    return stored;
  }
  return Theme.AUTO;
}

function updateThemeColorMeta() {
  if (!metaThemeColorTag) {
    return;
  }
  const bg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
  if (bg) {
    metaThemeColorTag.setAttribute("content", bg);
  }
}

function updateThemeToggleButton() {
  if (!themeToggleButton) {
    return;
  }
  const labelBase = t("themeToggleLabel", "テーマ切り替え");
  const modeLabel =
    selectedTheme === Theme.DARK
      ? t("themeDark", "ダーク")
      : selectedTheme === Theme.LIGHT
        ? t("themeLight", "ライト")
        : t("themeAuto", "自動");

  themeToggleButton.textContent = `${labelBase}: ${modeLabel}`;
  themeToggleButton.setAttribute("aria-label", `${labelBase}: ${modeLabel}`);
}

function applyTheme(theme) {
  selectedTheme = theme;
  const root = document.documentElement;
  root.classList.remove("theme-light", "theme-dark", "theme-auto");
  if (theme === Theme.LIGHT) {
    root.classList.add("theme-light");
  } else if (theme === Theme.DARK) {
    root.classList.add("theme-dark");
  } else {
    root.classList.add("theme-auto");
  }

  const prefersDark = prefersDarkQuery ? prefersDarkQuery.matches : false;
  const effectiveTheme = theme === Theme.AUTO ? (prefersDark ? Theme.DARK : Theme.LIGHT) : theme;
  root.style.colorScheme = effectiveTheme === Theme.DARK ? "dark" : "light";
  updateThemeColorMeta();
}

function syncLanguageParameter() {
  try {
    const url = new URL(window.location.href);
    if (currentLang === DEFAULT_LANG) {
      url.searchParams.delete("lang");
    } else {
      url.searchParams.set("lang", currentLang);
    }
    history.replaceState({}, "", url.toString());
  } catch (error) {
    console.warn("[i18n] Failed to sync language parameter", error);
  }
}

function setTheme(theme) {
  localStorage.setItem(THEME_STORAGE_KEY, theme);
  applyTheme(theme);
  updateThemeToggleButton();
}

function handleThemeToggleClick() {
  const nextTheme = themeCycle[selectedTheme] ?? Theme.AUTO;
  setTheme(nextTheme);
}

function handlePrefersColorSchemeChange() {
  if (!prefersDarkQuery) {
    return;
  }
  if (selectedTheme === Theme.AUTO) {
    applyTheme(Theme.AUTO);
    updateThemeToggleButton();
  }
}

function registerPrefersColorSchemeListener() {
  if (!prefersDarkQuery) {
    return;
  }
  if (typeof prefersDarkQuery.addEventListener === "function") {
    prefersDarkQuery.addEventListener("change", handlePrefersColorSchemeChange);
  } else if (typeof prefersDarkQuery.addListener === "function") {
    prefersDarkQuery.addListener(handlePrefersColorSchemeChange);
  }
}

function initTheme() {
  const initialTheme = determineInitialTheme();
  applyTheme(initialTheme);
  updateThemeToggleButton();
  if (themeToggleButton) {
    themeToggleButton.addEventListener("click", handleThemeToggleClick);
  }
  registerPrefersColorSchemeListener();
}

const META_FALLBACKS = {
  title: "動画メタデータビューワー",
  metaDescription:
    "mp4 / mov / avi / mkv / webm など主要なフォーマットに対応し、ブラウザだけで安全に動画メタデータを解析できる無料ツールです。動画や解析情報が外部に送信されることはありません。Secure browser-based video metadata viewer for creators worldwide.",
  metaKeywords:
    "動画メタデータ,MediaInfo,mp4解析,ブラウザツール,動画情報,無料ツール,情報,カメラ,サイズ,解像度,画角,レンズ,機材,video metadata,mediainfo,camera,resolution,focal length,lens,gear",
  ogDescription:
    "主要な動画フォーマットに対応し、ブラウザだけで安全にメタデータを解析できる無料ツールです。動画データは外部へ送信されません。Secure browser-based video metadata viewer for creators worldwide.",
};

const Theme = {
  AUTO: "auto",
  LIGHT: "light",
  DARK: "dark",
};

const THEME_STORAGE_KEY = "app-theme-mode";
const themeCycle = {
  [Theme.AUTO]: Theme.LIGHT,
  [Theme.LIGHT]: Theme.DARK,
  [Theme.DARK]: Theme.AUTO,
};

const prefersDarkQuery =
  typeof window.matchMedia === "function" ? window.matchMedia("(prefers-color-scheme: dark)") : null;
let selectedTheme = Theme.AUTO;

let mediaInfoInstance;
let mediaInfoInitPromise;

const statusIcons = {
  processing: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
    <path d="M12 2a10 10 0 1010 10h-2a8 8 0 11-8-8z"></path>
  </svg>`,
  success: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
    <path d="M9 16.2l-3.5-3.5-1.4 1.4L9 19 20.3 7.7l-1.4-1.4z"></path>
  </svg>`,
  error: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
    <path d="M12 2a10 10 0 1010 10A10 10 0 0012 2zm1 15h-2v-2h2zm0-4h-2V7h2z"></path>
  </svg>`,
};

async function getMediaInfo() {
  if (mediaInfoInstance) {
    return mediaInfoInstance;
  }

  if (!mediaInfoInitPromise) {
    console.info("[MediaInfo] 初期化開始: assets/MediaInfoModule.wasm を読み込みます");
    mediaInfoInitPromise = fetch("assets/MediaInfoModule.wasm", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error(`WASM ファイルの取得に失敗しました (${response.status} ${response.statusText})`);
        }
        const wasmBinary = new Uint8Array(await response.arrayBuffer());
        console.debug("[MediaInfo] WASM バイナリ取得完了", { bytes: wasmBinary.byteLength });

        return MediaInfo({
          locateFile: (path) => {
            const resolvedPath = `assets/${path}`;
            console.debug(`[MediaInfo] locateFile 呼び出し: ${path} -> ${resolvedPath}`);
            return resolvedPath;
          },
          wasmBinary,
          format: "object",
        });
      })
      .then((instance) => {
        console.info("[MediaInfo] 初期化成功");
        mediaInfoInstance = instance;
        return instance;
      })
      .catch((error) => {
        console.error("[MediaInfo] 初期化失敗", error);
        mediaInfoInitPromise = null;
        throw error;
      });
  }

  return mediaInfoInitPromise;
}

async function loadMessages(lang) {
  if (!SUPPORTED_LANGS.includes(lang)) {
    lang = DEFAULT_LANG;
  }
  const response = await fetch(`locales/${lang}.json`, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`Failed to load locale file for ${lang}`);
  }
  currentMessages = await response.json();
  currentLang = lang;
  document.documentElement.lang = lang;
  localStorage.setItem("app-lang", lang);
  console.info(`[i18n] Loaded messages for ${lang}`);
  applyTranslations();
  updateActiveLangButton();
  syncLanguageParameter();
  updateThemeToggleButton();
  updateDocumentMeta();
}

function updateActiveLangButton() {
  langButtons.forEach((button) => {
    const isActive = button.dataset.lang === currentLang;
    button.classList.toggle("is-active", isActive);
    button.setAttribute("aria-pressed", String(isActive));
  });
}

function translateElement(element) {
  const key = element.dataset.i18n;
  if (!key) {
    return;
  }
  const message = currentMessages[key];
  if (typeof message === "string") {
    element.textContent = message;
    if (element.classList.contains("copy-json-button")) {
      element.setAttribute("aria-label", message);
    }
  }
}

function applyTranslations(container = document) {
  container.querySelectorAll("[data-i18n]").forEach(translateElement);
}

function getCanonicalUrl() {
  const url = new URL(window.location.href);
  url.hash = "";
  if (currentLang === DEFAULT_LANG) {
    url.searchParams.delete("lang");
  } else {
    url.searchParams.set("lang", currentLang);
  }
  return url.toString();
}

function updateCanonicalUrls() {
  const canonicalUrl = getCanonicalUrl();
  if (canonicalLink) {
    canonicalLink.setAttribute("href", canonicalUrl);
  }
  if (ogUrlMeta) {
    ogUrlMeta.setAttribute("content", canonicalUrl);
  }
  return canonicalUrl;
}

function updateAlternateLinks(canonicalUrl) {
  if (!altLinkJa || !altLinkEn || !altLinkDefault) {
    return;
  }
  try {
    const jaUrl = new URL(canonicalUrl);
    jaUrl.searchParams.delete("lang");
    const enUrl = new URL(canonicalUrl);
    enUrl.searchParams.set("lang", "en");

    altLinkJa.setAttribute("href", jaUrl.toString());
    altLinkEn.setAttribute("href", enUrl.toString());
    altLinkDefault.setAttribute("href", jaUrl.toString());
  } catch (error) {
    console.warn("[i18n] Failed to update alternate links", error);
  }
}

function updateStructuredData(title, description, url) {
  if (!structuredDataTemplate || !structuredDataScript) {
    return;
  }
  const data = JSON.parse(JSON.stringify(structuredDataTemplate));
  data.name = title;
  data.description = description;
  data.url = url;
  data.inLanguage = currentLang;
  if (data.offers) {
    data.offers.priceCurrency = currentLang === "en" ? "USD" : "JPY";
  }
  structuredDataScript.textContent = JSON.stringify(data, null, 2);
}

function updateDocumentMeta() {
  const title = t("title", META_FALLBACKS.title);
  const description = t("metaDescription", META_FALLBACKS.metaDescription);
  const keywords = t("metaKeywords", META_FALLBACKS.metaKeywords);
  const ogDescription = t("ogDescription", META_FALLBACKS.ogDescription);

  document.title = title;

  if (metaDescriptionTag) {
    metaDescriptionTag.setAttribute("content", description);
  }
  if (metaKeywordsTag) {
    metaKeywordsTag.setAttribute("content", keywords);
  }
  if (ogTitleMeta) {
    ogTitleMeta.setAttribute("content", title);
  }
  if (ogSiteNameMeta) {
    ogSiteNameMeta.setAttribute("content", title);
  }
  if (ogDescriptionMeta) {
    ogDescriptionMeta.setAttribute("content", ogDescription);
  }
  if (ogLocaleMeta) {
    ogLocaleMeta.setAttribute("content", currentLang === "en" ? "en_US" : "ja_JP");
  }
  if (ogLocaleAlternateMeta) {
    ogLocaleAlternateMeta.setAttribute("content", currentLang === "en" ? "ja_JP" : "en_US");
  }
  if (twitterTitleMeta) {
    twitterTitleMeta.setAttribute("content", title);
  }
  if (twitterDescriptionMeta) {
    twitterDescriptionMeta.setAttribute("content", ogDescription);
  }

  const canonicalUrl = updateCanonicalUrls();
  updateStructuredData(title, ogDescription, canonicalUrl);
  updateAlternateLinks(canonicalUrl);
  updateThemeColorMeta();
}

function determineInitialLanguage() {
  const urlLang = getLanguageFromUrl();
  if (urlLang) {
    return urlLang;
  }
  const stored = localStorage.getItem("app-lang");
  if (stored && SUPPORTED_LANGS.includes(stored)) {
    return stored;
  }
  const browser = navigator.language?.split("-")[0]?.toLowerCase();
  if (browser && SUPPORTED_LANGS.includes(browser)) {
    return browser;
  }
  return DEFAULT_LANG;
}

async function initLocalization() {
  const initial = determineInitialLanguage();
  try {
    await loadMessages(initial);
  } catch (error) {
    console.error(`[i18n] Failed to load locale ${initial}`, error);
    if (initial !== DEFAULT_LANG) {
      try {
        await loadMessages(DEFAULT_LANG);
      } catch (fallbackError) {
        console.error("[i18n] Failed to load default locale", fallbackError);
      }
    }
  } finally {
    updateDocumentMeta();
  }
}

function resetResults() {
  resultsContent.innerHTML = "";
}

function showAlert(message, type = "error") {
  resetResults();
  const alert = document.createElement("div");
  alert.className = `alert alert--${type}`;
  alert.textContent = message;
  resultsContent.prepend(alert);
  setTimeout(() => {
    alert.remove();
    if (!resultsContent.children.length) {
      const placeholder = document.createElement("p");
      placeholder.className = "placeholder";
      placeholder.dataset.i18n = "noResults";
      placeholder.textContent = t("noResults", "まだ解析結果はありません。");
      resultsContent.appendChild(placeholder);
      translateElement(placeholder);
    }
  }, 6000);
}

function renderStatus(icon, message, className = "", messageKey) {
  const wrapper = document.createElement("div");
  wrapper.className = `status ${className}`.trim();
  wrapper.innerHTML = icon;

  const textSpan = document.createElement("span");
  if (messageKey) {
    textSpan.dataset.i18n = messageKey;
    textSpan.textContent = message ?? t(messageKey);
    translateElement(textSpan);
  } else {
    textSpan.textContent = message ?? "";
  }
  wrapper.appendChild(textSpan);

  return wrapper;
}

function createCard(file) {
  const card = document.createElement("article");
  card.className = "card";

  const header = document.createElement("header");
  header.className = "card__header";

  const title = document.createElement("h3");
  title.textContent = file.name;
  header.appendChild(title);

  const badge = document.createElement("span");
  badge.className = "badge";
  badge.textContent = formatSize(file.size);
  header.appendChild(badge);

  card.appendChild(header);
  return card;
}

function getCardHeader(card) {
  return card.querySelector(".card__header");
}

function ensureCopyButton(card, jsonData) {
  const header = getCardHeader(card);
  if (!header) {
    return;
  }

  let button = header.querySelector(".copy-json-button");
  if (!button) {
    button = document.createElement("button");
    button.type = "button";
    button.className = "copy-json-button";
    button.dataset.i18n = "copyJsonButton";
    button.setAttribute("aria-label", t("copyJsonButton", "JSON形式でコピー"));
    button.textContent = t("copyJsonButton", "JSON形式でコピー");
    translateElement(button);
    button.addEventListener("click", handleCopyButtonClick);
    header.appendChild(button);
  }

  button.dataset.jsonPayload = jsonData;
}

async function handleCopyButtonClick(event) {
  const target = event.currentTarget;
  if (!(target instanceof HTMLElement)) {
    return;
  }
  const payload = target.dataset.jsonPayload;
  if (!payload) {
    return;
  }

  const successMessage = t("copyJsonSuccess", "コピーしました");
  const errorMessage = t("copyJsonError", "コピーに失敗しました");

  try {
    await copyTextToClipboard(payload);
    target.textContent = successMessage;
  } catch (error) {
    console.error("[Clipboard] Copy failed", error);
    target.textContent = errorMessage;
  }

  setTimeout(() => {
    translateElement(target);
  }, 2000);
}

function formatSize(bytes) {
  if (!Number.isFinite(bytes)) {
    return t("unknownSize", "サイズ不明");
  }
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let unit = units.shift();
  while (value >= 1024 && units.length > 0) {
    value /= 1024;
    unit = units.shift();
  }
  return `${value.toFixed(unit === "B" ? 0 : 1)} ${unit}`;
}

function createProgressTracker(totalBytes) {
  const container = document.createElement("div");
  container.className = "progress";

  const bar = document.createElement("div");
  bar.className = "progress__bar";
  const fill = document.createElement("div");
  fill.className = "progress__fill";
  bar.appendChild(fill);

  const label = document.createElement("span");
  label.className = "progress__label";
  label.textContent = "0%";

  container.appendChild(bar);
  container.appendChild(label);

  const resolvedTotalLabel = Number.isFinite(totalBytes)
    ? formatSize(totalBytes)
    : t("unknownSize", "サイズ不明");

  return {
    element: container,
    update(bytes) {
      if (!Number.isFinite(bytes) || !Number.isFinite(totalBytes) || totalBytes === 0) {
        fill.style.width = "100%";
        label.textContent = resolvedTotalLabel;
        return;
      }
      const safeBytes = Math.min(Math.max(bytes, 0), totalBytes);
      const percent = Math.round((safeBytes / totalBytes) * 1000) / 10;
      fill.style.width = `${percent}%`;
      label.textContent = `${percent.toFixed(1)}% (${formatSize(safeBytes)} / ${resolvedTotalLabel})`;
    },
    complete() {
      fill.style.width = "100%";
      label.textContent = `100% (${resolvedTotalLabel})`;
    },
    error() {
      container.classList.add("progress--error");
    },
  };
}

function renderExtraSection(extra) {
  if (extra === undefined || extra === null) {
    return null;
  }

  const section = document.createElement("div");
  section.className = "track__extra";

  const heading = document.createElement("h5");
  heading.dataset.i18n = "extraHeading";
  heading.textContent = t("extraHeading", "追加情報 (extra)");
  translateElement(heading);
  section.appendChild(heading);

  const content = document.createElement("div");
  content.className = "extra-content";

  if (Array.isArray(extra)) {
    if (extra.length === 0) {
      const empty = document.createElement("p");
      empty.className = "placeholder";
      empty.dataset.i18n = "emptyExtra";
      empty.textContent = t("emptyExtra", "追加情報は空です。");
      translateElement(empty);
      content.appendChild(empty);
    } else if (extra.every((item) => item && typeof item === "object" && !Array.isArray(item))) {
      const columns = Array.from(
        extra.reduce((set, item) => {
          Object.keys(item).forEach((key) => set.add(key));
          return set;
        }, new Set())
      );

      const table = document.createElement("table");
      table.className = "metadata extra-table";
      const thead = document.createElement("thead");
      const headRow = document.createElement("tr");
      columns.forEach((column) => {
        const th = document.createElement("th");
        th.textContent = column;
        headRow.appendChild(th);
      });
      thead.appendChild(headRow);

      const tbody = document.createElement("tbody");
      extra.forEach((item) => {
        const row = document.createElement("tr");
        columns.forEach((column) => {
          const cell = document.createElement("td");
          const value = column in item ? item[column] : "";
          cell.textContent = formatValue(value);
          row.appendChild(cell);
        });
        tbody.appendChild(row);
      });

      table.appendChild(thead);
      table.appendChild(tbody);
      content.appendChild(table);
    } else {
      const list = document.createElement("ul");
      list.className = "extra-list";
      extra.forEach((value) => {
        const li = document.createElement("li");
        li.textContent = formatValue(value);
        list.appendChild(li);
      });
      content.appendChild(list);
    }
  } else if (typeof extra === "object") {
    const table = document.createElement("table");
    table.className = "metadata extra-table";
    const tbody = document.createElement("tbody");
    Object.entries(extra).forEach(([key, value]) => {
      const row = document.createElement("tr");
      const keyCell = document.createElement("th");
      keyCell.textContent = key;
      const valueCell = document.createElement("td");
      valueCell.textContent = formatValue(value);
      row.appendChild(keyCell);
      row.appendChild(valueCell);
      tbody.appendChild(row);
    });
    table.appendChild(tbody);
    content.appendChild(table);
  } else {
    const paragraph = document.createElement("p");
    paragraph.textContent = formatValue(extra);
    content.appendChild(paragraph);
  }

  section.appendChild(content);
  return section;
}

function formatValue(value) {
  if (value === null || value === undefined || value === "") {
    return "";
  }

  if (Array.isArray(value)) {
    return value.join(", ");
  }

  if (typeof value === "object") {
    return JSON.stringify(value);
  }

  return String(value);
}

function buildMetadataTable(track) {
  const table = document.createElement("table");
  table.className = "metadata";

  const tbody = document.createElement("tbody");
  const entries = Object.entries(track).filter(
    ([key, value]) =>
      key !== "@type" && key !== "extra" && value !== undefined && value !== null && value !== ""
  );

  if (entries.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.dataset.i18n = "noMetadata";
    cell.textContent = t("noMetadata", "メタデータが見つかりませんでした。");
    translateElement(cell);
    cell.colSpan = 2;
    row.appendChild(cell);
    tbody.appendChild(row);
  } else {
    for (const [key, value] of entries) {
      const row = document.createElement("tr");
      const keyCell = document.createElement("th");
      keyCell.textContent = key;
      const valueCell = document.createElement("td");
      valueCell.textContent = formatValue(value);
      row.appendChild(keyCell);
      row.appendChild(valueCell);
      tbody.appendChild(row);
    }
  }

  table.appendChild(tbody);
  return table;
}

function renderTracks(card, tracks) {
  tracks.forEach((track, index) => {
    const type = track["@type"] || `Track ${index + 1}`;
    const container = document.createElement("section");
    container.className = "track";

    const heading = document.createElement("h4");
    heading.className = "track__title";
    heading.textContent = type;
    container.appendChild(heading);

    container.appendChild(buildMetadataTable(track));

    const extraSection = renderExtraSection(track.extra);
    if (extraSection) {
      container.appendChild(extraSection);
    }

    const rawDetails = document.createElement("details");
    const summary = document.createElement("summary");
    summary.dataset.i18n = "showJson";
    summary.textContent = t("showJson", "JSON を表示");
    translateElement(summary);
    rawDetails.appendChild(summary);

    const pre = document.createElement("pre");
    const trackForJson = extraSection ? { ...track, extra: undefined } : track;
    pre.textContent = JSON.stringify(trackForJson, null, 2);
    rawDetails.appendChild(pre);
    container.appendChild(rawDetails);

    card.appendChild(container);
  });
}

async function analyzeFile(file, card) {
  const statusElement = renderStatus(
    statusIcons.processing,
    t("analysisInProgress", "解析中…"),
    "processing",
    "analysisInProgress"
  );
  card.appendChild(statusElement);
  const progress = createProgressTracker(file.size);
  card.appendChild(progress.element);

  try {
    console.info(`[Analyzer] 解析開始: ${file.name} (${file.size} bytes)`);
    const mediaInfo = await getMediaInfo();

    const result = await mediaInfo.analyzeData(
      () => file.size,
      async (size, offset) => {
        console.debug(
          `[Analyzer] チャンク読込: offset=${offset}, size=${size}, file=${file.name}`
        );
        const slice = file.slice(offset, offset + size);
        const arrayBuffer = await slice.arrayBuffer();
        const chunk = new Uint8Array(arrayBuffer);
        progress.update(offset + chunk.length);
        return chunk;
      }
    );

    const tracks = result?.media?.track || [];
    statusElement.replaceWith(
      renderStatus(statusIcons.success, t("analysisDone", "解析完了"), "", "analysisDone")
    );
    progress.complete();
    ensureCopyButton(card, JSON.stringify(result, null, 2));
    console.info(`[Analyzer] 解析成功: ${file.name}`, tracks);
    renderTracks(card, tracks);
  } catch (error) {
    console.error(error);
    statusElement.replaceWith(
      renderStatus(
        statusIcons.error,
        `${t("analysisFailed", "解析に失敗しました")}: ${
          error instanceof Error ? error.message : error
        }`,
        "error"
      )
    );
    console.error("[Analyzer] 解析エラー詳細", {
      fileName: file.name,
      fileSize: file.size,
      stack: error instanceof Error ? error.stack : String(error),
    });
    progress.error();
  }
}

function handleFiles(fileList) {
  if (!fileList || fileList.length === 0) {
    return;
  }

  if (fileList.length > 1) {
    showAlert(t("alertMultiple", "複数ファイルは解析できません。1 つずつ選択してください。"));
    return;
  }

  resetResults();

  const file = fileList[0];
  if (!file) {
    return;
  }

  console.info(`[Uploader] ファイル受信: ${file.name} (${file.type || "MIME 不明"})`);
  const card = createCard(file);
  resultsContent.appendChild(card);
  analyzeFile(file, card);
}

dropZone.addEventListener("dragover", (event) => {
  event.preventDefault();
  dropZone.classList.add("dragover");
});

dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("dragover");
});

dropZone.addEventListener("drop", (event) => {
  event.preventDefault();
  dropZone.classList.remove("dragover");
  handleFiles(event.dataTransfer.files);
});

fileInput.addEventListener("change", (event) => {
  handleFiles(event.target.files);
  fileInput.value = "";
});

initTheme();

langButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const lang = button.dataset.lang;
    if (!lang || lang === currentLang) {
      return;
    }
    loadMessages(lang).catch((error) =>
      console.error(`[i18n] Failed to switch to ${lang}`, error)
    );
  });
});

initLocalization().catch((error) => console.error("[i18n] Initialization failed", error));
