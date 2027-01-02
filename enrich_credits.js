// Enrich Credits UI controller for history.html.
// Keeps candidate state in memory; IndexedDB writes go through DB_RPC operations.
(function () {
  'use strict';

  // Resolve lazily because history.js is loaded after this script.
  function scriptMessage(key, fallback, substitutions = []) {
    return typeof historyMessage === 'function'
      ? historyMessage(key, fallback, substitutions) : fallback;
  }

  const AUTO_SIM_THRESHOLD = 0.95;
  const REVIEW_SIM_THRESHOLD = 0.85;
  const RENDER_CHUNK_SIZE = 50;
  // 手動確認も自動候補と同じく分割して描く。実測 13,475件を一度に描くと
  // JS 2.0秒 + レイアウト 10.5秒 の間ブラウザが固まる（DOM 約60万ノード）。
  const MANUAL_CHUNK_SIZE = 50;

  // DESIGN_enrich_credits.md test-case hooks:
  // Case 1: createRuleCandidate() returns source="rule", sim=null, selected=true.
  // Case 2: candidateFromSong() requires both sim >= 0.95 and source-provided auto eligibility.
  //         MusicBrainz only grants that eligibility to identity-checked strict matches.
  // Case 3: 0.85 <= sim < 0.95 stays selected=false; renderCandidateRow() creates a youtu.be link.
  // Case 4: candidateFromSong() returns null when sim < 0.85.
  // Case 6: needsCreditEnrichment() is the extraction gate — role-unit now, so a row with
  //         SOME roles filled (composer set, arranger blank) is still enriched (was: all-or-nothing).
  // Case 7: renderTabs() only sees channels present in candidatesByChannel, so zero-hit channels are hidden.
  // Case 8: generateCandidates() no longer short-circuits after a rule match — remaining missing roles
  //         flow through same-song donors to MusicBrainz per video (role-unit waterfall).

  function unwrapWatchedRecords(data) {
    if (Array.isArray(data)) return data;
    if (data && typeof data === 'object' && data.schemaVersion === 2 && Array.isArray(data.watchedVideos)) return data.watchedVideos;
    if (data && typeof data === 'object' && Array.isArray(data.records)) return data.records;
    return [];
  }

  function isBlank(value) {
    return value == null || String(value).trim() === '';
  }

  function isUnassignedCreditRecord(record) {
    return !!(record && record.creditsRaw && isBlank(record.composer) && isBlank(record.lyricist) && isBlank(record.arranger));
  }

  const CREDIT_ROLES = ['composer', 'lyricist', 'arranger'];
  const CREDIT_ROLE_LABELS = Object.freeze({ get composer() { return scriptMessage('history_scripts_composer_6', '作曲'); }, get lyricist() { return scriptMessage('history_scripts_lyricist_7', '作詞'); }, get arranger() { return scriptMessage('history_scripts_arranger_8', '編曲'); } });
  const CREDIT_ROLE_SEARCH_LABELS = Object.freeze({ composer: '作曲者', lyricist: '作詞者', arranger: '編曲者' });
  const CREDIT_SOURCE_LABELS = Object.freeze({
    get topic() { return scriptMessage('history_scripts_topic_description_42', 'Topic 概要欄'); }, get general() { return scriptMessage('history_scripts_video_description_43', '一般動画の概要欄'); },
    get 'enrich:rule'() { return scriptMessage('history_scripts_fixed_rule_44', '固定ルール'); }, get 'enrich:same-song'() { return scriptMessage('history_scripts_another_video_of_the_same_song_45', '同一楽曲の別動画'); },
    'enrich:mb': 'MusicBrainz', get recheck() { return scriptMessage('history_scripts_recheck_source', '再点検'); }, get manual() { return scriptMessage('history_scripts_manual_entry_46', '手動入力'); },
    get ''() { return scriptMessage('history_scripts_no_source_47', '由来なし'); },
  });

  // Role-unit gap detection (HANDOFF §3.1 / DESIGN B-1). Replaces the old
  // whole-video gate: a record with composer filled but arranger blank is now
  // "missing arranger" instead of "already assigned / skip".
  function getMissingCreditRoles(record) {
    return CREDIT_ROLES.filter((role) => isBlank(record && record[role]));
  }

  // Enrichment eligibility. requireRawHint keeps the conservative music-signal
  // gate (only records whose description carried credit-like text) so switching
  // to role-unit judgement does not suddenly target every non-music video.
  function needsCreditEnrichment(record, { requireRawHint = true } = {}) {
    if (!record) return false;
    if (window.CreditTarget && typeof window.CreditTarget.hasCurrentEnrichmentNotFound === 'function'
      && window.CreditTarget.hasCurrentEnrichmentNotFound(record)) return false;
    if (getMissingCreditRoles(record).length === 0) return false;
    if (!requireRawHint) return true;
    return !isBlank(record.creditsRaw);
  }

  function getEnrichmentPreCount(records) {
    const targets = (Array.isArray(records) ? records : []).filter((record) => needsCreditEnrichment(record));
    return {
      videoCount: targets.length,
      channelCount: new Set(targets.map((record) => record.channel || '(no channel)')).size,
    };
  }

  function getLimitedVideoCount(videoCount, limit) {
    const count = Math.max(0, Math.floor(Number(videoCount) || 0));
    if (limit == null) return count;
    const parsedLimit = Math.floor(Number(limit));
    return Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(count, parsedLimit) : count;
  }

  // Channel-name retry plus three recordings with three works each: 2 + 3 * 4.
  // The title-only fallback still inspects one recording: at most 3 + 4.
  const ENRICH_REQUESTS_PER_VIDEO_MIN = 1;
  const ENRICH_REQUESTS_PER_VIDEO_MAX = 14;

  function estimateEnrichmentMinutes(videoCount, rateLimitMs, minimumRequestCount = null) {
    const count = Math.max(0, Math.floor(Number(videoCount) || 0));
    const interval = Math.max(0, Number(rateLimitMs) || 0);
    if (!count || !interval) return { minMinutes: 0, maxMinutes: 0 };
    const minRequests = minimumRequestCount == null
      ? count * ENRICH_REQUESTS_PER_VIDEO_MIN
      : Math.max(0, Math.floor(Number(minimumRequestCount) || 0));
    const estimateForRequestCount = (requestCount) => (
      requestCount ? Math.max(1, Math.ceil((requestCount * interval) / 60000)) : 0
    );
    return {
      minMinutes: estimateForRequestCount(minRequests),
      maxMinutes: estimateForRequestCount(count * ENRICH_REQUESTS_PER_VIDEO_MAX),
    };
  }

  function buildEnrichmentConfirmText(preCount, rateLimitMs, limit = null, minimumRequestCount = null, sameSongCount = 0) {
    const videoCount = Number(preCount && preCount.videoCount) || 0;
    const channelCount = Number(preCount && preCount.channelCount) || 0;
    const processCount = getLimitedVideoCount(videoCount, limit);
    const { minMinutes, maxMinutes } = estimateEnrichmentMinutes(processCount, rateLimitMs, minimumRequestCount);
    const maxRequests = processCount * ENRICH_REQUESTS_PER_VIDEO_MAX;
    return scriptMessage('history_scripts_match_1_videos_2_channels_against_fixed_rules_and_mu_212', `${videoCount}動画 / ${channelCount}チャンネルを固定ルールとMusicBrainzで照合します。`, [videoCount, channelCount])
      + scriptMessage('history_scripts_processing_1_items_estimated_time_about_2_3_minutes_213', ` 処理予定 ${processCount}件、推定所要時間 約${minMinutes}〜${maxMinutes}分`, [processCount, minMinutes, maxMinutes])
      + scriptMessage('history_scripts_up_to_about_1_requests_214', `（最大 約${maxRequests} 回の通信）。`, [maxRequests])
      + (sameSongCount
        ? scriptMessage('history_scripts_copy_1_items_from_other_videos_of_the_same_song_with_215', ` 同一楽曲の別動画から ${sameSongCount}件を通信なしで転記します。`, [sameSongCount])
        : '');
  }

  function limitEnrichmentGroups(groups, limit) {
    if (limit == null) return groups;
    let remaining = Math.max(0, Math.floor(Number(limit) || 0));
    const limited = new Map();
    for (const [channel, videos] of groups) {
      if (!remaining) break;
      const selected = videos.slice(0, remaining);
      if (selected.length) limited.set(channel, selected);
      remaining -= selected.length;
    }
    return limited;
  }

  // A limited run spends its slots on videos that can still produce a result
  // (a channel rule applies or MusicBrainz is due); videos in MusicBrainz
  // cooldown only fill what is left. An unlimited run is unchanged.
  function limitEnrichmentGroupsByDue(groups, limit, isDue) {
    if (limit == null || typeof isDue !== 'function') return limitEnrichmentGroups(groups, limit);
    let remaining = Math.max(0, Math.floor(Number(limit) || 0));
    const picked = new Map();
    for (const pass of [true, false]) {
      for (const [channel, videos] of groups) {
        for (const video of videos) {
          if (!remaining) break;
          if (isDue(channel, video) !== pass) continue;
          if (!picked.has(channel)) picked.set(channel, new Set());
          picked.get(channel).add(video);
          remaining--;
        }
      }
    }
    const limited = new Map();
    for (const [channel, videos] of groups) {
      const chosen = picked.get(channel);
      if (chosen) limited.set(channel, videos.filter((video) => chosen.has(video)));
    }
    return limited;
  }

  // Conservative: unknown or rule channels count as due, and the raw missing
  // roles (a superset of what is left after local passes) are checked.
  function createMbDueCheck(ruleChannels, ignoreCooldown, now) {
    const api = window.CreditTarget;
    return (channel, video) => {
      if (ruleChannels && ruleChannels.has(channel)) return true;
      if (!api || typeof api.shouldQueryMb !== 'function') return true;
      return api.shouldQueryMb(video, { artist: cleanArtistFromChannel(channel), title: (video && video.title) || '',
        missingRoles: getMissingCreditRoles(video), now, ignoreCooldown: ignoreCooldown === true });
    };
  }

  // Which of the still-missing roles does this candidate actually fill? Drives
  // (a) whether a candidate is worth adding and (b) which roles to drop from the
  // remaining set so the next source only chases what is still blank.
  function coveredNeededRoles(candidate, missing) {
    const has = missing instanceof Set ? (r) => missing.has(r) : (r) => (missing || []).includes(r);
    return CREDIT_ROLES.filter((role) => has(role) && candidate && !isBlank(candidate[role]));
  }

  function sharedMissingCreditRoles(record) {
    const api = window.CreditTarget;
    return api && typeof api.getMissingCreditRoles === 'function'
      ? api.getMissingCreditRoles(record)
      : getMissingCreditRoles(record);
  }

  function buildManualSearchQuery(record, role) {
    const api = window.CreditTarget;
    const title = String(record && record.title || '').trim();
    const channel = String(record && record.channel || '').trim();
    const artist = api && typeof api.stripTopicChannelSuffix === 'function'
      ? api.stripTopicChannelSuffix(channel)
      : channel.replace(/\s*-\s*(?:topic|トピック)\s*$/iu, '').trim();
    return [title, artist, CREDIT_ROLE_SEARCH_LABELS[role] || ''].filter(Boolean).join(' ');
  }

  function manualRecordMatchesSearch(record, search) {
    const needle = String(search || '').normalize('NFKC').trim().toLocaleLowerCase();
    if (!needle) return true;
    return ['title', 'channel', 'videoId'].some((field) => String(record && record[field] || '')
      .normalize('NFKC').toLocaleLowerCase().includes(needle));
  }

  function getManualReviewRows(records, search = '') {
    const api = window.CreditTarget;
    return (Array.isArray(records) ? records : []).filter((record) => {
      if (!record) return false;
      // A video completed by hand stays listed so its manual entries can still be edited or removed.
      const hasManualRole = !!(api && typeof api.effectiveRoleSource === 'function')
        && CREDIT_ROLES.some((role) => api.effectiveRoleSource(record, role) === 'manual');
      if (sharedMissingCreditRoles(record).length === 0 && !hasManualRole) return false;
      const hasContext = !isBlank(record.creditsRaw)
        || CREDIT_ROLES.some((role) => !isBlank(record[role]));
      return hasContext && manualRecordMatchesSearch(record, search);
    });
  }

  // Use exactly the analyzer's definition: any assigned role removes the video.
  function unassignedNames(record) {
    const api = window.CreditTarget;
    if (!record || !record.creditsRaw || CREDIT_ROLES.some(role => record[role])) return [];
    return api.splitCreditField(record.creditsRaw).filter(name => api.rawCreditKind(name, record) === 'unknown');
  }

  // Name review also includes partially credited songs; automatic donor matching
  // keeps using the analyzer-compatible unassignedNames above.
  function manualUnassignedNames(record) {
    const api = window.CreditTarget;
    if (!record || !record.creditsRaw || !CREDIT_ROLES.some(role => isBlank(record[role]))) return [];
    // Topic lines repeat a name once per role it holds, so a name stays reviewable
    // until it fills as many role fields as it is listed.
    const placed = new Map();
    for (const role of CREDIT_ROLES) {
      for (const key of new Set(api.splitCreditField(record[role]).map(api.creditNameKey))) {
        placed.set(key, (placed.get(key) || 0) + 1);
      }
    }
    const listed = new Map();
    for (const name of api.splitCreditField(record.creditsRaw)) {
      if (api.rawCreditKind(name, record) !== 'unknown') continue;
      const key = api.creditNameKey(name);
      if (!listed.has(key)) listed.set(key, { name, count: 0 });
      listed.get(key).count++;
    }
    return [...listed].filter(([key, item]) => item.count > (placed.get(key) || 0)).map(([, item]) => item.name);
  }

  function getManualNameGroups(records, search = '') {
    const api = window.CreditTarget;
    const groups = new Map();
    for (const record of records || []) {
      if (!manualRecordMatchesSearch(record, search)) continue;
      for (const name of manualUnassignedNames(record)) {
        const key = api.creditNameKey(name);
        if (!groups.has(key)) groups.set(key, { key, name, records: [], references: [] });
        const group = groups.get(key);
        if (!group.records.some(row => row.videoId === record.videoId)) group.records.push(record);
      }
    }
    for (const record of records || []) {
      for (const role of CREDIT_ROLES) {
        for (const key of new Set(api.splitCreditField(record[role]).map(api.creditNameKey))) {
          if (groups.has(key)) groups.get(key).references.push({ role, record });
        }
      }
    }
    return [...groups.values()].sort((a, b) => b.records.length - a.records.length || a.name.localeCompare(b.name));
  }

  function validateManualCreditInput(value, options = {}) {
    const allowBlank = options.allowBlank === true;
    const text = typeof value === 'string' ? value.trim() : '';
    if (!text) return allowBlank
      ? { valid: true, reason: '', hint: '' }
      : { valid: false, reason: scriptMessage('history_scripts_name_is_empty_48', '名前が空です。'), hint: scriptMessage('history_scripts_enter_a_composer_lyricist_or_arranger_name_49', '作曲者・作詞者・編曲者の名前を入力してください。') };
    if (Array.from(text).length > 60) return { valid: false, reason: scriptMessage('history_scripts_name_is_too_long_50', '名前が長すぎます。'), hint: scriptMessage('history_scripts_use_no_more_than_60_characters_51', '60文字以内の名前に短くしてください。') };
    if (/(?:https?:)?\/\/|(?:^|\s)www\.|(?:[a-z0-9-]+\.)+(?:com|net|org|jp|co|io|tv|me)(?:\/|$)/iu.test(text)) return { valid: false, reason: scriptMessage('history_scripts_urls_and_domains_cannot_be_saved_52', 'URLやドメインは保存できません。'), hint: scriptMessage('history_scripts_enter_only_a_person_or_group_name_without_links_53', 'リンクではなく人物・グループ名だけを入力してください。') };
    if (/^@[\p{L}\p{N}_.-]+$/u.test(text)) return { valid: false, reason: scriptMessage('history_scripts_a_handle_alone_cannot_be_saved_54', 'ハンドル名だけでは保存できません。'), hint: scriptMessage('history_scripts_enter_the_full_name_without_55', '@を除いた正式な名前を入力してください。') };
    if (/copyright\s+control|all\s+rights\s+reserved/iu.test(text)) return { valid: false, reason: scriptMessage('history_scripts_rights_management_placeholders_cannot_be_saved_56', '権利管理用の仮名は保存できません。'), hint: scriptMessage('history_scripts_check_the_actual_name_in_the_credits_57', 'クレジットに記載された実名を確認してください。') };
    if (/(?:作詞(?:家|者)?|作曲(?:家|者)?|編曲(?:家|者)?|lyrics?(?:\s+by)?|compos(?:ed\s+by|er)|arrang(?:ed\s+by|er))\s*[:：]?/iu.test(text)) return { valid: false, reason: scriptMessage('history_scripts_values_containing_role_labels_cannot_be_saved_58', '役割ラベルを含む値は保存できません。'), hint: scriptMessage('history_scripts_remove_role_labels_such_as_composer_and_enter_only_t_59', '「作曲:」などを除き、名前だけを入力してください。') };
    const api = window.CreditTarget;
    if (!api || typeof api.isValidCreditValue !== 'function' || !api.isValidCreditValue(value)) return { valid: false, reason: scriptMessage('history_scripts_this_value_cannot_be_saved_60', 'この値は保存できません。'), hint: scriptMessage('history_scripts_enter_only_the_name_without_symbols_or_control_chara_61', '記号や制御文字を除き、名前だけを入力してください。') };
    return { valid: true, reason: '', hint: '' };
  }

  // Blank every role a candidate was NOT accepted for, so a source picked only
  // for (say) the lyricist cannot smuggle its composer value into display,
  // export, or the force-write commit (DESIGN B-2 "fill missing roles only").
  function limitCandidateToRoles(candidate, roles) {
    const limited = Object.assign({}, candidate);
    for (const role of CREDIT_ROLES) {
      if (!roles.includes(role)) limited[role] = '';
    }
    return limited;
  }

  // Pure reference for the source waterfall (HANDOFF §3.2/§3.3, DESIGN B-3/B-6):
  // consult sources in order, each fills only roles still missing, stop once
  // nothing is missing. The live generateCandidates() mirrors this decision rule
  // (including limitCandidateToRoles) but fetches lazily per source; this pure
  // form is what the tests pin to.
  function waterfallAccept(initialMissing, sourceCandidates) {
    const missing = new Set(initialMissing);
    const accepted = [];
    for (const entry of sourceCandidates || []) {
      if (!missing.size) break;
      const candidate = entry && entry.candidate;
      if (!candidate) continue;
      const roles = coveredNeededRoles(candidate, missing);
      if (!roles.length) continue;
      accepted.push({ id: entry.id, candidate: limitCandidateToRoles(candidate, roles), roles });
      roles.forEach((role) => missing.delete(role));
    }
    return { accepted, remaining: Array.from(missing) };
  }

  function cleanArtistFromChannel(channel) {
    return window.CreditTarget.stripTopicChannelSuffix(channel);
  }

  // Keep the progress line on one row; count by code point so surrogate pairs
  // are not split mid-character.
  function truncateProgressTitle(value, limit = 30) {
    const chars = Array.from(String(value == null ? '' : value).trim());
    return chars.length > limit ? `${chars.slice(0, limit).join('')}…` : chars.join('');
  }

  function getMbCacheKey(channel, title, missingRoles = CREDIT_ROLES) {
    const roles = CREDIT_ROLES.filter(role => missingRoles.includes(role));
    return `${cleanArtistFromChannel(channel)}\n${title}\n${roles.join(',')}`;
  }

  function getMinimumEnrichmentRequestCount(groups, rules, mbCache, records, opts = {}) {
    const ruleByChannel = new Map((rules || []).map((rule) => [rule.channel, rule]));
    const sameSongDonorIndex = createSameSongDonorIndex(records || []);
    const api = window.CreditTarget;
    const now = typeof opts.now === 'number' ? opts.now : Date.now();
    let requestCount = 0;
    for (const [channel, videos] of groups || []) {
      const rule = ruleByChannel.get(channel);
      for (const video of videos) {
        const missing = new Set(getMissingCreditRoles(video));
        if (rule) {
          coveredNeededRoles(createRuleCandidate(video, rule), missing)
            .forEach((role) => missing.delete(role));
        }
        coveredNeededRoles(createSameSongDonorCandidate(video, sameSongDonorIndex), missing)
          .forEach((role) => missing.delete(role));
        if (!missing.size) continue;
        const title = video.title || '';
        const artist = cleanArtistFromChannel(channel);
        const eligible = !api || typeof api.shouldQueryMb !== 'function'
          || api.shouldQueryMb(video, {
            artist,
            title,
            missingRoles: Array.from(missing),
            now,
            ignoreCooldown: opts.ignoreCooldown === true,
          });
        if (missing.size && eligible && !(mbCache && mbCache.has(getMbCacheKey(channel, title, Array.from(missing))))) {
          requestCount++;
        }
      }
    }
    return requestCount;
  }

  function normalizeTitle(value) {
    let s = String(value || '').normalize('NFKC');
    s = s.replace(/\s*[\(\[（【〜~][\s\S]*?[\)\]）】〜~]\s*/g, '');
    s = s.replace(/\s*[-–—]\s*(Live|Remix|Acoustic|Instrumental|Off\s*Vocal|.*Style|Ballade ver).*$/i, '');
    s = s.replace(/[\s・･.\-_!?！？♪♥]+/g, '');
    return s.toLowerCase();
  }

  function sequenceRatio(a, b) {
    if (a === b) return 1;
    if (!a || !b) return 0;
    const prev = new Array(b.length + 1).fill(0);
    const curr = new Array(b.length + 1).fill(0);
    for (let i = 1; i <= a.length; i++) {
      for (let j = 1; j <= b.length; j++) {
        curr[j] = a[i - 1] === b[j - 1]
          ? prev[j - 1] + 1
          : Math.max(prev[j], curr[j - 1]);
      }
      for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
    }
    return (2 * prev[b.length]) / (a.length + b.length);
  }

  function similarity(a, b) {
    const na = normalizeTitle(a);
    const nb = normalizeTitle(b);
    if (na && nb && na === nb) return 1;
    return sequenceRatio(na, nb);
  }

  function bestMatch(title, songs) {
    let best = null;
    let bestSim = 0;
    for (const song of songs || []) {
      const sim = similarity(title, song.title || '');
      if (sim > bestSim) {
        best = song;
        bestSim = sim;
      }
      if (sim === 1) break;
    }
    return best ? { song: best, sim: bestSim } : null;
  }

  function roleEntries(candidate) {
    const roles = [];
    if (candidate.composer) roles.push({ key: 'composer', label: scriptMessage('history_scripts_composer_6', '作曲'), value: candidate.composer });
    if (candidate.lyricist) roles.push({ key: 'lyricist', label: scriptMessage('history_scripts_lyricist_7', '作詞'), value: candidate.lyricist });
    if (candidate.arranger) roles.push({ key: 'arranger', label: scriptMessage('history_scripts_arranger_8', '編曲'), value: candidate.arranger });
    return roles;
  }

  // 却下の記録は確認センターと同じ形（値の配列のJSON）で持つ。同じ鍵を読み書き
  // しないと、片方で却下した候補がもう片方で復活する。
  function candidateRejectionSignature(value) {
    const text = value == null ? '' : String(value).trim();
    return text ? JSON.stringify([text]) : '';
  }

  function isRejectedCandidateValue(record, role, value) {
    const rejections = record && record.creditReviewRejections;
    if (!rejections || typeof rejections !== 'object' || Array.isArray(rejections)) return false;
    const signature = candidateRejectionSignature(value);
    return !!signature && window.CreditTarget.isRejectedCreditSignature(rejections[role], signature);
  }

  function sourceToCreditsSource(source) {
    return `enrich:${source}`;
  }

  function createCandidateId(videoId, source) {
    return `${videoId}:${source}`;
  }

  function prefersJapaneseUI() {
    const language = typeof historyUILanguage === 'function' ? historyUILanguage() : 'ja';
    return /^ja(?:$|[-_])/i.test(String(language || ''));
  }

  function createRuleCandidate(record, rule) {
    return {
      id: createCandidateId(record.videoId, 'rule'),
      videoId: record.videoId,
      title: record.title || record.videoId,
      channel: record.channel || '',
      composer: rule.composer || '',
      lyricist: rule.lyricist || '',
      arranger: rule.arranger || '',
      source: 'rule',
      sourceDetail: (prefersJapaneseUI() && rule.evidenceJa) || rule.evidence || '',
      matchedTitle: '',
      sim: null,
      selected: true,
    };
  }

  const SAME_SONG_DECORATOR_RE = /\b(?:official|music\s+video|mv|audio|lyrics?|full|hd|4k|remaster(?:ed)?|live|cover|feat\.?|ft\.?|short\s+ver\.?|tv\s+size)\b/giu;
  const SAME_SONG_DISALLOWED_RE = /[^a-z0-9\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/gu;

  function normalizeSameSongTitle(value) {
    const base = window.CreditTarget.stripBracketedText(String(value || '').normalize('NFKC').toLowerCase())
      .replace(SAME_SONG_DECORATOR_RE, '')
      .replace(SAME_SONG_DISALLOWED_RE, '');
    return window.CreditTarget.withSongVersion(base, value);
  }

  function normalizeSameSongChannel(value) {
    return String(value || '')
      .normalize('NFKC')
      .toLowerCase()
      .replace(/\s*-\s*topic\s*$/u, '')
      .replace(SAME_SONG_DISALLOWED_RE, '');
  }

  function sameSongGroupKey(record) {
    return window.CreditTarget.sameSongGroupKey(record);
  }

  function hasKnownDuration(record) {
    return !!(record && Number.isFinite(record.durationSec) && record.durationSec > 0);
  }

  function isSameSongDuration(record, donor) {
    if (!hasKnownDuration(record) || !hasKnownDuration(donor)) return false;
    return Math.abs(record.durationSec - donor.durationSec)
      / Math.max(record.durationSec, donor.durationSec) <= 0.1;
  }

  function createSameSongDonorIndex(records) {
    const groups = new Map();
    groups.byTitle = new Map();
    for (const record of Array.isArray(records) ? records : []) {
      const title = normalizeSameSongTitle(record && record.title);
      if (title && CREDIT_ROLES.some(role => !isBlank(record && record[role]))) {
        if (!groups.byTitle.has(title)) groups.byTitle.set(title, []);
        groups.byTitle.get(title).push(record);
      }
      const key = sameSongGroupKey(record);
      if (!key) continue;
      if (!groups.has(key)) {
        groups.set(key, Object.fromEntries(CREDIT_ROLES.map((role) => [role, new Map()])));
      }
      const roleValues = groups.get(key);
      for (const role of CREDIT_ROLES) {
        if (isBlank(record && record[role])) continue;
        const value = String(record[role]).trim();
        if (!roleValues[role].has(value)) roleValues[role].set(value, []);
        roleValues[role].get(value).push(record);
      }
    }
    return groups;
  }

  function createSameSongDonorCandidate(record, donorIndex) {
    const key = sameSongGroupKey(record);
    const roleValues = key && donorIndex && donorIndex.get(key);

    const values = { composer: '', lyricist: '', arranger: '' };
    const sources = [];
    let matchedTitle = '';
    for (const role of getMissingCreditRoles(record)) {
      const donorsByValue = roleValues && roleValues[role];
      if (!donorsByValue || donorsByValue.size !== 1) continue;
      const [value, donors] = donorsByValue.entries().next().value;
      const donor = donors.find((candidate) => candidate !== record
        && candidate.videoId !== record.videoId
        && isSameSongDuration(record, candidate));
      if (!donor) continue;
      values[role] = value;
      sources.push(`${role}:${donor.videoId || '?'}`);
      if (!matchedTitle) matchedTitle = donor.title || '';
    }
    // Cross-channel evidence is per name, never a whole donor field. Intersect
    // the role sets of every eligible donor that actually credits that name.
    const api = window.CreditTarget;
    const titleDonors = donorIndex && donorIndex.byTitle
      ? donorIndex.byTitle.get(normalizeSameSongTitle(record && record.title)) || [] : [];
    const releaseArtist = api.releaseArtistKey(record);
    const donors = titleDonors.filter(donor => {
      if (donor === record || donor.videoId === record.videoId || !isSameSongDuration(record, donor)) return false;
      const donorArtist = api.releaseArtistKey(donor);
      if (releaseArtist !== null || donorArtist !== null) {
        // A raw contributor in common cannot override a missing or different performer.
        const artist = releaseArtist ?? api.creditNameKey(api.stripTopicChannelSuffix(record.channel));
        const other = donorArtist ?? api.creditNameKey(api.stripTopicChannelSuffix(donor.channel));
        return artist && artist === other && releaseArtist !== donorArtist;
      }
      return normalizeSameSongChannel(donor.channel) !== normalizeSameSongChannel(record.channel);
    });
    const seenNames = new Set();
    const crossValues = Object.fromEntries(CREDIT_ROLES.map(role => [role, []]));
    for (const name of unassignedNames(record)) {
      const nameKey = api.creditNameKey(name);
      if (seenNames.has(nameKey)) continue;
      seenNames.add(nameKey);
      const evidence = donors.map(donor => ({ donor, roles: CREDIT_ROLES.filter(role =>
        api.splitCreditField(donor[role]).some(value => api.creditNameKey(value) === nameKey))
      })).filter(entry => entry.roles.length);
      if (!evidence.length) continue;
      for (const role of getMissingCreditRoles(record)) {
        if (values[role] || !evidence.every(entry => entry.roles.includes(role))) continue;
        crossValues[role].push(name);
        for (const entry of evidence) sources.push(`${role}:${entry.donor.videoId || '?'}`);
        if (!matchedTitle) matchedTitle = evidence[0].donor.title || '';
      }
    }
    for (const role of CREDIT_ROLES) if (!values[role]) values[role] = crossValues[role].join(' · ');
    if (!CREDIT_ROLES.some((role) => values[role])) return null;

    return {
      id: createCandidateId(record.videoId, 'same-song'),
      videoId: record.videoId,
      title: record.title || record.videoId,
      channel: record.channel || '',
      ...values,
      source: 'same-song',
      sourceDetail: sources.join(', '),
      matchedTitle,
      sim: null,
      selected: true,
    };
  }

  function collectSameSongDonorCandidates(records, donorIndex) {
    const candidates = [];
    for (const record of Array.isArray(records) ? records : []) {
      if (!needsCreditEnrichment(record, { requireRawHint: false })) continue;
      const candidate = createSameSongDonorCandidate(record, donorIndex);
      if (candidate) candidates.push({ record, candidate });
    }
    return candidates;
  }

  // MusicBrainz match stages and review reasons arrive as English codes; unknown codes stay as is.
  const MB_DETAIL_LABELS = Object.freeze({
    get 'strict'() { return scriptMessage('history_mbStrict', '厳密一致'); },
    get 'fuzzy'() { return scriptMessage('history_mbFuzzy', 'あいまい一致'); },
    get 'artist-name-cleanup'() { return scriptMessage('history_mbArtistCleanup', 'アーティスト名を整えて照合'); },
    get 'alternate-recording'() { return scriptMessage('history_mbAlternateRecording', '別の録音を採用'); },
    get 'non-strict-match'() { return scriptMessage('history_mbNonStrict', '厳密一致ではない'); },
    get 'recording-version'() { return scriptMessage('history_mbRecordingVersion', '版の確認が必要'); },
    get 'version-mismatch'() { return scriptMessage('history_mbVersionMismatch', '版が一致しない'); },
  });
  function mbDetailLabel(code) {
    return Object.prototype.hasOwnProperty.call(MB_DETAIL_LABELS, code) ? MB_DETAIL_LABELS[code] : code;
  }

  function candidateFromSong(record, song, sim, source, detail, matchPolicy) {
    if (!song || sim < REVIEW_SIM_THRESHOLD) return null;
    const policy = matchPolicy || {};
    const isMusicBrainz = source === 'mb';
    const autoEligible = isMusicBrainz
      ? detail === 'strict' && policy.autoEligible === true && policy.requiresManualReview === false
      : true;
    const candidate = {
      id: createCandidateId(record.videoId, source),
      videoId: record.videoId,
      title: record.title || record.videoId,
      channel: record.channel || '',
      composer: song.composer || '',
      lyricist: song.lyricist || '',
      arranger: song.arranger || '',
      source,
      sourceDetail: [mbDetailLabel(detail), String(policy.manualReviewReason || '').split(',').filter(Boolean).map(mbDetailLabel).join('、'),
        ...Object.entries(policy.roleRecordingIds || {})
        .filter(([role]) => CREDIT_ROLES.includes(role))
        .map(([role, id]) => `${CREDIT_ROLE_LABELS[role]}: https://musicbrainz.org/recording/${id}`)].filter(Boolean).join(' / '),
      matchedTitle: song.title || '',
      sim,
      autoEligible: autoEligible && sim >= AUTO_SIM_THRESHOLD,
      requiresManualReview: isMusicBrainz ? !autoEligible : false,
      recordingVersion: policy.recordingVersion || '',
      mbRecordingVersion: policy.mbRecordingVersion || '',
      versionMatch: policy.versionMatch !== false,
      manualReviewReason: policy.manualReviewReason || '',
      selected: autoEligible && sim >= AUTO_SIM_THRESHOLD,
    };
    return roleEntries(candidate).length ? candidate : null;
  }

  function sendRuntimeMessage(message) {
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(message, (response) => {
        const lastError = chrome.runtime.lastError;
        if (lastError) {
          reject(new Error(lastError.message));
          return;
        }
        resolve(response);
      });
    });
  }

  function setHidden(el, hidden) {
    if (!el) return;
    el.hidden = hidden;
  }

  function appendInlineIcon(button, paths) {
    if (!button || typeof document.createElementNS !== 'function') return;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    for (const d of paths) {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', d);
      svg.appendChild(path);
    }
    button.appendChild(svg);
  }

  class EnrichCreditsController {
    constructor(env) {
      this.env = env || {};
      this.modal = document.getElementById('enrichModal');
      this.closeBtn = document.getElementById('enrichClose');
      this.cancelBtn = document.getElementById('enrichCancel');
      this.generateBtn = document.getElementById('enrichGenerate');
      this.abortBtn = document.getElementById('enrichAbort');
      this.commitBtn = document.getElementById('enrichCommit');
      this.downloadBtn = document.getElementById('enrichDownloadPlan');
      this.progressEl = document.getElementById('enrichProgress');
      this.progressBar = document.getElementById('enrichProgressBar');
      this.messageEl = document.getElementById('enrichMessage');
      this.tabsEl = document.getElementById('enrichTabs');
      this.bodyEl = document.getElementById('enrichCandidateBody');
      this.emptyEl = document.getElementById('enrichEmpty');
      this.tableWrap = document.getElementById('enrichTableWrap');
      this.totalEl = document.getElementById('enrichTotal');
      this.subtitleEl = document.getElementById('enrichSubtitle');
      this.autoViewTab = document.getElementById('enrichAutoViewTab');
      this.manualViewTab = document.getElementById('enrichManualViewTab');
      this.autoView = document.getElementById('enrichAutoView');
      this.manualView = document.getElementById('enrichManualView');
      this.manualSearchEl = document.getElementById('enrichManualSearch');
      this.manualGroupingEl = document.getElementById('enrichManualGrouping');
      this.manualListEl = document.getElementById('enrichManualList');
      this.manualEmptyEl = document.getElementById('enrichManualEmpty');
      this.manualCountEl = document.getElementById('enrichManualCount');
      this.manualStatusEl = document.getElementById('enrichManualStatus');


      this.rules = null;
      this.candidatesByChannel = new Map();
      this.rejecting = new Set();
      this.activeChannel = '';
      this.sortKey = 'default';
      this.sortDir = 'asc';
      this.renderedRows = 0;
      this.generating = false;
      this.committing = false;
      this.abortRequested = false;
      this.confirmingGeneration = false;
      this.cancelGenerationConfirmation = null;
      this.errors = [];
      this.fetchCache = {
        mb: new Map(),
      };

      this.activeView = 'auto';
      this.manualSearch = '';
      this.manualGrouping = 'video';
      this.manualNameKey = '';
      this.manualNameSelected = new Set();
      this.manualNameRole = '';
      this.manualNameSaving = false;
      this.manualNameResult = '';
      this.manualMessages = new Map();
      this.manualUndoActions = new Map();
      this.manualEditing = new Set();
      this.manualPinnedVideoIds = new Set();
      this.manualBusy = new Set();
      this.manualRenderedRows = 0;
      this.previousFocus = null;
      this.bind();
      this.renderAll();
    }

    bind() {
      if (!this.modal) return;
      this.closeBtn && this.closeBtn.addEventListener('click', () => this.close());
      this.cancelBtn && this.cancelBtn.addEventListener('click', () => this.close());
      this.generateBtn && this.generateBtn.addEventListener('click', () => this.generateCandidates());
      this.abortBtn && this.abortBtn.addEventListener('click', () => this.abort());
      this.commitBtn && this.commitBtn.addEventListener('click', () => this.commitSelected());
      this.downloadBtn && this.downloadBtn.addEventListener('click', () => this.downloadPlan());
      this.autoViewTab && this.autoViewTab.addEventListener('click', () => this.switchView('auto'));
      this.manualViewTab && this.manualViewTab.addEventListener('click', () => this.switchView('manual'));
      for (const tab of [this.autoViewTab, this.manualViewTab].filter(Boolean)) {
        tab.addEventListener('keydown', (event) => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
          event.preventDefault();
          this.switchView(this.activeView === 'auto' ? 'manual' : 'auto', true);
        });
      }
      // チャンネルタブは横スクロールしかしないので、縦ホイールを横移動へ読み替える。
      // 端まで動かせないときは既定動作に任せ、ホイールが死んだように見えないようにする。
      this.tabsEl && this.tabsEl.addEventListener('wheel', (event) => {
        if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
        const el = this.tabsEl;
        if (el.scrollWidth <= el.clientWidth) return;
        const unit = event.deltaMode === 1 ? 16 : (event.deltaMode === 2 ? el.clientWidth : 1);
        const before = el.scrollLeft;
        el.scrollLeft = before + event.deltaY * unit;
        if (el.scrollLeft !== before) event.preventDefault();
      }, { passive: false });
      this.bindManualGrouping();
      this.manualSearchEl && this.manualSearchEl.addEventListener('input', () => {
        this.manualSearch = this.manualSearchEl.value || '';
        // 検索を変えると別の結果集合になるので、ここだけ表示件数を戻す。
        // 保存・undo 経由の再描画では戻さない（編集直後に先頭へ飛ぶため）。
        this.manualRenderedRows = 0;
        this.renderManualView();
      });
      this.manualListEl && this.manualListEl.addEventListener('scroll', () => {
        if (this.manualListEl.scrollTop + this.manualListEl.clientHeight
          >= this.manualListEl.scrollHeight - 80) {
          this.renderMoreManualRows();
        }
      });
      this.tableWrap && this.tableWrap.addEventListener('scroll', () => {
        if (this.tableWrap.scrollTop + this.tableWrap.clientHeight >= this.tableWrap.scrollHeight - 80) {
          this.renderMoreRows();
        }
      });
      this.modal.querySelectorAll('[data-enrich-sort]').forEach((header) => {
        header.addEventListener('click', () => this.setSort(header.dataset.enrichSort));
      });
      // A click on the dimmed backdrop closes like the close button. Both press and release must
      // land on it, so a text selection dragged out of the dialog does not close it.
      let backdropPressed = false;
      this.modal.addEventListener('mousedown', (event) => { backdropPressed = event.target === this.modal; });
      this.modal.addEventListener('click', (event) => {
        if (backdropPressed && event.target === this.modal) this.close();
        backdropPressed = false;
      });
      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && this.modal && !this.modal.hidden && !this.committing) {
          this.close();
        }
      });
    }

    open() {
      if (!this.modal) return;
      this.previousFocus = document.activeElement || null;
      this.modal.hidden = false;
      this.modal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('enrich-modal-open');
      if (this.activeView === 'manual') this.renderManualView();
      else this.renderAll();
    }

    close() {
      if (!this.modal || this.committing) return;
      if (this.cancelGenerationConfirmation) this.cancelGenerationConfirmation();
      this.modal.hidden = true;
      this.modal.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('enrich-modal-open');
      if (this.previousFocus && typeof this.previousFocus.focus === 'function') this.previousFocus.focus();
      this.previousFocus = null;
    }

    abort() {
      if (!this.generating) return;
      this.abortRequested = true;
      this.setMessage(scriptMessage('history_scripts_cancellation_requested_stopping_after_the_current_re_62', '中止要求を受け付けました。現在の取得が終わり次第停止します。'));
      this.updateButtons();
    }

    switchView(view, focusTab = false) {
      if (view !== 'auto' && view !== 'manual') return;
      this.activeView = view;
      const manual = view === 'manual';
      setHidden(this.autoView, manual);
      setHidden(this.manualView, !manual);
      if (this.autoViewTab) {
        this.autoViewTab.classList.toggle('active', !manual);
        this.autoViewTab.setAttribute('aria-selected', manual ? 'false' : 'true');
        this.autoViewTab.tabIndex = manual ? -1 : 0;
      }
      if (this.manualViewTab) {
        this.manualViewTab.classList.toggle('active', manual);
        this.manualViewTab.setAttribute('aria-selected', manual ? 'true' : 'false');
        this.manualViewTab.tabIndex = manual ? 0 : -1;
      }
      if (this.subtitleEl) this.subtitleEl.textContent = manual
        ? scriptMessage('history_scripts_review_missing_composers_lyricists_and_arrangers_and_63', '不足している作曲・作詞・編曲を確認し、役割ごとに保存します。')
        : scriptMessage('history_scripts_match_unassigned_creditsraw_against_fixed_rules_othe_64', '未割当 creditsRaw を固定ルール、同一楽曲の別動画、MusicBrainz の順に照合します。');
      if (manual) this.renderManualView();
      else this.renderAll();
      const focusTarget = manual ? this.manualViewTab : this.autoViewTab;
      if (focusTab && focusTarget && typeof focusTarget.focus === 'function') focusTarget.focus();
    }

    resetSession() {
      this.candidatesByChannel = new Map();
      this.activeChannel = '';
      this.renderedRows = 0;
      this.errors = [];
      this.fetchCache.mb.clear();
      this.updateProgress(scriptMessage('history_scripts_waiting_65', '待機中'), 0);
      this.setMessage(scriptMessage('history_scripts_start_generating_candidates_66', '候補生成を開始してください。'));
      this.renderAll();
    }

    getRecords() {
      const provider = this.env.getRecords;
      return typeof provider === 'function' ? (provider() || []) : [];
    }

    setMessage(text, tone) {
      if (!this.messageEl) return;
      this.messageEl.textContent = text || '';
      this.messageEl.classList.toggle('error', tone === 'error');
      this.messageEl.classList.toggle('success', tone === 'success');
    }

    manualRoleKey(record, role) {
      return `${record && record.videoId || ''}:${role}`;
    }

    effectiveManualSource(record, role) {
      const api = window.CreditTarget;
      return api && typeof api.effectiveRoleSource === 'function'
        ? api.effectiveRoleSource(record, role)
        : String(record && record.creditsSource || '');
    }

    getManualDisplayRows() {
      const records = this.getRecords();
      const rows = getManualReviewRows(records, this.manualSearch);
      const seen = new Set(rows.map((record) => record.videoId));
      for (const record of records) {
        if (!record || seen.has(record.videoId) || !this.manualPinnedVideoIds.has(record.videoId)) continue;
        if (!manualRecordMatchesSearch(record, this.manualSearch)) continue;
        rows.push(record);
        seen.add(record.videoId);
      }
      return rows;
    }

    setManualRoleMessage(record, role, text, tone) {
      this.manualMessages.set(this.manualRoleKey(record, role), { text: text || '', tone: tone || '' });
    }

    applyManualState(record, role, post, restoreRoleSource, hasRestoreRoleSource) {
      if (!record || !post) return;
      record[role] = post.value;
      const sources = record.creditRoleSources && typeof record.creditRoleSources === 'object'
        && !Array.isArray(record.creditRoleSources) ? { ...record.creditRoleSources } : {};
      if (hasRestoreRoleSource) {
        if (restoreRoleSource === null) delete sources[role];
        else sources[role] = restoreRoleSource;
      } else if (isBlank(post.value)) {
        delete sources[role];
      } else if (post.source === 'manual') {
        sources[role] = 'manual';
      }
      if (Object.keys(sources).length) record.creditRoleSources = sources;
      else delete record.creditRoleSources;
    }

    async reloadManualData() {
      if (typeof this.env.reloadData === 'function') await Promise.resolve(this.env.reloadData());
    }

    async sendManualMutation(payload) {
      const message = { type: 'DB_RPC', op: 'SET_MANUAL_CREDIT_ROLE', ...payload };
      return typeof this.env.sendDbRpc === 'function'
        ? this.env.sendDbRpc(message)
        : sendRuntimeMessage(message);
    }

    async performManualMutation(record, role, value, options = {}) {
      const key = this.manualRoleKey(record, role);
      if (this.manualBusy.has(key)) return { error: 'busy' };
      const allowBlank = options.allowBlank === true;
      const validation = validateManualCreditInput(value, { allowBlank });
      if (!validation.valid) {
        this.setManualRoleMessage(record, role, `${validation.reason} ${validation.hint}`.trim(), 'error');
        this.renderManualView();
        return { error: 'invalid_value' };
      }

      const expected = options.expected || {
        value: record && record[role],
        source: this.effectiveManualSource(record, role),
      };
      const payload = {
        videoId: record.videoId,
        role,
        value,
        expectedCurrent: expected.value,
        expectedSource: expected.source,
      };
      const hasRestoreRoleSource = Object.prototype.hasOwnProperty.call(options, 'restoreRoleSource');
      if (hasRestoreRoleSource) payload.restoreRoleSource = options.restoreRoleSource;

      this.manualBusy.add(key);
      this.setManualRoleMessage(record, role, scriptMessage('history_scripts_saving_23', '保存しています。'), '');
      this.renderManualView();
      try {
        const response = await this.sendManualMutation(payload);
        if (!response || response.success !== true) {
          const detail = response && response.error ? response.error : scriptMessage('history_scripts_database_request_failed_67', 'DB通信に失敗しました。');
          this.setManualRoleMessage(record, role, scriptMessage('history_scripts_could_not_save_1_216', `保存できませんでした: ${detail}`, [detail]), 'error');
          return { error: 'transport' };
        }

        const result = response.result || {};
        if (result.updated === true) {
          this.applyManualState(record, role, result.post, options.restoreRoleSource, hasRestoreRoleSource);
          this.manualPinnedVideoIds.add(record.videoId);
          if (options.isUndo) this.manualUndoActions.delete(key);
          else this.manualUndoActions.set(key, { previous: result.previous, post: result.post });
          this.manualEditing.delete(key);
          this.setManualRoleMessage(record, role, options.isUndo ? scriptMessage('history_scripts_undone_31', '元に戻しました。') : scriptMessage('history_scripts_saved_68', '保存しました。'), 'success');
          if (!options.deferReload) await this.reloadManualData();
          return result;
        }

        if (result.conflict === true) {
          if (result.current) {
            record[role] = result.current.value;
            const sources = record.creditRoleSources && typeof record.creditRoleSources === 'object'
              && !Array.isArray(record.creditRoleSources) ? { ...record.creditRoleSources } : {};
            if (result.current.source) sources[role] = result.current.source;
            else delete sources[role];
            record.creditRoleSources = sources;
          }
          this.setManualRoleMessage(record, role, scriptMessage('history_scripts_another_update_was_applied_check_the_latest_values_a_69', '他の更新が反映されました。最新値を確認して再試行してください。'), 'error');
          if (!options.deferReload) await this.reloadManualData();
          return result;
        }

        const errorLabels = {
          invalid_value: scriptMessage('history_scripts_cannot_save_this_value_enter_only_a_name_70', '入力値を保存できません。名前だけを入力してください。'),
          not_manual: scriptMessage('history_scripts_automatically_retrieved_values_cannot_be_changed_her_71', '自動取得された値はこの画面から変更できません。'),
          bad_role: scriptMessage('history_scripts_invalid_role_72', '対象の役割が不正です。'),
          not_found: scriptMessage('history_scripts_video_not_found_reload_the_data_73', '動画が見つかりません。データを再読み込みしてください。'),
        };
        this.setManualRoleMessage(record, role,
          errorLabels[result.error] || scriptMessage('history_scripts_nothing_was_updated_check_the_latest_values_and_try__74', '更新されませんでした。最新値を確認して再試行してください。'), 'error');
        return result;
      } catch (error) {
        this.setManualRoleMessage(record, role, scriptMessage('history_scripts_could_not_save_1_206', `保存できませんでした: ${error.message}`, [error.message]), 'error');
        return { error: 'transport' };
      } finally {
        this.manualBusy.delete(key);
        this.renderManualView();
      }
    }

    async undoManualMutation(record, role) {
      const action = this.manualUndoActions.get(this.manualRoleKey(record, role));
      if (!action) return { error: 'no_undo' };
      return this.performManualMutation(record, role, action.previous.value, {
        allowBlank: true,
        isUndo: true,
        expected: action.post,
        restoreRoleSource: action.previous.sourcePresent ? action.previous.source : null,
      });
    }

    async copyManualSearchQuery(record, role) {
      const query = buildManualSearchQuery(record, role);
      try {
        if (typeof navigator === 'undefined' || !navigator.clipboard
          || typeof navigator.clipboard.writeText !== 'function') throw new Error('clipboard unavailable');
        await navigator.clipboard.writeText(query);
        this.setManualRoleMessage(record, role, scriptMessage('history_scripts_search_query_copied_75', '検索語をコピーしました。'), 'success');
      } catch (_error) {
        this.setManualRoleMessage(record, role, scriptMessage('history_scripts_could_not_copy_the_search_query_check_browser_permis_76', '検索語をコピーできませんでした。ブラウザの権限を確認してください。'), 'error');
      }
      this.renderManualView();
      return query;
    }

    createManualButton(label, action, iconPaths, className = '') {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `sort-btn manual-action-btn ${className}`.trim();
      button.dataset.manualAction = action;
      appendInlineIcon(button, iconPaths);
      const text = document.createElement('span');
      text.textContent = label;
      button.appendChild(text);
      return button;
    }

    bindManualGrouping() {
      if (!this.manualGroupingEl) return;
      this.manualGroupingEl.addEventListener('change', () => {
        this.manualGrouping = this.manualGroupingEl.value === 'name' ? 'name' : 'video';
        this.manualRenderedRows = 0;
        this.renderManualView();
      });
    }

    async saveManualNameGroup(nameKey, role, selectedIds) {
      if (this.manualNameSaving || !CREDIT_ROLES.includes(role)) return;
      // Keep the checked snapshot count even if a reload changed eligibility.
      const rows = [...new Set(selectedIds)].map(videoId => ({ videoId }));
      if (!rows.length) return;
      this.manualNameSaving = true;
      if (this.manualStatusEl) this.manualStatusEl.textContent = scriptMessage('history_scripts_saving_23', '保存しています。');
      if (this.manualListEl) {
        for (const tag of ['input', 'select', 'button']) {
          this.manualListEl.querySelectorAll(tag).forEach(control => { control.disabled = true; });
        }
      }
      if (this.manualGroupingEl) this.manualGroupingEl.disabled = true;
      if (this.manualSearchEl) this.manualSearchEl.disabled = true;
      let saved = 0, occupied = 0;
      try {
        for (const snapshot of rows) {
          // Reloads may replace objects; resolve the current record before each write.
          const record = this.getRecords().find(row => row.videoId === snapshot.videoId);
          if (record && !isBlank(record[role])) { occupied++; continue; }
          const name = manualUnassignedNames(record).find(value => window.CreditTarget.creditNameKey(value) === nameKey);
          if (!name) continue;
          const result = await this.performManualMutation(record, role, name, { deferReload: true });
          if (result && result.updated === true) saved++;
        }
      } finally {
        this.manualNameSaving = false;
        if (this.manualGroupingEl) this.manualGroupingEl.disabled = false;
        if (this.manualSearchEl) this.manualSearchEl.disabled = false;
        this.manualNameResult = scriptMessage('history_manualNameSaved',
          `保存 ${saved}件 / 未保存 ${rows.length - saved}件（選んだ役割が入力済み: ${occupied}件）。入力済みの値は上書きしません。その他の未保存は対象の変更・競合・保存失敗です。動画ごとの表示で確認してください。`, [saved, rows.length - saved, occupied]);
        this.renderManualView();
        await this.reloadManualData();
      }
    }

    async saveNonRoleName(name, kind) {
      if (this.manualNameSaving) return;
      this.manualNameSaving = true;
      for (const input of this.manualListEl.querySelectorAll('button, select, input')) input.disabled = true;
      try {
        const choices = this.env.saveNonRoleName
          ? await this.env.saveNonRoleName(name, kind)
          : await new Promise((resolve, reject) => chrome.runtime.sendMessage({ type: 'SET_NONROLE_NAME', name, kind }, response => {
            if (chrome.runtime.lastError || !response || !response.success) reject(new Error('save-failed'));
            else resolve(response.nonRoleNames);
          }));
        window.CreditTarget.setNonRoleNames(choices);
        this.manualNameKey = ''; this.manualNameRole = ''; this.manualNameSelected.clear();
        this.manualNameResult = '';
        if (typeof window.dispatchEvent === 'function') window.dispatchEvent(new Event('nonrole-names-changed'));
      } catch (_) {
        this.manualNameResult = scriptMessage('history_nonroleError', '指定を保存できませんでした。もう一度お試しください。');
      } finally {
        this.manualNameSaving = false;
        this.renderManualView();
      }
    }

    renderNonRoleNames() {
      const entries = Object.values(window.CreditTarget.getNonRoleNames());
      if (!entries.length) return;
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = scriptMessage('history_nonroleAssigned', '指定済みの名前（取り消し）');
      details.appendChild(summary);
      for (const entry of entries) {
        const row = document.createElement('div');
        const label = document.createElement('span');
        label.textContent = entry.name + ' / ' + (entry.kind === 'performer'
          ? scriptMessage('history_nonrolePerformer', '演奏者') : scriptMessage('history_nonroleLabel', 'レーベル'));
        row.appendChild(label);
        const remove = this.createManualButton(scriptMessage('history_nonroleRemove', '指定を取り消す'), 'nonrole-remove', []);
        remove.addEventListener('click', () => this.saveNonRoleName(entry.name, null));
        row.appendChild(remove); details.appendChild(row);
      }
      this.manualListEl.appendChild(details);
    }

    renderManualNameView() {
      const groups = getManualNameGroups(this.getRecords(), this.manualSearch);
      this.manualListEl.textContent = '';
      this.renderNonRoleNames();
      setHidden(this.manualEmptyEl, groups.length > 0);
      if (this.manualCountEl) this.manualCountEl.textContent = scriptMessage('history_manualNameCount',
        `役割不明 ${groups.length}名`, [groups.length]);
      if (this.manualStatusEl) this.manualStatusEl.textContent = this.manualNameResult || scriptMessage('history_manualNameNote',
        '他の曲での役割は参考です。曲を確認し、役割を選んで保存してください。');
      const label = document.createElement('label');
      label.textContent = scriptMessage('history_manualNameLabel', '名前（曲数順）');
      const select = document.createElement('select');
      select.dataset.manualNameSelect = 'true';
      const placeholder = document.createElement('option'); placeholder.value = '';
      placeholder.textContent = scriptMessage('history_manualNameChoose', '名前を選択'); select.appendChild(placeholder);
      for (const group of groups) {
        const option = document.createElement('option'); option.value = group.key;
        option.textContent = `${group.name} (${group.records.length})`; select.appendChild(option);
      }
      select.value = groups.some(g => g.key === this.manualNameKey) ? this.manualNameKey : '';
      label.appendChild(select); this.manualListEl.appendChild(label);
      select.addEventListener('change', () => {
        this.manualNameKey = select.value; this.manualNameRole = ''; this.manualNameResult = '';
        this.manualRenderedRows = MANUAL_CHUNK_SIZE;
        const group = groups.find(g => g.key === select.value);
        this.manualNameSelected = new Set(group ? group.records.map(r => r.videoId) : []);
        this.renderManualView();
      });
      const group = groups.find(g => g.key === select.value);
      if (!group) return;
      const nonroleNote = document.createElement('p');
      nonroleNote.textContent = scriptMessage('history_nonroleNote', 'この名前を演奏者・レーベルとして指定すると、すべての曲の役割不明から外れます。作曲・作詞・編曲の保存値は変わりません。');
      this.manualListEl.appendChild(nonroleNote);
      const performer = this.createManualButton(scriptMessage('history_nonroleSetPerformer', '演奏者に指定'), 'nonrole-performer', []);
      performer.addEventListener('click', () => this.saveNonRoleName(group.name, 'performer'));
      this.manualListEl.appendChild(performer);
      const labelButton = this.createManualButton(scriptMessage('history_nonroleSetLabel', 'レーベルに指定'), 'nonrole-label', []);
      labelButton.addEventListener('click', () => this.saveNonRoleName(group.name, 'label'));
      this.manualListEl.appendChild(labelButton);
      const reference = document.createElement('details');
      const summary = document.createElement('summary');
      summary.textContent = scriptMessage('history_manualNameReferences', '他の曲での役割（参考）');
      reference.appendChild(summary);
      const references = document.createElement('ul');
      for (const { role, record } of group.references) {
        const item = document.createElement('li');
        item.textContent = `${CREDIT_ROLE_LABELS[role]}: ${record.title || record.videoId} / ${record.channel || ''}`;
        references.appendChild(item);
      }
      if (!group.references.length) {
        const item = document.createElement('li'); item.textContent = scriptMessage('history_manualNameNoReference', '参考となる役割はありません。'); references.appendChild(item);
      }
      reference.appendChild(references); this.manualListEl.appendChild(reference);
      const roleLabel = document.createElement('label'); roleLabel.textContent = scriptMessage('history_manualNameRole', 'チェックした曲に保存する役割');
      const roleSelect = document.createElement('select'); roleSelect.dataset.manualNameRole = 'true';
      const emptyRole = document.createElement('option'); emptyRole.value = ''; emptyRole.textContent = scriptMessage('history_manualNameChooseRole', '役割を選択'); roleSelect.appendChild(emptyRole);
      for (const role of CREDIT_ROLES) {
        const option = document.createElement('option'); option.value = role; option.textContent = CREDIT_ROLE_LABELS[role]; roleSelect.appendChild(option);
      }
      roleSelect.value = this.manualNameRole; roleLabel.appendChild(roleSelect); this.manualListEl.appendChild(roleLabel);
      const save = this.createManualButton(scriptMessage('history_manualNameSave', 'チェックした曲に保存'), 'save-name', []);
      const updateSave = () => {
        const count = group.records.filter(r => this.manualNameSelected.has(r.videoId)).length;
        save.disabled = !CREDIT_ROLES.includes(this.manualNameRole) || !count || this.manualNameSaving;
        save.textContent = scriptMessage('history_manualNameSaveCount', `チェックした ${count}曲に保存`, [count]);
      };
      roleSelect.addEventListener('change', () => { this.manualNameRole = roleSelect.value; updateSave(); });
      save.addEventListener('click', async () => {
        save.disabled = true; select.disabled = true; roleSelect.disabled = true;
        await this.saveManualNameGroup(group.key, this.manualNameRole, this.manualNameSelected);
      });
      this.manualListEl.appendChild(save);
      const toggle = this.createManualButton(scriptMessage('history_manualNameToggle', '全曲のチェックを切り替え'), 'toggle-name', []);
      toggle.addEventListener('click', () => {
        if (this.manualNameSaving) return;
        const all = group.records.every(r => this.manualNameSelected.has(r.videoId));
        this.manualNameSelected = new Set(all ? [] : group.records.map(r => r.videoId)); this.renderManualView();
      });
      this.manualListEl.appendChild(toggle);
      const limit = Math.max(MANUAL_CHUNK_SIZE, this.manualRenderedRows);
      for (const record of group.records.slice(0, limit)) {
        const row = document.createElement('div'); row.className = 'manual-video-card';
        const checkLabel = document.createElement('label');
        const check = document.createElement('input'); check.type = 'checkbox';
        check.dataset.manualNameVideo = record.videoId; check.checked = this.manualNameSelected.has(record.videoId);
        check.addEventListener('change', () => {
          if (this.manualNameSaving) return;
          if (check.checked) this.manualNameSelected.add(record.videoId); else this.manualNameSelected.delete(record.videoId);
          updateSave();
        });
        checkLabel.appendChild(check);
        const title = document.createElement('span'); title.textContent = `${record.title || record.videoId} / ${record.channel || ''}`;
        checkLabel.appendChild(title); row.appendChild(checkLabel);
        const link = document.createElement('a'); link.href = `https://www.youtube.com/watch?v=${encodeURIComponent(record.videoId)}`;
        link.target = '_blank'; link.rel = 'noopener noreferrer'; link.textContent = scriptMessage('history_manualNameOpen', '動画を確認');
        row.appendChild(link); this.manualListEl.appendChild(row);
      }
      if (group.records.length > limit) {
        const more = this.createManualButton(scriptMessage('history_manualNameMore', `続きを表示（残り ${group.records.length - limit}曲）`, [group.records.length - limit]), 'more-name', []);
        more.addEventListener('click', () => { this.manualRenderedRows = limit + MANUAL_CHUNK_SIZE; this.renderManualView(); });
        this.manualListEl.appendChild(more);
      }
      updateSave();
    }


    renderMoreManualRows() {
      if (this.manualGrouping === 'name') return;
      if (this.manualRenderedRows >= this.getManualDisplayRows().length) return;
      this.manualRenderedRows += MANUAL_CHUNK_SIZE;
      this.renderManualView();
    }

    renderManualView() {
      if (!this.manualListEl || this.manualNameSaving) return;
      if (this.manualGrouping === 'name') { this.renderManualNameView(); return; }
      const rows = this.getManualDisplayRows();
      // 不足役割の合計は「今描いている分」でなく対象全件で数える（絞り込みの目安なので）。
      let missingCount = 0;
      for (const record of rows) missingCount += sharedMissingCreditRoles(record).length;

      const limit = Math.min(rows.length, Math.max(MANUAL_CHUNK_SIZE, this.manualRenderedRows));
      this.manualRenderedRows = limit;
      const shown = rows.slice(0, limit);
      // 保存済み(pin)のレコードは getManualDisplayRows が末尾へ足すので、
      // 上限で切ると「直したものが消えた」に見える。必ず出す。
      const shownIds = new Set(shown.map((record) => record.videoId));
      for (const record of rows) {
        if (this.manualPinnedVideoIds.has(record.videoId) && !shownIds.has(record.videoId)) {
          shown.push(record);
          shownIds.add(record.videoId);
        }
      }

      this.manualListEl.textContent = '';
      const fragment = document.createDocumentFragment();
      for (const record of shown) fragment.appendChild(this.renderManualVideoCard(record));
      this.manualListEl.appendChild(fragment);

      setHidden(this.manualEmptyEl, rows.length > 0);
      const rest = rows.length - shown.length;
      if (this.manualCountEl) {
        this.manualCountEl.textContent = rest > 0
          ? scriptMessage('history_scripts_items_1_missing_roles_2_showing_3_217', `対象 ${rows.length}件 / 不足 ${missingCount}役割（${shown.length}件を表示中）`, [rows.length, missingCount, shown.length])
          : scriptMessage('history_scripts_items_1_missing_roles_2_218', `対象 ${rows.length}件 / 不足 ${missingCount}役割`, [rows.length, missingCount]);
      }
      if (this.manualStatusEl) {
        this.manualStatusEl.textContent = !rows.length
          ? scriptMessage('history_scripts_no_items_match_the_manual_review_filters_77', '条件に一致する手動確認対象はありません。')
          : (rest > 0
            ? scriptMessage('history_scripts_scroll_down_to_load_more_1_remaining_or_narrow_the_r_219', `下へスクロールすると続きを読み込みます（残り ${rest}件）。検索で絞り込むこともできます。`, [rest])
            : scriptMessage('history_scripts_copying_a_search_query_only_uses_the_clipboard_78', '検索語のコピーはクリップボードだけを使用します。'));
      }
    }

    renderManualVideoCard(record) {
      const card = document.createElement('article');
      card.className = 'manual-video-card';
      card.dataset.videoId = record.videoId;

      const header = document.createElement('header');
      header.className = 'manual-video-header';
      const titleWrap = document.createElement('div');
      const title = document.createElement('a');
      title.className = 'manual-video-title';
      title.href = `https://youtu.be/${encodeURIComponent(record.videoId)}`;
      title.target = '_blank';
      title.rel = 'noopener';
      title.textContent = record.title || record.videoId;
      titleWrap.appendChild(title);
      const channel = document.createElement('span');
      channel.className = 'manual-video-channel';
      channel.textContent = record.channel || scriptMessage('history_scripts_no_channel_name_79', 'チャンネル名なし');
      titleWrap.appendChild(channel);
      header.appendChild(titleWrap);
      const videoId = document.createElement('code');
      videoId.className = 'manual-video-id';
      videoId.textContent = record.videoId;
      header.appendChild(videoId);
      card.appendChild(header);

      const current = document.createElement('div');
      current.className = 'manual-current-grid';
      for (const role of CREDIT_ROLES) current.appendChild(this.renderManualCurrentRole(record, role));
      card.appendChild(current);

      const missing = sharedMissingCreditRoles(record);
      if (missing.length) {
        const heading = document.createElement('h3');
        heading.className = 'manual-missing-heading';
        heading.textContent = scriptMessage('history_scripts_missing_roles_80', '不足している役割');
        card.appendChild(heading);
        const list = document.createElement('div');
        list.className = 'manual-missing-list';
        for (const role of missing) list.appendChild(this.renderManualInputForm(record, role, '', false));
        card.appendChild(list);
      }
      return card;
    }

    renderManualCurrentRole(record, role) {
      const key = this.manualRoleKey(record, role);
      const source = this.effectiveManualSource(record, role);
      const item = document.createElement('section');
      item.className = 'manual-current-role';
      item.dataset.role = role;

      const label = document.createElement('strong');
      label.textContent = CREDIT_ROLE_LABELS[role];
      item.appendChild(label);
      const value = document.createElement('span');
      value.className = 'manual-current-value';
      value.textContent = isBlank(record[role]) ? scriptMessage('history_scripts_empty_81', '未入力') : record[role];
      item.appendChild(value);
      const sourceEl = document.createElement('span');
      sourceEl.className = 'manual-source-label';
      sourceEl.textContent = CREDIT_SOURCE_LABELS[source] || source || CREDIT_SOURCE_LABELS[''];
      item.appendChild(sourceEl);

      const actions = document.createElement('div');
      actions.className = 'manual-current-actions';
      if (source === 'manual') {
        const edit = this.createManualButton(scriptMessage('history_scripts_edit_82', '修正'), 'edit', ['M12 20h9', 'M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z']);
        edit.setAttribute('aria-label', scriptMessage('history_scripts_edit_1_220', `${CREDIT_ROLE_LABELS[role]}を修正`, [CREDIT_ROLE_LABELS[role]]));
        edit.addEventListener('click', () => {
          this.manualEditing.add(key);
          this.renderManualView();
        });
        actions.appendChild(edit);
        const cancel = this.createManualButton(scriptMessage('history_scripts_remove_manual_entry_83', '手動入力を取り消す'), 'cancel', ['M3 6h18', 'M8 6V4h8v2', 'M19 6l-1 14H6L5 6'], 'manual-danger-btn');
        cancel.setAttribute('aria-label', scriptMessage('history_scripts_remove_manual_1_entry_221', `${CREDIT_ROLE_LABELS[role]}の手動入力を取り消す`, [CREDIT_ROLE_LABELS[role]]));
        cancel.disabled = this.manualBusy.has(key);
        cancel.addEventListener('click', () => this.performManualMutation(record, role, '', { allowBlank: true }));
        actions.appendChild(cancel);
      }
      if (this.manualUndoActions.has(key)) {
        const undo = this.createManualButton(scriptMessage('history_scripts_undo_21', '元に戻す'), 'undo', ['M9 14 4 9l5-5', 'M4 9h9a7 7 0 0 1 7 7v1']);
        undo.setAttribute('aria-label', scriptMessage('history_scripts_undo_the_last_1_action_222', `${CREDIT_ROLE_LABELS[role]}の直前の操作を元に戻す`, [CREDIT_ROLE_LABELS[role]]));
        undo.disabled = this.manualBusy.has(key);
        undo.addEventListener('click', () => this.undoManualMutation(record, role));
        actions.appendChild(undo);
      }
      item.appendChild(actions);

      const message = this.manualMessages.get(key);
      if (message && message.text) {
        const status = document.createElement('p');
        status.className = `manual-role-message ${message.tone || ''}`.trim();
        status.dataset.roleStatus = role;
        status.setAttribute('role', 'status');
        status.setAttribute('aria-live', 'polite');
        status.textContent = message.text;
        item.appendChild(status);
      }
      if (this.manualEditing.has(key) && source === 'manual') {
        item.appendChild(this.renderManualInputForm(record, role, record[role] || '', true));
      }
      return item;
    }

    renderManualInputForm(record, role, initialValue, editing) {
      const key = this.manualRoleKey(record, role);
      const form = document.createElement('div');
      form.className = editing ? 'manual-role-form manual-edit-form' : 'manual-role-form';
      form.dataset.role = role;
      form.dataset.formMode = editing ? 'edit' : 'missing';

      const roleLabel = document.createElement('strong');
      roleLabel.className = 'manual-role-label';
      roleLabel.textContent = CREDIT_ROLE_LABELS[role];
      form.appendChild(roleLabel);

      const copy = this.createManualButton(scriptMessage('history_scripts_copy_search_query_84', '検索語をコピー'), 'copy', ['M8 8h11v11H8z', 'M5 16H4V5h11v1']);
      copy.setAttribute('aria-label', scriptMessage('history_scripts_copy_search_query_for_1_223', `${CREDIT_ROLE_SEARCH_LABELS[role]}の検索語をコピー`, [scriptMessage('history_scripts_search_role_' + role, CREDIT_ROLE_SEARCH_LABELS[role])]));
      copy.addEventListener('click', () => this.copyManualSearchQuery(record, role));
      form.appendChild(copy);

      const inputId = `manual-${String(record.videoId).replace(/[^a-zA-Z0-9_-]/g, '-')}-${role}-${editing ? 'edit' : 'missing'}`;
      const inputWrap = document.createElement('div');
      inputWrap.className = 'manual-input-wrap';
      const label = document.createElement('label');
      label.setAttribute('for', inputId);
      label.textContent = scriptMessage('history_scripts_1_name_224', `${CREDIT_ROLE_LABELS[role]}の名前`, [CREDIT_ROLE_LABELS[role]]);
      inputWrap.appendChild(label);
      const input = document.createElement('input');
      input.type = 'text';
      input.id = inputId;
      input.value = initialValue || '';
      input.maxLength = 120;
      input.autocomplete = 'off';
      input.dataset.manualRoleInput = role;
      input.setAttribute('aria-describedby', `${inputId}-validation`);
      inputWrap.appendChild(input);
      const validationEl = document.createElement('p');
      validationEl.id = `${inputId}-validation`;
      validationEl.className = 'manual-validation';
      inputWrap.appendChild(validationEl);
      form.appendChild(inputWrap);

      const save = this.createManualButton(editing ? scriptMessage('history_scripts_save_changes_85', '修正を保存') : scriptMessage('history_scripts_save_this_role_86', 'この役割を保存'), editing ? 'save-edit' : 'save', ['M5 4h12l2 2v14H5z', 'M8 4v6h8V4', 'M8 17h8']);
      save.setAttribute('aria-label', scriptMessage('history_scripts_save_1_entry_225', `${CREDIT_ROLE_LABELS[role]}の入力値を保存`, [CREDIT_ROLE_LABELS[role]]));
      form.appendChild(save);

      const updateValidation = () => {
        const validation = validateManualCreditInput(input.value);
        input.setAttribute('aria-invalid', validation.valid ? 'false' : 'true');
        validationEl.classList.toggle('error', !validation.valid);
        validationEl.textContent = validation.valid ? scriptMessage('history_scripts_valid_format_87', '保存できる形式です。') : `${validation.reason} ${validation.hint}`;
        save.disabled = !validation.valid || this.manualBusy.has(key);
        return validation;
      };
      input.addEventListener('input', updateValidation);
      save.addEventListener('click', () => {
        if (!updateValidation().valid) return;
        return this.performManualMutation(record, role, input.value, { allowBlank: false });
      });

      if (editing) {
        const close = this.createManualButton(scriptMessage('history_scripts_close_editor_88', '編集を閉じる'), 'close-edit', ['M18 6 6 18', 'm6 6 12 12']);
        close.setAttribute('aria-label', scriptMessage('history_scripts_close_1_editor_226', `${CREDIT_ROLE_LABELS[role]}の編集欄を閉じる`, [CREDIT_ROLE_LABELS[role]]));
        close.addEventListener('click', () => {
          this.manualEditing.delete(key);
          this.renderManualView();
        });
        form.appendChild(close);
      }
      updateValidation();
      return form;
    }

    updateProgress(text, ratio) {
      if (this.progressEl) this.progressEl.textContent = text;
      if (this.progressBar) this.progressBar.style.width = `${Math.max(0, Math.min(1, ratio || 0)) * 100}%`;
    }

    updateButtons() {
      const hasCandidates = this.getAllCandidates().length > 0;
      const selected = this.getSelectedCandidates().length;
      if (this.generateBtn) this.generateBtn.disabled = this.generating || this.committing || this.confirmingGeneration;
      if (this.abortBtn) this.abortBtn.disabled = !this.generating || this.abortRequested;
      if (this.commitBtn) this.commitBtn.disabled = this.generating || this.committing || selected === 0;
      if (this.downloadBtn) this.downloadBtn.disabled = this.generating || this.committing || selected === 0;
      if (this.cancelBtn) this.cancelBtn.disabled = this.committing;
      if (this.closeBtn) this.closeBtn.disabled = this.committing;
      if (!hasCandidates && !this.generating && this.commitBtn) this.commitBtn.disabled = true;
    }

    confirmGeneration(preCount, rateLimitMs, groups, rules, loadRulesForEstimate = null, records = [], sameSongCount = 0) {
      const host = this.autoView || this.modal;
      if (!host || typeof document.createElement !== 'function') return Promise.resolve(false);
      let estimateRules = Array.isArray(rules) ? rules : null;
      let ignoreCooldown = false;
      const estimateText = (limit = null) => {
        const ruleChannels = estimateRules ? new Set(estimateRules.map((rule) => rule.channel)) : null;
        const limitedGroups = limitEnrichmentGroupsByDue(groups, limit, createMbDueCheck(ruleChannels, ignoreCooldown, Date.now()));
        const minimumRequestCount = getMinimumEnrichmentRequestCount(
          limitedGroups,
          estimateRules,
          this.fetchCache.mb,
          records,
          { ignoreCooldown },
        );
        return buildEnrichmentConfirmText(preCount, rateLimitMs, limit, minimumRequestCount, sameSongCount);
      };

      const panel = document.createElement('div');
      panel.className = 'enrich-message enrich-precount-confirm';
      panel.setAttribute('role', 'alertdialog');
      panel.setAttribute('aria-labelledby', 'enrichPreCountTitle');
      panel.setAttribute('aria-describedby', 'enrichPreCountDescription');
      panel.style.padding = '16px 18px';
      panel.style.background = 'var(--surface)';

      const title = document.createElement('strong');
      title.id = 'enrichPreCountTitle';
      title.textContent = scriptMessage('history_scripts_confirm_candidate_generation_89', '候補生成の確認');
      panel.appendChild(title);

      const description = document.createElement('p');
      description.id = 'enrichPreCountDescription';
      description.textContent = estimateText();
      description.style.margin = '8px 0 12px';
      panel.appendChild(description);

      const limitRow = document.createElement('div');
      limitRow.style.display = 'flex';
      limitRow.style.gap = '8px';
      limitRow.style.alignItems = 'center';
      limitRow.style.flexWrap = 'wrap';
      limitRow.style.margin = '0 0 12px';

      const limitLabel = document.createElement('label');
      limitLabel.setAttribute('for', 'enrichPreCountLimitMode');
      limitLabel.textContent = scriptMessage('history_scripts_items_to_process_90', '処理件数:');

      const limitMode = document.createElement('select');
      limitMode.id = 'enrichPreCountLimitMode';
      limitMode.dataset.enrichPrecountLimitMode = 'true';
      limitMode.setAttribute('aria-label', scriptMessage('history_scripts_how_to_limit_items_91', '処理件数の指定方法'));
      const allOption = document.createElement('option');
      allOption.value = 'all';
      allOption.textContent = scriptMessage('history_scripts_all_items_92', '全件');
      const limitedOption = document.createElement('option');
      limitedOption.value = 'limited';
      limitedOption.textContent = scriptMessage('history_scripts_top_n_items_93', '上位N件');
      limitMode.appendChild(allOption);
      limitMode.appendChild(limitedOption);
      limitMode.value = 'all';

      const limitInput = document.createElement('input');
      limitInput.type = 'number';
      limitInput.dataset.enrichPrecountLimit = 'true';
      limitInput.setAttribute('aria-label', scriptMessage('history_scripts_number_of_top_items_to_process_94', '処理する上位件数'));
      limitInput.min = '1';
      limitInput.max = String(preCount.videoCount);
      limitInput.step = '1';
      limitInput.value = String(Math.min(100, preCount.videoCount));
      limitInput.disabled = true;
      limitInput.style.width = '7em';
      limitInput.style.minHeight = '44px';

      limitRow.appendChild(limitLabel);
      limitRow.appendChild(limitMode);
      limitRow.appendChild(limitInput);
      panel.appendChild(limitRow);

      const cooldownLabel = document.createElement('label');
      cooldownLabel.style.display = 'flex';
      cooldownLabel.style.gap = '8px';
      cooldownLabel.style.alignItems = 'center';
      cooldownLabel.style.margin = '0 0 12px';
      const cooldownInput = document.createElement('input');
      cooldownInput.type = 'checkbox';
      cooldownInput.dataset.enrichIgnoreMbCooldown = 'true';
      cooldownInput.checked = false;
      cooldownLabel.appendChild(cooldownInput);
      const cooldownText = document.createElement('span');
      cooldownText.textContent = scriptMessage('history_scripts_query_musicbrainz_again_ignoring_the_cooldown_95', 'MusicBrainz のクールダウンを無視して再照会する');
      cooldownLabel.appendChild(cooldownText);
      panel.appendChild(cooldownLabel);

      const actions = document.createElement('div');
      actions.style.display = 'flex';
      actions.style.gap = '8px';
      actions.style.flexWrap = 'wrap';

      const start = document.createElement('button');
      start.type = 'button';
      start.className = 'sort-btn enrich-primary';
      start.dataset.enrichPrecountAction = 'start';
      start.setAttribute('aria-label', scriptMessage('history_scripts_start_generating_candidates_96', '候補生成を開始'));
      start.textContent = scriptMessage('history_scripts_start_97', '開始');
      start.style.minHeight = '44px';
      start.style.minWidth = '88px';

      const cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.className = 'sort-btn';
      cancel.dataset.enrichPrecountAction = 'cancel';
      cancel.setAttribute('aria-label', scriptMessage('history_scripts_cancel_candidate_generation_98', '候補生成をキャンセル'));
      cancel.textContent = scriptMessage('history_scripts_cancel_99', 'キャンセル');
      cancel.style.minHeight = '44px';
      cancel.style.minWidth = '88px';

      actions.appendChild(start);
      actions.appendChild(cancel);
      panel.appendChild(actions);
      host.appendChild(panel);

      const selectedLimit = () => {
        if (limitMode.value !== 'limited') return null;
        const value = Number(limitInput.value);
        return Number.isInteger(value) && value >= 1 && value <= preCount.videoCount ? value : undefined;
      };
      const updateEstimate = () => {
        const limit = selectedLimit();
        start.disabled = limitMode.value === 'limited' && limit === undefined;
        description.textContent = estimateText(limit);
      };
      limitMode.addEventListener('change', () => {
        limitInput.disabled = limitMode.value !== 'limited';
        updateEstimate();
      });
      limitInput.addEventListener('input', updateEstimate);
      cooldownInput.addEventListener('change', () => {
        ignoreCooldown = cooldownInput.checked === true;
        updateEstimate();
      });
      updateEstimate();

      const previousFocus = document.activeElement;
      return new Promise((resolve) => {
        let settled = false;
        let ruleLoadTimer = null;
        const finish = (confirmed) => {
          if (settled) return;
          settled = true;
          if (ruleLoadTimer !== null) clearTimeout(ruleLoadTimer);
          if (typeof panel.remove === 'function') panel.remove();
          this.cancelGenerationConfirmation = null;
          if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus();
          resolve(confirmed);
        };
        this.cancelGenerationConfirmation = () => finish(false);
        start.addEventListener('click', () => finish({ limit: selectedLimit(), ignoreCooldown }));
        cancel.addEventListener('click', () => finish(false));
        panel.addEventListener('keydown', (event) => {
          if (event.key !== 'Escape') return;
          event.preventDefault();
          if (typeof event.stopPropagation === 'function') event.stopPropagation();
          finish(false);
        });
        if (!estimateRules && typeof loadRulesForEstimate === 'function') {
          ruleLoadTimer = setTimeout(async () => {
            ruleLoadTimer = null;
            try {
              const loadedRules = await loadRulesForEstimate();
              if (!settled && Array.isArray(loadedRules)) {
                estimateRules = loadedRules;
                updateEstimate();
              }
            } catch {
              // Keep the legacy one-request-per-video lower bound visible.
            }
          }, 0);
        }
        if (typeof start.focus === 'function') start.focus();
      });
    }
    async loadRules() {
      if (this.rules) return this.rules;
      const url = chrome.runtime.getURL('composer_rules.json');
      const response = await fetch(url, { cache: 'no-store' });
      if (!response.ok) throw new Error(`composer_rules.json HTTP ${response.status}`);
      const data = await response.json();
      this.rules = Array.isArray(data.rules) ? data.rules : [];
      return this.rules;
    }

    groupUnassigned(records) {
      const groups = new Map();
      for (const record of records) {
        // Role-unit gate: include records that still have ANY missing role
        // (was: only fully-unassigned records). creditsRaw stays required.
        if (!needsCreditEnrichment(record)) continue;
        const channel = record.channel || '(no channel)';
        if (!groups.has(channel)) groups.set(channel, []);
        groups.get(channel).push(record);
      }
      return new Map(Array.from(groups.entries()).sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])));
    }

    addCandidate(candidate) {
      if (!candidate || !candidate.videoId || !roleEntries(candidate).length) return false;
      const channel = candidate.channel || '(no channel)';
      if (!this.candidatesByChannel.has(channel)) this.candidatesByChannel.set(channel, []);
      const list = this.candidatesByChannel.get(channel);
      if (list.some((existing) => existing.id === candidate.id)) return false;
      list.push(candidate);
      return true;
    }

    async fetchMb(channel, title, missingRoles = CREDIT_ROLES) {
      const artist = cleanArtistFromChannel(channel);
      const key = getMbCacheKey(channel, title, missingRoles);
      if (this.fetchCache.mb.has(key)) return this.fetchCache.mb.get(key);
      const response = await sendRuntimeMessage({ type: 'enrichCreditsMb', artist, title, missingRoles });
      if (!response || !response.success) {
        throw new Error((response && (response.error || response.reason)) || 'MusicBrainz fetch failed');
      }
      this.fetchCache.mb.set(key, response);
      return response;
    }

    async recordMbLookup(videoId, details) {
      const response = await sendRuntimeMessage({
        type: 'DB_RPC',
        op: 'RECORD_MB_LOOKUP',
        videoId,
        ...details,
      });
      if (!response || !response.success) {
        throw new Error((response && response.error) || 'RECORD_MB_LOOKUP failed');
      }
      return !!response.result;
    }

    async generateCandidates() {
      if (this.generating || this.committing || this.confirmingGeneration) return;
      const records = this.getRecords();
      const allGroups = this.groupUnassigned(records);
      const sameSongDonorIndex = createSameSongDonorIndex(records);
      const sameSongCandidates = collectSameSongDonorCandidates(records, sameSongDonorIndex);
      if (!allGroups.size && !sameSongCandidates.length) {
        this.resetSession();
        this.setMessage(scriptMessage('history_scripts_nothing_to_enrich_add_videos_and_try_again_100', '補完できる対象がありません。動画を追加してから再度お試しください。'), 'success');
        return;
      }

      const preCount = getEnrichmentPreCount(records);
      this.confirmingGeneration = true;
      this.updateButtons();
      let confirmation = null;
      let rules = Array.isArray(this.rules) ? this.rules : null;
      let rulesLoadAttempt = null;
      try {
        const config = await sendRuntimeMessage({ type: 'getEnrichCreditsConfig' });
        if (!config || !config.success || !(Number(config.rateLimitMs) > 0)) {
          throw new Error(scriptMessage('history_scripts_could_not_get_the_request_interval_101', '通信間隔を取得できません'));
        }
        const loadRulesForEstimate = rules ? null : () => {
          rulesLoadAttempt = this.loadRules()
            .then((loadedRules) => {
              rules = Array.isArray(loadedRules) ? loadedRules : null;
              return loadedRules;
            })
            .catch((error) => {
              rulesLoadAttempt = null;
              throw error;
            });
          return rulesLoadAttempt;
        };
        confirmation = await this.confirmGeneration(
          preCount,
          Number(config.rateLimitMs),
          allGroups,
          rules,
          loadRulesForEstimate,
          records,
          sameSongCandidates.length,
        );
      } catch (error) {
        this.setMessage(scriptMessage('history_scripts_candidate_preflight_failed_1_227', `候補生成の事前確認に失敗しました: ${error.message}`, [error.message]), 'error');
      } finally {
        this.confirmingGeneration = false;
        this.updateButtons();
      }
      if (!confirmation) return;
      let groups = allGroups;

      const beginOk = !this.env.beginMaintenance || this.env.beginMaintenance(scriptMessage('history_scripts_generating_cancel_102', '生成中…（中止）'), true);
      if (!beginOk) {
        this.setMessage(scriptMessage('history_scripts_another_maintenance_task_is_running_103', '他のメンテナンス処理が実行中です。'), 'error');
        return;
      }

      this.candidatesByChannel = new Map();
      this.activeChannel = '';
      this.renderedRows = 0;
      this.errors = [];
      this.abortRequested = false;
      this.generating = true;
      const outcomes = { noRecording: 0, noRoles: 0, cooldown: 0, filtered: 0, fetchError: 0 };
      this.updateButtons();

      try {
        if (!Array.isArray(rules)) {
          rules = rulesLoadAttempt ? await rulesLoadAttempt : await this.loadRules();
        }
        const ruleByChannel = new Map(rules.map((rule) => [rule.channel, rule]));
        groups = limitEnrichmentGroupsByDue(allGroups, confirmation.limit,
          createMbDueCheck(new Set(ruleByChannel.keys()), confirmation.ignoreCooldown, Date.now()));
        this.setMessage(scriptMessage('history_scripts_matching_1_channels_228', `${groups.size}チャンネルを照合します。`, [groups.size]));
        // Share accepted roles across the local passes and MusicBrainz so later
        // sources cannot propose a second value for an already covered role.
        const statesByVideoId = new Map();
        const getState = (video) => {
          if (!statesByVideoId.has(video.videoId)) {
            statesByVideoId.set(video.videoId, { video, missing: new Set(getMissingCreditRoles(video)) });
          }
          return statesByVideoId.get(video.videoId);
        };
        const applyCandidate = (state, candidate) => {
          if (this.abortRequested || !candidate) return;
          const roles = coveredNeededRoles(candidate, state.missing)
            .filter((role) => !isRejectedCandidateValue(state.video, role, candidate[role]));
          if (!roles.length) return;
          if (this.addCandidate(limitCandidateToRoles(candidate, roles))) {
            roles.forEach((role) => state.missing.delete(role));
            return true;
          }
        };

        // Rules retain priority over donors, within the existing limited groups.
        for (const [channel, videos] of groups) {
          if (this.abortRequested) break;
          const rule = ruleByChannel.get(channel);
          for (const video of videos) {
            if (this.abortRequested) break;
            const state = getState(video);
            if (rule) applyCandidate(state, createRuleCandidate(video, rule));
          }
        }

        // A rule names the channel's composer, so it needs no credit text in the description.
        // These videos stay out of the MusicBrainz groups, which still require that text.
        const groupedIds = new Set(Array.from(allGroups.values()).flat().map((video) => video.videoId));
        for (const record of records) {
          if (this.abortRequested) break;
          const rule = ruleByChannel.get(record.channel || '');
          if (!rule || groupedIds.has(record.videoId) || !needsCreditEnrichment(record, { requireRawHint: false })) continue;
          applyCandidate(getState(record), createRuleCandidate(record, rule));
        }

        // Local transfers need neither a raw-credit hint nor a network-work limit.
        for (const { record, candidate } of sameSongCandidates) {
          if (this.abortRequested) break;
          applyCandidate(getState(record), candidate);
        }

        const entries = Array.from(groups.entries());
        for (let i = 0; i < entries.length; i++) {
          const [channel, videos] = entries[i];
          if (this.abortRequested) break;
          const progressLabel = `${i + 1}/${entries.length}ch: ${channel}`;
          // Source 3: MusicBrainz per still-missing video (no channel-level gate —
          // one success elsewhere no longer starves the other videos, HANDOFF §3.3).
          const pending = videos.map((video) => statesByVideoId.get(video.videoId))
            .filter((state) => state.missing.size && !this.abortRequested);
          // A channel whose every video is in MusicBrainz cooldown would only be
          // skipped one by one; count it and move on without showing it as work.
          // Each video is judged once; the per-video loop below reuses the result.
          const mbApi = window.CreditTarget;
          const dueFlags = pending.map((state) => !mbApi || typeof mbApi.shouldQueryMb !== 'function'
            || mbApi.shouldQueryMb(state.video, {
              artist: cleanArtistFromChannel(channel), title: state.video.title || '',
              missingRoles: Array.from(state.missing), now: Date.now(), ignoreCooldown: confirmation.ignoreCooldown === true,
            }));
          if (pending.length && !dueFlags.some(Boolean)) {
            outcomes.cooldown += pending.length;
            continue;
          }
          this.updateProgress(progressLabel, i / entries.length);
          if (this.env.updateMaintenance) this.env.updateMaintenance(scriptMessage('history_scripts_generating_cancel_102', '生成中…（中止）'), true);
          for (let j = 0; j < pending.length; j++) {
            const state = pending[j];
            if (this.abortRequested) break;
            // Per-video progress: a single large channel is one MusicBrainz call
            // per second, so channel-level progress looks frozen for minutes.
            this.updateProgress(
              scriptMessage('history_scripts_1_song_2_3_4_229', `${progressLabel} — ${j + 1}/${pending.length}曲: ${truncateProgressTitle(state.video.title)}`, [progressLabel, j + 1, pending.length, truncateProgressTitle(state.video.title)]),
              (i + j / pending.length) / entries.length,
            );
            const title = state.video.title || '';
            const artist = cleanArtistFromChannel(channel);
            const missingRoles = Array.from(state.missing);
            const api = window.CreditTarget;
            if (!dueFlags[j]) { outcomes.cooldown++; continue; }
            const queryFingerprint = api && typeof api.mbQueryFingerprint === 'function'
              ? api.mbQueryFingerprint(artist, title)
              : `${String(artist).normalize('NFKC').trim().replace(/\s+/gu, ' ').toLowerCase()}\u0000${String(title).normalize('NFKC').trim().replace(/\s+/gu, ' ').toLowerCase()}`;
            const initialSnapshot = api && typeof api.enrichmentSnapshot === 'function'
              ? api.enrichmentSnapshot(state.video) : null;
            let mb = null;
            try {
              mb = await this.fetchMb(channel, title, missingRoles);
            } catch (error) {
              outcomes.fetchError++;
              try {
                await this.recordMbLookup(state.video.videoId, {
                  status: 'error',
                  missingRoles,
                  queryFingerprint,
                  now: Date.now(),
                  ignoreCooldown: confirmation.ignoreCooldown === true,
                });
              } catch (recordError) {
                this.errors.push(scriptMessage('history_scripts_1_musicbrainz_record_2_230', `${channel}: MusicBrainz 記録 ${recordError.message}`, [channel, recordError.message]));
              }
              this.errors.push(`${channel}: MusicBrainz ${error.message}`);
              continue;
            }
            if (!mb || !mb.candidate) {
              if (mb && mb.reason === 'no-roles') outcomes.noRoles++;
              else outcomes.noRecording++;
            }
            if (this.abortRequested) break;
            const noProgress = state.missing.size === getMissingCreditRoles(state.video).length;
            const searchedWithoutResult = mb && mb.success === true && (mb.candidate
              ? !coveredNeededRoles(mb.candidate, state.missing).length
              : ['no-recording', 'no-roles'].includes(mb.reason));
            const notFound = typeof initialSnapshot === 'string' && noProgress && searchedWithoutResult
              ? { version: api.ENRICHMENT_RULE_VERSION, snapshot: initialSnapshot } : null;
            const status = mb && mb.candidate
              ? 'found'
              : (mb && mb.reason === 'no-roles' ? 'no-roles' : 'not-found');
            try {
              const recorded = await this.recordMbLookup(state.video.videoId, {
                status,
                notFound,
                missingRoles,
                queryFingerprint,
                now: Date.now(),
                ignoreCooldown: confirmation.ignoreCooldown === true,
              });
              if (recorded && notFound) {
                // Keep repeated runs in this open history page in sync with the DB.
                state.video.mbLookup = {
                  status, notFound, missingRoles, queryFingerprint, attempts: 0,
                  checkedAt: Date.now(), nextEligibleAt: Date.now() + api.MB_RECHECK_MS,
                };
              }
            } catch (error) {
              this.errors.push(scriptMessage('history_scripts_1_musicbrainz_record_2_231', `${channel}: MusicBrainz 記録 ${error.message}`, [channel, error.message]));
            }
            try {
              const m = mb && mb.candidate;
              const candidate = m && candidateFromSong(state.video, {
                title: m.mbTitle || mb.title || state.video.title || '',
                composer: m.composer || '',
                lyricist: m.lyricist || '',
                arranger: m.arranger || '',
              }, typeof m.sim === 'number' ? m.sim : similarity(state.video.title || '', m.mbTitle || ''), 'mb', m.stage || '', {
                roleRecordingIds: m.roleRecordingIds || {},
                autoEligible: m.autoEligible === true,
                requiresManualReview: m.requiresManualReview !== false,
                recordingVersion: m.recordingVersion || '',
                mbRecordingVersion: m.mbRecordingVersion || '',
                versionMatch: m.versionMatch === true,
                manualReviewReason: m.manualReviewReason || '',
              });
              if (m && !applyCandidate(state, candidate)) outcomes.filtered++;
            } catch (error) {
              this.errors.push(scriptMessage('history_scripts_1_musicbrainz_candidate_2_232', `${channel}: MusicBrainz 候補 ${error.message}`, [channel, error.message]));
            }
          }
          this.renderAll();
        }

        this.updateProgress(this.abortRequested ? scriptMessage('history_scripts_cancelled_104', '中止しました') : scriptMessage('history_scripts_candidate_generation_complete_105', '候補生成完了'), 1);
        const candidates = this.getAllCandidates().length;
        const selected = this.getSelectedCandidates().length;
        const suffix = this.errors.length ? scriptMessage('history_scripts_errors_1_233', ` / エラー ${this.errors.length}件`, [this.errors.length]) : '';
        const summary = scriptMessage('history_scripts_mb_outcome_summary',
          `外部DB：曲なし ${outcomes.noRecording}件／クレジットなし ${outcomes.noRoles}件／再検索待ち ${outcomes.cooldown}件／候補条件に合わず ${outcomes.filtered}件／取得エラー ${outcomes.fetchError}件`,
          [outcomes.noRecording, outcomes.noRoles, outcomes.cooldown, outcomes.filtered, outcomes.fetchError]);
        this.setMessage(scriptMessage('history_scripts_generated_1_candidates_2_selected_3_234', `候補 ${candidates}件、確定予定 ${selected}件を生成しました${suffix}。`, [candidates, selected, suffix]) + ' ' + summary, this.errors.length ? undefined : 'success');
      } catch (error) {
        this.setMessage(scriptMessage('history_scripts_candidate_generation_failed_1_235', `候補生成に失敗しました: ${error.message}`, [error.message]), 'error');
      } finally {
        this.generating = false;
        this.abortRequested = false;
        if (this.env.endMaintenance) this.env.endMaintenance();
        this.updateButtons();
        this.renderAll();
      }
    }

    getSortedChannels() {
      return Array.from(this.candidatesByChannel.entries())
        .filter((entry) => entry[1].length > 0)
        .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
        .map((entry) => entry[0]);
    }

    getActiveCandidates() {
      if (!this.activeChannel || !this.candidatesByChannel.has(this.activeChannel)) return [];
      const list = [...(this.candidatesByChannel.get(this.activeChannel) || [])];
      if (this.sortKey === 'default') return list;
      const dir = this.sortDir === 'desc' ? -1 : 1;
      list.sort((a, b) => {
        const av = this.sortValue(a, this.sortKey);
        const bv = this.sortValue(b, this.sortKey);
        if (typeof av === 'number' || typeof bv === 'number') {
          return ((av || 0) - (bv || 0)) * dir;
        }
        return String(av || '').localeCompare(String(bv || '')) * dir;
      });
      return list;
    }

    sortValue(candidate, key) {
      if (key === 'title') return candidate.title || '';
      if (key === 'value') return roleEntries(candidate).map((role) => role.value).join(' ');
      if (key === 'role') return roleEntries(candidate).map((role) => role.label).join('/');
      if (key === 'source') return candidate.source || '';
      if (key === 'sim') return candidate.sim == null ? -1 : candidate.sim;
      return '';
    }

    setSort(key) {
      if (!key) return;
      if (this.sortKey === key) {
        this.sortDir = this.sortDir === 'asc' ? 'desc' : 'asc';
      } else {
        this.sortKey = key;
        this.sortDir = key === 'sim' ? 'desc' : 'asc';
      }
      this.renderTable(true);
      this.renderSortHeaders();
    }

    renderSortHeaders() {
      if (!this.modal) return;
      this.modal.querySelectorAll('[data-enrich-sort]').forEach((header) => {
        const active = header.dataset.enrichSort === this.sortKey;
        header.dataset.sortActive = active ? 'true' : 'false';
        header.title = active ? scriptMessage('history_scripts_click_to_sort_1_236', `クリックで${this.sortDir === 'asc' ? '降順' : '昇順'}に並べ替え`, [this.sortDir === 'asc' ? scriptMessage('history_scripts_descending_107', '降順') : scriptMessage('history_scripts_ascending_108', '昇順')]) : scriptMessage('history_scripts_click_to_sort_106', 'クリックで並べ替え');
      });
    }

    getAllCandidates() {
      return Array.from(this.candidatesByChannel.values()).flat();
    }

    getSelectedCandidates() {
      return this.getAllCandidates().filter((candidate) => candidate.selected);
    }

    renderAll() {
      this.renderTabs();
      this.renderTable(true);
      this.renderSortHeaders();
      this.updateTotals();
      this.updateButtons();
    }

    renderTabs() {
      if (!this.tabsEl) return;
      const channels = this.getSortedChannels();
      if (!channels.length) {
        this.activeChannel = '';
        this.tabsEl.textContent = '';
        return;
      }
      if (!this.activeChannel || !this.candidatesByChannel.has(this.activeChannel)) {
        this.activeChannel = channels[0];
      }
      this.tabsEl.textContent = '';
      for (const channel of channels) {
        const candidates = this.candidatesByChannel.get(channel) || [];
        const selected = candidates.filter((candidate) => candidate.selected).length;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'enrich-tab';
        button.classList.toggle('active', channel === this.activeChannel);
        button.textContent = `${channel}(${selected}/${candidates.length})`;
        button.addEventListener('click', () => {
          this.activeChannel = channel;
          this.renderTable(true);
          this.renderTabs();
        });
        this.tabsEl.appendChild(button);
      }
    }

    renderTable(reset) {
      if (!this.bodyEl) return;
      if (reset) {
        this.bodyEl.textContent = '';
        this.renderedRows = 0;
        if (this.tableWrap) this.tableWrap.scrollTop = 0;
      }
      this.renderMoreRows();
      setHidden(this.emptyEl, this.getActiveCandidates().length > 0);
    }

    renderMoreRows() {
      if (!this.bodyEl) return;
      const candidates = this.getActiveCandidates();
      if (this.renderedRows >= candidates.length) return;
      const fragment = document.createDocumentFragment();
      const end = Math.min(this.renderedRows + RENDER_CHUNK_SIZE, candidates.length);
      for (let i = this.renderedRows; i < end; i++) {
        fragment.appendChild(this.renderCandidateRow(candidates[i]));
      }
      this.bodyEl.appendChild(fragment);
      this.renderedRows = end;
    }

    renderCandidateRow(candidate) {
      const row = document.createElement('tr');
      const auto = candidate.sim == null || candidate.autoEligible === true;
      row.className = auto ? 'enrich-row-auto' : 'enrich-row-review';

      const selectCell = document.createElement('td');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = !!candidate.selected;
      checkbox.addEventListener('change', () => {
        candidate.selected = checkbox.checked;
        this.updateTotals();
        this.renderTabs();
        this.updateButtons();
      });
      selectCell.appendChild(checkbox);
      row.appendChild(selectCell);

      const titleCell = document.createElement('td');
      const link = document.createElement('a');
      link.className = 'title-link';
      link.href = `https://youtu.be/${encodeURIComponent(candidate.videoId)}`;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = candidate.title || candidate.videoId;
      titleCell.appendChild(link);
      if (candidate.matchedTitle) {
        const matched = document.createElement('span');
        matched.className = 'muted';
        matched.textContent = `matched: ${candidate.matchedTitle}`;
        titleCell.appendChild(matched);
      }
      row.appendChild(titleCell);

      const valueCell = document.createElement('td');
      valueCell.className = 'value-cell';
      const roles = roleEntries(candidate);
      for (const role of roles) {
        const line = document.createElement('div');
        line.textContent = `${role.label}: ${role.value}`;
        valueCell.appendChild(line);
      }
      row.appendChild(valueCell);

      const roleCell = document.createElement('td');
      roleCell.textContent = roles.map((role) => role.label).join('/');
      row.appendChild(roleCell);

      const sourceCell = document.createElement('td');
      const sourceLabel = CREDIT_SOURCE_LABELS[sourceToCreditsSource(candidate.source)] || candidate.source;
      sourceCell.textContent = candidate.sourceDetail
        ? `${sourceLabel} (${candidate.sourceDetail})`
        : sourceLabel;
      row.appendChild(sourceCell);

      const simCell = document.createElement('td');
      simCell.textContent = candidate.sim == null ? '-' : candidate.sim.toFixed(3);
      row.appendChild(simCell);

      const rejectCell = document.createElement('td');
      const reject = document.createElement('button');
      reject.type = 'button';
      reject.className = 'sort-btn';
      reject.textContent = scriptMessage('history_scripts_reject_19', '却下');
      reject.setAttribute('aria-label', scriptMessage('history_scripts_reject_candidate_for_1_237', `${candidate.title || candidate.videoId} の候補を却下`, [candidate.title || candidate.videoId]));
      reject.disabled = this.rejecting.has(candidate.id);
      reject.addEventListener('click', () => { void this.rejectCandidate(candidate); });
      rejectCell.appendChild(reject);
      row.appendChild(rejectCell);

      return row;
    }

    // 却下は「この値はこの動画には当たらない」という記録。確認センターから移設した
    // （2026-09-01）ので、書き込む鍵は向こうと同じ creditReviewRejections。
    async rejectCandidate(candidate) {
      if (!candidate || this.rejecting.has(candidate.id)) return;
      const record = (this.getRecords() || [])
        .find((entry) => entry && String(entry.videoId) === String(candidate.videoId));
      if (!record) {
        this.setMessage(scriptMessage('history_scripts_cannot_reject_video_record_not_found_109', 'この動画の記録が見つからないため却下できません。'), 'error');
        return;
      }
      this.rejecting.add(candidate.id);
      this.renderTable(true);
      try {
        for (const entry of roleEntries(candidate)) {
          const signature = candidateRejectionSignature(entry.value);
          if (!signature) continue;
          // DB_RPC の応答は {success, result:{updated,...}} の入れ子。既存の
          // performManualMutation と同じ読み方をする（直に updated を見ると、
          // 保存できていても失敗と判定する）。
          const response = await this.sendManualMutation({
            videoId: String(candidate.videoId),
            role: entry.key,
            value: record[entry.key],
            expectedCurrent: record[entry.key],
            expectedSource: this.effectiveManualSource(record, entry.key),
            rejectCandidate: signature,
          });
          if (!response || response.success !== true || (response.result || {}).updated !== true) {
            const detail = (response && response.error) || scriptMessage('history_scripts_could_not_save_110', '保存できませんでした');
            this.setMessage(scriptMessage('history_scripts_could_not_save_rejection_1_the_candidate_was_kept_238', `却下を保存できませんでした（${detail}）。候補は残しています。`, [detail]), 'error');
            return;
          }
          const rejections = record.creditReviewRejections
            && typeof record.creditReviewRejections === 'object'
            && !Array.isArray(record.creditReviewRejections)
            ? record.creditReviewRejections : {};
          rejections[entry.key] = signature;
          record.creditReviewRejections = rejections;
        }
        this.removeCandidate(candidate);
        this.setMessage(scriptMessage('history_scripts_candidate_rejected_it_will_be_excluded_from_future_g_111', '候補を却下しました。次回の候補生成でも出てきません。'), 'success');
      } catch (error) {
        this.setMessage(scriptMessage('history_scripts_could_not_save_rejection_1_239', `却下を保存できませんでした: ${error.message}`, [error.message]), 'error');
      } finally {
        this.rejecting.delete(candidate.id);
        this.renderAll();
        this.updateTotals();
        this.updateButtons();
      }
    }

    removeCandidate(candidate) {
      for (const [channel, list] of this.candidatesByChannel) {
        const index = list.findIndex((entry) => entry.id === candidate.id);
        if (index === -1) continue;
        list.splice(index, 1);
        if (!list.length) this.candidatesByChannel.delete(channel);
        return true;
      }
      return false;
    }

    updateTotals() {
      const all = this.getAllCandidates();
      const selected = all.filter((candidate) => candidate.selected);
      if (this.totalEl) this.totalEl.textContent = scriptMessage('history_scripts_selected_1_candidates_2_240', `確定予定 ${selected.length}件 / 候補 ${all.length}件`, [selected.length, all.length]);
    }

    selectedPlan() {
      return this.getSelectedCandidates().map((candidate) => ({
        videoId: candidate.videoId,
        title: candidate.title,
        channel: candidate.channel,
        composer: candidate.composer || '',
        lyricist: candidate.lyricist || '',
        arranger: candidate.arranger || '',
        source: candidate.source,
        creditsSource: sourceToCreditsSource(candidate.source),
        sim: candidate.sim,
        matchedTitle: candidate.matchedTitle || '',
      }));
    }

    downloadPlan() {
      const plan = this.selectedPlan();
      if (!plan.length) return;
      const payload = {
        exportedAt: new Date().toISOString(),
        appVersion: chrome.runtime.getManifest().version,
        count: plan.length,
        rows: plan,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `yt-enrich-credits-plan-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    async fetchFreshRecords() {
      const fallback = () => sendRuntimeMessage({ type: 'EXPORT_DATA', source: 'enrich-credits' });
      const data = typeof ExtensionHistoryReader !== 'undefined'
        ? await ExtensionHistoryReader.readEnvelope('enrich-credits').catch(fallback)
        : await fallback();
      if (data && data.__error) throw new Error(data.message || 'EXPORT_DATA failed');
      return unwrapWatchedRecords(data);
    }

    async updateCredits(candidate, freshRecord) {
      const credits = {};
      for (const field of ['composer', 'lyricist', 'arranger']) {
        if (candidate[field] && isBlank(freshRecord[field])) credits[field] = candidate[field];
      }
      if (!Object.keys(credits).length) return false;
      const response = await sendRuntimeMessage({
        type: 'DB_RPC',
        op: 'UPDATE_CREDITS',
        videoId: candidate.videoId,
        credits,
        creditsSource: sourceToCreditsSource(candidate.source),
        // force:false — honour the dialog's "only blank fields" promise and let
        // db.js re-check emptiness at write time, closing the stale-snapshot gap
        // where two same-video candidates could race on one blank role.
        force: false,
      });
      if (!response || !response.success) {
        throw new Error((response && response.error) || 'UPDATE_CREDITS failed');
      }
      return !!response.result;
    }

    async commitSelected() {
      if (this.committing || this.generating) return;
      const selected = this.getSelectedCandidates();
      if (!selected.length) return;
      if (!confirm(scriptMessage('history_scripts_write_composer_lyricist_arranger_credits_to_1_videos_241', `${selected.length}件の動画にcomposer/lyricist/arrangerを書き込みます。既存値が空のフィールドのみ上書きされます。続行しますか？`, [selected.length]))) {
        return;
      }

      this.committing = true;
      this.updateButtons();
      this.setMessage(scriptMessage('history_scripts_writing_credits_112', '書き戻し中です。'));
      const beginOk = !this.env.beginMaintenance || this.env.beginMaintenance(scriptMessage('history_scripts_writing_credits_113', '書き戻し中…'), false);
      if (!beginOk) {
        this.committing = false;
        this.setMessage(scriptMessage('history_scripts_another_maintenance_task_is_running_103', '他のメンテナンス処理が実行中です。'), 'error');
        this.updateButtons();
        return;
      }
      try {
        const fresh = await this.fetchFreshRecords();
        const byId = new Map(fresh.map((record) => [record.videoId, record]));
        let updated = 0;
        let skipped = 0;
        for (let i = 0; i < selected.length; i++) {
          const candidate = selected[i];
          const freshRecord = byId.get(candidate.videoId);
          if (!freshRecord) {
            skipped++;
            continue;
          }
          const didUpdate = await this.updateCredits(candidate, freshRecord);
          if (didUpdate) updated++;
          else skipped++;
          this.updateProgress(scriptMessage('history_scripts_writing_1_2_242', `書き戻し ${i + 1}/${selected.length}`, [i + 1, selected.length]), (i + 1) / selected.length);
        }
        this.setMessage(scriptMessage('history_scripts_updated_1_items_skipped_2_243', `${updated}件を更新しました。スキップ ${skipped}件。`, [updated, skipped]), 'success');
        if (this.env.notify) this.env.notify(scriptMessage('history_scripts_updated_1_items_244', `${updated}件を更新しました`, [updated]));
        if (this.env.reloadData) setTimeout(() => this.env.reloadData(), 300);
        setTimeout(() => {
          this.resetSession();
          this.close();
        }, 500);
      } catch (error) {
        this.setMessage(scriptMessage('history_scripts_could_not_write_credits_1_245', `書き戻しに失敗しました: ${error.message}`, [error.message]), 'error');
      } finally {
        this.committing = false;
        if (beginOk && this.env.endMaintenance) this.env.endMaintenance();
        this.updateButtons();
      }
    }
  }

  window.EnrichCredits = {
    create: (env) => new EnrichCreditsController(env),
  };

  window.EnrichCreditsTestHooks = {
    normalizeTitle,
    sequenceRatio,
    similarity,
    bestMatch,
    isBlank,
    isUnassignedCreditRecord,
    CREDIT_ROLES,
    getMissingCreditRoles,
    CREDIT_ROLE_LABELS,
    CREDIT_ROLE_SEARCH_LABELS,
    CREDIT_SOURCE_LABELS,
    buildManualSearchQuery,
    getManualReviewRows,
    getManualNameGroups,
    validateManualCreditInput,
    manualRecordMatchesSearch,
    needsCreditEnrichment,
    getEnrichmentPreCount,
    getLimitedVideoCount,
    getMinimumEnrichmentRequestCount,
    getMbCacheKey,
    ENRICH_REQUESTS_PER_VIDEO_MIN,
    ENRICH_REQUESTS_PER_VIDEO_MAX,
    estimateEnrichmentMinutes,
    buildEnrichmentConfirmText,
    limitEnrichmentGroups,
    limitEnrichmentGroupsByDue,
    createMbDueCheck,
    coveredNeededRoles,
    limitCandidateToRoles,
    candidateRejectionSignature,
    isRejectedCandidateValue,
    waterfallAccept,
    createRuleCandidate,
    normalizeSameSongTitle,
    normalizeSameSongChannel,
    sameSongGroupKey,
    isSameSongDuration,
    createSameSongDonorIndex,
    createSameSongDonorCandidate,
    collectSameSongDonorCandidates,
    candidateFromSong,
    sourceToCreditsSource,
  };
}());
