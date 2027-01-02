(() => {
  'use strict';

  function officialMessage(key, fallback, substitutions = []) {
    try {
      return globalThis.chrome?.i18n?.getMessage(key, substitutions.map(String)) || fallback;
    } catch {
      return fallback;
    }
  }


  const core = globalThis.YWHOfficialSearchFilterCore;
  const profileStore = globalThis.YWHOfficialProfileStore || null;

  if (
    !core ||
    typeof core.classifyChannel !== 'function' ||
    typeof core.shouldShowCategory !== 'function' ||
    typeof core.normalizeChannelPath !== 'function' ||
    typeof core.normalizeText !== 'function' ||
    typeof core.matchesExactChannelName !== 'function' ||
    typeof core.normalizeCreditAliases !== 'function' ||
    typeof core.inferCreditChannelCandidates !== 'function' ||
    typeof core.adoptCreditCandidate !== 'function'
  ) {
    return;
  }

  const {
    CATEGORY,
    MODE,
    adoptCreditCandidate,
    classifyChannel,
    inferCreditChannelCandidates,
    matchesExactChannelName,
    normalizeChannelPath,
    normalizeCreditAliases,
    normalizeText,
    shouldShowCategory,
  } = core;

  const PANEL_ID = 'ywh-osf-panel';
  const HIDDEN_CLASS = 'ywh-osf-hidden';
  const STORAGE_KEY = 'officialSearchFilter';
  const SETTINGS_SCHEMA_VERSION = 1;
  const CARD_SELECTOR =
    'ytd-video-renderer, yt-lockup-view-model';
  const CHANNEL_SELECTOR = [
    'ytd-channel-name a[href]',
    '#channel-name a[href]',
    '.yt-lockup-metadata-view-model__metadata a[href]',
    'a[href^="/channel/"]',
    'a[href^="/@"]',
    'a[href^="/c/"]',
    'a[href^="/user/"]',
  ].join(', ');

  const countLabels = Object.freeze({
    [CATEGORY.OFFICIAL]: officialMessage('officialRegisteredOfficialSources', '登録済み公式ソース'),
    [CATEGORY.CREDIT_RELATED]: officialMessage('officialCreditRelated', 'クレジット関連'),
    [CATEGORY.OTHER_TOPIC]: officialMessage('officialUnregisteredTopic', '未登録Topic'),
    [CATEGORY.OTHER]: officialMessage('officialOther', 'その他'),
    [CATEGORY.PENDING]: officialMessage('officialPending', '判定待ち'),
  });

  if (globalThis._ywhOfficialSearchFilter) {
    try {
      globalThis._ywhOfficialSearchFilter.cleanup();
    } catch {
      // A stale instance must not prevent a safe re-injection.
    }
  }

  const state = {
    mode: MODE.ALL,
    settings: createDefaultSettings(),
    persistedMode: MODE.ALL,
    loadPromise: null,
    storageChangeGeneration: 0,
    showSearchFilter: !hasStorageLocal(),
    visibilityChangeGeneration: 0,
    saveQueue: Promise.resolve(),
    observer: null,
    observingBody: false,
    scanTimer: null,
    disposed: false,
    counts: createEmptyCounts(),
    visibleCount: 0,
    exactHiddenCount: 0,
    exactToggle: null,
    setExactToggleLabel: null,
    pendingChannel: null,
    creditCandidates: [],
    creditRelatedVideoIds: new Set(),
    creditLookupKey: '',
    creditLookupGeneration: 0,
    creditLookupError: '',
    pageGeneration: 0,
    pageNavigating: false,
    previewGeneration: 0,
    previewPageHref: '',
    previewVideoIds: [],
    previewCreditsByVideoId: {},
    previewResults: {},
    previewRunning: false,
    previewCancelling: false,
    previewProcessed: 0,
    previewTotal: 0,
    previewMessage: '',
    effectiveProfileId: null,
    currentNormalizedQuery: '',
    temporaryRevealActive: false,
    panelExpanded: false,
    panel: null,
    panelHost: null,
  };

  function addTrustedListener(element, type, listener) {
    element.addEventListener(type, (event) => {
      if (event.isTrusted !== true) return;
      listener(event);
    });
  }

  function createDefaultSettings() {
    return {
      schemaVersion: SETTINGS_SCHEMA_VERSION,
      activeProfileId: null,
      globalMode: MODE.ALL,
      hideOtherGlobal: false,
      exactChannelMatch: false,
      profiles: {},
      queryBindings: {},
    };
  }

  function isPlainObject(value) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
      return false;
    }
    const prototype = Object.getPrototypeOf(value);
    if (prototype === null) return true;
    const constructor = Object.prototype.hasOwnProperty.call(
      prototype,
      'constructor'
    )
      ? prototype.constructor
      : null;
    return (
      typeof constructor === 'function' &&
      constructor.name === 'Object'
    );
  }

  function isValidMode(mode) {
    return mode === MODE.ALL || mode === MODE.OFFICIAL || mode === MODE.DISCOVERY;
  }

  function sanitizeChannel(value) {
    if (!isPlainObject(value)) return null;

    const channelId = String(value.channelId ?? '').trim();
    const canonicalPath = normalizeChannelPath(value.canonicalPath);
    const displayName = String(value.displayName ?? '').trim();
    if (!channelId && !canonicalPath) return null;

    return {
      ...(channelId ? { channelId } : {}),
      ...(canonicalPath ? { canonicalPath } : {}),
      displayName,
      enabled: value.enabled !== false,
    };
  }

  function sanitizeProfiles(value) {
    if (!isPlainObject(value)) return {};

    const profiles = {};
    for (const profileValue of Object.values(value)) {
      if (!isPlainObject(profileValue)) continue;
      const id = String(profileValue.id ?? '').trim();
      if (!id || ['__proto__', 'constructor', 'prototype'].includes(id)) {
        continue;
      }
      const aliases = Array.isArray(profileValue.aliases)
        ? profileValue.aliases
          .filter((alias) => typeof alias === 'string')
          .map((alias) => alias.trim())
          .filter(Boolean)
        : [];
      const channels = [];
      const channelValues = Array.isArray(profileValue.channels)
        ? profileValue.channels.map(sanitizeChannel).filter(Boolean)
        : [];
      for (const channel of channelValues) {
        const duplicateIndex = duplicateChannelIndex(channels, channel);
        if (duplicateIndex >= 0) {
          channels[duplicateIndex] = {
            ...channels[duplicateIndex],
            ...channel,
          };
        } else {
          channels.push(channel);
        }
      }
      profiles[id] = {
        id,
        displayName: String(profileValue.displayName ?? '').trim(),
        aliases,
        channels,
        mode: isValidMode(profileValue.mode)
          ? profileValue.mode
          : MODE.ALL,
      };
    }
    return profiles;
  }

  function sanitizeQueryBindings(value, profiles) {
    if (!isPlainObject(value)) return {};

    const bindings = {};
    const conflicts = new Set();
    for (const [query, profileIdValue] of Object.entries(value)) {
      const normalizedQuery = normalizeText(query);
      const profileId = String(profileIdValue ?? '').trim();
      if (!normalizedQuery || !profiles[profileId]) continue;
      if (
        Object.prototype.hasOwnProperty.call(bindings, normalizedQuery) &&
        bindings[normalizedQuery] !== profileId
      ) {
        delete bindings[normalizedQuery];
        conflicts.add(normalizedQuery);
        continue;
      }
      if (!conflicts.has(normalizedQuery)) {
        bindings[normalizedQuery] = profileId;
      }
    }
    return bindings;
  }

  function sanitizeSettings(value) {
    if (profileStore) return profileStore.sanitizeSettings(value);
    if (
      !isPlainObject(value) ||
      value.schemaVersion !== SETTINGS_SCHEMA_VERSION
    ) {
      return createDefaultSettings();
    }
    const profiles = sanitizeProfiles(value.profiles);
    return {
      schemaVersion: SETTINGS_SCHEMA_VERSION,
      activeProfileId:
        value.activeProfileId === null ||
        typeof value.activeProfileId === 'string'
          ? value.activeProfileId
          : null,
      globalMode: isValidMode(value.globalMode)
        ? value.globalMode
        : MODE.ALL,
      hideOtherGlobal:
        typeof value.hideOtherGlobal === 'boolean'
          ? value.hideOtherGlobal
          : false,
      ...(typeof value.exactChannelMatch === 'boolean'
        ? { exactChannelMatch: value.exactChannelMatch }
        : {}),
      profiles,
      queryBindings: sanitizeQueryBindings(
        value.queryBindings,
        profiles
      ),
    };
  }

  function hasStorageLocal() {
    return Boolean(
      globalThis.chrome?.storage?.local &&
      typeof globalThis.chrome.storage.local.get === 'function' &&
      typeof globalThis.chrome.storage.local.set === 'function'
    );
  }

  function getRuntimeLastError() {
    try {
      return globalThis.chrome?.runtime?.lastError || null;
    } catch {
      return null;
    }
  }

  function storageLocalGet(key = STORAGE_KEY) {
    return new Promise((resolve, reject) => {
      let settled = false;
      const finish = (result) => {
        if (settled) return;
        settled = true;
        const lastError = getRuntimeLastError();
        if (lastError) reject(new Error(lastError.message || 'Storage read failed'));
        else resolve(result || {});
      };
      try {
        const pending = globalThis.chrome.storage.local.get(key, finish);
        if (pending?.then) {
          pending.then(finish, (error) => {
            if (settled) return;
            settled = true;
            reject(error);
          });
        }
      } catch (error) {
        settled = true;
        reject(error);
      }
    });
  }

  function storageLocalSet(settings) {
    return new Promise((resolve, reject) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        const lastError = getRuntimeLastError();
        if (lastError) reject(new Error(lastError.message || 'Storage write failed'));
        else resolve();
      };
      try {
        const pending = globalThis.chrome.storage.local.set(
          { [STORAGE_KEY]: settings },
          finish
        );
        if (pending?.then) {
          pending.then(finish, (error) => {
            if (settled) return;
            settled = true;
            reject(error);
          });
        }
      } catch (error) {
        settled = true;
        reject(error);
      }
    });
  }


  function officialModeLabel(mode, legacyValue = false) {
    if (legacyValue) {
      if (mode === MODE.OFFICIAL) return officialMessage('officialModeValueOfficial', '公式優先');
      if (mode === MODE.DISCOVERY) return officialMessage('officialModeValueDiscovery', '発掘');
      return officialMessage('officialModeValueAll', 'すべて表示');
    }
    const fallback = null;
    if (mode === MODE.OFFICIAL) return officialMessage('officialOfficialFirst', fallback ?? '公式優先');
    if (mode === MODE.DISCOVERY) return officialMessage('officialDiscover', fallback ?? '発掘');
    return officialMessage('officialShowAll', fallback ?? 'すべて表示');
  }


  function officialPreviewLabel(value) {
    switch (value) {
      case 'composer': return officialMessage('officialPreviewComposer', '作曲');
      case 'lyricist': return officialMessage('officialPreviewLyricist', '作詞');
      case 'arranger': return officialMessage('officialPreviewArranger', '編曲');
      case 'complete': return officialMessage('officialPreviewComplete', '取得済み');
      case 'partial': return officialMessage('officialPreviewPartial', '一部のみ');
      case 'not-found': return officialMessage('officialPreviewNotFound', '見つからず');
      case 'error': return officialMessage('officialPreviewError', 'エラー');
      case 'unknown': return officialMessage('officialPreviewUnknown', '不明');
      default: return value;
    }
  }

  function createEmptyCounts() {
    return {
      [CATEGORY.OFFICIAL]: 0,
      [CATEGORY.CREDIT_RELATED]: 0,
      [CATEGORY.OTHER_TOPIC]: 0,
      [CATEGORY.OTHER]: 0,
      [CATEGORY.PENDING]: 0,
    };
  }

  function isSearchPage() {
    return location.pathname === '/results';
  }

  function getSearchVideoCards() {
    if (!document?.querySelectorAll) return [];

    const candidates = [...document.querySelectorAll(CARD_SELECTOR)];
    const cards = [];

    for (const card of candidates) {
      if (card.querySelector?.('a[href*="/watch?v="]')) {
        cards.push(card);
      } else if (card.classList.contains(HIDDEN_CLASS)) {
        // A reused/partially rendered non-video card must not stay hidden.
        card.classList.remove(HIDDEN_CLASS);
        globalThis._ytWatchedHider?.scheduleSearchBulkRefresh?.();
      }
    }

    return cards;
  }

  function getChannelIdentityFromCard(card) {
    const links = card.querySelectorAll?.(CHANNEL_SELECTOR) || [];
    let fallback = null;

    for (const link of links) {
      const rawHref =
        link.getAttribute?.('href') ||
        link.href ||
        '';
      let url;

      try {
        url = new URL(rawHref, location.origin);
      } catch {
        continue;
      }

      const path = url.pathname.replace(/\/+$/, '');
      const isChannelPath =
        /^\/channel\/[^/]+$/i.test(path) ||
        /^\/@[^/]+$/i.test(path) ||
        /^\/c\/[^/]+$/i.test(path) ||
        /^\/user\/[^/]+$/i.test(path);

      if (!isChannelPath) continue;

      const idMatch = path.match(/^\/channel\/(UC[\w-]+)$/i);
      const nameText = String(link.textContent ?? '').trim();
      const identity = {
        channelId: idMatch?.[1] || '',
        canonicalPath: path,
        displayName: nameText || String(
          link.getAttribute?.('title') || link.getAttribute?.('aria-label') || ''
        ).trim(),
      };
      // The avatar can precede the link with the visible channel name.
      if (nameText) return identity;
      fallback ??= identity;
    }

    return fallback;
  }

  // Search results are rescanned on every DOM change; reuse the parse per href
  // (bounded; cleared when full).
  const videoIdByHref = new Map();

  function getVideoIdFromHref(rawHref) {
    const cached = videoIdByHref.get(rawHref);
    if (cached !== undefined) return cached;
    let videoId = '';
    try {
      videoId = new URL(rawHref, location.origin).searchParams.get('v') || '';
    } catch {
      // Ignore malformed result links.
    }
    if (videoIdByHref.size >= 2000) videoIdByHref.clear();
    videoIdByHref.set(rawHref, videoId);
    return videoId;
  }

  function getVideoIdFromCard(card) {
    const links = card.querySelectorAll?.('a[href*="/watch?v="]') || [];
    for (const link of links) {
      const videoId = getVideoIdFromHref(link.getAttribute?.('href') || link.href || '');
      if (videoId) return videoId;
    }
    return '';
  }

  function dbRpc(op, payload = {}) {
    return new Promise((resolve, reject) => {
      const sendMessage = globalThis.chrome?.runtime?.sendMessage;
      if (typeof sendMessage !== 'function') {
        reject(new Error('DB RPC unavailable'));
        return;
      }
      try {
        sendMessage.call(
          globalThis.chrome.runtime,
          { type: 'DB_RPC', op, ...payload },
          (response) => {
            const lastError = globalThis.chrome?.runtime?.lastError;
            if (lastError) {
              reject(new Error(lastError.message));
              return;
            }
            if (!response?.success) {
              reject(new Error(response?.error || 'DB RPC failed'));
              return;
            }
            resolve(response.result);
          }
        );
      } catch (error) {
        reject(error);
      }
    });
  }

  function runtimeMessage(message) {
    return new Promise((resolve, reject) => {
      const sendMessage = globalThis.chrome?.runtime?.sendMessage;
      if (typeof sendMessage !== 'function') {
        reject(new Error('runtime messaging unavailable'));
        return;
      }
      try {
        sendMessage.call(globalThis.chrome.runtime, message, (response) => {
          const lastError = globalThis.chrome?.runtime?.lastError;
          if (lastError) reject(new Error(lastError.message));
          else resolve(response);
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  const PREVIEW_CREDITS_MEMORY_MAX = 200;

  function resetPreviewCredits() {
    state.pageGeneration++;
    state.previewGeneration++;
    state.creditLookupGeneration++;
    state.creditLookupKey = '';
    state.previewCreditsByVideoId = {};
    state.previewResults = {};
    state.previewVideoIds = [];
    state.previewRunning = false;
    state.previewCancelling = false;
    state.previewProcessed = state.previewTotal = 0;
    state.previewMessage = '';
    state.creditCandidates = [];
    state.creditRelatedVideoIds = new Set();
  }

  function prunePreviewCredits(cards) {
    const visible = new Set(cards.map(getVideoIdFromCard).filter(Boolean));
    for (const key of Object.keys(state.previewCreditsByVideoId)) {
      if (!visible.has(key)) delete state.previewCreditsByVideoId[key];
    }
    const keys = Object.keys(state.previewCreditsByVideoId);
    for (const key of keys.slice(0, Math.max(0, keys.length - PREVIEW_CREDITS_MEMORY_MAX))) {
      delete state.previewCreditsByVideoId[key];
    }
    for (const key of Object.keys(state.previewResults)) {
      if (!visible.has(key)) delete state.previewResults[key];
    }
  }

  async function startPreviewCredits() {
    if (state.previewRunning || state.disposed || state.pageNavigating || !isSearchPage()) return;
    const videoIds = state.previewVideoIds.slice(0, core.PREVIEW_CREDITS_MAX_VIDEOS || 20);
    if (videoIds.length === 0) return;
    const generation = ++state.previewGeneration;
    const pageGeneration = state.pageGeneration;
    const href = location.href;
    const current = () => !state.disposed && !state.pageNavigating && isSearchPage() &&
      generation === state.previewGeneration && pageGeneration === state.pageGeneration && href === location.href;
    state.previewPageHref = href;
    state.previewRunning = true;
    state.previewCancelling = false;
    state.previewProcessed = 0;
    state.previewTotal = videoIds.length;
    state.previewMessage = officialMessage('officialCheckingCredits', 'クレジットを確認しています。');
    renderPanelState();
    try {
      const response = await runtimeMessage({
        type: 'PREVIEW_VIDEO_CREDITS',
        videoIds,
        options: {
          sources: ['youtube', 'musicbrainz'],
          persistToHistory: false,
          userInitiated: true,
        },
      });
      if (!current()) return;
      if (!response?.ok) {
        state.previewMessage = response?.reason === 'already-running'
          ? officialMessage('officialAnotherCreditCheckIsRunning', '別のクレジット確認が実行中です。')
          : officialMessage('officialCheckFailed', `確認できませんでした: ${response?.reason || 'unknown'}`, [response?.reason || 'unknown']);
        return;
      }
      const visible = new Set(getSearchVideoCards().map(getVideoIdFromCard));
      state.previewResults = Object.fromEntries(Object.entries(response.results || {})
        .filter(([id]) => videoIds.includes(id) && visible.has(id)));
      for (const [videoId, result] of Object.entries(state.previewResults)) {
        if (result?.credits) {
          delete state.previewCreditsByVideoId[videoId];
          state.previewCreditsByVideoId[videoId] = result.credits;
        }
      }
      prunePreviewCredits(getSearchVideoCards());
      state.previewProcessed = Number(response.processed) || 0;
      state.previewTotal = Number(response.total) || videoIds.length;
      state.previewMessage = response.autoStopped
        ? officialMessage('officialStoppedAfterDetectingAnUnusualYoutubeResponse', 'YouTubeの異常応答を検出したため停止しました。')
        : response.aborted
          ? officialMessage('officialCreditCheckCancelled', 'クレジット確認を中止しました。')
          : officialMessage('officialCreditCheckComplete', 'クレジット確認が完了しました。');
      state.creditLookupKey = '';
      scanSearchResults();
    } catch (error) {
      if (!current()) return;
      state.previewMessage = officialMessage('officialCheckFailed', `確認できませんでした: ${error.message}`, [error.message]);
    } finally {
      if (generation === state.previewGeneration) {
        state.previewRunning = false;
        state.previewCancelling = false;
        if (current()) renderPanelState();
      }
    }
  }

  async function cancelPreviewCredits() {
    if (!state.previewRunning || state.previewCancelling) return;
    const generation = state.previewGeneration;
    const pageGeneration = state.pageGeneration;
    const href = location.href;
    state.previewCancelling = true;
    state.previewMessage = officialMessage('officialRequestingCancellation', '中止を要求しています。');
    renderPanelState();
    try {
      await runtimeMessage({ type: 'CANCEL_PREVIEW_VIDEO_CREDITS' });
    } catch (_error) {
      if (state.disposed || generation !== state.previewGeneration || pageGeneration !== state.pageGeneration || href !== location.href) return;
      state.previewMessage = officialMessage('officialCouldNotSendTheCancellationRequest', '中止要求を送信できませんでした。');
      state.previewCancelling = false;
      renderPanelState();
    }
  }

  function refreshCreditCandidates(cards, candidateProfile, relatedProfile) {
    const candidateAliases = normalizeCreditAliases([
      candidateProfile?.displayName,
      ...(candidateProfile?.aliases || []),
    ]);
    const relatedAliases = normalizeCreditAliases([
      relatedProfile?.displayName,
      ...(relatedProfile?.aliases || []),
    ]);
    const items = cards.map((card) => ({
      videoId: getVideoIdFromCard(card),
      channel: getChannelIdentityFromCard(card),
    })).filter((item) => item.videoId);
    const videoIds = [...new Set(items.map((item) => item.videoId))].sort();
    const itemSignatures = items.map((item) => [
      item.videoId,
      item.channel?.channelId || '',
      item.channel?.canonicalPath || '',
      item.channel?.displayName || '',
    ]).sort();
    const canInferCandidates = Boolean(
      candidateProfile?.id && candidateAliases.length > 0
    );
    const canInferRelated = Boolean(
      relatedProfile?.id && relatedAliases.length > 0
    );
    const canLookup = Boolean(
      (canInferCandidates || canInferRelated) &&
      videoIds.length > 0 &&
      typeof globalThis.chrome?.runtime?.sendMessage === 'function'
    );
    const lookupKey = canLookup
      ? JSON.stringify([
        candidateProfile?.id || '',
        candidateAliases,
        relatedProfile?.id || '',
        relatedAliases,
        itemSignatures,
      ])
      : '';

    if (lookupKey === state.creditLookupKey && (canLookup || !state.creditLookupError)) return;

    state.creditLookupKey = lookupKey;
    const generation = ++state.creditLookupGeneration;
    state.creditCandidates = [];
    state.creditRelatedVideoIds = new Set();
    const previousLookupError = state.creditLookupError;
    state.creditLookupError = '';
    renderManagementState();
    if (previousLookupError) setManagementStatus('');
    if (!canLookup) return;

    let lookupError = '';
    void dbRpc('GET_CREDITS_FOR_VIDEO_IDS', { videoIds })
      .catch((error) => {
        lookupError = error?.message || 'DB RPC failed';
        return {};
      })
      .then((creditsByVideoId) => {
        if (
          state.disposed ||
          generation !== state.creditLookupGeneration ||
          lookupKey !== state.creditLookupKey
        ) {
          return;
        }
        const combinedCreditsByVideoId = {
          ...(creditsByVideoId || {}),
          ...state.previewCreditsByVideoId,
        };
        const candidateInference = canInferCandidates
          ? inferCreditChannelCandidates({
            items,
            creditsByVideoId: combinedCreditsByVideoId,
            creditAliases: candidateAliases,
          })
          : { candidates: [], relatedVideoIds: [] };
        const relatedInference = canInferRelated
          ? (
            canInferCandidates && candidateProfile.id === relatedProfile.id
              ? candidateInference
              : inferCreditChannelCandidates({
                items,
                creditsByVideoId: combinedCreditsByVideoId,
                creditAliases: relatedAliases,
              })
          )
          : { candidates: [], relatedVideoIds: [] };
        state.creditCandidates = candidateInference.candidates.map((candidate) => ({
          ...candidate,
          profileId: candidateProfile.id,
          profileName: candidateProfile.displayName || candidateProfile.id,
        }));
        state.creditRelatedVideoIds = new Set(relatedInference.relatedVideoIds);
        state.creditLookupError = lookupError;
        scanSearchResults();
        renderManagementState();
        if (lookupError) {
          // 今回の再描画が済んでから次のページ変更で再試行する。
          state.creditLookupKey = '';
          setManagementStatus(
            officialMessage('officialLookupFailed', `クレジットDBから公式ソース候補を照会できませんでした: ${state.creditLookupError}`, [state.creditLookupError]),
            true
          );
        }
      });
  }

  function getCurrentSearchQuery() {
    try {
      return new URL(location.href).searchParams.get('search_query') || '';
    } catch {
      return '';
    }
  }

  function resolveProfileForQuery(settings, query) {
    const normalizedQuery = normalizeText(query);
    if (!normalizedQuery) return null;

    const boundProfileId = settings.queryBindings[normalizedQuery];
    if (boundProfileId) {
      return settings.profiles[boundProfileId] || null;
    }

    const matches = Object.values(settings.profiles).filter((profile) =>
      [profile.displayName, ...profile.aliases].some(
        (alias) => normalizeText(alias) === normalizedQuery
      )
    );
    return matches.length === 1 ? matches[0] : null;
  }

  function resolveEffectiveState() {
    const query = getCurrentSearchQuery();
    const normalizedQuery = normalizeText(query);
    const queryChanged = normalizedQuery !== state.currentNormalizedQuery;
    const profile = resolveProfileForQuery(state.settings, query);
    const nextProfileId = profile?.id || null;
    const nextMode = profile?.mode || (
      state.settings.hideOtherGlobal
        ? MODE.DISCOVERY
        : MODE.ALL
    );
    const profileChanged = nextProfileId !== state.effectiveProfileId;
    const modeChanged = nextMode !== state.mode;
    if (queryChanged || profileChanged || modeChanged) {
      state.temporaryRevealActive = false;
    }
    state.currentNormalizedQuery = normalizedQuery;
    state.effectiveProfileId = nextProfileId;
    state.mode = nextMode;
    if (queryChanged) renderManagementState();
    return profile;
  }

  function getActiveProfile() {
    const id = state.settings.activeProfileId;
    return typeof id === 'string'
      ? state.settings.profiles[id] || null
      : null;
  }

  function getEffectiveProfile() {
    const id = state.effectiveProfileId;
    return typeof id === 'string'
      ? state.settings.profiles[id] || null
      : null;
  }

  function renderPanelState() {
    const panel = state.panel;
    if (!panel) return;

    for (const [category, count] of Object.entries(state.counts)) {
      const target = panel.querySelector?.(
        `[data-count="${category}"]`
      );
      if (target) target.textContent = String(count);
    }

    const visible = panel.querySelector?.('[data-count-visible]');
    const total = panel.querySelector?.('[data-count-total]');
    const effective = panel.querySelector?.('[data-effective-profile]');
    const unboundHint = panel.querySelector?.('[data-unbound-hint]');
    const globalHideButton = panel.querySelector?.('[data-global-hide]');
    const exactMatchButton = panel.querySelector?.('[data-exact-channel-match]');
    const temporaryRevealButton = panel.querySelector?.(
      '[data-temporary-reveal]'
    );
    const temporaryRevealStatus = panel.querySelector?.(
      '[data-temporary-reveal-status]'
    );
    const hasEffectiveProfile = Boolean(getEffectiveProfile());
    if (visible) visible.textContent = String(state.visibleCount);
    const exactHidden = panel.querySelector?.('[data-exact-hidden-count]');
    if (exactHidden) {
      exactHidden.hidden = !state.settings.exactChannelMatch;
      if (!exactHidden.hidden) {
        const value = exactHidden.querySelector('dd');
        const count = state.exactHiddenCount;
        value.textContent = officialMessage('officialExactChannelHiddenCount', `${count}件`, [count]);
      }
    }
    if (total) {
      total.textContent = String(
        Object.values(state.counts)
          .reduce((sum, count) => sum + count, 0)
      );
    }
    if (effective) {
      const profile = getEffectiveProfile();
      effective.textContent = profile
        ? officialMessage('officialActiveProfile', `適用中: ${profile.displayName || profile.id} / ${officialModeLabel(state.mode, true)}`, [profile.displayName || profile.id, officialModeLabel(state.mode, true)])
        : state.settings.hideOtherGlobal
          ? officialMessage('officialUnregisteredQueryOtherChannelsHidden', '未登録の検索語: その他チャンネルを非表示')
          : officialMessage('officialUnregisteredQueryShowAll', '未登録の検索語: すべて表示');
    }
    if (unboundHint) {
      unboundHint.hidden = hasEffectiveProfile;
    }
    if (globalHideButton) {
      globalHideButton.setAttribute(
        'aria-checked',
        String(state.settings.hideOtherGlobal)
      );
    }

    exactMatchButton?.setAttribute('aria-checked', String(state.settings.exactChannelMatch === true));

    for (const button of panel.querySelectorAll?.('[data-mode]') || []) {
      const requiresProfile =
        button.dataset.mode === MODE.OFFICIAL ||
        button.dataset.mode === MODE.DISCOVERY;
      const disabled = requiresProfile && !hasEffectiveProfile;
      button.disabled = disabled;
      button.setAttribute('aria-disabled', String(disabled));
      button.setAttribute(
        'aria-pressed',
        String(button.dataset.mode === state.mode)
      );
    }
    if (temporaryRevealButton) {
      const disabled = state.mode === MODE.ALL;
      const exactMatch = state.settings.exactChannelMatch;
      temporaryRevealButton.textContent = exactMatch
        ? officialMessage('officialTemporarilyRelaxDisplayMode', '表示モードの絞り込みを一時解除')
        : officialMessage('officialTemporarilyShowAll', '一時的にすべて表示');
      temporaryRevealButton.setAttribute('aria-label', exactMatch
        ? officialMessage('officialTemporarilyRelaxDisplayMode', '表示モードの絞り込みを一時解除')
        : officialMessage('officialTemporarilyShowAllVideosHiddenByTheFilter', 'フィルターで隠した動画を一時的にすべて表示'));
      temporaryRevealButton.disabled = disabled;
      temporaryRevealButton.setAttribute(
        'aria-disabled',
        String(disabled)
      );
      temporaryRevealButton.setAttribute(
        'aria-pressed',
        String(state.temporaryRevealActive)
      );
      temporaryRevealButton.textContent = state.temporaryRevealActive
        ? officialMessage('officialEndTemporaryDisplay', '一時表示を解除')
        : officialMessage('officialTemporarilyShowAll', '一時的にすべて表示');
      temporaryRevealButton.setAttribute(
        'aria-label',
        state.temporaryRevealActive
          ? officialMessage('officialEndTemporarilyShowingAllVideos', '一時的な全件表示を解除')
          : officialMessage('officialTemporarilyShowAllVideosHiddenByTheFilter', 'フィルターで隠した動画を一時的にすべて表示')
      );
    }
    if (temporaryRevealStatus) {
      temporaryRevealStatus.hidden = !state.temporaryRevealActive;
      temporaryRevealStatus.textContent = state.temporaryRevealActive
        ? officialMessage('officialTemporaryDisplayOn', '一時表示: 有効')
        : '';
    }
    const previewStart = panel.querySelector?.('[data-preview-credits-start]');
    const previewCancel = panel.querySelector?.('[data-preview-credits-cancel]');
    const previewStatus = panel.querySelector?.('[data-preview-credits-status]');
    const previewResults = panel.querySelector?.('[data-preview-credits-results]');
    const previewCount = Math.min(
      state.previewVideoIds.length,
      core.PREVIEW_CREDITS_MAX_VIDEOS || 20
    );
    if (previewStart) {
      previewStart.textContent = officialMessage('officialPreviewCount', `他Topic ${previewCount}件をクレジット確認`, [previewCount]);
      previewStart.disabled = state.previewRunning || previewCount === 0;
      previewStart.setAttribute('aria-disabled', String(previewStart.disabled));
    }
    if (previewCancel) {
      previewCancel.hidden = !state.previewRunning;
      previewCancel.disabled = !state.previewRunning || state.previewCancelling;
    }
    if (previewStatus) {
      previewStatus.textContent = state.previewRunning
        ? `${state.previewMessage} ${state.previewProcessed}/${state.previewTotal}`
        : state.previewMessage;
    }
    if (previewResults) {
      previewResults.textContent = '';
      for (const [videoId, result] of Object.entries(state.previewResults)) {
        const values = ['composer', 'lyricist', 'arranger']
          .filter((role) => result?.credits?.[role])
          .map((role) => `${officialPreviewLabel(role)}: ${result.credits[role]}`);
        const error = result?.error?.kind ? officialMessage('officialPreviewErrorDetail', ` / エラー: ${result.error.kind}`, [result.error.kind]) : '';
        appendText(
          previewResults,
          'li',
          result?.status === 'error' ? 'ywh-osf-preview-result--error' : '',
          `${videoId}: ${officialPreviewLabel(result?.status || 'unknown')}${values.length ? ` / ${values.join(' / ')}` : ''}${error}`
        );
      }
    }
  }

  function toggleExactChannelMatch() {
    requestSettingsChange((settings) => {
      settings.exactChannelMatch = !settings.exactChannelMatch;
    }, officialMessage('officialExactChannelMatchSaved', '完全一致フィルターの設定を保存しました。'));
  }

  function renderExactToggle() {
    const button = state.exactToggle;
    if (!button) return;

    const enabled = state.settings.exactChannelMatch === true;
    const count = state.exactHiddenCount;
    const label = enabled
      ? officialMessage('officialExactToggleOn', `完全一致: オン ${count}件非表示`, [count])
      : officialMessage('officialExactToggleOff', '完全一致: オフ');
    state.setExactToggleLabel(button, label, enabled);
    const checked = String(enabled);
    if (button.getAttribute('aria-checked') !== checked) button.setAttribute('aria-checked', checked);
  }

  function mountExactToggle(anchor, setLabel) {
    const parent = anchor.parentNode;
    if (state.disposed || !isSearchPage() || !parent) return;
    if (!state.exactToggle) {
      const button = document.createElement('button');
      button.id = 'yt-watched-hider-search-exact-match';
      button.type = 'button';
      button.className = 'ywh-action ywh-action--exact';
      button.setAttribute('role', 'switch');
      button.setAttribute('aria-label', officialMessage('officialExactChannelMatch', '完全一致（検索語と同じチャンネル名のみ）'));
      addTrustedListener(button, 'click', toggleExactChannelMatch);
      state.exactToggle = button;
      state.setExactToggleLabel = setLabel;
      renderExactToggle();
    }
    const button = state.exactToggle;
    if (button.parentNode !== parent || button.nextSibling !== anchor) {
      parent.insertBefore(button, anchor);
    }
  }

  function removeExactToggle() {
    state.exactToggle?.remove();
    state.exactToggle = null;
    state.setExactToggleLabel = null;
  }

  function scanSearchResults() {
    if (state.disposed || state.pageNavigating || !isSearchPage()) return;
    const filterOfficial = state.showSearchFilter;
    const filterExact = state.settings.exactChannelMatch;
    if (!filterOfficial && !filterExact) return;

    const profile = filterOfficial ? resolveEffectiveState() : null;
    const query = filterOfficial ? state.currentNormalizedQuery : normalizeText(getCurrentSearchQuery());
    const cards = getSearchVideoCards();
    if (filterOfficial) {
      prunePreviewCredits(cards);
      refreshCreditCandidates(cards, getActiveProfile(), profile);
    }
    const counts = createEmptyCounts();
    const previewVideoIds = [];
    let visibleCount = 0;
    let exactHiddenCount = 0;
    let visibilityChanged = false;

    for (const card of cards) {
      const channel = getChannelIdentityFromCard(card);
      const exactMatch = !filterExact || matchesExactChannelName(channel?.displayName, query);
      let shouldShow = exactMatch;
      if (filterOfficial) {
        const videoId = getVideoIdFromCard(card);
        const category = classifyChannel({
          channel,
          profile,
          hasRelatedCredit: state.creditRelatedVideoIds.has(videoId),
        });
        const unknownCredit = state.creditLookupError && profile && videoId &&
          !Object.values(state.previewCreditsByVideoId[videoId] || {}).some(Boolean);
        shouldShow = exactMatch && (Boolean(unknownCredit) || shouldShowCategory(category, state.mode));
        counts[category] = (counts[category] || 0) + 1;
        if (category === CATEGORY.OTHER_TOPIC) {
          if (videoId && !previewVideoIds.includes(videoId)) previewVideoIds.push(videoId);
        }
      }
      if (shouldShow) visibleCount += 1;
      if (!exactMatch) exactHiddenCount += 1;
      const hidden = !shouldShow && !(exactMatch && state.temporaryRevealActive);
      if (card.classList.contains(HIDDEN_CLASS) !== hidden) {
        card.classList.toggle(HIDDEN_CLASS, hidden);
        visibilityChanged = true;
      }
    }
    if (visibilityChanged) globalThis._ytWatchedHider?.scheduleSearchBulkRefresh?.();

    state.counts = counts;
    state.previewVideoIds = previewVideoIds;
    state.visibleCount = visibleCount;
    state.exactHiddenCount = exactHiddenCount;
    renderExactToggle();
    renderPanelState();
  }

  function applySettings(settings) {
    state.settings = settings;
    state.persistedMode = settings.globalMode;
    initializePage();
    renderManagementState();
  }

  async function loadVisibility() {
    const generation = state.visibilityChangeGeneration;
    let visible = true;
    if (hasStorageLocal()) {
      try {
        const stored = await storageLocalGet('showSearchFilter');
        visible = stored.showSearchFilter !== false;
      } catch {
        // Missing or unreadable settings preserve the default display.
      }
    }
    if (!state.disposed && generation === state.visibilityChangeGeneration) {
      state.showSearchFilter = visible;
      initializePage();
    }
  }

  async function loadSettings() {
    const changeGeneration = state.storageChangeGeneration;
    let settings = createDefaultSettings();
    if (hasStorageLocal()) {
      try {
        const stored = await storageLocalGet();
        settings = sanitizeSettings(stored[STORAGE_KEY]);
      } catch {
        // 表示用の初期値。保存の直前に必ず読み直す。
      }
    }
    if (
      !state.disposed &&
      changeGeneration === state.storageChangeGeneration
    ) {
      applySettings(settings);
    }
  }

  function requestModeChange(mode) {
    const query = getCurrentSearchQuery();
    const profile = resolveProfileForQuery(state.settings, query);
    if (!isValidMode(mode) || !profile) return;
    state.temporaryRevealActive = false;
    scanSearchResults();
    if (!hasStorageLocal()) {
      const settings = sanitizeSettings(state.settings);
      settings.profiles[profile.id].mode = mode;
      applySettings(settings);
      return;
    }
    requestSettingsChange(settings => {
      const current = resolveProfileForQuery(settings, query);
      if (current?.id !== profile.id) return false;
      current.mode = mode;
      return true;
    });
  }

  function requestGlobalHideChange(enabled) {
    if (typeof enabled !== 'boolean') return;
    requestSettingsChange((settings) => {
      settings.hideOtherGlobal = enabled;
      return true;
    }, enabled
      ? officialMessage('officialOtherChannelsAreNowHidden', 'その他チャンネルを非表示にしました。')
      : officialMessage('officialOtherChannelsAreNowShown', 'その他チャンネルを表示します。'));
  }

  function setManagementStatus(
    message,
    isError = false,
    isPending = false
  ) {
    const status = state.panel?.querySelector?.('#ywh-osf-management-status');
    if (!status) return;
    status.textContent = message;
    status.dataset.status = isError
      ? 'error'
      : isPending
        ? 'pending'
        : 'success';
  }

  function generateProfileId(displayName, profiles) {
    if (profileStore) {
      return profileStore.generateProfileId(displayName, profiles);
    }
    const base = String(displayName)
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'profile';
    if (!profiles[base]) return base;

    let suffix = 2;
    while (profiles[base + '-' + suffix]) suffix += 1;
    return base + '-' + suffix;
  }

  function duplicateChannelIndex(channels, target) {
    if (profileStore) {
      return profileStore.duplicateChannelIndex(channels, target);
    }
    const targetId = String(target.channelId ?? '').trim();
    const targetPath = normalizeChannelPath(target.canonicalPath);

    return channels.findIndex((channel) => {
      const channelId = String(channel.channelId ?? '').trim();
      if (targetId && channelId) return targetId === channelId;
      const channelPath = normalizeChannelPath(channel.canonicalPath);
      return Boolean(
        targetPath &&
        channelPath &&
        targetPath === channelPath
      );
    });
  }

  // 保存先のオブジェクトはキーの順序が変わることがある。
  function settingsSnapshot(settings) {
    return JSON.stringify(settings, (key, value) =>
      key === 'profiles' || key === 'queryBindings'
        ? Object.keys(value).sort().map(id => [id, value[id]])
        : value
    );
  }

  async function updateSettings(change) {
    const persistent = hasStorageLocal();
    const candidate = sanitizeSettings(persistent
      ? (await storageLocalGet())[STORAGE_KEY]
      : state.settings);
    if (state.disposed || change(candidate) === false) return null;
    const next = sanitizeSettings(candidate);
    if (!persistent) return next;
    await storageLocalSet(next);
    const saved = (await storageLocalGet())[STORAGE_KEY];
    const verified = sanitizeSettings(saved);
    if (!saved || settingsSnapshot(verified) !== settingsSnapshot(next)) {
      throw new Error('Settings could not be verified');
    }
    return verified;
  }

  const saveSettingsChange = profileStore
    ? profileStore.serializeSettings(updateSettings)
    : updateSettings;

  function requestSettingsChange(change, successMessage, onSuccess) {
    const saveAfterLoad = async () => {
      await state.loadPromise;
      if (state.disposed) return;
      if (successMessage) setManagementStatus(officialMessage('officialSaving', '保存中です。'), false, true);
      try {
        const saved = await saveSettingsChange(change);
        if (state.disposed) return;
        if (!saved) {
          renderManagementState();
          setManagementStatus(officialMessage('officialCouldNotFindTheItemToChange', '変更対象が見つかりません。'), true);
          return;
        }
        applySettings(saved);
        if (!hasStorageLocal()) {
          setManagementStatus(officialMessage('history_nonroleError', '指定を保存できませんでした。もう一度お試しください。'), true);
          return;
        }
        onSuccess?.();
        if (successMessage) setManagementStatus(successMessage);
      } catch {
        if (state.disposed) return;
        initializePage();
        renderManagementState();
        setManagementStatus(officialMessage('history_nonroleError', '指定を保存できませんでした。もう一度お試しください。'), true);
      }
    };

    state.saveQueue = state.saveQueue.then(
      saveAfterLoad,
      saveAfterLoad
    );
  }

  function requestProfileSelection(profileId) {
    state.temporaryRevealActive = false;
    scanSearchResults();
    requestSettingsChange((settings) => {
      if (!settings.profiles[profileId]) return false;
      settings.activeProfileId = profileId;
      return true;
    }, officialMessage('officialActiveProfileChanged', '使用するプロフィールを変更しました。'));
  }

  function requestProfileCreate(displayName, input) {
    const name = String(displayName ?? '').trim();
    if (!name) {
      setManagementStatus(officialMessage('officialEnterAProfileName', 'プロフィール名を入力してください。'), true);
      return;
    }

    requestSettingsChange((settings) => {
      if (profileStore) {
        const result = profileStore.createProfile(settings, name);
        if (!result.changed) return false;
        Object.assign(settings, result.settings);
        return true;
      }
      const id = generateProfileId(name, settings.profiles);
      settings.profiles[id] = {
        id,
        displayName: name,
        aliases: [],
        channels: [],
        mode: MODE.ALL,
      };
      settings.activeProfileId = id;
      return true;
    }, officialMessage('officialProfileCreated', 'プロフィールを作成しました。'), () => {
      input.value = '';
    });
  }

  function requestProfileRename(displayName, input) {
    const name = String(displayName ?? '').trim();
    if (!name) {
      setManagementStatus(officialMessage('officialEnterANewProfileName', '新しいプロフィール名を入力してください。'), true);
      return;
    }
    const profileId = state.settings.activeProfileId;

    requestSettingsChange((settings) => {
      const profile = settings.profiles[profileId];
      if (!profile) return false;
      profile.displayName = name;
      return true;
    }, officialMessage('officialProfileRenamed', 'プロフィール名を変更しました。'), () => {
      input.value = name;
    });
  }

  function requestProfileModeChange(profileId, mode) {
    if (!isValidMode(mode)) {
      setManagementStatus(officialMessage('officialSelectAValidDisplayMode', '有効な表示モードを選択してください。'), true);
      return;
    }
    state.temporaryRevealActive = false;
    scanSearchResults();
    requestSettingsChange((settings) => {
      const profile = settings.profiles[profileId];
      if (!profile) return false;
      profile.mode = mode;
      return true;
    }, officialMessage('officialProfileDisplayModeChanged', 'プロフィールの表示モードを変更しました。'));
  }

  function requestQueryBinding(profileId) {
    const normalizedQuery = normalizeText(getCurrentSearchQuery());
    if (!normalizedQuery) {
      setManagementStatus(officialMessage('officialCannotLinkAnEmptySearchQuery', '検索語が空のため関連付けできません。'), true);
      return;
    }
    requestSettingsChange((settings) => {
      if (!settings.profiles[profileId]) return false;
      settings.queryBindings[normalizedQuery] = profileId;
      return true;
    }, officialMessage('officialCurrentQueryLinkedToTheProfile', '現在の検索語をプロフィールに関連付けました。'));
  }

  function requestQueryBindingRemove() {
    const normalizedQuery = normalizeText(getCurrentSearchQuery());
    requestSettingsChange((settings) => {
      if (
        !normalizedQuery ||
        !Object.prototype.hasOwnProperty.call(
          settings.queryBindings,
          normalizedQuery
        )
      ) {
        return false;
      }
      delete settings.queryBindings[normalizedQuery];
      return true;
    }, officialMessage('officialCurrentQueryUnlinked', '現在の検索語の関連付けを解除しました。'));
  }

  function requestProfileDelete() {
    const profileId = state.settings.activeProfileId;
    requestSettingsChange((settings) => {
      if (!profileId || !settings.profiles[profileId]) return false;
      delete settings.profiles[profileId];
      for (const [query, boundProfileId] of Object.entries(
        settings.queryBindings
      )) {
        if (boundProfileId === profileId) {
          delete settings.queryBindings[query];
        }
      }
      settings.activeProfileId =
        Object.keys(settings.profiles)[0] || null;
      return true;
    }, officialMessage('officialProfileDeleted', 'プロフィールを削除しました。'), () => {
      clearPendingChannel();
    });
  }

  function requestChannelAdd(profileId, target) {
    const channel = sanitizeChannel(target);
    if (!profileId || !channel || !channel.canonicalPath) {
      setManagementStatus(officialMessage('officialReviewTheChannelToRegisterAgain', '登録対象をもう一度確認してください。'), true);
      return;
    }

    requestSettingsChange((settings) => {
      if (profileStore) {
        const result = profileStore.addChannel(
          settings,
          profileId,
          channel,
          { confirmed: true }
        );
        if (!result.changed) return false;
        Object.assign(settings, result.settings);
        return true;
      }
      const profile = settings.profiles[profileId];
      if (!profile) return false;
      const duplicateIndex = duplicateChannelIndex(
        profile.channels,
        channel
      );
      if (duplicateIndex >= 0) {
        profile.channels[duplicateIndex] = {
          ...profile.channels[duplicateIndex],
          ...channel,
          enabled: true,
        };
      } else {
        profile.channels.push({ ...channel, enabled: true });
      }
      return true;
    }, officialMessage('officialChannelRegistered', 'チャンネルを登録しました。'), () => {
      clearPendingChannel(true);
    });
  }

  function requestChannelRemove(profileId, target) {
    requestSettingsChange((settings) => {
      const profile = settings.profiles[profileId];
      if (!profile) return false;
      const channelIndex = duplicateChannelIndex(
        profile.channels,
        target
      );
      if (channelIndex < 0) return false;
      profile.channels.splice(channelIndex, 1);
      return true;
    }, officialMessage('officialChannelUnregistered', 'チャンネル登録を解除しました。'));
  }

  function onStorageChanged(changes, areaName) {
    if (state.disposed || areaName !== 'local' || !changes) return;
    if (Object.prototype.hasOwnProperty.call(changes, 'showSearchFilter')) {
      state.visibilityChangeGeneration += 1;
      state.showSearchFilter = changes.showSearchFilter?.newValue !== false;
      initializePage();
    }
    if (Object.prototype.hasOwnProperty.call(changes, STORAGE_KEY)) {
      state.storageChangeGeneration += 1;
      applySettings(sanitizeSettings(changes[STORAGE_KEY]?.newValue));
    }
  }

  function scheduleScan(delayMs = 50) {
    clearTimeout(state.scanTimer);
    state.scanTimer = setTimeout(() => {
      state.scanTimer = null;
      scanSearchResults();
    }, delayMs);
  }

  function clearHiddenClasses() {
    const hiddenCards = document.querySelectorAll?.(`.${HIDDEN_CLASS}`) || [];
    for (const card of hiddenCards) card.classList.remove(HIDDEN_CLASS);
    if (hiddenCards.length) globalThis._ytWatchedHider?.scheduleSearchBulkRefresh?.();
  }

  function removePanel() {
    state.panelHost?.remove();
    state.panelHost = null;
    state.panel = null;
  }

  function cleanupSearchPage() {
    document.body?.setAttribute('data-ywh-osf-active', 'false');
    resetPreviewCredits();
    clearTimeout(state.scanTimer);
    state.scanTimer = null;
    removePanel();
    clearHiddenClasses();
    state.counts = createEmptyCounts();
    state.visibleCount = 0;
    state.exactHiddenCount = 0;
    state.temporaryRevealActive = false;
    state.panelExpanded = false;
  }

  function createSvgIcon() {
    const svg = document.createElementNS(
      'http://www.w3.org/2000/svg',
      'svg'
    );
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '20');
    svg.setAttribute('height', '20');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');

    const path = document.createElementNS(
      'http://www.w3.org/2000/svg',
      'path'
    );
    path.setAttribute(
      'd',
      'M4 6.5h16M7 12h10M10 17.5h4'
    );
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '2');
    path.setAttribute('stroke-linecap', 'round');
    svg.appendChild(path);
    return svg;
  }

  function createChevronIcon() {
    const svg = document.createElementNS(
      'http://www.w3.org/2000/svg',
      'svg'
    );
    svg.setAttribute('class', 'ywh-osf-panel-toggle__icon');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '20');
    svg.setAttribute('height', '20');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');

    const path = document.createElementNS(
      'http://www.w3.org/2000/svg',
      'path'
    );
    path.setAttribute('d', 'M7 9.5l5 5 5-5');
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '2');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(path);
    return svg;
  }

  function setPanelExpanded(expanded) {
    state.panelExpanded = Boolean(expanded);
    const panel = state.panel;
    if (!panel) return;

    const content = panel.querySelector?.('[data-expanded-content]');
    const button = panel.querySelector?.('[data-panel-toggle]');
    const label = panel.querySelector?.('[data-panel-toggle-label]');
    panel.dataset.expanded = String(state.panelExpanded);
    if (content) {
      content.hidden = !state.panelExpanded;
      content.setAttribute(
        'aria-hidden',
        String(!state.panelExpanded)
      );
    }
    if (button) {
      button.setAttribute(
        'aria-expanded',
        String(state.panelExpanded)
      );
      button.setAttribute(
        'aria-label',
        state.panelExpanded
          ? officialMessage('officialCloseSearchFilter', '検索フィルターを閉じる')
          : officialMessage('officialOpenSearchFilter', '検索フィルターを開く')
      );
    }
    if (label) {
      label.textContent = state.panelExpanded ? officialMessage('officialClose', '閉じる') : officialMessage('officialOpen', '開く');
    }
  }

  function appendText(parent, tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    element.textContent = text;
    parent.appendChild(element);
    return element;
  }

  function createModeButton(mode, label, ariaLabel) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'ywh-osf-mode-button';
    button.dataset.mode = mode;
    button.setAttribute('aria-label', ariaLabel);
    button.setAttribute('aria-pressed', String(state.mode === mode));
    button.textContent = label;
    addTrustedListener(button, 'click', () => {
      if (
        button.disabled ||
        button.getAttribute('aria-disabled') === 'true'
      ) {
        return;
      }
      requestModeChange(mode);
    });
    return button;
  }

  function toggleTemporaryReveal(button) {
    if (
      button.disabled ||
      button.getAttribute('aria-disabled') === 'true'
    ) {
      return;
    }
    state.temporaryRevealActive = !state.temporaryRevealActive;
    scanSearchResults();
  }

  function createLabeledControl(
    parent,
    labelText,
    control,
    ariaLabel
  ) {
    const label = document.createElement('label');
    label.className = 'ywh-osf-field';
    appendText(label, 'span', 'ywh-osf-field__label', labelText);
    control.setAttribute('aria-label', ariaLabel);
    label.appendChild(control);
    parent.appendChild(label);
    return control;
  }

  function createManagementButton(label, ariaLabel, className = '') {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = className || 'ywh-osf-action-button';
    button.setAttribute('aria-label', ariaLabel);
    button.textContent = label;
    return button;
  }

  function clearPendingChannel(clearInputs = false) {
    state.pendingChannel = null;
    const panel = state.panel;
    if (!panel) return;

    const target = panel.querySelector?.('[data-channel-target]');
    const confirmButton = panel.querySelector?.('[data-channel-confirm]');
    if (target) {
      target.textContent = '';
      target.hidden = true;
    }
    if (confirmButton) confirmButton.disabled = true;

    if (clearInputs) {
      for (const selector of [
        '[data-channel-id-input]',
        '[data-channel-path-input]',
        '[data-channel-name-input]',
      ]) {
        const input = panel.querySelector?.(selector);
        if (input) input.value = '';
      }
    }
  }

  function showPendingChannel(pending, message) {
    state.pendingChannel = pending;
    const panel = state.panel;
    const target = panel?.querySelector?.('[data-channel-target]');
    const confirmButton = panel?.querySelector?.('[data-channel-confirm]');
    if (target) {
      const channel = pending.channel;
      const idLabel = channel.channelId || officialMessage('officialNonePathOnly', 'なし（pathのみ）');
      const evidence = pending.candidate?.reasons?.length
        ? officialMessage('officialEvidence', ` / 根拠: ${pending.candidate.reasons.join(' / ')}`, [pending.candidate.reasons.join(' / ')])
        : '';
      target.textContent =
        officialMessage('officialRegistrationTarget', `登録対象: ID: ${idLabel} / path: ${channel.canonicalPath} / ` +
        `名前: ${channel.displayName}${evidence}`, [idLabel, channel.canonicalPath, channel.displayName, evidence]);
      target.hidden = false;
    }
    if (confirmButton) confirmButton.disabled = false;
    setManagementStatus(message);
  }

  function prepareCreditCandidate(candidate) {
    if (
      !candidate ||
      !state.creditCandidates.includes(candidate) ||
      !state.settings.profiles[candidate.profileId]
    ) {
      setManagementStatus(officialMessage('officialThisCandidateIsOutdatedCheckTheSearchResultsAgain', '候補が古いため、検索結果を再確認してください。'), true);
      return;
    }
    const channel = sanitizeChannel(candidate.channel);
    if (!channel?.canonicalPath) {
      setManagementStatus(officialMessage('officialCouldNotVerifyTheCandidateChannelPath', '候補のチャンネルpathを確認できません。'), true);
      return;
    }
    showPendingChannel({
      source: 'credit-candidate',
      profileId: candidate.profileId,
      channel,
      candidate,
    }, officialMessage('officialReviewTheEvidenceAndChannelThenPressRegister', '根拠と登録対象を確認し、登録ボタンを押してください。'));
  }

  function isExplicitChannelPath(path) {
    return /^\/(?:channel\/[^/]+|@[^/]+|c\/[^/]+|user\/[^/]+)$/i
      .test(path);
  }

  function prepareChannelTarget(idInput, pathInput, nameInput) {
    const profile = getActiveProfile();
    if (!profile) {
      setManagementStatus(officialMessage('officialCreateAProfileFirst', '先にプロフィールを作成してください。'), true);
      return;
    }

    const channelId = String(idInput.value ?? '').trim();
    const canonicalPath = normalizeChannelPath(pathInput.value);
    const displayName = String(nameInput.value ?? '').trim();
    if (!canonicalPath || !isExplicitChannelPath(canonicalPath)) {
      setManagementStatus(
        officialMessage('officialEnterTheExactChannelPathOrHandle', '正確なチャンネルpathまたはhandleを入力してください。'),
        true
      );
      return;
    }
    if (!displayName) {
      setManagementStatus(officialMessage('officialEnterAChannelDisplayName', 'チャンネル表示名を入力してください。'), true);
      return;
    }

    const channel = {
      ...(channelId ? { channelId } : {}),
      canonicalPath,
      displayName,
      enabled: true,
    };
    showPendingChannel({
      source: 'manual',
      profileId: profile.id,
      channel,
    }, officialMessage('officialReviewTheDisplayedChannelThenPressRegister', '表示された登録対象を確認し、登録ボタンを押してください。'));
  }

  function renderManagementState() {
    const panel = state.panel;
    if (!panel) return;

    const profileSelect = panel.querySelector?.('[data-profile-select]');
    const renameInput = panel.querySelector?.('[data-profile-rename-input]');
    const renameButton = panel.querySelector?.('[data-profile-rename]');
    const deleteButton = panel.querySelector?.('[data-profile-delete]');
    const profileModeSelect = panel.querySelector?.('[data-profile-mode]');
    const bindingQuery = panel.querySelector?.('[data-binding-query]');
    const bindingProfileSelect = panel.querySelector?.(
      '[data-binding-profile-select]'
    );
    const bindingSaveButton = panel.querySelector?.('[data-binding-save]');
    const bindingRemoveButton = panel.querySelector?.('[data-binding-remove]');
    const channelList = panel.querySelector?.('[data-channel-list]');
    const creditCandidateList = panel.querySelector?.(
      '[data-credit-candidate-list]'
    );
    const channelInputs = [
      panel.querySelector?.('[data-channel-id-input]'),
      panel.querySelector?.('[data-channel-path-input]'),
      panel.querySelector?.('[data-channel-name-input]'),
    ].filter(Boolean);
    const prepareButton = panel.querySelector?.('[data-channel-prepare]');
    const confirmButton = panel.querySelector?.('[data-channel-confirm]');
    const profiles = Object.values(state.settings.profiles);
    const activeProfile = getActiveProfile();
    const normalizedQuery = normalizeText(getCurrentSearchQuery());
    const boundProfileId = state.settings.queryBindings[normalizedQuery] || '';

    if (profileSelect) {
      profileSelect.textContent = '';
      if (profiles.length === 0) {
        const option = document.createElement('option');
        option.value = '';
        option.textContent = officialMessage('officialNoProfile', 'プロフィールなし');
        profileSelect.appendChild(option);
      } else {
        for (const profile of profiles) {
          const option = document.createElement('option');
          option.value = profile.id;
          option.textContent = profile.displayName || profile.id;
          profileSelect.appendChild(option);
        }
      }
      profileSelect.value = activeProfile?.id || '';
      profileSelect.disabled = profiles.length === 0;
    }

    if (renameInput) {
      renameInput.value = activeProfile?.displayName || '';
      renameInput.disabled = !activeProfile;
    }
    if (profileModeSelect) {
      profileModeSelect.value = activeProfile?.mode || MODE.ALL;
      profileModeSelect.disabled = !activeProfile;
    }
    if (bindingQuery) {
      bindingQuery.textContent = normalizedQuery
        ? officialMessage('officialNormalizedQuery', `現在の正規化検索語: ${normalizedQuery}`, [normalizedQuery])
        : officialMessage('officialTheCurrentSearchQueryIsEmpty', '現在の検索語は空です。');
    }
    if (bindingProfileSelect) {
      bindingProfileSelect.textContent = '';
      for (const profile of profiles) {
        const option = document.createElement('option');
        option.value = profile.id;
        option.textContent = profile.displayName || profile.id;
        bindingProfileSelect.appendChild(option);
      }
      bindingProfileSelect.value =
        boundProfileId || activeProfile?.id || profiles[0]?.id || '';
      bindingProfileSelect.disabled =
        !normalizedQuery || profiles.length === 0;
    }
    if (bindingSaveButton) {
      bindingSaveButton.disabled =
        !normalizedQuery || profiles.length === 0;
    }
    if (bindingRemoveButton) {
      bindingRemoveButton.disabled = !boundProfileId;
    }
    if (renameButton) renameButton.disabled = !activeProfile;
    if (deleteButton) deleteButton.disabled = !activeProfile;
    for (const input of channelInputs) input.disabled = !activeProfile;
    if (prepareButton) prepareButton.disabled = !activeProfile;

    if (
      state.pendingChannel &&
      (
        !state.settings.profiles[state.pendingChannel.profileId] ||
        (
          state.pendingChannel.source !== 'credit-candidate' &&
          state.pendingChannel.profileId !== activeProfile?.id
        )
      )
    ) {
      clearPendingChannel();
    } else if (confirmButton) {
      confirmButton.disabled = !state.pendingChannel;
    }

    if (creditCandidateList) {
      creditCandidateList.textContent = '';
      const candidates = state.creditCandidates.filter((candidate) => {
        const profile = state.settings.profiles[candidate.profileId];
        return profile && duplicateChannelIndex(
          profile.channels,
          candidate.channel
        ) < 0;
      });
      if (state.creditLookupError && candidates.length === 0) {
        // The existing management status reports the lookup failure.
      } else if (candidates.length === 0) {
        appendText(
          creditCandidateList,
          'li',
          'ywh-osf-channel-empty',
          officialMessage('officialNoUnregisteredCandidatesMatchTheCredits', 'クレジット一致による未登録候補はありません。')
        );
      } else {
        for (const candidate of candidates) {
          const item = document.createElement('li');
          item.className = 'ywh-osf-channel-item';
          item.dataset.creditCandidate = '';
          const detail = document.createElement('div');
          const identity = [
            candidate.channel.displayName,
            candidate.channel.channelId
              ? `ID: ${candidate.channel.channelId}`
              : '',
            candidate.channel.canonicalPath,
            officialMessage('officialTargetProfile', `登録先: ${candidate.profileName}`, [candidate.profileName]),
          ].filter(Boolean).join(' / ');
          appendText(
            detail,
            'div',
            'ywh-osf-channel-identity',
            identity
          );
          const reason = appendText(
            detail,
            'div',
            'ywh-osf-panel__note',
            officialMessage('officialCandidateEvidence', `候補の根拠: ${candidate.reasons.join(' / ')}`, [candidate.reasons.join(' / ')])
          );
          reason.dataset.creditCandidateReason = '';
          item.appendChild(detail);
          const prepareButton = createManagementButton(
            officialMessage('officialReviewThisCandidate', 'この候補を確認'),
            officialMessage('officialReviewCandidate', `公式ソース候補を確認: ${identity}`, [identity])
          );
          prepareButton.dataset.creditCandidatePrepare = '';
          addTrustedListener(prepareButton, 'click', () => {
            prepareCreditCandidate(candidate);
          });
          item.appendChild(prepareButton);
          creditCandidateList.appendChild(item);
        }
      }
    }

    if (channelList) {
      channelList.textContent = '';
      const channels = activeProfile?.channels || [];
      if (channels.length === 0) {
        appendText(
          channelList,
          'li',
          'ywh-osf-channel-empty',
          officialMessage('officialNoRegisteredChannels', '登録済みチャンネルはありません。')
        );
      } else {
        channels.forEach((channel, index) => {
          const item = document.createElement('li');
          item.className = 'ywh-osf-channel-item';
          const identity = [
            channel.displayName,
            channel.channelId ? `ID: ${channel.channelId}` : '',
            channel.canonicalPath,
          ].filter(Boolean).join(' / ');
          appendText(item, 'span', 'ywh-osf-channel-identity', identity);
          const removeButton = createManagementButton(
            officialMessage('officialUnregister', '解除'),
            officialMessage('officialUnregisterChannel', `チャンネル登録を解除: ${identity}`, [identity]),
            'ywh-osf-action-button ywh-osf-action-button--danger'
          );
          removeButton.dataset.channelRemove = String(index);
          addTrustedListener(removeButton, 'click', () => {
            requestChannelRemove(activeProfile.id, channel);
          });
          item.appendChild(removeButton);
          channelList.appendChild(item);
        });
      }
    }
  }

  function createPreviewCreditsSection() {
    const section = document.createElement('section');
    section.className = 'ywh-osf-preview-credits';
    appendText(section, 'h3', 'ywh-osf-management__title', officialMessage('officialCheckCreditsForUnknownVideos', '未知動画のクレジット確認'));
    appendText(
      section,
      'p',
      'ywh-osf-panel__note',
      officialMessage('officialCheckUpTo20OtherTopicVideosOnlyWhenYouPressTheButtonTheyWillNotBeAddedToWatchHistory', 'ボタンを押したときだけ、他Topic動画を最大20件確認します。視聴履歴には登録しません。')
    );
    const actions = document.createElement('div');
    actions.className = 'ywh-osf-preview-actions';
    const start = createManagementButton(
      officialMessage('officialPreviewCount', '他Topic 0件をクレジット確認', [0]),
      officialMessage('officialStartCheckingCreditsForOtherTopicVideos', '他Topic動画のクレジット確認を開始')
    );
    start.dataset.previewCreditsStart = '';
    addTrustedListener(start, 'click', startPreviewCredits);
    actions.appendChild(start);
    const cancel = createManagementButton(
      officialMessage('officialCancel', '中止'),
      officialMessage('officialCancelTheCurrentCreditCheck', '実行中のクレジット確認を中止'),
      'ywh-osf-action-button ywh-osf-action-button--danger'
    );
    cancel.dataset.previewCreditsCancel = '';
    cancel.hidden = true;
    addTrustedListener(cancel, 'click', cancelPreviewCredits);
    actions.appendChild(cancel);
    section.appendChild(actions);
    const status = appendText(section, 'p', 'ywh-osf-preview-status', '');
    status.dataset.previewCreditsStatus = '';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    const results = document.createElement('ul');
    results.className = 'ywh-osf-preview-results';
    results.dataset.previewCreditsResults = '';
    section.appendChild(results);
    return section;
  }

  function createManagementSection() {
    const section = document.createElement('section');
    section.className = 'ywh-osf-management';
    section.setAttribute('aria-labelledby', 'ywh-osf-management-title');
    const heading = appendText(
      section,
      'h3',
      'ywh-osf-management__title',
      officialMessage('officialProfilesAndOfficialSources', 'プロフィールと公式ソース')
    );
    heading.id = 'ywh-osf-management-title';

    const profileSelect = document.createElement('select');
    profileSelect.dataset.profileSelect = '';
    createLabeledControl(
      section,
      officialMessage('officialActiveProfileLabel', '使用するプロフィール'),
      profileSelect,
      officialMessage('officialSelectTheActiveProfile', '使用するプロフィールを選択')
    );
    addTrustedListener(profileSelect, 'change', () => {
      clearPendingChannel();
      requestProfileSelection(profileSelect.value);
    });

    const profileModeSelect = document.createElement('select');
    profileModeSelect.dataset.profileMode = '';
    for (const [mode, label] of [
      [MODE.ALL, officialMessage('officialShowAll', 'すべて表示')],
      [MODE.OFFICIAL, officialMessage('officialOfficialFirst', '公式優先')],
      [MODE.DISCOVERY, officialMessage('officialDiscover', '発掘')],
    ]) {
      const option = document.createElement('option');
      option.value = mode;
      option.textContent = label;
      profileModeSelect.appendChild(option);
    }
    createLabeledControl(
      section,
      officialMessage('officialProfileDisplayMode', 'プロフィールの表示モード'),
      profileModeSelect,
      officialMessage('officialSelectTheProfileDisplayMode', 'プロフィールの表示モードを選択')
    );
    addTrustedListener(profileModeSelect, 'change', () => {
      const profileId = state.settings.activeProfileId;
      if (profileId) {
        requestProfileModeChange(profileId, profileModeSelect.value);
      }
    });

    const createRow = document.createElement('div');
    createRow.className = 'ywh-osf-form-row';
    const createInput = document.createElement('input');
    createInput.type = 'text';
    createInput.dataset.profileCreateInput = '';
    createInput.setAttribute('autocomplete', 'off');
    createLabeledControl(
      createRow,
      officialMessage('officialNewProfileName', '新しいプロフィール名'),
      createInput,
      officialMessage('officialNewProfileName', '新しいプロフィール名')
    );
    const createButton = createManagementButton(
      officialMessage('officialCreate', '作成'),
      officialMessage('officialCreateAProfile', 'プロフィールを作成')
    );
    createButton.dataset.profileCreate = '';
    addTrustedListener(createButton, 'click', () => {
      requestProfileCreate(createInput.value, createInput);
    });
    createRow.appendChild(createButton);
    section.appendChild(createRow);

    const renameRow = document.createElement('div');
    renameRow.className = 'ywh-osf-form-row';
    const renameInput = document.createElement('input');
    renameInput.type = 'text';
    renameInput.dataset.profileRenameInput = '';
    createLabeledControl(
      renameRow,
      officialMessage('officialProfileName', 'プロフィール名'),
      renameInput,
      officialMessage('officialNewNameForTheProfile', 'プロフィールの新しい名前')
    );
    const renameButton = createManagementButton(
      officialMessage('officialRename', '名前を変更'),
      officialMessage('officialRenameTheProfile', 'プロフィール名を変更')
    );
    renameButton.dataset.profileRename = '';
    addTrustedListener(renameButton, 'click', () => {
      requestProfileRename(renameInput.value, renameInput);
    });
    renameRow.appendChild(renameButton);
    const deleteButton = createManagementButton(
      officialMessage('officialDelete', '削除'),
      officialMessage('officialDeleteTheCurrentProfile', '現在のプロフィールを削除'),
      'ywh-osf-action-button ywh-osf-action-button--danger'
    );
    deleteButton.dataset.profileDelete = '';
    addTrustedListener(deleteButton, 'click', requestProfileDelete);
    renameRow.appendChild(deleteButton);
    section.appendChild(renameRow);

    appendText(
      section,
      'h4',
      'ywh-osf-management__subtitle',
      officialMessage('officialLinkSearchQueriesToProfiles', '検索語とプロフィールの関連付け')
    );
    const bindingQuery = appendText(
      section,
      'p',
      'ywh-osf-binding-query',
      ''
    );
    bindingQuery.dataset.bindingQuery = '';
    const bindingRow = document.createElement('div');
    bindingRow.className = 'ywh-osf-form-row';
    const bindingProfileSelect = document.createElement('select');
    bindingProfileSelect.dataset.bindingProfileSelect = '';
    createLabeledControl(
      bindingRow,
      officialMessage('officialProfileToLink', '関連付けるプロフィール'),
      bindingProfileSelect,
      officialMessage('officialProfileToLinkToTheCurrentQuery', '現在の検索語に関連付けるプロフィール')
    );
    const bindingSaveButton = createManagementButton(
      officialMessage('officialLink', '関連付け'),
      officialMessage('officialLinkTheCurrentQueryToTheSelectedProfile', '現在の検索語を選択したプロフィールに関連付け')
    );
    bindingSaveButton.dataset.bindingSave = '';
    addTrustedListener(bindingSaveButton, 'click', () => {
      requestQueryBinding(bindingProfileSelect.value);
    });
    bindingRow.appendChild(bindingSaveButton);
    const bindingRemoveButton = createManagementButton(
      officialMessage('officialUnlink', '関連付けを解除'),
      officialMessage('officialUnlinkTheCurrentQueryFromItsProfile', '現在の検索語のプロフィール関連付けを解除'),
      'ywh-osf-action-button ywh-osf-action-button--danger'
    );
    bindingRemoveButton.dataset.bindingRemove = '';
    addTrustedListener(bindingRemoveButton,
      'click',
      requestQueryBindingRemove
    );
    bindingRow.appendChild(bindingRemoveButton);
    section.appendChild(bindingRow);

    appendText(
      section,
      'h4',
      'ywh-osf-management__subtitle',
      officialMessage('officialOfficialSourceCandidatesFromTheCreditDatabase', 'クレジットDBからの公式ソース候補')
    );
    appendText(
      section,
      'p',
      'ywh-osf-panel__note',
      officialMessage('officialCandidatesAreNotRegisteredAutomaticallyReviewTheEvidenceAndRegisterOnlyThoseYouAccept', '候補は自動登録されません。根拠を確認し、採用する場合だけ登録してください。')
    );
    const creditCandidateList = document.createElement('ul');
    creditCandidateList.className = 'ywh-osf-channel-list';
    creditCandidateList.dataset.creditCandidateList = '';
    creditCandidateList.setAttribute(
      'aria-label',
      officialMessage('officialOfficialSourceCandidatesInferredFromTheCreditDatabase', 'クレジットDBから推測した公式ソース候補')
    );
    section.appendChild(creditCandidateList);

    appendText(
      section,
      'h4',
      'ywh-osf-management__subtitle',
      officialMessage('officialRegisterAnOfficialChannelManually', '公式チャンネルを明示登録')
    );
    const channelFields = document.createElement('div');
    channelFields.className = 'ywh-osf-channel-fields';
    const idInput = document.createElement('input');
    idInput.type = 'text';
    idInput.dataset.channelIdInput = '';
    createLabeledControl(
      channelFields,
      officialMessage('officialChannelIdOptional', 'チャンネルID（任意）'),
      idInput,
      officialMessage('officialChannelIdToRegister', '登録するチャンネルID')
    );
    const pathInput = document.createElement('input');
    pathInput.type = 'text';
    pathInput.dataset.channelPathInput = '';
    createLabeledControl(
      channelFields,
      officialMessage('officialExactPathOrHandle', '正確なpathまたはhandle'),
      pathInput,
      officialMessage('officialExactChannelPathOrHandleToRegister', '登録する正確なチャンネルpathまたはhandle')
    );
    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.dataset.channelNameInput = '';
    createLabeledControl(
      channelFields,
      officialMessage('officialChannelDisplayName', 'チャンネル表示名'),
      nameInput,
      officialMessage('officialChannelDisplayNameToRegister', '登録するチャンネル表示名')
    );
    section.appendChild(channelFields);

    for (const input of [idInput, pathInput, nameInput]) {
      addTrustedListener(input, 'input', () => clearPendingChannel());
    }
    const prepareButton = createManagementButton(
      officialMessage('officialReviewRegistration', '登録内容を確認'),
      officialMessage('officialReviewTheChannelDetailsToRegister', '登録するチャンネルの内容を確認')
    );
    prepareButton.dataset.channelPrepare = '';
    addTrustedListener(prepareButton, 'click', () => {
      prepareChannelTarget(idInput, pathInput, nameInput);
    });
    section.appendChild(prepareButton);

    const target = appendText(
      section,
      'p',
      'ywh-osf-channel-target',
      ''
    );
    target.dataset.channelTarget = '';
    target.setAttribute('aria-live', 'polite');
    target.hidden = true;
    const confirmButton = createManagementButton(
      officialMessage('officialRegisterThisChannel', 'このチャンネルを登録'),
      officialMessage('officialRegisterTheDisplayedChannelAsAnOfficialSource', '表示されたチャンネルを公式ソースとして登録')
    );
    confirmButton.dataset.channelConfirm = '';
    confirmButton.disabled = true;
    addTrustedListener(confirmButton, 'click', () => {
      const pending = state.pendingChannel;
      if (!pending) return;
      if (pending.source === 'credit-candidate') {
        adoptCreditCandidate({
          candidate: pending.candidate,
          userAccepted: true,
          register: (channel) => {
            requestChannelAdd(pending.profileId, channel);
          },
        });
        return;
      }
      requestChannelAdd(pending.profileId, pending.channel);
    });
    section.appendChild(confirmButton);

    const channelList = document.createElement('ul');
    channelList.className = 'ywh-osf-channel-list';
    channelList.dataset.channelList = '';
    channelList.setAttribute('aria-label', officialMessage('officialRegisteredOfficialChannels', '登録済み公式チャンネル'));
    section.appendChild(channelList);

    const status = appendText(
      section,
      'p',
      'ywh-osf-management__status',
      ''
    );
    status.id = 'ywh-osf-management-status';
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    return section;
  }

  function ensurePanel() {
    if (!state.showSearchFilter || !isSearchPage() || !document.body) return null;

    let panel = state.panel;
    if (panel && state.panelHost?.isConnected) return panel;

    state.panelExpanded = false;
    panel = document.createElement('section');
    panel.id = PANEL_ID;
    const host = document.createElement('div');
    host.id = 'ywh-osf-host';
    const shadow = host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    shadow.appendChild(style);
    shadow.appendChild(panel);
    state.panel = panel;
    state.panelHost = host;
    // Read the packaged stylesheet in the worker without exposing a web resource.
    globalThis.chrome?.runtime?.sendMessage?.({ type: 'GET_OFFICIAL_PANEL_STYLES' }, (response) => {
      if (globalThis.chrome?.runtime?.lastError) return;
      if (typeof response?.css === 'string') style.textContent = response.css.replaceAll(':root', ':host');
    });
    panel.setAttribute('role', 'region');
    panel.setAttribute('aria-label', officialMessage('officialOfficialFirstSearchFilter', '公式優先検索フィルター（試験中）'));
    panel.dataset.expanded = 'false';

    const handle = document.createElement('div');
    handle.className = 'ywh-osf-handle';
    handle.dataset.collapsedHandle = '';
    const globalHideButton = document.createElement('button');
    globalHideButton.type = 'button';
    globalHideButton.className = 'ywh-osf-global-hide';
    globalHideButton.dataset.globalHide = '';
    globalHideButton.setAttribute('role', 'switch');
    globalHideButton.setAttribute('aria-checked', 'false');
    globalHideButton.setAttribute(
      'aria-label',
      officialMessage('officialHideOtherChannelsShowOfficialAndTopicChannels', 'その他チャンネルを隠す。公式とTopicは表示')
    );
    globalHideButton.textContent =
      officialMessage('officialHideOtherChannelsShowOfficialAndTopic', 'その他チャンネルを隠す（公式・Topicは表示）');
    addTrustedListener(globalHideButton, 'click', () => {
      requestGlobalHideChange(
        globalHideButton.getAttribute('aria-checked') !== 'true'
      );
    });
    handle.appendChild(globalHideButton);

    const panelToggle = document.createElement('button');
    panelToggle.type = 'button';
    panelToggle.className = 'ywh-osf-panel-toggle';
    panelToggle.dataset.panelToggle = '';
    panelToggle.setAttribute('aria-controls', 'ywh-osf-expanded-content');
    panelToggle.setAttribute('aria-expanded', 'false');
    panelToggle.setAttribute('aria-label', officialMessage('officialOpenSearchFilter', '検索フィルターを開く'));
    panelToggle.appendChild(createChevronIcon());
    const panelToggleLabel = appendText(
      panelToggle,
      'span',
      'ywh-osf-panel-toggle__label',
      officialMessage('officialOpen', '開く')
    );
    panelToggleLabel.dataset.panelToggleLabel = '';
    addTrustedListener(panelToggle, 'click', () => {
      setPanelExpanded(!state.panelExpanded);
    });
    handle.appendChild(panelToggle);
    panel.appendChild(handle);

    const expandedContent = document.createElement('div');
    expandedContent.id = 'ywh-osf-expanded-content';
    expandedContent.className = 'ywh-osf-panel__expanded';
    expandedContent.dataset.expandedContent = '';
    expandedContent.setAttribute('role', 'region');
    expandedContent.setAttribute('aria-labelledby', 'ywh-osf-title');
    expandedContent.setAttribute('aria-hidden', 'true');
    expandedContent.hidden = true;
    panel.appendChild(expandedContent);

    const header = document.createElement('div');
    header.className = 'ywh-osf-panel__header';
    header.appendChild(createSvgIcon());
    const heading = appendText(
      header,
      'h2',
      'ywh-osf-panel__title',
      officialMessage('officialOfficialFirstSearchFilter', '公式優先検索フィルター（試験中）')
    );
    heading.id = 'ywh-osf-title';
    expandedContent.appendChild(header);

    appendText(
      expandedContent,
      'p',
      'ywh-osf-panel__note',
      officialMessage('officialVideosThatCannotBeClassifiedRemainVisible', '判定できない動画は安全のため表示します')
    );
    appendText(
      expandedContent,
      'p',
      'ywh-osf-panel__note',
      officialMessage('officialTheDisplayModeComesFromTheProfileMatchingTheSearchQuery', '表示モードは検索語に対応するプロフィールから解決されます。')
    );
    appendText(
      expandedContent,
      'p',
      'ywh-osf-global-hide__note',
      officialMessage('officialTopicChannelsAreDetectedAutomaticallyFromChannelNames', 'Topicはチャンネル名から自動判定します。')
    );
    const effective = appendText(
      expandedContent,
      'p',
      'ywh-osf-panel__effective',
      officialMessage('officialUnregisteredQueryShowAll', '未登録の検索語: すべて表示')
    );
    effective.dataset.effectiveProfile = '';
    effective.setAttribute('aria-live', 'polite');
    const unboundHint = appendText(
      expandedContent,
      'p',
      'ywh-osf-panel__hint',
      officialMessage('officialLinkThisQueryToAProfileToEnableThisOption', 'この検索語をプロフィールへ紐付けると利用できます')
    );
    unboundHint.dataset.unboundHint = '';
    unboundHint.setAttribute('role', 'status');

    const modes = document.createElement('div');
    modes.className = 'ywh-osf-panel__modes';
    modes.setAttribute('role', 'group');
    modes.setAttribute('aria-label', officialMessage('officialDisplayMode', '表示モード'));
    modes.appendChild(
      createModeButton(
        MODE.OFFICIAL,
        officialMessage('officialOfficialFirst', '公式優先'),
        officialMessage('officialShowOfficialSourcesFirst', '公式優先で表示')
      )
    );
    modes.appendChild(
      createModeButton(
        MODE.DISCOVERY,
        officialMessage('officialDiscover', '発掘'),
        officialMessage('officialDiscoverVideosIncludingUnregisteredTopicChannels', '未登録Topicを含めて発掘')
      )
    );
    modes.appendChild(
      createModeButton(
        MODE.ALL,
        officialMessage('officialShowAll', 'すべて表示'),
        officialMessage('officialTurnOffTheFilterAndShowAll', 'フィルターをオフにしてすべて表示')
      )
    );
    expandedContent.appendChild(modes);

    const exactMatchButton = document.createElement('button');
    exactMatchButton.type = 'button';
    exactMatchButton.className = 'ywh-osf-global-hide';
    exactMatchButton.dataset.exactChannelMatch = '';
    exactMatchButton.setAttribute('role', 'switch');
    exactMatchButton.textContent = officialMessage('officialExactChannelMatch', '完全一致（検索語と同じチャンネル名のみ）');
    addTrustedListener(exactMatchButton, 'click', toggleExactChannelMatch);
    expandedContent.appendChild(exactMatchButton);

    const temporaryRevealButton = createManagementButton(
      officialMessage('officialTemporarilyShowAll', '一時的にすべて表示'),
      officialMessage('officialTemporarilyShowAllVideosHiddenByTheFilter', 'フィルターで隠した動画を一時的にすべて表示'),
      'ywh-osf-action-button ywh-osf-temporary-reveal'
    );
    temporaryRevealButton.dataset.temporaryReveal = '';
    temporaryRevealButton.setAttribute('aria-pressed', 'false');
    addTrustedListener(temporaryRevealButton, 'click', () => {
      toggleTemporaryReveal(temporaryRevealButton);
    });
    expandedContent.appendChild(temporaryRevealButton);
    const temporaryRevealStatus = appendText(
      expandedContent,
      'p',
      'ywh-osf-temporary-reveal__status',
      ''
    );
    temporaryRevealStatus.dataset.temporaryRevealStatus = '';
    temporaryRevealStatus.setAttribute('role', 'status');
    temporaryRevealStatus.setAttribute('aria-live', 'polite');
    temporaryRevealStatus.hidden = true;

    const summary = document.createElement('p');
    summary.className = 'ywh-osf-panel__summary';
    summary.setAttribute('aria-live', 'polite');
    appendText(summary, 'span', '', officialMessage('officialShowing', '表示 '));
    const visible = appendText(summary, 'strong', '', '0');
    visible.dataset.countVisible = '';
    appendText(summary, 'span', '', ' / ');
    const total = appendText(summary, 'strong', '', '0');
    total.dataset.countTotal = '';
    expandedContent.appendChild(summary);

    const counts = document.createElement('dl');
    counts.className = 'ywh-osf-panel__counts';
    for (const [category, label] of Object.entries(countLabels)) {
      const row = document.createElement('div');
      row.className = 'ywh-osf-count-row';
      appendText(row, 'dt', '', label);
      const value = appendText(row, 'dd', '', '0');
      value.dataset.count = category;
      counts.appendChild(row);
    }
    const exactHiddenRow = document.createElement('div');
    exactHiddenRow.className = 'ywh-osf-count-row';
    exactHiddenRow.dataset.exactHiddenCount = '';
    exactHiddenRow.hidden = true;
    appendText(exactHiddenRow, 'dt', '', officialMessage('officialExactChannelHidden', '完全一致で非表示'));
    appendText(exactHiddenRow, 'dd', '', '');
    counts.appendChild(exactHiddenRow);
    expandedContent.appendChild(counts);
    expandedContent.appendChild(createPreviewCreditsSection());
    expandedContent.appendChild(createManagementSection());
    document.body.appendChild(host);
    setPanelExpanded(false);
    renderManagementState();
    return panel;
  }

  function refreshSearchObservation() {
    const shouldObserve = !state.disposed && isSearchPage() &&
      (state.showSearchFilter || state.settings.exactChannelMatch === true);
    // Detached hidden cards may later be recycled outside search without any observer.
    document.body?.setAttribute('data-ywh-osf-active', String(shouldObserve));
    if (!shouldObserve) {
      if (state.observingBody) state.observer.disconnect();
      state.observingBody = false;
      return;
    }
    if (state.observingBody || typeof MutationObserver !== 'function' || !document.body) return;
    state.observer ||= new MutationObserver(onMutation);
    state.observer.observe(document.body, {
      childList: true,
      subtree: true,
      // Channel names can arrive as text-only changes on search results.
      characterData: true,
      attributes: true,
      attributeFilter: ['href'],
    });
    state.observingBody = true;
  }

  function initializePage() {
    if (state.disposed) return;
    refreshSearchObservation();

    if (!isSearchPage()) {
      removeExactToggle();
      cleanupSearchPage();
      return;
    }
    if (!state.showSearchFilter && !state.settings.exactChannelMatch) {
      cleanupSearchPage();
      renderExactToggle();
      return;
    }

    if (state.showSearchFilter) {
      ensurePanel();
    } else if (state.panel) {
      resetPreviewCredits();
      removePanel();
      state.temporaryRevealActive = false;
      state.panelExpanded = false;
    }
    scanSearchResults();
  }

  function onNavigateStart() {
    state.pageNavigating = true;
    resetPreviewCredits();
  }

  function onNavigateFinish() {
    state.pageNavigating = false;
    resetPreviewCredits();
    const shouldCollapse = isSearchPage();
    if (shouldCollapse) state.panelExpanded = false;
    initializePage();
    if (shouldCollapse) setPanelExpanded(false);
  }

  function isExtensionMutation({ target }) {
    return Boolean(target && (state.panel?.contains?.(target) || state.exactToggle?.contains(target)));
  }

  function onRuntimeMessage(message) {
    if (message?.type !== 'PREVIEW_VIDEO_CREDITS_PROGRESS' || !state.previewRunning || state.disposed ||
        state.pageNavigating || state.previewPageHref !== location.href) return;
    state.previewProcessed = Number(message.processed) || state.previewProcessed;
    state.previewTotal = Number(message.total) || state.previewTotal;
    renderPanelState();
  }

  function onMutation(mutations) {
    if (state.disposed) return;
    if (!isSearchPage()) {
      initializePage();
      return;
    }

    if (mutations.every(isExtensionMutation)) return;
    scheduleScan();
  }

  let controller;

  function cleanup() {
    if (state.disposed) return;
    state.disposed = true;
    clearTimeout(state.scanTimer);
    state.observer?.disconnect();
    document.removeEventListener?.('yt-navigate-start', onNavigateStart);
    document.removeEventListener?.(
      'yt-navigate-finish',
      onNavigateFinish
    );
    globalThis.chrome?.storage?.onChanged?.removeListener?.(onStorageChanged);
    globalThis.chrome?.runtime?.onMessage?.removeListener?.(onRuntimeMessage);
    removeExactToggle();
    cleanupSearchPage();

    if (globalThis._ywhOfficialSearchFilter === controller) {
      delete globalThis._ywhOfficialSearchFilter;
    }
  }

  controller = Object.freeze({ cleanup, mountExactToggle, removeExactToggle });
  globalThis._ywhOfficialSearchFilter = controller;

  initializePage();
  state.loadPromise = Promise.all([loadVisibility(), loadSettings()]);

  document.addEventListener?.('yt-navigate-start', onNavigateStart);
  document.addEventListener?.(
    'yt-navigate-finish',
    onNavigateFinish
  );
  globalThis.chrome?.storage?.onChanged?.addListener?.(onStorageChanged);
  globalThis.chrome?.runtime?.onMessage?.addListener?.(onRuntimeMessage);
})();
