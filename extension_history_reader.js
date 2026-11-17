// Read-only exports for extension pages. All mutations still go through background.
var ExtensionHistoryReader = (() => {
  async function readEnvelope(source = 'manual') {
    if (typeof WatchedDB === 'undefined' || typeof CreditTarget === 'undefined') {
      throw new Error('Direct history reader unavailable');
    }
    let timer;
    try {
      return await Promise.race([
        (async () => {
          const { likedSyncMeta, nonRoleNames } = await new Promise((resolve, reject) => {
            chrome.storage.local.get({ likedSyncMeta: null, nonRoleNames: {} }, (data) => {
              const error = chrome.runtime.lastError;
              if (error) reject(new Error(error.message));
              else resolve(data);
            });
          });
          return WatchedDB.exportAll({
            source,
            likedSyncMeta,
            nonRoleNames: CreditTarget.normalizeNonRoleNames(nonRoleNames),
            appVersion: chrome.runtime.getManifest().version,
          });
        })(),
        // Leave time for fallback within history.js's existing 5s deadline.
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error('Direct history read timed out')), 1500);
        }),
      ]);
    } finally {
      clearTimeout(timer);
    }
  }
  return { readEnvelope };
})();
