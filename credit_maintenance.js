(function (root) {
  'use strict';
  function message(key, fallback, values) {
    return typeof historyMessage === 'function' ? historyMessage(key, fallback, values || []) : fallback;
  }
  function heldReason(reason) {
    switch (reason) {
      case 'no-evidence': return message('history_recheckNoEvidence', '記載なし');
      case 'unparsed': return message('history_recheckUnparsed', '解析できない');
      case 'conflict': return message('history_recheckConflict', '競合');
      case 'scope-mismatch': return message('history_recheckScopeMismatch', '曲・版の照合不一致');
      default: return message('history_recheckUnknown', '理由不明');
    }
  }
  function fetchFailure(reason) {
    switch (reason) {
      case 'sorry-redirect': return message('history_recheckBot', 'YouTubeのボット確認により取得できませんでした。時間を空けて再点検してください。');
      case 'video-identity-mismatch': return message('history_recheckIdentity', '取得したページの動画を照合できませんでした。対象の動画を確認してください。');
      case 'no-youtube-tab': return message('history_recheckNoTab', '利用できるYouTubeタブがありません。YouTubeタブを開いて再点検してください。');
      case 'proxy-failed': return message('history_recheckProxy', 'YouTubeタブから応答を取得できませんでした。時間を空けて再点検してください。');
      case 'no-playerResponse': return message('history_recheckNoPlayer', 'ページから動画の再生情報を取得できませんでした。');
      case 'no-videoDetails': return message('history_recheckNoDetails', 'ページから動画の詳細情報を取得できませんでした。');
      case 'no-description': return message('history_recheckNoDescription', 'ページから概要欄を取得できませんでした。');
      case 'timeout': return message('history_recheckTimeout', '取得がタイムアウトしました。時間を空けて再点検してください。');
      case 'aborted': return message('history_recheckAborted', '取得が中止されました。');
      case 'fetch-error': return message('history_recheckNetwork', '通信エラーで取得できませんでした。時間を空けて再点検してください。');
      default:
        if (/^http-\d{3}$/.test(reason || '')) {
          var code = reason.slice(5);
          return message('history_recheckHttp', 'YouTubeがHTTPエラー ' + code + ' を返しました。時間を空けて再点検してください。', [code]);
        }
        return message('history_recheckFetchFailed', '原因を特定できないため取得できませんでした。時間を空けて再点検してください。');
    }
  }
  function create(env) {
    // checked counts what this page shows; scanned holds only videos fetched here, so a
    // restored proposal is still rechecked when its video is due.
    var checked = new Set(), scanned = new Set(), snapshots = new Map(), candidates = new Map();
    var port = null, failed = 0, held = 0;
    var exports = new Map(), exportScopes = new Set();
    var exportEvidenceSize = 0;
    function storeExport(videoId, item) {
      var previous = exports.get(videoId);
      if (previous) Object.values(previous.roles).forEach(function (role) {
        exportEvidenceSize -= (role.evidence || []).reduce(function (size, line) { return size + line.length; }, 0);
      });
      // Keep the report's rows and counts, but bound evidence retained across batches.
      Object.values(item.roles).forEach(function (role) {
        var lines = [];
        (role.evidence || []).forEach(function (line) {
          var kept = line.slice(0, Math.max(0, 2097152 - exportEvidenceSize));
          if (kept.length !== line.length) item.evidenceTruncated = true;
          if (kept) lines.push(kept);
          exportEvidenceSize += kept.length;
        });
        role.evidence = lines;
      });
      exports.set(videoId, item);
    }
    var start = document.getElementById('creditRecheckStart');
    var stop = document.getElementById('creditRecheckStop');
    var includeChecked = document.getElementById('creditRecheckIncludeChecked');
    var scope = document.getElementById('creditRecheckScope');
    var limit = document.getElementById('creditRecheckLimit');
    var status = document.getElementById('creditRecheckStatus');
    var issues = document.getElementById('creditRecheckIssues');
    var copy = document.getElementById('creditRecheckCopy');
    var copyStatus = document.getElementById('creditRecheckCopyStatus');
    var save = document.getElementById('creditRecheckSave');
    var adoptAll = document.getElementById('creditRecheckAdoptAll');
    var undoAll = document.getElementById('creditRecheckUndoAll');
    var adopting = false, includeStamped = false;
    // summary() rebuilds the status line on every update, so the end-of-run note
    // is kept here and re-appended instead of being written once and overwritten.
    var runNote = '', ranThisPage = false;
    var mbToggle = document.getElementById('creditRecheckMb');
    var mbQueue = [], mbRunning = false, mbFound = 0, mbSame = 0, mbDifferent = 0;
    // Confirmed values rewritten only from a romanized name to the Japanese name
    // with the same MusicBrainz reading; applied and undone with adopt-all.
    var readingFixes = new Map();
    // Bucket checks run for every card, so the cross-proposal name index is
    // rebuilt only after a proposal is added or removed.
    var proposalVersion = 0, distinctCache = null;
    [candidates, readingFixes].forEach(function (map) {
      ['set', 'delete', 'clear'].forEach(function (method) {
        var original = map[method];
        map[method] = function () { proposalVersion++; return original.apply(map, arguments); };
      });
    });
    function distinct() {
      if (distinctCache && distinctCache.version === proposalVersion) return distinctCache.names;
      var names = root.CreditMaintenance.distinctNames(allProposals().map(function (p) {
        var record = snapshots.get(p.videoId) || {};
        return { saved: p.savedValue === undefined ? record[p.role] : p.savedValue, value: p.value, source: p.source };
      }));
      distinctCache = { version: proposalVersion, names: names };
      return names;
    }
    var storageKey = 'creditRecheckProposalsV1', storageReady = false, storageQueue = Promise.resolve(), restoring = false;
    var bucketLabels = {
      bulk: message('history_recheckBucketBulk', 'まとめて採用'),
      visual: message('history_recheckBucketVisual', '要目視'),
      adopted: message('history_recheckBucketAdopted', '採用済み')
    };
    function fixSource(fix) {
      if (fix.kind === 'source') return 'description-recheck';
      return fix.ambiguousReading ? 'musicbrainz-recheck' : 'musicbrainz-reading';
    }
    function allProposals() {
      var merged = new Map(candidates);
      readingFixes.forEach(function (fix, key) {
        merged.set(key, Object.assign({}, fix, { value: fix.to,
          source: fixSource(fix) }));
      });
      return Array.from(merged.values());
    }
    function bucketFor(item) {
      var key = item.videoId + ':' + item.role;
      var proposal = readingFixes.get(key) || candidates.get(key) || (item.candidates || [])[0] || {};
      var record = snapshots.get(item.videoId) || {};
      return root.CreditMaintenance.proposalBucket(proposal.savedValue === undefined ? record[item.role] : proposal.savedValue,
        proposal, !!(review && review.undoActions && review.undoActions.has(key)), distinct());
    }
    function bucketCounts() {
      var counts = { bulk: 0, visual: 0, adopted: 0 };
      allProposals().forEach(function (proposal) { counts[bucketFor(proposal)]++; });
      return counts;
    }
    // Opening or refreshing an unchanged list must not overwrite another tab's work.
    var queuedProposals, savedProposals = new Map();
    function proposalMap(entries) {
      return new Map(entries.filter(Boolean).map(function (p) { return [p.videoId + ':' + p.role, p]; }));
    }
    function sameProposal(a, b) {
      // Chrome may reorder object keys in storage.
      function ordered(key, value) {
        if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
        return Object.fromEntries(Object.keys(value).sort().map(function (name) { return [name, value[name]]; }));
      }
      return JSON.stringify(a, ordered) === JSON.stringify(b, ordered);
    }
    function storageError() {
      return message('history_recheckStorageError', '変更案を保存できませんでした。画面を閉じずに再試行してください。');
    }
    async function saveChanges(entries) {
      var next = proposalMap(entries);
      var changed = new Set([...savedProposals.keys(), ...next.keys()]);
      changed.forEach(function (key) {
        if (sameProposal(savedProposals.get(key), next.get(key))) changed.delete(key);
      });
      if (!changed.size) return true;
      var data = await chrome.storage.local.get(storageKey);
      var latest = proposalMap(data[storageKey] || []);
      changed.forEach(function (key) {
        if (sameProposal(latest.get(key), next.get(key))) return;
        // Do not resurrect a proposal removed since this tab last saw it.
        if (!sameProposal(latest.get(key), savedProposals.get(key))) throw Error('proposal changed');
        if (next.has(key)) latest.set(key, next.get(key));
        else latest.delete(key);
      });
      await chrome.storage.local.set({ [storageKey]: Array.from(latest.values()) });
      var stored = (await chrome.storage.local.get(storageKey))[storageKey];
      if (!Array.isArray(stored)) throw Error('missing proposals');
      var confirmed = proposalMap(stored);
      changed.forEach(function (key) {
        if (!sameProposal(confirmed.get(key), next.get(key))) throw Error('unconfirmed proposal');
      });
      savedProposals = next;
      return true;
    }
    function persist() {
      if (!storageReady || !chrome.storage) return;
      var entries = allProposals().filter(function (p) { return bucketFor(p) !== 'adopted'; }).map(function (p) {
        var record = snapshots.get(p.videoId) || {};
        if (p.savedValue === undefined) {
          p.savedValue = record[p.role] || '';
          p.savedSource = root.CreditTarget.effectiveRoleSource(record, p.role);
          var original = readingFixes.get(p.videoId + ':' + p.role) || candidates.get(p.videoId + ':' + p.role);
          Object.assign(original, { savedValue: p.savedValue, savedSource: p.savedSource });
        }
        return Object.assign({}, p, { selected: false, rev: root.CreditMaintenance.PROPOSAL_REVISION });
      });
      var snapshot = JSON.stringify(entries);
      if (snapshot === queuedProposals) return storageQueue;
      queuedProposals = snapshot;
      storageQueue = storageQueue.then(function () {
        var locks = root.navigator && root.navigator.locks;
        function run() { return saveChanges(entries); }
        return locks && locks.request ? locks.request(storageKey, run) : run();
      }).catch(function () {
        if (queuedProposals === snapshot) queuedProposals = undefined;
        copyStatus.textContent = storageError();
        return false;
      });
      return storageQueue;
    }
    async function restore() {
      if (storageReady) {
        var valid = new Set(root.CreditMaintenance.pendingProposals(allProposals(), env.getRecords(), root.CreditTarget)
          .map(function (p) { return p.videoId + ':' + p.role; }));
        [candidates, readingFixes].forEach(function (map) { map.forEach(function (p, key) {
          if (!valid.has(key) && bucketFor(p) !== 'adopted') map.delete(key);
        }); });
        review.refreshReviewList(); return;
      }
      if (restoring) return;
      if (!chrome.storage) { storageReady = true; return; }
      restoring = true; start.disabled = true;
      try {
        var data = await chrome.storage.local.get(storageKey);
        var rows = env.getRecords();
        var stored = Array.isArray(data[storageKey]) ? data[storageKey] : [];
        queuedProposals = JSON.stringify(stored);
        savedProposals = proposalMap(structuredClone(stored));
        var current = stored.filter(function (p) { return p && p.rev === root.CreditMaintenance.PROPOSAL_REVISION; });
        // A stale proposal is not shown; its video is marked due so the next pass rebuilds it.
        Array.from(new Set(stored.filter(function (p) { return p && p.rev !== root.CreditMaintenance.PROPOSAL_REVISION; })
          .map(function (p) { return p.videoId; }))).forEach(function (videoId) {
          if (typeof env.markRechecked === 'function') Promise.resolve(env.markRechecked(videoId, 'stale-proposal')).catch(function () {});
        });
        var entries = root.CreditMaintenance.pendingProposals(current, rows, root.CreditTarget);
        entries.forEach(function (p) {
          var key = p.videoId + ':' + p.role;
          if (candidates.has(key) || readingFixes.has(key)) return;
          snapshots.set(p.videoId, structuredClone(rows.find(function (r) { return r.videoId === p.videoId; })));
          // Older reading proposals carry no evidence that the role was checked.
          if ((p.kind === 'reading' || p.source === 'musicbrainz-reading') && p.ambiguousReading === undefined
            && root.CreditMaintenance.isLatinName(p.savedValue)) p.ambiguousReading = true;
          (p.kind ? readingFixes : candidates).set(key, p);
          checked.add(p.videoId);
          if (!exports.has(p.videoId)) {
            var r = snapshots.get(p.videoId), roles = {};
            ['composer', 'lyricist', 'arranger'].forEach(function (role) { roles[role] = { current: r[role] || '', evidence: [] }; });
            storeExport(p.videoId, { videoId: p.videoId, title: r.title, channel: r.channel, status: 'proposal', roles: roles });
          }
        });
        storageReady = true;
        review.refreshReviewList(); summary();
        start.disabled = !!port;
      } catch (_error) { copyStatus.textContent = message('history_recheckStorageError', '変更案を保存できませんでした。画面を閉じずに再試行してください。'); }
      finally { restoring = false; }
    }
    function mbOn() { return !!(mbToggle && mbToggle.checked); }
    // Unifying romanized names into Japanese helps Japanese readers only; other
    // languages keep names as credited. Unknown language keeps the Japanese default.
    function japaneseUi() {
      try {
        var lang = typeof historyUILanguage === 'function' ? historyUILanguage()
          : (chrome && chrome.i18n && chrome.i18n.getUILanguage ? chrome.i18n.getUILanguage() : 'ja');
        return /^ja\b/i.test(String(lang || 'ja'));
      } catch (_error) { return true; }
    }
    // Stamp letters say why a video stays held, so each held scope revisits only its kind:
    // r = a proposal to review, p = credits present but not read, n = no credit in the description.
    function heldKinds(videoId, reasons) {
      var review = ['composer', 'lyricist', 'arranger'].some(function (role) {
        var key = videoId + ':' + role;
        return (readingFixes.has(key) || candidates.has(key)) && bucketFor({ videoId: videoId, role: role }) === 'visual';
      });
      var list = reasons || [];
      return (review ? 'r' : '') + (list.some(function (reason) { return reason !== 'no-evidence'; }) ? 'p' : '')
        + (list.indexOf('no-evidence') !== -1 ? 'n' : '');
    }
    function reviewIds() {
      return new Set(allProposals().filter(function (p) { return bucketFor(p) === 'visual'; }).map(function (p) { return p.videoId; }));
    }
    function stampRecord(record, withMb, withArtist, heldReasons) {
      if (typeof env.markRechecked !== 'function') return;
      var stamp = root.CreditMaintenance.recheckStamp(record, withMb, true, withArtist, heldKinds(record.videoId, heldReasons));
      Promise.resolve(env.markRechecked(record.videoId, stamp)).catch(function () {});
    }
    var review = root.CreditReview.create({
      getRecords: function () { return Array.from(snapshots.values()); },
      getMaterials: function () { return { candidates: allProposals() }; },
      filterItem: function (item) { return item.candidates.some(function (candidate) { return /^(?:description-recheck|description-format|description-cleanup|description-nonsong|musicbrainz-recheck|musicbrainz-reading)$/.test(candidate.source); }); },
      allowReject: false,
      limit: 1500,
      emptyMessage: message('history_recheckEmpty', '再点検で見つかった変更案をここに表示します。変更案がなくても、すべて正しいと確認できたわけではありません。'),
      bucketLabels: bucketLabels,
      bucketFor: bucketFor,
      onOpen: restore,
      onRefresh: function () { if (review) { summary(); return persist(); } },
      storageError: storageError,
      saveCreditRole: function (payload) {
        var fix = readingFixes.get(payload.videoId + ':' + payload.role);
        if (fix && payload.adoptCandidate) {
          delete payload.adoptCandidate; delete payload.adoptSource;
          if (fix.kind === 'source') payload.restoreRoleSource = 'recheck';
        }
        return env.saveCreditRole(payload);
      },
      adoptSource: 'recheck',
    });
    // Preserve this page's adopted cards and undo snapshots, including when
    // the user restarts a pass over already checked videos.
    function scanRecords() {
      return env.getRecords().filter(function (record) {
        return !review.undoActions || !['composer', 'lyricist', 'arranger'].some(function (role) {
          return review.undoActions.has(record.videoId + ':' + role);
        });
      });
    }
    function controls(running) {
      start.disabled = running; scope.disabled = running; limit.disabled = running; includeChecked.disabled = running;
      stop.disabled = !running;
    }
    function ownProposal(item, value) {
      return item.candidates.length === 1 && item.candidates[0].value === value && bucketFor(item) === 'bulk';
    }
    function summary() {
      copy.disabled = checked.size === 0;
      save.disabled = copy.disabled;
      adoptAll.disabled = !!port || mbRunning || adopting || !review.adoptable(ownProposal).length;
      undoAll.disabled = !!port || adopting || !((review.lastBatch && review.lastBatch.length));
      var remaining = root.CreditMaintenance.targets(scanRecords(), scope.value, scanned, 500, root.CreditTarget, includeStamped, mbOn(), reviewIds()).length;
      status.textContent = message('history_recheckProgress',
        'このページで点検 ' + checked.size + '件／変更案 ' + candidates.size + '項目／保留 ' + held + '件／取得失敗 ' + failed + '件／未点検 ' + (remaining === 500 ? '500+' : remaining) + '件',
        [checked.size, candidates.size, held, failed, remaining === 500 ? '500+' : remaining]);
      if (mbRunning || mbFound || mbSame || mbDifferent) {
        var mbLeft = mbQueue.length + (mbRunning ? 1 : 0);
        status.textContent += ' ' + message('history_recheckMbProgress',
          'MusicBrainz照合: 残り ' + mbLeft + '件／一致 ' + mbSame + '役割／追加の変更案 ' + mbFound + '項目／名義違い ' + mbDifferent + '役割',
          [mbLeft, mbSame, mbFound, mbDifferent]);
      }
      var counts = bucketCounts();
      status.textContent += ' / ' + bucketLabels.visual + ': ' + counts.visual;
      status.style && (status.style.fontWeight = counts.visual ? 'bold' : '');
      var note = runNote;
      if (ranThisPage && !port && !mbRunning && remaining === 0) {
        note = failed
          ? message('history_recheckAllDoneFailed', '点検が完了しました。取得失敗の動画は、このページを再読み込みすると再び点検できます。')
          : message('history_recheckAllDone', '点検が完了しました。未点検の動画はありません。');
      }
      if (note) status.textContent += ' ' + note;
      if (!port) stop.disabled = !mbRunning;
    }
    // Held roles only, and only when the user opted in for this run (privacy policy).
    // The background queue keeps MusicBrainz at one request per second.
    function lookupMb(record) {
      return new Promise(function (resolve) {
        try {
          chrome.runtime.sendMessage({ type: 'enrichCreditsMb', artist: record.channel || '', title: record.title || '' }, function (response) {
            void chrome.runtime.lastError;
            resolve(response || null);
          });
        } catch (_error) { resolve(null); }
      });
    }
    function applyMb(job, response) {
      var found = response && response.success && response.candidate;
      var item = exports.get(job.record.videoId);
      if (item) {
        item.musicbrainz = found
          ? { status: 'found', mbid: found.mbid, title: found.mbTitle, stage: found.stage, review: found.manualReviewReason || '',
            composer: found.composer, lyricist: found.lyricist, arranger: found.arranger }
          : { status: response ? (response.reason || 'not-found') : 'error', error: response && response.error || '' };
      }
      // A fuzzy title match may be a different song; only strict matches count.
      if (!found || found.stage !== 'strict') return;
      // The recording's reading index also includes other roles and alternate recordings.
      function roleReadings(role) {
        var names = String(found[role] || '').split('・').map(function (name) { return name.trim(); });
        return Object.fromEntries(Object.entries(found.sortNames || {}).filter(function (entry) { return names.includes(entry[0]); }));
      }
      var notes = [];
      job.roles.forEach(function (role) {
        if (role === 'lyricist' && root.CreditMaintenance.isInstrumental(job.record.title)) return;
        var value = String(found[role] || '').split('・').join(', ');
        if (!value) return;
        var relation = root.CreditMaintenance.compareNames(job.record[role], value);
        if (item && item.roles[role]) item.roles[role].musicbrainz = relation;
        if (relation === 'same') { mbSame++; notes.push(roleLabel(role) + ': ' + message('history_recheckMbSame', '一致')); return; }
        // A romanized credit becomes the Japanese name whose reading it is;
        // any other different name (an alias, another person) is only reported.
        var reading = {};
        var unified = relation === 'different' && japaneseUi() ? root.CreditMaintenance.unifyReading(job.record[role], roleReadings(role), reading) : '';
        if (reading.ambiguous) unified = value;
        if (unified && !root.CreditMaintenance.sameContributors(unified, job.record[role])
          && root.CreditTarget.isValidCreditValue(unified, job.record.title) && !candidates.has(job.record.videoId + ':' + role)) {
          candidates.set(job.record.videoId + ':' + role, { videoId: job.record.videoId, role: role, value: unified, source: reading.ambiguous ? 'musicbrainz-recheck' : 'musicbrainz-reading',
            ambiguousReading: !!reading.ambiguous,
            sourceDetail: 'https://musicbrainz.org/recording/' + ((found.roleRecordingIds || {})[role] || found.mbid),
            evidence: 'MusicBrainz: ' + (reading.ambiguous ? '' : job.record[role] + ' = ') + unified, selected: false });
          mbFound++;
          if (reading.ambiguous) return;
          if (item && item.roles[role]) item.roles[role].musicbrainz = 'reading';
          notes.push(roleLabel(role) + ': ' + message('history_recheckMbReading', '日本語表記に統一'));
          return;
        }
        if (relation === 'different') {
          mbDifferent++;
          notes.push(roleLabel(role) + ': ' + message('history_recheckMbDifferent', '名義違い（別名義か別人の可能性） ' + value, [value]));
          return;
        }
        var key = job.record.videoId + ':' + role;
        if (candidates.has(key) || !root.CreditTarget.isValidCreditValue(value, job.record.title)) return;
        candidates.set(key, { videoId: job.record.videoId, role: role, value: value, source: 'musicbrainz-recheck',
          sourceDetail: 'https://musicbrainz.org/recording/' + ((found.roleRecordingIds || {})[role] || found.mbid),
          evidence: 'MusicBrainz: ' + found.mbTitle + (found.manualReviewReason ? ' (' + found.manualReviewReason + ')' : ''),
          selected: false });
        mbFound++;
        notes.push(roleLabel(role) + ': ' + message('history_recheckMbAdds', '追加の変更案'));
      });
      // A description that only romanizes a Japanese credit does not replace it;
      // a Japanese description of a romanized credit becomes bulk-adoptable.
      (job.readingRoles || []).forEach(function (role) {
        if (role === 'lyricist' && root.CreditMaintenance.isInstrumental(job.record.title)) return;
        var key = job.record.videoId + ':' + role, proposal = candidates.get(key);
        if (!proposal || proposal.source !== 'description-recheck') return;
        var readings = roleReadings(role), reading = {};
        root.CreditMaintenance.unifyReading(job.record[role], readings, reading);
        if (reading.ambiguous) { proposal.ambiguousReading = true; return; }
        if (!root.CreditMaintenance.sameByReading(job.record[role], proposal.value, readings)) return;
        if (root.CreditMaintenance.isLatinName(proposal.value)) {
          candidates.delete(key);
          notes.push(roleLabel(role) + ': ' + message('history_recheckMbKeepJapanese', '同じ人の日本語表記のため変更しない'));
        } else {
          proposal.source = 'musicbrainz-reading';
          proposal.ambiguousReading = false;
          notes.push(roleLabel(role) + ': ' + message('history_recheckMbReading', '日本語表記に統一'));
        }
      });
      (job.manualRoles || []).forEach(function (role) {
        if (role === 'lyricist' && root.CreditMaintenance.isInstrumental(job.record.title)) return;
        var saved = String(job.record[role] || '');
        var reading = {};
        var unified = root.CreditMaintenance.unifyReading(saved, roleReadings(role), reading);
        if (reading.ambiguous) unified = found[role].split('・').join(', ');
        if (!unified || root.CreditMaintenance.sameContributors(unified, saved)
          || !root.CreditTarget.isValidCreditValue(unified, job.record.title)) return;
        readingFixes.set(job.record.videoId + ':' + role, { videoId: job.record.videoId, role: role, from: saved, to: unified, kind: 'reading', ambiguousReading: !!reading.ambiguous });
        if (reading.ambiguous) return;
        if (item && item.roles[role]) { item.roles[role].musicbrainz = 'reading'; item.roles[role].candidate = unified; }
        notes.push(roleLabel(role) + ': ' + message('history_recheckMbReadingManual', '日本語表記に統一（確定済みの値） ' + unified, [unified]));
      });
      if (notes.length) issue(job.record, 'MusicBrainz: ' + notes.join(' / '), false);
    }
    var lookupArtistReading = root.CreditMaintenance.createArtistReadingLookup(function (name) {
      return new Promise(function (resolve) {
        try {
          chrome.runtime.sendMessage({ type: 'lookupMbArtistReading', name: name }, function (response) {
            void chrome.runtime.lastError;
            resolve(response || null);
          });
        } catch (_error) { resolve(null); }
      });
    });
    async function applyArtistReadings(job) {
      var complete = true;
      for (var role of job.artistRoles || []) {
        if (role === 'lyricist' && root.CreditMaintenance.isInstrumental(job.record.title)) continue;
        var key = job.record.videoId + ':' + role;
        var proposal = candidates.get(key);
        var saved = String(job.record[role] || '');
        var value = proposal && root.CreditMaintenance.mixedJapaneseNames(proposal.value).length ? proposal.value : saved;
        var result = await lookupArtistReading(value, true, true);
        complete = complete && result.complete;
        if (result.error) {
          var diagnostic = exports.get(job.record.videoId);
          if (diagnostic) {
            diagnostic.musicbrainz = diagnostic.musicbrainz || { status: 'fetch-error' };
            diagnostic.musicbrainz.error = result.error;
          }
        }
        if (proposal && ['description-cleanup', 'description-nonsong'].includes(proposal.source)) continue;
        if (!result.value || !result.urls.length || !root.CreditTarget.isValidCreditValue(result.value, job.record.title)) continue;
        if (root.CreditTarget.effectiveRoleSource(job.record, role) === 'manual') {
          readingFixes.set(key, { videoId: job.record.videoId, role: role, from: saved, to: result.value, kind: 'reading' });
        } else if (root.CreditMaintenance.sameContributors(saved, result.value)) {
          candidates.delete(key);
        } else {
          candidates.set(key, { videoId: job.record.videoId, role: role, value: result.value, source: 'musicbrainz-reading', ambiguousReading: false,
            sourceDetail: result.urls.join(' '), evidence: 'MusicBrainz: ' + value + ' = ' + result.value, selected: false });
          mbFound++;
        }
        var item = exports.get(job.record.videoId);
        if (item && item.roles[role]) { item.roles[role].musicbrainz = 'reading'; item.roles[role].candidate = result.value; }
      }
      return complete;
    }
    function roleLabel(role) {
      return role === 'composer' ? message('history_scripts_composer_6', '作曲')
        : role === 'lyricist' ? message('history_scripts_lyricist_7', '作詞') : message('history_scripts_arranger_8', '編曲');
    }
    async function drainMb() {
      mbRunning = true; summary();
      while (mbQueue.length) {
        var job = mbQueue.shift();
        var recording = job.roles.length || job.readingRoles.length || job.manualRoles.length;
        var response = recording ? await lookupMb(job.record) : null;
        if (recording) applyMb(job, response);
        var artistComplete = await applyArtistReadings(job);
        stampRecord(job.record, !recording || !!(response && response.success), job.artistRoles.length > 0 && artistComplete, job.held);
        review.refreshReviewList(); summary();
      }
      mbRunning = false; summary();
    }
    function issue(record, reason, isHeld) {
      if (isHeld) held++;
      var item = document.createElement('div');
      var link = document.createElement('a');
      link.href = 'https://www.youtube.com/watch?v=' + record.videoId;
      link.target = '_blank'; link.rel = 'noopener noreferrer';
      link.textContent = record.title || record.videoId;
      var note = document.createElement('span');
      note.textContent = ' — ' + reason;
      item.append(link, note); issues.appendChild(item);
    }
    var continueBox = document.getElementById('creditRecheckContinue');
    var stopRequested = false;
    function finish(activePort, text) {
      if (port !== activePort) return;
      port = null; runNote = text || ''; controls(false); env.end(); summary();
    }
    start.addEventListener('click', function () { stopRequested = false; runBatch(); });
    // A finished batch starts the next one while unchecked videos remain. A stop,
    // a YouTube-side stop (bot check, no tab) or unticking the box ends the run.
    function continueRun() {
      if (stopRequested || !continueBox || !continueBox.checked || port) return;
      if (!root.CreditMaintenance.targets(scanRecords(), scope.value, scanned, 1, root.CreditTarget, includeStamped, mbOn(), reviewIds()).length) return;
      root.setTimeout(function () { if (!stopRequested && continueBox && continueBox.checked && !port) runBatch(); }, 1500);
    }
    function runBatch() {
      if (port || review.busy.size || restoring) return;
      if (!limit.checkValidity()) { limit.reportValidity(); return; }
      var records = root.CreditMaintenance.targets(scanRecords(), scope.value, scanned, limit.value, root.CreditTarget, includeStamped, mbOn(), reviewIds());
      if (!records.length) { summary(); return; }
      if (!env.begin()) {
        status.textContent = message('history_enrich_busy', '他のメンテナンス処理が実行中'); return;
      }
      var batch = new Map(records.map(function (record) { return [record.videoId, structuredClone(record)]; }));
      var batchScope = scope.value;
      var activePort;
      try { activePort = chrome.runtime.connect({ name: 'recheck-credits' }); }
      catch (_error) { env.end(); status.textContent = message('history_recheckConnection', '接続できませんでした。拡張を再読み込みしてから再試行してください。'); return; }
      port = activePort; runNote = ''; ranThisPage = true; controls(true); summary();
      activePort.onMessage.addListener(function (data) {
        if (port !== activePort) return;
        if (data.type === 'PROGRESS') {
          var record = batch.get(data.videoId);
          if (!record) return;
          checked.add(record.videoId); scanned.add(record.videoId);
          var result = data.result;
          if (result && result.ok) {
            ['composer', 'lyricist', 'arranger'].forEach(function (role) {
              var key = record.videoId + ':' + role;
              candidates.delete(key); readingFixes.delete(key);
              if (review.undoActions) review.undoActions.delete(key);
            });
            snapshots.set(record.videoId, record);
          }
          storeExport(record.videoId, root.CreditMaintenance.exportItem(record, result, root.CreditTarget));
          exportScopes.add(batchScope);
          copyStatus.textContent = '';
          // Only a successful fetch counts as checked; failures stay targets. With
          // MusicBrainz on, a queued video is stamped once its lookup finishes.
          var stampLater = false, heldRoles = [], heldReasons = [];
          if (!result || !result.ok) {
            failed++;
            issue(record, fetchFailure(result && result.reason), false);
          } else {
            var proposed = root.CreditMaintenance.candidates(record, result, root.CreditTarget);
            var changed = new Set(proposed.map(function (candidate) { return candidate.role; }));
            if (proposed.length) {
              // Keep the fetched snapshot for the DB compare-and-swap; refreshing
              // history while scanning must not silently approve a newer value.
              
              proposed.forEach(function (candidate) { candidates.set(candidate.videoId + ':' + candidate.role, candidate); });
            }
            var maintenance = result.maintenance || {};
            var roleLabels = {
              composer: message('history_scripts_composer_6', '作曲'),
              lyricist: message('history_scripts_lyricist_7', '作詞'),
              arranger: message('history_scripts_arranger_8', '編曲')
            };
            heldRoles = ['composer', 'lyricist', 'arranger'].filter(function (role) {
              return !root.CreditTarget.creditIsBlank(record[role]) && root.CreditTarget.effectiveRoleSource(record, role) !== 'manual'
                && !changed.has(role) && !(maintenance.credits || {})[role];
            }).map(function (role) {
              heldReasons.push((maintenance.reasons || {})[role] || 'unknown');
              var reason = heldReason((maintenance.reasons || {})[role]);
              if (root.CreditMaintenance.namesOnTopicLine(record[role], maintenance.topicNames)) {
                reason += message('history_recheckTopicNames', '（概要欄に名前あり・役割は未確認）');
              }
              return message('history_recheckRoleReason', roleLabels[role] + ': ' + reason, [roleLabels[role], reason]);
            });
            if (heldRoles.length) issue(record, heldRoles.join(' / '), true);
            // A confirmed value exactly backed by this description (typically one
            // adopted earlier) can return to the recheck source; its value is kept.
            ['composer', 'lyricist', 'arranger'].forEach(function (role) {
              var parsed = (maintenance.credits || {})[role];
              if (root.CreditTarget.effectiveRoleSource(record, role) === 'manual' && parsed
                && root.CreditMaintenance.sameContributors(parsed, record[role])) {
                readingFixes.set(record.videoId + ':' + role, { videoId: record.videoId, role: role, from: record[role], to: record[role], kind: 'source' });
              }
            });
            var mbRoles = ['composer', 'lyricist', 'arranger'].filter(function (role) {
              return !root.CreditTarget.creditIsBlank(record[role]) && root.CreditTarget.effectiveRoleSource(record, role) !== 'manual'
                && !changed.has(role) && !(maintenance.credits || {})[role];
            });
            var readingRoles = !japaneseUi() ? [] : proposed.filter(function (candidate) {
              return root.CreditMaintenance.compareNames(record[candidate.role], candidate.value) === 'different'
                && root.CreditMaintenance.isLatinName(record[candidate.role]) !== root.CreditMaintenance.isLatinName(candidate.value);
            }).map(function (candidate) { return candidate.role; });
            var manualRoles = !japaneseUi() ? [] : ['composer', 'lyricist', 'arranger'].filter(function (role) {
              return root.CreditTarget.effectiveRoleSource(record, role) === 'manual' && root.CreditMaintenance.isLatinName(String(record[role] || ''));
            });
            var artistRoles = !japaneseUi() ? [] : ['composer', 'lyricist', 'arranger'].filter(function (role) {
              var proposal = candidates.get(record.videoId + ':' + role);
              return root.CreditMaintenance.mixedJapaneseNames(record[role]).length
                || (proposal && root.CreditMaintenance.mixedJapaneseNames(proposal.value).length);
            });
            // Mixed fields must pass the exact artist-name ambiguity check;
            // recording relations alone must not bypass that check.
            mbRoles = mbRoles.filter(function (role) { return artistRoles.indexOf(role) === -1; });
            readingRoles = readingRoles.filter(function (role) { return artistRoles.indexOf(role) === -1; });
            if (mbOn() && (mbRoles.length || readingRoles.length || manualRoles.length || artistRoles.length)) {
              stampLater = true;
              mbQueue.push({ record: record, roles: mbRoles, readingRoles: readingRoles, manualRoles: manualRoles, artistRoles: artistRoles, held: heldReasons });
              if (!mbRunning) drainMb();
            }
          }
          if (result && result.ok && !stampLater) stampRecord(record, mbOn(), false, heldReasons);
          review.refreshReviewList(); summary(); return;
        }
        if (data.type === 'DONE') {
          var halted = data.aborted || data.stopped;
          finish(activePort, halted
            ? message('history_recheckStopped', '点検を停止しました。取得済みの変更案は確認できます。')
            : message('history_recheckDone', 'この範囲の点検が完了しました。続けると未点検の動画を調べます。'));
          if (!halted) continueRun();
        } else if (data.type === 'ERROR') {
          finish(activePort, message('history_recheckConnection', '接続できませんでした。拡張を再読み込みしてから再試行してください。'));
        }
      });
      activePort.onDisconnect.addListener(function () {
        finish(activePort, message('history_recheckDisconnected', '通信が終了しました。取得済みの変更案は残っています。未点検分は再開できます。'));
      });
      activePort.postMessage({ type: 'START', videoIds: records.map(function (record) { return record.videoId; }) });
    }
    stop.addEventListener('click', function () {
      stopRequested = true;
      mbQueue.length = 0;
      if (port) { port.postMessage({ type: 'ABORT' }); stop.disabled = true; }
      summary();
    });
    adoptAll.addEventListener('click', async function () {
      var reviewCount = review.adoptable(ownProposal).length;
      if (port || mbRunning || adopting || !reviewCount) return;
      var counts = bucketCounts();
      var question = message('history_recheckBucketConfirm',
        'まとめて採用 ' + reviewCount + '件を採用します。要目視 ' + counts.visual + '件は残ります。よろしいですか？', [reviewCount, counts.visual]);
      if (typeof root.confirm === 'function' && !root.confirm(question)) return;
      adopting = true; summary();
      copyStatus.textContent = message('history_recheckAdoptAllRunning', 'まとめて採用しています。');
      try {
        var result = reviewCount ? await review.adoptAll(ownProposal) : { targets: 0, adopted: 0, failed: 0 };
        if (await storageQueue === false) { copyStatus.textContent = storageError(); return; }
        copyStatus.textContent = result.failed
          ? message('history_recheckAdoptAllPartial', result.adopted + '件を採用しました。採用できなかった' + result.failed + '件は一覧に残っています。', [result.adopted, result.failed])
          : message('history_recheckAdoptAllDone', result.adopted + '件を採用しました。', [result.adopted]);
      } catch (_error) {
        copyStatus.textContent = message('history_recheckAdoptAllFailure', 'まとめて採用を完了できませんでした。一覧で状態を確認してください。');
      } finally {
        adopting = false; summary();
      }
    });
    undoAll.addEventListener('click', async function () {
      var batchSize = ((review.lastBatch && review.lastBatch.length) || 0);
      if (port || adopting || !batchSize) return;
      if (typeof root.confirm === 'function' && !root.confirm(message('history_recheckUndoAllConfirm',
        'まとめて採用した ' + batchSize + '件を元に戻します。よろしいですか？', [batchSize]))) return;
      adopting = true; summary();
      copyStatus.textContent = message('history_recheckUndoAllRunning', 'まとめて元に戻しています。');
      try {
        var result = review.lastBatch && review.lastBatch.length ? await review.undoBatch() : { targets: 0, undone: 0, failed: 0 };
        if (await storageQueue === false) { copyStatus.textContent = storageError(); return; }
        copyStatus.textContent = result.failed
          ? message('history_recheckUndoAllPartial', result.undone + '件を元に戻しました。戻せなかった' + result.failed + '件はその後に値が変わっています。', [result.undone, result.failed])
          : message('history_recheckUndoAllDone', result.undone + '件を元に戻しました。', [result.undone]);
      } catch (_error) {
        copyStatus.textContent = message('history_recheckUndoAllFailure', 'まとめて元に戻すことを完了できませんでした。一覧で状態を確認してください。');
      } finally {
        adopting = false; summary();
      }
    });
    if (mbToggle) mbToggle.addEventListener('change', summary);
    // Checking it starts the pass over from the beginning; nothing runs until Start.
    includeChecked.addEventListener('change', function () {
      if (port) { includeChecked.checked = includeStamped; return; }
      includeStamped = includeChecked.checked;
      if (includeStamped) { checked.clear(); scanned.clear(); }
      copyStatus.textContent = ''; summary();
    });
    function buildReport() {
      // Keep the latest snapshot for every video seen on this page, even
      // after resetting the target queue. Proposals count roles; held/failed
      // count videos, and a proposed video may also have a held role.
      var items = structuredClone(Array.from(exports.values()));
      var counts = { checked: items.length, proposals: allProposals().length, adoptable: 0, held: 0, failed: 0 };
      items.forEach(function (item) {
        Object.keys(item.roles).forEach(function (role) {
          var key = item.videoId + ':' + role, fix = readingFixes.get(key), candidate = candidates.get(key);
          var entry = fix || candidate;
          var bucket = entry && bucketFor(entry);
          var proposal = entry ? { value: fix ? fix.to : candidate.value,
            source: fix ? fixSource(fix) : candidate.source,
            bucket: bucket, adoptable: bucket === 'bulk' } : null;
          item.roles[role].proposal = proposal;
          if (proposal && proposal.adoptable) counts.adoptable++;
        });
        if (item.status === 'failed') counts.failed++;
        if (Object.values(item.roles).some(function (role) { return !!role.heldReason; })) counts.held++;
      });
      return { version: chrome.runtime.getManifest().version, exportedAt: new Date().toISOString(),
        scope: exportScopes.has('all') ? 'all' : 'remix', counts: counts, items: items };
    }
    copy.addEventListener('click', async function () {
      if (!checked.size) return;
      try {
        await root.navigator.clipboard.writeText(JSON.stringify(buildReport(), null, 2));
        copyStatus.textContent = message('history_recheckCopySuccess', '結果をコピーしました。');
      } catch (_error) {
        copyStatus.textContent = message('history_recheckCopyFailure', '結果をコピーできませんでした。');
      }
    });
    // A fixed folder under Downloads, so a saved report can be found by path.
    save.addEventListener('click', async function () {
      if (!checked.size) return;
      var url = '';
      try {
        var d = new Date(), pad = function (n) { return String(n).padStart(2, '0'); };
        var stamp = d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds());
        url = root.URL.createObjectURL(new root.Blob([JSON.stringify(buildReport(), null, 2)], { type: 'application/json' }));
        await new Promise(function (resolve, reject) {
          chrome.downloads.download({ url: url, filename: 'youtube-watched-hider-reports/credit-recheck-' + stamp + '.json',
            conflictAction: 'uniquify', saveAs: false }, function (downloadId) {
            var error = chrome.runtime.lastError;
            if (error || downloadId == null) reject(new Error(error ? error.message : 'no download id'));
            else resolve(downloadId);
          });
        });
        copyStatus.textContent = message('history_recheckSaveSuccess', '結果をダウンロードフォルダの youtube-watched-hider-reports に保存しました。');
      } catch (_error) {
        copyStatus.textContent = message('history_recheckSaveFailure', '結果を保存できませんでした。');
      } finally {
        if (url) root.setTimeout(function () { root.URL.revokeObjectURL(url); }, 60000);
      }
    });
    scope.addEventListener('change', summary);
    document.getElementById('creditReviewOpen').addEventListener('click', summary);
    var filters = document.getElementById('creditReviewFilters');
    filters.textContent = '';
    ['all', 'bulk', 'visual', 'adopted'].forEach(function (bucket) {
      var button = document.createElement('button');
      button.type = 'button'; button.className = 'sort-btn credit-review-filter';
      button.dataset.creditReviewState = bucket;
      var label = document.createElement('span');
      label.textContent = (bucketLabels[bucket] || message('history_all', 'すべて')) + ' ';
      var count = document.createElement('span'); count.dataset.creditReviewCount = bucket;
      button.append(label, count); filters.appendChild(button);
    });

    controls(false);
    copy.disabled = true;
    save.disabled = true;
    adoptAll.disabled = true;
    undoAll.disabled = true;
    review.restoreProposals = restore;
    review.buildReport = buildReport;
    return review;
  }
  root.CreditMaintenanceUI = { create: create };
})(typeof window !== 'undefined' ? window : globalThis);
