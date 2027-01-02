// Content script for YouTube Watched Hider
// Safe to re-inject: cleans up previous instance before initializing

// Clean up previous instance if re-injected
if (window._ytWatchedHider) {
  try {
    window._ytWatchedHider.cleanup();
  } catch (e) {
    // ignore cleanup errors
  }
}

window._ytWatchedHider = (() => {
  // Selectors for video card containers (update these if YouTube changes DOM)
  const SELECTORS = {
    // Video card containers (old + new UI)
    richItem: 'ytd-rich-item-renderer',           // Home page grid
    videoRenderer: 'ytd-video-renderer',           // Search results
    compactVideo: 'ytd-compact-video-renderer',    // Sidebar (old UI)
    lockup: 'yt-lockup-view-model',               // Recommendations (new UI)

    // Link containing video ID
    videoLink: 'a[href*="/watch?v="]',

    // YouTube's own watched indicator (red progress bar on thumbnail)
    seekbar: '#progress',
    resumeOverlay: 'ytd-thumbnail-overlay-resume-playback-renderer',
    // New YouTube UI progress bar
    progressBarNew: '.ytThumbnailOverlayProgressBarHostWatchedProgressBarSegment',
  };

  const ALL_CARD_SELECTORS = [
    SELECTORS.richItem,
    SELECTORS.videoRenderer,
    SELECTORS.compactVideo,
    SELECTORS.lockup,
    'ytd-playlist-video-list-renderer ytd-playlist-video-renderer',
    'ytd-playlist-renderer',
    'ytd-grid-playlist-renderer',
    'ytd-radio-renderer',
  ].join(', ');

  // href -> videoId for getVideoIdFromHref (bounded; cleared when full).
  const videoIdByHref = new Map();

  let enabled = false; // Wait for saved settings before processing cards.
  // Watched display settings: missing/invalid values preserve the old behavior.
  let observer = null;
  let observedPlaylistText = null;
  let observedWatchVideoId = null;

  function refreshContentObservation() {
    if (!observer) return;
    const playlistText = watchedDisplaySettings.hideCompletedPlaylists === true && location.pathname === '/feed/playlists';
    const watchVideoId = location.pathname === '/watch';
    if (observedPlaylistText === playlistText && observedWatchVideoId === watchVideoId) return;
    // Re-observe without disconnecting so pending mutation records survive.
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: playlistText,
      attributes: true,
      attributeFilter: watchVideoId ? ['href', 'video-id'] : ['href'],
    });
    observedPlaylistText = playlistText;
    observedWatchVideoId = watchVideoId;
  }
  let WATCHED_THRESHOLD = 95;
  const WATCHED_DISPLAY_DEFAULTS = {
    watchedThreshold: 95,
    dimWatched: false,
    playlistCardMode: 'never',
    playlistCardPlaces: null,
    hideCompletedPlaylists: false,
    hideCompletedPlaylistsElsewhere: false,
    hideOnHome: true,
    hideOnSubscriptions: true,
    hideOnChannel: true,
    hideOnPlaylist: true,
    hideOnSearch: true,
    hideOnRelated: true,
    hideOnHistory: false, // people come here to find what they watched
  };
  let watchedDisplaySettings = { ...WATCHED_DISPLAY_DEFAULTS };

  function applyWatchedDisplaySettings(settings) {
    const value = settings.watchedThreshold;
    WATCHED_THRESHOLD = typeof value === 'number' && Number.isFinite(value) && value >= 1 && value <= 100 ? value : 95;
    watchedDisplaySettings = { ...WATCHED_DISPLAY_DEFAULTS, watchedThreshold: WATCHED_THRESHOLD };
    watchedDisplaySettings.dimWatched = settings.dimWatched === true;
    watchedDisplaySettings.hideOnHistory = settings.hideOnHistory === true;
    watchedDisplaySettings.hideCompletedPlaylists = settings.hideCompletedPlaylists === true;
    watchedDisplaySettings.hideCompletedPlaylistsElsewhere = settings.hideCompletedPlaylistsElsewhere === true;
    watchedDisplaySettings.playlistCardMode = ['hide', 'search_related', 'everywhere'].includes(settings.playlistCardMode) ? 'hide' : 'never';
    const defaults = { home: true, search: true, related: true, subscriptions: false, channel: false, playlists: false };
    const places = settings.playlistCardPlaces;
    const valid = places && typeof places === 'object' && !Array.isArray(places) &&
      Object.keys(defaults).every(key => typeof places[key] === 'boolean');
    watchedDisplaySettings.playlistCardPlaces = Object.fromEntries(Object.entries(defaults).map(([key, value]) =>
      [key, valid ? places[key] : settings.playlistCardMode === 'everywhere' || value]));
    for (const key of ['hideOnHome', 'hideOnSubscriptions', 'hideOnChannel', 'hideOnPlaylist', 'hideOnSearch', 'hideOnRelated']) {
      watchedDisplaySettings[key] = settings[key] !== false;
    }
    refreshContentObservation();
  }

  // Per-playlist choices made with the on-page switch. Lists without an entry
  // follow hideOnPlaylist, except Watch Later, which is a to-watch list.
  let playlistHide = {}; // { [listId]: { hide, title } }
  let playlistHideToggle = null;
  let historyHideToggle = null;

  function normalizePlaylistHide(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    return Object.fromEntries(Object.entries(value).filter(([, entry]) => typeof entry?.hide === 'boolean'));
  }

  function openPlaylistId() {
    return /[?&]list=([\w-]+)/.exec(location.search || '')?.[1] || '';
  }

  function playlistHideDefault(listId) {
    return listId === 'WL' ? false : watchedDisplaySettings.hideOnPlaylist;
  }

  function shouldHideOnPlaylist(listId = openPlaylistId()) {
    return Object.hasOwn(playlistHide, listId) ? playlistHide[listId].hide : playlistHideDefault(listId);
  }

  function syncPlaylistHideToggle() {
    if (!playlistHideToggle) return;
    const on = shouldHideOnPlaylist();
    playlistHideToggle.style.display = enabled ? '' : 'none';
    playlistHideToggle.setAttribute('aria-checked', String(on));
    setActionButtonLabel(playlistHideToggle, 'eye-off', on
      ? contentMessage('content_playlistHideOn', '視聴済みを隠す：オン')
      : contentMessage('content_playlistHideOff', '視聴済みを隠す：オフ'));
  }

  function shouldHideOnCurrentPage() {
    const path = location.pathname.replace(/\/+$/, '') || '/';
    if (/^\/(?:@[^/]+|(?:channel|c|user)\/[^/]+)(?:\/|$)/.test(path)) {
      return watchedDisplaySettings.hideOnChannel;
    }
    if (path === '/playlist') return shouldHideOnPlaylist();
    const key = { '/': 'hideOnHome', '/feed/subscriptions': 'hideOnSubscriptions',
      '/results': 'hideOnSearch', '/watch': 'hideOnRelated', '/feed/history': 'hideOnHistory' }[path];
    return !key || watchedDisplaySettings[key];
  }

  // Collection cards have their own policy, independent of watched/page settings.
  function applyPlaylistCardDisplay(card) {
    // Also clear watched markers when YouTube reuses a video node for a collection.
    if (card.dataset.watchedHidden === 'true' && card.dataset.shortsHidden !== 'true' && card.dataset.movieHidden !== 'true') card.style.display = '';
    delete card.dataset.watchedHidden;
    delete card.dataset.watchedDimmed;
    delete card.dataset.watchedVideoId;
    delete card.dataset.watchedCheckedId;
    const mode = watchedDisplaySettings.playlistCardMode;
    const path = location.pathname.replace(/\/+$/, '') || '/';
    const place = /^\/(?:@[^/]+|(?:channel|c|user)\/[^/]+)(?:\/|$)/.test(path) ? 'channel' :
      { '/': 'home', '/results': 'search', '/watch': 'related',
        '/feed/subscriptions': 'subscriptions', '/feed/playlists': 'playlists' }[path];
    const shouldHide = mode === 'hide' && watchedDisplaySettings.playlistCardPlaces?.[place] === true &&
      (place !== 'related' || !!card.closest?.('#related, ytd-watch-next-secondary-results-renderer'));
    if (!enabled) return;
    if (!shouldHide) {
      if (watchedDisplaySettings.hideCompletedPlaylists === true) queuePlaylistAllWatchedCard(card);
      return;
    }
    if (watchedDisplaySettings.dimWatched) {
      card.dataset.watchedDimmed = 'true';
    } else {
      card.style.display = 'none';
      card.dataset.watchedHidden = 'true';
    }
  }

  // Playlist completion feature: begin
  // Only explicit, fully enumerated playability is accepted. Unknown layouts stay visible.
  const PLAYLIST_ALL_WATCHED_TTL = 7 * 24 * 60 * 60 * 1000;
  let playlistAllWatchedGeneration = 0;
  let playlistAllWatchedRefresh = null;
  let playlistAllWatchedFailures = 0;
  let playlistAllWatchedObserver = null;
  let playlistAllWatchedCards = new WeakMap();
  let playlistAllWatchedQueue = [];
  let playlistAllWatchedRunning = false;
  let playlistAllWatchedFetchController = null;
  let playlistAllWatchedLastFetch = 0;

  function playlistAllWatchedEligible(listId) {
    return typeof listId === 'string' && /^[A-Za-z0-9_-]+$/.test(listId) &&
      !listId.startsWith('RD') && listId !== 'WL' && listId !== 'LL';
  }

  // Home and the watch page are opt-in: each visible list costs a browse request.
  function playlistAllWatchedPage() {
    const path = location.pathname.replace(/\/+$/, '') || '/';
    if (path === '/feed/playlists') return true;
    if (watchedDisplaySettings.hideCompletedPlaylistsElsewhere !== true) return false;
    if (path === '/') return watchedDisplaySettings.hideOnHome !== false;
    if (path === '/watch') return watchedDisplaySettings.hideOnRelated !== false;
    return false;
  }

  function playlistAllWatchedActive(generation = playlistAllWatchedGeneration) {
    return enabled && watchedDisplaySettings.hideCompletedPlaylists === true &&
      playlistAllWatchedPage() &&
      !contextInvalidated && generation === playlistAllWatchedGeneration && playlistAllWatchedFailures < 3;
  }

  function playlistAllWatchedCacheFresh(entry, videoCount, now = Date.now()) {
    return !!entry && Number.isSafeInteger(videoCount) && videoCount >= 0 &&
      entry.videoCount === videoCount && typeof entry.allWatched === 'boolean' &&
      Number.isFinite(entry.checkedAt) && now >= entry.checkedAt && now - entry.checkedAt < PLAYLIST_ALL_WATCHED_TTL;
  }

  function evaluatePlaylistAllWatched(listId, entries, watched, overLimit = false) {
    if (!playlistAllWatchedEligible(listId) || overLimit || entries.length > 300) {
      return { allWatched: false, unwatchedCount: null, skipped: true };
    }
    const playable = entries.filter(entry => {
      if (typeof entry.isPlayable !== 'boolean') throw new Error('unknown-playability');
      return entry.isPlayable;
    });
    let unwatchedCount = 0;
    for (const entry of playable) {
      if (!/^[A-Za-z0-9_-]{11}$/.test(entry.videoId || '') || typeof watched?.[entry.videoId] !== 'boolean') {
        throw new Error('incomplete-watched-lookup');
      }
      if (!watched[entry.videoId]) unwatchedCount++;
    }
    return { allWatched: playable.length > 0 && unwatchedCount === 0, unwatchedCount };
  }

  function parsePlaylistAllWatchedPage(data, continuationPage = false) {
    if (!data || data.error || data.responseContext?.mainAppWebResponseContext?.loggedOut === true) {
      throw new Error('invalid-browse-response');
    }
    const unsupported = reason => Object.assign(new Error(reason), { playlistUnsupported: true });
    const containers = [];
    let lockupLayout = false;
    if (continuationPage) {
      for (const action of [...(data.onResponseReceivedActions || []), ...(data.onResponseReceivedEndpoints || [])]) {
        const items = action.appendContinuationItemsAction?.continuationItems;
        if (Array.isArray(items)) containers.push(items);
      }
    } else {
      const walk = node => {
        if (!node || typeof node !== 'object') return;
        if (node.playlistVideoListRenderer) {
          const list = node.playlistVideoListRenderer;
          if (!Array.isArray(list.contents) || list.continuations?.length) throw unsupported('unknown-playlist-layout');
          containers.push(list.contents);
          return;
        }
        for (const value of Object.values(node)) walk(value);
      };
      // Do not scan headers/sidebar/recommendations for an apparent playlist body.
      walk(data.contents);
      // Only accept the observed initial-page path, never loose/recommended lockups.
      const tabs = data.contents?.twoColumnBrowseResultsRenderer?.tabs;
      if (Array.isArray(tabs)) {
        for (const tab of tabs) {
          const section = tab?.tabRenderer?.content?.sectionListRenderer;
          const sections = section?.contents;
          if (!Array.isArray(sections)) continue;
          const hasLockups = sections.some(item => Array.isArray(item?.itemSectionRenderer?.contents) &&
            item.itemSectionRenderer.contents.some(entry => entry?.lockupViewModel));
          if (!hasLockups) continue;
          if (tabs.length !== 1 || sections.length !== 1 ||
              Object.keys(sections[0]).some(key => key !== 'itemSectionRenderer')) {
            throw unsupported('unknown-playlist-layout');
          }
          // Lockup continuations are not verified. Reject tokens even on enclosing sections.
          const hasContinuation = node => !!node && typeof node === 'object' &&
            Object.entries(node).some(([key, value]) =>
              /continuation/i.test(key) ? !!value && (!Array.isArray(value) || value.length > 0) : hasContinuation(value));
          if (hasContinuation(section)) throw unsupported('unsupported-lockup-continuation');
          containers.push(sections[0].itemSectionRenderer.contents);
          lockupLayout = true;
        }
      }
    }
    if (containers.length !== 1) throw unsupported('unproven-playlist-body');
    const entries = [];
    let continuation = '';
    for (const item of containers[0]) {
      if (!item || typeof item !== 'object') throw unsupported('unknown-playlist-entry');
      if (lockupLayout) {
        const video = item.lockupViewModel;
        if (Object.keys(item).length !== 1 || video?.contentType !== 'LOCKUP_CONTENT_TYPE_VIDEO' ||
            !/^[A-Za-z0-9_-]{11}$/.test(video.contentId || '')) throw unsupported('unknown-playlist-entry');
        // No playability field exists here; unknown/deleted IDs remain in the denominator.
        entries.push({ videoId: video.contentId, isPlayable: true });
        continue;
      }
      const video = item.playlistVideoRenderer;
      if (video) {
        if (typeof video.isPlayable !== 'boolean' ||
            (video.isPlayable && !/^[A-Za-z0-9_-]{11}$/.test(video.videoId || ''))) throw unsupported('unknown-playability');
        entries.push({ videoId: video.videoId || '', isPlayable: video.isPlayable });
      } else if (item.continuationItemRenderer) {
        const token = item.continuationItemRenderer.continuationEndpoint?.continuationCommand?.token;
        if (continuation || typeof token !== 'string' || !token) throw unsupported('invalid-continuation');
        continuation = token;
      } else {
        throw unsupported('unknown-playlist-entry');
      }
    }
    if (!entries.length && continuation) throw unsupported('empty-continuation-page');
    return { entries, continuation };
  }

  function playlistAllWatchedContext() {
    const html = document.documentElement?.innerHTML || '';
    const sync = getYouTubeSyncContext();
    const clientVersion = (html.match(/"INNERTUBE_CLIENT_VERSION"\s*:\s*"([^"]+)"/) || [])[1];
    // 2026-10 live pages expose only DATASYNC_ID; it is the stable per-account cache key there.
    const accountId = sync.accountId || (html.match(/"DATASYNC_ID"\s*:\s*"([^"]+)"/) || [])[1] || '';
    // SESSION_INDEX alone also exists when signed out. Require positive login evidence.
    if (!sync.success || !accountId || !clientVersion || !/"LOGGED_IN"\s*:\s*true/.test(html) ||
        !/(?:^|;\s*)(?:SAPISID|__Secure-3PAPISID|__Secure-1PAPISID)=([^;]+)/.test(document.cookie || '')) return null;
    return { ...sync, accountId, clientVersion };
  }

  async function fetchPlaylistAllWatchedPage(body, context, generation) {
    const wait = Math.max(0, 500 - (Date.now() - playlistAllWatchedLastFetch));
    if (wait) await new Promise(resolve => setTimeout(resolve, wait));
    if (!playlistAllWatchedActive(generation)) throw new Error('cancelled');
    try {
      return await new Promise((resolve, reject) => {
        onMessage({ type: 'FETCH_INNERTUBE_BROWSE', authUser: context.authUser,
          clientVersion: context.clientVersion, body, playlistCompletionGeneration: generation }, {}, response => {
          if (response?.success && response.data) resolve(response.data);
          else reject(new Error('browse-failed'));
        });
      });
    } finally {
      // At least 500 ms from the completion of one browse request to the next.
      playlistAllWatchedLastFetch = Date.now();
    }
  }

  function playlistAllWatchedCacheRequest(operation, prefix, key, entry) {
    return new Promise((resolve, reject) => {
      sendRuntimeMessage({ type: 'PLAYLIST_COMPLETION_CACHE', operation, prefix, key, entry }, (response, error) => {
        if (error || !response?.success) reject(error || new Error(response?.error || 'cache-unavailable'));
        else resolve(response.entry);
      });
    });
  }

  async function checkPlaylistAllWatched(meta, generation) {
    if (!playlistAllWatchedActive(generation) || !playlistAllWatchedEligible(meta.listId) ||
        !Number.isSafeInteger(meta.videoCount) || meta.videoCount < 0) return null;
    try {
      const context = playlistAllWatchedContext();
      if (!context) throw new Error('logged-out-or-unknown-context');
      const stillCurrent = () => {
        const current = playlistAllWatchedContext();
        return playlistAllWatchedActive(generation) && current?.accountId === context.accountId && current?.authUser === context.authUser;
      };
      const prefix = 'playlistAllWatched.v1.' + encodeURIComponent(context.accountId) + '.' + context.authUser + '.';
      const key = prefix + meta.listId;
      const cached = await playlistAllWatchedCacheRequest('get', prefix, key);
      if (!stillCurrent()) return null;
      const refresh = playlistAllWatchedRefresh?.generation === generation &&
        playlistAllWatchedRefresh.accountId === context.accountId &&
        playlistAllWatchedRefresh.authUser === context.authUser ? playlistAllWatchedRefresh : null;
      if ((!refresh || refresh.checked.has(key)) && playlistAllWatchedCacheFresh(cached, meta.videoCount)) {
        playlistAllWatchedFailures = 0;
        return cached;
      }
      const entries = [];
      let continuation = '', overLimit = meta.videoCount > 300, unsupported = false;
      const tokens = new Set();
      if (!overLimit) {
        for (let page = 0; page < 3; page++) {
          if (!stillCurrent()) return null;
          const body = { context: { client: { clientName: 'WEB', clientVersion: context.clientVersion } },
            ...(page ? { continuation } : { browseId: 'VL' + meta.listId }) };
          const data = await fetchPlaylistAllWatchedPage(body, context, generation);
          if (!stillCurrent()) return null;
          let parsed;
          try {
            parsed = parsePlaylistAllWatchedPage(data, page > 0);
          } catch (error) {
            if (!error.playlistUnsupported) throw error;
            unsupported = true;
            break;
          }
          entries.push(...parsed.entries);
          continuation = parsed.continuation;
          if (continuation && tokens.has(continuation)) throw new Error('repeated-continuation');
          if (continuation) tokens.add(continuation);
          overLimit = entries.length > 300 || (page === 2 && !!continuation);
          if (overLimit || !continuation) break;
        }
      }
      const ids = [...new Set(entries.filter(entry => entry.isPlayable).map(entry => entry.videoId))];
      const watched = unsupported || overLimit || !ids.length ? {} : await DBClient.checkMultiple(ids);
      if (!stillCurrent()) return null;
      const result = { ...(unsupported ? { allWatched: false, unwatchedCount: null, unsupported: true } :
        evaluatePlaylistAllWatched(meta.listId, entries, watched, overLimit)),
        videoCount: meta.videoCount, checkedAt: Date.now() };
      await playlistAllWatchedCacheRequest('set', prefix, key, result);
      if (!stillCurrent()) return null;
      if (refresh) refresh.checked.add(key);
      playlistAllWatchedFailures = 0;
      return result;
    } catch (_) {
      // Cancelled work belongs to the old page and must not trip the new page's breaker.
      if (generation === playlistAllWatchedGeneration) playlistAllWatchedFailures++;
      return null;
    }
  }

  function playlistAllWatchedCardMeta(card) {
    const links = card.querySelectorAll('a[href*="list="]');
    let listId = '';
    for (const link of links) {
      try {
        const id = new URL(link.href, location.href).searchParams.get('list');
        if (id) { listId = id; break; }
      } catch (_) { /* malformed link is not evidence */ }
    }
    if (!playlistAllWatchedEligible(listId)) return null;
    // Exact counts only; compact/rounded counts (1.2K etc.) cannot invalidate a cache safely.
    let videoCount = null;
    const badges = card.querySelectorAll('#video-count, .yt-badge-shape__text, .ytBadgeShapeText, .ytThumbnailOverlayBadgeViewModelBadgeText, ytd-thumbnail-overlay-side-panel-renderer, ytd-thumbnail-overlay-bottom-panel-renderer');
    for (const badge of badges) {
      const text = (badge.textContent || '').trim().replace(/[０-９，]/g, ch => ch.normalize('NFKC'));
      const match = text.match(/^(\d{1,3}(?:,\d{3})+|\d+)\s*(?:videos?\b|songs?\b|tracks?\b|本(?:の動画)?|動画|曲)/i) ||
        (badge.id === 'video-count' ? text.match(/^(\d{1,3}(?:,\d{3})+|\d+)$/) : null);
      if (match) { videoCount = Number(match[1].replace(/,/g, '')); break; }
    }
    return Number.isSafeInteger(videoCount) ? { listId, videoCount } : null;
  }

  function displayCompletedPlaylist(card) {
    if (watchedDisplaySettings.dimWatched) card.dataset.watchedDimmed = 'true';
    else { card.style.display = 'none'; card.dataset.watchedHidden = 'true'; }
  }

  function queuePlaylistAllWatchedCard(card) {
    if (!playlistAllWatchedActive()) return;
    // On the watch page only the related column, never the open playlist panel.
    if (location.pathname === '/watch' && !card.closest?.('#related, ytd-watch-next-secondary-results-renderer')) return;
    const meta = playlistAllWatchedCardMeta(card);
    if (!meta) return;
    const context = playlistAllWatchedContext();
    if (!context) return;
    const key = context.accountId + ':' + context.authUser + ':' + meta.listId + ':' + meta.videoCount;
    const previous = playlistAllWatchedCards.get(card);
    if (previous?.key === key && (!previous.result || playlistAllWatchedCacheFresh(previous.result, meta.videoCount))) {
      if (previous.result?.allWatched) displayCompletedPlaylist(card);
      return;
    }
    const task = { card, meta, key, generation: playlistAllWatchedGeneration, queued: false, result: null };
    playlistAllWatchedCards.set(card, task);
    if (!playlistAllWatchedObserver && typeof IntersectionObserver !== 'undefined') {
      playlistAllWatchedObserver = new IntersectionObserver(entries => {
        for (const entry of entries) {
          const pending = playlistAllWatchedCards.get(entry.target);
          if (!entry.isIntersecting || !pending || pending.queued || !playlistAllWatchedActive(pending.generation)) continue;
          pending.queued = true;
          playlistAllWatchedObserver.unobserve(entry.target);
          playlistAllWatchedQueue.push(pending);
        }
        void drainPlaylistAllWatchedQueue();
      });
    }
    playlistAllWatchedObserver?.observe(card);
  }

  async function drainPlaylistAllWatchedQueue() {
    if (playlistAllWatchedRunning) return;
    playlistAllWatchedRunning = true;
    try {
      while (playlistAllWatchedQueue.length) {
        const task = playlistAllWatchedQueue.shift();
        if (!playlistAllWatchedActive(task.generation) || !task.card.isConnected ||
            playlistAllWatchedCards.get(task.card) !== task) continue;
        task.result = await checkPlaylistAllWatched(task.meta, task.generation);
        const current = playlistAllWatchedCardMeta(task.card);
        if (playlistAllWatchedActive(task.generation) && task.card.isConnected && isPlaylistCard(task.card) &&
            current?.listId === task.meta.listId && current?.videoCount === task.meta.videoCount &&
            playlistAllWatchedCards.get(task.card) === task) applyPlaylistCardDisplay(task.card);
      }
    } finally {
      playlistAllWatchedRunning = false;
    }
  }

  function resetPlaylistAllWatched(navigation = false) {
    playlistAllWatchedGeneration++;
    playlistAllWatchedRefresh = null;
    if (navigation) playlistAllWatchedFailures = 0;
    playlistAllWatchedObserver?.disconnect();
    playlistAllWatchedObserver = null;
    playlistAllWatchedCards = new WeakMap();
    playlistAllWatchedQueue = [];
    playlistAllWatchedFetchController?.abort();
  }
  function refreshCompletedPlaylists() {
    if (contextInvalidated || location.pathname.replace(/\/+$/, '') !== '/feed/playlists') {
      return { success: false, reason: 'wrong-page' };
    }
    if (!enabled || watchedDisplaySettings.hideCompletedPlaylists !== true) {
      return { success: false, reason: 'disabled' };
    }
    if (watchedDisplaySettings.playlistCardMode === 'hide' &&
        watchedDisplaySettings.playlistCardPlaces?.playlists === true) {
      return { success: false, reason: 'all-hidden' };
    }
    const context = playlistAllWatchedContext();
    if (!context) return { success: false, reason: 'account' };
    resetPlaylistAllWatched(true);
    // Bypass each list once in this page/account generation, without clearing shared caches.
    playlistAllWatchedRefresh = { generation: playlistAllWatchedGeneration,
      accountId: context.accountId, authUser: context.authUser, checked: new Set() };
    showAllCards();
    void processPage();
    return { success: true };
  }
  // Playlist completion feature: end

  let recordWhileOff = false;
  let harvestMode = false;

  // Extension context lifecycle (also extracted by the regression harness).
  // Display messages only: never translate YouTube selectors or detection text.
  function contentMessage(key, fallback, values = []) {
    try {
      return chrome.i18n?.getMessage(key, values.map(String)) || fallback;
    } catch (_) {
      // The extension context may already be invalid when showing the reload notice.
      return fallback;
    }
  }

  let contextInvalidated = false;
  let contextReady = false;
  const contextTimers = new Set();
  const reloadNoticeId = '__yt_watched_hider_reload_notice';
  const CONTEXT_HEARTBEAT_MS = 5000;

  // Own only this content script's timers so invalidation can cancel every retry.
  function setTimeout(callback, delay) {
    if (contextInvalidated) return null;
    const timer = window.setTimeout(() => {
      contextTimers.delete(timer);
      if (!contextInvalidated) callback();
    }, delay);
    contextTimers.add(timer);
    return timer;
  }

  function clearTimeout(timer) {
    contextTimers.delete(timer);
    window.clearTimeout(timer);
  }

  function showReloadNotice() {
    if (document.getElementById(reloadNoticeId)) return;
    const el = document.createElement('div');
    el.id = reloadNoticeId;
    el.setAttribute('role', 'alert');
    el.style.cssText = [
      'position:fixed', 'right:20px', 'bottom:20px', 'z-index:2147483647',
      'max-width:calc(100vw - 40px)', 'box-sizing:border-box',
      'background:rgba(30,30,30,0.96)', 'color:#fff', 'padding:12px 16px',
      'border-radius:8px', 'font:500 14px/1.5 system-ui,sans-serif',
      'box-shadow:0 4px 12px rgba(0,0,0,0.3)'
    ].join(';');
    const message = document.createElement('span');
    message.textContent = contentMessage('content_reloadNotice', 'YT-Watched-Hider が更新されました。このページを再読み込みしてください');
    el.appendChild(message);
    const reload = document.createElement('button');
    reload.type = 'button';
    reload.textContent = contentMessage('content_reload', '再読み込み');
    reload.style.cssText = 'margin:8px 0 0 12px;padding:6px 12px;cursor:pointer;background:#1a73e8;color:#fff;border:0;border-radius:4px;font:inherit';
    reload.addEventListener('click', () => location.reload());
    el.appendChild(reload);
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = contentMessage('content_close', '閉じる');
    close.style.cssText = 'margin-left:8px;padding:6px 12px;cursor:pointer;background:#444;color:#fff;border:0;border-radius:4px;font:inherit';
    close.addEventListener('click', () => el.remove());
    el.appendChild(close);
    (document.body || document.documentElement).appendChild(el);
  }

  function detectContextInvalidation(error) {
    if (contextInvalidated) return true;
    // CONTEXT_INVALIDATION_PREDICATE: the control test disables only this check.
    const invalidated = !chrome.runtime?.id || String(error?.message || error || '').includes('Extension context invalidated');
    if (!invalidated) return false;
    contextInvalidated = true;
    for (const timer of contextTimers) window.clearTimeout(timer);
    contextTimers.clear();
    if (contextReady) cleanup(true);
    console.warn('[YT-Watched-Hider] 拡張が更新されました。このページを再読み込みしてください');
    showReloadNotice();
    return true;
  }

  function sendRuntimeMessage(message, callback) {
    const finish = (response, error) => {
      if (detectContextInvalidation(error)) {
        error = Object.assign(new Error('Extension context invalidated'), { contextInvalidated: true });
        response = undefined;
      }
      callback(response, error);
    };
    if (detectContextInvalidation()) {
      finish();
      return;
    }
    try {
      chrome.runtime.sendMessage(message, (response) => {
        const error = chrome.runtime?.lastError;
        finish(response, error ? new Error(error.message) : undefined);
      });
    } catch (error) {
      finish(undefined, error);
    }
  }

  // Detection otherwise waits for the next runtime message, so an idle page
  // (feed with nothing left to look up) never notices the reload.
  function startContextHeartbeat() {
    const tick = () => {
      if (detectContextInvalidation()) return;
      setTimeout(tick, CONTEXT_HEARTBEAT_MS);
    };
    setTimeout(tick, CONTEXT_HEARTBEAT_MS);
  }
  // End extension context lifecycle.

  // Import toast: shows "+N件 取り込み" when new records are added to DB.
  // Accumulates count during rapid imports and auto-dismisses after idle.
  const toastState = { el: null, count: 0, timer: null, removalTimer: null };
  function showImportToast(n) {
    if (contextInvalidated || !n || n <= 0) return;
    toastState.count += n;
    if (!toastState.el) {
      const el = document.createElement('div');
      el.id = '__yt_watched_hider_toast';
      el.style.cssText = [
        'position:fixed', 'right:20px', 'bottom:20px', 'z-index:2147483647',
        'background:rgba(30,30,30,0.92)', 'color:#fff', 'padding:10px 16px',
        'border-radius:8px', 'font:500 13px/1.4 system-ui,sans-serif',
        'box-shadow:0 4px 12px rgba(0,0,0,0.3)', 'pointer-events:none',
        'transition:opacity 0.3s', 'opacity:0'
      ].join(';');
      document.body.appendChild(el);
      toastState.el = el;
      requestAnimationFrame(() => { if (toastState.el) toastState.el.style.opacity = '1'; });
    }
    toastState.el.textContent = contentMessage('content_importToast', `+${toastState.count}件 視聴済みに取り込み`, [toastState.count]);
    clearTimeout(toastState.timer);
    clearTimeout(toastState.removalTimer);
    toastState.el.style.opacity = '1';
    toastState.timer = setTimeout(() => {
      if (!toastState.el) return;
      toastState.el.style.opacity = '0';
      toastState.removalTimer = setTimeout(() => {
        if (toastState.el) { toastState.el.remove(); toastState.el = null; }
        toastState.count = 0;
      }, 350);
    }, 3000);
  }
  let hideShorts = false;
  let hideMovies = false;

  // Selectors for Shorts content
  const SHORTS_SELECTORS = {
    shortsLink: 'a[href*="/shorts/"]',
    reelShelf: 'ytd-reel-shelf-renderer',         // Shorts shelf on home
    richShelf: 'ytd-rich-shelf-renderer',          // Rich shelf (may contain Shorts)
  };
  let processQueued = false;
  let processRunning = false;
  let currentVideoElement = null;

  // Page response lifecycle: begin
  let pageGeneration = 0;
  let pageNavigating = false;
  let pageDisposed = false;
  // Old progress bars can outlive a deletion, even when YouTube rebuilds the cards.
  const deletedOnPage = new Set();
  let clearedOnPage = false;

  function capturePageState() {
    return { generation: pageGeneration, href: location.href,
      ignoreProgress: id => clearedOnPage || deletedOnPage.has(id) };
  }

  function isPageStateCurrent(page) {
    return !pageDisposed && !pageNavigating && !DBClient.contextInvalidated &&
      page.generation === pageGeneration && page.href === location.href;
  }

  function isCardPageCurrent(card, videoId, page) {
    return isPageStateCurrent(page) && card.isConnected && !isPlaylistCard(card) &&
      getCardVideoId(card) === videoId;
  }

  function invalidatePageState(navigating = false) {
    deletedOnPage.clear();
    clearedOnPage = false;
    pageGeneration++;
    pageNavigating = navigating;
  }
  // The player can start before navigation finishes, or keep playing
  // through a URL change. Bind to the primary video when playback starts.
  function onVideoPlaying(event) {
    if (!pageDisposed && location.pathname === '/watch' && event.target === document.querySelector('video')) {
      attachVideoEndedListener(false, event.target);
    }
  }
  // A new source on the player is another video (or an ad), never a resume.
  let freshSource = null;
  function onVideoLoadStart(event) {
    if (event.target.tagName === 'VIDEO') freshSource = event.target;
  }
  // Page response lifecycle: end

  // Three-layer cache for large watched histories. Full preload is kept up to
  // 200k IDs; above that we retain positives already loaded and fall back to
  // paged/negative LRU lookups instead of discarding the cache.
  const FULL_CACHE_SOFT_LIMIT = 120000; // warn only: current DB can still preload
  const FULL_CACHE_HARD_LIMIT = 200000; // switch to partial mode beyond this
  const RECENT_LOOKUP_MAX = 20000;
  const RECENT_NEGATIVE_TTL_MS = 10 * 60 * 1000;
  const PAGED_LOAD_CHUNK = 50000; // DB_GET_WATCHED_IDS_PAGE transfer size; db.js caps a page at 50000
  const watchedPositive = new Set();
  const recentLookup = new Map();
  const pendingLookup = new Map();
  let cacheLoaded = false;
  let cacheLoadTime = 0;
  let cacheLoadedPages = 0;
  let cacheMode = 'full'; // 'full' | 'partial' | 'error'
  let dbStatus = 'loading'; // 'loading' | 'ready' | 'error'
  let cacheLoadSeq = 0;
  // A page already in flight can still contain IDs removed by a newer notification.
  let deletedDuringLoad = null;

  function dbRpc(op, payload = {}) {
    return new Promise((resolve, reject) => {
      try {
        sendRuntimeMessage({ type: 'DB_RPC', op, ...payload }, (response, error) => {
          if (error) {
            reject(error);
            return;
          }
          if (!response || !response.success) {
            const error = new Error((response && response.error) || 'DB RPC failed');
            if (detectContextInvalidation(error)) error.contextInvalidated = true;
            reject(error);
            return;
          }
          resolve(response.result);
        });
      } catch (e) {
        reject(e);
      }
    });
  }

  const DBClient = {
    get contextInvalidated() { return contextInvalidated; },
    getAllIds: () => dbRpc('GET_ALL_IDS'),
    getWatchedIdsPage: (cursor, limit) => dbRpc('DB_GET_WATCHED_IDS_PAGE', { cursor, limit }),
    checkMultiple: (videoIds) => dbRpc('DB_CHECK_MULTIPLE', { videoIds }),
    getWatchHistory: (videoId) => dbRpc('DB_GET_WATCH_HISTORY', { videoId }),
    addWatched: (videoId, title = '', source = 'self', channel = '', durationSec = null, category = '') =>
      dbRpc('DB_ADD_WATCHED', { videoId, title, source, channel, durationSec, category }),
    updateTitleAndChannel: (videoId, title, channel, force = false) =>
      dbRpc('UPDATE_TITLE_CHANNEL', { videoId, title, channel, force }),
    importData: (data) => dbRpc('IMPORT_DATA', { data, onlyNew: true }),
  };

  function trimRecentLookup() {
    while (recentLookup.size > RECENT_LOOKUP_MAX) {
      const firstKey = recentLookup.keys().next().value;
      if (firstKey === undefined) break;
      recentLookup.delete(firstKey);
    }
  }

  function setRecentLookup(videoId, watched) {
    if (!videoId) return;
    recentLookup.delete(videoId);
    const entry = { watched: !!watched };
    if (!watched) entry.expiresAt = Date.now() + RECENT_NEGATIVE_TTL_MS;
    recentLookup.set(videoId, entry);
    trimRecentLookup();
  }

  function getRecentLookup(videoId) {
    const entry = recentLookup.get(videoId);
    if (!entry) return undefined;
    if (entry.expiresAt && entry.expiresAt <= Date.now()) {
      recentLookup.delete(videoId);
      return undefined;
    }
    recentLookup.delete(videoId);
    recentLookup.set(videoId, entry);
    return !!entry.watched;
  }

  function rememberWatched(videoId) {
    if (!videoId) return;
    pendingLookup.delete(videoId);
    deletedDuringLoad?.delete(videoId);
    watchedPositive.delete(videoId);
    watchedPositive.add(videoId);
    while (watchedPositive.size > FULL_CACHE_HARD_LIMIT) {
      watchedPositive.delete(watchedPositive.values().next().value);
      // Evicted positives must be looked up again, never treated as full-cache negatives.
      if (cacheMode === 'full') cacheMode = 'partial';
    }
    setRecentLookup(videoId, true);
  }

  function rememberNotWatched(videoId) {
    if (!videoId || watchedPositive.has(videoId)) return;
    setRecentLookup(videoId, false);
  }

  function forgetWatched(videoId) {
    if (!videoId) return;
    deletedDuringLoad?.add(videoId);
    watchedPositive.delete(videoId);
    recentLookup.delete(videoId);
    pendingLookup.delete(videoId);
  }

  function recordSeekbarWatched(card, videoId, title, channel, durationSec) {
    if (DBClient.contextInvalidated) return;
    hideCard(card, videoId);
    rememberWatched(videoId);
    return DBClient.addWatched(videoId, title, 'seekbar', channel, durationSec).then((res) => {
      if (res && res.isNew) showImportToast(1);
      return res;
    }).catch((e) => {
      forgetWatched(videoId);
      if (card.dataset.watchedCheckedId === videoId) delete card.dataset.watchedCheckedId;
      if ((card.dataset.watchedHidden === 'true' || card.dataset.watchedDimmed === 'true') && card.dataset.watchedVideoId === videoId) {
        if (card.dataset.watchedHidden === 'true' && card.dataset.shortsHidden !== 'true' && card.dataset.movieHidden !== 'true') card.style.display = '';
        delete card.dataset.watchedHidden;
        delete card.dataset.watchedDimmed;
        delete card.dataset.watchedVideoId;
        if (location.pathname === '/results') scheduleSearchBulkRefresh();
      }
      if (!e.contextInvalidated) console.error('[YT-Watched-Hider] Error recording seekbar video:', e);
    });
  }

  function getCachedWatchedState(videoId) {
    if (!videoId) return false;
    if (watchedPositive.has(videoId)) return true;
    // §8.3 (H1, reviewer-flagged bypass): a failed initial full-cache load
    // (cacheMode='error') is a DB-confirmation failure, not evidence of "not
    // watched" — returning false here used to let every lookup short-circuit
    // to a confident negative BEFORE it ever reached lookupWatchedForIds'
    // three-valued checkMultiple path, permanently hiding the tri-state fix
    // for the single most common real-world DB-error trigger (cache load
    // failure on startup). undefined falls through to the caller's batch path
    // (cardMap / unchecked -> lookupWatchedForIds -> DBClient.checkMultiple),
    // which can still recover per-id if the DB is actually reachable, and
    // otherwise resolves to undefined (indeterminate) without negative-caching.
    if (cacheMode === 'error') return undefined;
    if (cacheLoaded && cacheMode === 'full') {
      rememberNotWatched(videoId);
      return false;
    }
    const recent = getRecentLookup(videoId);
    return recent === undefined ? undefined : recent;
  }

  async function lookupWatchedForIds(videoIds, { fresh = false } = {}) {
    const results = Object.create(null);
    const uniqueIds = [];
    const seen = new Set();
    for (const id of videoIds || []) {
      if (!id || seen.has(id)) continue;
      seen.add(id);
      uniqueIds.push(id);
    }

    const waits = [];
    const toQuery = [];
    for (const id of uniqueIds) {
      if (fresh) {
        // A playlist action must not join a lookup started before the click.
        toQuery.push(id);
        continue;
      }
      const cached = getCachedWatchedState(id);
      if (cached !== undefined) {
        results[id] = cached;
        continue;
      }
      const pending = pendingLookup.get(id);
      if (pending) {
        waits.push(pending.then((watched) => { results[id] = watched; }));
        continue;
      }
      toQuery.push(id);
    }

    if (toQuery.length > 0) {
      const batchPromise = DBClient.checkMultiple(toQuery);
      let errorLogged = false;
      for (const id of toQuery) {
        let lookupPromise;
        lookupPromise = batchPromise
          .then((batch) => {
            // Only the current lookup can fill the cache or mark its callers' cards.
            if (pendingLookup.get(id) !== lookupPromise) return undefined;
            if (!batch || !Object.hasOwn(batch, id) || typeof batch[id] !== 'boolean') return undefined;
            const watched = batch[id];
            if (watched) {
              rememberWatched(id);
            } else {
              if (fresh) forgetWatched(id);
              rememberNotWatched(id);
            }
            return watched;
          })
          .catch((e) => {
            if (!errorLogged) {
              errorLogged = true;
              if (!e.contextInvalidated) console.warn('[YT-Watched-Hider] DB_CHECK_MULTIPLE failed:', e);
            }
            // §8.3 (H1): "confirmation failed" is NOT "not watched". Returning
            // false here used to get cached and surfaced downstream as a
            // confident negative, hiding a false "not watched" state instead of
            // a real one. `undefined` is the three-valued "indeterminate"
            // signal — callers must not fold it into the negative case, and we
            // must not call rememberNotWatched(id) for it (no negative caching
            // on error; the id gets re-queried on the next lookup instead).
            return undefined;
          })
          .finally(() => {
            if (pendingLookup.get(id) === lookupPromise) pendingLookup.delete(id);
          });
        pendingLookup.set(id, lookupPromise);
        waits.push(lookupPromise.then((watched) => { results[id] = watched; }));
      }
    }

    if (waits.length > 0) await Promise.all(waits);
    return results;
  }

  function getCacheStats() {
    return {
      cacheMode,
      positiveCacheSize: watchedPositive.size,
      recentCacheSize: recentLookup.size,
      cacheLoadTime,
      cacheLoadedPages,
      cacheSize: watchedPositive.size,
      cacheLoaded,
      dbStatus,
    };
  }

  // Load watched IDs into the positive cache in pages to avoid one huge RPC.
  async function loadCache() {
    const seq = ++cacheLoadSeq;
    deletedDuringLoad = new Set();
    const t0 = performance.now();
    watchedPositive.clear();
    recentLookup.clear();
    pendingLookup.clear();
    cacheLoaded = false;
    cacheLoadedPages = 0;
    cacheMode = 'full';
    dbStatus = 'loading';
    try {
      let cursor = null;
      let hardLimitHit = false;
      while (true) {
        const page = await DBClient.getWatchedIdsPage(cursor, PAGED_LOAD_CHUNK);
        if (seq !== cacheLoadSeq) return;
        // A missing page is not an empty history. Cursors are the last returned
        // key and must advance in IndexedDB string key order.
        if (!Array.isArray(page?.ids) || page.ids.some(id => typeof id !== 'string' || !id) ||
            (page.nextCursor != null && (!page.nextCursor || page.nextCursor !== page.ids.at(-1) ||
              (cursor !== null && page.nextCursor <= cursor)))) {
          throw new Error('Invalid watched ID page');
        }
        cacheLoadedPages++;
        for (const id of page.ids) {
          if (deletedDuringLoad.has(id)) continue;
          if (watchedPositive.size >= FULL_CACHE_HARD_LIMIT) {
            hardLimitHit = true;
            break;
          }
          watchedPositive.add(id);
        }
        if (!hardLimitHit && watchedPositive.size >= FULL_CACHE_HARD_LIMIT && page && page.nextCursor) {
          hardLimitHit = true;
        }
        if (hardLimitHit) break;
        cursor = page && page.nextCursor ? page.nextCursor : null;
        if (!cursor) break;
      }
      cacheLoaded = true;
      cacheLoadTime = Math.round(performance.now() - t0);
      cacheMode = hardLimitHit || cacheMode === 'partial' ? 'partial' : 'full';
      dbStatus = 'ready';
      if (watchedPositive.size > FULL_CACHE_SOFT_LIMIT) {
        console.warn(`[YT-Watched-Hider] Positive cache above soft limit (${watchedPositive.size}/${FULL_CACHE_SOFT_LIMIT})`);
      }
      if (hardLimitHit) {
        console.warn(`[YT-Watched-Hider] Cache hard limit reached at ${watchedPositive.size}; continuing in partial mode`);
      }
      console.log(`[YT-Watched-Hider] DB ready: ${watchedPositive.size} positives, mode=${cacheMode}, pages=${cacheLoadedPages}, ${cacheLoadTime}ms`);
      // Cache is now ready — run a full pass to catch anything missed during phase 1
      if (enabled) processPage();
    } catch (e) {
      if (seq !== cacheLoadSeq) return;
      cacheLoadTime = Math.round(performance.now() - t0);
      cacheLoadedPages = 0;
      cacheMode = 'error';
      dbStatus = 'error';
      if (!e.contextInvalidated) console.error(`[YT-Watched-Hider] DB load failed (${cacheLoadTime}ms):`, e);
      cacheLoaded = false;
    } finally {
      if (seq === cacheLoadSeq) deletedDuringLoad = null;
    }
  }
  loadCache();

  function readLegacyStore(db, storeName) {
    if (!db.objectStoreNames.contains(storeName)) return Promise.resolve([]);
    return new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = (event) => reject(event.target.error);
    });
  }

  function openLegacyDbForMigration() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = indexedDB.open('YouTubeWatchedDB');
      let settled = false;
      const timer = setTimeout(() => {
        settled = true;
        reject(new Error('legacy IndexedDB open timed out'));
      }, 5000);
      req.onupgradeneeded = () => {
        // New users may not have an old youtube.com DB. Leave the empty DB as-is.
      };
      req.onsuccess = (event) => {
        clearTimeout(timer);
        const db = event.target.result;
        if (settled) {
          try { db.close(); } catch (_) {}
          return;
        }
        settled = true;
        db.onversionchange = () => {
          try { db.close(); } catch (_) {}
        };
        resolve(db);
      };
      req.onerror = (event) => {
        clearTimeout(timer);
        settled = true;
        reject(event.target.error);
      };
      req.onblocked = () => {
        console.warn('[YT-Watched-Hider] Legacy DB migration open blocked');
      };
    });
  }

  async function exportLegacyV135Data() {
    let db = null;
    try {
      db = await openLegacyDbForMigration();
      const watched = await readLegacyStore(db, 'watchedVideos');
      const liked = await readLegacyStore(db, 'likedVideos');
      return { success: true, watched, liked, counts: { watched: watched.length, liked: liked.length } };
    } finally {
      if (db) {
        try { db.close(); } catch (_) {}
      }
    }
  }

  function maybeRunV135Migration() {
    if (location.hostname !== 'www.youtube.com' && location.hostname !== 'youtube.com') return;
    sendRuntimeMessage({ type: 'V135_CONTENT_READY' }, async (response, error) => {
      if (error || !response || !response.run) return;
      let payload;
      try {
        payload = await exportLegacyV135Data();
        console.info('[YT-Watched-Hider] v1.35 migration export:', payload.counts);
      } catch (e) {
        payload = { success: false, error: e.message };
      }
      sendRuntimeMessage({ type: 'V135_LEGACY_EXPORT', payload }, (result, error) => {
        if (error || !result || !result.success) return;
        const count = (result.watched || 0) + (result.liked || 0);
        if (count > 0) {
          watchedPositive.clear();
          recentLookup.clear();
          pendingLookup.clear();
          cacheLoaded = false;
          loadCache();
        }
      });
    });
  }
  maybeRunV135Migration();

  let watchHistoryLineEnabled = false;
  let watchHistoryLine = null;
  let watchHistoryRead = null;

  // Load settings — start seekbar-only processing immediately (no DB needed)
  if (!contextInvalidated) chrome.storage.local.get({ enabled: true, recordWhileOff: false, hideShorts: false, hideMovies: false, harvestMode: false, showWatchLaterBadge: true, showWatchLaterBadgeRelated: true, hideWatchLaterOnHome: false, hideWatchLaterOnSearch: false, showWatchHistoryLine: true, playlistHide: {}, ...WATCHED_DISPLAY_DEFAULTS }, (result) => {
    if (pageDisposed || detectContextInvalidation()) return;
    if (chrome.runtime?.lastError || !result) {
      console.warn('[YT-Watched-Hider] Could not read settings:', chrome.runtime?.lastError?.message);
      return;
    }
    applyWatchedDisplaySettings(result);
    playlistHide = normalizePlaylistHide(result.playlistHide);
    enabled = result.enabled;
    recordWhileOff = result.recordWhileOff === true;
    if (isHistoryPage()) scrapeHistoryPage();
    hideShorts = result.hideShorts === true;
    hideMovies = result.hideMovies === true;
    harvestMode = result.harvestMode === true;
    showAllCards();
    showAllShorts();
    showAllMovies();
    hideShortsCards();
    hideMovieCards();
    if (location.pathname === '/results') scheduleSearchBulkRefresh();
    watchLaterBadgeRelated = result.showWatchLaterBadgeRelated !== false;
    setTimeout(() => {
      setHideWatchLaterOnHome(result.hideWatchLaterOnHome === true);
      setHideWatchLaterOnSearch(result.hideWatchLaterOnSearch === true);
      setWatchLaterBadgeEnabled(result.showWatchLaterBadge !== false);
    }, 0);
    setWatchHistoryLineEnabled(result.showWatchHistoryLine !== false);
    syncPlaylistHideToggle();
    syncHistoryHideToggle();
    if (enabled) processPage(); // phase 1: seekbar detection works even without cache
    if (harvestMode && isHistoryPage()) ensureHarvestUI();
  });

  // Returns true if the card is a playlist/mix/show container, not a single video card.
  // Watched state never applies, even if they contain /watch?v= links.
  function isPlaylistCard(card) {
    // A list= parameter also occurs on ordinary videos; use collection structure instead.
    const containers = 'ytd-grid-playlist-renderer, ytd-playlist-renderer, ytd-radio-renderer, .yt-lockup-view-model--collection';
    return !!(
      card.matches?.(containers) || card.querySelector(containers) ||
      card.querySelector('yt-collection-thumbnail-view-model') ||
      card.querySelector('[overlay-style="PLAYLIST"], [overlay-style="MIX"], [overlay-style="SHOW"]') ||
      card.querySelector('yt-thumbnail-overlay-side-panel-renderer')
    );
  }

  // Extract video ID from href. Cards are rescanned every second, so reuse the
  // parse result per href instead of building a URL each time.
  function getVideoIdFromHref(href) {
    const cached = videoIdByHref.get(href);
    if (cached !== undefined) return cached;
    let videoId = null;
    try {
      videoId = new URL(href, location.origin).searchParams.get('v');
    } catch {
      videoId = null;
    }
    if (videoIdByHref.size >= 2000) videoIdByHref.clear();
    videoIdByHref.set(href, videoId);
    return videoId;
  }

  // Get title from a video card element
  function getTitleFromCard(card) {
    const titleEl = card.querySelector(
      '#video-title, ' +
      'a#video-title-link, ' +
      'span#video-title, ' +
      'yt-formatted-string#video-title, ' +
      'h3 a'
    );
    return titleEl ? titleEl.textContent.trim() : '';
  }

  // Get channel name from a video card element
  function getChannelFromCard(card) {
    const channelEl = card.querySelector(
      'ytd-channel-name #text-container yt-formatted-string a, ' +
      'ytd-channel-name #text-container yt-formatted-string, ' +
      'ytd-channel-name yt-formatted-string a, ' +
      'ytd-channel-name yt-formatted-string, ' +
      '#channel-name yt-formatted-string a, ' +
      '#channel-name a, ' +
      '.yt-lockup-metadata-view-model__metadata a'
    );
    return channelEl ? channelEl.textContent.trim() : '';
  }

  // Check if a card has YouTube's seekbar indicating the configured watched percentage
  function hasYouTubeSeekbar(card) {
    // YouTube keeps the history page's rows after leaving it; only the history scraper records those.
    if (location.pathname !== '/feed/history' && card.closest?.('ytd-browse[page-subtype="history"]')) return false;
    // Feed and history cards use the same two progress bar layouts.
    return isHistoryCardCompleted(card);
  }

  // Get current video ID from URL (for the page being watched)
  function getCurrentVideoId() {
    return getVideoIdFromHref(location.href);
  }

  // Get title from watch page
  function getWatchPageTitle() {
    const titleEl = document.querySelector(
      'h1.ytd-watch-metadata yt-formatted-string, ' +
      '#title h1 yt-formatted-string, ' +
      'ytd-watch-metadata h1 yt-formatted-string'
    );
    return titleEl ? titleEl.textContent.trim() : '';
  }

  // Get channel name from watch page.
  // IMPORTANT: Scope strictly to the primary watch metadata area.
  // Broad fallbacks like '#channel-name ...' can match sidebar/recommendation
  // items when ytd-watch-metadata hasn't rendered yet, causing wrong channel.
  function getWatchPageChannel() {
    const root =
      document.querySelector('ytd-watch-metadata') ||
      document.querySelector('#owner');
    if (!root) return '';
    const channelEl = root.querySelector(
      'ytd-channel-name yt-formatted-string a, ' +
      'ytd-video-owner-renderer ytd-channel-name a, ' +
      'ytd-channel-name a'
    );
    return channelEl ? channelEl.textContent.trim() : '';
  }

  function parseDurationText(text) {
    if (!text) return null;
    const raw = String(text).trim().replace(/[０-９：]/g, ch => ch.normalize('NFKC'));
    if (/live|ライブ/i.test(raw)) return -1;
    if (!/^\d+(?::\d+){1,2}$/.test(raw)) return null;
    const parts = raw.split(':').map(Number);
    if (parts.slice(1).some(n => n >= 60)) return null;
    const seconds = parts.reduce((sum, n) => sum * 60 + n, 0);
    return Number.isSafeInteger(seconds) && seconds > 0 ? seconds : null;
  }

  function getDurationFromCard(card) {
    const el = card.querySelector(
      'ytd-thumbnail-overlay-time-status-renderer #text, ' +
      'ytd-thumbnail-overlay-time-status-renderer, ' +
      '.badge-shape-wiz__text, ' +
      '.yt-badge-shape__text'
    );
    return parseDurationText(el ? el.textContent : '');
  }

  function normalizeDurationValue(value) {
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
  }

  function durationFromPlayerResponse(playerResponse) {
    const details = playerResponse && playerResponse.videoDetails;
    if (!details) return null;
    if (details.isLiveContent === true) return -1;
    return normalizeDurationValue(details.lengthSeconds);
  }

  function extractBalancedJson(text, startIndex) {
    const p = text.indexOf('{', startIndex);
    if (p === -1) return '';
    let depth = 0;
    let inStr = false;
    let escape = false;
    for (let i = p; i < text.length; i++) {
      const c = text[i];
      if (escape) { escape = false; continue; }
      if (inStr) {
        if (c === '\\') escape = true;
        else if (c === '"') inStr = false;
        continue;
      }
      if (c === '"') { inStr = true; continue; }
      if (c === '{') depth++;
      else if (c === '}') {
        depth--;
        if (depth === 0) return text.slice(p, i + 1);
      }
    }
    return '';
  }

  // Duration for the CURRENT video from ytInitialPlayerResponse. H1 sibling
  // (PENDING id:8v48): identical staleness risk to getCurrentVideoCategory — a
  // stale ytInitialPlayerResponse script from a prior SPA page can linger in
  // document.scripts, so without a videoId check we could save the PREVIOUS
  // video's length (silently polluting the duration distribution / length-based
  // taste). When expectedVideoId is supplied we only trust a response that
  // POSITIVELY matches it; an unattributable response (missing or different id)
  // is treated as stale and skipped (caller then falls back to meta / <video>).
  function getInitialPlayerResponseDurationSec(expectedVideoId) {
    const accept = (playerResponse) => {
      const durationSec = durationFromPlayerResponse(playerResponse);
      if (durationSec == null) return null;
      if (expectedVideoId
          && videoIdFromPlayerResponse(playerResponse) !== expectedVideoId) {
        return null;
      }
      return durationSec;
    };

    try {
      const direct = accept(window.ytInitialPlayerResponse);
      if (direct != null) return direct;
    } catch (_e) { /* isolated world usually cannot see page globals */ }

    const markers = ['ytInitialPlayerResponse =', 'ytInitialPlayerResponse='];
    for (const script of document.scripts) {
      const text = script.textContent || '';
      if (!text.includes('ytInitialPlayerResponse')) continue;
      for (const marker of markers) {
        const idx = text.indexOf(marker);
        if (idx === -1) continue;
        const json = extractBalancedJson(text, idx + marker.length);
        if (!json) continue;
        try {
          const parsed = JSON.parse(json);
          const durationSec = accept(parsed);
          if (durationSec != null) return durationSec;
        } catch (_e) { /* try the next script */ }
      }
    }
    return null;
  }

  // microformat category ("Music" / "Gaming" / "Education" / "Comedy" ...).
  // Captured as a forward-only evidence field (PENDING L98): the analyzer uses
  // category != "Music" as NEGATIVE evidence for music, never as positive proof
  // (教則/機材/替え歌 all report "Music"). Missing -> '' -> analyzer falls back.
  // Value is trimmed at capture (L1: tolerate stray whitespace so the analyzer's
  // exact-match veto isn't tripped by " Music ").
  function categoryFromPlayerResponse(playerResponse) {
    const mf = playerResponse && playerResponse.microformat
      && playerResponse.microformat.playerMicroformatRenderer;
    const cat = mf && mf.category;
    return typeof cat === 'string' && cat.trim() ? cat.trim() : '';
  }

  // videoId carried by a player response, if any. Used to confirm the response
  // actually belongs to the video we are recording (see getCurrentVideoCategory).
  function videoIdFromPlayerResponse(playerResponse) {
    const vd = playerResponse && playerResponse.videoDetails;
    const vid = vd && vd.videoId;
    return typeof vid === 'string' && vid ? vid : '';
  }

  // Category for the CURRENT video. H1 (Codex wrapup-review_4): a stale
  // ytInitialPlayerResponse script from a prior SPA page can linger in
  // document.scripts; without verifying its videoId we could attach the
  // PREVIOUS video's category (flipping a music-titled video to non-music via
  // the analyzer's negative-evidence veto). When expectedVideoId is supplied we
  // only trust a response that POSITIVELY matches it; an unattributable response
  // (missing or different id) is treated as stale and skipped.
  function getCurrentVideoCategory(expectedVideoId) {
    const accept = (playerResponse) => {
      const cat = categoryFromPlayerResponse(playerResponse);
      if (!cat) return '';
      if (expectedVideoId
          && videoIdFromPlayerResponse(playerResponse) !== expectedVideoId) {
        return '';
      }
      return cat;
    };

    try {
      const direct = accept(window.ytInitialPlayerResponse);
      if (direct) return direct;
    } catch (_e) { /* isolated world usually cannot see page globals */ }

    const markers = ['ytInitialPlayerResponse =', 'ytInitialPlayerResponse='];
    for (const script of document.scripts) {
      const text = script.textContent || '';
      if (!text.includes('ytInitialPlayerResponse')) continue;
      for (const marker of markers) {
        const idx = text.indexOf(marker);
        if (idx === -1) continue;
        const json = extractBalancedJson(text, idx + marker.length);
        if (!json) continue;
        try {
          const parsed = JSON.parse(json);
          const cat = accept(parsed);
          if (cat) return cat;
        } catch (_e) { /* try the next script */ }
      }
    }
    return '';
  }

  function parseIso8601Duration(text) {
    if (!text) return null;
    const m = String(text).trim().match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/i);
    if (!m) return null;
    const days = Number(m[1] || 0);
    const hours = Number(m[2] || 0);
    const minutes = Number(m[3] || 0);
    const seconds = Number(m[4] || 0);
    const total = days * 86400 + hours * 3600 + minutes * 60 + seconds;
    return total > 0 ? total : null;
  }

  // expectedVideoId gates the ytInitialPlayerResponse path against SPA-stale
  // scripts (see getInitialPlayerResponseDurationSec / H1 sibling id:8v48). The
  // meta / <video> / seekbar fallbacks read the live DOM/player, so they stay
  // unguarded — the caller only invokes this once watchMetadataMatches(videoId)
  // is true, so the current-DOM sources already reflect the right video.
  function getCurrentVideoDurationSec(expectedVideoId) {
    const fromPlayer = getInitialPlayerResponseDurationSec(expectedVideoId);
    if (fromPlayer != null) return fromPlayer;
    const meta = document.querySelector('meta[itemprop="duration"]');
    const fromMeta = parseIso8601Duration(meta ? meta.content : '');
    if (fromMeta != null) return fromMeta;
    const video = document.querySelector('video');
    if (video) {
      // ライブ配信は video.duration が Infinity になる。Number.isFinite で弾く前に
      // 判定する必要がある（L1: review 2026-05-12）。
      if (video.duration === Infinity) return -1;
      if (Number.isFinite(video.duration) && video.duration > 0) {
        return Math.round(video.duration);
      }
    }
    const durationEl = document.querySelector('.ytp-time-duration');
    return parseDurationText(durationEl ? durationEl.textContent : '');
  }

  // Verify the watch-metadata DOM currently reflects the given videoId.
  // Returns true if we can confirm the match, false if uncertain.
  function watchMetadataMatches(videoId) {
    if (!videoId) return false;
    const root = document.querySelector('ytd-watch-metadata');
    if (!root) return false;
    // Description links may point at the next video while this title is stale.
    const ownerId = root.closest?.('ytd-watch-flexy')?.getAttribute('video-id');
    if (ownerId) return ownerId === videoId;
    const link = root.querySelector('a[href*="/watch?v="]');
    if (link) {
      const id = getVideoIdFromHref(link.href);
      if (id) return id === videoId;
    }
    return false;
  }

  function formatWatchHistoryDate(timestamp) {
    const date = new Date(timestamp);
    if (!Number.isFinite(timestamp) || timestamp <= 0 || !Number.isFinite(date.getTime())) return '—';
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }

  function formatWatchHistoryLine(record) {
    if (!record) return contentMessage('content_watchHistoryMissing', '未視聴（記録なし）');
    const last = formatWatchHistoryDate(record.watchedAt);
    const first = formatWatchHistoryDate(record.firstWatchedAt);
    if (record.playCount === 0) {
      return contentMessage('content_watchHistoryDetected', `検出のみ・最終 ${last}・初回 ${first}`, [last, first]);
    }
    const count = record.playCount ?? 1;
    return contentMessage('content_watchHistoryWatched', `視聴済み ${count}回・最終 ${last}・初回 ${first}`, [count, last, first]);
  }

  function clearWatchHistoryLine() {
    watchHistoryRead = null;
    watchHistoryLine?.remove();
    watchHistoryLine = null;
  }

  function setWatchHistoryLineEnabled(enabled) {
    if (watchHistoryLineEnabled === enabled) return;
    watchHistoryLineEnabled = enabled;
    updateWatchHistoryLine();
  }

  function updateWatchHistoryLine(refresh = false, retry = true) {
    const videoId = watchHistoryLineEnabled && !pageNavigating && !pageDisposed &&
      !DBClient.contextInvalidated && location.pathname === '/watch' && getCurrentVideoId();
    if (!videoId) {
      clearWatchHistoryLine();
      return;
    }

    if (watchHistoryRead?.videoId !== videoId) clearWatchHistoryLine();
    if (!watchHistoryRead || refresh) {
      const read = { videoId, text: watchHistoryRead?.text };
      watchHistoryRead = read;
      DBClient.getWatchHistory(videoId).then(record => {
        if (watchHistoryRead !== read) return;
        read.text = formatWatchHistoryLine(record);
        updateWatchHistoryLine();
      }).catch(error => {
        if (error.contextInvalidated || watchHistoryRead !== read) return;
        console.warn('[YT-Watched-Hider] Error reading watch history:', error);
        // Retry once. A navigation, setting change or newer read cancels this retry.
        if (retry) setTimeout(() => {
          if (watchHistoryRead === read) updateWatchHistoryLine(true, false);
        }, 1000);
      });
    }

    const title = watchHistoryRead.text && document.querySelector('ytd-watch-metadata h1');
    // Description links can point to unrelated videos. Use the watch container
    // that owns the title to check whether YouTube has switched to this video.
    if (title?.closest('ytd-watch-flexy')?.getAttribute('video-id') !== videoId) {
      watchHistoryLine?.remove();
      watchHistoryLine = null;
      return;
    }
    if (!watchHistoryLine) {
      watchHistoryLine = document.createElement('div');
      watchHistoryLine.className = 'ywh-watch-history-line';
    }
    if (watchHistoryLine.textContent !== watchHistoryRead.text) watchHistoryLine.textContent = watchHistoryRead.text;
    if (title.nextElementSibling !== watchHistoryLine) title.after(watchHistoryLine);
  }

  // Poll ytd-watch-metadata until it matches the given videoId, then
  // backfill title/channel. Falls back to oEmbed (via background) after
  // timeout so we never leave an entry with empty fields.
  function backfillTitleChannel(videoId) {
    if (DBClient.contextInvalidated) return;
    if (!videoId) return;
    const deadline = Date.now() + 12000; // 12s window
    const INTERVAL = 500;

    const tick = () => {
      if (watchMetadataMatches(videoId)) {
        const title = getWatchPageTitle();
        const channel = getWatchPageChannel();
        if (title || channel) {
          DBClient.updateTitleAndChannel(videoId, title, channel).catch((e) => {
            if (!e.contextInvalidated) console.error('[YT-Watched-Hider] Error updating video metadata:', videoId, e);
          });
          return;
        }
      }
      if (Date.now() < deadline) {
        setTimeout(tick, INTERVAL);
      } else {
        // Last resort: ask background to fetch via oEmbed.
        try {
          sendRuntimeMessage({
            type: 'FIX_CHANNELS',
            videoIds: [videoId],
            force: false
          }, () => { /* ignore */ });
        } catch (_e) { /* ignore */ }
      }
    };
    tick();
  }

  // Record current video as watched (source: 'self')
  // §8.4 (H1): boundVideoId lets the caller pin the videoId captured when the
  // <video> ended-listener was attached (playback start), instead of re-reading
  // location.href at fire time. Without this, a fast SPA autoplay transition
  // between "ended" firing and this function running could already have moved
  // the URL to the NEXT video, silently recording the wrong one as watched.
  async function recordCurrentVideo(boundVideoId) {
    if (DBClient.contextInvalidated) return;
    if (!enabled && !recordWhileOff) return;

    const videoId = boundVideoId || getCurrentVideoId();
    if (!videoId) return;

    try {
      // Guard against SPA race: on autoplay, URL may already point to the
      // next video while ytd-watch-metadata still shows the previous one
      // (or vice versa). Only trust title/channel if the DOM agrees with
      // the URL's videoId. Otherwise save id only and schedule a backfill.
      const domAgrees = watchMetadataMatches(videoId);
      const title = domAgrees ? getWatchPageTitle() : '';
      const channel = domAgrees ? getWatchPageChannel() : '';
      // Pass videoId so a stale ytInitialPlayerResponse (SPA leftover) can't
      // attach the previous video's duration (H1 sibling / id:8v48).
      const durationSec = domAgrees ? getCurrentVideoDurationSec(videoId) : null;
      // category is only reliable on the watch page; seekbar-card paths omit it.
      // Pass videoId so a stale ytInitialPlayerResponse (SPA leftover) can't
      // attach the previous video's category (H1).
      const category = domAgrees ? getCurrentVideoCategory(videoId) : '';
      await DBClient.addWatched(videoId, title, 'self', channel, durationSec, category);
      rememberWatched(videoId);
      if (location.pathname === '/watch' && getCurrentVideoId() === videoId) updateWatchHistoryLine(true);
      console.log(`[YT-Watched-Hider] Recorded: ${title || videoId}${domAgrees ? '' : ' (id only, scheduling backfill)'}`);

      if (!domAgrees || !title || !channel) {
        backfillTitleChannel(videoId);
      }
    } catch (e) {
      if (!e.contextInvalidated) console.error('[YT-Watched-Hider] Error recording video:', e);
    }
  }

  // Attach ended listener to the <video> element
  let videoRetryCount = 0;
  const VIDEO_RETRY_MAX = 10;

  let videoRetryTimer = null;
  let videoMetadataTimer = null;
  const playbackByVideo = new Map();
  // A playing event during navigation can still see the previous URL.
  let pendingPlayback = null; // { video, generation }
  // The address of the last finished navigation. The player binding cannot stand in for it:
  // a new URL can be bound before 'playing' while the navigation is still running.
  let settledHref = location.href;
  let lastEnded = null; // { video, videoId }
  let startedId = null; // the video whose own playback is running, not an ad
  // Playback that began anew under an ID already played: a replay, or the
  // next video starting before the URL changes.
  let restarted = null; // { video, videoId, at }
  const EARLY_START_MS = 5000;

  function detachPlayer(video) {
    video.removeEventListener('ended', onVideoEnded);
    playbackByVideo.delete(video);
    if (pendingPlayback?.video === video) pendingPlayback = null;
  }

  function detachPlayers() {
    for (const video of playbackByVideo.keys()) detachPlayer(video);
    currentVideoElement = null;
  }

  function isPlayerAd(video) {
    return !!video.closest?.('.ad-showing, .ad-interrupting');
  }

  // The same link opened again keeps its address. An address that is only late has changed by then.
  function confirmSameAddress(video) {
    const page = capturePageState();
    setTimeout(() => {
      if (isPageStateCurrent(page) && currentVideoElement === video && playbackByVideo.get(video) === null &&
          !video.paused) attachVideoEndedListener(false, video);
    }, 1000);
  }

  function onVideoEnded(event) {
    const video = event?.currentTarget || currentVideoElement;
    const finish = playbackByVideo.get(video);
    if (pendingPlayback?.video === video) pendingPlayback = null;
    if (restarted?.video === video) restarted = null;
    if (video !== currentVideoElement) detachPlayer(video);
    if (finish && !isPlayerAd(video)) {
      lastEnded = { video, videoId: finish.videoId };
      finish();
    }
  }

  function attachVideoEndedListener(retry = false, playingVideo = null) {
    clearTimeout(videoRetryTimer);
    videoRetryTimer = null;
    if (!retry) videoRetryCount = 0;
    if (DBClient.contextInvalidated || location.pathname !== '/watch') {
      detachPlayers();
      return;
    }
    const video = playingVideo || document.querySelector('video');
    if (!video) {
      if (videoRetryCount < VIDEO_RETRY_MAX) {
        videoRetryCount++;
        const page = capturePageState();
        videoRetryTimer = setTimeout(() => {
          videoRetryTimer = null;
          if (isPageStateCurrent(page)) attachVideoEndedListener(true);
        }, 1000);
      }
      return;
    }
    videoRetryCount = 0;

    const reused = video === currentVideoElement;
    const replacesPlayer = !reused && !!currentVideoElement;
    if (!reused) {
      // Keep the immediately preceding player until its queued end arrives.
      for (const previous of playbackByVideo.keys()) {
        if (previous !== currentVideoElement) detachPlayer(previous);
      }
      currentVideoElement = video;
      video.addEventListener('ended', onVideoEnded);
    }

    // Navigation can precede the old video's end. Rebind a reused element
    // only when playback starts. Ad styling can disappear before 'ended'.
    const boundVideoId = getCurrentVideoId();
    const startedEarly = reused && !playingVideo && restarted?.video === video &&
      restarted.videoId !== boundVideoId && Date.now() - restarted.at < EARLY_START_MS;
    const ad = isPlayerAd(video);
    let confirmedStart = false;
    if (playingVideo) {
      pendingPlayback = !ad && pageNavigating ? { video, generation: pageGeneration } : null;
      if (ad || pendingPlayback) {
        restarted = null;
      } else if (lastEnded?.videoId === boundVideoId ||
          (startedId === boundVideoId && (replacesPlayer || freshSource === video))) {
        restarted = { video, videoId: boundVideoId, at: Date.now() };
      }
      // An ad between two videos does not change which one ended.
      if (!ad) lastEnded = null;
      freshSource = null;
      // After an ad the same video goes on from a new source, so that is no restart.
      startedId = ad || pendingPlayback ? null : boundVideoId;
    } else if (pendingPlayback && !pageNavigating) {
      // Only the matching finish on a new address can confirm the pending start.
      // Moving within one video changes the address (t=) but not the ID.
      confirmedStart = pendingPlayback.video === video && location.href !== settledHref &&
        pageGeneration === pendingPlayback.generation + 1;
      if (!confirmedStart && pendingPlayback.video === video) confirmSameAddress(video);
      pendingPlayback = null;
    }
    if (!reused || playingVideo || startedEarly || confirmedStart) {
      if (startedEarly) restarted = null;
      if (startedEarly || confirmedStart) startedId = boundVideoId;
      const endedHandler = () => {
        recordCurrentVideo(boundVideoId);
      };
      endedHandler.videoId = boundVideoId;
      const canRecord = boundVideoId && !ad && pendingPlayback?.video !== video;
      playbackByVideo.set(video, canRecord ? endedHandler : null);
    }

    // Metadata follows the page even while the old playback is finishing.
    // Buffering and resuming on the same player need no extra lookup.
    if (reused && playingVideo) return;
    clearTimeout(videoMetadataTimer);
    videoMetadataTimer = setTimeout(() => {
      videoMetadataTimer = null;
      if (currentVideoElement === video && boundVideoId && boundVideoId === getCurrentVideoId()) {
        backfillTitleChannel(boundVideoId);
      }
    }, 1500);
  }

  // Find the card element for a given video ID
  function findCardByVideoId(videoId) {
    const cards = document.querySelectorAll(ALL_CARD_SELECTORS);
    for (const card of cards) {
      const link = card.querySelector(SELECTORS.videoLink);
      if (link && getVideoIdFromHref(link.href) === videoId) return card;
    }
    return null;
  }

  // Process all visible video cards (with queue to avoid lost updates)
  async function processPage() {
    const page = capturePageState();
    if (!isPageStateCurrent(page)) return;
    if (!enabled) return;
    if (processRunning) {
      processQueued = true; // will re-run after current finishes
      return;
    }
    processRunning = true;
    processQueued = false;

    try {
      const cards = document.querySelectorAll(ALL_CARD_SELECTORS);
      // These synchronous filters only change styles, so the card snapshot stays valid.
      hideShortsCards(cards);
      hideMovieCards(cards);
      if (cards.length === 0) {
        processRunning = false;
        return;
      }

      let hiddenBySeekbar = 0;
      let hiddenByCache = 0;
      let hiddenByDb = 0;

      // Only the history scraper knows the date of a completed history card,
      // so this pass hides or dims cards there without recording them.
      const historyPage = location.pathname === '/feed/history';
      const cardMap = new Map(); // videoId -> [card elements]
      for (const card of cards) {
        // Skip playlist/mix cards — they contain /watch?v= links but are not single videos
        if (isPlaylistCard(card)) {
          applyPlaylistCardDisplay(card);
          continue;
        }
        const link = card.querySelector(SELECTORS.videoLink);
        const videoId = link ? getVideoIdFromHref(link.href) : null;

        if (card.dataset.watchedHidden === 'true' || card.dataset.watchedDimmed === 'true') {
          if (card.dataset.watchedVideoId === videoId && shouldHideOnCurrentPage()) continue;
          if (card.dataset.watchedHidden === 'true' && card.dataset.shortsHidden !== 'true' && card.dataset.movieHidden !== 'true') card.style.display = '';
          delete card.dataset.watchedHidden;
          delete card.dataset.watchedDimmed;
          delete card.dataset.watchedVideoId;
        }

        if (card.dataset.watchedCheckedId) {
          if (card.dataset.watchedCheckedId === videoId) continue;
          delete card.dataset.watchedCheckedId;
        }

        // Don't hide the currently playing video's card
        if (!videoId || videoId === getCurrentVideoId()) continue;

        // Check YouTube seekbar first (no DB needed)
        if (!historyPage && hasYouTubeSeekbar(card) && !page.ignoreProgress?.(videoId)) {
          const title = getTitleFromCard(card);
          const channel = getChannelFromCard(card);
          const durationSec = getDurationFromCard(card);
          recordSeekbarWatched(card, videoId, title, channel, durationSec);
          // If we couldn't extract title or channel from the card (some
          // layout variants expose neither), schedule an oEmbed backfill
          // so the entry doesn't stay blank forever.
          if (!title || !channel) {
            try {
              sendRuntimeMessage({
                type: 'FIX_CHANNELS',
                videoIds: [videoId],
                force: false
              }, () => { /* ignore */ });
            } catch (_e) { /* ignore */ }
          }
          hiddenBySeekbar++;
          continue;
        }

        // Check positive/full/recent cache first (fast path)
        const cached = getCachedWatchedState(videoId);
        if (cached === true) {
          hideCard(card, videoId);
          hiddenByCache++;
          continue;
        }
        if (cached === false) {
          // The history scraper may still import this completed card.
          if (!historyPage || !hasYouTubeSeekbar(card)) card.dataset.watchedCheckedId = videoId;
          continue;
        }

        if (!cardMap.has(videoId)) {
          cardMap.set(videoId, []);
        }
        cardMap.get(videoId).push(card);
      }

      // Batch check remaining IDs against IndexedDB (only uncached ones)
      const videoIds = Array.from(cardMap.keys());
      if (videoIds.length > 0) {
        const results = await lookupWatchedForIds(videoIds);
        if (!isPageStateCurrent(page)) return;
        for (const [videoId, isWatched] of Object.entries(results)) {
          const matchingCards = cardMap.get(videoId) || [];
          if (isWatched === true) {
            if (!enabled) continue;
            rememberWatched(videoId);
            for (const card of matchingCards) {
              if (!isCardPageCurrent(card, videoId, page)) continue;
              hideCard(card, videoId);
              hiddenByDb++;
            }
          } else if (isWatched === false) {
            rememberNotWatched(videoId);
            // Mark as checked with the specific videoId so sidebar polling skips these
            for (const card of matchingCards) {
              // A progress bar can arrive during the lookup, before the queued rescan.
              if (!isCardPageCurrent(card, videoId, page) || hasYouTubeSeekbar(card)) continue;
              card.dataset.watchedCheckedId = videoId;
            }
          }
          // isWatched === undefined (§8.3 H1): DB lookup failed / indeterminate.
          // Leave the card untouched — not hidden, not marked checked — so it
          // is retried on the next processPage() pass instead of being cached
          // as a false "not watched".
        }
      }

      const totalHidden = hiddenBySeekbar + hiddenByCache + hiddenByDb;
      if (totalHidden > 0) {
        console.log(`[YT-Watched-Hider] Processed ${totalHidden} watched videos (seekbar: ${hiddenBySeekbar}, cache: ${hiddenByCache}, db: ${hiddenByDb})`);
      }
    } catch (e) {
      if (!e.contextInvalidated) console.error('[YT-Watched-Hider] Error processing page:', e);
    } finally {
      // The watched lookup can finish after the initial button counts were rendered.
      if (location.pathname === '/results') scheduleSearchBulkRefresh();
      processRunning = false;
      if (processQueued) {
        processQueued = false;
        processPage();
      }
    }
  }

  function hideCard(card, videoId) {
    if (!shouldHideOnCurrentPage()) {
      card.dataset.watchedCheckedId = videoId;
      return;
    }
    if (watchedDisplaySettings.dimWatched) {
      card.dataset.watchedDimmed = 'true';
    } else {
      card.style.display = 'none';
      card.dataset.watchedHidden = 'true';
    }
    card.dataset.watchedVideoId = videoId;
  }

  function showAllCards() {
    const hidden = document.querySelectorAll('[data-watched-hidden="true"], [data-watched-dimmed="true"]');
    for (const card of hidden) {
      if (card.dataset.watchedHidden === 'true' && card.dataset.shortsHidden !== 'true' && card.dataset.movieHidden !== 'true') card.style.display = '';
      delete card.dataset.watchedHidden;
      delete card.dataset.watchedDimmed;
      delete card.dataset.watchedVideoId;
    }
    const checked = document.querySelectorAll('[data-watched-checked-id]');
    for (const card of checked) {
      delete card.dataset.watchedCheckedId;
    }
  }

  function showCardsForVideoIds(videoIds) {
    const ids = new Set((videoIds || []).filter(Boolean));
    if (ids.size === 0) return;
    const hidden = document.querySelectorAll('[data-watched-hidden="true"], [data-watched-dimmed="true"]');
    for (const card of hidden) {
      if (!ids.has(card.dataset.watchedVideoId)) continue;
      if (card.dataset.watchedHidden === 'true' && card.dataset.shortsHidden !== 'true' && card.dataset.movieHidden !== 'true') card.style.display = '';
      delete card.dataset.watchedHidden;
      delete card.dataset.watchedDimmed;
      delete card.dataset.watchedVideoId;
    }
    const checked = document.querySelectorAll('[data-watched-checked-id]');
    for (const card of checked) {
      if (ids.has(card.dataset.watchedCheckedId)) delete card.dataset.watchedCheckedId;
    }
  }

  // --- Shorts hiding ---

  function isCardShorts(card) {
    // Method 1: card contains a /shorts/ link
    if (card.querySelector(SHORTS_SELECTORS.shortsLink)) return true;

    // Method 2: badge text says "ショート" (sidebar uses /watch links for Shorts)
    const badges = card.querySelectorAll('badge-shape');
    for (const badge of badges) {
      const text = badge.textContent.trim();
      if (text === 'ショート' || text === 'SHORTS' || text === 'Shorts') return true;
    }

    // Method 3: overlay-style="SHORTS" attribute
    if (card.querySelector('[overlay-style="SHORTS"]')) return true;

    return false;
  }

  function hideShortsCards(cards = null) {
    if (!hideShorts || !shouldHideOnCurrentPage()) return;

    // Hide Shorts shelves (entire row)
    const reelShelves = document.querySelectorAll(SHORTS_SELECTORS.reelShelf);
    for (const shelf of reelShelves) {
      if (shelf.dataset.shortsHidden !== 'true') {
        shelf.style.display = 'none';
        shelf.dataset.shortsHidden = 'true';
      }
    }

    // Hide rich shelves that contain Shorts
    const richShelves = document.querySelectorAll(SHORTS_SELECTORS.richShelf);
    for (const shelf of richShelves) {
      if (shelf.dataset.shortsHidden === 'true') continue;
      if (shelf.querySelector(SHORTS_SELECTORS.shortsLink) || shelf.querySelector('[overlay-style="SHORTS"]')) {
        shelf.style.display = 'none';
        shelf.dataset.shortsHidden = 'true';
      }
    }

    // Hide individual cards that link to Shorts
    cards = cards || document.querySelectorAll(ALL_CARD_SELECTORS);
    for (const card of cards) {
      if (isCardShorts(card)) {
        if (card.dataset.shortsHidden === 'true') continue;
        card.style.display = 'none';
        card.dataset.shortsHidden = 'true';
      } else if (card.dataset.shortsHidden === 'true') {
        delete card.dataset.shortsHidden;
        if (card.dataset.watchedHidden !== 'true' && card.dataset.movieHidden !== 'true') card.style.display = '';
      }
    }
  }

  function showAllShorts() {
    const hidden = document.querySelectorAll('[data-shorts-hidden="true"]');
    for (const el of hidden) {
      if (el.dataset.watchedHidden !== 'true' && el.dataset.movieHidden !== 'true') el.style.display = '';
      delete el.dataset.shortsHidden;
    }
  }

  // --- Movie/Show hiding ---

  // Rating badges that indicate movie/show content
  const MOVIE_RATING_BADGES = new Set(['G', 'PG', 'PG-12', 'PG12', 'R', 'R-15', 'R15', 'R-18', 'R18', 'NC-17']);

  function isCardMovie(card) {
    const badges = card.querySelectorAll('badge-shape');
    let hasRating = false;
    let hasFreeOrPaid = false;
    for (const badge of badges) {
      const text = badge.textContent.trim();
      if (MOVIE_RATING_BADGES.has(text)) hasRating = true;
      if (text === '無料' || text === 'Free' || text === '有料') hasFreeOrPaid = true;
    }
    // Must have rating OR "無料/有料" badge (movies always have at least one)
    return hasRating || hasFreeOrPaid;
  }

  function hideMovieCards(cards = null) {
    if (!hideMovies || !shouldHideOnCurrentPage()) return;

    cards = cards || document.querySelectorAll(ALL_CARD_SELECTORS);
    for (const card of cards) {
      if (isCardMovie(card)) {
        if (card.dataset.movieHidden === 'true') continue;
        card.style.display = 'none';
        card.dataset.movieHidden = 'true';
      } else if (card.dataset.movieHidden === 'true') {
        delete card.dataset.movieHidden;
        if (card.dataset.watchedHidden !== 'true' && card.dataset.shortsHidden !== 'true') card.style.display = '';
      }
    }
  }

  function showAllMovies() {
    const hidden = document.querySelectorAll('[data-movie-hidden="true"]');
    for (const el of hidden) {
      if (el.dataset.watchedHidden !== 'true' && el.dataset.shortsHidden !== 'true') el.style.display = '';
      delete el.dataset.movieHidden;
    }
  }

  // --- History page scraping ---
  const HISTORY_CARD_SELECTOR = 'yt-lockup-view-model, ytd-video-renderer';

  // §8.5 (H1): per-card scrape state. The old boolean `historyScraped` flag
  // marked a card "done" the instant it was first looked at — even before its
  // video link/videoId had rendered or its progress bar had drawn. Once set,
  // the card was skipped forever (and, in harvest mode with removeProcessed,
  // removed from the DOM outright), so a card that only revealed its videoId
  // or reached >=95% progress on a LATER render pass was never re-checked.
  // `completed` is now only set once a videoId AND its watched-completion
  // state are both positively confirmed; every other state is retried on the
  // next scrapeHistoryPage() call instead of being written off after one look.
  const HISTORY_STATE = {
    UNKNOWN: 'unknown',     // no video link / videoId resolvable yet
    PARTIAL: 'partial',     // videoId confirmed but progress < 95% (or bar not drawn yet)
    COMPLETED: 'completed', // confirmed watched (>=95%) and registered/verified in DB
    FAILED: 'failed',       // DB check/import failed this pass — retry next pass
    // §8.5 (🟡1, reviewer): terminal "gave up" state. NEVER implies watched —
    // it only stops further re-examination/removal bookkeeping once a card has
    // been retried HISTORY_RETRY_LIMIT times without becoming COMPLETED. This
    // is what re-bounds the DOM in harvest mode (see HISTORY_RETRY_LIMIT).
    EXHAUSTED: 'exhausted',
  };

  // §8.5 (🟡1, reviewer): K = consecutive re-examine passes a card may stay
  // UNKNOWN/PARTIAL/FAILED before being marked EXHAUSTED (and, in harvest mode,
  // pruned from the DOM). Without this cap, removeProcessed only ever prunes
  // COMPLETED cards, so a page with many genuinely <95%-watched entries (which
  // are correctly PARTIAL forever — that fact never changes) would accumulate
  // in the DOM without bound across a long harvest scroll, risking memory
  // growth / tab slowdown. Picked from the middle of the reviewer-suggested
  // 3-5 range: harvestTick re-scrapes on a ~1.3s cadence (900ms render-settle
  // wait + a 400ms retry timer), so K=4 gives an UNKNOWN/PARTIAL card ~4
  // passes (~4-5s) to resolve once its videoId/progress bar actually renders —
  // comfortably more than the typical 1-2 passes that takes — while still
  // capping worst-case DOM growth per still-unresolved card to a small,
  // constant number of retries instead of "forever".
  const HISTORY_RETRY_LIMIT = 4;

  // Pure state-transition helper (no DOM/chrome deps) so it can be unit-tested
  // directly: given the card's current historyRetries dataset value (a string,
  // or undefined/NaN for a card seen for the first time this pass), returns the
  // next retry count and whether this card has now exhausted its retries.
  function computeHistoryRetryOutcome(currentRetriesRaw) {
    const retries = (parseInt(currentRetriesRaw, 10) || 0) + 1;
    return { retries, exhausted: retries >= HISTORY_RETRY_LIMIT };
  }

  const harvest = { running: false, seen: null, added: 0, scanned: 0, noNewStreak: 0, timer: null, ui: null, styleEl: null };

  function getHistoryTitle(card) {
    const el = card.querySelector('h3, #video-title, yt-formatted-string#video-title');
    return el ? el.textContent.trim() : getTitleFromCard(card);
  }

  function getHistoryChannel(card) {
    const el = card.querySelector(
      '.yt-content-metadata-view-model-wiz__metadata-text, ' +
      'ytd-channel-name yt-formatted-string a, ' +
      'ytd-channel-name yt-formatted-string'
    );
    return el ? el.textContent.trim() : getChannelFromCard(card);
  }

  // Extract date from the nearest history section header (e.g. "今日", "昨日", "4月14日")
  function getHistorySectionDate(card) {
    // Walk up to find the section renderer, then look for the header
    const section = card.closest('ytd-item-section-renderer');
    if (!section) return null;
    const header = section.querySelector('#title, .ytd-item-section-header-renderer');
    if (!header) return null;
    const text = header.textContent.trim();
    if (!text) return null;

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    // "今日" / "Today"
    if (/^今日$/i.test(text) || /^today$/i.test(text)) return today.getTime();
    // "昨日" / "Yesterday"
    if (/^(昨日|yesterday)$/i.test(text)) {
      today.setDate(today.getDate() - 1);
      return today.getTime();
    }

    // Headings within the last week name only the weekday.
    const jaDay = text.match(/^([日月火水木金土])曜日?$/);
    const weekday = jaDay ? '日月火水木金土'.indexOf(jaDay[1])
      : ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'].indexOf(text.toLowerCase());
    if (weekday >= 0) {
      today.setDate(today.getDate() - ((today.getDay() - weekday + 7) % 7 || 7));
      return today.getTime();
    }

    function sectionDate(yearText, month, day) {
      let year = yearText ? Number(yearText) : now.getFullYear();
      if (!yearText && new Date(year, month, day) > now) year--;
      const date = new Date(year, month, day);
      // Date rolls invalid days into the next month.
      if (date.getFullYear() !== year || date.getMonth() !== month || date.getDate() !== day) return null;
      return date.getTime();
    }

    const ja = text.match(/^(?:(\d{4})年\s*)?(\d{1,2})月\s*(\d{1,2})日(?:\s*[（(][日月火水木金土](?:曜日)?[）)])?$/);
    if (ja) return sectionDate(ja[1], Number(ja[2]) - 1, Number(ja[3]));

    // Apr 14, 2024 / April 14 / 14 April 2024
    const en = text.match(/^([a-z]+)\.?\s+(\d{1,2})(?:,?\s+(\d{4}))?$/i);
    const dayFirst = text.match(/^(\d{1,2})\s+([a-z]+)\.?(?:,?\s+(\d{4}))?$/i);
    if (!en && !dayFirst) return null;
    const name = (en ? en[1] : dayFirst[2]).toLowerCase();
    const months = ['january', 'february', 'march', 'april', 'may', 'june',
      'july', 'august', 'september', 'october', 'november', 'december'];
    const month = months.findIndex(m => name === m || name === m.slice(0, 3) || (m === 'september' && name === 'sept'));
    if (month < 0) return null;
    return sectionDate((en || dayFirst)[3], month, Number(en ? en[2] : dayFirst[1]));
  }

  function getHistoryVideoLink(card) {
    return card.querySelector('a[href*="watch"], a[href*="/watch?v="]');
  }

  // Check if a history card's video was watched to the configured percentage
  function isHistoryCardCompleted(card) {
    let hasNumericProgress = false;
    for (const selector of [SELECTORS.seekbar, SELECTORS.progressBarNew]) {
      const width = card.querySelector(selector)?.style?.width;
      const percent = parseFloat(width);
      if (!Number.isFinite(percent)) continue;
      hasNumericProgress = true;
      if (/^(?:\d+(?:\.\d+)?|\.\d+)%$/.test(width) && percent <= 100 && percent >= WATCHED_THRESHOLD) return true;
    }
    // Older cards can supply only the overlay, without a numeric measurement.
    return !hasNumericProgress && !!card.querySelector(SELECTORS.resumeOverlay);
  }

  async function scrapeHistoryPage(options = {}) {
    // During a harvest, let its tick own the scan, including any observer
    // callbacks already scheduled before the user pressed Start.
    const seen = harvest.seen;
    const canRecord = () => options.manualHarvest === true
      ? harvest.running && harvest.seen === seen
      : !harvest.seen && (enabled || recordWhileOff);
    if (!canRecord()) return { added: 0, scanned: 0 };
    const page = capturePageState();
    if (!isPageStateCurrent(page) || !isHistoryPage()) return { added: 0, scanned: 0 };
    const { removeProcessed = false } = options;
    const suppressed = id => !options.manualHarvest && page.ignoreProgress?.(id);
    const cards = document.querySelectorAll(HISTORY_CARD_SELECTOR);
    console.log(`[YT-Watched-Hider] History scrape: found ${cards.length} cards`);

    const examined = new Map();
    let yielded = false;
    let completedThisPass = [], exhaustedThisPass = [];
    const current = (card, videoId) => {
      if (!isPageStateCurrent(page) || !isHistoryPage() || !card.isConnected) return false;
      if (!yielded) return true;
      const link = getHistoryVideoLink(card);
      return (link ? getVideoIdFromHref(link.href) || '' : '') === videoId;
    };
    const candidates = []; // { card, videoId } — confirmed >=95%, awaiting DB check
    let newlySeen = 0; // cards examined for the first time this pass (harvest stall detection)

    for (const card of cards) {
      const link = getHistoryVideoLink(card);
      const videoId = link ? getVideoIdFromHref(link.href) || '' : '';
      if (card.dataset.historyVideoId && card.dataset.historyVideoId !== videoId) {
        delete card.dataset.historyState;
        delete card.dataset.historyRetries;
        if (card.dataset.watchedHidden === 'true' && card.dataset.shortsHidden !== 'true' && card.dataset.movieHidden !== 'true') card.style.display = '';
        delete card.dataset.watchedHidden;
        delete card.dataset.watchedDimmed;
        delete card.dataset.watchedVideoId;
      }
      card.dataset.historyVideoId = videoId;
      examined.set(card, videoId);
      const state = card.dataset.historyState;
      // A card processed before Start is still new to this run. Count
      // retries only once, and count a recycled card again when its ID changes.
      if (seen ? seen.get(card) !== videoId : !state) {
        newlySeen++;
        seen?.set(card, videoId);
      }
      // COMPLETED: resolved, nothing left to do. EXHAUSTED (§8.5 🟡1): gave up
      // after HISTORY_RETRY_LIMIT retries — never implies watched, just stops
      // re-examining a card that has had ample chances to resolve.
      if (state === HISTORY_STATE.COMPLETED) completedThisPass.push(card);
      if (state === HISTORY_STATE.EXHAUSTED) exhaustedThisPass.push(card);
      if (state === HISTORY_STATE.COMPLETED || state === HISTORY_STATE.EXHAUSTED) continue;

      if (!link) {
        // Link not rendered yet — leave UNKNOWN so a later pass re-checks it,
        // instead of writing the card off permanently.
        card.dataset.historyState = HISTORY_STATE.UNKNOWN;
        continue;
      }

      if (!videoId) {
        card.dataset.historyState = HISTORY_STATE.UNKNOWN;
        continue;
      }

      // Skip partially watched videos — only register >= 95% progress. A false
      // here can mean "genuinely watched <95%" OR "progress bar hasn't drawn
      // yet"; either way we don't yet have grounds to call it completed, so it
      // stays retriable rather than being written off after one look.
      if (suppressed(videoId)) continue;
      if (!isHistoryCardCompleted(card)) {
        card.dataset.historyState = HISTORY_STATE.PARTIAL;
        // Rows can load after processPage has run; one already recorded still has to be hidden.
        if (enabled && !removeProcessed && watchedPositive.has(videoId) && !isPlaylistCard(card)) hideCard(card, videoId);
        continue;
      }

      // A recycled card can describe another video by the time the DB responds.
      const sectionDate = getHistorySectionDate(card) ?? 0;
      candidates.push({ card, videoId, record: { videoId, title: getHistoryTitle(card),
        channel: getHistoryChannel(card) || '', watchedAt: sectionDate,
        firstWatchedAt: sectionDate, playCount: 0, source: 'history',
        durationSec: getDurationFromCard(card) } });
    }
    console.log(`[YT-Watched-Hider] Candidates: ${candidates.length}`);

    let added = 0;

    if (candidates.length > 0) {
      const videoIds = candidates.map(c => c.videoId);
      let existing = null;
      try {
        yielded = true;
        existing = await DBClient.checkMultiple(videoIds);
      } catch (e) {
        if (e.contextInvalidated || !isPageStateCurrent(page)) return { added: 0, scanned: newlySeen };
        console.error('[YT-Watched-Hider] History checkMultiple failed:', e);
        // Confirmation-unable — do not mark completed, retry these next pass.
        for (const { card, videoId } of candidates) {
          if (current(card, videoId)) card.dataset.historyState = HISTORY_STATE.FAILED;
        }
      }

      if (!canRecord() || !isPageStateCurrent(page)) return { added: 0, scanned: newlySeen };
      if (existing) {
        const newEntries = []; // { card, videoId, record }
        const showWatched = (card, videoId) => {
          if (enabled && !removeProcessed && !isPlaylistCard(card)) hideCard(card, videoId);
        };
        for (const { card, videoId, record } of candidates) {
          if (!current(card, videoId) || suppressed(videoId)) continue;
          // A reused row can show the previous video's progress for a moment.
          if (!isHistoryCardCompleted(card)) {
            card.dataset.historyState = HISTORY_STATE.PARTIAL;
            continue;
          }
          if (existing[videoId]) {
            rememberWatched(videoId);
            showWatched(card, videoId);
            card.dataset.historyState = HISTORY_STATE.COMPLETED;
            completedThisPass.push(card);
            continue;
          }

          newEntries.push({ card, videoId, record });
        }

        if (newEntries.length > 0) {
          try {
            const result = await DBClient.importData(newEntries.map((e) => e.record));
            for (const { card, videoId } of newEntries) {
              if (suppressed(videoId)) continue;
              rememberWatched(videoId);
              if (!current(card, videoId)) continue;
              showWatched(card, videoId);
              card.dataset.historyState = HISTORY_STATE.COMPLETED;
              completedThisPass.push(card);
            }
            added = result?.count ?? 0;
            if (added && isPageStateCurrent(page)) showImportToast(added);
            console.log(`[YT-Watched-Hider] Imported ${added} new videos from history`);
          } catch (e) {
            if (e.contextInvalidated || !isPageStateCurrent(page)) return { added: 0, scanned: newlySeen };
            console.error('[YT-Watched-Hider] History batch import failed:', e);
            // Import unconfirmed — leave retriable rather than assuming completed.
            for (const { card, videoId } of newEntries) {
              if (current(card, videoId)) card.dataset.historyState = HISTORY_STATE.FAILED;
            }
          }
        }
      }
    }

    // §8.5 (🟡1, reviewer): bound the DOM by retiring cards that have been
    // examined HISTORY_RETRY_LIMIT times without becoming COMPLETED. Only
    // cards actually touched this pass (state set above, or left over as
    // FAILED from a prior DB error) are counted — COMPLETED/EXHAUSTED cards
    // were already skipped by the `continue` above and are untouched here.

    for (const card of cards) {
      if (!current(card, examined.get(card))) continue;
      const state = card.dataset.historyState;
      if (state === HISTORY_STATE.COMPLETED || state === HISTORY_STATE.EXHAUSTED) continue;
      if (!state) continue; // not examined at all this pass (defensive; shouldn't happen)

      const outcome = computeHistoryRetryOutcome(card.dataset.historyRetries);
      if (outcome.exhausted) {
        card.dataset.historyState = HISTORY_STATE.EXHAUSTED;
        delete card.dataset.historyRetries;
        exhaustedThisPass.push(card);
      } else {
        card.dataset.historyRetries = String(outcome.retries);
      }
    }

    // Prune cards that reached a terminal state this pass: COMPLETED (resolved
    // watched) or EXHAUSTED (gave up after HISTORY_RETRY_LIMIT retries, §8.5
    // 🟡1 DOM-boundedness fix). Anything still UNKNOWN/PARTIAL/FAILED stays in
    // the DOM so the next scrapeHistoryPage() call (mutation observer /
    // harvest tick / SPA nav) can re-examine it.
    // Include terminal cards resolved by observer passes before harvest began.
    if (removeProcessed) {
      completedThisPass = completedThisPass.filter(card => current(card, examined.get(card)));
      exhaustedThisPass = exhaustedThisPass.filter(card => current(card, examined.get(card)));
      for (const card of completedThisPass) card.remove();
      for (const card of exhaustedThisPass) card.remove();
    }

    return { added, scanned: newlySeen };
  }

  // ---- History Harvest ----

  function injectHarvestStyle() {
    if (harvest.styleEl) return;
    const s = document.createElement('style');
    s.id = '__yt_watched_hider_harvest_style';
    // Hide thumbnail images but keep the red progress bar (used for 95% detection)
    s.textContent = `
      ytd-browse[page-subtype="history"] ytd-thumbnail img,
      ytd-browse[page-subtype="history"] yt-image img,
      ytd-browse[page-subtype="history"] img.yt-core-image,
      ytd-browse[page-subtype="history"] yt-lockup-view-model img { visibility: hidden !important; }
    `;
    document.head.appendChild(s);
    harvest.styleEl = s;
  }

  function removeHarvestStyle() {
    if (harvest.styleEl) { harvest.styleEl.remove(); harvest.styleEl = null; }
  }

  function renderHarvestStatus() {
    if (!harvest.ui) return;
    const btn = harvest.ui.querySelector('.yt-hv-btn');
    const stat = harvest.ui.querySelector('.yt-hv-stat');
    const dot = harvest.ui.querySelector('.yt-hv-dot');
    const banner = harvest.ui.querySelector('.yt-hv-banner');
    btn.textContent = harvest.running ? contentMessage('content_harvestStop', '■ 停止') : contentMessage('content_harvestStart', '▶ 取り込み開始');
    btn.style.background = harvest.running ? '#d32f2f' : '#1a73e8';
    dot.style.background = harvest.running ? '#ff5252' : '#666';
    dot.style.animation = harvest.running ? 'ythvPulse 1s infinite' : 'none';

    if (harvest.running) {
      const streakHint = harvest.noNewStreak > 0 ? contentMessage('content_harvestIdleHint', ` · 新着なし ${harvest.noNewStreak}/6`, [harvest.noNewStreak]) : '';
      stat.textContent = contentMessage('content_harvestRunning', `取り込み中 · +${harvest.added}件 / ${harvest.scanned}件確認${streakHint}`, [harvest.added, harvest.scanned, streakHint]);
      banner.style.display = 'none';
    } else if (harvest.scanned > 0) {
      stat.textContent = contentMessage('content_harvestCounts', `+${harvest.added} / ${harvest.scanned}`, [harvest.added, harvest.scanned]);
      banner.textContent = harvest.endReason === 'auto'
        ? contentMessage('content_harvestDone', `✅ 完了（履歴末尾） 取込 +${harvest.added} / 走査 ${harvest.scanned}`, [harvest.added, harvest.scanned])
        : contentMessage('content_harvestStopped', `⏸ 停止 取込 +${harvest.added} / 走査 ${harvest.scanned}`, [harvest.added, harvest.scanned]);
      banner.style.background = harvest.endReason === 'auto' ? '#2e7d32' : '#616161';
      banner.style.display = 'block';
    } else {
      stat.textContent = contentMessage('content_harvestIdle', '待機中');
      banner.style.display = 'none';
    }
  }

  function ensureHarvestUI() {
    if (harvest.ui || !isHistoryPage() || !harvestMode) return;
    if (!document.getElementById('__yt_watched_hider_harvest_anim')) {
      const anim = document.createElement('style');
      anim.id = '__yt_watched_hider_harvest_anim';
      anim.textContent = '@keyframes ythvPulse { 0%,100% { opacity:1; } 50% { opacity:0.3; } }';
      document.head.appendChild(anim);
    }
    const wrap = document.createElement('div');
    wrap.id = '__yt_watched_hider_harvest';
    wrap.style.cssText = 'position:fixed;bottom:16px;right:16px;z-index:9999;background:#212121;color:#fff;padding:10px 12px;border-radius:8px;box-shadow:0 4px 12px rgba(0,0,0,0.4);font:12px/1.4 Roboto,sans-serif;display:flex;flex-direction:column;gap:6px;min-width:220px;';
    wrap.innerHTML = `
      <div style="font-weight:600;display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <span style="display:flex;align-items:center;gap:6px;">
          <span class="yt-hv-dot" style="width:8px;height:8px;border-radius:50%;background:#666;display:inline-block;"></span>
          <span class="yt-hv-title"></span>
        </span>
        <span class="yt-hv-stat" style="font-weight:400;opacity:0.85;"></span>
      </div>
      <button class="yt-hv-btn" style="background:#1a73e8;color:#fff;border:0;padding:6px 10px;border-radius:4px;cursor:pointer;font-size:12px;"></button>
      <div class="yt-hv-banner" style="display:none;padding:6px 8px;border-radius:4px;font-size:11px;font-weight:600;text-align:center;"></div>
      <div class="yt-hv-help" style="font-size:10px;opacity:0.6;"></div>
    `;
    wrap.querySelector('.yt-hv-title').textContent = contentMessage('content_harvestTitle', '履歴の取り込み');
    wrap.querySelector('.yt-hv-help').textContent = contentMessage('content_harvestHelp', 'サムネ非表示＋自動スクロール＋DOM間引き');
    document.body.appendChild(wrap);
    harvest.ui = wrap;
    wrap.querySelector('.yt-hv-btn').addEventListener('click', (event) => {
      if (!event.isTrusted) return;
      if (harvest.running) stopHarvest('user'); else startHarvest();
    });
    renderHarvestStatus();
  }

  function removeHarvestUI() {
    stopHarvest();
    if (harvest.ui) { harvest.ui.remove(); harvest.ui = null; }
    removeHarvestStyle();
  }

  function startHarvest() {
    if (contextInvalidated) return;
    if (harvest.running || !isHistoryPage()) return;
    harvest.running = true;
    harvest.seen = new WeakMap();
    harvest.added = 0;
    harvest.scanned = 0;
    harvest.noNewStreak = 0;
    harvest.endReason = null;
    injectHarvestStyle();
    renderHarvestStatus();
    harvestTick();
  }

  function stopHarvest(reason = 'user') {
    if (!harvest.running && !harvest.timer) {
      // Already stopped — only clean up style/UI
      removeHarvestStyle();
      renderHarvestStatus();
      return;
    }
    harvest.running = false;
    harvest.seen = null;
    harvest.endReason = reason;
    if (harvest.timer) { clearTimeout(harvest.timer); harvest.timer = null; }
    removeHarvestStyle();
    renderHarvestStatus();
  }

  async function harvestTick() {
    const page = capturePageState();
    const seen = harvest.seen;
    if (!harvest.running || !isPageStateCurrent(page)) return;

    // Scroll to bottom to trigger YouTube's infinite scroll
    window.scrollTo(0, document.documentElement.scrollHeight);

    // Wait for new cards to render
    await new Promise(r => setTimeout(r, 900));
    if (!harvest.running || harvest.seen !== seen || !isPageStateCurrent(page)) return;

    const { added, scanned } = await scrapeHistoryPage({ removeProcessed: true, manualHarvest: true });
    if (!harvest.running || harvest.seen !== seen || !isPageStateCurrent(page)) return;
    harvest.added += added;
    harvest.scanned += scanned;
    if (scanned === 0) {
      harvest.noNewStreak++;
    } else {
      harvest.noNewStreak = 0;
    }
    renderHarvestStatus();

    // Stop after 6 consecutive empty iterations (~10s of no new content)
    if (harvest.noNewStreak >= 6) {
      console.log('[YT-Watched-Hider] Harvest: no new content, stopping');
      stopHarvest('auto');
      return;
    }

    harvest.timer = setTimeout(harvestTick, 400);
  }

  function isHistoryPage() {
    return location.pathname === '/feed/history';
  }

  // Observe DOM mutations for dynamically loaded content
  const SHORTS_SHELF_SELECTORS = `${SHORTS_SELECTORS.reelShelf}, ${SHORTS_SELECTORS.richShelf}`;

  const RELEVANT_ADDED_SELECTORS = [ALL_CARD_SELECTORS, HISTORY_CARD_SELECTOR,
    SHORTS_SHELF_SELECTORS, 'ytd-playlist-video-renderer'].join(', ');

  let searchWatchLaterRefreshTimer = null;

  function scheduleSearchBulkRefresh() {
    if (location.pathname !== '/results' || contextInvalidated || pageDisposed || pageNavigating ||
        searchWatchLaterRefreshTimer !== null) return;
    searchWatchLaterRefreshTimer = setTimeout(() => {
      searchWatchLaterRefreshTimer = null;
      if (location.pathname !== '/results') return;
      ensureQueueAllButton();
      ensureWatchLaterButton();
    }, 100);
  }

  observer = new MutationObserver((mutations) => {
    if (contextInvalidated) return;
    if (isHistoryPage() && !historyHideToggle?.isConnected) syncHistoryHideToggle();
    if (watchHistoryLineEnabled && (location.pathname === '/watch' || watchHistoryRead)) updateWatchHistoryLine();
    if (watchLaterBadgeEnabled && watchLaterBadgeIds.size && isWatchLaterBadgePage() && mutations.some(mutation => {
      const cards = HOME_WATCH_LATER_CARD_SELECTOR + ', ' + SEARCH_WATCH_LATER_CARD_SELECTOR + ', ' +
        RELATED_WATCH_LATER_CARD_SELECTOR + ', ' + PLAYLIST_ROW_SELECTOR;
      if (mutation.type === 'attributes') return !!mutation.target.closest?.(cards);
      const selector = cards + ', ' + SELECTORS.videoLink;
      return [...mutation.addedNodes, ...mutation.removedNodes].some(node =>
        node.matches?.(selector) || node.querySelector?.(selector));
    })) renderWatchLaterBadges();
    if (location.pathname === '/results' && mutations.some(isSearchWatchLaterMutation)) {
      scheduleSearchBulkRefresh();
    }
    let hasRelevantChange = false;
    for (const mutation of mutations) {
      // YouTube can fill in a card after insertion or recycle just its link.
      // Inspect changes inside existing cards too, including later records in
      // the same batch, so each newly drawn progress bar gets checked.
      if (mutation.type === 'attributes' && mutation.attributeName === 'href') {
        const card = mutation.target.closest?.(ALL_CARD_SELECTORS);
        if (card && (mutation.target.matches(SELECTORS.videoLink + ', ' + SHORTS_SELECTORS.shortsLink) ||
            card.dataset.watchedVideoId || card.dataset.shortsHidden || card.dataset.movieHidden)) {
          hasRelevantChange = true;
        }
      }
      if (mutation.type === 'childList') {
        const card = mutation.target?.closest?.(ALL_CARD_SELECTORS);
        if (card) {
          const selector = [SELECTORS.videoLink, SHORTS_SELECTORS.shortsLink, SELECTORS.seekbar,
            SELECTORS.progressBarNew, SELECTORS.resumeOverlay].join(', ');
          const relevant = node => node.matches?.(selector) || node.querySelector?.(selector);
          if (Array.prototype.some.call(mutation.addedNodes, relevant) ||
              Array.prototype.some.call(mutation.removedNodes, relevant)) {
            if (card.dataset.watchedCheckedId && !watchedPositive.has(card.dataset.watchedCheckedId)) {
              delete card.dataset.watchedCheckedId;
            }
            hasRelevantChange = true;
          }
        }
      }
      if (hasRelevantChange) continue;
      // Playlist counts/links can change in place without inserting another card.
      if (watchedDisplaySettings.hideCompletedPlaylists === true && location.pathname === '/feed/playlists' &&
          (mutation.type === 'characterData' || mutation.type === 'attributes')) {
        const target = mutation.target.nodeType === Node.ELEMENT_NODE ? mutation.target : mutation.target.parentElement;
        const card = target?.closest?.(ALL_CARD_SELECTORS);
        if (card && isPlaylistCard(card)) { hasRelevantChange = true; continue; }
      }
      for (const node of mutation.addedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE) {
          if (node.matches?.(RELEVANT_ADDED_SELECTORS) || node.querySelector?.(RELEVANT_ADDED_SELECTORS)) {
            hasRelevantChange = true;
            break;
          }
        }
      }
    }

    if (hasRelevantChange) {
      clearTimeout(observer._debounceTimer);
      if (isHistoryPage()) {
        observer._debounceTimer = setTimeout(scrapeHistoryPage, 300);
      } else if (enabled) {
        observer._debounceTimer = setTimeout(() => { processPage(); ensureQueueAllButton(); ensureWatchLaterButton(); }, 300);
      } else if (hideShorts || hideMovies) {
        // Even if main hiding is off, still hide Shorts/Movies if those settings are on
        observer._debounceTimer = setTimeout(() => { hideShortsCards(); hideMovieCards(); ensureQueueAllButton(); ensureWatchLaterButton(); }, 300);
      } else {
        observer._debounceTimer = setTimeout(() => { ensureQueueAllButton(); ensureWatchLaterButton(); }, 300);
      }
    }
  });

  refreshContentObservation();

  // Listen for YouTube SPA navigation
  function onNavigateStart() {
    invalidatePageState(true);
    clearWatchLaterBadges();
    clearWatchHistoryLine();
    clearTimeout(videoRetryTimer);
    videoRetryTimer = null;
    resetPlaylistAllWatched(true);
    cancelBulkOperations();
    if (harvest.running) stopHarvest('navigation');
  }

  function onNavigateFinish() {
    if (contextInvalidated) return;
    refreshContentObservation();
    invalidatePageState();
    clearWatchLaterBadges();
    refreshWatchLaterBadges();
    syncHistoryHideToggle();
    clearWatchHistoryLine();
    updateWatchHistoryLine();
    clearTimeout(videoRetryTimer);
    videoRetryTimer = null;
    cancelBulkOperations();
    resetPlaylistAllWatched(true);
    attachVideoEndedListener();
    settledHref = location.href;
    if (location.pathname === '/watch') {
      startRecoPolling();
    } else {
      stopRecoPolling();
    }
    ensureQueueAllButton();
    ensureWatchLaterButton();
    // Page display preferences also apply to recycled Shorts/Movie cards.
    showAllShorts();
    showAllMovies();
    // Reset flags on navigation (sidebar content changes)
    for (const card of document.querySelectorAll('[data-watched-hidden="true"], [data-watched-dimmed="true"]')) {
      if (card.dataset.watchedHidden === 'true' && card.dataset.shortsHidden !== 'true' && card.dataset.movieHidden !== 'true') card.style.display = '';
      delete card.dataset.watchedHidden;
      delete card.dataset.watchedDimmed;
      delete card.dataset.watchedVideoId;
    }
    for (const card of document.querySelectorAll('[data-watched-checked-id]')) {
      delete card.dataset.watchedCheckedId;
    }
    hideShortsCards();
    hideMovieCards();
    setTimeout(ensureQueueAllButton, 600);
    setTimeout(ensureWatchLaterButton, 600);
    if (isHistoryPage()) {
      setTimeout(scrapeHistoryPage, 500);
      if (harvestMode) setTimeout(ensureHarvestUI, 300);
    } else {
      removeHarvestUI();
    }
    // On history too: rows kept from the last visit lost their hidden marks above.
    if (enabled) setTimeout(processPage, 500);
  }

  document.addEventListener('yt-navigate-start', onNavigateStart);
  document.addEventListener('yt-navigate-finish', onNavigateFinish);
  document.addEventListener('playing', onVideoPlaying, true);
  document.addEventListener('loadstart', onVideoLoadStart, true);

  // Bulk buttons skip work in hidden tabs, and channel/playlist pages have no
  // polling, so catch up as soon as the tab is shown.
  function onBulkButtonsVisibilityChange() {
    if (contextInvalidated || document.hidden) return;
    refreshWatchLaterBadges();
    ensureQueueAllButton();
    ensureWatchLaterButton();
  }
  document.addEventListener('visibilitychange', onBulkButtonsVisibilityChange);

  // Recommendation check: polls for video cards across the entire page.
  // Covers both normal sidebar (#secondary) AND theater mode (below player).
  // YouTube often reuses card DOM elements, changing href/content without
  // creating new nodes — MutationObserver misses this, so we poll.
  let recoInterval = null;
  let recoChecking = false;

  // Get the videoId from a card's link, returns null if not found
  function getCardVideoId(card) {
    const link = card.querySelector(SELECTORS.videoLink);
    return link ? getVideoIdFromHref(link.href) : null;
  }

  async function checkRecommendations() {
    const page = capturePageState();
    if (!isPageStateCurrent(page)) return;
    if (!enabled || location.pathname !== '/watch') return;
    if (document.hidden) return; // skip while tab is not visible
    if (recoChecking) return; // prevent overlap
    recoChecking = true;

    try {
      // Search entire document — covers sidebar, below-player (theater), end screen
      const cards = document.querySelectorAll(ALL_CARD_SELECTORS);
      hideShortsCards(cards);
      hideMovieCards(cards);
      if (cards.length === 0) return;

      const unchecked = [];
      const currentVid = getCurrentVideoId();

      for (const card of cards) {
        if (isPlaylistCard(card)) {
          applyPlaylistCardDisplay(card);
          continue;
        }

        const videoId = getCardVideoId(card);

        // Detect recycled DOM: if the card was hidden/checked for a DIFFERENT video,
        // reset it because YouTube reused this DOM element for new content
        if (card.dataset.watchedHidden === 'true' || card.dataset.watchedDimmed === 'true') {
          if (card.dataset.watchedVideoId === videoId) continue; // still same video, stay hidden
          // DOM recycled — un-hide and re-check
          if (card.dataset.watchedHidden === 'true' && card.dataset.shortsHidden !== 'true' && card.dataset.movieHidden !== 'true') card.style.display = '';
          delete card.dataset.watchedHidden;
          delete card.dataset.watchedDimmed;
          delete card.dataset.watchedVideoId;
        }

        if (card.dataset.watchedCheckedId) {
          if (card.dataset.watchedCheckedId === videoId) continue; // already checked this exact video
          delete card.dataset.watchedCheckedId;
        }
        if (!videoId || videoId === currentVid) continue;
        // Check YouTube seekbar first (hide immediately, no DB lookup needed)
        if (hasYouTubeSeekbar(card) && !page.ignoreProgress?.(videoId)) {
          const title = getTitleFromCard(card);
          const channel = getChannelFromCard(card);
          const durationSec = getDurationFromCard(card);
          recordSeekbarWatched(card, videoId, title, channel, durationSec);
          // If we couldn't extract title or channel from the card (some
          // layout variants expose neither), schedule an oEmbed backfill
          // so the entry doesn't stay blank forever.
          if (!title || !channel) {
            try {
              sendRuntimeMessage({
                type: 'FIX_CHANNELS',
                videoIds: [videoId],
                force: false
              }, () => { /* ignore */ });
            } catch (_e) { /* ignore */ }
          }
          continue;
        }

        // Check positive/full/recent cache (fast path, no DB access)
        const cached = getCachedWatchedState(videoId);
        if (cached === true) {
          hideCard(card, videoId);
          continue;
        }
        if (cached === false) {
          card.dataset.watchedCheckedId = videoId;
          continue;
        }

        unchecked.push({ card, videoId });
      }

      if (unchecked.length === 0) return;

      const ids = unchecked.map(c => c.videoId);
      const results = await lookupWatchedForIds(ids);
      if (!isPageStateCurrent(page)) return;
      for (const { card, videoId } of unchecked) {
        if (!isCardPageCurrent(card, videoId, page)) continue;
        const isWatched = results[videoId];
        if (isWatched === true) {
          if (!enabled) continue;
          rememberWatched(videoId);
          hideCard(card, videoId);
        } else if (isWatched === false) {
          rememberNotWatched(videoId);
          // A late progress bar still needs processing on the next pass.
          if (!hasYouTubeSeekbar(card)) card.dataset.watchedCheckedId = videoId;
        }
        // isWatched === undefined (§8.3 H1): indeterminate (DB lookup failed) —
        // leave untouched so it's retried on the next recommendation poll
        // instead of being cached as a false "not watched".
      }
    } catch (e) {
      // DB error, will retry on next poll
    } finally {
      recoChecking = false;
    }
  }

  // Shared selector for related video cards on watch pages (Queue All / Watch Later)
  const RELATED_CARD_SELECTORS =
    '#related ytd-compact-video-renderer, ' +
    '#related yt-lockup-view-model, ' +
    'ytd-watch-next-secondary-results-renderer ytd-compact-video-renderer, ' +
    'ytd-watch-next-secondary-results-renderer yt-lockup-view-model';
  const CHANNEL_GRID_CARD_SELECTOR = 'ytd-rich-grid-renderer ytd-rich-item-renderer';
  const BULK_LARGE_COUNT_THRESHOLD = 50;

  function isChannelVideosPath() {
    const path = location.pathname.replace(/\/+$/, '');
    return /^\/(@[^/]+|channel\/[^/]+|c\/[^/]+|user\/[^/]+)\/videos$/.test(path);
  }

  function isChannelVideosPage() {
    return isChannelVideosPath() && !!document.querySelector('ytd-rich-grid-renderer');
  }

  function getBulkPageContext({ includeSearch = false } = {}) {
    if (includeSearch && location.pathname === '/results') return 'search';
    if (location.pathname === '/watch') return 'watch';
    if (isChannelVideosPage()) return 'channel';
    if (location.pathname === '/playlist' && getCurrentPlaylistId()) return 'playlist';
    return null;
  }

  function getCurrentPlaylistId() {
    try {
      return new URLSearchParams(location.search).get('list') || '';
    } catch (_) {
      return '';
    }
  }

  // ===== Playlist page (unwatched only) =====
  // 一括ボタン用の判定は、行を隠す設定とは独立して data 属性へ持たせる。
  // 判定不能は未再生に数えない（DBエラーを未再生と取り違えない）。
  // 旧デザインは ytd-playlist-video-renderer、新デザインは一覧の yt-lockup-view-model（2026-09-27 実測）
  const PLAYLIST_ROW_SELECTOR =
    'ytd-playlist-video-list-renderer ytd-playlist-video-renderer, ' +
    'ytd-browse yt-item-section-renderer yt-lockup-view-model';
  let playlistRefreshRunning = null;
  let playlistRefreshQueued = false;

  function getPlaylistRowVideoId(card) {
    const link = card.querySelector(SELECTORS.videoLink);
    return link ? getVideoIdFromHref(link.href) : null;
  }

  function markPlaylistRow(card, videoId, watched) {
    card.dataset.playlistWatchedId = videoId;
    card.dataset.playlistWatched = watched ? 'true' : 'false';
  }

  async function refreshPlaylistWatchedState({ fresh = false } = {}) {
    if (playlistRefreshRunning && !fresh) {
      playlistRefreshQueued = true;
      return;
    }
    // Finish any background refresh before taking the click's own snapshot.
    while (playlistRefreshRunning) await playlistRefreshRunning;
    // Only rows actually confirmed in this pass are eligible for the action.
    const confirmed = fresh ? new Map() : null;
    let finishRefresh;
    playlistRefreshRunning = new Promise(resolve => { finishRefresh = resolve; });
    try {
      const pending = new Map();
      for (const card of document.querySelectorAll(PLAYLIST_ROW_SELECTOR)) {
        const videoId = getPlaylistRowVideoId(card);
        if (!videoId) continue;
        if (hasYouTubeSeekbar(card)) {
          markPlaylistRow(card, videoId, true);
          continue;
        }
        if (fresh || card.dataset.playlistWatchedId !== videoId) {
          delete card.dataset.playlistWatched;
          delete card.dataset.playlistWatchedId;
        }
        if (!pending.has(videoId)) pending.set(videoId, []);
        pending.get(videoId).push(card);
      }
      if (pending.size > 0) {
        const results = await lookupWatchedForIds(Array.from(pending.keys()), { fresh });
        for (const [videoId, cards] of pending) {
          const watched = results[videoId];
          for (const card of cards) {
            if (getPlaylistRowVideoId(card) !== videoId) continue;
            if (watched === true || watched === false) {
              markPlaylistRow(card, videoId, watched);
              if (watched === false) confirmed?.set(card, videoId);
            } else {
              // An older negative must not make an unconfirmed row a bulk target.
              delete card.dataset.playlistWatched;
              delete card.dataset.playlistWatchedId;
            }
          }
        }
      }
    } catch (e) {
      if (!e || !e.contextInvalidated) console.warn('[YT-Watched-Hider] playlist watched check error:', e);
    } finally {
      playlistRefreshRunning = null;
      finishRefresh();
    }
    updateQueueButtonLabel();
    updateWatchLaterButtonLabel();
    if (playlistRefreshQueued) {
      playlistRefreshQueued = false;
      refreshPlaylistWatchedState();
    }
    return confirmed;
  }

  function findPlaylistUnwatchedCards() {
    const out = [];
    for (const card of document.querySelectorAll(PLAYLIST_ROW_SELECTOR)) {
      if (card.offsetParent === null) continue;
      if (card.dataset.playlistWatched !== 'false') continue;
      const videoId = getPlaylistRowVideoId(card);
      if (!videoId || card.dataset.playlistWatchedId !== videoId) continue;
      // 行の描画後に進捗バーが付くことがあるので、数える瞬間にも見直す
      if (hasYouTubeSeekbar(card)) continue;
      if (card.querySelector('a[href*="/shorts/"]')) continue;
      if (hasLiveBadge(card)) continue;
      out.push(card);
    }
    return out;
  }

  // The buttons stay above the list even when its first rows, or all of them, are
  // hidden. Checking the parent still skips lists on pages YouTube keeps in the background.
  function findPlaylistBulkAnchor() {
    for (const el of document.querySelectorAll(PLAYLIST_ROW_SELECTOR)) {
      if (el.offsetParent !== null || (el.parentElement && el.parentElement.offsetParent !== null)) return el;
    }
    return null;
  }

  function placePlaylistHideToggle(bar) {
    if (!playlistHideToggle) {
      playlistHideToggle = document.createElement('button');
      playlistHideToggle.id = 'yt-watched-hider-playlist-hide';
      playlistHideToggle.type = 'button';
      playlistHideToggle.setAttribute('role', 'switch');
      playlistHideToggle.setAttribute('aria-label', contentMessage('content_playlistHide', '視聴済みを隠す'));
      playlistHideToggle.title = contentMessage('content_playlistHideHelp', 'この再生リストだけの設定です。設定ページの「ページ別の非表示」で一覧を見られます。');
      styleActionButton(playlistHideToggle, 'playlist-hide', 'playlist');
      playlistHideToggle.addEventListener('click', onPlaylistHideToggleClick);
    }
    if (bar.lastElementChild !== playlistHideToggle) bar.appendChild(playlistHideToggle);
    syncPlaylistHideToggle();
  }

  function onPlaylistHideToggleClick() {
    const listId = openPlaylistId();
    if (!listId || detectContextInvalidation()) return;
    const hide = !shouldHideOnPlaylist(listId);
    const title = listId === 'WL' ? '' : document.title.replace(/^\(\d+\+?\)\s*/, '').replace(/ - YouTube$/, '');
    // Read first: another tab may have saved a different playlist since this page loaded.
    chrome.storage.local.get({ playlistHide: {} }, (stored) => {
      if (chrome.runtime?.lastError || !stored) return;
      const next = normalizePlaylistHide(stored.playlistHide);
      // Back at the default: drop the entry so the settings list holds only exceptions.
      if (hide === playlistHideDefault(listId)) delete next[listId];
      else next[listId] = { hide, title };
      chrome.storage.local.set({ playlistHide: next }, () => {
        if (chrome.runtime?.lastError) console.warn('[YT-Watched-Hider] Could not save the playlist setting:', chrome.runtime.lastError.message);
      });
    });
  }

  function onPlaylistHideChanged(changes, area) {
    if (area !== 'local' || !changes.playlistHide || pageDisposed) return;
    const before = shouldHideOnPlaylist();
    playlistHide = normalizePlaylistHide(changes.playlistHide.newValue);
    if (location.pathname.replace(/\/+$/, '') !== '/playlist' || shouldHideOnPlaylist() === before) return;
    syncPlaylistHideToggle();
    showAllCards();
    showAllShorts();
    showAllMovies();
    hideShortsCards();
    hideMovieCards();
    if (enabled) processPage();
  }

  function syncHistoryHideToggle() {
    const list = enabled && isHistoryPage() &&
      document.querySelector('ytd-browse[page-subtype="history"] #primary > ytd-section-list-renderer');
    const contents = list && Array.from(list.children).find(child => child.id === 'contents');
    if (!contents) {
      historyHideToggle?.remove();
      historyHideToggle = null;
      return;
    }
    if (!historyHideToggle) {
      historyHideToggle = document.createElement('button');
      historyHideToggle.id = 'yt-watched-hider-history-hide';
      historyHideToggle.type = 'button';
      historyHideToggle.setAttribute('role', 'switch');
      historyHideToggle.title = contentMessage('content_historyHideHelp', '再生履歴だけの設定です。設定ページの「ページ別の非表示」でも切り替えられます。');
      styleActionButton(historyHideToggle, 'history-hide', 'history');
      historyHideToggle.addEventListener('click', onHistoryHideToggleClick);
    }
    if (contents.previousElementSibling !== historyHideToggle) list.insertBefore(historyHideToggle, contents);
    const on = watchedDisplaySettings.hideOnHistory;
    historyHideToggle.setAttribute('aria-checked', String(on));
    setActionButtonLabel(historyHideToggle, 'eye-off', on
      ? contentMessage('content_playlistHideOn', '視聴済みを隠す：オン')
      : contentMessage('content_playlistHideOff', '視聴済みを隠す：オフ'));
  }

  function onHistoryHideToggleClick() {
    if (detectContextInvalidation()) return;
    chrome.storage.local.set({ hideOnHistory: !watchedDisplaySettings.hideOnHistory }, () => {
      if (chrome.runtime?.lastError) console.warn('[YT-Watched-Hider] Could not save the history setting:', chrome.runtime.lastError.message);
    });
  }

  // Applies the switch in every open tab, including the one it was clicked in.
  function onHideOnHistoryChanged(changes, area) {
    if (area !== 'local' || !changes.hideOnHistory || pageDisposed) return;
    watchedDisplaySettings.hideOnHistory = changes.hideOnHistory.newValue === true;
    if (!isHistoryPage()) return;
    syncHistoryHideToggle();
    showAllCards();
    showAllShorts();
    showAllMovies();
    hideShortsCards();
    hideMovieCards();
    if (enabled) processPage();
  }
  if (!contextInvalidated) chrome.storage.onChanged?.addListener(onPlaylistHideChanged);
  if (!contextInvalidated) chrome.storage.onChanged?.addListener(onHideWatchLaterChanged);
  if (!contextInvalidated) chrome.storage.onChanged?.addListener(onHideOnHistoryChanged);

  // aria-label はバッジ要素の中だけを見る。カード全体へ広げると、サムネイルのリンクが
  // 持つ aria-label（動画タイトルそのもの）に当たり、「FINAL LIVE 想い出のパレード」の
  // ような通常動画が丸ごとライブ扱いで一括操作から落ちる（2026-09-09 実測）。
  function hasLiveBadge(card) {
    if (card.querySelector('.badge-style-type-live-now')) return true;

    const badges = card.querySelectorAll('badge-shape, .badge-shape-wiz__text, .yt-badge-shape__text');
    for (const badge of badges) {
      const label = badge.getAttribute ? (badge.getAttribute('aria-label') || '') : '';
      const text = ((badge.textContent || '') + ' ' + label).trim();
      if (/ライブ|live/i.test(text)) return true;
    }
    return false;
  }

  function isChannelBulkActionCard(card) {
    if (card.style.display === 'none') return false;
    if (card.offsetParent === null) return false;
    if (card.dataset.watchedHidden === 'true') return false;
    if (card.dataset.shortsHidden === 'true') return false;
    if (card.dataset.movieHidden === 'true') return false;
    if (isPlaylistCard(card)) return false;
    if (isCardShorts(card)) return false;
    if (hasLiveBadge(card)) return false;

    const link = card.querySelector('a[href*="/watch?v="]');
    if (!link) return false;
    return !!getVideoIdFromHref(link.href);
  }

  function findChannelBulkActionCards() {
    const cards = document.querySelectorAll(CHANNEL_GRID_CARD_SELECTOR);
    const out = [];
    for (const card of cards) {
      if (isChannelBulkActionCard(card)) out.push(card);
    }
    return out;
  }

  function buildBulkConfirmMessage(kind, count, context) {
    if (context === 'playlist') {
      let message = kind === 'queue'
        ? contentMessage('content_queueUnwatchedConfirm', `表示中の行のうち未再生の${count}件をキューに追加します。\nプレイリストの続きは、下へスクロールして読み込むと対象に加わります。\n処理中YouTubeのメニューが順次開閉します。続行しますか？`, [count])
        : contentMessage('content_watchLaterUnwatchedConfirm', `表示中の行のうち未再生の${count}件を「後で見る」に追加します。\nプレイリストの続きは、下へスクロールして読み込むと対象に加わります。\nメニューが順次開閉します。続行しますか？`, [count]);
      if (count > BULK_LARGE_COUNT_THRESHOLD) {
        const minutes = Math.max(1, Math.ceil((count * (kind === 'queue' ? 0.6 : 0.65)) / 60));
        message += contentMessage('content_largeBatchHint', `\n\n件数が多いため、完了まで約${minutes}分以上かかる可能性があります。途中で中止する場合は処理中のボタンをクリックしてください。`, [minutes]);
      }
      return message;
    }
    if (kind === 'queue') {
      if (context === 'watch') {
        return contentMessage('content_queueRelatedConfirm', `${count}件の関連動画をキューに追加します。\n処理中YouTubeのメニューが順次開閉します。続行しますか？`, [count]);
      }
      let message = contentMessage('content_queueVisibleConfirm', `${count}件の表示中動画をキューに追加します。\n処理中YouTubeのメニューが順次開閉します。続行しますか？`, [count]);
      if (count > BULK_LARGE_COUNT_THRESHOLD) {
        const minutes = Math.max(1, Math.ceil((count * 0.6) / 60));
        message += contentMessage('content_largeBatchHint', `\n\n件数が多いため、完了まで約${minutes}分以上かかる可能性があります。途中で中止する場合は処理中のボタンをクリックしてください。`, [minutes]);
      }
      return message;
    }

    if (context === 'watch') {
      return contentMessage('content_watchLaterConfirm', `${count}件の動画を「後で見る」に追加します。\nメニューが順次開閉します。続行しますか？`, [count]);
    }
    let message = contentMessage('content_watchLaterVisibleConfirm', `${count}件の表示中動画を「後で見る」に追加します。\nメニューが順次開閉します。続行しますか？`, [count]);
    if (count > BULK_LARGE_COUNT_THRESHOLD) {
      const minutes = Math.max(1, Math.ceil((count * 0.65) / 60));
      message += contentMessage('content_largeBatchHint', `\n\n件数が多いため、完了まで約${minutes}分以上かかる可能性があります。途中で中止する場合は処理中のボタンをクリックしてください。`, [minutes]);
    }
    return message;
  }

  // ===== Queue All feature =====
  // Adds a button on watch pages to bulk-enqueue all visible related videos.
  // Works by programmatically clicking each card's kebab menu, then "Add to queue".
  let queueAllBtn = null;
  let queueInProgress = false;
  let queueRunGeneration = 0;
  let queueAbort = false;
  let queueBtnObserver = null;
  let queueButtonContext = null;
  let bulkButtonBar = null;

  function cancelBulkOperations() {
    queueRunGeneration++;
    watchLaterRunGeneration++;
    queueAbort = watchLaterAbort = true;
    queueInProgress = watchLaterInProgress = false;
    watchLaterResult = null;
    clearTimeout(searchWatchLaterRefreshTimer);
    searchWatchLaterRefreshTimer = null;
    removeSearchWatchLaterCardButtons();
    if (watchLaterButtonContext === 'search') removeWatchLaterButton();
  }

  function sleep(ms) {
    return new Promise(r => setTimeout(r, ms));
  }

  function removeBulkButtonBarIfEmpty() {
    if (bulkButtonBar && (!bulkButtonBar.isConnected ||
        Array.from(bulkButtonBar.children).every(child => child === playlistHideToggle))) {
      bulkButtonBar.remove();
      bulkButtonBar = null;
      playlistHideToggle = null;
    }
  }

  function removeQueueAllButton() {
    if (queueBtnObserver) { queueBtnObserver.disconnect(); queueBtnObserver = null; }
    if (queueAllBtn) { queueAllBtn.remove(); queueAllBtn = null; }
    queueButtonContext = null;
    watchBulkButtonSnapshot = null;
    removeBulkButtonBarIfEmpty();
  }

  function styleActionButton(button, kind, context) {
    button.className = 'ywh-action ywh-action--' + kind;
    button.dataset.ywhActionContext = context;
  }

  function createActionButtonIcon(name) {
    const paths = {
      filter: 'M22 3H2l8 9.46V19l4 2v-8.54L22 3z',
      'chevrons-down': 'm7 6 5 5 5-5M7 13l5 5 5-5',
      'list-plus': 'M11 12H3m13-6H3m8 12H3m15-9v6m-3-3h6',
      clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm0-16v6l4 2',
      check: 'm20 6-11 11-5-5',
      'eye-off': 'M9.9 4.2A10 10 0 0 1 12 4c7 0 10 8 10 8a18 18 0 0 1-2.2 3.2M14.1 14.1a3 3 0 1 1-4.2-4.2M6.6 6.6A18 18 0 0 0 2 12s3 8 10 8a10 10 0 0 0 5.4-1.6M2 2l20 20',
    };
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'ywh-action__icon');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', paths[name]);
    svg.appendChild(path);
    return svg;
  }

  function setActionButtonLabel(button, icon, label, { state = 'ready', counted = false } = {}) {
    if (button.dataset.ywhActionState !== state) button.dataset.ywhActionState = state;
    if (button.dataset.ywhActionIcon === icon && button.textContent === label) return;
    const text = document.createElement('span');
    text.className = 'ywh-action__label';
    if (counted) {
      label.split(/(\d+(?:\/\d+)?)/).forEach((part, index) => {
        if (!part) return;
        if (index % 2 === 0) {
          text.appendChild(document.createTextNode(part));
        } else {
          const count = document.createElement('span');
          count.className = 'ywh-action__count';
          count.textContent = part;
          text.appendChild(count);
        }
      });
    } else {
      text.textContent = label;
    }
    button.replaceChildren(createActionButtonIcon(icon), text);
    button.dataset.ywhActionIcon = icon;
  }

  function isChipBarHost(el) {
    return !!el && (el.tagName === 'CHIP-BAR-VIEW-MODEL' ||
      el.tagName === 'YTD-FEED-FILTER-CHIP-BAR-RENDERER');
  }

  function ensureChannelBulkButtonBar(anchor) {
    if (!anchor) return null;
    const chipMode = isChipBarHost(anchor);
    if (!bulkButtonBar || !document.body.contains(bulkButtonBar)) {
      bulkButtonBar = document.createElement('div');
      bulkButtonBar.id = 'yt-watched-hider-channel-bulk-bar';
    }
    // チップ行（新しい順/人気の動画/古い順）に置く場合は margin-left:auto で右端寄せ。
    // チップ行が見つからない場合はグリッド先頭カードの前に全幅バーとして挿入。
    bulkButtonBar.style.cssText = chipMode
      ? [
          'display:flex',
          'box-sizing:border-box',
          'gap:8px',
          'align-items:center',
          'flex-wrap:nowrap',
          'margin:0 0 0 auto',
          'padding:0',
          'width:auto',
          'flex:0 0 auto',
          'white-space:nowrap'
        ].join(';') + ';'
      : [
          'display:flex',
          'box-sizing:border-box',
          'gap:8px',
          'align-items:center',
          'flex-wrap:wrap',
          'margin:8px 12px 12px',
          'padding:0',
          'width:auto',
          'max-width:calc(100% - 24px)',
          'grid-column:1 / -1'
        ].join(';') + ';';

    if (chipMode) {
      // チップ行の最後の子として追加（margin-left:auto で右端へ寄る）
      if (bulkButtonBar.parentNode !== anchor || bulkButtonBar !== anchor.lastElementChild) {
        anchor.appendChild(bulkButtonBar);
      }
    } else {
      const parent = anchor.parentNode;
      if (!parent) return null;
      if (bulkButtonBar.parentNode !== parent || bulkButtonBar.nextSibling !== anchor) {
        parent.insertBefore(bulkButtonBar, anchor);
      }
    }
    return bulkButtonBar;
  }

  function insertBulkButton(button, context, anchor, kind) {
    if (context === 'channel' || context === 'playlist') {
      const bar = ensureChannelBulkButtonBar(anchor);
      if (!bar) return false;
      if (kind === 'queue') {
        if (button.parentNode !== bar || button !== bar.firstElementChild) {
          bar.insertBefore(button, bar.firstChild);
        }
      } else if (button.parentNode !== bar || button.previousElementSibling !== queueAllBtn) {
        bar.appendChild(button);
      }
      if (context === 'playlist') {
        placePlaylistHideToggle(bar);
      } else if (playlistHideToggle) {
        playlistHideToggle.remove();
        playlistHideToggle = null;
      }
      return true;
    }

    if (!anchor || !anchor.parentNode) return false;
    anchor.parentNode.insertBefore(button, anchor);
    removeBulkButtonBarIfEmpty();
    return true;
  }

  function findQueueableCards(context = getBulkPageContext(), candidates = null, visibility = null) {
    if (context === 'search') return findWatchLaterableCards(context, candidates);
    if (context === 'channel') return findChannelBulkActionCards();
    if (context === 'playlist') return findPlaylistUnwatchedCards();
    if (context !== 'watch') return [];

    const cards = candidates || document.querySelectorAll(RELATED_CARD_SELECTORS);
    const out = [];
    for (const card of cards) {
      if (card.style.display === 'none') continue;
      // 関連サイドバーの先頭にある chip フィルター用などの 0x0 隠しセクション配下
      // のカードを除外。表示更新では共有した可視判定を使い、クリック時は実測する。
      if (visibility ? !visibility.get(card) : card.offsetParent === null) continue;
      if (card.dataset.watchedHidden === 'true') continue;
      const link = card.querySelector('a[href*="/watch?v="]');
      if (!link) continue;
      // Skip Shorts
      if (card.querySelector('a[href*="/shorts/"]')) continue;
      // Skip Live
      if (hasLiveBadge(card)) continue;
      out.push(card);
    }
    return out;
  }

  // 閉じたメニューの項目は非表示のまま DOM に残る。ミニプレーヤーで再生中の曲のメニューが
  // 先に見つかると、押した行でなく再生中の曲が毎回入る（2026-09-29 実測）。
  function isShownMenuItem(el) {
    return el.getClientRects().length > 0;
  }

  async function seedQueueWithCurrentVideo(expectedVideoId = getCurrentVideoId(), page = capturePageState(), shouldContinue = () => true) {
    const active = () => isPageStateCurrent(page) && getCurrentVideoId() === expectedVideoId && shouldContinue();
    if (!active()) return { ok: false, reason: 'stale-page' };
    // Click the "..." button next to the current video (below the player).
    const moreBtn = document.querySelector(
      'ytd-watch-metadata #button-shape button[aria-label*="その他"], ' +
      'ytd-watch-metadata button[aria-label*="その他の操作"], ' +
      'ytd-menu-renderer.ytd-watch-metadata button[aria-label*="その他"], ' +
      'ytd-watch-metadata button[aria-label*="More actions"]'
    );
    if (!moreBtn) return { ok: false, reason: 'no-more-btn' };
    moreBtn.click();
    await sleep(200);
    if (!active()) return { ok: false, reason: 'cancelled' };

    let queueItem = null;
    for (let i = 0; i < 12; i++) {
      const candidates = document.querySelectorAll(
        'ytd-menu-popup-renderer ytd-menu-service-item-renderer, ' +
        'ytd-menu-popup-renderer tp-yt-paper-item, ' +
        'tp-yt-iron-dropdown ytd-menu-service-item-renderer, ' +
        'yt-list-item-view-model'
      );
      for (const c of candidates) {
        if (!isShownMenuItem(c)) continue;
        const text = (c.textContent || '').trim();
        if (text.includes('キューに追加') || text.toLowerCase().includes('add to queue')) {
          queueItem = c;
          break;
        }
      }
      if (queueItem) break;
      await sleep(80);
      if (!active()) return { ok: false, reason: 'cancelled' };
    }

    if (!queueItem) {
      document.body.click();
      return { ok: false, reason: 'no-queue-item' };
    }
    const clickTarget = queueItem.querySelector('button, [role="menuitem"], .yt-list-item-view-model-wiz__container') || queueItem;
    if (!active()) return { ok: false, reason: 'cancelled' };
    clickTarget.click();
    await sleep(200);
    if (!active()) return { ok: false, reason: 'cancelled' };
    return { ok: true };
  }

  async function queueOneCard(card, expectedVideoId = getCardVideoId(card), page = capturePageState(), shouldContinue = () => true) {
    const active = () => isCardPageCurrent(card, expectedVideoId, page) && shouldContinue();
    if (!active()) return { ok: false, reason: 'stale-card' };
    const kebab = card.querySelector(
      'button[aria-label*="その他の操作"], ' +                 // new UI (yt-lockup-view-model)
      'button[aria-label*="More actions"], ' +                  // English new UI
      'ytd-menu-renderer yt-icon-button button, ' +             // old UI
      'ytd-menu-renderer button, ' +
      'button.yt-spec-button-shape-next[aria-label*="アクション"], ' +
      'button[aria-label*="アクション メニュー"], ' +
      'button[aria-label*="Action menu"]'
    );
    if (!kebab) return { ok: false, reason: 'no-kebab' };

    kebab.click();
    await sleep(180);
    if (!active()) return { ok: false, reason: 'cancelled' };

    // Poll for popup items
    let queueItem = null;
    for (let i = 0; i < 12; i++) {
      const candidates = document.querySelectorAll(
        'ytd-menu-popup-renderer ytd-menu-service-item-renderer, ' +
        'ytd-menu-popup-renderer tp-yt-paper-item, ' +
        'tp-yt-iron-dropdown ytd-menu-service-item-renderer, ' +
        'yt-list-item-view-model, ' +                              // new UI
        'yt-contextual-sheet-layout yt-list-item-view-model'
      );
      for (const c of candidates) {
        if (!isShownMenuItem(c)) continue;
        const text = (c.textContent || '').trim();
        if (text.includes('キューに追加') || text.toLowerCase().includes('add to queue')) {
          queueItem = c;
          break;
        }
      }
      if (queueItem) break;
      await sleep(80);
      if (!active()) return { ok: false, reason: 'cancelled' };
    }

    if (!queueItem) {
      // Close menu
      document.body.click();
      await sleep(100);
      if (!active()) return { ok: false, reason: 'cancelled' };
      return { ok: false, reason: 'no-queue-item' };
    }

    // For new UI, inner clickable is a button/div; click deepest clickable if present
    const clickTarget = queueItem.querySelector('button, [role="menuitem"], .yt-list-item-view-model-wiz__container') || queueItem;
    if (!active()) return { ok: false, reason: 'cancelled' };
    clickTarget.click();
    await sleep(180);
    if (!active()) return { ok: false, reason: 'cancelled' };
    return { ok: true };
  }

  function updateQueueButtonLabel(displayCount = null) {
    if (!queueAllBtn || queueInProgress) return;
    const context = queueButtonContext || getBulkPageContext();
    const count = displayCount ?? findQueueableCards(context).length;
    const label = context === 'playlist'
      ? contentMessage('content_queueUnwatchedLabel', `未再生をキューに追加 ${count}`, [count])
      : contentMessage('content_queueLabel', `キューに追加 ${count}`, [count]);
    setActionButtonLabel(queueAllBtn, 'list-plus', label, { counted: true });
    const disabled = count === 0;
    if (queueAllBtn.disabled !== disabled) queueAllBtn.disabled = disabled;
  }

  async function onQueueAllClick(event) {
    const context = getBulkPageContext({ includeSearch: true });
    if (context === 'search' && (!event?.isTrusted || watchLaterInProgress || searchWatchLaterSingleInProgress)) return;
    if (queueInProgress) {
      queueAbort = true;
      if (queueAllBtn) setActionButtonLabel(queueAllBtn, 'list-plus', contentMessage('content_stopping', '中止中...'), { state: 'stopping' });
      return;
    }
    const page = capturePageState();
    const button = queueAllBtn;
    const generation = ++queueRunGeneration;
    const current = () => isPageStateCurrent(page) && generation === queueRunGeneration &&
      queueAllBtn === button && button?.isConnected;
    if (!current()) return;
    queueInProgress = true;
    queueAbort = false;
    let success = 0, failed = 0, started = false;
    try {
      const confirmed = context === 'playlist' ? await refreshPlaylistWatchedState({ fresh: true }) : null;
      if (!current() || queueAbort) return;
      const cards = findQueueableCards(context).map(card => ({ card, videoId: getCardVideoId(card) }))
        .filter(({ card, videoId }) => !confirmed || confirmed.get(card) === videoId);
      if (cards.length === 0) return;
      if (!confirm(buildBulkConfirmMessage('queue', cards.length, context))) return;
      started = true;

      queueAllBtn.dataset.ywhActionState = 'progress';

      if (context === 'watch') {
        // Seed the queue with the currently playing video first, so related
        // videos get appended AFTER it (otherwise YouTube starts a new queue
        // with the first added video placed above the current one).
        try {
          const label = contentMessage('content_queueCurrent', '現在の動画をキューに追加中...');
          setActionButtonLabel(queueAllBtn, 'list-plus', label, { state: 'progress' });
          await seedQueueWithCurrentVideo(getCurrentVideoId(), page, () => current() && !queueAbort);
          if (!current() || queueAbort) return;
          await sleep(200);
          if (!current() || queueAbort) return;
        } catch (e) {
          console.warn('[YT-Watched-Hider] seed queue error:', e);
        }
      }

      for (let i = 0; i < cards.length; i++) {
        if (queueAbort || !current()) break;
        const { card, videoId } = cards[i];
        if (!isCardPageCurrent(card, videoId, page)) { failed++; continue; }
        if (context === 'search' && !isSearchWatchLaterVisible(card)) continue;
        if (!queueAllBtn) break;
        const label = contentMessage('content_queueProgress', `追加中 ${i + 1}/${cards.length}(クリックで中止)`, [i + 1, cards.length]);
        setActionButtonLabel(queueAllBtn, 'list-plus', label, { state: 'progress', counted: true });
        try {
          const res = await queueOneCard(card, videoId, page, () =>
            current() && !queueAbort && (context !== 'search' || isSearchWatchLaterVisible(card)));
          if (!current()) break;
          if (res.ok) success++; else failed++;
        } catch (e) {
          failed++;
          console.warn('[YT-Watched-Hider] queue error:', e);
        }
        await sleep(120);
      }

    } finally {
      if (generation === queueRunGeneration) {
        queueInProgress = false;
        queueAbort = false;
        if (!started && context === 'playlist' && current()) updateQueueButtonLabel();
        if (started && current()) {
          const label = contentMessage('content_bulkDone', `完了: ${success}件追加${failed ? ` / ${failed}件失敗` : ''}`, [success, failed ? contentMessage('content_bulkFailures', ` / ${failed}件失敗`, [failed]) : '']);
          setActionButtonLabel(queueAllBtn, failed ? 'list-plus' : 'check', label,
            { state: failed ? 'failed' : 'done', counted: true });
          setTimeout(() => { if (current()) updateQueueButtonLabel(); }, 3000);
        }
      }
    }
  }

  function ensureQueueAllButton() {
    if (contextInvalidated || document.hidden) return;
    const context = getBulkPageContext({ includeSearch: true });
    if (!context) {
      removeQueueAllButton();
      return;
    }
    if (context === 'playlist') refreshPlaylistWatchedState();
    if (context === 'search' && pageNavigating) return;
    // Insert right before the first visible related video card to avoid
    // inheriting weird flex/grid sizing from container elements.
    const snapshot = context === 'watch' ? getWatchBulkButtonSnapshot() : null;
    const firstCard = snapshot ? snapshot.anchor : findBulkActionAnchor(context) ||
      (context === 'search' ? getSearchWatchLaterCards()[0] : null);
    if (!firstCard) {
      if (snapshot) updateQueueButtonLabel(snapshot.queueCount);
      else if (context === 'search' && queueButtonContext === 'search') updateQueueButtonLabel(0);
      if (queueButtonContext && queueButtonContext !== context) removeQueueAllButton();
      return;
    }

    // 2つのボタンが並んでいれば順序は正しい。毎回互いを追い越さない。
    const queueAnchor = (context === 'watch' || context === 'search') && watchLaterBtn &&
      watchLaterBtn.parentNode === firstCard.parentNode && watchLaterBtn.nextSibling === firstCard
      ? watchLaterBtn : firstCard;

    if (queueAllBtn && document.body.contains(queueAllBtn)) {
      if (queueButtonContext !== context) {
        styleActionButton(queueAllBtn, 'queue', context);
      }
      // Re-position if parent changed (SPA nav, container swap) or first card moved
      if (context === 'channel' || context === 'playlist' || queueAllBtn.parentNode !== firstCard.parentNode || queueAllBtn.nextSibling !== queueAnchor) {
        insertBulkButton(queueAllBtn, context, queueAnchor, 'queue');
        if (queueBtnObserver) queueBtnObserver.disconnect();
        queueBtnObserver = new MutationObserver(onQueueBtnMutation);
        queueBtnObserver.observe(firstCard.parentNode, { childList: true });
      }
      queueButtonContext = context;
      if (context === 'search') ensureSearchLoadAllButton(queueAllBtn);
      updateQueueButtonLabel(snapshot?.queueCount);
      return;
    }

    // Wrap button in a container with fixed styling to isolate from parent layout
    queueAllBtn = document.createElement('button');
    queueAllBtn.id = 'yt-watched-hider-queue-all';
    styleActionButton(queueAllBtn, 'queue', context);
    queueAllBtn.addEventListener('click', onQueueAllClick);
    insertBulkButton(queueAllBtn, context, queueAnchor, 'queue');
    queueButtonContext = context;
    if (context === 'search') ensureSearchLoadAllButton(queueAllBtn);
    updateQueueButtonLabel(snapshot?.queueCount);

    // Watch for removal: YouTube sometimes replaces the recommendations container,
    // which detaches the button. Re-insert within ~100ms instead of waiting up to 1s.
    if (queueBtnObserver) queueBtnObserver.disconnect();
    queueBtnObserver = new MutationObserver(onQueueBtnMutation);
    queueBtnObserver.observe(firstCard.parentNode, { childList: true });
  }

  function onQueueBtnMutation(mutations) {
    for (const m of mutations) {
      for (const n of m.removedNodes) {
        if (n === queueAllBtn || (n.contains && n.contains(queueAllBtn))) {
          if (queueBtnObserver) { queueBtnObserver.disconnect(); queueBtnObserver = null; }
          setTimeout(ensureQueueAllButton, 100);
          return;
        }
      }
    }
  }

  // ===== Watch Later feature =====
  let watchLaterBtn = null;
  let watchLaterInProgress = false;
  let watchLaterResult = null; // how the last run ended, while the button still says so
  let watchLaterRunGeneration = 0;
  let watchLaterAbort = false;
  let watchLaterBtnObserver = null;
  let watchLaterButtonContext = null;

  function removeWatchLaterButton() {
    if (watchLaterBtnObserver) { watchLaterBtnObserver.disconnect(); watchLaterBtnObserver = null; }
    if (watchLaterBtn) { watchLaterBtn.remove(); watchLaterBtn = null; }
    watchLaterButtonContext = null;
    removeBulkButtonBarIfEmpty();
  }

  const SEARCH_WATCH_LATER_CARD_SELECTOR = 'ytd-video-renderer, yt-lockup-view-model';
  const WATCH_LATER_BADGE_CLASS = 'ywh-watch-later-badge';
  const HOME_WATCH_LATER_CARD_SELECTOR = 'ytd-rich-item-renderer, yt-lockup-view-model';
  const WATCH_LATER_BADGE_HOST = '#meta, .yt-lockup-view-model__metadata, .yt-lockup-view-model-wiz__metadata';
  const WATCH_LATER_BADGE_THUMBNAIL = 'yt-thumbnail-view-model, ytd-thumbnail';
  const WATCH_LATER_BADGE_TEXT_HOST = WATCH_LATER_BADGE_HOST + ', .ytLockupMetadataViewModelTextContainer';
  const WATCH_LATER_FRAME_CLASS = 'ywh-watch-later-frame';
  const watchLaterBadges = new Map();
  let watchLaterBadgeEnabled = false;
  let watchLaterBadgeAccount = null;
  let watchLaterBadgeIds = new Set();
  let watchLaterBadgeRequest = 0;
  let watchLaterBadgePoll = null;
  let watchLaterBadgeRelated = true;
  let hideWatchLaterOnHome = false;
  let hideWatchLaterOnSearch = false;
  // Fixed when Home or a search opens: a video saved during this visit must stay in place
  // so a mistaken click can be undone. It is hidden the next time the page opens.
  let watchLaterPageSnapshot = null;
  const watchLaterSavedThisVisit = new Set();
  let watchLaterHideToggle = null;
  const RELATED_WATCH_LATER_CONTAINER = 'ytd-watch-next-secondary-results-renderer';
  const RELATED_WATCH_LATER_CARD_SELECTOR = 'yt-lockup-view-model, ytd-compact-video-renderer';
  const RELATED_WATCH_LATER_ROW = '.ytContentMetadataViewModelMetadataRow';

  function isWatchLaterBadgePage() {
    return location.pathname === '/' || location.pathname === '/results' ||
      (location.pathname === '/watch' && watchLaterBadgeRelated) || isWatchLaterBadgePlaylist();
  }

  // Every row of the Watch Later list itself would be marked, so leave it alone.
  function isWatchLaterBadgePlaylist() {
    const listId = location.pathname === '/playlist' ? getCurrentPlaylistId() : '';
    return !!listId && listId !== 'WL';
  }

  function getRelatedWatchLaterCards() {
    return Array.from(document.querySelectorAll(RELATED_WATCH_LATER_CONTAINER))
      .flatMap(container => Array.from(container.querySelectorAll(RELATED_WATCH_LATER_CARD_SELECTOR)))
      .filter(card => !card.parentElement?.closest(RELATED_WATCH_LATER_CARD_SELECTOR) && !isPlaylistCard(card));
  }

  function renderWatchLaterBadges() {
    const show = watchLaterBadgeEnabled && isWatchLaterBadgePage() && !pageNavigating && !pageDisposed;
    if (location.pathname === '/results') {
      for (const entry of searchWatchLaterCardButtons.values()) updateSearchWatchLaterMembership(entry);
    }
    const home = show && location.pathname === '/' && document.querySelector('ytd-browse[page-subtype="home"]');
    const cards = !show || !watchLaterBadgeIds.size ? [] : location.pathname === '/results'
      ? getSearchWatchLaterCards()
      : location.pathname === '/watch' ? getRelatedWatchLaterCards()
      : location.pathname === '/playlist' ? Array.from(document.querySelectorAll(PLAYLIST_ROW_SELECTOR))
        .filter(card => !isPlaylistCard(card))
      : Array.from(home?.querySelectorAll(HOME_WATCH_LATER_CARD_SELECTOR) || [])
        .filter(card => !card.parentElement?.closest('ytd-rich-item-renderer') && !isPlaylistCard(card));
    const search = show && location.pathname === '/results' && document.querySelector('ytd-search');
    const hideHere = enabled && (home ? hideWatchLaterOnHome : !!search && hideWatchLaterOnSearch);
    let hideableCount = 0, hiddenChanged = false;
    const retained = new Set();
    for (const card of cards) {
      const videoId = getCardVideoId(card);
      if (!watchLaterBadgeIds.has(videoId)) continue;
      retained.add(card);
      const hideable = !!(home || search) && !!watchLaterPageSnapshot?.has(videoId) && !watchLaterSavedThisVisit.has(videoId);
      if (hideable) hideableCount++;
      if ((card.dataset.watchLaterHidden === 'true') !== (hideHere && hideable)) hiddenChanged = true;
      if (hideHere && hideable) {
        card.dataset.watchLaterHidden = 'true';
      } else {
        delete card.dataset.watchLaterHidden;
      }
      if (watchLaterBadges.get(card)?.isConnected) continue;
      const badge = document.createElement('span');
      badge.className = 'ywh-action ywh-action--watch-later ' + WATCH_LATER_BADGE_CLASS;
      const label = contentMessage('content_watchLaterBadge', '後で見る済み');
      setActionButtonLabel(badge, 'clock', label);
      // The sidebar beside the player is narrow: an icon at the end of the last
      // metadata row adds no height, and a thinner frame keeps rows apart.
      const related = location.pathname === '/watch';
      if (related) {
        badge.classList.add(WATCH_LATER_BADGE_CLASS + '--related');
        badge.title = label;
        badge.setAttribute('role', 'img');
        badge.setAttribute('aria-label', label);
      }
      // The frame ties the mark to its own thumbnail; the badge stays inside the card's
      // text so it never covers the image nor sits above the next row.
      const thumbnail = card.querySelector(WATCH_LATER_BADGE_THUMBNAIL);
      thumbnail?.classList.add(WATCH_LATER_FRAME_CLASS);
      // Playlist rows sit as close together as related videos, so they share the thin frame.
      if (related || location.pathname === '/playlist') thumbnail?.classList.add(WATCH_LATER_FRAME_CLASS + '--related');
      badge.ywhFrameHost = thumbnail;
      const rows = related ? Array.from(card.querySelectorAll(RELATED_WATCH_LATER_ROW)) : [];
      const metadata = rows[rows.length - 1] || card.querySelector(WATCH_LATER_BADGE_TEXT_HOST);
      (metadata && !metadata.closest('a') ? metadata : card).appendChild(badge);
      watchLaterBadges.set(card, badge);
    }
    for (const [card, badge] of watchLaterBadges) {
      if (retained.has(card)) continue;
      badge.ywhFrameHost?.classList.remove(WATCH_LATER_FRAME_CLASS);
      badge.ywhFrameHost?.classList.remove(WATCH_LATER_FRAME_CLASS + '--related');
      badge.remove();
      if (card.dataset.watchLaterHidden) hiddenChanged = true;
      delete card.dataset.watchLaterHidden;
      watchLaterBadges.delete(card);
    }
    syncWatchLaterHideToggle(home, search, hideableCount);
    // The bulk buttons count only the results that are on screen.
    if (search && hiddenChanged) scheduleSearchBulkRefresh();
  }

  // Shown only when there is something to switch, so the page stays untouched otherwise.
  function syncWatchLaterHideToggle(home, search, count) {
    const on = home ? hideWatchLaterOnHome : hideWatchLaterOnSearch;
    const parent = !enabled || (!on && !count) ? null
      : home ? home.querySelector('ytd-rich-grid-renderer')
      : search ? search.querySelector('ytd-section-list-renderer')?.parentNode : null;
    // On search it leads the row of bulk buttons, which each keep their own right-hand neighbour.
    const anchor = parent && Array.from(parent.children).find(child => child !== watchLaterHideToggle && (home
      ? child.id === 'contents'
      : child.tagName === 'YTD-SECTION-LIST-RENDERER' || child.classList.contains('ywh-action')));
    const context = home ? 'home' : 'search';
    if (!anchor || (watchLaterHideToggle && watchLaterHideToggle.dataset.ywhActionContext !== context)) {
      watchLaterHideToggle?.remove();
      watchLaterHideToggle = null;
    }
    if (!anchor) return;
    if (!watchLaterHideToggle) {
      watchLaterHideToggle = document.createElement('button');
      watchLaterHideToggle.id = 'yt-watched-hider-watch-later-' + context;
      watchLaterHideToggle.type = 'button';
      watchLaterHideToggle.setAttribute('role', 'switch');
      watchLaterHideToggle.title = home
        ? contentMessage('content_watchLaterHomeHelp', 'ホームだけの設定です。設定ページでも切り替えられます。')
        : contentMessage('content_watchLaterSearchHelp', '検索結果だけの設定です。設定ページでも切り替えられます。');
      styleActionButton(watchLaterHideToggle, 'watch-later-hide', context);
      watchLaterHideToggle.addEventListener('click', onWatchLaterHideToggleClick);
    }
    if (anchor.previousElementSibling !== watchLaterHideToggle) parent.insertBefore(watchLaterHideToggle, anchor);
    watchLaterHideToggle.setAttribute('aria-checked', String(on));
    setActionButtonLabel(watchLaterHideToggle, 'eye-off', on
      ? contentMessage('content_watchLaterHideOn', `「後で見る」を隠す：オン（${count}件）`, [String(count)])
      : contentMessage('content_watchLaterHideOff', `「後で見る」を隠す：オフ（${count}件）`, [String(count)]));
  }

  function onWatchLaterHideToggleClick() {
    if (detectContextInvalidation()) return;
    const change = location.pathname === '/results'
      ? { hideWatchLaterOnSearch: !hideWatchLaterOnSearch } : { hideWatchLaterOnHome: !hideWatchLaterOnHome };
    chrome.storage.local.set(change, () => {
      if (chrome.runtime?.lastError) console.warn('[YT-Watched-Hider] Could not save the Watch Later setting:', chrome.runtime.lastError.message);
    });
  }

  // Applies the switch in every open tab, including the one it was clicked in.
  function onHideWatchLaterChanged(changes, area) {
    if (area !== 'local' || pageDisposed) return;
    if (changes.hideWatchLaterOnHome) setHideWatchLaterOnHome(changes.hideWatchLaterOnHome.newValue === true);
    if (changes.hideWatchLaterOnSearch) setHideWatchLaterOnSearch(changes.hideWatchLaterOnSearch.newValue === true);
  }

  function clearWatchLaterBadges() {
    watchLaterBadgeRequest++;
    clearTimeout(watchLaterBadgePoll);
    watchLaterBadgePoll = null;
    watchLaterBadgeAccount = null;
    watchLaterBadgeIds.clear();
    watchLaterPageSnapshot = null;
    watchLaterSavedThisVisit.clear();
    renderWatchLaterBadges();
  }

  function sameWatchLaterBadgeAccount(first, second) {
    return !!first && !!second && first.authUser === second.authUser && first.accountKey === second.accountKey;
  }

  function setWatchLaterBadgeEnabled(enabled) {
    if (enabled === watchLaterBadgeEnabled) return;
    watchLaterBadgeEnabled = enabled;
    if (enabled) refreshWatchLaterBadges();
    else clearWatchLaterBadges();
  }

  function setWatchLaterBadgeRelated(enabled) {
    if (enabled === watchLaterBadgeRelated) return;
    watchLaterBadgeRelated = enabled;
    if (location.pathname !== '/watch') return;
    if (enabled) refreshWatchLaterBadges();
    else renderWatchLaterBadges();
  }

  function setHideWatchLaterOnHome(hide) {
    if (hide === hideWatchLaterOnHome) return;
    hideWatchLaterOnHome = hide;
    onHideWatchLaterSwitched(hide && location.pathname === '/');
  }

  function setHideWatchLaterOnSearch(hide) {
    if (hide === hideWatchLaterOnSearch) return;
    hideWatchLaterOnSearch = hide;
    onHideWatchLaterSwitched(hide && location.pathname === '/results');
  }

  function onHideWatchLaterSwitched(onHere) {
    // Switching it on is a request to hide what is on screen now, saved this visit or not.
    if (onHere && watchLaterPageSnapshot) {
      watchLaterPageSnapshot = new Set(watchLaterBadgeIds);
      watchLaterSavedThisVisit.clear();
    }
    renderWatchLaterBadges();
  }

  function refreshWatchLaterBadges(cacheOnly = false) {
    if (!watchLaterBadgeEnabled || !isWatchLaterBadgePage() || contextInvalidated ||
        pageDisposed || pageNavigating || document.hidden) return;
    const account = getWatchLaterBadgeContext();
    if (!sameWatchLaterBadgeAccount(account, watchLaterBadgeAccount)) {
      watchLaterBadgeAccount = account;
      watchLaterBadgeIds.clear();
      watchLaterPageSnapshot = null;
      watchLaterSavedThisVisit.clear();
      renderWatchLaterBadges();
    }
    if (!cacheOnly || watchLaterBadgePoll === null) {
      clearTimeout(watchLaterBadgePoll);
      watchLaterBadgePoll = setTimeout(refreshWatchLaterBadges, 60_000);
    }
    if (!account) return;
    const page = capturePageState();
    const request = ++watchLaterBadgeRequest;
    sendRuntimeMessage({ type: 'GET_WATCH_LATER_BADGES', cacheOnly }, response => {
      if (request !== watchLaterBadgeRequest || !watchLaterBadgeEnabled || !isPageStateCurrent(page)) return;
      if (!sameWatchLaterBadgeAccount(account, getWatchLaterBadgeContext())) {
        clearWatchLaterBadges();
        refreshWatchLaterBadges();
        return;
      }
      if (!response?.success || !sameWatchLaterBadgeAccount(account, response) ||
          !Array.isArray(response.videoIds)) return;
      watchLaterBadgeIds = new Set(response.videoIds);
      watchLaterPageSnapshot ??= new Set(response.videoIds);
      renderWatchLaterBadges();
    });
  }

  function updateSearchWatchLaterMembership(entry) {
    const { button, videoId } = entry;
    if (button.dataset.ywhActionState === 'progress') return;
    const added = watchLaterBadgeEnabled && watchLaterBadgeIds.has(videoId);
    if (added === !!entry.membershipAdded) return;
    entry.membershipAdded = added;
    button.disabled = added;
    setActionButtonLabel(button, added ? 'check' : 'clock', contentMessage(...searchWatchLaterLabels[added ? 'added' : 'ready']),
      { state: added ? 'done' : 'ready' });
  }

  const SEARCH_WATCH_LATER_BUTTON_CLASS = 'ywh-search-watch-later-card';
  const searchWatchLaterCardButtons = new Map();
  let searchWatchLaterSingleInProgress = 0;
  const searchWatchLaterLabels = {
    ready: ['content_searchWatchLaterCard', '後で見る'],
    adding: ['content_searchWatchLaterAdding', '追加中…'],
    added: ['content_searchWatchLaterAdded', '後で見るに追加済み'],
    failed: ['content_searchWatchLaterFailed', '追加できませんでした。再試行'],
    'no-reply': ['content_searchWatchLaterNoReply', 'YouTubeの返事なし。再試行'],
  };

  function getSearchWatchLaterCards() {
    const results = document.querySelector('ytd-search');
    if (!results) return [];
    return Array.from(results.querySelectorAll(SEARCH_WATCH_LATER_CARD_SELECTOR))
      .filter(card => !isPlaylistCard(card) && getCardVideoId(card));
  }

  function searchLoadAllLabel(count = null) {
    return count === null
      ? contentMessage('content_searchLoadAll', '続きを全部読み込む')
      : contentMessage('content_searchLoadAllProgress', `読込中: ${count}件（クリックで中止）`, [count]);
  }

  function ensureSearchLoadAllButton(anchor) {
    if (!anchor.parentNode) return;
    const id = 'yt-watched-hider-search-load-all';
    let button = document.getElementById(id);
    if (!button) {
      button = document.createElement('button');
      button.id = id;
      button.type = 'button';
      styleActionButton(button, 'load-all', 'search');
      setActionButtonLabel(button, 'chevrons-down', searchLoadAllLabel());
      button.setAttribute('aria-live', 'polite');
      bindSearchLoadAllButton(button);
    }
    if (button.parentNode !== anchor.parentNode || button.nextSibling !== anchor) {
      insertBulkButton(button, 'search', anchor, 'loadAll');
    }
    globalThis._ywhOfficialSearchFilter?.mountExactToggle?.(button, (toggle, label, counted) =>
      setActionButtonLabel(toggle, 'filter', label, { counted }));
  }

  function bindSearchLoadAllButton(button) {
    const readyLabel = button.textContent;
    const cardSelector = [
      SEARCH_WATCH_LATER_CARD_SELECTOR, 'ytd-channel-renderer', 'ytd-playlist-renderer',
      'ytd-radio-renderer', 'ytd-reel-item-renderer', 'ytm-shorts-lockup-view-model',
      'yt-shorts-lockup-view-model',
    ].join(', ');
    let run = null;

    function stop() {
      const { page, left, top, timer } = run;
      run = null;
      clearTimeout(timer);
      setActionButtonLabel(button, 'chevrons-down', readyLabel);
      if (isPageStateCurrent(page)) window.scrollTo({ left, top, behavior: 'instant' });
    }

    function step() {
      if (!button.isConnected || !isPageStateCurrent(run.page)) {
        stop();
        return;
      }
      const count = document.querySelector('ytd-search')?.querySelectorAll(cardSelector).length ?? 0;
      if (run.count !== null) run.misses = count > run.count ? 0 : run.misses + 1;
      run.count = count;
      const remaining = run.deadline - performance.now();
      if (run.misses >= 3 || count >= 1000 || remaining <= 0) {
        stop();
        return;
      }

      const videoCount = document.querySelector('ytd-search')?.querySelectorAll(SEARCH_WATCH_LATER_CARD_SELECTOR).length ?? 0;
      const label = searchLoadAllLabel(videoCount);
      setActionButtonLabel(button, 'chevrons-down', label, { state: 'progress', counted: true });
      window.scrollTo({ left: run.left, top: document.documentElement.scrollHeight, behavior: 'instant' });
      run.timer = setTimeout(step, Math.min(1500, remaining));
    }

    button.addEventListener('click', event => {
      if (!event.isTrusted) return;
      if (run) {
        const wasCurrent = isPageStateCurrent(run.page);
        stop();
        if (wasCurrent) return;
      }
      const page = capturePageState();
      if (!isPageStateCurrent(page)) return;
      run = {
        page, left: window.scrollX, top: window.scrollY, count: null, misses: 0,
        deadline: performance.now() + 300_000, timer: null,
      };
      // Keep the same button reachable and focused while scrolling away from the bulk actions.
      button.dataset.ywhActionState = 'progress';
      step();
    });
  }

  function isSearchWatchLaterMutation(mutation) {
    const target = mutation.target;
    if (!target.closest?.('ytd-search')) return false;
    if (mutation.type === 'attributes') {
      return mutation.attributeName === 'href' && !!target.closest(SEARCH_WATCH_LATER_CARD_SELECTOR);
    }
    const insideCard = !!target.closest(SEARCH_WATCH_LATER_CARD_SELECTOR);
    return [...mutation.addedNodes, ...mutation.removedNodes].some(node =>
      node.nodeType === Node.ELEMENT_NODE &&
      (insideCard || node.matches(SEARCH_WATCH_LATER_CARD_SELECTOR) || node.querySelector(SEARCH_WATCH_LATER_CARD_SELECTOR)));
  }

  function isSearchWatchLaterVisible(card) {
    return card.style.display !== 'none' && !card.classList.contains('ywh-osf-hidden') &&
      card.dataset.watchedHidden !== 'true' && card.dataset.shortsHidden !== 'true' &&
      card.dataset.movieHidden !== 'true' && !isCardShorts(card) && !hasLiveBadge(card) &&
      card.offsetParent !== null && getComputedStyle(card).visibility === 'visible';
  }

  function removeSearchWatchLaterCardButtons() {
    for (const { button } of searchWatchLaterCardButtons.values()) button.remove();
    searchWatchLaterCardButtons.clear();
  }

  function ensureSearchWatchLaterCardButtons(cards) {
    const currentCards = new Set(cards);
    for (const [card, { button, videoId }] of searchWatchLaterCardButtons) {
      if (currentCards.has(card) && button.isConnected && getCardVideoId(card) === videoId) continue;
      button.remove();
      searchWatchLaterCardButtons.delete(card);
    }

    for (const card of cards) {
      if (searchWatchLaterCardButtons.has(card)) continue;
      const videoId = getCardVideoId(card);
      const button = document.createElement('button');
      button.type = 'button';
      styleActionButton(button, 'watch-later', 'search');
      button.classList.add(SEARCH_WATCH_LATER_BUTTON_CLASS);
      button.setAttribute('aria-live', 'polite');
      setActionButtonLabel(button, 'clock', contentMessage(...searchWatchLaterLabels.ready));
      const entry = { button, videoId, membershipAdded: false };
      updateSearchWatchLaterMembership(entry);
      button.addEventListener('click', async event => {
        event.preventDefault();
        event.stopPropagation();
        if (!event.isTrusted || button.disabled || queueInProgress || watchLaterInProgress) return;
        const page = capturePageState();
        if (location.pathname !== '/results' || !isCardPageCurrent(card, videoId, page)) return;
        const current = () => isPageStateCurrent(page) && button.isConnected && getCardVideoId(card) === videoId;
        // Clicks on other cards wait their turn in watchLaterSaves.
        searchWatchLaterSingleInProgress++;
        button.disabled = true;
        setActionButtonLabel(button, 'clock', contentMessage(...searchWatchLaterLabels.adding), { state: 'progress' });
        let added = false, reason = '';
        try {
          ({ ok: added, reason } = await watchLaterOneCard(card, videoId, page, current));
        } catch {
          // Allow a retry if the YouTube menu is unavailable.
        } finally {
          searchWatchLaterSingleInProgress--;
          if (current()) {
            const label = contentMessage(...searchWatchLaterLabels[added ? 'added' : reason === 'no-reply' ? reason : 'failed']);
            setActionButtonLabel(button, added ? 'check' : 'clock', label, { state: added ? 'done' : 'failed' });
            button.disabled = added;
            entry.membershipAdded = added && watchLaterBadgeEnabled;
            if (!added) updateSearchWatchLaterMembership(entry);
          }
        }
      });
      const metadata = card.querySelector(WATCH_LATER_BADGE_HOST);
      if (metadata && !metadata.closest('a')) metadata.appendChild(button);
      else card.appendChild(button);
      searchWatchLaterCardButtons.set(card, entry);
    }
  }

  function findWatchLaterableCards(context = getBulkPageContext({ includeSearch: true }), candidates = null, visibility = null) {
    if (context === 'search') return (candidates || getSearchWatchLaterCards()).filter(isSearchWatchLaterVisible);
    if (context === 'channel') return findChannelBulkActionCards();
    // 「後で見る」自身のページでは追加先と一覧が同じなので対象にしない
    if (context === 'playlist') return getCurrentPlaylistId() === 'WL' ? [] : findPlaylistUnwatchedCards();
    if (context !== 'watch') return [];

    const currentVid = getCurrentVideoId();
    const cards = candidates || document.querySelectorAll(RELATED_CARD_SELECTORS);
    const out = [];
    for (const card of cards) {
      if (card.style.display === 'none') continue;
      // 関連サイドバーの先頭にある chip フィルター用などの 0x0 隠しセクション配下
      // のカードを除外。表示更新では共有した可視判定を使い、クリック時は実測する。
      if (visibility ? !visibility.get(card) : card.offsetParent === null) continue;
      if (card.dataset.watchedHidden === 'true') continue;
      if (card.dataset.shortsHidden === 'true') continue;
      if (card.dataset.movieHidden === 'true') continue;
      const link = card.querySelector('a[href*="/watch?v="]');
      if (!link) continue;
      if (card.querySelector('a[href*="/shorts/"]')) continue;
      if (hasLiveBadge(card)) continue;
      const videoId = getVideoIdFromHref(link.href);
      if (videoId && videoId === currentVid) continue;
      out.push(card);
    }
    return out;
  }

  // The menu closes the same way whether or not the save worked; only YouTube's toast tells.
  // Resolves with the text of the toast about this save, or '' when none appears in time.
  // The wait is long because a late failure would otherwise be read as the next video's result.
  let cancelToastWait = null;
  function waitForYouTubeToast(timeout = 30000) {
    return new Promise(resolve => {
      const finish = text => {
        cancelToastWait = null;
        toastObserver.disconnect();
        clearTimeout(timer);
        resolve(text);
      };
      const toastObserver = new MutationObserver(mutations => {
        for (const { target, addedNodes } of mutations) {
          if (!target.closest?.('snackbar-container')) continue;
          const text = Array.from(addedNodes, node => node.textContent || '').join('').trim();
          if (!text) continue;
          if (isYouTubeErrorToast(text) || isWatchLaterToast(text)) return finish(text);
          // Toasts of other actions: queue, another playlist, anything that is not a save.
          if (/キュー|queue|」に|(?:saved|added) to /i.test(text) || !/保存|追加|saved|added/i.test(text)) continue;
          // YouTube may word the result differently; take it unless a clearer one follows.
          clearTimeout(timer);
          timer = setTimeout(() => finish(text), 8000);
        }
      });
      let timer = setTimeout(() => finish(''), timeout);
      cancelToastWait = () => finish('');
      toastObserver.observe(document.body, { childList: true, subtree: true });
    });
  }

  // Only the whole name counts: 「後で見る候補」 and "Music Watch Later" are other lists.
  function isWatchLaterToast(text) {
    return /(?:^|[「『\["“])後で見る\s*(?:[」』\]"”]|に|$)|^(?:(?:saved|added) to )?["“]?watch later(?![ !])/i.test(text);
  }

  function isYouTubeErrorToast(text) {
    return /エラー|問題が発生|できません|上限|error|went wrong|could ?n[o']t|couldn’t|unable|try again|limit/i.test(text);
  }

  // One save at a time, across the buttons, the right-click menu and page moves:
  // YouTube's toast does not say which video it is about.
  let watchLaterSaves = Promise.resolve();
  function watchLaterOneCard(card, expectedVideoId = getCardVideoId(card), page = capturePageState(), shouldContinue = () => true) {
    const save = watchLaterSaves.then(() => saveToWatchLater(card, expectedVideoId, page, shouldContinue));
    watchLaterSaves = save.catch(() => {});
    return save;
  }

  async function saveToWatchLater(card, expectedVideoId, page, shouldContinue) {
    const active = () => isCardPageCurrent(card, expectedVideoId, page) && shouldContinue();
    if (!active()) return { ok: false, reason: 'stale-card' };
    const kebab = card.querySelector(
      'button[aria-label*="その他の操作"], ' +
      'button[aria-label*="More actions"], ' +
      'ytd-menu-renderer yt-icon-button button, ' +
      'ytd-menu-renderer button, ' +
      'button.yt-spec-button-shape-next[aria-label*="アクション"], ' +
      'button[aria-label*="アクション メニュー"], ' +
      'button[aria-label*="Action menu"]'
    );
    if (!kebab) return { ok: false, reason: 'no-kebab' };

    kebab.click();
    await sleep(200);
    if (!active()) return { ok: false, reason: 'cancelled' };

    let item = null;
    for (let i = 0; i < 15; i++) {
      const candidates = document.querySelectorAll(
        'ytd-menu-popup-renderer ytd-menu-service-item-renderer, ' +
        'ytd-menu-popup-renderer tp-yt-paper-item, ' +
        'tp-yt-iron-dropdown ytd-menu-service-item-renderer, ' +
        'yt-list-item-view-model, ' +
        'yt-contextual-sheet-layout yt-list-item-view-model'
      );
      for (const c of candidates) {
        if (!isShownMenuItem(c)) continue;
        const text = (c.textContent || '').trim();
        const lower = text.toLowerCase();
        // プレイリスト上のメニューにある「[後で見る]から削除」を押さない
        if (text.includes('削除') || lower.includes('remove')) continue;
        if (text.includes('後で見る') || lower.includes('watch later')) {
          item = c;
          break;
        }
      }
      if (item) break;
      await sleep(80);
      if (!active()) return { ok: false, reason: 'cancelled' };
    }

    if (!item) {
      document.body.click();
      await sleep(100);
      if (!active()) return { ok: false, reason: 'cancelled' };
      return { ok: false, reason: 'no-watch-later-item' };
    }

    const clickTarget = item.querySelector('button, [role="menuitem"], .yt-list-item-view-model-wiz__container') || item;
    if (!active()) return { ok: false, reason: 'cancelled' };
    const badgeAccount = watchLaterBadgeEnabled ? getWatchLaterBadgeContext() : null;
    const toast = waitForYouTubeToast();
    clickTarget.click();
    const reply = await toast;
    if (!reply) return { ok: false, reason: 'no-reply' };
    if (isYouTubeErrorToast(reply)) return { ok: false, reason: 'youtube-error' };
    // Stopping the run while waiting does not take back this save.
    if (!isCardPageCurrent(card, expectedVideoId, page)) return { ok: false, reason: 'cancelled' };
    if (badgeAccount && watchLaterBadgeEnabled &&
        sameWatchLaterBadgeAccount(badgeAccount, getWatchLaterBadgeContext())) {
      watchLaterSavedThisVisit.add(expectedVideoId);
      sendRuntimeMessage({ type: 'WATCH_LATER_ADDED', ...badgeAccount, videoId: expectedVideoId }, response => {
        if (response?.success) refreshWatchLaterBadges(true);
      });
    }
    return { ok: true };
  }

  function updateWatchLaterButtonLabel(displayCount = null) {
    if (!watchLaterBtn || watchLaterInProgress) return;
    // Also on a button YouTube has redrawn since.
    if (watchLaterResult) return setActionButtonLabel(watchLaterBtn, watchLaterResult.icon, watchLaterResult.label, watchLaterResult.options);
    const context = watchLaterButtonContext || getBulkPageContext({ includeSearch: true });
    const count = displayCount ?? findWatchLaterableCards(context).length;
    const label = context === 'playlist'
      ? contentMessage('content_watchLaterUnwatchedLabel', `未再生を後で見る ${count}`, [count])
      : contentMessage('content_watchLaterLabel', `後で見る ${count}`, [count]);
    setActionButtonLabel(watchLaterBtn, 'clock', label, { counted: true });
    const disabled = count === 0;
    if (watchLaterBtn.disabled !== disabled) watchLaterBtn.disabled = disabled;
  }

  async function onWatchLaterClick(event) {
    const context = getBulkPageContext({ includeSearch: true });
    if (context === 'search' && (!event?.isTrusted || queueInProgress)) return;
    if (watchLaterInProgress) {
      watchLaterAbort = true;
      if (watchLaterBtn) setActionButtonLabel(watchLaterBtn, 'clock', contentMessage('content_stopping', '中止中...'), { state: 'stopping' });
      return;
    }
    const page = capturePageState();
    const button = watchLaterBtn;
    const generation = ++watchLaterRunGeneration;
    const current = () => isPageStateCurrent(page) && generation === watchLaterRunGeneration &&
      watchLaterBtn === button && button?.isConnected;
    if (!current()) return;
    watchLaterInProgress = true;
    watchLaterAbort = false;
    watchLaterResult = null;
    let success = 0, failed = 0, noReply = 0, started = false;
    try {
      const confirmed = context === 'playlist' ? await refreshPlaylistWatchedState({ fresh: true }) : null;
      if (!current() || watchLaterAbort) return;
      const cards = findWatchLaterableCards(context).map(card => ({ card, videoId: getCardVideoId(card) }))
        .filter(({ card, videoId }) => !confirmed || confirmed.get(card) === videoId);
      if (cards.length === 0) return;
      if (!confirm(buildBulkConfirmMessage('watchLater', cards.length, context))) return;
      started = true;

      watchLaterBtn.dataset.ywhActionState = 'progress';

      for (let i = 0; i < cards.length; i++) {
        if (watchLaterAbort || !current()) break;
        const { card, videoId } = cards[i];
        if (!isCardPageCurrent(card, videoId, page)) { failed++; continue; }
        if (context === 'search' && !isSearchWatchLaterVisible(card)) continue;
        const label = contentMessage('content_watchLaterProgress', `追加中 ${i + 1}/${cards.length}（クリックで中止）`, [i + 1, cards.length]);
        setActionButtonLabel(watchLaterBtn, 'clock', label, { state: 'progress', counted: true });
        // Buttons pressed one by one go first; stopping must not have to wait for them.
        while (searchWatchLaterSingleInProgress && !watchLaterAbort && current()) await sleep(200);
        if (watchLaterAbort || !current()) break;
        try {
          const res = await watchLaterOneCard(card, videoId, page, () =>
            current() && !watchLaterAbort && (context !== 'search' || isSearchWatchLaterVisible(card)));
          if (res.reason === 'no-reply') {
            noReply++;
            // A reply that is only late would be taken for the next video's.
            break;
          }
          if (!isPageStateCurrent(page)) break;
          if (res.ok) success++;
          else if (res.reason !== 'cancelled' || (!watchLaterAbort && current())) failed++;
        } catch (e) {
          failed++;
        }
        await sleep(150);
      }

    } finally {
      if (generation === watchLaterRunGeneration) {
        watchLaterInProgress = false;
        watchLaterAbort = false;
        if (!started && current()) updateWatchLaterButtonLabel();
        // YouTube may have redrawn the list, and with it the button, during the run.
        const redrawn = !current() && watchLaterBtn && isPageStateCurrent(page);
        if (started && (current() || (redrawn && (failed || noReply)))) {
          const problems = (failed ? contentMessage('content_bulkFailures', ` / ${failed}件失敗`, [failed]) : '') +
            (noReply ? contentMessage('content_bulkNoReply', ' / YouTubeの返事がなく停止') : '');
          const label = contentMessage('content_bulkDone', `完了: ${success}件追加${problems}`, [success, problems]);
          const result = watchLaterResult = { icon: problems ? 'clock' : 'check', label,
            options: { state: problems ? 'failed' : 'done', counted: true } };
          setActionButtonLabel(watchLaterBtn, result.icon, label, result.options);
          // Count only from when the tab is in view.
          let timer = null;
          const clearLater = () => {
            clearTimeout(timer);
            if (watchLaterResult !== result) return document.removeEventListener('visibilitychange', clearLater);
            if (document.hidden) return;
            timer = setTimeout(() => {
              document.removeEventListener('visibilitychange', clearLater);
              if (watchLaterResult !== result) return;
              watchLaterResult = null;
              updateWatchLaterButtonLabel();
            }, problems ? 10000 : 4000);
          };
          document.addEventListener('visibilitychange', clearLater);
          clearLater();
        } else if (redrawn) updateWatchLaterButtonLabel();
      }
    }
  }

  function findWatchLaterAnchor(cards = null, visibility = null) {
    // /watch ページ専用: 関連動画の先頭（キューボタンの隣に置けるよう同じ親）
    // 注意: 関連サイドバーには chip フィルター用などの 0x0 隠しセクションが
    // 存在し、querySelector が先にそれを拾ってしまうことがある。
    // offsetParent !== null（=可視）なカードのみを採用する。
    const candidates = cards || document.querySelectorAll(
      'ytd-watch-next-secondary-results-renderer yt-lockup-view-model, ' +
      'ytd-watch-next-secondary-results-renderer ytd-compact-video-renderer, ' +
      '#related yt-lockup-view-model, ' +
      '#related ytd-compact-video-renderer'
    );
    for (const el of candidates) {
      if (visibility ? visibility.get(el) : el.offsetParent !== null) return el;
    }
    return null;
  }

  function findChannelChipBar() {
    return document.querySelector('chip-bar-view-model') ||
      document.querySelector('ytd-feed-filter-chip-bar-renderer');
  }

  function findChannelBulkAnchor() {
    // 第一候補: フィルターチップ行（新しい順/人気の動画/古い順）。右端に寄せる。
    const chipBar = findChannelChipBar();
    if (chipBar && chipBar.offsetParent !== null) return chipBar;

    // フォールバック: グリッド先頭の可視カードの前に全幅バーとして挿入。
    const grid = document.querySelector('ytd-rich-grid-renderer #contents') ||
      document.querySelector('ytd-rich-grid-renderer');
    if (!grid) return null;

    const candidates = grid.querySelectorAll('ytd-rich-item-renderer');
    for (const el of candidates) {
      if (el.offsetParent !== null) return el;
    }
    return null;
  }

  // 表示専用の短命な集計。クリック時の対象取得には使わない。
  let watchBulkButtonSnapshot = null;

  function getWatchBulkButtonSnapshot() {
    const now = Date.now();
    const cached = watchBulkButtonSnapshot;
    // 4秒 + 次の1秒tickまで。DOM変更の通知が来なくても5秒以内に追いつく。
    // ページ遷移とアンカーの除去は待たずに検出する（レイアウト読取り不要）。
    if (cached && now - cached.at >= 0 && now - cached.at < 4000 &&
        isPageStateCurrent(cached.page) && (!cached.anchor || cached.anchor.isConnected)) {
      return cached;
    }
    const cards = document.querySelectorAll(RELATED_CARD_SELECTORS);
    const visibility = new Map();
    // 両ボタンの挿入・ラベル更新より先に、各カードのレイアウトを1回だけ読む。
    for (const card of cards) visibility.set(card, card.offsetParent !== null);
    watchBulkButtonSnapshot = {
      page: capturePageState(),
      anchor: findWatchLaterAnchor(cards, visibility),
      queueCount: findQueueableCards('watch', cards, visibility).length,
      watchLaterCount: findWatchLaterableCards('watch', cards, visibility).length,
      // 重い初回計測でも、直後のもう一方のボタンが再計測しないよう完了時刻を使う。
      at: Date.now(),
    };
    return watchBulkButtonSnapshot;
  }

  function findBulkActionAnchor(context) {
    if (context === 'channel') return findChannelBulkAnchor();
    if (context === 'watch') return findWatchLaterAnchor();
    if (context === 'playlist') return findPlaylistBulkAnchor();
    if (context === 'search') return document.querySelector('ytd-search ytd-section-list-renderer');
    return null;
  }

  function ensureWatchLaterButton() {
    if (contextInvalidated || document.hidden) return;
    const context = getBulkPageContext({ includeSearch: true });
    if (!context) {
      removeWatchLaterButton();
      return;
    }

    if (context === 'search' && pageNavigating) return;
    const searchCards = context === 'search' ? getSearchWatchLaterCards() : null;
    const snapshot = context === 'watch' ? getWatchBulkButtonSnapshot() : null;
    const anchor = snapshot ? snapshot.anchor : findBulkActionAnchor(context) || searchCards?.[0];
    const displayCount = searchCards ? findWatchLaterableCards(context, searchCards).length : snapshot?.watchLaterCount;
    if (searchCards) ensureSearchWatchLaterCardButtons(searchCards);
    if (!anchor) {
      if (displayCount !== undefined) updateWatchLaterButtonLabel(displayCount);
      if (watchLaterButtonContext && watchLaterButtonContext !== context) removeWatchLaterButton();
      return;
    }

    if (watchLaterBtn && document.body.contains(watchLaterBtn)) {
      if (watchLaterButtonContext !== context) {
        styleActionButton(watchLaterBtn, 'watch-later', context);
      }
      // /watch 以外では先頭カードが動くので再配置
      let moved = false;
      if (context === 'channel' || context === 'playlist' || (watchLaterBtn.nextSibling !== anchor && watchLaterBtn.parentNode !== anchor.parentNode)) {
        insertBulkButton(watchLaterBtn, context, anchor, 'watchLater');
        moved = true;
      } else if (watchLaterBtn.nextSibling !== anchor) {
        insertBulkButton(watchLaterBtn, context, anchor, 'watchLater');
        moved = true;
      }
      if (moved || watchLaterButtonContext !== context) {
        if (watchLaterBtnObserver) watchLaterBtnObserver.disconnect();
        watchLaterBtnObserver = new MutationObserver(onWatchLaterBtnMutation);
        watchLaterBtnObserver.observe(anchor.parentNode, { childList: true });
      }
      watchLaterButtonContext = context;
      updateWatchLaterButtonLabel(displayCount);
      return;
    }

    watchLaterBtn = document.createElement('button');
    watchLaterBtn.id = 'yt-watched-hider-watch-later';
    styleActionButton(watchLaterBtn, 'watch-later', context);
    watchLaterBtn.addEventListener('click', onWatchLaterClick);
    insertBulkButton(watchLaterBtn, context, anchor, 'watchLater');
    watchLaterButtonContext = context;
    updateWatchLaterButtonLabel(displayCount);

    if (watchLaterBtnObserver) watchLaterBtnObserver.disconnect();
    watchLaterBtnObserver = new MutationObserver(onWatchLaterBtnMutation);
    watchLaterBtnObserver.observe(anchor.parentNode, { childList: true });
  }

  function onWatchLaterBtnMutation(mutations) {
    for (const m of mutations) {
      for (const n of m.removedNodes) {
        if (n === watchLaterBtn || (n.contains && n.contains(watchLaterBtn))) {
          if (watchLaterBtnObserver) { watchLaterBtnObserver.disconnect(); watchLaterBtnObserver = null; }
          setTimeout(ensureWatchLaterButton, 100);
          return;
        }
      }
    }
  }

  function startRecoPolling() {
    if (contextInvalidated) return;
    if (recoInterval) clearInterval(recoInterval);
    checkRecommendations();
    ensureQueueAllButton();
    ensureWatchLaterButton();
    if (contextInvalidated) return;
    recoInterval = setInterval(() => {
      // Hidden tabs need no button layout work; the next visible tick catches up.
      if (contextInvalidated || document.hidden) return;
      checkRecommendations();
      ensureQueueAllButton();
      ensureWatchLaterButton();
    }, 1000);
  }

  function stopRecoPolling() {
    if (recoInterval) {
      clearInterval(recoInterval);
      recoInterval = null;
    }
    removeQueueAllButton();
  }

  // Initial processing
  if (location.pathname === '/watch') {
    attachVideoEndedListener();
    startRecoPolling();
  } else {
    setTimeout(() => { ensureQueueAllButton(); ensureWatchLaterButton(); }, 600);
  }
  if (isHistoryPage()) {
    setTimeout(scrapeHistoryPage, 500);
  } else if (enabled) {
    setTimeout(processPage, 500);
  }

  // SAPISIDHASH header for authenticated YouTube Innertube API calls.
  // Required for private endpoints like the Liked Videos (LL) playlist.
  // Algorithm: SHA1("<unix_seconds> <SAPISID> https://www.youtube.com")
  async function computeSapisidHash() {
    try {
      const cookies = document.cookie.split(';').map(c => c.trim());
      const get = (name) => {
        const f = cookies.find(c => c.startsWith(name + '='));
        return f ? f.slice(name.length + 1) : '';
      };
      const sapisid = get('SAPISID') || get('__Secure-3PAPISID') || get('__Secure-1PAPISID');
      if (!sapisid) return null;
      const ts = Math.floor(Date.now() / 1000);
      const data = `${ts} ${sapisid} https://www.youtube.com`;
      const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(data));
      const hash = Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
      return `SAPISIDHASH ${ts}_${hash}`;
    } catch (_) {
      return null;
    }
  }

  // Read the account selector that YouTube embedded in this tab's current document.
  // SESSION_INDEX is the value required by X-Goog-AuthUser. The optional stable
  // account key strengthens the end-of-sync comparison when YouTube exposes one.
  function getYouTubeSyncContext(html = document.documentElement?.innerHTML || '') {
    const readConfigValue = (key) => {
      const match = html.match(new RegExp('"' + key + '"\\s*:\\s*(?:"((?:\\\\.|[^"])*)"|(\\d+))'));
      if (!match) return '';
      if (match[2] != null) return match[2];
      try { return JSON.parse('"' + match[1] + '"'); } catch (_e) { return match[1]; }
    };
    const authUser = readConfigValue('SESSION_INDEX');
    const accountId = readConfigValue('LOGGED_IN_USER_ACCOUNT_ID')
      || readConfigValue('DELEGATED_SESSION_ID')
      // Live pages since 2026-10 may expose only this account key.
      || readConfigValue('DATASYNC_ID');
    return {
      success: /^\d+$/.test(String(authUser)),
      authUser: String(authUser),
      accountId: String(accountId || ''),
    };
  }

  function getWatchLaterBadgeContext() {
    // Look at the active page config without serializing the entire video grid.
    let account = null;
    for (const script of document.scripts || []) {
      const config = script.textContent || '';
      if (!/ytcfg\.(?:set\s*\(|data_)/.test(config) || !/"LOGGED_IN"\s*:\s*true/.test(config)) continue;
      const sync = getYouTubeSyncContext(config);
      const accountKey = sync.accountId || config.match(/"DATASYNC_ID"\s*:\s*"([^"]+)"/)?.[1];
      if (!sync.success || !accountKey) continue;
      const next = { authUser: sync.authUser, accountKey };
      if (account && !sameWatchLaterBadgeAccount(account, next)) return null;
      account = next;
    }
    return account;
  }

  // §8.2 (H1): bound every fetch proxied through this content script (they run
  // in the YouTube tab so real cookies are attached — see FETCH_WATCH_HTML
  // etc. below). background.js's own abort/port-disconnect signal is checked
  // BEFORE it sends the message (see sendToYouTubeTab / fetchWatchHtmlQueued in
  // background.js) but cannot reach into a fetch already in flight here, so a
  // stalled request would otherwise never resolve and the caller's outer
  // stop/queue logic would never get control back. A local per-fetch timeout
  // is the only backstop for that. (Tab closure / navigating off youtube.com
  // entirely already terminates this script's execution context, so those
  // cases don't need explicit handling here.)
  const PROXY_FETCH_TIMEOUT_MS = 25000;

  // Listen for messages from background script
  function onMessage(message, sender, sendResponse) {
    if (message.type === 'GET_YOUTUBE_SYNC_CONTEXT') {
      const context = getYouTubeSyncContext();
      if (message.includeWatchLaterBadgeAccount) {
        const badgeAccount = getWatchLaterBadgeContext();
        if (badgeAccount?.authUser === context.authUser &&
            (!context.accountId || context.accountId === badgeAccount.accountKey)) {
          context.watchLaterBadgeAccountId = badgeAccount.accountKey;
        }
      }
      sendResponse({ ...context, syncSessionId: message.syncSessionId || '' });
      return true;
    }

    if (message.type === 'GET_WATCH_LATER_BADGE_CONTEXT') {
      const account = getWatchLaterBadgeContext();
      sendResponse(account ? { success: true, authUser: account.authUser, accountId: account.accountKey,
        path: location.pathname } : { success: false });
      return true;
    }

    if (message.type === 'WATCH_LATER_BADGES_CHANGED') {
      refreshWatchLaterBadges(true);
      return;
    }

    if (message.type === 'VIDEO_DETECTED') {
      if (location.pathname === '/watch') {
        attachVideoEndedListener();
      }
      sendResponse({ success: true });
      return true;
    }

    if (message.type === 'ENABLED_CHANGED') {
      if (watchedDisplaySettings.hideCompletedPlaylists) resetPlaylistAllWatched();
      enabled = message.enabled;
      syncPlaylistHideToggle();
      syncHistoryHideToggle();
      renderWatchLaterBadges();
      if (enabled) {
        processPage();
        if (isHistoryPage()) scrapeHistoryPage();
        if (location.pathname === '/watch') startRecoPolling();
        ensureQueueAllButton();
        ensureWatchLaterButton();
      } else {
        showAllCards();
        stopRecoPolling();
        if (location.pathname === '/results') scheduleSearchBulkRefresh();
      }
    }

    if (message.type === 'WATCHED_DISPLAY_SETTINGS_CHANGED') {
      if (watchedDisplaySettings.hideCompletedPlaylists) resetPlaylistAllWatched();
      const previousThreshold = WATCHED_THRESHOLD;
      applyWatchedDisplaySettings(message.settings || {});
      if (WATCHED_THRESHOLD !== previousThreshold) {
        // Rows given up on under the old threshold may count as watched now.
        for (const card of document.querySelectorAll(`[data-history-state="${HISTORY_STATE.EXHAUSTED}"]`)) {
          delete card.dataset.historyState;
          delete card.dataset.historyRetries;
        }
      }
      syncPlaylistHideToggle();
      syncHistoryHideToggle();
      if (typeof message.settings?.showWatchLaterBadge === 'boolean') {
        setWatchLaterBadgeEnabled(message.settings.showWatchLaterBadge);
      }
      if (typeof message.settings?.showWatchLaterBadgeRelated === 'boolean') {
        setWatchLaterBadgeRelated(message.settings.showWatchLaterBadgeRelated);
      }
      if (typeof message.settings?.hideWatchLaterOnHome === 'boolean') {
        setHideWatchLaterOnHome(message.settings.hideWatchLaterOnHome);
      }
      if (typeof message.settings?.hideWatchLaterOnSearch === 'boolean') {
        setHideWatchLaterOnSearch(message.settings.hideWatchLaterOnSearch);
      }
      if (typeof message.settings?.showWatchHistoryLine === 'boolean') {
        setWatchHistoryLineEnabled(message.settings.showWatchHistoryLine);
      }
      showAllCards();
      showAllShorts();
      showAllMovies();
      hideShortsCards();
      hideMovieCards();
      if (location.pathname === '/results') scheduleSearchBulkRefresh();
      if (enabled) processPage();
      if (isHistoryPage()) scrapeHistoryPage();
      return;
    }

    if (message.type === 'RECORD_WHILE_OFF_CHANGED') {
      recordWhileOff = message.recordWhileOff;
    }

    if (message.type === 'HIDE_SHORTS_CHANGED') {
      hideShorts = message.hideShorts;
      if (hideShorts) {
        hideShortsCards();
      } else {
        showAllShorts();
      }
      if (location.pathname === '/results') scheduleSearchBulkRefresh();
    }

    if (message.type === 'HARVEST_MODE_CHANGED') {
      harvestMode = message.harvestMode;
      if (harvestMode && isHistoryPage()) {
        ensureHarvestUI();
      } else {
        removeHarvestUI();
      }
    }

    if (message.type === 'HIDE_MOVIES_CHANGED') {
      hideMovies = message.hideMovies;
      if (hideMovies) {
        hideMovieCards();
      } else {
        showAllMovies();
      }
      if (location.pathname === '/results') scheduleSearchBulkRefresh();
    }

    if (message.type === 'GET_CACHE_STATS') {
      sendResponse({ success: true, ...getCacheStats() });
      return true;
    }

    if (message.type === 'REFRESH_COMPLETED_PLAYLISTS') {
      sendResponse(refreshCompletedPlaylists());
      return true;
    }

    if (message.type === 'CACHE_INVALIDATED') {
      const mode = message.mode || (message.clear ? 'reload' : 'patch');
      if (message.clear) clearedOnPage = true;
      if (Array.isArray(message.deletedIds)) {
        for (const id of message.deletedIds) deletedOnPage.add(id);
      }
      const currentId = watchHistoryRead?.videoId;
      if (currentId && (mode === 'reload' ||
          [message.addedIds, message.deletedIds].some(ids => Array.isArray(ids) && ids.includes(currentId)))) {
        updateWatchHistoryLine(true);
      }
      if (mode === 'reload') {
        watchedPositive.clear();
        recentLookup.clear();
        pendingLookup.clear();
        cacheLoaded = false;
        showAllCards();
        loadCache();
      } else {
        if (Array.isArray(message.addedIds) && message.addedIds.length) {
          const added = new Set(message.addedIds);
          for (const id of added) rememberWatched(id);
          for (const card of document.querySelectorAll('[data-watched-checked-id]')) {
            if (added.has(card.dataset.watchedCheckedId)) delete card.dataset.watchedCheckedId;
          }
        }
        if (Array.isArray(message.deletedIds)) {
          for (const id of message.deletedIds) forgetWatched(id);
          showCardsForVideoIds(message.deletedIds);
        }
      }
      if (location.pathname === '/results') scheduleSearchBulkRefresh();
      if (location.pathname === '/playlist') void refreshPlaylistWatchedState();
      if (enabled) setTimeout(processPage, 250);
      sendResponse({ success: true });
      return true;
    }

    if (message.type === 'FETCH_WATCH_HTML') {
      // Proxy fetch through the YouTube tab context so the request carries
      // real user cookies and looks like a normal page navigation. This
      // avoids the google.com/sorry bot-challenge that extension-origin
      // credentials:'omit' fetches trigger after a burst.
      (async () => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), PROXY_FETCH_TIMEOUT_MS);
        try {
          const url = `https://www.youtube.com/watch?v=${encodeURIComponent(message.videoId)}`;
          const res = await fetch(url, { signal: controller.signal });
          const finalUrl = res.url || '';
          if (/google\.com\/sorry/i.test(finalUrl)) {
            sendResponse({ success: false, reason: 'sorry-redirect', finalUrl });
            return;
          }
          if (!res.ok) {
            sendResponse({ success: false, reason: 'http-' + res.status });
            return;
          }
          const html = await res.text();
          sendResponse({ success: true, html, finalUrl });
        } catch (e) {
          sendResponse({ success: false, reason: e.name === 'AbortError' ? 'timeout' : 'fetch-error', error: e.message });
        } finally {
          clearTimeout(timer);
        }
      })();
      return true;
    }

    if (message.type === 'FETCH_PLAYLIST_HTML') {
      (async () => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), PROXY_FETCH_TIMEOUT_MS);
        try {
          const authUser = String(message.authUser == null ? '' : message.authUser);
          if (!/^\d+$/.test(authUser)) {
            sendResponse({ success: false, reason: 'invalid-auth-user' });
            return;
          }
          const url = `https://www.youtube.com/playlist?list=${encodeURIComponent(message.listId || 'LL')}&authuser=${encodeURIComponent(authUser)}`;
          const res = await fetch(url, { signal: controller.signal });
          const finalUrl = res.url || '';
          if (/google\.com\/sorry/i.test(finalUrl)) {
            sendResponse({ success: false, reason: 'sorry-redirect', finalUrl });
            return;
          }
          if (!res.ok) {
            sendResponse({ success: false, reason: 'http-' + res.status });
            return;
          }
          const html = await res.text();
          sendResponse({ success: true, html, finalUrl });
        } catch (e) {
          sendResponse({ success: false, reason: e.name === 'AbortError' ? 'timeout' : 'fetch-error', error: e.message });
        } finally {
          clearTimeout(timer);
        }
      })();
      return true;
    }

    if (message.type === 'FETCH_INNERTUBE_BROWSE') {
      // Proxy POST to youtubei/v1/browse with full auth headers (LL is private).
      (async () => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), PROXY_FETCH_TIMEOUT_MS);
        const completion = message.playlistCompletionGeneration !== undefined;
        if (completion) playlistAllWatchedFetchController = controller;
        try {
          const authUser = String(message.authUser == null ? '' : message.authUser);
          if (!/^\d+$/.test(authUser)) {
            sendResponse({ success: false, reason: 'invalid-auth-user' });
            return;
          }
          const url = `https://www.youtube.com/youtubei/v1/browse?prettyPrint=false${message.apiKey ? '&key=' + encodeURIComponent(message.apiKey) : ''}`;
          const headers = {
            'Content-Type': 'application/json',
            'X-YouTube-Client-Name': '1',
            'X-Origin': 'https://www.youtube.com',
            'X-Goog-AuthUser': authUser,
          };
          if (message.clientVersion) headers['X-YouTube-Client-Version'] = message.clientVersion;
          const auth = await computeSapisidHash();
          if (completion && (!auth || !playlistAllWatchedActive(message.playlistCompletionGeneration) || !playlistAllWatchedContext())) {
            sendResponse({ success: false, reason: 'completion-inactive' });
            return;
          }
          if (auth) headers['Authorization'] = auth;
          const res = await fetch(url, {
            method: 'POST',
            headers,
            credentials: 'include',
            body: JSON.stringify(message.body || {}),
            signal: controller.signal,
          });
          if (!res.ok) {
            sendResponse({ success: false, reason: 'http-' + res.status });
            return;
          }
          const data = await res.json();
          sendResponse({ success: true, data });
        } catch (e) {
          sendResponse({ success: false, reason: e.name === 'AbortError' ? 'timeout' : 'fetch-error', error: e.message });
        } finally {
          clearTimeout(timer);
          if (completion && playlistAllWatchedFetchController === controller) playlistAllWatchedFetchController = null;
        }
      })();
      return true;
    }

    if (message.type === 'FETCH_INNERTUBE_EDIT_PLAYLIST') {
      // Proxy POST to youtubei/v1/browse/edit_playlist. This is the ONLY irreversible
      // request the extension makes, so the endpoint is hardcoded here and the body is
      // re-validated: whatever the caller sends, this proxy can never do more than
      // remove ONE entry from Watch Later. Widening it (other playlists, other
      // actions, batches) must be a deliberate edit to this guard, not a caller change.
      (async () => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), PROXY_FETCH_TIMEOUT_MS);
        try {
          const authUser = String(message.authUser == null ? '' : message.authUser);
          if (!/^\d+$/.test(authUser)) {
            sendResponse({ success: false, reason: 'invalid-auth-user' });
            return;
          }
          const body = message.body || {};
          const actions = Array.isArray(body.actions) ? body.actions : [];
          if (body.playlistId !== 'WL' || actions.length !== 1
              || !actions[0] || actions[0].action !== 'ACTION_REMOVE_VIDEO'
              || !actions[0].setVideoId) {
            sendResponse({ success: false, reason: 'refused-unexpected-edit' });
            return;
          }
          const url = `https://www.youtube.com/youtubei/v1/browse/edit_playlist?prettyPrint=false${message.apiKey ? '&key=' + encodeURIComponent(message.apiKey) : ''}`;
          const headers = {
            'Content-Type': 'application/json',
            'X-YouTube-Client-Name': '1',
            'X-Origin': 'https://www.youtube.com',
            'X-Goog-AuthUser': authUser,
          };
          if (message.clientVersion) headers['X-YouTube-Client-Version'] = message.clientVersion;
          const auth = await computeSapisidHash();
          if (auth) headers['Authorization'] = auth;
          const res = await fetch(url, {
            method: 'POST',
            headers,
            credentials: 'include',
            body: JSON.stringify(body),
            signal: controller.signal,
          });
          if (!res.ok) {
            sendResponse({ success: false, reason: 'http-' + res.status });
            return;
          }
          const data = await res.json();
          sendResponse({ success: true, data });
        } catch (e) {
          sendResponse({ success: false, reason: e.name === 'AbortError' ? 'timeout' : 'fetch-error', error: e.message });
        } finally {
          clearTimeout(timer);
        }
      })();
      return true;
    }

    if (message.type === 'QUEUE_VIDEO') {
      const card = findCardByVideoId(message.videoId);
      if (card) queueOneCard(card).catch(() => {});
    }

    if (message.type === 'WATCH_LATER_VIDEO') {
      const card = findCardByVideoId(message.videoId);
      if (card) watchLaterOneCard(card).catch(() => {});
    }
  }

  if (typeof chrome !== 'undefined' && detectContextInvalidation()) {
    contextReady = true;
    cleanup(true);
    return { cleanup };
  }
  chrome.runtime.onMessage.addListener(onMessage);
  contextReady = true;
  startContextHeartbeat();

  // Cleanup function for re-injection
  function cleanup(keepReloadNotice = false) {
    pageDisposed = true;
    invalidatePageState();
    clearWatchLaterBadges();
    clearWatchHistoryLine();
    document.removeEventListener('visibilitychange', onBulkButtonsVisibilityChange);
    clearTimeout(videoRetryTimer);
    videoRetryTimer = null;
    cancelBulkOperations();
    resetPlaylistAllWatched();
    for (const timer of contextTimers) window.clearTimeout(timer);
    contextTimers.clear();
    processQueued = false;
    queueAbort = true;
    watchLaterAbort = true;
    cancelToastWait?.();
    if (toastState.el) { toastState.el.remove(); toastState.el = null; }
    if (!keepReloadNotice) document.getElementById(reloadNoticeId)?.remove();
    observer.disconnect();
    if (recoInterval) clearInterval(recoInterval);
    if (currentVideoElement) detachPlayers();
    document.removeEventListener('playing', onVideoPlaying, true);
    document.removeEventListener('loadstart', onVideoLoadStart, true);
    document.removeEventListener('yt-navigate-start', onNavigateStart);
    document.removeEventListener('yt-navigate-finish', onNavigateFinish);
    removeHarvestUI();
    if (!contextInvalidated && chrome.runtime?.id) chrome.runtime.onMessage.removeListener(onMessage);
    if (!contextInvalidated && chrome.runtime?.id) chrome.storage.onChanged?.removeListener(onPlaylistHideChanged);
    if (!contextInvalidated && chrome.runtime?.id) chrome.storage.onChanged?.removeListener(onHideWatchLaterChanged);
    if (!contextInvalidated && chrome.runtime?.id) chrome.storage.onChanged?.removeListener(onHideOnHistoryChanged);
    historyHideToggle?.remove();
    watchLaterHideToggle?.remove();
    if (queueBtnObserver) { queueBtnObserver.disconnect(); queueBtnObserver = null; }
    if (queueAllBtn) { queueAllBtn.remove(); queueAllBtn = null; }
    if (watchLaterBtnObserver) { watchLaterBtnObserver.disconnect(); watchLaterBtnObserver = null; }
    if (watchLaterBtn) { watchLaterBtn.remove(); watchLaterBtn = null; }
    if (bulkButtonBar) { bulkButtonBar.remove(); bulkButtonBar = null; playlistHideToggle = null; }
    document.getElementById('yt-watched-hider-search-load-all')?.remove();
    globalThis._ywhOfficialSearchFilter?.removeExactToggle?.();
  }

  return { cleanup, scheduleSearchBulkRefresh };
})();
