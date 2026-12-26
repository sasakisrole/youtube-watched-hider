// Frozen original Japanese and reviewed English.
const golden = {
  "history_rereadCredits": [
    "作曲者が空の曲を読み直す（$1本）",
    "Read songs without credits again ($1)"
  ],
  "history_rereadCreditsLabel": [
    "作曲者が空の曲の読み直し",
    "Songs without credits"
  ],
  "history_releaseSplit": [
    "Releaseの$1本を分ける",
    "Split $1 Release songs by artist"
  ],
  "history_releaseSplitLabel": [
    "「Release - Topic」のアーティスト名",
    "Artist names for “Release - Topic”"
  ],
  "history_nativeNamesFind": [
    "日本語名を調べる",
    "Find Japanese names"
  ],
  "history_nativeNamesStop": [
    "中止",
    "Stop"
  ],
  "history_nativeNamesProgress": [
    "照会中 $1 / $2",
    "Looking up $1 / $2"
  ],
  "history_nativeNamesWaiting": [
    "混雑のため待機中（$1 / $2）。開いたままにすると自動で続きます",
    "MusicBrainz is busy; waiting ($1 / $2). Keep this page open and it continues automatically."
  ],
  "history_nativeNamesStopped": [
    "中止しました（$1 / $2）。もう一度押すと続きから調べます",
    "Stopped ($1 / $2). Press again to continue."
  ],
  "history_nativeNamesDone": [
    "$1組を調べ、$2組の日本語名が見つかりました",
    "Checked $1 artists and found $2 Japanese names"
  ],
  "history_nativeNamesNothing": [
    "表示中のアーティストは照会済みです",
    "All listed artists have been checked"
  ],
  "history_nativeNamesError": [
    "照会できませんでした（$1）。もう一度押すと続きから調べます",
    "Lookup failed ($1). Press again to continue."
  ],
  "history_recheckChangeSource": ["名前は変えず、手動確定から再確認済みに変更します（今後の再確認で変更候補になります）", "Keeps the name and changes its source from manually confirmed to rechecked (future rechecks can propose changes)"],
  "history_nonroleError": [
    "指定を保存できませんでした。もう一度お試しください。",
    "Could not save the designation. Please try again."
  ],
  "history_nonroleAssigned": [
    "指定済みの名前（取り消し）",
    "Designated names (undo)"
  ],
  "history_nonrolePerformer": [
    "演奏者",
    "Performer"
  ],
  "history_nonroleLabel": [
    "レーベル",
    "Label"
  ],
  "history_nonroleRemove": [
    "指定を取り消す",
    "Remove designation"
  ],
  "history_nonroleNote": [
    "この名前を演奏者・レーベルとして指定すると、すべての曲の役割不明から外れます。作曲・作詞・編曲の保存値は変わりません。",
    "Designating this name as a performer or label removes it from unknown roles on all songs. Saved composer, lyricist and arranger values stay unchanged."
  ],
  "history_nonroleSetPerformer": [
    "演奏者に指定",
    "Designate as performer"
  ],
  "history_nonroleSetLabel": [
    "レーベルに指定",
    "Designate as label"
  ],
  "history_manualNameSaved": [
    "保存 $1件 / 未保存 $2件（選んだ役割が入力済み: $3件）。入力済みの値は上書きしません。その他の未保存は対象の変更・競合・保存失敗です。動画ごとの表示で確認してください。",
    "Saved $1 / Not saved $2 (chosen role already filled: $3). Existing values are never overwritten. Other unsaved songs changed eligibility, had a conflict, or failed to save. Check the video view."
  ],
  "history_manualNameCount": [
    "役割不明 $1名",
    "Names with unknown roles: $1"
  ],
  "history_manualNameNote": [
    "他の曲での役割は参考です。曲を確認し、役割を選んで保存してください。",
    "Roles on other songs are for reference only. Review the songs, choose a role, then save."
  ],
  "history_manualNameLabel": [
    "名前（曲数順）",
    "Name (most songs first)"
  ],
  "history_manualNameChoose": [
    "名前を選択",
    "Choose a name"
  ],
  "history_manualNameReferences": [
    "他の曲での役割（参考）",
    "Roles on other songs (reference)"
  ],
  "history_manualNameNoReference": [
    "参考となる役割はありません。",
    "No role references available."
  ],
  "history_manualNameRole": [
    "チェックした曲に保存する役割",
    "Role to save on checked songs"
  ],
  "history_manualNameChooseRole": [
    "役割を選択",
    "Choose a role"
  ],
  "history_manualNameSave": [
    "チェックした曲に保存",
    "Save on checked songs"
  ],
  "history_manualNameSaveCount": [
    "チェックした $1曲に保存",
    "Save on checked songs ($1)"
  ],
  "history_manualNameToggle": [
    "全曲のチェックを切り替え",
    "Toggle all songs"
  ],
  "history_manualNameOpen": [
    "動画を確認",
    "Open video"
  ],
  "history_manualNameMore": [
    "続きを表示（残り $1曲）",
    "Show more (remaining: $1)"
  ],
  "history_recheckChangeLabel": ["変更の内容：$VALUE$", "Change: $VALUE$"],
  "history_recheckChangeFormat": ["区切りを「, 」に揃えるだけです（名前は変わりません）", "Separators only become \", \" (names stay the same)"],
  "history_recheckChangeClear": ["この役割の値を消します", "Clears this role"],
  "history_recheckChangeCleanup": ["名前以外の余分な表記を除きます", "Removes extra text that is not part of the names"],
  "history_recheckChangeReading": ["同じ人の日本語表記に揃えます", "Uses the same person's Japanese name"],
  "history_recheckChangeSpelling": ["同じ名前の書き方（大文字・小文字や記号）を変えます", "Changes how the same name is written (case or symbols)"],
  "history_recheckChangeAdded": ["追加 $VALUE$", "Adds $VALUE$"],
  "history_recheckChangeRemoved": ["削除 $VALUE$", "Removes $VALUE$"],
  "history_recheckNonSong": ["曲の動画ではないため消す：BGM・素材表記、または曲名に結びつかない注記", "Clear non-song credit: background/material music or annotation without a matching song title"],
  "history_correctionEvidence": ["確認元の資料を開く", "Open supporting source"],
  "history_recheckCleanupRemoved": ["除去する部分（1件ずつ確認）：", "Removed (review individually):"],
  "history_scripts_mb_outcome_summary": ["外部DB：曲なし $1件／クレジットなし $2件／再検索待ち $3件／候補条件に合わず $4件／取得エラー $5件", "External DB: no song $1 / no credits $2 / waiting to retry $3 / candidate requirements not met $4 / fetch errors $5"],
  "history_scripts_conflict_1": [
    "競合",
    "Conflict"
  ],
  "history_scripts_needs_review_2": [
    "要確認",
    "Needs review"
  ],
  "history_scripts_automatic_candidate_3": [
    "自動候補",
    "Automatic candidate"
  ],
  "history_scripts_unresolved_4": [
    "未解決",
    "Unresolved"
  ],
  "history_scripts_verified_5": [
    "確認済み",
    "Verified"
  ],
  "history_scripts_composer_6": [
    "作曲",
    "Composer"
  ],
  "history_scripts_lyricist_7": [
    "作詞",
    "Lyricist"
  ],
  "history_scripts_arranger_8": [
    "編曲",
    "Arranger"
  ],
  "history_scripts_unknown_title_9": [
    "タイトル不明",
    "Unknown title"
  ],
  "history_scripts_unknown_channel_10": [
    "チャンネル不明",
    "Unknown channel"
  ],
  "history_scripts_current_value_11": [
    "現在値",
    "Current value"
  ],
  "history_scripts_not_set_12": [
    "未設定",
    "Not set"
  ],
  "history_scripts_candidate_13": [
    "候補",
    "Candidate"
  ],
  "history_scripts_none_14": [
    "なし",
    "None"
  ],
  "history_scripts_values_conflict_please_review_them_15": [
    "値が食い違っています。内容を確認してください。",
    "Values conflict. Please review them."
  ],
  "history_scripts_select_a_candidate_to_confirm_16": [
    "確定する候補を選択",
    "Select a candidate to confirm"
  ],
  "history_scripts_select_none_17": [
    "どれも選ばない",
    "Select none"
  ],
  "history_scripts_adopt_18": [
    "採用",
    "Adopt"
  ],
  "history_scripts_reject_19": [
    "却下",
    "Reject"
  ],
  "history_scripts_confirm_selection_20": [
    "選択を確定",
    "Confirm selection"
  ],
  "history_scripts_undo_21": [
    "元に戻す",
    "Undo"
  ],
  "history_scripts_saving_is_unavailable_22": [
    "保存機能を利用できません。",
    "Saving is unavailable."
  ],
  "history_scripts_saving_23": [
    "保存しています。",
    "Saving…"
  ],
  "history_scripts_confirm_24": [
    "確定",
    "Confirm"
  ],
  "history_scripts_saving_rejection_25": [
    "却下を保存しています。",
    "Saving rejection…"
  ],
  "history_scripts_could_not_save_the_rejection_the_candidate_is_still__26": [
    "却下の保存に失敗しました。候補は表示されたままです。",
    "Could not save the rejection. The candidate is still shown."
  ],
  "history_scripts_rejected_27": [
    "却下しました。",
    "Rejected."
  ],
  "history_scripts_kept_without_changes_28": [
    "変更せず、そのまま残しました。",
    "Kept without changes."
  ],
  "history_scripts_undoing_29": [
    "元に戻しています。",
    "Undoing…"
  ],
  "history_scripts_could_not_save_the_undo_nothing_has_changed_30": [
    "取り消しの保存に失敗しました。現在の状態は変わっていません。",
    "Could not save the undo. Nothing has changed."
  ],
  "history_scripts_undone_31": [
    "元に戻しました。",
    "Undone."
  ],
  "history_scripts_no_matches_within_the_display_limit_32": [
    "表示上限内に該当なし",
    "No matches within the display limit"
  ],
  "history_scripts_no_matches_33": [
    "該当なし",
    "No matches"
  ],
  "history_scripts_youtube_topic_channel_name_34": [
    "YouTube の「- Topic」チャンネル名",
    "YouTube “- Topic” channel name"
  ],
  "history_scripts_no_official_profile_candidates_in_the_current_data_35": [
    "現在の集計には公式プロファイル候補がありません。",
    "No official profile candidates in the current data."
  ],
  "history_scripts_topic_candidate_36": [
    "Topic候補",
    "Topic candidate"
  ],
  "history_scripts_official_candidate_37": [
    "公式候補",
    "Official candidate"
  ],
  "history_scripts_repair_needed_legacy_channel_id_38": [
    "要修復: 旧形式のチャンネルIDです",
    "Repair needed: legacy channel ID"
  ],
  "history_scripts_review_registration_39": [
    "登録内容を確認",
    "Review registration"
  ],
  "history_scripts_exclude_candidate_40": [
    "候補から外す",
    "Exclude candidate"
  ],
  "history_scripts_hide_unwanted_candidates_such_as_channels_with_multi_41": [
    "複数アーティストが混ざるチャンネルなど、候補に出したくないものを隠します（あとで戻せます）",
    "Hide unwanted candidates, such as channels with multiple artists (you can undo this)."
  ],
  "history_scripts_topic_description_42": [
    "Topic 概要欄",
    "Topic description"
  ],
  "history_scripts_video_description_43": [
    "一般動画の概要欄",
    "Video description"
  ],
  "history_scripts_fixed_rule_44": [
    "固定ルール",
    "Fixed rule"
  ],
  "history_mbStrict": [
    "厳密一致",
    "Strict match"
  ],
  "history_mbFuzzy": [
    "あいまい一致",
    "Fuzzy match"
  ],
  "history_mbArtistCleanup": [
    "アーティスト名を整えて照合",
    "Matched after cleaning the artist name"
  ],
  "history_mbAlternateRecording": [
    "別の録音を採用",
    "Used another recording"
  ],
  "history_mbNonStrict": [
    "厳密一致ではない",
    "Not a strict match"
  ],
  "history_mbRecordingVersion": [
    "版の確認が必要",
    "Version needs checking"
  ],
  "history_mbVersionMismatch": [
    "版が一致しない",
    "Version does not match"
  ],
  "history_scripts_another_video_of_the_same_song_45": [
    "同一楽曲の別動画",
    "Another video of the same song"
  ],
  "history_scripts_manual_entry_46": [
    "手動入力",
    "Manual entry"
  ],
  "history_scripts_recheck_source": [
    "再点検",
    "Recheck"
  ],
  "history_scripts_no_source_47": [
    "由来なし",
    "No source"
  ],
  "history_scripts_name_is_empty_48": [
    "名前が空です。",
    "Name is empty."
  ],
  "history_scripts_enter_a_composer_lyricist_or_arranger_name_49": [
    "作曲者・作詞者・編曲者の名前を入力してください。",
    "Enter a composer, lyricist, or arranger name."
  ],
  "history_scripts_name_is_too_long_50": [
    "名前が長すぎます。",
    "Name is too long."
  ],
  "history_scripts_use_no_more_than_60_characters_51": [
    "60文字以内の名前に短くしてください。",
    "Use no more than 60 characters."
  ],
  "history_scripts_urls_and_domains_cannot_be_saved_52": [
    "URLやドメインは保存できません。",
    "URLs and domains cannot be saved."
  ],
  "history_scripts_enter_only_a_person_or_group_name_without_links_53": [
    "リンクではなく人物・グループ名だけを入力してください。",
    "Enter only a person or group name, without links."
  ],
  "history_scripts_a_handle_alone_cannot_be_saved_54": [
    "ハンドル名だけでは保存できません。",
    "A handle alone cannot be saved."
  ],
  "history_scripts_enter_the_full_name_without_55": [
    "@を除いた正式な名前を入力してください。",
    "Enter the full name without @."
  ],
  "history_scripts_rights_management_placeholders_cannot_be_saved_56": [
    "権利管理用の仮名は保存できません。",
    "Rights-management placeholders cannot be saved."
  ],
  "history_scripts_check_the_actual_name_in_the_credits_57": [
    "クレジットに記載された実名を確認してください。",
    "Check the actual name in the credits."
  ],
  "history_scripts_values_containing_role_labels_cannot_be_saved_58": [
    "役割ラベルを含む値は保存できません。",
    "Values containing role labels cannot be saved."
  ],
  "history_scripts_remove_role_labels_such_as_composer_and_enter_only_t_59": [
    "「作曲:」などを除き、名前だけを入力してください。",
    "Remove role labels such as “Composer:” and enter only the name."
  ],
  "history_scripts_this_value_cannot_be_saved_60": [
    "この値は保存できません。",
    "This value cannot be saved."
  ],
  "history_scripts_enter_only_the_name_without_symbols_or_control_chara_61": [
    "記号や制御文字を除き、名前だけを入力してください。",
    "Enter only the name, without symbols or control characters."
  ],
  "history_scripts_cancellation_requested_stopping_after_the_current_re_62": [
    "中止要求を受け付けました。現在の取得が終わり次第停止します。",
    "Cancellation requested. Stopping after the current request."
  ],
  "history_scripts_review_missing_composers_lyricists_and_arrangers_and_63": [
    "不足している作曲・作詞・編曲を確認し、役割ごとに保存します。",
    "Review missing composers, lyricists, and arrangers, and save each role."
  ],
  "history_scripts_match_unassigned_creditsraw_against_fixed_rules_othe_64": [
    "未割当 creditsRaw を固定ルール、同一楽曲の別動画、MusicBrainz の順に照合します。",
    "Match unassigned creditsRaw against fixed rules, other videos of the same song, then MusicBrainz."
  ],
  "history_scripts_waiting_65": [
    "待機中",
    "Waiting"
  ],
  "history_scripts_start_generating_candidates_66": [
    "候補生成を開始してください。",
    "Start generating candidates."
  ],
  "history_scripts_database_request_failed_67": [
    "DB通信に失敗しました。",
    "Database request failed."
  ],
  "history_scripts_saved_68": [
    "保存しました。",
    "Saved."
  ],
  "history_scripts_another_update_was_applied_check_the_latest_values_a_69": [
    "他の更新が反映されました。最新値を確認して再試行してください。",
    "Another update was applied. Check the latest values and try again."
  ],
  "history_scripts_cannot_save_this_value_enter_only_a_name_70": [
    "入力値を保存できません。名前だけを入力してください。",
    "Cannot save this value. Enter only a name."
  ],
  "history_scripts_automatically_retrieved_values_cannot_be_changed_her_71": [
    "自動取得された値はこの画面から変更できません。",
    "Automatically retrieved values cannot be changed here."
  ],
  "history_scripts_invalid_role_72": [
    "対象の役割が不正です。",
    "Invalid role."
  ],
  "history_scripts_video_not_found_reload_the_data_73": [
    "動画が見つかりません。データを再読み込みしてください。",
    "Video not found. Reload the data."
  ],
  "history_scripts_nothing_was_updated_check_the_latest_values_and_try__74": [
    "更新されませんでした。最新値を確認して再試行してください。",
    "Nothing was updated. Check the latest values and try again."
  ],
  "history_scripts_search_query_copied_75": [
    "検索語をコピーしました。",
    "Search query copied."
  ],
  "history_scripts_could_not_copy_the_search_query_check_browser_permis_76": [
    "検索語をコピーできませんでした。ブラウザの権限を確認してください。",
    "Could not copy the search query. Check browser permissions."
  ],
  "history_scripts_no_items_match_the_manual_review_filters_77": [
    "条件に一致する手動確認対象はありません。",
    "No items match the manual review filters."
  ],
  "history_scripts_copying_a_search_query_only_uses_the_clipboard_78": [
    "検索語のコピーはクリップボードだけを使用します。",
    "Copying a search query only uses the clipboard."
  ],
  "history_scripts_no_channel_name_79": [
    "チャンネル名なし",
    "No channel name"
  ],
  "history_scripts_missing_roles_80": [
    "不足している役割",
    "Missing roles"
  ],
  "history_scripts_empty_81": [
    "未入力",
    "Empty"
  ],
  "history_scripts_edit_82": [
    "修正",
    "Edit"
  ],
  "history_scripts_remove_manual_entry_83": [
    "手動入力を取り消す",
    "Remove manual entry"
  ],
  "history_scripts_copy_search_query_84": [
    "検索語をコピー",
    "Copy search query"
  ],
  "history_scripts_save_changes_85": [
    "修正を保存",
    "Save changes"
  ],
  "history_scripts_save_this_role_86": [
    "この役割を保存",
    "Save this role"
  ],
  "history_scripts_valid_format_87": [
    "保存できる形式です。",
    "Valid format."
  ],
  "history_scripts_close_editor_88": [
    "編集を閉じる",
    "Close editor"
  ],
  "history_scripts_confirm_candidate_generation_89": [
    "候補生成の確認",
    "Confirm candidate generation"
  ],
  "history_scripts_items_to_process_90": [
    "処理件数:",
    "Items to process:"
  ],
  "history_scripts_how_to_limit_items_91": [
    "処理件数の指定方法",
    "How to limit items"
  ],
  "history_scripts_all_items_92": [
    "全件",
    "All items"
  ],
  "history_scripts_top_n_items_93": [
    "上位N件",
    "Top N items"
  ],
  "history_scripts_number_of_top_items_to_process_94": [
    "処理する上位件数",
    "Number of top items to process"
  ],
  "history_scripts_query_musicbrainz_again_ignoring_the_cooldown_95": [
    "MusicBrainz のクールダウンを無視して再照会する",
    "Query MusicBrainz again, ignoring the cooldown"
  ],
  "history_scripts_start_generating_candidates_96": [
    "候補生成を開始",
    "Start generating candidates"
  ],
  "history_scripts_start_97": [
    "開始",
    "Start"
  ],
  "history_scripts_cancel_candidate_generation_98": [
    "候補生成をキャンセル",
    "Cancel candidate generation"
  ],
  "history_scripts_cancel_99": [
    "キャンセル",
    "Cancel"
  ],
  "history_scripts_nothing_to_enrich_add_videos_and_try_again_100": [
    "補完できる対象がありません。動画を追加してから再度お試しください。",
    "Nothing to enrich. Add videos and try again."
  ],
  "history_scripts_could_not_get_the_request_interval_101": [
    "通信間隔を取得できません",
    "Could not get the request interval"
  ],
  "history_scripts_generating_cancel_102": [
    "生成中…（中止）",
    "Generating… (Cancel)"
  ],
  "history_scripts_another_maintenance_task_is_running_103": [
    "他のメンテナンス処理が実行中です。",
    "Another maintenance task is running."
  ],
  "history_scripts_cancelled_104": [
    "中止しました",
    "Cancelled"
  ],
  "history_scripts_candidate_generation_complete_105": [
    "候補生成完了",
    "Candidate generation complete"
  ],
  "history_scripts_click_to_sort_106": [
    "クリックで並べ替え",
    "Click to sort"
  ],
  "history_scripts_descending_107": [
    "降順",
    "descending"
  ],
  "history_scripts_ascending_108": [
    "昇順",
    "ascending"
  ],
  "history_scripts_cannot_reject_video_record_not_found_109": [
    "この動画の記録が見つからないため却下できません。",
    "Cannot reject: video record not found."
  ],
  "history_scripts_could_not_save_110": [
    "保存できませんでした",
    "Could not save"
  ],
  "history_scripts_candidate_rejected_it_will_be_excluded_from_future_g_111": [
    "候補を却下しました。次回の候補生成でも出てきません。",
    "Candidate rejected. It will be excluded from future generations."
  ],
  "history_scripts_writing_credits_112": [
    "書き戻し中です。",
    "Writing credits…"
  ],
  "history_scripts_writing_credits_113": [
    "書き戻し中…",
    "Writing credits…"
  ],
  "history_scripts_search_topic_channels_114": [
    "Topic検索",
    "Search Topic channels"
  ],
  "history_scripts_similar_artists_115": [
    "類似",
    "Similar artists"
  ],
  "history_scripts_reloading_liked_videos_116": [
    "高評価データを再読込中です",
    "Reloading liked videos"
  ],
  "history_scripts_cannot_copy_while_liked_videos_are_reloading_117": [
    "高評価データを再読込中のため、コピーできません",
    "Cannot copy while liked videos are reloading"
  ],
  "history_scripts_not_synced_118": [
    "未同期",
    "Not synced"
  ],
  "history_scripts_partial_sync_some_videos_are_missing_sync_again_119": [
    " / ⚠️ 部分同期（全件取得できていません・再同期推奨）",
    " / ⚠️ Partial sync (some videos are missing; sync again)"
  ],
  "history_scripts_saved_without_identifying_the_account_confirmed_may__120": [
    " / ⚠️ アカウント未識別のまま保存（確認済・別アカウント混入に注意）",
    " / ⚠️ Saved without identifying the account (confirmed; may include another account’s data)"
  ],
  "history_scripts_identified_by_display_name_only_may_include_a_namesa_121": [
    " / ⚠️ 表示名のみで識別（同名の別アカウント混入に注意・再同期で強い識別が付けば解消）",
    " / ⚠️ Identified by display name only (may include a namesake account; sync again for a stronger ID)"
  ],
  "history_scripts_account_recovered_from_the_browse_response_122": [
    " / ℹ️ アカウントはブラウズ応答から復元",
    " / ℹ️ Account recovered from the browse response"
  ],
  "history_scripts_note_liked_videos_are_partially_synced_some_videos_a_123": [
    "⚠️ 注記: 高評価データは**部分同期**です（全件取得できていません）。以下の集計は不完全な可能性があるため、参考程度に扱ってください。",
    "⚠️ Note: Liked videos are **partially synced** (some videos are missing). These statistics may be incomplete; treat them as a rough guide."
  ],
  "history_scripts_note_liked_videos_were_saved_without_identifying_the_124": [
    "⚠️ 注記: 高評価データは**アカウント未識別のまま保存**されています（別アカウントの高評価が混入している可能性があります）。集計の帰属が不確実なため、参考程度に扱ってください。",
    "⚠️ Note: Liked videos were **saved without identifying the account** and may include another account’s likes. Attribution is uncertain; treat these statistics as a rough guide."
  ],
  "history_scripts_note_the_liked_video_account_is_identified_only_by_d_125": [
    "⚠️ 注記: 高評価データのアカウント識別が**表示名のみ（弱識別）**です。同名の別アカウントの高評価が混入している可能性があるため、参考程度に扱ってください。",
    "⚠️ Note: The liked-video account is identified **only by display name (weak identity)**. It may include likes from another account with the same name; treat these statistics as a rough guide."
  ],
  "history_scripts_you_are_a_music_curator_126": [
    "あなたは音楽キュレーターです。",
    "You are a music curator."
  ],
  "history_scripts_the_following_music_preference_data_was_extracted_fr_127": [
    "以下は私のYouTube視聴履歴から抽出した音楽嗜好データです。",
    "The following music preference data was extracted from my YouTube watch history."
  ],
  "history_scripts_terms_128": [
    "## 用語注釈",
    "## Terms"
  ],
  "history_scripts_topic_an_artist_channel_automatically_generated_by_y_129": [
    "- **Topic** = YouTubeが自動生成するアーティスト公式チャンネル（純粋な楽曲再生指標）",
    "- **Topic** = an artist channel automatically generated by YouTube (a measure of song listening)"
  ],
  "history_scripts_self_arrangement_rate_the_share_of_a_composer_s_song_130": [
    "- **自編曲率** = その作曲家の楽曲のうち、作曲者と編曲者が同一人物だった曲の割合（高い＝独立性が高い／低い＝外部編曲家との協業が多い）",
    "- **Self-arrangement rate** = the share of a composer’s songs where the composer and arranger are the same person (high = greater independence; low = more collaboration with other arrangers)"
  ],
  "history_scripts_credit_coverage_the_share_of_a_channel_s_videos_with_131": [
    "- **クレジット率** = そのチャンネルの動画でクレジット情報（作曲・作詞・編曲）が取得できた割合（高い＝楽曲制作主体の音楽チャンネルである可能性が高い）",
    "- **Credit coverage** = the share of a channel’s videos with composer, lyricist, or arranger credits (high = more likely to be a music production channel)"
  ],
  "history_scripts_top_40_artists_by_plays_youtube_topic_channels_132": [
    "## 本数Top40アーティスト（YouTube Topicチャンネル由来・視聴した動画の本数）",
    "## Top 40 artists by videos watched (YouTube Topic channels)"
  ],
  "history_scripts_top_15_recent_trends_final_third_of_the_viewing_peri_133": [
    "## 直近の傾向 Top15（視聴期間の後半1/3）",
    "## Top 15 recent trends (final third of the viewing period)"
  ],
  "history_scripts_top_20_composers_from_credits_134": [
    "## よく聴いた作曲家 Top20（クレジット集計）",
    "## Top 20 composers (from credits)"
  ],
  "history_scripts_top_10_arrangers_135": [
    "## よく聴いた編曲家 Top10",
    "## Top 10 arrangers"
  ],
  "history_scripts_top_30_artists_by_likes_liked_youtube_videos_grouped_136": [
    "## 高評価Top30アーティスト（YouTubeで高評価した動画のチャンネル別集計）",
    "## Top 30 artists by likes (liked YouTube videos grouped by channel)"
  ],
  "history_scripts_sync_metadata_reports_no_liked_videos_137": [
    "高評価動画は同期メタ情報上0件です。",
    "Sync metadata reports no liked videos."
  ],
  "history_scripts_top_15_general_music_channels_at_least_40_credit_cov_138": [
    "## 音楽系の一般チャンネル Top15（クレジット紐づき率40%以上）",
    "## Top 15 general music channels (at least 40% credit coverage)"
  ],
  "history_scripts_task_139": [
    "## タスク",
    "## Task"
  ],
  "history_scripts_analyze_this_data_and_recommend_10_artists_or_compos_140": [
    "上記データを分析し、まだ聴いていない「次に聴くべきアーティスト/作曲家」を **10名** 推薦してください。",
    "Analyze this data and recommend **10 artists or composers** I have not heard yet and should listen to next."
  ],
  "history_scripts_diversity_requirements_mandatory_141": [
    "## 多様性要件（必須）",
    "## Diversity requirements (mandatory)"
  ],
  "history_scripts_exclude_people_and_channels_already_listed_above_i_a_142": [
    "- 上記リストに既出の人物・チャンネルは**除外**（既に聴いています）",
    "- **Exclude** people and channels already listed above (I already listen to them)"
  ],
  "history_scripts_include_at_least_3_behind_the_scenes_creators_such_a_143": [
    "- 10名のうち**最低3名**は作曲家・編曲家など裏方クレジット系の人物を含める",
    "- Include **at least 3** behind-the-scenes creators, such as composers or arrangers"
  ],
  "history_scripts_include_at_least_2_recommendations_from_different_ge_144": [
    "- 10名のうち**最低2名**は既存リストと別ジャンル・別シーンからの越境推薦（隣接領域から1歩外）",
    "- Include **at least 2** recommendations from different genres or scenes, one step beyond adjacent styles"
  ],
  "history_scripts_prioritize_recent_trends_the_final_third_of_the_view_145": [
    "- 「直近の傾向」（視聴期間後半1/3）を主軸に置きつつ、Top40の長期嗜好も考慮",
    "- Prioritize recent trends (the final third of the viewing period), while considering long-term preferences in the Top 40"
  ],
  "history_scripts_reasons_give_at_least_one_for_each_recommendation_146": [
    "## 推薦の根拠（各推薦に必ず1つ以上明示）",
    "## Reasons (give at least one for each recommendation)"
  ],
  "history_scripts_shared_composers_arrangers_labels_or_agencies_147": [
    "- 共通する作曲家・編曲家・レーベル・所属事務所",
    "- Shared composers, arrangers, labels, or agencies"
  ],
  "history_scripts_similar_song_structures_arrangement_techniques_or_ch_148": [
    "- 楽曲構造・編曲手法・コード進行の共通点",
    "- Similar song structures, arrangement techniques, or chord progressions"
  ],
  "history_scripts_communities_collaborations_or_origins_149": [
    "- 活動コミュニティ・コラボ関係・出自",
    "- Communities, collaborations, or origins"
  ],
  "history_scripts_lyrical_themes_artistic_worlds_or_sound_150": [
    "- 歌詞テーマ・世界観・サウンドの方向性",
    "- Lyrical themes, artistic worlds, or sound"
  ],
  "history_scripts_do_not_recommend_someone_just_because_they_are_popul_151": [
    "※「人気だから」「なんとなく似ている」だけの推薦は不可。上記4観点のどれに該当するかを具体的に書いてください。",
    "Do not recommend someone just because they are popular or vaguely similar. Specify which of the four criteria above applies."
  ],
  "history_scripts_avoiding_hallucinations_152": [
    "## ハルシネーション対策",
    "## Avoiding hallucinations"
  ],
  "history_scripts_exclude_recommendations_if_you_are_unsure_the_person_153": [
    "- 楽曲名・人物の存在に確信が持てない場合は推薦から除外してください",
    "- Exclude recommendations if you are unsure the person or song exists"
  ],
  "history_scripts_prefer_7_8_reliable_recommendations_over_10_uncertai_154": [
    "- 不確かな10名より、確度の高い7〜8名のほうが望ましい",
    "- Prefer 7–8 reliable recommendations over 10 uncertain ones"
  ],
  "history_scripts_use_working_search_urls_in_the_form_https_www_youtub_155": [
    "- 検索URLは `https://www.youtube.com/results?search_query=...` 形式で実在検索可能なものに",
    "- Use working search URLs in the form `https://www.youtube.com/results?search_query=...`"
  ],
  "history_scripts_output_format_use_this_markdown_structure_for_each_r_156": [
    "## 出力形式（各推薦ごとに以下のMarkdown構造で）",
    "## Output format (use this Markdown structure for each recommendation)"
  ],
  "history_scripts_1_artist_composer_name_157": [
    "### 1. アーティスト/作曲家名",
    "### 1. Artist/composer name"
  ],
  "history_scripts_notable_songs_1_2_songs_158": [
    "- **代表曲**: 1〜2曲",
    "- **Notable songs**: 1–2 songs"
  ],
  "history_scripts_connection_to_my_favorites_specify_which_of_the_four_159": [
    "- **既存お気に入りとの関連性**: （上記4観点のどれに該当するか明記）",
    "- **Connection to my favorites**: (specify which of the four criteria applies)"
  ],
  "history_scripts_youtube_search_url_https_www_youtube_com_results_sea_160": [
    "- **YouTube検索URL**: https://www.youtube.com/results?search_query=...",
    "- **YouTube search URL**: https://www.youtube.com/results?search_query=..."
  ],
  "history_scripts_confidence_high_medium_low_high_if_supported_by_the__161": [
    "- **確度**: 高 / 中 / 低（データから演繹可能なら高、飛躍があれば低）",
    "- **Confidence**: High / Medium / Low (high if supported by the data, low if speculative)"
  ],
  "history_scripts_retrieving_the_channel_url_from_the_candidate_video_162": [
    "候補元動画からチャンネルURLを取得しています…",
    "Retrieving the channel URL from the candidate video…"
  ],
  "history_scripts_could_not_retrieve_the_channel_url_163": [
    "チャンネルURLを取得できませんでした",
    "Could not retrieve the channel URL"
  ],
  "history_scripts_open_the_link_and_check_that_it_is_the_artist_s_offi_164": [
    "リンク先を開き、本人の公式またはTopicチャンネルか確認してください。",
    "Open the link and check that it is the artist’s official or Topic channel."
  ],
  "history_scripts_restore_all_exclusions_165": [
    "除外をすべて戻す",
    "Restore all exclusions"
  ],
  "history_scripts_exclusions_restored_166": [
    "除外を戻しました。",
    "Exclusions restored."
  ],
  "history_scripts_your_input_changed_so_confirmation_was_cleared_check_167": [
    "入力を変更したので確認を取り消しました。リンク先を確認し直してからチェックしてください。",
    "Your input changed, so confirmation was cleared. Check the link again before confirming."
  ],
  "history_scripts_select_a_candidate_first_168": [
    "先に候補を選んでください。",
    "Select a candidate first."
  ],
  "history_scripts_check_the_profile_name_and_youtube_channel_url_169": [
    "プロフィール名とYouTubeチャンネルURLを確認してください。",
    "Check the profile name and YouTube channel URL."
  ],
  "history_scripts_check_the_link_then_select_the_confirmation_checkbox_170": [
    "リンク先を確認し、確認欄をチェックしてください。",
    "Check the link, then select the confirmation checkbox."
  ],
  "history_scripts_registration_cancelled_171": [
    "登録をキャンセルしました。",
    "Registration cancelled."
  ],
  "history_scripts_saving_172": [
    "保存中です…",
    "Saving…"
  ],
  "history_scripts_could_not_restore_the_channel_id_check_the_candidate_173": [
    "チャンネルIDを復元できませんでした。候補チャンネルのURLが正しいか確認してください。",
    "Could not restore the channel ID. Check the candidate channel URL."
  ],
  "history_scripts_this_channel_is_already_registered_no_duplicate_was__174": [
    "このチャンネルは登録済みです（重複登録は行いませんでした）。",
    "This channel is already registered (no duplicate was added)."
  ],
  "history_scripts_restored_the_legacy_channel_id_to_the_correct_format_175": [
    "旧形式のチャンネルIDを正しい形式へ復元しました。",
    "Restored the legacy channel ID to the correct format."
  ],
  "history_scripts_profile_and_channel_registered_176": [
    "プロフィールとチャンネルを登録しました。",
    "Profile and channel registered."
  ],
  "history_scripts_syncing_retrieving_all_videos_may_take_up_to_two_min_177": [
    "同期中...（全件取得まで数十秒〜2分かかる場合があります）",
    "Syncing… (retrieving all videos may take up to two minutes)"
  ],
  "history_scripts_could_not_identify_the_account_you_may_be_signed_out_178": [
    "アカウントを識別できませんでした（YouTubeに未ログイン、またはページ構造の変更の可能性）。\nこのまま高評価データを保存しますか？\n※別アカウントのデータと混ざる恐れがあります。",
    "Could not identify the account (you may be signed out of YouTube, or the page structure may have changed).\nSave liked videos anyway?\nThis may mix data from different accounts."
  ],
  "history_scripts_cancelled_179": [
    "キャンセルしました",
    "Cancelled"
  ],
  "history_scripts_copied_180": [
    "コピーしました",
    "Copied"
  ],
  "history_scripts_1h_2m_181": [
    "$value_1$時間$value_2$分",
    "$value_1$h $value_2$m"
  ],
  "history_scripts_1m_182": [
    "$value_1$分",
    "$value_1$m"
  ],
  "history_scripts_1s_183": [
    "$value_1$秒",
    "$value_1$s"
  ],
  "history_scripts_1_2_unknown_184": [
    "$value_1$（うち $value_2$件 不明）",
    "$value_1$ ($value_2$ unknown)"
  ],
  "history_scripts_1_people_2_videos_185": [
    "$value_1$人 / $value_2$本",
    "$value_1$ people / $value_2$ videos"
  ],
  "history_scripts_account_1_last_synced_2_videos_3_186": [
    "アカウント: $value_1$ / 最終同期: $value_2$ / $value_3$件",
    "Account: $value_1$ / Last synced: $value_2$ / Videos: $value_3$"
  ],
  "history_scripts_1_2_3_plays_187": [
    "$value_1$. $value_2$ ($value_3$本)",
    "$value_1$. $value_2$ (videos: $value_3$)"
  ],
  "history_scripts_1_2_3_plays_188": [
    "$value_1$. $value_2$ ($value_3$本)",
    "$value_1$. $value_2$ (videos: $value_3$)"
  ],
  "history_scripts_self_arrangement_rate_1_189": [
    ", 自編曲率$value_1$%",
    ", self-arrangement rate $value_1$%"
  ],
  "history_scripts_1_2_3_plays_4_190": [
    "$value_1$. $value_2$ ($value_3$本$value_4$)",
    "$value_1$. $value_2$ (videos: $value_3$$value_4$)"
  ],
  "history_scripts_1_2_3_plays_191": [
    "$value_1$. $value_2$ ($value_3$本)",
    "$value_1$. $value_2$ (videos: $value_3$)"
  ],
  "history_scripts_sync_metadata_1_videos_192": [
    "（同期メタ情報では$value_1$件）",
    " (sync metadata: $value_1$ videos)"
  ],
  "history_scripts_1_2_3_plays_credit_coverage_4_193": [
    "$value_1$. $value_2$ ($value_3$本, クレジット率$value_4$%)",
    "$value_1$. $value_2$ (videos: $value_3$, credit coverage $value_4$%)"
  ],
  "history_scripts_also_bind_to_the_search_query_1_194": [
    "検索語「$value_1$」にも紐づける",
    "Also bind to the search query “$value_1$”"
  ],
  "history_scripts_could_not_retrieve_automatically_enter_a_verified_ch_195": [
    "自動取得できませんでした。確認したチャンネルURLを入力してください（$value_1$）。",
    "Could not retrieve automatically. Enter a verified channel URL ($value_1$)."
  ],
  "history_scripts_registered_1_196": [
    "登録済み $value_1$ 件",
    "Registered: $value_1$"
  ],
  "history_scripts_excluded_1_2_197": [
    "除外 $value_1$ 件（$value_2$）",
    "Excluded: $value_1$ ($value_2$)"
  ],
  "history_scripts_hidden_1_198": [
    "非表示: $value_1$",
    "Hidden: $value_1$"
  ],
  "history_scripts_could_not_restore_exclusions_1_199": [
    "除外を戻せませんでした: $value_1$",
    "Could not restore exclusions: $value_1$"
  ],
  "history_scripts_excluded_1_from_candidates_200": [
    "「$value_1$」を候補から外しました。",
    "Excluded “$value_1$” from candidates."
  ],
  "history_scripts_could_not_exclude_the_candidate_1_201": [
    "候補から外せませんでした: $value_1$",
    "Could not exclude the candidate: $value_1$"
  ],
  "history_scripts_register_the_following_official_profile_202": [
    "次の内容を公式プロファイルとして登録しますか？\n",
    "Register the following official profile?\n"
  ],
  "history_scripts_profile_1_203": [
    "プロフィール: $value_1$\n",
    "Profile: $value_1$\n"
  ],
  "history_scripts_channel_1_204": [
    "チャンネル: $value_1$\n",
    "Channel: $value_1$\n"
  ],
  "history_scripts_also_bind_to_the_search_query_1_205": [
    "\n検索語「$value_1$」にも紐づける",
    "\nAlso bind to the search query “$value_1$”"
  ],
  "history_scripts_could_not_save_1_206": [
    "保存できませんでした: $value_1$",
    "Could not save: $value_1$"
  ],
  "history_scripts_the_account_has_changed_previous_1_current_2_add_lik_207": [
    "アカウントが変更されています:\n旧: $value_1$\n新: $value_2$\nこのまま新アカウントの高評価を追加しますか？\n（旧アカウントのデータは保持されます。クリアしたい場合は別途「Clear」操作を追加予定）",
    "The account has changed:\nPrevious: $value_1$\nCurrent: $value_2$\nAdd likes from the new account?\n(Existing account data will be kept. A separate Clear action is planned.)"
  ],
  "history_scripts_sync_failed_1_2_open_a_youtube_tab_and_try_again_208": [
    "同期失敗: $value_1$$value_2$（YouTubeタブを開いて再試行してください）",
    "Sync failed: $value_1$$value_2$ (open a YouTube tab and try again)"
  ],
  "history_scripts_warnings_1_209": [
    " / 警告$value_1$件",
    " / Warnings: $value_1$"
  ],
  "history_scripts_partial_sync_retrieved_1_new_2_pages_3_4_some_videos_210": [
    "⚠️ 部分同期: 取得$value_1$件 / 新規$value_2$件 / $value_3$ページ$value_4$（全件を取得できていません。時間をおいて再同期してください）",
    "⚠️ Partial sync: Retrieved $value_1$ / New $value_2$ / Pages $value_3$$value_4$ (some videos are missing; try syncing again later)"
  ],
  "history_scripts_sync_complete_retrieved_1_new_2_pages_3_4_211": [
    "同期完了: 取得$value_1$件 / 新規$value_2$件 / $value_3$ページ$value_4$",
    "Sync complete: Retrieved $value_1$ / New $value_2$ / Pages $value_3$$value_4$"
  ],
  "history_scripts_match_1_videos_2_channels_against_fixed_rules_and_mu_212": [
    "$value_1$動画 / $value_2$チャンネルを固定ルールとMusicBrainzで照合します。",
    "Match $value_1$ videos / $value_2$ channels against fixed rules and MusicBrainz."
  ],
  "history_scripts_processing_1_items_estimated_time_about_2_3_minutes_213": [
    " 処理予定 $value_1$件、推定所要時間 約$value_2$〜$value_3$分",
    " Processing $value_1$ items; estimated time: about $value_2$–$value_3$ minutes"
  ],
  "history_scripts_up_to_about_1_requests_214": [
    "（最大 約$value_1$ 回の通信）。",
    " (up to about $value_1$ requests)."
  ],
  "history_scripts_copy_1_items_from_other_videos_of_the_same_song_with_215": [
    " 同一楽曲の別動画から $value_1$件を通信なしで転記します。",
    " Copy $value_1$ items from other videos of the same song without network requests."
  ],
  "history_scripts_could_not_save_1_216": [
    "保存できませんでした: $value_1$",
    "Could not save: $value_1$"
  ],
  "history_scripts_items_1_missing_roles_2_showing_3_217": [
    "対象 $value_1$件 / 不足 $value_2$役割（$value_3$件を表示中）",
    "Items: $value_1$ / Missing roles: $value_2$ (showing $value_3$)"
  ],
  "history_scripts_items_1_missing_roles_2_218": [
    "対象 $value_1$件 / 不足 $value_2$役割",
    "Items: $value_1$ / Missing roles: $value_2$"
  ],
  "history_scripts_scroll_down_to_load_more_1_remaining_or_narrow_the_r_219": [
    "下へスクロールすると続きを読み込みます（残り $value_1$件）。検索で絞り込むこともできます。",
    "Scroll down to load more ($value_1$ remaining), or narrow the results with search."
  ],
  "history_scripts_edit_1_220": [
    "$value_1$を修正",
    "Edit $value_1$"
  ],
  "history_scripts_remove_manual_1_entry_221": [
    "$value_1$の手動入力を取り消す",
    "Remove manual $value_1$ entry"
  ],
  "history_scripts_undo_the_last_1_action_222": [
    "$value_1$の直前の操作を元に戻す",
    "Undo the last $value_1$ action"
  ],
  "history_scripts_copy_search_query_for_1_223": [
    "$value_1$の検索語をコピー",
    "Copy search query for $value_1$"
  ],
  "history_scripts_1_name_224": [
    "$value_1$の名前",
    "$value_1$ name"
  ],
  "history_scripts_save_1_entry_225": [
    "$value_1$の入力値を保存",
    "Save $value_1$ entry"
  ],
  "history_scripts_close_1_editor_226": [
    "$value_1$の編集欄を閉じる",
    "Close $value_1$ editor"
  ],
  "history_scripts_candidate_preflight_failed_1_227": [
    "候補生成の事前確認に失敗しました: $value_1$",
    "Candidate preflight failed: $value_1$"
  ],
  "history_scripts_matching_1_channels_228": [
    "$value_1$チャンネルを照合します。",
    "Matching $value_1$ channels."
  ],
  "history_scripts_1_song_2_3_4_229": [
    "$value_1$ — $value_2$/$value_3$曲: $value_4$",
    "$value_1$ — Song $value_2$/$value_3$: $value_4$"
  ],
  "history_scripts_1_musicbrainz_record_2_230": [
    "$value_1$: MusicBrainz 記録 $value_2$",
    "$value_1$: MusicBrainz record: $value_2$"
  ],
  "history_scripts_1_musicbrainz_record_2_231": [
    "$value_1$: MusicBrainz 記録 $value_2$",
    "$value_1$: MusicBrainz record: $value_2$"
  ],
  "history_scripts_1_musicbrainz_candidate_2_232": [
    "$value_1$: MusicBrainz 候補 $value_2$",
    "$value_1$: MusicBrainz candidate: $value_2$"
  ],
  "history_scripts_errors_1_233": [
    " / エラー $value_1$件",
    " / Errors: $value_1$"
  ],
  "history_scripts_generated_1_candidates_2_selected_3_234": [
    "候補 $value_1$件、確定予定 $value_2$件を生成しました$value_3$。",
    "Generated $value_1$ candidates, $value_2$ selected$value_3$."
  ],
  "history_scripts_candidate_generation_failed_1_235": [
    "候補生成に失敗しました: $value_1$",
    "Candidate generation failed: $value_1$"
  ],
  "history_scripts_click_to_sort_1_236": [
    "クリックで$value_1$に並べ替え",
    "Click to sort $value_1$"
  ],
  "history_scripts_reject_candidate_for_1_237": [
    "$value_1$ の候補を却下",
    "Reject candidate for $value_1$"
  ],
  "history_scripts_could_not_save_rejection_1_the_candidate_was_kept_238": [
    "却下を保存できませんでした（$value_1$）。候補は残しています。",
    "Could not save rejection ($value_1$). The candidate was kept."
  ],
  "history_scripts_could_not_save_rejection_1_239": [
    "却下を保存できませんでした: $value_1$",
    "Could not save rejection: $value_1$"
  ],
  "history_scripts_selected_1_candidates_2_240": [
    "確定予定 $value_1$件 / 候補 $value_2$件",
    "Selected: $value_1$ / Candidates: $value_2$"
  ],
  "history_scripts_write_composer_lyricist_arranger_credits_to_1_videos_241": [
    "$value_1$件の動画にcomposer/lyricist/arrangerを書き込みます。既存値が空のフィールドのみ上書きされます。続行しますか？",
    "Write composer/lyricist/arranger credits to $value_1$ videos? Only empty fields will be filled. Continue?"
  ],
  "history_scripts_writing_1_2_242": [
    "書き戻し $value_1$/$value_2$",
    "Writing $value_1$/$value_2$"
  ],
  "history_scripts_updated_1_items_skipped_2_243": [
    "$value_1$件を更新しました。スキップ $value_2$件。",
    "Updated $value_1$ items. Skipped $value_2$."
  ],
  "history_scripts_updated_1_items_244": [
    "$value_1$件を更新しました",
    "Updated $value_1$ items"
  ],
  "history_scripts_could_not_write_credits_1_245": [
    "書き戻しに失敗しました: $value_1$",
    "Could not write credits: $value_1$"
  ],
  "history_scripts_with_credits_1_2_videos_246": [
    "クレジット付き $value_1$/$value_2$ 件",
    "With credits: $value_1$/$value_2$ videos"
  ],
  "history_scripts_no_unregistered_candidates_repair_needed_1_hidden_2__247": [
    "未登録の候補はありません（要修復 $value_1$ 件、登録済み $value_2$ 件・除外 $value_3$ 件は非表示）。",
    "No unregistered candidates (repair needed: $value_1$; hidden: $value_2$ registered and $value_3$ excluded)."
  ],
  "history_scripts_1_plays_2_248": [
    "$value_1$・再生 $value_2$ 件",
    "$value_1$ · Plays: $value_2$"
  ],
  "history_scripts_1_compressed_249": [
    "$value_1$ (圧縮表示)",
    "$value_1$ (compressed)"
  ],
  "history_scripts_review_action": [
    "$value_1$を$value_2$",
    "$value_2$ $value_1$"
  ],
  "history_scripts_review_save_failed": [
    "$value_1$の保存に失敗しました。データは変更されていません。",
    "Could not save: $value_1$. No data was changed."
  ],
  "history_scripts_review_saved": [
    "$value_1$しました。",
    "Saved: $value_1$."
  ],
  "history_scripts_review_shown": [
    "$value_1$件中$value_2$件を表示",
    "Showing $value_2$ of $value_1$ items"
  ],
  "history_scripts_review_total": [
    "全$value_1$件",
    "Total: $value_1$ items"
  ],
  "history_scripts_review_filter": [
    " / $value_1$ $value_2$件",
    " / $value_1$: $value_2$ items"
  ],
  "history_scripts_review_notice": [
    "$value_1$$value_2$",
    "$value_2$ $value_1$"
  ],
  "history_scripts_review_rejected": [
    "を却下しました。",
    "Rejected:"
  ],
  "history_scripts_review_adopted": [
    "を採用しました。",
    "Adopted:"
  ],
  "history_scripts_sync_error": [
    "同期エラー: $value_1$",
    "Sync error: $value_1$"
  ],
  "history_scripts_copy_error": [
    "コピー失敗: $value_1$",
    "Copy failed: $value_1$"
  ],
  "history_scripts_liked_not_loaded": [
    "⚠️ 高評価動画一覧はまだ読み込まれていません$value_1$。",
    "⚠️ Liked videos have not loaded yet$value_1$."
  ],
  "history_scripts_search_role_composer": [
    "作曲者",
    "Composer"
  ],
  "history_scripts_search_role_lyricist": [
    "作詞者",
    "Lyricist"
  ],
  "history_scripts_search_role_arranger": [
    "編曲者",
    "Arranger"
  ]
};

const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const ja = JSON.parse(read('_locales/ja/messages.json')), en = JSON.parse(read('_locales/en/messages.json'));
const visited = new Set(), jp = /[ぁ-んァ-ヶ一-龠]/;
const files = ['analyzer.js', 'enrich_credits.js', 'credit_review.js', 'analyze_official_profiles.js', 'trends.js'];
const inline = "(typeof historyMessage === 'function' ? historyMessage : (_key, fallback) => fallback)";
// Exact allowances with reasons, never blanket line exclusions.
const allowed = {
  'analyzer.js': [
    ["'する','した','して','さん','こと','もの','ため','これ','それ','あれ'", 'Tokenizer stop words'],
    ["'です','ます','ない','ある','いる','から','まで','より'", 'Tokenizer stop words'],
    ["'公式','Official','Music','Video','Audio','MV','feat','ft'", 'Title-analysis stop words'],
    ["'Cover','cover','カバー','Topic','topic'", 'Title-analysis stop words'],
    ['msg.textContent = \u0060同期完了: 取得\x24{resp.fetched}件 / 新規\x24{resp.added}件 / \x24{resp.pages || 1}ページ\x24{errTag}\u0060;', 'Existing source-shape test; immediately overwritten by historyMessage'],
  ],
  'enrich_credits.js': [
    ["const CREDIT_ROLE_SEARCH_LABELS = Object.freeze({ composer: '作曲者', lyricist: '作詞者', arranger: '編曲者' });", 'Copied search terms are data; accessible UI translated separately'],
    ["/\\s*-\\s*(?:topic|トピック)\\s*$/iu", 'Topic suffix normalization'],
    ["/(?:作詞(?:家|者)?|作曲(?:家|者)?|編曲(?:家|者)?|lyrics?(?:\\s+by)?|compos(?:ed\\s+by|er)|arrang(?:ed\\s+by|er))\\s*[:：]?/iu", 'Role-label validation regex'],
  ],
};
function quotedEnd(s, start) {
  for (let i = start + 1; i < s.length; i++) {
    if (s[i] === '\\') { i++; continue; }
    if (s[start] === '\u0060' && s.slice(i, i + 2) === '\x24{') { i = balancedEnd(s, i + 1) - 1; continue; }
    if (s[i] === s[start]) return i + 1;
  }
  throw Error('Unclosed string');
}
function balancedEnd(s, start) {
  const close = { '(': ')', '[': ']', '{': '}' }[s[start]];
  for (let i = start + 1; i < s.length; i++) {
    if ("'\"\u0060".includes(s[i])) { i = quotedEnd(s, i) - 1; continue; }
    if ('([{'.includes(s[i])) { i = balancedEnd(s, i) - 1; continue; }
    if (s[i] === close) return i + 1;
  }
  throw Error('Unclosed expression');
}
function argumentsOf(s, open) {
  const end = balancedEnd(s, open), args = [];
  let start = open + 1;
  for (let i = start; i < end - 1; i++) {
    if ("'\"\u0060".includes(s[i])) { i = quotedEnd(s, i) - 1; continue; }
    if ('([{'.includes(s[i])) { i = balancedEnd(s, i) - 1; continue; }
    if (s[i] === ',') { args.push(s.slice(start, i).trim()); start = i + 1; }
  }
  args.push(s.slice(start, end - 1).trim());
  return { end, args };
}
let sites = 0;
for (const file of files) {
  const source = read(file);
  let masked = source;
  for (const [literal, reason] of allowed[file] || []) {
    assert(source.includes(literal), 'stale allowance: ' + reason);
    masked = masked.replace(literal, ' '.repeat(literal.length));
  }
  if (file === 'analyzer.js') assert(/msg\.textContent = \u0060同期完了:[^\n]+\n\s*msg\.textContent = \(typeof historyMessage[^\n]+, msg\.textContent, \[resp\.fetched, resp\.added, resp\.pages \|\| 1, errTag\]\);/.test(source), 'legacy assignment must be immediately translated');
  for (const marker of ['scriptMessage(', inline + '(']) {
    let at = source.indexOf(marker);
    while (at !== -1) {
      const open = at + marker.length - 1;
      const { end, args } = argumentsOf(source, open);
      if (args[0].startsWith("'history_")) {
        sites++;
        const key = /^'([^']+)'$/.exec(args[0]);
        if (key) {
          assert(golden[key[1]], 'untracked key: ' + key[1]);
          if (/^'[^']*'$/.test(args[1])) assert.strictEqual(vm.runInNewContext(args[1]), golden[key[1]][0], 'Japanese fallback: ' + key[1]);
        }
        masked = masked.slice(0, at) + masked.slice(at, end).replace(/[^\n]/g, ' ') + masked.slice(end);
      }
      at = source.indexOf(marker, open + 1);
    }
  }
  masked.split('\n').forEach((line, i) => assert(!jp.test(line.split('//')[0]), file + ':' + (i + 1) + ': untranslated UI: ' + line.trim()));
  assert(!/\.toLocaleString\(\)/.test(source), file + ': missing locale');
}
function expand(entry, values = []) {
  return entry.message.replace(/\$([a-z0-9_]+)\$/gi, (_, n) => entry.placeholders[n].content)
    .replace(/\$(\d+)/g, (_, n) => String(values[n - 1]));
}
assert.deepStrictEqual(Object.keys(ja).sort(), Object.keys(en).sort(), 'locale key sets');
for (const [key, [original, english]] of Object.entries(golden)) {
  assert.strictEqual(ja[key]?.message, original, 'original Japanese: ' + key);
  assert.strictEqual(en[key]?.message, english, 'English wording/placeholders: ' + key);
  assert(!jp.test(en[key].message), 'Japanese in English: ' + key);
  assert.deepStrictEqual(en[key].placeholders || {}, ja[key].placeholders || {}, 'placeholder definitions: ' + key);
  const names = s => [...s.matchAll(/\$([a-z0-9_]+)\$/gi)].map(m => m[1]).sort();
  assert.deepStrictEqual(names(ja[key].message), names(en[key].message), 'lost value: ' + key);
}
class Element {
  constructor() { this.children = []; this.dataset = {}; this.style = {}; this.value = ''; this._text = ''; this.classList = { add() {}, remove() {}, toggle() {} }; }
  set textContent(v) { this._text = String(v); this.children = []; }
  get textContent() { return this._text + this.children.map(c => c.textContent || '').join(''); }
  appendChild(c) { this.children.push(c); return c; }
  append(...cs) { cs.forEach(c => this.appendChild(c)); }
  setAttribute(n, v) { this[n] = v; }
  addEventListener() {}
  querySelectorAll() { return []; }
  querySelector() { return new Element(); }
  focus() {}
}
function boot(language, standalone) {
  const elements = {}, charts = [];
  const document = {
    getElementById(id) { return elements[id] ||= new Element(); },
    createElement: () => new Element(), createDocumentFragment: () => new Element(),
    querySelectorAll: () => [], addEventListener() {}, body: new Element(), documentElement: {},
  };
  const ctx = { document, console, setTimeout() {}, clearTimeout() {}, addEventListener() {},
    Chart: function (_, options) { charts.push(options); this.destroy = () => {}; },
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    YWHOfficialSearchFilterCore: require('../official_search_filter_core'), CreditTarget: require('../credit_target'),
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  // These must translate even though they load before history.js.
  for (const f of ['enrich_credits.js', 'credit_review.js', 'analyze_official_profiles.js']) vm.runInContext(read(f), ctx);
  if (!standalone) ctx.chrome = { i18n: { getUILanguage: () => language, getMessage: (key, values) => expand((language === 'en' ? en : ja)[key], values) } };
  const history = read('history.js');
  vm.runInContext(history.slice(history.indexOf('function historyMessage('), history.indexOf('function updateTotalCount(')), ctx);
  const original = ctx.historyMessage;
  ctx.historyMessage = (key, fallback, values = []) => {
    visited.add(key);
    assert(golden[key], 'unexpected runtime key: ' + key);
    if (language === 'ja') assert.strictEqual(fallback, expand(ja[key], values), 'runtime Japanese: ' + key);
    return original(key, fallback, values);
  };
  if (standalone) { delete ctx.historyMessage; delete ctx.historyUILanguage; }
  vm.runInContext(read('analyzer.js').replace(/\}\)\(\);\s*$/, 'Object.assign(window, { formatDurationMain, renderPrompt, buildChannelCount }); })();'), ctx);
  vm.runInContext(read('trends.js').replace(/\}\)\(\);\s*$/, 'window.testRenderCharts = renderCharts; })();'), ctx);
  return { ctx, elements, charts };
}
for (const [language, standalone] of [['ja', true], ['ja', false], ['en', false]]) {
  const { ctx, elements, charts } = boot(language, standalone), english = language === 'en';
  const hooks = ctx.EnrichCreditsTestHooks;
  assert.strictEqual(hooks.CREDIT_ROLE_LABELS.composer, english ? 'Composer' : '作曲', 'lazy role labels');
  assert.strictEqual(ctx.CreditReview.STATE_LABELS.conflict, english ? 'Conflict' : '競合', 'lazy state labels');
  // Four distinct templates, asymmetric substitutions, actual production builder.
  assert.strictEqual(hooks.buildEnrichmentConfirmText({ videoCount: 17, channelCount: 3 }, 60000, 5, 2, 4), english
    ? 'Match 17 videos / 3 channels against fixed rules and MusicBrainz. Processing 5 items; estimated time: about 2–70 minutes (up to about 70 requests). Copy 4 items from other videos of the same song without network requests.'
    : '17動画 / 3チャンネルを固定ルールとMusicBrainzで照合します。 処理予定 5件、推定所要時間 約2〜70分（最大 約70 回の通信）。 同一楽曲の別動画から 4件を通信なしで転記します。');
  const candidates = ctx.YWHAnalyzeOfficialProfiles.buildCandidates(Array.from({ length: 7 }, (_, i) => ({ channel: 'Artist', videoId: 'v' + i, composer: i < 5 ? 'Creator' : '' })));
  assert.strictEqual(candidates[0].evidence, english ? 'With credits: 5/7 videos' : 'クレジット付き 5/7 件');
  const container = new Element();
  container.ownerDocument = ctx.document;
  ctx.YWHAnalyzeOfficialProfiles.renderCandidateRows(container, [], {}, { registeredCount: 11, excludedCount: 2, needsRepairCount: 3 });
  assert.strictEqual(container.textContent, english ? 'No unregistered candidates (repair needed: 3; hidden: 11 registered and 2 excluded).' : '未登録の候補はありません（要修復 3 件、登録済み 11 件・除外 2 件は非表示）。');
  const review = ctx.CreditReview.create({});
  review.reviewList = { totalCount: 19, displayedCount: 7, truncated: true, groups: [], limit: 7, counts: {} };
  review.render();
  assert.strictEqual(elements.creditReviewSummary.textContent, english ? 'Showing 7 of 19 items' : '19件中7件を表示');
  review.reviewList.truncated = false;
  review.render();
  assert.strictEqual(elements.creditReviewSummary.textContent, english ? 'Total: 19 items' : '全19件');
  assert.strictEqual(ctx.formatDurationMain(7380), english ? '2h 3m' : '2時間3分');
  const data = [{ channel: 'Artist - Topic', composer: 'Creator', arranger: 'Creator', watchedAt: 1 }];
  ctx.renderPrompt(data, ctx.buildChannelCount(data));
  const prompt = elements.azPromptText.textContent;
  assert(prompt.includes(english ? 'You are a music curator.' : 'あなたは音楽キュレーターです。'));
  assert(prompt.includes(english ? '1. Artist (videos: 1)' : '1. Artist (1本)'));
  if (english) assert(!jp.test(prompt), 'English recommendation prompt');
  ctx.testRenderCharts({ labels: ['a', 'b', 'c'], cumulative: [1000, 1010, 1015], dailyNew: [1000, 10, 5] });
  assert.strictEqual(charts[1].options.plugins.tooltip.callbacks.label({ dataIndex: 0 }), english ? '1,000 (compressed)' : '1,000 (圧縮表示)');
  assert.strictEqual(charts[1].options.plugins.tooltip.callbacks.label({ dataIndex: 1 }), '10');
}
module.exports = { visited };
console.log('PASS REQ-1/2/3: ' + sites + ' translation sites, ' + Object.keys(golden).length + ' keys; zero unapproved Japanese; standalone/ja/en; eight count templates, prompt and chart');
