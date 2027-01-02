// 自動生成ファイル。手で編集しないこと。
// 正本は CHANGELOG.md と CHANGELOG.en.md。更新したら `python3 tools/build_whatsnew.py` を実行する。
// 生成物が古いままだと tests/verify_whatsnew.js が落ちる。
globalThis.YWH_WHATSNEW = [
  {
    "version": "1.81.9",
    "date": "2027-01-02",
    "summary": "",
    "points": [
      "「後で見る」のまとめて削除が、1本も削除しないまま「0件を削除しました」で終わるのを直しました。",
      "まとめて削除を始められなかったときは、その理由を表示します。"
    ],
    "en": [
      "Removing several Watch Later videos at once works again instead of ending with 0 videos removed.",
      "When a bulk removal cannot start, the reason is now shown."
    ]
  },
  {
    "version": "1.81.8",
    "date": "2027-01-02",
    "summary": "",
    "points": [
      "「後で見る」の整理は、確認画面に出した動画だけを削除します。途中でアカウントが変わったとき、確かめられないときは止まります。",
      "「後で見る」の整理で、削除件数に整数以外を入れたときは、削除せずに知らせます。",
      "作曲者などの変更案を複数のタブで同時に扱っても、別のタブの作業を上書きしません。保存できなかったときは「保存しました」と表示しません。",
      "読みが同じ名前が複数あるときは、自動で決めずに確認が必要な変更案として表示します。",
      "「Remix」など版の違う曲を、同じ曲として扱わないようにしました。",
      "公式チャンネルの登録を続けて行ったとき、先の登録が消えることがあるのを直しました。"
    ],
    "en": [
      "Cleaning up Watch Later removes only the videos shown in the confirmation, and stops if the account changes or cannot be verified.",
      "Entering anything other than a whole number of videos to remove now shows a message instead of removing videos.",
      "Credit proposals open in several tabs no longer overwrite each other, and a failed save is no longer reported as saved.",
      "When several names share the same reading, the proposal is shown for you to check instead of being decided automatically.",
      "Different versions of a song, such as remixes, are no longer treated as the same song.",
      "Registering official channels in quick succession no longer loses the earlier one."
    ]
  },
  {
    "version": "1.81.7",
    "date": "2026-12-30",
    "summary": "",
    "points": [
      "「映画を後で見る」のように「後で見る」で終わる名前の再生リストへ保存した通知も、「後で見る」への追加結果と取り違えないようにしました。",
      "まとめて追加している間にYouTubeが一覧を描き直しても、失敗した件数を表示します。"
    ],
    "en": [
      "Saving to any playlist whose name only contains \"Watch Later\" is no longer taken for the result of adding to Watch Later.",
      "Failures during bulk adding are still reported when YouTube redraws the list."
    ]
  },
  {
    "version": "1.81.6",
    "date": "2026-12-30",
    "summary": "",
    "points": [
      "「音楽 後で見る」のように名前が似た再生リストへ保存した通知を、「後で見る」への追加結果と取り違えないようにしました。",
      "まとめて追加の結果は、別のタブを見ている間や一覧が描き直されたときも消えず、戻ってから読めます。",
      "まとめて追加を中止したとき、先に押した動画の追加を待たずにすぐ止まります。"
    ],
    "en": [
      "Saving to a playlist with a similar name, such as \"Music Watch Later\", is no longer taken for the result of adding to Watch Later.",
      "The result of bulk adding stays readable after you come back from another tab or when YouTube redraws the list.",
      "Stopping bulk adding takes effect at once instead of waiting for videos you pressed before it."
    ]
  },
  {
    "version": "1.81.5",
    "date": "2026-12-30",
    "summary": "",
    "points": [
      "検索結果で「後で見る」を続けて押したとき、前の動画の返事を待っている間に押した分も順番に追加します。",
      "まとめて追加が途中で止まったとき、その理由がすぐ消えずに読めるようにしました。"
    ],
    "en": [
      "In search results, pressing Watch Later on another video while the previous one is still waiting for YouTube now adds it in turn.",
      "When bulk adding stops partway, the reason stays on the button long enough to read."
    ]
  },
  {
    "version": "1.81.4",
    "date": "2026-12-30",
    "summary": "",
    "points": [
      "「後で見る」に追加するとき、YouTubeの返事を最長30秒待つようにしました。返事がなく途中で止まったときは「YouTubeの返事がなく停止」と表示します。",
      "「後で見る」に追加している間に別の通知が出ても、追加の結果と取り違えないようにしました。",
      "まとめて追加している間にYouTubeが一覧を描き直すと、ボタンの文字が消えたままになることがあるのを直しました。",
      "再生を始めてすぐ次の動画へ移ったときや、同じリンクをもう一度開いたときも、再生回数を正しい動画に付けます。",
      "再生履歴で、遅れて表示された視聴済みの動画も隠します。"
    ],
    "en": [
      "Adding to Watch Later now waits up to 30 seconds for YouTube's reply. If there is none, bulk adding stops and says so.",
      "Other notifications that appear while a video is being added are no longer taken for its result.",
      "The bulk add button no longer stays blank when YouTube redraws the list during a run.",
      "Plays go to the right video when you move on just after starting one, and are kept when you open the same link again.",
      "Watched videos that load late on watch history are hidden too."
    ]
  },
  {
    "version": "1.81.3",
    "date": "2026-12-30",
    "summary": "",
    "points": [
      "動画を途中で飛ばして次へ移ったとき、次の動画の再生回数が前の動画に付くことがあるのを直しました。同じ動画の別の再生位置へ移ったときに、回数が抜けることがあるのも直しました。",
      "「後で見る」への追加でYouTubeから返事がないときは、追加済みにせず「YouTubeの返事なし。再試行」と表示します。まとめて追加しているときは、そこで止まります。",
      "「後で見る」に追加している間に別の保存操作をしても、結果を取り違えないようにしました。",
      "再生履歴で、履歴から削除した動画が別のページへ移ったときにまた記録されることがあるのを直しました。",
      "再生履歴で、まだ見終えていない動画が視聴済みとして記録されることがあるのを直しました。",
      "視聴済みの記録があり、YouTubeでは途中までの動画も、再生履歴に戻ったときに隠れたままになります。"
    ],
    "en": [
      "When you skip to another video partway, the next video's play no longer goes to the previous one. Jumping to another time in the same video no longer loses its play.",
      "If YouTube does not reply when you add a video to Watch Later, the button now says \"No reply from YouTube. Try again\" instead of showing it as added. Bulk adding stops there.",
      "Saving something else while a video is being added to Watch Later no longer mixes up the result.",
      "On watch history, a video you deleted from your records is no longer recorded again when you move to another page.",
      "On watch history, unfinished videos are no longer recorded as watched by mistake.",
      "Videos you have a watched record for stay hidden when you come back to watch history, even if YouTube shows them as partly played."
    ]
  },
  {
    "version": "1.81.2",
    "date": "2026-12-30",
    "summary": "",
    "points": [
      "ホームなどから開いた動画を最後まで見ても、再生回数が記録されないことがあるのを直しました。自動再生で次の動画に切り替わったとき、次の動画の再生回数が前の動画に付くことがあるのも直しました。",
      "「後で見る」にまとめて追加しているとき、YouTubeからの返事が遅れても、失敗した動画と成功した動画を取り違えないようにしました。途中で止めたときは、止める直前に追加できた動画も件数に入れます。",
      "再生履歴で視聴済みを隠しているとき、別のページから戻ると隠した動画がまた出たり、まだ見終えていない動画が隠れたりすることがあるのを直しました。",
      "再生履歴から取り込んだ動画を、開いているほかのタブでもすぐに隠すか薄くします。",
      "視聴済みの基準を下げると、再生履歴に表示中の動画をもう一度確かめて記録します。",
      "拡張機能をオフからオンに戻すと、再生リストの「未再生をキューに追加」ボタンもすぐに戻ります。",
      "「日本語名を調べる」でMusicBrainzへ送る名前を、一覧に表示中のアーティストだけにしました。2つのタブで調べても、先に調べた結果が消えません。",
      "高評価を同期した後も、おすすめ生成用の文章で「Release」のチャンネルの曲を本当のアーティストごとに数えます。"
    ],
    "en": [
      "Videos opened from Home or another page now count a play when you watch them to the end; some were missed. When autoplay moves on, the next video's play no longer goes to the previous one.",
      "When adding videos to Watch Later in bulk, a late reply from YouTube no longer mixes up which video failed and which was saved. If you stop partway, the video saved just before stopping is counted.",
      "With watched videos hidden on watch history, hidden videos no longer reappear when you come back to the page, and unfinished videos are no longer hidden by mistake.",
      "Videos taken in from watch history are hidden or dimmed right away in your other open tabs.",
      "Lowering the watched threshold checks the videos shown on watch history again and records those that now count.",
      "Turning the extension back on brings back the Add unwatched to queue button on playlists right away.",
      "\"Find Japanese names\" sends MusicBrainz only the artists shown in the list, and looking up names in two tabs no longer loses the first results.",
      "After syncing liked videos, the text for recommendations still counts songs on \"Release\" channels under their actual artists."
    ]
  },
  {
    "version": "1.81.1",
    "date": "2026-12-30",
    "summary": "",
    "points": [
      "「後で見る」への追加にYouTube側で失敗したとき、「後で見るに追加済み」と表示していたのを直しました。検索結果のボタンは「追加できませんでした。再試行」に変わり、もう一度押せます。"
    ],
    "en": [
      "Fixed videos being marked as added to Watch Later when YouTube failed to save them. The button in search results now says it could not be added, and you can press it again."
    ]
  },
  {
    "version": "1.81.0",
    "date": "2026-12-30",
    "summary": "",
    "points": [
      "検索結果でも、「後で見る」に入っている動画を隠せるようにしました（最初はオフ）。検索結果の上に出る「「後で見る」を隠す」ボタンか、設定ページの「検索結果で「後で見る」の動画を隠す」で切り替えます。ホームの設定とは別です。",
      "検索結果を開いている間に追加した動画はその場に残り、次に検索したときから隠れます。"
    ],
    "en": [
      "You can now hide videos that are already in Watch Later from search results too (off by default). Use the \"Hide Watch Later\" button above the results or \"Hide Watch Later videos in search results\" on the settings page. It is separate from the Home setting.",
      "Videos you save while the results are open stay in place and are hidden the next time you search."
    ]
  },
  {
    "version": "1.80.0",
    "date": "2026-12-30",
    "summary": "",
    "points": [
      "YouTubeの再生履歴では、視聴済みの動画を最初から隠さないようにしました。見た動画を探し直せます。視聴の記録と取り込みは今までどおり続けます。",
      "再生履歴のページに「視聴済みを隠す」ボタンを付けました。設定ページの「ページ別の非表示」にある「再生履歴で隠す」でも切り替えられます。",
      "ショート動画や映画・番組を隠す設定も、再生履歴ではこの切り替えがオンのときだけ働きます。"
    ],
    "en": [
      "Watched videos are no longer hidden on YouTube's watch history page by default, so you can find them again. Recording and importing work as before.",
      "The watch history page now has a \"Hide watched\" button. You can also switch it with \"Hide on watch history\" under \"Hide videos by page\" on the settings page.",
      "The settings that hide Shorts and movies also work on watch history only while this is on."
    ]
  },
  {
    "version": "1.79.0",
    "date": "2026-12-30",
    "summary": "",
    "points": [
      "ホームに「「後で見る」を隠す」ボタンを付けました。設定ページを開かずに、その場で隠す・出すを切り替えられます。",
      "ボタンには対象の件数が出ます。「後で見る」の動画がホームに無く、設定もオフのときは、ボタンを出しません。"
    ],
    "en": [
      "Home now has a \"Hide Watch Later\" button, so you can hide or show those videos without opening the settings page.",
      "The button shows how many videos it covers. It does not appear when the setting is off and Home has no Watch Later videos."
    ]
  },
  {
    "version": "1.78.0",
    "date": "2026-12-30",
    "summary": "",
    "points": [
      "「後で見る」に入っている動画をホームで隠せるようにしました。最初はオフで、設定ページの「ホームで「後で見る」の動画を隠す」でオンにできます。",
      "隠すのはホームだけです。検索結果や関連動画には、今までどおり印を付けて表示します。",
      "ホームを開いている間に「後で見る」へ追加した動画はその場では消さず、次にホームを開いたときから隠します。"
    ],
    "en": [
      "You can now hide Watch Later videos on Home. It is off by default; turn on \"Hide Watch Later videos on Home\" on the settings page.",
      "Only Home is affected. Search results and related videos still show them with a badge.",
      "Videos you save while Home is open stay in place and are hidden the next time you open Home."
    ]
  },
  {
    "version": "1.77.2",
    "date": "2026-12-29",
    "summary": "",
    "points": [
      "設定ページの空いているところに、その設定でYouTubeの画面に出るボタンや印の見本を並べました。"
    ],
    "en": [
      "The settings page now shows a sample of the button or mark each setting adds to YouTube."
    ]
  },
  {
    "version": "1.77.1",
    "date": "2026-12-29",
    "summary": "",
    "points": [
      "設定ページの各設定にアイコンを付けました。YouTubeの画面に出るボタンや印がある設定は、それと同じ絵です。",
      "再生リストごとの「視聴済みを隠す」が最初はどうなっているかを、設定ページに書きました。"
    ],
    "en": [
      "Each setting on the settings page now has an icon. Settings that add a button or mark on YouTube use the same icon as on the page.",
      "The settings page now says how \"Hide watched\" starts out for each playlist."
    ]
  },
  {
    "version": "1.77.0",
    "date": "2026-12-29",
    "summary": "",
    "points": [
      "再生リストのページに「視聴済みを隠す」ボタンを付けました。再生リストごとにオン・オフを選べて、次に開いたときも同じ設定になります。",
      "「後で見る」では、視聴済みの動画を最初から隠さないようにしました。隠したいときは同じボタンでオンにできます。",
      "設定を変えた再生リストは、設定ページの「ページ別の非表示」に一覧で並び、そこでも切り替えられます。",
      "再生リストのページのボタンを一覧の先頭にまとめました。上の動画が隠れていても、ボタンが途中の行へ動きません。"
    ],
    "en": [
      "Playlist pages now have a \"Hide watched\" button. Each playlist remembers whether it is on or off.",
      "Watch Later no longer hides watched videos by default. Turn the same button on to hide them.",
      "Playlists you changed are listed under \"Hide videos by page\" on the settings page, where you can switch them too.",
      "The buttons on playlist pages now stay together at the top of the list, even when the first videos are hidden."
    ]
  },
  {
    "version": "1.76.4",
    "date": "2026-12-28",
    "summary": "",
    "points": [
      "動画の途中で次の動画へ移ったとき、次の動画の再生回数が前の動画に付くことがあったのを直しました。",
      "別のタブで見終えた動画を、開いているほかのタブでもすぐに隠すか薄くします。再生リストのページでも、隠す・薄くする設定が効くようにしました。",
      "バックアップから戻したとき、クレジットを調べて見つからなかった回数も戻します。",
      "作曲と編曲の両方を担当した人だけを「自作編曲」に数えます。",
      "クレジットの取得で、関連動画の説明文を取り違えないようにしました。「歌:」「絵:」の名前を作曲などに混ぜず、「Release」のチャンネルにある同じ題名の別の人の曲を、同じ曲として扱いません。"
    ],
    "en": [
      "Switching to the next video partway through no longer counts the next video's play for the previous one.",
      "Videos you finish in one tab are now hidden or dimmed right away in your other open tabs, and the hide and dim settings now work on playlist pages.",
      "Restoring a backup now also restores how many times a credit lookup found nothing.",
      "Only people who both composed and arranged a track are counted as self-arranged.",
      "Credit lookups no longer pick up the description of a related video, no longer mix singer or illustrator names into composer credits, and no longer treat same-titled tracks by different artists on \"Release\" channels as one song."
    ]
  },
  {
    "version": "1.76.3",
    "date": "2026-12-27",
    "summary": "",
    "points": [
      "YouTubeの履歴ページを開いたまま拡張機能をオンに戻したり、視聴済みの基準を下げたりしても、対象の動画を記録し、隠す・薄くする設定を反映します。",
      "YouTubeの履歴ページから取り込んだ動画に、動画の長さも保存します。",
      "別のタブで見終えた動画は、YouTubeの履歴ページでも隠すか薄くします。",
      "YouTubeの履歴ページにある再生リストは、視聴済みの動画として隠しません。",
      "自動再生の切り替わりに広告が入っても、広告の終了を次の動画の再生回数に数えません。"
    ],
    "en": [
      "Turning the extension back on or lowering the watched threshold while YouTube's history page is open now records the matching videos and hides or dims them.",
      "Videos imported from YouTube's history page now keep their duration.",
      "Videos you finished in another tab are now hidden or dimmed on YouTube's history page too.",
      "Playlists on YouTube's history page are no longer hidden as watched videos.",
      "An ad shown while autoplay switches videos no longer counts as a play of the next video."
    ]
  },
  {
    "version": "1.76.2",
    "date": "2026-12-27",
    "summary": "",
    "points": [
      "バックアップの差分を確認した後に視聴履歴や高評価が変わったときは、置換を止めて最新の差分を表示します。もう一度確認してから置換できます。",
      "履歴を1件またはすべて削除した後、開いていたページの進捗バーから動画が履歴に戻るのを直しました。もう一度見終えた動画は記録します。",
      "YouTubeの履歴ページを直接開いたときも、見出しの日付で視聴履歴を記録します。",
      "自動再生で、次の動画の再生がURLの切り替えより先に始まっても、次の動画として記録します。",
      "再生リストで「未再生をキューに追加」「未再生を後で見る」を押すと、別のタブで見終えた動画も対象から外れます。",
      "履歴を削除して「傾向を分析」に戻ると、推移グラフに削除後の件数が反映されます。"
    ],
    "en": [
      "If your watch history or likes change after you preview a backup, replacement stops and shows the updated counts for you to confirm again.",
      "After you delete one video or clear your history, progress bars on pages already open no longer add videos back. Finishing a video again still records a new play.",
      "Opening YouTube's history page directly now records the date from each section heading.",
      "If autoplay starts the next video before the page URL changes, the play is now recorded for the next video.",
      "Adding unwatched playlist videos to the queue or Watch Later now skips videos you finished in another tab.",
      "When you return to the analysis view after deleting a history entry, the Trends charts reflect the new totals."
    ]
  },
  {
    "version": "1.76.1",
    "date": "2026-12-27",
    "summary": "",
    "points": [
      "履歴の一括取り込みが、まだ続きがあるのに「履歴末尾」と表示して止まることがあるのを直しました。追加件数には、新しく保存した動画だけを数えます。",
      "自動再生で次の動画に切り替わっても、見終えた動画に再生回数を付けます。広告が終わっても本編の再生回数は増えません。",
      "履歴の取り込み中に別のタブで見終えた動画の再生回数・視聴日時・長さが、古い履歴で上書きされるのを直しました。",
      "日本語と英語の履歴で、見出しに書かれた年を正しく読み取ります。日付を読み取れないときは「日時不明」と表示します。",
      "履歴を再生回数の多い順に並べると、0回の動画は1回の動画の後に並びます。"
    ],
    "en": [
      "Bulk history import no longer stops early when the page has already checked newly loaded videos. The added count includes only newly saved videos.",
      "When autoplay moves to the next video, the play counts toward the video you finished. Ads no longer add plays.",
      "Importing history no longer overwrites the play count, watch date or duration of a video you just finished in another tab.",
      "History import now reads the year in Japanese and English date headings. Unreadable dates appear as \"Unknown date\".",
      "Sorting history by play count now puts videos with zero plays after videos with one play."
    ]
  },
  {
    "version": "1.76.0",
    "date": "2026-12-26",
    "summary": "",
    "points": [
      "「傾向を分析」のアーティスト一覧を「Topic」「音楽」「すべて」で切り替えられます。「音楽」では、作曲者などの情報が付いた動画が多いチャンネルも数え、同じ名前の公式チャンネルとTopicを1行にまとめます。OpenTracks（旧DOVA-SYNDROME）の曲は作曲者ごとに数えます。",
      "YouTubeが「Release - Topic」にまとめている曲を、本当のアーティストごとに数えられます。一覧の「Releaseの◯本を分ける」を押すと、概要欄からアーティスト名を読みます。",
      "「データ修復」に「作曲者が空の曲を読み直す」を付けました。音楽のチャンネルで作曲・作詞・編曲がどれも空の動画だけを読み直します。",
      "「SAKURA BEATZ.JP」のように「.JP」で終わる名前と、コラボのお知らせの下に書かれた作曲者を読み取れるようにしました。",
      "「日本語名を調べる」は、「すべて」を表示しているときも音楽の名前だけを調べます。"
    ],
    "en": [
      "The artist list in the analysis view switches between Topic, Music and All. Music also counts channels whose videos mostly carry song credits, puts an official channel and a Topic channel with the same name on one row, and counts OpenTracks (formerly DOVA-SYNDROME) songs under their composers.",
      "Songs that YouTube files under \"Release - Topic\" can be counted under their actual artists. Press \"Split Release songs by artist\" in the list to read the artist names from the descriptions.",
      "Data repair has a new button that reads songs without credits again. It covers only music-channel videos with no composer, lyricist or arranger.",
      "Names ending in \".JP\", such as SAKURA BEATZ.JP, and composers listed below a collaboration notice are now read.",
      "\"Find Japanese names\" looks up music names only, even while All is shown."
    ]
  },
  {
    "version": "1.75.2",
    "date": "2026-12-26",
    "summary": "",
    "points": [
      "「日本語名を調べる」が、MusicBrainzの混雑時に「Failed to fetch」で止まっていたのを直しました。間を空けて自動で続きを調べます。待っている間も「中止」を押せます。"
    ],
    "en": [
      "\"Find Japanese names\" no longer stops with \"Failed to fetch\" when MusicBrainz is busy. It waits and continues by itself, and you can press Stop while it waits."
    ]
  },
  {
    "version": "1.75.1",
    "date": "2026-12-26",
    "summary": "",
    "points": [
      "同じ読みのアーティストが複数いても、MusicBrainzの検索順位で大きく差があるときは、上位の日本語名を表示します（Ryo Fukui → 福居良など）。"
    ],
    "en": [
      "When several artists share a reading, the Japanese name is now shown if MusicBrainz ranks one of them far above the others (for example Ryo Fukui)."
    ]
  },
  {
    "version": "1.75.0",
    "date": "2026-12-26",
    "summary": "",
    "points": [
      "「傾向を分析」のアーティスト一覧に「日本語名」の列を付けました。「日本語名を調べる」を押すと、Nana Mizuki → 水樹奈々 のように、ローマ字のアーティスト名の日本語名をMusicBrainzで調べて表示します。同名のアーティストがいて決められないときは空欄のままです。",
      "アーティスト一覧を日本語名でも絞り込めます。"
    ],
    "en": [
      "The artist list in the analysis view has a \"Japanese name\" column. Press \"Find Japanese names\" to look up romanized artist names on MusicBrainz, for example Nana Mizuki. The column stays blank when several artists share a name and none can be chosen.",
      "The artist list can also be filtered by Japanese name."
    ]
  },
  {
    "version": "1.74.0",
    "date": "2026-12-21",
    "summary": "",
    "points": [
      "再生リストやアルバムのページでも、「後で見る」に入っている動画に時計の印を表示します。「後で見る」のページ自体には表示しません。"
    ],
    "en": [
      "Playlist and album pages now show the clock badge on videos that are in Watch Later. The Watch Later page itself does not show it."
    ]
  },
  {
    "version": "1.73.7",
    "date": "2026-12-20",
    "summary": "",
    "points": [
      "ストアとChromeの拡張機能ページに出る名前を「YouTube Watched Hider - 視聴済みを非表示」に変えました。検索で見つけやすくするためです。",
      "設定画面とアイコンから開く窓に、ストアの評価ページを開く「ストアで評価する」を付けました。",
      "英語表示に日本語が残っていた所（動画リンクの右クリックメニュー、一括処理の進み具合とエラー、更新履歴）を英語で出るようにしました。",
      "YouTubeを開いていないだけのときに、設定画面の状態表示に「error」と出ていたのを直しました。",
      "ブラウザの起動直後や入れた直後に、問題がないのに「DB エラー」と出ることがあるのを直しました。"
    ],
    "en": [
      "Changed the name shown in the store and on Chrome's extensions page to \"YouTube Watched Hider - Hide Watched Videos\" so it is easier to find in search.",
      "Added \"Rate on the Chrome Web Store\" to the settings page and the toolbar popup. It opens the store's reviews page.",
      "Translated the remaining Japanese text in the English interface: the right-click menu, bulk action progress and errors, and these release notes.",
      "The status line in settings no longer shows \"error\" when YouTube simply is not open.",
      "Fixed \"DB error\" sometimes appearing right after installation or browser startup when nothing was wrong."
    ]
  },
  {
    "version": "1.73.6",
    "date": "2026-12-12",
    "summary": "",
    "points": [
      "履歴の取り込みや削除、動画の切り替えの後に、古い視聴記録や非表示の状態が残ることがあるのを直しました。再生バーが遅れて表示されたときや、動画の長さや曲数が全角で表示されたときの判定も直しました。"
    ],
    "en": [
      "Fixed old watch records or hidden states sometimes remaining after importing history, deleting records, or switching videos. Also fixed detection when the progress bar appears late, or when video lengths and track counts use full-width characters."
    ]
  },
  {
    "version": "1.73.5",
    "date": "2026-12-11",
    "summary": "",
    "points": [
      "「チャンネル名を補完」でも、削除済み・非公開の動画を対象から外しました。チャンネル名の補完と概要欄からのクレジット補完では、外した件数と理由を、実行前の確認・結果・「対象なし」の表示に出します（例: 「削除済み・非公開の5件は対象外」）。「チェック済みスキップ」を外すと、これらの動画もまた試します。"
    ],
    "en": [
      "\"Fill in channel names\" now also skips deleted and private videos. Filling in channel names or credits shows how many videos were excluded and why, before you start and in the results. Clear \"Skip checked videos\" to try them again."
    ]
  },
  {
    "version": "1.73.4",
    "date": "2026-12-11",
    "summary": "",
    "points": [
      "概要欄からのクレジット補完で、削除済み・非公開の動画を対象から外しました。これまでは取得に失敗しても毎回また対象に入り、「取得失敗」の件数が増えていました。「チェック済みスキップ」を外して実行すると、これらの動画もまた試します。"
    ],
    "en": [
      "Filling in credits from descriptions now skips deleted and private videos. They used to be retried every time, which increased the number of failed fetches. Clear \"Skip checked videos\" to try them again."
    ]
  },
  {
    "version": "1.73.3",
    "date": "2026-12-10",
    "summary": "",
    "points": [
      "アイコンから開く窓で全部の設定を出しているとき、「設定・データ管理」の横に「ページで開く」ボタンを置きました。折りたたみを開かなくても、設定のページへ移れます。"
    ],
    "en": [
      "When the toolbar popup shows all settings, an \"Open page\" button now appears next to \"Settings and data\", so you can go to the settings page without expanding the section."
    ]
  },
  {
    "version": "1.73.2",
    "date": "2026-12-10",
    "summary": "",
    "points": [
      "設定のページの2列表示をやめ、左の一覧と同じ順に1列で並べるようにしました。",
      "左上の入切のスイッチを中央にそろえました。",
      "「視聴済みを半透明で表示する」と「ショート動画を隠す」の説明文が、名前から離れて表示されていたのを直しました。"
    ],
    "en": [
      "The settings page now uses one column, in the same order as the list on the left.",
      "Centered the on/off switch at the top left.",
      "Fixed the descriptions of \"Dim watched videos instead of hiding\" and \"Hide Shorts\" appearing too far from their names."
    ]
  },
  {
    "version": "1.73.1",
    "date": "2026-12-10",
    "summary": "",
    "points": [
      "設定のページで、各項目を「名前と説明を左、スイッチを右」の1行にそろえ、項目の間に区切り線を入れました。横幅の広い画面では項目のまとまりを2列に並べます。左の一覧では、いま見ている項目に色が付きます。"
    ],
    "en": [
      "Each setting on the settings page now sits on one row, with its name and description on the left and the switch on the right, separated by lines. The list on the left highlights the section you are viewing."
    ]
  },
  {
    "version": "1.73.0",
    "date": "2026-12-10",
    "summary": "",
    "points": [
      "「ホームと関連動画でも見終えた再生リストを隠す（試験中）」を追加しました。既定はオフです。オンにすると、再生リスト一覧だけでなくホームと再生ページの関連動画でも、全部見終えた再生リストを隠します。",
      "「14 曲」のように曲数で表示されるアルバムの再生リストも、見終えたかどうか確かめられるようにしました。",
      "アイコンから開く窓で全部の設定を出しているときも、設定のページを別のタブで開けるボタンを置きました。"
    ],
    "en": [
      "Added \"Also hide completed playlists on Home and related videos (experimental)\". It is off by default. When on, playlists you have finished are hidden on Home and in related videos as well as in playlist lists.",
      "Album playlists that show a track count, such as \"14 songs\", can now be checked for completion.",
      "Added a button that opens the settings page in a new tab when the toolbar popup shows all settings."
    ]
  },
  {
    "version": "1.72.1",
    "date": "2026-12-10",
    "summary": "",
    "points": [
      "アイコンから開く窓で全部の設定を出す形にしても、「ショート動画を隠す」と「視聴済みを半透明で表示する」が窓の上に残るようにしました。",
      "設定のページで、説明文が見出しの線に詰まっていたのと、ボタンの幅がばらばらだったのを揃えました。"
    ]
  },
  {
    "version": "1.72.0",
    "date": "2026-12-10",
    "summary": "",
    "points": [
      "設定のページを横幅に合わせた形にしました。左に入切と記録件数、項目の一覧を置き、右にすべての項目を開いたまま並べます。左の一覧を押すとその項目へ移動します。"
    ]
  },
  {
    "version": "1.71.0",
    "date": "2026-12-10",
    "summary": "",
    "points": [
      "設定をまとめた専用のページを用意しました。アイコンから開く窓の「すべての設定を開く」から開けます。",
      "アイコンから開く窓は、よく使う「ショート動画を隠す」「視聴済みを半透明で表示する」だけを出す簡易な形にしました。今までどおり窓で全部の設定を変えたい場合は、設定のページで「アイコンから開く窓にも全部の設定を出す」をオンにしてください。"
    ]
  },
  {
    "version": "1.70.1",
    "date": "2026-12-10",
    "summary": "",
    "points": [
      "設定で「後で見る」の印をオフにしている間は、「関連動画にも表示」のスイッチを薄くして押せないようにしました。オフの間は効かないためです。"
    ]
  },
  {
    "version": "1.70.0",
    "date": "2026-12-09",
    "summary": "",
    "points": [
      "再生ページの関連動画では、「後で見る」の印を時計のアイコンだけにして情報の行末に置き、枠も細くしました。動画の並びが詰まって見えないようにするためです。"
    ]
  },
  {
    "version": "1.69.1",
    "date": "2026-12-09",
    "summary": "",
    "points": [
      "タイトルが短い動画で「後で見る済み」の印の文字が途中で切れないようにしました。"
    ]
  },
  {
    "version": "1.69.0",
    "date": "2026-12-09",
    "summary": "",
    "points": [
      "再生ページの横に出る関連動画にも「後で見る」登録済みの印を表示します。ポップアップの設定でオフにできます。"
    ]
  },
  {
    "version": "1.68.0",
    "date": "2026-12-01",
    "summary": "",
    "points": [
      "再生ページのタイトル下に、拡張機能の視聴記録の有無、再生回数、最終日、初回日を表示します。ポップアップの設定でオフにできます。",
      "視聴履歴ビューアーの各動画に初回日を表示します。"
    ]
  },
  {
    "version": "1.67.0",
    "date": "2026-11-30",
    "summary": "",
    "points": [
      "「後で見る」の印に使う一覧を、Chrome を閉じても残るように保存します。起動直後から前回の印が表示され、YouTube からの読み直しは1時間ごとになります。印をオフにすると保存した一覧を消去します。"
    ]
  },
  {
    "version": "1.66.0",
    "date": "2026-11-30",
    "summary": "",
    "points": [
      "「後で見る」の印と枠をサムネイルに重ねないようにしました。枠はサムネイルの外側に、印はその動画のタイトル・再生数の下に表示します。"
    ]
  },
  {
    "version": "1.65.2",
    "date": "2026-11-30",
    "summary": "",
    "points": [
      "「後で見る」の印の枠を太くし、ひと目で分かるようにしました。"
    ]
  },
  {
    "version": "1.65.1",
    "date": "2026-11-30",
    "summary": "",
    "points": [
      "「後で見る」の印をサムネイルの左上に重ね、サムネイルを色の枠で囲むようにしました。トップでは印がカードの下端に付き、次の段の動画の印に見えていました。"
    ]
  },
  {
    "version": "1.65.0",
    "date": "2026-11-30",
    "summary": "",
    "points": [
      "Add: YouTube の検索結果とトップで、「後で見る」に入っている動画に時計の印を表示します。検索結果の動画ごとの「後で見る」ボタンも登録済みと表示します。",
      "Add: ポップアップの設定から印をオフにできます。オンの間は YouTube から一覧を読み取り、印に使う動画 ID はブラウザのセッション中だけ保持します。"
    ]
  },
  {
    "version": "1.64.3",
    "date": "2026-11-27",
    "summary": "",
    "points": [
      "再生ページなどで「キューに追加」の左端が、下に並ぶ動画のサムネイルより少し右にずれていたのを揃えました。"
    ]
  },
  {
    "version": "1.64.2",
    "date": "2026-11-27",
    "summary": "",
    "points": [
      "検索の「完全一致」で、アポストロフィ（' と ’）、中黒（・ と ·）、ハイフン（- と –）の表記ゆれを同じ名前として扱うようにしました。"
    ]
  },
  {
    "version": "1.64.1",
    "date": "2026-11-27",
    "summary": "",
    "points": [
      "検索結果でフィルターを切り替えたときに、「キューに追加」と「後で見る」の件数を表示中の動画に合わせて更新します。ページ全体の監視を減らし、検索結果の表示にかかる負荷を抑えました。",
      "検索結果の上部に並ぶボタンの間隔を 8px に揃えました。"
    ]
  },
  {
    "version": "1.64.0",
    "date": "2026-11-27",
    "summary": "",
    "points": [
      "YouTube の「完全一致」「続きを全部読み込む」「キューに追加」「後で見る」のボタンを、ライト・ダークそれぞれで見やすい落ち着いた配色に変更しました。検索結果の動画ごとの「後で見る」にも、追加済みなどの状態に合わせた色とアイコンを表示します。"
    ]
  },
  {
    "version": "1.63.0",
    "date": "2026-11-27",
    "summary": "",
    "points": [
      "検索結果の上部に「完全一致」ボタンを追加しました。試験中の検索フィルターをオフにしていても、検索語と同じチャンネル名の動画だけを表示できます。ボタンには完全一致で非表示にした動画の件数が表示されます。"
    ]
  },
  {
    "version": "1.62.0",
    "date": "2026-11-27",
    "summary": "",
    "points": [
      "検索結果に「続きを全部読み込む」を追加しました。読み込んだ動画の件数を確認でき、もう一度押すと中止できます。新しい動画が出なくなるか、1000件または5分で止まります。読み込みが終わると、開始前のスクロール位置に戻ります。",
      "検索結果に「キューに追加」を追加しました。「後で見る」の一括ボタンと同じ動画をまとめてキューに追加できます。",
      "検索フィルターの完全一致をオンにすると、完全一致で非表示にした動画の件数を確認できます。"
    ]
  },
  {
    "version": "1.61.0",
    "date": "2026-11-27",
    "summary": "",
    "points": [
      "YouTube の検索結果を、検索語とチャンネル名が完全に一致する動画だけに絞れるようにしました。検索フィルターの「完全一致」で切り替えでき、設定は次の検索にも引き継がれます。",
      "検索結果に「後で見る」ボタンを追加しました。動画を開かずに1本ずつ追加でき、表示中の通常動画はまとめて追加できます。"
    ]
  },
  {
    "version": "1.60.96",
    "date": "2026-11-18",
    "summary": "",
    "points": [
      "履歴画面やポップアップの履歴、外部DB補完で、保存した履歴を読み込む処理を速くしました。",
      "YouTube のタブを開いたときに視聴済みの一覧をまとめて読み込み、隠す準備がさらに早く整うようにしました。"
    ]
  },
  {
    "version": "1.60.95",
    "date": "2026-10-25",
    "summary": "",
    "points": [
      "置換取り込み・全消去の直前に作る安全バックアップへ、人物名の「歌唱・演奏者」「レーベル」の指定も保存するようにしました。旧形式のバックアップで置き換えた後も、直前の安全バックアップから指定を復元できます。",
      "バックアップの取り込みでクレジット修復の履歴が消え、「元に戻す」が使えなくなる問題を修正しました。安全に統合する場合は現在の役割別の履歴を優先し、履歴がない役割だけ補います。",
      "README と日英のプライバシーポリシーに、検索フィルターからの照会・再点検・人物名照合での MusicBrainz 通信と、「後で見る」からの削除での YouTube 通信を明記しました。"
    ]
  },
  {
    "version": "1.60.94",
    "date": "2026-10-23",
    "summary": "",
    "points": [
      "動画のリンクから動画IDを読み取った結果を使い回し、YouTube の一覧や検索結果を確認する処理をさらに軽くしました。"
    ]
  },
  {
    "version": "1.60.93",
    "date": "2026-10-22",
    "summary": "",
    "points": [
      "動画の再生中に「キューに追加」「後で見る」の件数表示が繰り返し画面を更新し、再生ページが重くなる問題を軽減しました。件数は数秒以内に更新されます。",
      "履歴画面の「チャンネル順」「タイトル順」の並べ替えを少し速くしました。並び順は変わりません。",
      "YouTube のタブを開いたときに視聴済みの一覧をまとめて読み込むようにし、隠す準備が早く整うようにしました。",
      "動画一覧の表示や非表示の動きはそのままに、画面の変更を確認する処理を軽くしました。検索用フィルターは検索画面で使うときだけ変更を確認し、動画一覧の追加も少ない処理で見つけます。"
    ]
  },
  {
    "version": "1.60.92",
    "date": "2026-10-12",
    "summary": "",
    "points": [
      "外部DB補完の画面の外側にある暗い部分をクリックすると、閉じるボタンと同じように画面を閉じられます。生成済みの候補や選択状態は保持します。画面内で文字を選択しながら外側までドラッグしても閉じません。"
    ]
  },
  {
    "version": "1.60.91",
    "date": "2026-10-12",
    "summary": "",
    "points": [
      "外部DB補完の画面を、従来の最大1180×860ピクセルからブラウザのウィンドウ全体に広がるようにしました。値と出典の列も広がります。",
      "表の見出しを「役割」「出所」「一致度」とし、MusicBrainzの照合方法や確認が必要な理由（版の不一致など）も日本語で表示します。"
    ]
  },
  {
    "version": "1.60.90",
    "date": "2026-10-12",
    "summary": "",
    "points": [
      "日本語表示の外部DB補完では、出所を「rule」「same-song」ではなく「固定ルール」「同一楽曲の別動画」「MusicBrainz」と表示します。ブラウザが日本語の場合、チャンネル別ルールの根拠も日本語で表示します。"
    ]
  },
  {
    "version": "1.60.89",
    "date": "2026-10-12",
    "summary": "",
    "points": [
      "概要欄を読むたびに、使用したクレジット読取機能の版を記録します。「データ修復」でのチャンネル別再取得は、未入力の役割があり、現在の読取機能ではまだ読んでいない動画だけを対象にします。作曲者が入力済みのインスト曲などを毎回読み直さなくなります。この版より前に読み取った動画は、もう一度読み取ります。",
      "読取機能の版の記録はバックアップの書き出し・読み込みでも保持します。従来のバックアップも読み込めます。"
    ]
  },
  {
    "version": "1.60.88",
    "date": "2026-10-12",
    "summary": "",
    "points": [
      "「** 2020年6月度 YouTube動画利用数1位 **」などのランキング表示を、曲名の見出しと誤認しないようにしました。この表示があるOpenTracksの動画で、その下のクレジットを別の曲のものと判断して空欄のままにしていた問題を修正しました。"
    ]
  },
  {
    "version": "1.60.87",
    "date": "2026-10-12",
    "summary": "",
    "points": [
      "チャンネル別のクレジット再取得を補完の操作欄から「データ修復」へ移し、専用の「このチャンネルのクレジットを再取得」ボタンと用途の説明を追加しました。補完欄の「概要欄からクレジット補完」は、再び「確認済みをスキップ」「一般動画を含める」の設定だけに従います。"
    ]
  },
  {
    "version": "1.60.86",
    "date": "2026-10-11",
    "summary": "",
    "points": [
      "「概要欄からクレジット補完」を1つのチャンネルに絞れます。チャンネル名を入力または選択すると、「確認済みをスキップ」「一般動画を含める」に関係なく、そのチャンネルの未入力の役割がある動画だけを読み直します。読取機能の修正前に取得した動画の補完に使えます。",
      "「Music & Lyrics by 名前」「Music by 名前」「Arranged by 名前」など、コロンのないクレジット行を読み取れます。「Original by」「Remix by」「Illustration by」などはクレジットとして扱いません。",
      "クレジットの名前に続く「@handle」などのハンドルは、保存する名前から除きます。",
      "高田雅史、Toby Fox、a_hisa、梶浦由記、削除など、作曲者が1人に定まる19チャンネルの作曲者ルールを追加しました。概要欄にクレジット行がなくてもルールから作曲者を提案し、その動画はMusicBrainzへ問い合わせません。ルールによる候補も、確認してから保存します。"
    ]
  },
  {
    "version": "1.60.85",
    "date": "2026-10-11",
    "summary": "",
    "points": [
      "分析画面の集計欄「音楽再生数」を「曲数（Topic）」に変更しました。再生回数ではなく、Topicチャンネルの動画数を数えるためです。",
      "おすすめ用プロンプトのアーティスト・作曲者・編曲者・高評価・音楽チャンネルの一覧は、再生回数ではなく動画数を表示します。「何回聴いたか」と誤解されないようにしました。"
    ]
  },
  {
    "version": "1.60.84",
    "date": "2026-10-11",
    "summary": "",
    "points": [
      "「作（編）曲 : 名前」（OpenTracks / DOVA-SYNDROME）や「作・編曲: 名前」を読み取り、作曲者と編曲者の両方に記録します。",
      "「Composer: 名前 (X: https://...)」のように名前の後ろに括弧付きリンクがある場合も、名前を保存します。従来はリンク部分で読取りが途切れ、何も保存されませんでした。",
      "行全体が「Composer - 名前」の形式ならクレジットとして読み取ります。行の途中にあるハイフンだけでは、役割のラベルと判断しません。",
      "読取済みでクレジットが見つからなかった動画は180日以上再取得しないため、「確認済みをスキップ」をオフにして再取得するまで補完されません。"
    ]
  },
  {
    "version": "1.60.83",
    "date": "2026-10-11",
    "summary": "",
    "points": [
      "名前別の手動確認に、一部の役割が入力済みの曲も含めます。最初の保存後も、残りの未分類の名前を確認できます。Topicのクレジット行に同じ名前が複数回ある場合は、その回数分の役割（作曲・作詞など）が埋まるまで候補に残します。出演者やレーベル名は除きます。",
      "一括保存では、選んだ役割が空欄の曲だけを補完します。既存の値と出典は変更しません。保存しなかった曲数を表示し、選んだ役割が入力済みだった場合はその理由も示します。"
    ]
  },
  {
    "version": "1.60.82",
    "date": "2026-10-11",
    "summary": "",
    "points": [
      "手動でクレジットをすべて入力した動画も、動画別の手動確認に残します。ページを開き直した後も、手動入力した内容を編集・削除できます。"
    ]
  },
  {
    "version": "1.60.81",
    "date": "2026-10-11",
    "summary": "",
    "points": [
      "名前別の手動確認で、名前を出演者またはレーベルとして指定できます。指定した名前は未分類から対応する分析一覧へ移り、保存済みの作曲者・作詞者・編曲者は変更しません。指定済みの名前の一覧から取り消せます。",
      "名前の分類指定は、拡張の再読み込みやバックアップの書き出し・読み込みでも保持します。従来のバックアップも引き続き読み込めます。"
    ]
  },
  {
    "version": "1.60.80",
    "date": "2026-10-11",
    "summary": "",
    "points": [
      "曲名と長さが一致し、参照先のすべての動画で役割が一致する場合に限り、別チャンネルの動画から同じ未分類の名前の役割を補完します。参照先にある他の名前はコピーしません。",
      "クレジットの手動確認を名前別にまとめ、曲数と他の曲での役割を参考表示します。役割を選び、チェックした曲だけに保存できます。役割は自動選択しません。"
    ]
  },
  {
    "version": "1.60.79",
    "date": "2026-10-11",
    "summary": "",
    "points": [
      "「チャンネル名を再取得」を補完の操作欄から「データ修復」へ移しました。空欄の補完ではなく、保存済みのチャンネル名を上書きする操作のためです。実行中も「データ修復」を開いたままにし、停止ボタンを操作できるようにしました。"
    ]
  },
  {
    "version": "1.60.78",
    "date": "2026-10-11",
    "summary": "",
    "points": [
      "「要確認の変更案」を対象にした再点検では、保存済みの変更案がある動画、または点検時に変更案が記録された動画だけを調べます。v1.60.77より前に保留となったすべての動画を読み直すことはなくなります。"
    ]
  },
  {
    "version": "1.60.77",
    "date": "2026-10-11",
    "summary": "",
    "points": [
      "保留分の再点検対象を「要確認の変更案」「クレジットを読み取れなかった動画」「概要欄にクレジットがない動画」の3つに分けました。点検ごとに保留理由を記録し、選んだ対象だけを再点検します。この版より前に点検した動画は、それぞれの保留区分で一度ずつ再点検します。"
    ]
  },
  {
    "version": "1.60.76",
    "date": "2026-10-11",
    "summary": "",
    "points": [
      "以前の再点検で残した変更案があっても、開き直したページでは点検済みと扱わないようにしました。再取得の時期になった動画を読み直し、古くなった変更案を更新します。"
    ]
  },
  {
    "version": "1.60.75",
    "date": "2026-10-11",
    "summary": "",
    "points": [
      "同じ曲の別動画から補完したクレジットに別作品の歌手注記があり、動画自体も曲ではない場合（耐久動画など）は、概要欄由来のクレジットと同様に削除対象にします。従来は注記だけを除き、誤った作曲者を残していました。"
    ]
  },
  {
    "version": "1.60.74",
    "date": "2026-10-10",
    "summary": "",
    "points": [
      "保存済みクレジットの再点検では、対応する曲の区画を確認してから古い値を整え、複数曲の区別が曖昧なクレジットは保留します。作曲・作詞・編曲を併記したラベルもまとめて読み取ります。",
      "誤字の注記を別の担当者として追加しないようにしました。MusicBrainzで同一人物と確認できた日本語の表記揺れは、クレジットに使われた日本語表記を保ってまとめます。",
      "インスト版やオフボーカル版の曲は、MusicBrainzを使った再点検でも保存済みの作詞者を保持します。"
    ]
  },
  {
    "version": "1.60.73",
    "date": "2026-10-10",
    "summary": "",
    "points": [
      "保存済みクレジットの再点検で、読み取った概要欄の参加者（パート別の編曲担当）も保存します。参加者のためだけに履歴全体を読み直す必要がなくなります。作曲者・作詞者・編曲者は引き続き再点検だけでは変更せず、保存した参加者の件数を結果に表示します。"
    ]
  },
  {
    "version": "1.60.72",
    "date": "2026-10-10",
    "summary": "",
    "points": [
      "参加者だけを補完する選択肢を他の補完設定の隣へ移し、表示名を短くしました。詳しい説明は、カーソルを合わせると表示します。"
    ]
  },
  {
    "version": "1.60.71",
    "date": "2026-10-10",
    "summary": "",
    "points": [
      "分析を開くとデータ管理パネルを折りたたみ、検索欄のすぐ下に分析を表示します。分析を閉じるとパネルを元の状態に戻します。最近の処理は件数付きの1行にまとめ、必要なときに展開できます。",
      "クレジットの「出演者」一覧を「アーティスト表記」に変更しました。Topicチャンネルのアーティスト名は、企画名・バンド名・作曲者名の場合もあり、声優が併記されたキャラクター名も含むためです。"
    ]
  },
  {
    "version": "1.60.70",
    "date": "2026-10-10",
    "summary": "",
    "points": [
      "未分類のクレジット一覧を分割しました。チャンネルのアーティスト名と声優が併記されたキャラクター名は新しい「出演者」一覧へ、レーベルやサウンドチーム名は「レーベル」一覧へ移し、「未分類」には役割が不明な名前だけを残します。",
      "外部DB補完で不足する役割が見つからず検索を完了した動画は、その結果をルールの版と保存値とともに記録します。ルールか保存済みクレジットが変わるまで、対象件数・所要時間の見積り・実行件数の上限から除きます。確認済みとは表示せず、エラーや一部だけの結果は記録しません。"
    ]
  },
  {
    "version": "1.60.69",
    "date": "2026-10-10",
    "summary": "",
    "points": [
      "「Drums arrange: Kenbo」「Strings Arrangement」「ピアノ編曲」などのパート別編曲を、作曲・作詞・編曲や未分類とは別に、役割付きの参加者として保存します。「履歴 → 分析 → クレジット」に役割欄付きの「参加者」一覧を追加し、履歴検索でも参加者名を検索できます。",
      "既存の動画に補完するには「参加者のみ」を選び、概要欄からのクレジット補完を実行します。作曲者・作詞者・編曲者の値は変更しません。"
    ]
  },
  {
    "version": "1.60.68",
    "date": "2026-10-10",
    "summary": "",
    "points": [
      "「Strings Arrangement:」「Drums arrange:」などのパート別編曲を、曲全体の編曲者として扱わないようにしました。「ピアノ編曲」と同じ扱いです。読取機能の版が変わるため、すべての動画が再点検の対象に戻ります。"
    ]
  },
  {
    "version": "1.60.67",
    "date": "2026-10-10",
    "summary": "",
    "points": [
      "目視確認が必要な再点検の変更案を減らしました。無関係な複数の日本語名に併記されるローマ字名（異なる作曲者に併記されるDiggy-MO'など）は、その日本語名の読みとは考えられないため、追加案を一括採用できます。概要欄でプロデューサー・レーベル・出版社・曲名としてだけ記載される名前の削除案も一括採用できます。",
      "曲以外の動画のクレジットに「様」などの敬称だけが付いている場合（カバー元の表記など）は、クレジット全体を削除せず敬称だけを除きます。",
      "再点検の対象に「保留・要確認のみ」を追加しました。点検のたびに保留の役割や要確認の変更案が残ったかを記録します。この版より前に点検した動画は、再点検するまで対象に含めます。"
    ]
  },
  {
    "version": "1.60.66",
    "date": "2026-10-10",
    "summary": "",
    "points": [
      "保存済みの日本語名をTopicの概要欄のローマ字表記へ置き換える変更案（宮崎誠からMakoto Miyazakiなど）を出さなくなりました。同じクレジットの表記違いとして日本語名を残し、人物の追加・削除の変更案は従来どおり表示します。以前のルールで保存された変更案は、次の再点検で作り直します。"
    ]
  },
  {
    "version": "1.60.65",
    "date": "2026-10-10",
    "summary": "",
    "points": [
      "再点検の変更案のカードに、区切り文字だけの変更・名前の追加や削除・余分な文字の除去・日本語の読みへの変更・表記変更・役割の消去など、何が変わるかを表示します。従来は区切り文字だけの変更で、同じに見える値が2つ並んでいました。"
    ]
  },
  {
    "version": "1.60.64",
    "date": "2026-10-10",
    "summary": "",
    "points": [
      "再点検の完了メッセージを表示したままにします。進捗更新のたびに表示が消え、夜間に完了した処理が途中停止したように見える問題を修正しました。一部の動画を取得できなかった場合の注記も含め、完了を明示します。"
    ]
  },
  {
    "version": "1.60.63",
    "date": "2026-10-10",
    "summary": "",
    "points": [
      "古い提案ルールで作成・保存した再点検の変更案は表示せず破棄し、対象の動画を次回の再点検へ戻します。現在のルールで変更案を作り直します。"
    ]
  },
  {
    "version": "1.60.62",
    "date": "2026-10-10",
    "summary": "",
    "points": [
      "曲ではない動画の判定を絞り込みました。BGMの出典を示すラベルだけを判定に使い、「Event Menu BGM」などの語句やフリーBGMの案内は使いません。サウンドトラックの投稿や「曲名」行に記載された曲は残し、タイトル中に引用されたアニメ・ゲーム名を曲名と扱わず、名前は単語全体で照合します。別の歌手表記が続く名前は除きつつ、その曲の作曲者は残します。概要欄に敬称があるだけでは変更案を出しません。"
    ]
  },
  {
    "version": "1.60.61",
    "date": "2026-10-10",
    "summary": "",
    "points": [
      "曲ではない動画に概要欄から付いたクレジットを、1件ずつ確認して削除できます。削除後の自動再補完を防ぎ、取り消しにも対応します。"
    ]
  },
  {
    "version": "1.60.60",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "未採用の再点検の変更案をページの再読み込み後も保持します。一括採用できるもの・目視確認が必要なもの・採用済みのものを分け、件数とレポートの分類を正確に表示します。"
    ]
  },
  {
    "version": "1.60.59",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "保存済みクレジットの敬称や末尾の歌唱注記を、1件ずつ確認して除去できます。所属表記と確定済みの値は保持します。MusicBrainzへの問い合わせは1.1秒間隔とし、一時的な失敗は処理待ちの列で再試行します。失敗の詳細も書き出せます。"
    ]
  },
  {
    "version": "1.60.58",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "現在の再点検の変更案と一括採用できるかどうかを書き出せます。MusicBrainzによる読みや確定済みの値の修正も含みます。カンマ区切りを整える変更案は一括採用でき、担当者の順序・括弧内の区切り・確定済みの値は保持します。"
    ]
  },
  {
    "version": "1.60.57",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "MusicBrainzの完全一致のアーティスト名検索で同じ読みと確認できた場合、同じクレジット内のローマ字名と日本語名をまとめます。日本語表示でMusicBrainzを使う再点検では、確定済みの値も含めて両表記が混在するクレジットを再点検します。他の再点検結果はリセットしません。"
    ]
  },
  {
    "version": "1.60.56",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "ローマ字名と日本語名が併記されている場合、その名前の追加・削除を一括採用しないようにしました。「Eiko Shimamiya」と日本語表記のように、概要欄が同じ人物を2回記載する場合があるため、1件ずつ確認して採用します。"
    ]
  },
  {
    "version": "1.60.55",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "ローマ字名を日本語表記に統一するのは、ブラウザの言語が日本語の場合だけにしました。他の言語ではクレジットの表記を保ち、MusicBrainzに別の文字種の名前があっても報告だけにします。"
    ]
  },
  {
    "version": "1.60.54",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "一括採用の確認文を修正しました。ローマ字名の日本語への統一に加え、概要欄と一致する確定済みの値は、値を変えずに出所だけを再点検へ戻すことを説明します。"
    ]
  },
  {
    "version": "1.60.53",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "MusicBrainzを使う再点検では、前回MusicBrainzを使わず点検した動画をすべて再点検します。まず概要欄だけで短時間に点検し、その後MusicBrainzを使って点検できます。"
    ]
  },
  {
    "version": "1.60.52",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "以前の再点検結果を保持するようにしました。全動画を未点検に戻すのではなく、確定済みの値がある動画だけを、出所を再点検へ変更するためにもう一度点検します。"
    ]
  },
  {
    "version": "1.60.51",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "再点検から採用したクレジットの出所を、手動ではなく「再点検」のまま保持します。後の再点検でも修正できるようにし、本人が入力した値だけを手動入力として保護します。",
      "動画の概要欄と完全一致する確定済みの値（以前の再点検で採用したものなど）も一覧に表示し、「変更案をすべて採用」で値を変えずに出所を再点検へ戻せます。この操作は取り消せます。"
    ]
  },
  {
    "version": "1.60.50",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "未点検の動画がなくなるまで、指定件数ごとの再点検を続けます（「未点検がなくなるまで続行」は初期状態でオン）。停止ボタンを押す、YouTube側の確認画面などで止まる、またはチェックを外すと終了します。"
    ]
  },
  {
    "version": "1.60.49",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "クレジットのランキングでは、大文字・小文字、全角・半角、空白だけが異なる名前（MitsukiyoとMITSUKIYOなど）を同じ人物として数え、最も多く使われる表記で表示します。保存済みのクレジットは変更しません。"
    ]
  },
  {
    "version": "1.60.48",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "「Saitō, Shin'ya」など、長音記号付きのローマ字で書かれたMusicBrainzの読みとも名前を照合できるようにしました。"
    ]
  },
  {
    "version": "1.60.47",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "MusicBrainzを使う再点検で、確定済み（手動）のクレジットも変更できるようにしました。ただし、MusicBrainzで読みが同じと確認できたローマ字名から日本語名への変更だけです。変更案を一覧で確認し、「変更案をすべて採用」で確定できます。「採用をすべて元に戻す」で取り消せます。"
    ]
  },
  {
    "version": "1.60.46",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "「MusicBrainzも照合する」を選ぶと、MusicBrainzのアーティストの並べ替え用の読みと一致するローマ字名に、日本語表記を提案します。日本語名をローマ字にするだけの概要欄由来の変更案は出しません。別名は照合に使わず、同じ人物の別名でも報告だけにして統合しません。"
    ]
  },
  {
    "version": "1.60.45",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "「変更案をすべて採用」の対象を、担当者が追加・削除される変更案に限定しました。綴り・大文字小文字・文字種の変更や、保存済みクレジットと共通の名前がない置換は、引き続き1件ずつ採用できます。"
    ]
  },
  {
    "version": "1.60.44",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "クレジット補完で、全動画がMusicBrainzの再検索待ちになっているチャンネルは、処理対象として表示せず飛ばします。件数を制限した実行では、結果が得られる可能性のある動画を優先します。照合結果自体は変わりません。"
    ]
  },
  {
    "version": "1.60.43",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "標準の表示言語を英語にしました。日本語・英語以外に設定されたブラウザでは、日本語ではなく英語で表示します。日本語のブラウザでの表示は変わりません。"
    ]
  },
  {
    "version": "1.60.42",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "クレジットには作品で使われた名前を残します。MusicBrainzに同じ人物の本名・別の文字種・別名があるだけの場合は、変更案にせず表記違いとして報告します。一致したものは一致と表示し、担当者が追加される場合だけ変更案にします。",
      "保留中の役割の名前が自動生成の概要欄の行にある場合は、その旨を表示します。その行だけでは役割を確定できないことも説明します。"
    ]
  },
  {
    "version": "1.60.41",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "「点検済みも再点検」をボタンからチェックボックスに変更し、選択状態を見えるようにしました。設定は次の実行から適用されることを説明し、再点検のチェックボックスを通常の大きさに整えました。"
    ]
  },
  {
    "version": "1.60.40",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "再点検で保留になった役割を、必要に応じてMusicBrainzでも照合できます（初期状態はオフ）。曲名とアーティストが厳密に一致したものだけを変更案にし、一括ではなく1件ずつ確認して採用します。"
    ]
  },
  {
    "version": "1.60.39",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "「Double Bass」「Mixing Engineer」など、複数の単語からなる役割を含む一覧を読み取れるようにしました。同じ行の作曲者が再点検の変更案から抜け落ちる問題を修正しました。"
    ]
  },
  {
    "version": "1.60.38",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "クレジットの再点検済み状態を記録します。ページを再読み込みしても、クレジットの変更や概要欄の読取機能の更新までは点検済みのままです。「点検済みも再点検」を選ぶと、従来どおりすべてを対象にできます。"
    ]
  },
  {
    "version": "1.60.37",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "採用できる変更案が残っていないときは「変更案をすべて採用」を押せないようにしました。結果が0件の点検後も、前の一括採用の取り消しは使えます。"
    ]
  },
  {
    "version": "1.60.36",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "クレジット変更案の一括採用を取り消す前に、確認を表示するようにしました。"
    ]
  },
  {
    "version": "1.60.35",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "古い読取機能がクレジット欄に保存したRemix自体の曲名を、不正な値として扱います。「不正なクレジット値を修復」で確認してから消去できます。"
    ]
  },
  {
    "version": "1.60.34",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "クレジット再点検の変更案をまとめて採用し、まとめて元に戻せるようにしました。役割ごとに保存値を確認し、手動入力値は変更しません。その役割の候補が再点検由来の1件だけの場合に採用します。"
    ]
  },
  {
    "version": "1.60.33",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "レーベル・出版社名のASOBINOTESとBandai Namco Music Live, Inc.を、作曲者や作詞者として扱わないようにしました。"
    ]
  },
  {
    "version": "1.60.32",
    "date": "2026-10-09",
    "summary": "",
    "points": [
      "クレジットの再点検結果を、ダウンロード内のyoutube-watched-hider-reportsフォルダにJSONファイルとして保存できます。",
      "レーベル名のMOTTO MUSICを、作曲者や作詞者として扱わないようにしました。"
    ]
  },
  {
    "version": "1.60.31",
    "date": "2026-10-08",
    "summary": "",
    "points": [
      "担当者一覧の違いが区切り前後の空白・カンマの種類・並び順だけなら、再点検の変更案を出さないようにしました。名前の中の意味のある違いは残し、実際の担当者の追加・削除は引き続き表示します。"
    ]
  },
  {
    "version": "1.60.30",
    "date": "2026-10-08",
    "summary": "",
    "points": [
      "Remixの作曲・作詞を原曲のクレジットから補い、装飾付きの役割一覧や正確に対応する曲名の表記違いを読み取ります。案内文やハッシュタグを曲の区切りと誤認せず、原曲の編曲者は引き継ぎません。"
    ]
  },
  {
    "version": "1.60.29",
    "date": "2026-10-08",
    "summary": "",
    "points": [
      "クレジットの再点検結果をJSON形式でコピーできます。問題の確認に使えるよう、役割ごとの根拠・保留理由・取得失敗の情報を含めます。"
    ]
  },
  {
    "version": "1.60.28",
    "date": "2026-10-08",
    "summary": "",
    "points": [
      "クレジットの再点検で、保留理由を役割ごとに表示し、取得失敗の理由も区別して表示します。変更案がある役割は保留一覧に含めません。"
    ]
  },
  {
    "version": "1.60.27",
    "date": "2026-10-08",
    "summary": "",
    "points": [
      "カンマ区切りのクレジットラベルで役割が抜ける問題を修正し、補完・再点検で複数行の共同担当者を保持するようにしました。曲や版の区切りは維持し、Remixだけの担当者を編曲者に含めません。"
    ]
  },
  {
    "version": "1.60.26",
    "date": "2026-10-08",
    "summary": "保存済みクレジットを再点検する共通機能に変更しました。 特定の動画の修正表を廃止し、どの利用者の履歴でも現在の概要欄から変更案を生成します。「データ管理・一括処理 → データ修復 → 保存済みクレジットを再点検」でRemix系・履歴全体と1回の件数を選べます。",
    "points": [
      "点検では保存値を変更せず、現在値・変更案・根拠行を表示します。手動確定値は保護し、採用時にも現在値を照合します。",
      "複数曲や原曲・Remixの区別が不明なクレジットは保留します。通常の概要欄補完にも同じ混在防止を適用します。",
      "中止と同ページ内の続行・取り消しに対応します。ページ再読み込みで点検進捗と取り消し情報はリセットされます。概要欄だけでは判断できない値は変更しません。"
    ]
  },
  {
    "version": "1.60.25",
    "date": "2026-10-07",
    "summary": "拡張内で、確認済みのRemixクレジットの誤登録を修正できます。 履歴の「データ管理・一括処理 → データ修復 → 確認済みの誤登録を修正」から、現在値・修正候補・確認元を見て1項目ずつ採用します。ファイルのインポートは不要です。",
    "points": [
      "初回の修正定義は4動画・6項目。動画IDと既知の誤った値が一致する場合だけ対象とし、手動確定値や調査中の曲は変更しません。",
      "保存直前にも現在値を照合し、別の操作で変更された値は上書きしません。履歴ページを再読み込みするまでは取り消せます。",
      "確認済みの修正定義は今後の更新で追加できます。Remix担当者を編曲者と推測する一括修正は行いません。"
    ]
  },
  {
    "version": "1.60.24",
    "date": "2026-10-07",
    "summary": "外部DBで不足する役割を追加検索し、候補が出ない理由を表示します。",
    "points": [
      "最初の曲情報に作曲者などがあっても、不足する作曲者・作詞者を最大3件の一致する音源情報から探します。見つかった追加候補は手動確認とし、既存の値を上書きせず、別音源の編曲者は転用しません。",
      "候補の出典欄に役割ごとの音源情報を表示します。",
      "結果に「曲なし」「クレジットなし」「再検索待ち」「候補条件に合わず」「取得エラー」の件数を表示します。"
    ]
  },
  {
    "version": "1.60.23",
    "date": "2026-10-07",
    "summary": "概要欄の装飾付きクレジットを読み取れるようにしました。 「・作曲：名前」「【作詞】：名前」「[Composer]: 名前」に対応します。",
    "points": [
      "作詞・作曲などの明示された役割だけを抽出し、Music・Writer などの曖昧な表記からは推測しません。",
      "同じ行の括弧付き Vocal などを、人名へ混ぜないようにしました。"
    ]
  },
  {
    "version": "1.60.22",
    "date": "2026-10-07",
    "summary": "公式チャンネル名を使った外部DB検索の取りこぼしを改善しました。 元の名前で一致する曲が見つからない場合に限り、末尾の「Official」「YouTube Channel」「公式チャンネル」などを除いた名前でも照合します。",
    "points": [
      "名前を整えて見つかったクレジットは手動確認の候補とし、自動では選択しません。",
      "元の名前で一致する曲が見つかった場合は、検索語を変更しません。",
      "追加照合は1回に制限し、所要時間の見積りにも反映しています。"
    ]
  },
  {
    "version": "1.60.21",
    "date": "2026-10-07",
    "summary": "外部DBの最初の録音にクレジットがない場合、同じ曲の別録音も確認するようにしました。 曲名・アーティスト・版表記が一致する録音を、最初の1件を含めて最大3件まで確認します。追加で見つかった作曲・作詞は手動確認の候補とし、別録音の編曲者は転記しません。",
    "points": [
      "最初の録音で情報が得られた場合は、追加の照合を行いません。",
      "確認画面の所要時間と通信回数の見積りにも追加照合を反映しました。",
      "再照合の待機期間と、確認済みの値を上書きしない動作は維持しています。"
    ]
  },
  {
    "version": "1.60.20",
    "date": "2026-10-07",
    "summary": "クレジット補完で曲名と複合クレジット表記を正しく読み取るようにしました。 括弧で囲まれた曲名を空にしてしまう問題と、複数の括弧や参加アーティストの表記を除く際に曲名を壊す問題を修正しました。概要欄の「作詞・作曲」「作詞・作曲・編曲」「Music & Lyrics」なども、明記された役割ごとに読み取ります。",
    "points": [
      "ライブ・カバー等の手動確認、URL等の誤登録防止、再照合の待機期間は維持しています。",
      "「Music:」単独や役割が明記されていない人名の並びからは、担当を推測しません。"
    ]
  },
  {
    "version": "1.60.19",
    "date": "2026-10-04",
    "summary": "履歴読込の失敗表示と応答順を修正 — 履歴を読み込めない場合は「履歴なし」と区別し、開き直す案内を表示します。検索中も失敗の案内を維持し、古い読込応答が新しい結果を上書きしないようにしました。",
    "points": []
  },
  {
    "version": "1.60.18",
    "date": "2026-10-04",
    "summary": "キーボード操作中の履歴削除ボタンを修正 — ポップアップの履歴をTabキーで操作する際にも削除ボタンを表示し、フォーカスした操作が見えるようにしました。",
    "points": []
  },
  {
    "version": "1.60.17",
    "date": "2026-10-04",
    "summary": "履歴削除の失敗通知を修正 — ポップアップからの削除に失敗した場合や拡張への通信ができない場合、履歴の表示を保持して再試行の案内を表示します。",
    "points": []
  },
  {
    "version": "1.60.16",
    "date": "2026-10-04",
    "summary": "履歴削除後の空の日付見出しを修正 — ポップアップである日付の最後の動画を削除したとき、動画のない見出しだけが残らないようにしました。続きの履歴を表示する際の日付見出しも維持します。",
    "points": []
  },
  {
    "version": "1.60.15",
    "date": "2026-10-04",
    "summary": "削除待ち中に履歴を描き直した場合の表示を修正 — 動画の削除完了を待つ間に検索結果や履歴を描き直すと、削除済み動画が画面に残る問題を修正しました。現在表示中の同じ動画の行を削除します。",
    "points": []
  },
  {
    "version": "1.60.14",
    "date": "2026-10-04",
    "summary": "履歴を削除した後の追加表示を修正 — ポップアップで表示済みの動画を削除した後、続きの履歴を表示すると動画が抜ける問題を修正しました。検索中の履歴や、複数の削除が続いた場合も追加表示位置を維持します。",
    "points": []
  },
  {
    "version": "1.60.13",
    "date": "2026-10-03",
    "summary": "設定の反映に失敗したときの扱いを修正 — 設定を保存したあとの読取や、開いているYouTubeタブの取得に失敗した場合、不完全な設定をページへ通知しないようにしました。保存自体の失敗とは区別し、保存済みの設定を適用するにはページを再読み込みするよう案内します。",
    "points": []
  },
  {
    "version": "1.60.12",
    "date": "2026-10-03",
    "summary": "復元ファイルを選び直したときの確認画面を修正 — 新しいバックアップを選ぶと、前のファイルの差分と復元ボタンをすぐに閉じるようにしました。読取中や差分の計算中に古い確認内容で復元できないようにし、読取失敗・中断時も前のファイルを復元対象として残しません。新しいファイルの差分を確認してから復元できます。",
    "points": []
  },
  {
    "version": "1.60.11",
    "date": "2026-10-03",
    "summary": "更新履歴画面の表示を修正 — 新しい改善を入れたあとも更新履歴の先頭が v1.58.0 のままになっていた問題を直しました。更新履歴画面にも v1.59.0 以降の機能と修正内容を表示します。日付は通常の形式で表示し、採番の開発メモは画面に出しません。",
    "points": []
  },
  {
    "version": "1.60.10",
    "date": "2026-10-03",
    "summary": "履歴削除後の空の日付見出し — 削除が成功した後に動画のない日付見出しが残る問題を修正しました。Undo待ちの行を含むグループを保持し、描画済みページ数を戻さずに100件・200件の境界で次の日付見出しを正しく表示します。",
    "points": []
  },
  {
    "version": "1.60.9",
    "date": "2026-10-03",
    "summary": "履歴削除の同期送信例外 — 削除要求の送信で同期例外が起きた場合も履歴を復元して失敗を通知し、延期した再取得を再開するようにしました。ほかの削除待ちや検索・並べ替え変更後の表示を保持します。",
    "points": []
  },
  {
    "version": "1.60.8",
    "date": "2026-10-03",
    "summary": "履歴取得失敗後の表示状態 — 履歴再取得が失敗した際に、旧履歴・並べ替えキャッシュ・描画位置・件数を残さないようにしました。エラー表示後のスクロールや検索で古い行が再び表示される問題を修正しました。",
    "points": []
  },
  {
    "version": "1.60.7",
    "date": "2026-10-03",
    "summary": "履歴の再取得と削除・Undoの競合 — 削除猶予中や削除応答待ちの履歴再取得を、削除結果の確定後まで延期するようにしました。削除・Undo後の状態を古い取得結果で上書きしないようにし、取得応答の順序とタイムアウトも確認しました。",
    "points": []
  },
  {
    "version": "1.60.6",
    "date": "2026-10-03",
    "summary": "チャンネル補完後のページング — チャンネル情報の補完によって表示対象から外れた履歴の分だけ、描画位置を調整するようにしました。後続ページでの履歴の欠落を防ぎます。",
    "points": []
  },
  {
    "version": "1.60.5",
    "date": "2026-10-03",
    "summary": "複数削除の失敗復元順序 — 複数の削除結果が逆順に返った場合でも、削除に失敗した履歴を元の順序へ戻すようにしました。検索・並べ替え変更後の復元も確認しました。",
    "points": []
  },
  {
    "version": "1.60.4",
    "date": "2026-10-03",
    "summary": "最後の表示行をUndoした際のページ位置 — 最後に描画した履歴を削除してからUndoした際、描画件数が復元されず後続の履歴表示がずれる問題を修正しました。",
    "points": []
  },
  {
    "version": "1.60.3",
    "date": "2026-10-03",
    "summary": "履歴検索と並べ替えの効率化 — 検索入力ごとに同じ履歴全件を並べ替え直さず、順序を再利用するようにしました。初回の絞り込みでは一致した履歴だけを並べ替え、削除・Undo・メタデータ更新でキャッシュを無効化します。",
    "points": []
  },
  {
    "version": "1.60.2",
    "date": "2026-10-03",
    "summary": "ページ処理の重複作業削減 — 同じページ内カードの走査結果を複数の非表示判定で共有し、非表示タブでは推薦表示の定期確認を停止して、表示を戻した際に再開するようにしました。",
    "points": []
  },
  {
    "version": "1.60.1",
    "date": "2026-10-03",
    "summary": "新しい状態メッセージの表示時間 — 前の状態メッセージのタイマーが、後から表示したメッセージを早く消してしまう問題を修正しました。新しい通知ごとに表示時間を確保します。",
    "points": []
  },
  {
    "version": "1.60.0",
    "date": "2026-10-03",
    "summary": "設定グループの折り畳み — 設定を表示・ページ別非表示・記録・バックアップ・同期・データ削除のグループに分け、必要な項目を開いて操作できるようにしました。操作領域とフォーカス表示、狭い表示幅・拡大時の配置を整え、キャッシュの状態を「このツールについて」へ移しました。",
    "points": []
  },
  {
    "version": "1.59.0",
    "date": "2026-10-03",
    "summary": "再生リストの再確認操作 — 現在開いている再生リスト一覧を、キャッシュの期限を待たずに再確認するボタンを追加しました。ページとアカウントごとに再確認し、共有キャッシュ全体は削除しません。日本語・英語の案内を追加しました。",
    "points": []
  },
  {
    "version": "1.58.0",
    "date": "2026-10-01",
    "summary": "見終えた再生リストを、再生リスト一覧で隠せるようになりました。",
    "points": [
      "「見終えた再生リストを隠す（試験中）」を追加しました。最初はオフです。オンにすると、再生できる動画がすべて視聴済みの再生リストを隠します。半透明表示を選んでいる場合は薄く表示します。",
      "削除済み・非公開の動画は判定から除きます。「後で見る」「高く評価した動画」とミックスは対象外です。再生できる動画がないリストや、確認できないリストも隠しません。",
      "確認は最大300本・3ページまでです（ほかの人が作った再生リストと自動の「ハイライト」は、続きのページがないもの＝おおむね100本までが対象です）。結果は本数が変わったとき、または7日後に更新するため、視聴・未視聴の変更がすぐには反映されない場合があります。",
      "既存の「プレイリストのカード」で一律に隠す設定を優先します。"
    ]
  },
  {
    "version": "1.57.0",
    "date": "2026-10-01",
    "summary": "チャンネルページで動画を隠すかどうかと、検索フィルターを表示するかどうかを選べるようにしました。ポップアップの「ページ別の非表示」に「各チャンネルページで隠す」を追加しました。オフにすると、各チャンネルのトップや動画・ショート・ライブなどのタブで、視聴済み・ショート・映画や番組を隠さなくなります。視聴記録は続けます。",
    "points": [
      "「表示」に「視聴済みを半透明で表示する」を追加しました。オンにすると視聴済み動画を消さずに薄く表示し、マウスを乗せると元の濃さに戻ります。最初はオフで、ページ別に非表示をオフにしたページでは薄くなりません。ショートや映画・番組を隠す設定はそのまま使えます。",
      "プレイリストやミックスのカードが、先頭の動画を視聴しただけで消えたり薄くなったりする問題を直しました。",
      "「ページ別の非表示」に「プレイリストのページで隠す」を追加しました。最初はオンで、オフにするとプレイリストのページに並ぶ視聴済み動画を隠さず、薄くもしません。「未再生をキューに追加」「未再生を後で見る」の対象は変わりません。",
      "「プレイリストのカード」で「隠さない」「隠す」を選べるようにしました。最初は「隠さない」です。「隠す」を選ぶと、ホーム・検索結果・関連動画・登録チャンネル・各チャンネルページ・再生リスト一覧から、隠す場所を選べます。最初にチェックが入るのはホーム・検索結果・関連動画です。視聴状態やページ別のスイッチとは別に適用され、半透明表示をオンにしている場合は薄く表示します。選んでいない場所では隠したり薄くしたりしません。設定は開いているタブにも再読み込みなしで反映されます。プレイリストのページに並ぶ動画や、一括追加ボタンの対象は変わりません。",
      "「登録チャンネルで隠す」は、これまでどおり登録チャンネルの新着一覧だけが対象です。個別のチャンネルページは、新しい設定で切り替えられます。",
      "「映画・番組を隠す」の下に「検索フィルターを表示する」を追加しました。オフにすると公式優先検索フィルターのパネルも畳んだボタンも消え、フィルターによる絞り込みも止まります。開いているタブにも再読み込みなしで反映され、オンに戻すと保存済みの条件を使えます。",
      "公式優先検索フィルターは、使い勝手をまだ調整している機能なので「試験中」と表示するようにしました。要らなければ上の設定でオフにできます。",
      "どちらも最初はオンです。設定を変えなければ、これまでと同じように使えます。",
      "実機確認: Chrome で、チャンネルの動画タブが「各チャンネルページで隠す」のオフで視聴済みを表示し、オンで隠すこと、検索画面のパネルが「検索フィルターを表示する」のオフで消え、オンにすると再読み込みなしで戻ることを確認しました。半透明表示で視聴済みのカードが薄く表示されること、再生リスト一覧のカードが先頭の動画で隠れも薄くもならないこと、「高く評価した動画」のページで視聴済みが隠れること、「プレイリストのカード」を「隠す」にすると検索結果と再生リスト一覧のプレイリストのカードが隠れ、普通の動画には影響しないことも確認しました。"
    ]
  },
  {
    "version": "1.56.1",
    "date": "2026-09-29",
    "summary": "プレイリストの「未再生をキューに追加」で、押した曲でなく再生中の曲ばかりがキューに入るのを直しました。ミニプレーヤーで曲を流したまま押すと、16曲ぶん押しても全部が再生中の1曲になっていました。YouTube は閉じたメニューを見えないまま画面の裏に残しておくことがあり、拡張がその古いメニュー（再生中の曲のもの）の「キューに追加」を先に見つけて押していたためです。いま画面に出ているメニューの項目だけを押すように変えました。「後で見る」の一括追加と、関連動画の一括追加で最初に今の動画を入れる処理も同じ探し方だったので、あわせて直しています。",
    "points": [
      "実機確認: 一括でキューに入れたあと、キューに21曲が別々の曲として並ぶことを確認しました。"
    ]
  },
  {
    "version": "1.56.0",
    "date": "2026-09-27",
    "summary": "プレイリストのページに「未再生をキューに追加」「未再生を後で見る」ボタンを付けました。サントラやアルバムを何曲かつまんで聞いたあと、まだ聞いていない曲だけを続けて聞きたいときに使えます。一覧の上に2つのボタンが出て、かっこ内の数字が対象の件数です。",
    "points": [
      "対象は今読み込まれている行だけです。YouTube はプレイリストを100件ずつ読み込むので、それより多いときは下へスクロールして続きを出してから押してください。",
      "「未再生」は、この拡張に再生の記録がなく、サムネイルの進捗バーも閾値に届いていない動画です。記録があるか確かめられなかった動画は未再生に数えません。",
      "「後で見る」のページでは「未再生を後で見る」は0件になります。あわせて、一括で「後で見る」に追加する処理が、メニューの「[後で見る]から削除」を押さないようにしました。"
    ]
  },
  {
    "version": "1.55.0",
    "date": "2026-09-27",
    "summary": "履歴画面・分析画面・使い方のページも英語で出るようにしました。v1.54.0 ではポップアップと YouTube 上の表示だけが英語に対応していて、履歴画面は日本語のままでした。Chrome の表示言語が英語なら、履歴一覧・「後で見る」の整理・データ管理・クレジット補完と確認・分析タブ（おすすめ用プロンプトを含む）・使い方のページが英語で出ます。日本語の表示は変わりません。",
    "points": [
      "更新履歴の本文は日本語のままです。英語表示のときは、その旨を1行添えます。",
      "概要欄から作曲・作詞・編曲を読み取る処理は、日本語の表記を探す仕組みなので変えていません。",
      "実機確認: 英語設定の Chromium で、履歴画面・分析タブ・ポップアップ・使い方のページに日本語が残っていないことを確認しました（視聴履歴が空の状態）。"
    ]
  },
  {
    "version": "1.54.0",
    "date": "2026-09-27",
    "summary": "「何％見たら視聴済みにするか」を設定できるようにし、ページごとに隠す／隠さないを切り替えられるようにしました。これまでは進捗バーが95％以上の動画を一律に隠していました。ポップアップの「設定・データ管理」に、閾値（1〜100％・既定95％）と、ホーム・登録チャンネル・検索結果・関連動画ごとの切替が出ます。既定のままなら、これまでと同じように隠れます。",
    "points": [
      "「隠さない」にしたページでも視聴記録は続けます。隠すかどうかだけが変わります。",
      "進捗バーが閾値に届いていない動画は、「途中から再生」の印が出ていても隠さなくなりました。閾値を下げても上げても設定どおりに判定するためです。進捗バーが無く印だけの動画は、これまでどおり視聴済みとして扱います。",
      "英語でも使えるようになりました。Chrome の表示言語が英語なら、ポップアップ・YouTube 上の通知や進捗表示・公式検索フィルター・拡張の説明文が英語で出ます。日本語の表示は変わりません。履歴画面はまだ日本語のままです。",
      "実機確認: 検索結果で視聴済みが隠れること、ポップアップに新しい設定が出ることを確認しました。"
    ]
  },
  {
    "version": "1.53.8",
    "date": "2026-09-20",
    "summary": "ポップアップの「バックアップを保存」ボタンを外し、バックアップの入口を「今すぐバックアップ」1つにまとめました。2つのボタンは押すと同じ中身のファイルを保存していて、違いはファイル名と、ポップアップの「最終◯月◯日」の表示が更新されるかどうかだけでした。同じことをする入口が並んでいるとどちらを押せばよいか分からないので、最終バックアップの日時まで記録する「今すぐバックアップ」に寄せています。",
    "points": [
      "できなくなることはありません。手元にファイルを残したいときは「今すぐバックアップ」を押してください。同じ日に何度押しても前のファイルは消えません。",
      "「バックアップを復元」は変えていません。これまでに「バックアップを保存」で作ったファイルもそのまま読み込めます。"
    ]
  },
  {
    "version": "1.53.7",
    "date": "2026-09-20",
    "summary": "バックアップの保存先を、ダウンロードフォルダ直下から youtube-watched-hider-backup フォルダへまとめました。これまでは毎日のバックアップがダウンロードフォルダへ直接たまり、ほかのダウンロードに紛れていました。自動バックアップ・「今すぐバックアップ」・「バックアップを保存」・データを消す前に自動で取る控えの4種類とも、このフォルダの中へ保存します。フォルダは最初の保存のときに自動で作られます。",
    "points": [
      "保存の仕方そのものは変えていません。自動バックアップはこれまでどおり1日1ファイル（同じ日は上書き）、「今すぐバックアップ」は時刻まで入れた名前で別ファイルとして残ります。ファイル名と中身は同じで、古いファイルを自動で消す仕組みも入れていません。",
      "すでにダウンロードフォルダにあるファイルは移動しません。これまでの分をまとめたいときは、手で新しいフォルダへ移してください。"
    ]
  },
  {
    "version": "1.53.6",
    "date": "2026-09-13",
    "summary": "クレジット補完の画面で、チャンネルのタブ一覧をマウスホイールで横に送れるようにしました。タブが画面幅に収まらないとき、これまでは下のスクロールバーをつかんで動かすしかありませんでした。タブの上にカーソルを置いてホイールを回すと横に動きます。端まで行ったときや、タブ以外の場所で回したときは、これまでどおり表や画面がスクロールします。",
    "points": [
      "分析画面の表の見出し「再生」を「本数」に直しました。数えているのは動画の本数で、同じ動画を何回見ても1本です。「N人 / M再生」の表示も「M本」にしています。数え方そのものは変えていません。"
    ]
  },
  {
    "version": "1.53.5",
    "date": "2026-09-09",
    "summary": "「キューに追加」「後で見る」の件数が、タイトルに LIVE やライブと入っている動画をまるごと数え落としていたのを直しました。関連動画に19本並んでいるのにボタンが「(0)」になり、押しても何も追加されない状態です。ライブ配信を対象から外す処理が、配信中の印だけでなくサムネイルの説明文まで見ていたことが原因でした。この説明文には動画のタイトルがそのまま入るため、「Wake Up, Girls！ FINAL LIVE 想い出のパレード」のような通常の動画が19本ともライブ配信と判定されていました。配信中の印だけを見るように変えています。",
    "points": [
      "チャンネルの動画一覧でも同じ数え落としが起きていました。判定を1か所にまとめたので、関連動画とチャンネル一覧の両方が同時に直ります。",
      "本物のライブ配信はこれまでどおり対象外です。新旧どちらの画面デザインの印も引き続き見ており、印の説明文も読みます。",
      "実機確認: 関連動画で「提供: Wake Up, Girls! - Topic」を選び、タイトルに FINAL LIVE が並ぶ状態で「キューに追加 (19)」「後で見る (19)」と、表示中の本数どおりに数えることを確認しました。本物のライブ配信が件数に入らないことは未確認です（配信中の動画が並ぶ画面に当たっていません）。"
    ]
  },
  {
    "version": "1.53.4",
    "date": "2026-09-06",
    "summary": "高評価の画面で、日本語のアカウント名が記号の羅列になっていたのを直しました。@%E3%81%AB%E... のような表示になっていた箇所が、@にほんご-abc のように読める形で出ます。アカウント名がASCII以外の方に起きていました。アカウントが変わったときの確認画面でも同じように読めるようにしています。",
    "points": [
      "保存しているデータは変えていません。表示のときだけ元に戻しています。保存値を書き換えると、保存済みの値と新しく読んだ値が別物に見えて、「アカウントが変更されています」の確認が出なくてよい場面で出てしまうためです。",
      "実機確認: 高評価同期の3項目（対象タブの固定・アカウント切替・元タブを閉じたとき）を実機で確認しました。元タブを閉じたときは保存を中止し、別のタブへ勝手につなぎ直さないことを画面のメッセージで確認しています。"
    ]
  },
  {
    "version": "1.53.3",
    "date": "2026-09-06",
    "summary": "拡張を入れた直後に、使い方のページを1回だけ開くようにしました。入れた直後は視聴の記録が0件なので、画面には何も起きませんでした。何をすれば始まるのかが分からないままになるため、初回だけ案内を出します。すでにお使いの方には表示されません（更新では開きません）。",
    "points": [
      "英語圏の方向けに、説明文へ英語を併記しました。画面の表示は日本語のみなのに、拡張の名前が英語なため、英語圏の方が内容を知らずに入れてしまう状態でした。説明文で Japanese-only UI と先に伝えます。画面の文言は変えていません。",
      "実機確認: 未実施です（初回インストールの挙動は、ストア提出前に一時プロファイルで確かめます）。"
    ]
  },
  {
    "version": "1.53.2",
    "date": "2026-09-06",
    "summary": "「今すぐバックアップ」を同じ日に2回押しても、1回目のファイルが消えないようにしました。これまでは日付だけのファイル名で保存していたため、2回目が1回目を上書きしていました。作業の前に控えを取る使い方では、もっとも残しておきたいものが消えてしまいます。時刻まで入れた名前で保存し、同じ名前があっても別ファイルとして残すようにしました。定期バックアップ（自動）は容量の都合でこれまでどおり1日1ファイルです。",
    "points": [
      "クレジット補完で、概要欄に作者の記載がない動画でも、同じ曲の別動画から作曲・作詞・編曲を受け取れるようにしました。これまでは概要欄に作者らしい記述がある動画だけが対象だったため、同じ曲を持っていても受け取れない動画が多く残っていました。この受け渡しは外部への問い合わせを行わないので、所要時間も通信量も増えません。曲名とチャンネルが一致し、再生時間の差が1割以内で、作者名が1つに定まるときだけ受け取ります。MusicBrainz へ問い合わせる件数の上限はこれまでどおりです。",
      "実機確認: クレジット補完を実機で実行し、729件の受け渡しが実際に行われることを確認しました（書き戻し後、受け渡し可能件数が 729 から 1 へ減り、737動画・886役割が新たに埋まりました）。バックアップ名の変更は実機未確認です。"
    ]
  },
  {
    "version": "1.53.1",
    "date": "2026-09-06",
    "summary": "更新の案内が、何も操作していないページでも出るようにしました。v1.53.0 の案内は、拡張が裏側と通信しようとしたときだけ表示される作りでした。おすすめ一覧のように表示が落ち着いたページでは通信が起きないため、更新しても案内が出ないままでした。5秒ごとに自分の状態だけを確認するようにして、操作しなくても案内が出るようにしています。確認は拡張の内部だけで完結し、通信は行いません。",
    "points": []
  },
  {
    "version": "1.53.0",
    "date": "2026-09-06",
    "summary": "拡張の更新後、開いたままのYouTubeページに再読み込みの案内を出すようにしました。更新によって履歴の取り込みや視聴の記録が続けられなくなったとき、画面の案内から「再読み込み」を押して再開できます。案内は閉じることもできます。",
    "points": [
      "更新後に同じ通信エラーが繰り返し出るのを止めました。更新を検知したページでは取り込みや監視を停止し、案内を1つだけ表示します。",
      "更新が原因で取り込めなかった動画を「失敗」扱いにしないようにしました。ページを再読み込みすると、取り込みを再開できます。"
    ]
  },
  {
    "version": "1.52.0",
    "date": "2026-09-06",
    "summary": "履歴画面の取り違え・見落としを減らす手当てをまとめて入れました。一番大きいのは、動画1件の削除に「元に戻す」猶予を付けたことです。ほかは、キーボードで操作したときに見えないボタン、押せない理由が読めないボタン、絞り込むと消える母数、英語のまま残っていた文言、長い一覧で先頭へ戻る手段です。できることの追加は「元に戻す」と「先頭へ戻る」の2つで、削除の対象や条件は変えていません。新しい権限は要求していません。",
    "points": [
      "履歴の ×（1件削除）を5秒だけ取り消せるようにしました。押すと一覧からは消えますが、実際の削除は5秒後に送ります。その間は左下に「N件を履歴から削除しました／元に戻す」が出て、押せば元の位置へ戻ります。取り消したときはデータベースに一切触れていません（消してから書き戻すのではなく、まだ消していません）。データベース側に1件を元どおり書き戻す口が無いため、この作りにしています。",
      "猶予の間にタブを閉じた場合は、その場で実削除を送ります。送り切れなかったときは削除されないだけで、次に開けば一覧に残っています（消えたか残ったか分からない状態にはしません）。",
      "削除に失敗したときは一覧へ戻して理由を出します。従来は失敗しても画面には何も出ず、押したのに消えないだけでした。",
      "あわせて、削除で一覧が1件減ったときに次の100件の先頭が1件ぶん飛んで表示されなくなる問題も直しました（描画済み件数を一緒に詰めていませんでした）。",
      "キーボードで削除ボタンへ移動したとき、ボタンが見えるようにしました。× はマウスを乗せたときだけ出る作りで、Tab で移動すると「見えないボタンにフォーカスがある」状態でした。フォーカスが行にあるときも表示し、フォーカス枠も出します。",
      "押せないボタンの理由が読めるようにしました。「1件だけ削除」「まとめて削除」は照合前は押せませんが、押せない状態のときだけ説明のツールチップが出ない作りでした（pointer-events を落としていたためです）。なぜ押せないかの説明が、押せないときだけ読めないという状態を解消しました。",
      "絞り込み中も全体の件数が読めるようにしました。検索すると右上の件数が絞り込み後の数に置き換わり、母数が分からなくなっていました。「128 件（全33,412件）」の形にしました。",
      "英語のまま残っていた画面文言を日本語にしました（4か所）。× の説明、視聴を検出した経路のバッジ2種、そして読み込みに失敗したときのメッセージです。一番困っているときに出る文が英語でした。",
      "「先頭へ戻る」ボタンを足しました。600px 以上スクロールすると右下に出ます。100件ずつ読み込む一覧なので、下へ進むほど先頭が遠くなっていました。",
      "保存しているデータの構造（DB_VERSION）は 5 のままで、既存のデータを作り替える処理も行いません。外部への送信も増えていません（permissions / host_permissions は v1.51.0 と同一です）。"
    ]
  },
  {
    "version": "1.51.0",
    "date": "2026-09-06",
    "summary": "「後で見る」のまとめて削除を、件数の決め方の面で軽くしました。削除する動画の一覧を読んだあと、件数欄まで手を動かして数字を打ち直す手間と、「一覧に出た分をとにかく全部消したい」ときに件数を数えて入力する手間を減らしました。削除の仕組み・順序・安全確認は変えていません。新しい権限は要求していません。",
    "points": [
      "件数欄をマウスホイールで増減できるようにしました。欄の上にポインタを乗せて回すだけで、min（1件）と一覧の件数の間で1ずつ動きます。Chrome の既定はこの欄にフォーカスが当たっているときしか効かないので、一覧を読んだ流れのまま数を決められるようにしました。頭打ち・底打ちのときは値も変わらず、ページも動きません。",
      "「全件を削除」ボタンを足しました。ボタンの文言は開くたびに「全N件を削除」と実際の件数へ書き換わるので、押す前に何件消えるかが読めます。渡す件数は一覧の件数そのもので、件数欄の値は経由しません（欄を触ってから全件を押したときに食い違わないようにするためです）。",
      "全件で押したときは確認ダイアログの文面も変わります（「一覧の全N件を削除します」）。従来どおり取り消せない旨と先頭5件の題名も出ます。候補が200件を超えて一覧が切り詰められている場合、「全件」はその一覧に出ている200件までで、これは一覧の説明文にも従来から出ています。",
      "実行中は全件ボタンも押せなくしました。「削除を実行」と同じ扱いにして、二重に走らせられないようにしています。",
      "保存しているデータの構造（DB_VERSION）は 5 のままで、既存のデータを作り替える処理も行いません。外部への送信も増えていません（permissions / host_permissions は v1.50.0 と同一です）。"
    ]
  },
  {
    "version": "1.50.0",
    "date": "2026-09-03",
    "summary": "寄付の導線を1本だけ足しました。無償で公開しているツールなので、役に立った人が任意で支援できる先へのリンクを、ポップアップの一番下と「使い方・更新情報」ページの末尾に置きました。機能の追加・削除はなく、新しい権限も要求していません。",
    "points": [
      "ポップアップの最下部に「開発を支援する（Ko-fi）」リンクを置きました。設定の折り畳みの外なので開かなくても見えますが、1行のテキストリンクにとどめて、バナーやポップアップでの割り込みはしません。",
      "「使い方・更新情報」ページの末尾に同じ導線を置きました。こちらは自分で開くページなので、経緯を1文添えています。",
      "拡張の画面から出すのは Ko-fi だけにしました。支援する側にアカウント登録が要らず、カード・Apple Pay・Google Pay で送れるためです。GitHub アカウントを前提にすると、この拡張の利用者の大半が通れません。README と GitHub Pages と .github/FUNDING.yml では GitHub Sponsors も併記します（そこを見るのは GitHub の利用者なので）。",
      "どの画面でも「支援しても機能は増えない・支援しない人と使える範囲は同じ・広告は入れない」と明記しました。有料機能の存在を匂わせて誤解させないためです。",
      "YouTubeのページ側には一切表示しません。Chrome ウェブストアのポリシーはサードパーティサイト上への表示に開示・帰属などの条件を課しているので、拡張自身の画面と配布ページの中だけに閉じています。",
      "README・GitHub Pages・.github/FUNDING.yml にも同じ導線を足しました。",
      "新しい権限は要求していません（permissions / host_permissions は v1.49.0 と同一です）。保存しているデータの構造（DB_VERSION）は 5 のままで、外部への送信も増えていません。リンクは通常の外部リンクで、拡張から通信は行いません。"
    ]
  },
  {
    "version": "1.49.0",
    "date": "2026-08-26",
    "summary": "「後で見る」の整理まわりの使い勝手を直しました。よく使う3つの操作が「データ管理・一括処理」の折り畳みの中にあり、削除する動画の一覧は折り畳みの外に出ていたため、一覧を読むには折り畳みを閉じる必要がありました。しかも削除の実行中は折り畳みを閉じられない作りだったので、一番読みたいときに一番読めない状態でした。できることの追加・削除はなく、置き場所と見え方の変更だけです。",
    "points": [
      "「後で見る」の3つの操作（照合・1件だけ削除・まとめて削除）を折り畳みの外へ出しました。並び順・絞り込みと同じ「常に見えている行」に置いたので、データ管理を開かなくても使えます。",
      "削除する動画の一覧を画面中央に重ねて出すようにしました。これまでは画面の途中に差し込む形だったため、上にあるデータ管理を開いていると下へ押し出され、一覧も削除中の進捗も読めませんでした。重ねて出すので、上に何が開いていても全件と進捗が読めます。Escape キーか背景を押すと閉じます（削除の実行中は閉じません。進捗がこの中にしか出ないためです）。",
      "後で見るの処理中にデータ管理の折り畳みが固定されるのをやめました。折り畳みを開いたまま閉じられなくする仕組みは、走っている処理の中止ボタンが折り畳みの中にあるためのものですが、後で見るの処理は中止ボタンを持たないのに巻き込まれていました。補完系の処理では従来どおり固定します。",
      "新しい権限は要求していません。保存しているデータの構造（DB_VERSION）は 5 のままで、既存のデータを作り替える処理も行いません。外部への送信も増えていません。"
    ]
  },
  {
    "version": "1.48.0",
    "date": "2026-08-26",
    "summary": "クレジット（作曲・作詞・編曲）まわりの立て直しです。過去に保存されてしまった壊れた値を戻せるようにし、同じ動画を何度も調べ直す無駄を止め、件数が多いときに画面が固まるのを直しました。新しい権限は要求していません。",
    "points": [
      "保存済みの壊れたクレジット値を空欄へ戻せるようにしました。値を保存する前の検査を入れる以前は、URL・権利表示・説明文の切れ端などがそのまま作曲者名などとして保存されることがありました。これまでの補完処理は空欄しか埋めないため、いったん入った誤った値は誰も上書きできず残り続けていました。履歴画面の「データ管理・一括処理」→「データ修復」（既定では畳んであります）から、下見（何件・どの値を消すかの確認）→実行の順で戻せます。",
      "下見を通さずに実行することはできません。下見が使い捨ての引換券を出し、実行はそれを要求します。券には対象の中身の指紋が入っているので、件数が同じでも対象が入れ替わっていれば止まります。実行時にも件数を数え直し、食い違えば1件も書かずに中止します。",
      "消した元の値は各動画の記録として残るのでバックアップにも入り、「元に戻す」で書き戻せます。書き戻すのは空欄の役割だけなので、修復後に正しく補完された値を古い値で上書きしません。",
      "実行直後に自己点検（読み取りだけ）が走り、消し残しと消しすぎの両方向を確認します。ただし「何を不正とみなすか」の判定基準そのものは点検できない旨も画面に出します。",
      "手で入力した値は修復の対象外です。概要欄から読んだ生データ・最終チェック日時には触れません。",
      "概要欄から情報が取れなかった動画を毎月呼び戻すのをやめました。「作曲・作詞・編曲のどれかが空」だけを条件にしていたため、そもそも概要欄にその記載が無い動画（一般チャンネルでは実測で約95%）が30日ごとに丸ごと対象へ戻っていました。空のまま終わった回数に応じて次に調べる間隔を 30日 → 180日 → 360日 → 720日 と延ばし、期日も動画ごとにずらして一斉復活を防ぎます。手元のデータ32,538件で対象が3,511件から27件になりました。何か1つでも埋まれば間隔は30日へ戻ります。",
      "その間隔設定の説明が実際と食い違っていたのを直し、押す前に読める場所へ出しました。これまで説明はホバーしないと出ないツールチップにしかなく、「30日以内」という古い文面のままでした。実行前の確認ダイアログに今回この間隔待ちで外れた件数とやり直す方法を出し、対象が0件のときも「対象なし（間隔待ち N件）」と理由が読めるようにしました。",
      "外部データベース（MusicBrainz）へ同じ曲を何度も問い合わせるのをやめました。これまで結果は画面を閉じると消えていたため、情報が無いと分かっている曲も実行のたび調べ直していました。結果の種類ごとに次に調べてよい日を保存します（見つからない・役割なし・候補ありは90日、通信エラーは1時間から最大24時間）。検索条件が変わったときや、足りない役割が増えたときは期限内でも調べ直します。",
      "手動確認の一覧を開いた瞬間にブラウザが固まるのを直しました。対象13,475件でカードを一度に全部組み立てており、12.5秒応答しなくなっていました。最初の50件だけ描き、下端まで送ると50件ずつ足す方式に揃えて0.06秒になりました。保存済みの行は上限を超えても必ず表示します。",
      "外部データベースの照会中、進捗が数分間止まって見えるのを直しました。1曲あたり1秒の間隔で問い合わせるため、チャンネル単位の表示だと動いていないように見えていました。「N/M曲: 曲名」を出すようにしました。",
      "記録に失敗したのに「処理済み」に見える状態をなくしました。保存に失敗しても非表示だけが先に確定してしまい、その動画が二度と処理されないことがありました。保存が成功したときだけ処理済みとして扱い、失敗はコンソールへ残します。",
      "保存しているデータの構造（DB_VERSION）は 5 のままで、既存のデータを作り替える処理は行いません。新しい権限は要求していません（permissions / host_permissions は v1.47.0 と同一です）。外部への送信も増えていません。",
      "実データでの適用実績: 自分の手元のデータで528件を空欄化し、修復前後のバックアップを全件突合して、正常な値の巻き込み0・消し残し0・記録528件すべてに元の値が残っていることを確認済みです（2026-08-25）。"
    ]
  },
  {
    "version": "1.47.0",
    "date": "2026-08-25",
    "summary": "画面まわりの整理です。よく使う操作とたまにしか使わない操作を分け、時間のかかる処理の進み具合が1か所で読めるようにしました。できることの追加・削除はなく、置き場所と見え方の変更が中心です。",
    "points": [
      "ポップアップを日常の操作だけにしました。常に出ているのは「最近の履歴」「履歴・分析を開く」「使い方・更新履歴」の3つです。バックアップの保存・復元、別PCとの同期、データの削除、このアプリについては「設定・データ管理」の折り畳みへ移しました。復元の差分プレビューも折り畳みの中に置き、押した位置の近くで選べるようにしています。",
      "履歴画面のメンテナンス操作を折り畳みへ入れました（「データ管理・一括処理」）。既定は畳んだ状態で、開いたか閉じたかは次に開いたときも覚えています。進捗表示だけは折り畳みの外に残したので、畳んでいても走っている処理の状況が読めます。処理の実行中は中止ボタンが隠れないよう、折り畳みを開いたまま固定します。",
      "時間のかかる処理の進み具合を1か所へまとめました。進捗バー・1行の状況メッセージ・直近5件の処理履歴を同じ場所に表示します。進み具合は保存されるので、タブを閉じて開き直しても「何が」「どこまで」進んで終わったのかが読めます。",
      "タブを閉じたときの動きを揃えました。これまでは処理によって「止まる」ものと「見えないところで走り続ける」ものに分かれていましたが、すべて中止に統一しました。ただし「まとめて削除」は削除1件が終わった区切りでだけ止まるので、削除の途中で中断されることはありません。中断された場合も、何件消したかは残ります。",
      "処理が途中で失われたときに「実行中」のまま止まって見える状態をなくしました。バックグラウンドの処理が再起動した場合、残っていた「実行中」の表示を「中断」へ切り替えます。",
      "アイコン付きボタンのアイコンが消える不具合を直しました。「クレジット補完（外部DB）」ボタンは、何かメンテナンス処理を1回走らせるとアイコンだけ消えていました。",
      "画面に残っていた英語のラベルを日本語へ揃え、実行後のメッセージもボタンと同じ動詞・対象名にしました（「バックアップを保存」→「バックアップを保存しました」）。",
      "新しい権限は要求していません（permissions / host_permissions は v1.46.0 と同一です）。処理の進み具合は端末の中にだけ保存され、外部へは送られません。保存するのは件数・処理名・状況メッセージだけで、動画IDやタイトルは含みません。",
      "実機での動作確認は実施済みです。"
    ]
  },
  {
    "version": "1.46.0",
    "date": "2026-08-11",
    "summary": "ストアへ提出する版です。 未提出だったv1.45.0に、クレジット候補をパネルで選んだプロフィールから生成する修正を加えました。公開版v1.42.8からの差分をすべて含みます。",
    "points": [
      "公式優先フィルターで、紐付けていない検索語ではクレジット候補が出ない問題を修正しました。 候補はパネルで選択中のプロフィールから生成します。動画を隠す・残す判定には従来どおり検索語に対応するプロフィールを使い、無関係な検索で絞り込みが緩まないようにしています。",
      "クレジットのデータベース照会は1回のままで増えていません。二段階の明示採用も変更ありません。",
      "権限は増えていません（permissions / host_permissions は v1.45.0 と同一です）。"
    ]
  },
  {
    "version": "1.45.0",
    "date": "2026-08-10",
    "summary": "実際にストアへ提出する版です。v1.44.0（v1.43.x の修正まとめ）に、作業ブランチで作っていた後で見る整理（v1.43.12）を統合しました。v1.44.0 と v1.43.12 は提出せずローカルに留めた版なので、公開版 v1.42.8 からの差分はこの版に全部入っています。",
    "points": [
      "後で見る（Watch Later）の整理を収載しました: 視聴済みDBとの照合スキャン・1件削除・一覧確認つきのまとめて削除です。削除は「後で見る」から1件外す操作だけに絞ってあり、content script 側の中継が playlistId と操作種別を毎回検査して、それ以外の編集要求を拒否します。",
      "権限は増えていません（permissions / host_permissions は v1.44.0 と同一です）。",
      "統合で extractItemsAndContinuation が findFirstSetVideoId を呼ぶようになり、tests/verify_liked_sync_behavior.js が本番コードを切り出す際に依存を取りこぼして落ちました。切り出しは「次の関数宣言まで」を拾う作りなので、間に関数が挿入されると手前で切れます。依存する定数・関数を名指しで束ねるよう直しました（本番コードの変更はありません）。"
    ]
  },
  {
    "version": "1.44.0",
    "date": "2026-08-10",
    "summary": "ストア公開版 v1.42.8 以来の提出版。新機能を足す版ではなく、v1.43.x で積み上げた修正をまとめて利用者へ届けるための版上げ。中でも概要欄クレジットの誤保存を保存前に止める仕組み（v1.43.11）が公開版に入るのがこの版の主目的。",
    "points": [
      "バックアップの取り込みが「1件でも壊れていると全部落ちる」のをやめた。読める行は取り込み、壊れた行・形式不正・部分的にしか成功しなかったことを画面に出す。あわせて、不正な高評価同期メタを黙って捨てる／視聴の取り込みが成功した後に高評価側が失敗しても見えない／任意項目の型違いでレコードごと落ちる、の3点を塞いだ。",
      "公式プロファイルの「直せない状態」を画面から直せるようにした。v1.43.5〜v1.43.6 で小文字のまま保存されたチャンネルIDを、登録し直さずに修復できる。Analyze の候補登録に検索語の結び付けも追加。",
      "クレジット候補生成の推定所要時間の下限を実挙動へ合わせた。通信が0回になる2経路を反映し、短すぎる表示を解消。",
      "公式優先フィルターで、未知の動画のクレジットを明示操作のときだけ調べられるようにした。",
      "高評価同期の応答が遅れて届いたときに、画面とコピー用プロンプトへ反映されない穴を塞いだ。",
      "外部通信の開示に MusicBrainz を追記し、公開文書と実装の食い違いを解消。"
    ]
  },
  {
    "version": "1.43.12",
    "date": "2026-08-08",
    "summary": "「後で見る」に溜まった視聴済みの動画を、確認しながら消せるようにした（実測で582件中41件が視聴済みで、手作業では終わらないため）。",
    "points": [
      "照合: 後で見るを全件取得し、視聴済みデータベースと突き合わせて件数だけを出す。ここでは何も削除しない。",
      "1件だけ削除 / まとめて削除: まとめて削除は対象を全件一覧表示してから件数を指定して実行する（既定5件）。取り消せない操作なので、いきなり全部は消さない。進捗は逐次表示する。",
      "削除の宛先は動画IDではなく「その行のID」。同じ動画を2回入れていれば行は2つあり、動画IDで消すと片方だけ消えて両方消えたように見えるため。同じ動画が2行あるものはまとめて削除の対象から外す。",
      "視聴済みデータベースが答えられなかった動画は候補に入れない（データベースのエラーを「未視聴」に変換しない）。",
      "削除の直前にアカウントを取り直して再照合する。1件でも失敗したらそこで停止する。",
      "成功は YouTube が明示的に成功を返したときだけとする。応答があっても成功と書かれていなければ「消えたか不明」として扱う。消えていないのに消したと報告するほうが回復不能なため。",
      "実測（実機）: 削除しても他の行のIDは振り直されない（578行中0件）。引き継ぎ資料の前提と異なったため、まとめて削除は1回の照合で複数件を消す設計にし、10件ごとの再照合で前提が崩れていないかを確認する。崩れていれば停止する。",
      "実測（実機）: 3件削除して「未視聴 537件」は不変。未視聴の行に一度も触れていないことを確認した。",
      "既知の限界: 画面と background の受け渡しを検査するピンは、当初 background 側しか見ておらず素通りしていた（実機で「削除中…」のまま固まる不具合が出た）。範囲を絞って修正済みだが、同種の契約は他機能にも残っている。"
    ]
  },
  {
    "version": "1.43.11",
    "date": "2026-08-04",
    "summary": "概要欄クレジットの誤保存3類型を保存前に遮断（独立調査で URL 型以外の汚染値が素通りしていたことが実測で判明したための追加修正）。",
    "points": [
      "未認識の単語ラベル（Xxx:）を値の境界として扱い、Composer: Song Title の曲名や Lyrics: Vocal: Alice のような別役割ラベル入りの値を人名として保存しないようにした。",
      "人名でない BGM を拒否（完全一致のみ・BGM Records などの名称は対象外）。",
      "動画タイトルと同一の値を NFKC・空白正規化で照合して拒否。取得時に watch ページのタイトルと照合し、保存時も再検査する。",
      "クレジット候補生成の推定所要時間を、実際の通信に合わせて修正しました。複数名のクレジット（編曲者が2名など）と、元のクレジット表記の保持にも対応しています。"
    ]
  },
  {
    "version": "1.43.10",
    "date": "2026-07-30",
    "summary": "高評価データの復元・同期で、確認できない情報を誤って取り込まないよう安全性を高めた。",
    "points": [
      "持ち主を確認できないバックアップを復元した場合、どの取り込み方法でもアカウント確認を飛ばして同期が進まないように修正。",
      "YouTube 側の一覧が実際の「高く評価した動画」か確認できない場合、推測した動画情報をデータベースへ保存しないように修正。",
      "YouTube からの応答に3秒以上かかる場合の回帰テストを5件追加。高評価同期のテストは147件から164件となり、遅い応答でも上記の安全確認が働くことを固定。"
    ]
  },
  {
    "version": "1.43.9",
    "date": "2026-07-30",
    "summary": "拡張の中に「使い方と更新情報」画面を追加（機能が増えて説明を探す先が無かったため）。ポップアップの Guide から開く。",
    "points": [
      "使い方は「〜したいとき」単位の手書き。いまの状態だけを書き、経緯は書かない（経緯は更新履歴の役割）。",
      "更新履歴は CHANGELOG.md から tools/build_whatsnew.py で機械生成する（whatsnew_data.js）。二重管理にすると必ず片方が古くなるため、正本は CHANGELOG.md ただ1つ。最新8版は詳細つき、それ以前は折りたたみ。",
      "腐り検出を回帰テストに入れた: ①CHANGELOG を更新して再生成し忘れると落ちる（build_whatsnew.py --check）②使い方が引用するUI文字列が現物のHTML/JSから消えると落ちる ③manifest のバージョンと最新エントリの不一致 ④配布物への同梱漏れ ⑤更新履歴に絵文字が混ざっていないこと。",
      "生成時に CHANGELOG の強調記号（警告・完了マーク）を落とす。UIに絵文字を出さない方針のため、文頭のものは「注意:」へ置き換える。",
      "既知の限界: UI文字列の照合は部分一致なので、同じ文字列が他の箇所にも残っている改名は検出できない（例: タブ名だけ変えてもセクション見出しに同じ語が残る）。完全な削除・改名は検出できる。"
    ]
  },
  {
    "version": "1.43.8",
    "date": "2026-07-30",
    "summary": "公式プロファイル候補が「登録済み」を持たない問題をまとめて解消（実利用フィードバック）。候補一覧が状態を一切持たず、登録しても残り続け、しかも二重登録を止める仕組みが無かった。",
    "points": [
      "二重登録の防止（実害）: mutateConfirmedRegistration が毎回 createProfile を呼んでいたため、同じ候補を2回登録するとプロフィールが2つできていた（id に -2 が付く）。既に同じチャンネルが登録されていれば already-registered を返して新しいプロフィールを作らないようにした。UI もその旨を出す。",
      "登録済みを一覧から外す: 登録時に候補の出どころ（Analyze の集計チャンネル名）を sourceChannelName として保存し、それを主キーに登録済み判定する。プロフィール名を編集して保存しても紐づく。v1.43.7 以前の登録データには無いので、チャンネル表示名・プロフィール表示名でフォールバック照合する。",
      "手動で候補から外せるようにした: 各行に「候補から外す」を追加（複数アーティストが混ざるチャンネルなど）。除外は設定に永続化し、一覧下部に「非表示: 登録済み N件 / 除外 M件（名前）」と「除外をすべて戻す」を出す＝誤操作を戻せる。",
      "登録・除外の直後に一覧を描き直す（従来は再読込するまで反映されなかった）。空状態も「候補が無い」ではなく「登録済み N件・除外 M件は非表示」と理由を出す。"
    ]
  },
  {
    "version": "1.43.7",
    "date": "2026-07-30",
    "summary": "「公式プロファイル候補」を専用タブへ分離（実利用フィードバック＝アーティストタブに常駐していてノイズになる）。",
    "points": [
      "Analyze 画面のタブに「公式プロファイル」を追加し、候補一覧・確認・登録フォームを azOfficialPanel へ移設。アーティストタブは集計テーブルだけに戻した。",
      "候補の生成ロジック・登録の確認ゲート・保存内容は一切変更なし（表示位置のみ）。"
    ]
  },
  {
    "version": "1.43.6",
    "date": "2026-07-30",
    "summary": "「候補チャンネルを開く」で正しいページへ移動できない問題を修正しました。 TopicチャンネルなどのURLに含まれるチャンネルIDを小文字に変えていたため、ページが見つからなくなる場合がありました。大文字・小文字を区別して、正しいIDのまま開きます。",
    "points": [
      "併発していた実害（同根・こちらの方が重い）: 保存する channelId も同じ小文字 path から切り出していたため、検索結果側が返す実ID（UC...・字面保持）と exact 比較で一致せず、Analyze から登録した公式チャンネルが公式優先フィルターで機能していなかった。",
      "Fix: official_search_filter_core.js に字面を保つ canonicalChannelPath() を追加し、normalizeChannelPath() はその小文字版として再定義（比較の意味論は不変）。analyze_official_profiles.channelFromInput() が遷移URL・保存IDの両方を字面保持側から作るようにした。",
      "注意: v1.43.5 で登録済みの公式プロファイルは、チャンネルIDが小文字で保存されているため登録し直しが必要（自動移行は入れていない）。"
    ]
  },
  {
    "version": "1.43.5",
    "date": "2026-07-29",
    "summary": "分析画面から公式プロファイルを半自動登録できます。 公式優先フィルターの初期設定でチャンネルIDを手で探す手間を減らしました。分析済みのアーティスト・クレジット・チャンネルから候補を出し、確認して登録できます。",
    "points": [
      "official_profile_store.js を新設し profile/channel の保存経路を共有化（content script へ追加・新規権限なし）。",
      "Analyze の集計から公式/Topic候補を提示し、ユーザー確認後に profile＋channel を保存する。",
      "名前一致だけで公式確定はしない原則を維持（未確認時は storage の read/write ゼロ）。"
    ]
  },
  {
    "version": "1.43.4",
    "date": "2026-07-29",
    "summary": "クレジット候補を生成する前に、推定所要時間と件数上限を確認できます。 v1.42.15での件数表示に加えて、何分かかるかの目安と、何件で止めるかを選べるようにしました。",
    "points": [
      "確認ダイアログに、対象件数と background.js の実レート制御値から算出した推定所要時間を表示。",
      "処理件数の上限（全件 / 上位N件）を選べるようにし、生成ループがN件で停止する。"
    ]
  },
  {
    "version": "1.43.3",
    "date": "2026-07-28",
    "summary": "クレジットの記録から公式チャンネルの候補を提示します。 チャンネルIDを自分で探して登録する手間を減らします。",
    "points": [
      "検索結果の videoId 群からクレジットを DBへ一括取得（1件ずつ問い合わせない）。",
      "creditAliases を NFKC 正規化して突き合わせ、公式/関連チャンネル候補を生成。",
      "候補は提示のみ。userAccepted=true の明示採用時だけ登録する（名前一致・部分クエリ一致だけでは自動確定しない）。",
      "CATEGORY.CREDIT_RELATED / hasRelatedCredit を実配線（従来は false 固定の scaffold）。"
    ]
  },
  {
    "version": "1.43.2",
    "date": "2026-07-28",
    "summary": "高評価同期を開始時のタブとアカウントに固定します。 同期中に別のタブやアカウントへ切り替えたとき、別アカウントの結果が混ざる問題を修正しました。",
    "points": [
      "同期開始時に syncSessionId / tabId / authUser を固定し、終了時に一致を確認する。",
      "途中の fetch 応答が別 authUser だった場合のガードを配線。"
    ]
  },
  {
    "version": "1.43.1",
    "date": "2026-07-25",
    "summary": "バックアップ内の高評価の同期アカウント情報が不正な場合、読み込み時に警告します。 従来は黙って破棄していました。不正な情報だけを破棄し、読み込み自体は止めない動作は変わりません。",
    "points": [
      "db.js: parseImportData に likedMetaStructuralError（present かつ非plain-object限定＝空object・identity欠落の正当metaは誤警告しない）／diffImport.invalid へ伝播。",
      "offscreen.js: importPayload・replaceApply 両経路の dropped へ配線。",
      "popup.js: プレビュー / import結果 / sync結果 の3経路に警告表示（droppedNote 配列化で複数理由を併記）。",
      "安全: DB書込 / データ削除 / 外部通信 / manifest権限 / DBスキーマ 変更なし。"
    ]
  },
  {
    "version": "1.43.0",
    "date": "2026-07-23",
    "summary": "YouTube検索に「公式優先フィルター」を追加しました。 アーティストの公式・本人のTopicチャンネルを見つけやすくします。登録したチャンネルを優先する方式で、転載の自動判定は行いません。",
    "points": [
      "公式優先フィルターの判定処理と、その動作を確かめるテストを用意しました。この段階では画面には接続していません。",
      "操作画面を用意し、検索結果ページに接続しました。",
      "設定と表示モードの保存、プロフィールと投稿元の管理、検索語との紐付け、プロフィール別の表示モードに対応しました。",
      "発掘モードを追加し、「公式のみ」「発掘」「すべて表示」を切り替えられるようにしました。",
      "追加: 登録不要のグローバル「その他を隠す」トグル（設定ゼロで使える）／パネルを既定折りたたみの非侵襲UIへ（実利用フィードバック＝常時パネルが YouTube の結果とUIを塞ぐ、への対応）。",
      "安全条件: .ywh-osf-hidden 限定・style.display / watched dataset / 並び順 / 件数に触れない・manifest権限・外部通信の変更なし。"
    ]
  },
  {
    "version": "1.42.15",
    "date": "2026-07-23",
    "summary": "クレジットの手動確認とロール別 provenance（サブバッチ1 A/B/C）。",
    "points": [
      "A: role別 provenance と manual credit 書込みのデータ層。",
      "B: 不足クレジットの手動確認UI（MusicBrainz を呼ばない独立view）。",
      "C: Enrich候補生成の fetch前ゲート。対象動画数と対象チャンネル数（distinct）を提示して開始/キャンセルを選べるようにした。キャンセルは fetch・enrichCreditsMb・DB書込みを一切出さず状態不変（副作用0）。書き戻し前の既存 confirm は別境界として維持。",
      "外部通信先・host_permission の追加なし。"
    ]
  },
  {
    "version": "1.42.14",
    "date": "2026-07-12",
    "summary": "概要欄からのクレジット補完で、不足している役割ごとに読み直すようにしました。 作曲・作詞・編曲のどれかが入力済みだと、他の役割が空欄でも再取得されない問題を修正しました。外部DBによる補完と同様に、概要欄からの補完でも不足分を補えます。",
    "points": [
      "作曲・作詞・編曲のどれかが空欄なら、概要欄からの補完対象に含めます。既存の値は上書きしません。外部DBからの補完の動作は変更していません。",
      "「チェック済みスキップ」がオンの場合、直近30日以内に確認した動画だけを除き、それより前の動画は再取得の対象へ戻します。取得に失敗した動画はすぐに再試行でき、スキップをオフにすれば期間に関係なく不足分を再取得します。取得元ごとの再試行日の管理は、今回は追加していません。",
      "UI: 「チェック済みスキップ」チェックボックスの説明を新挙動（最近チェック済み=30日以内を除外／それ以前は再取得対象）に更新。DB スキーマ・background の書き込み経路は不変。",
      "再取得の待機期間は取得元ごとには分かれていません。概要欄が変わっていなくても30日後には対象へ戻る場合があります。実行前に件数を確認でき、通信の間隔制限と中止操作も利用できます。"
    ]
  },
  {
    "version": "1.42.13",
    "date": "2026-07-12",
    "summary": "高評価同期で、アカウント未識別のまま保存する確認と、アカウント変更の確認を分けました。 従来は未識別での保存を承認すると、アカウント変更まで承認した扱いになり、別アカウントの高評価が混ざる場合がありました。",
    "points": [
      "アカウントを識別できない場合の保存を承認しても、保存済みのアカウントから変わる場合は別途確認します。初回の同期や、以前も未識別だった場合は従来どおり1回だけ確認します。",
      "今回は個別の確認で混在を防ぎ、未識別データを別枠で保存する方式などは採用していません。表示名だけで識別した場合の注意表示は、引き続き利用できます。"
    ]
  },
  {
    "version": "1.42.12",
    "date": "2026-07-11",
    "summary": "高評価同期のアカウント識別を改善し、おすすめ用プロンプトにも注意書きを付けました。 表示名しか分からなかった場合に、追加情報からチャンネルIDなどを取得して識別を補強します。",
    "points": [
      "最初に表示名だけが取れた場合も、高評価プレイリストの追加応答にチャンネルIDやハンドルがあれば、そちらを優先します。同名アカウントの混在や不要なアカウント変更の警告を減らし、識別情報の取得元も記録します。名前が変わった場合は従来どおり変更を確認します。",
      "コピー用のおすすめプロンプトにも「部分同期」「アカウント未識別」「表示名のみで識別」の注意書きを付けます。コピーした後も、高評価データの不足や混在の可能性が分かります。",
      "表示名だけで識別したデータを別枠へ分ける変更は行わず、今回も注意表示で知らせます。未検証事項の記録方法の変更も見送っています。"
    ]
  },
  {
    "version": "1.42.11",
    "date": "2026-07-11",
    "summary": "高評価同期で、表示名しか分からない場合を明示します。 表示名だけでは同名の別アカウントや名前の変更を区別できないため、チャンネルIDやハンドルで識別できた場合と分けて扱います。",
    "points": [
      "チャンネルIDやハンドルが取れず、表示名だけで識別した状態を記録します。追加の応答から名前を取得できても、表示名しか分からない場合は同じ扱いにします。",
      "分析画面のアカウント欄に「表示名のみで識別」と注意を表示します。ページを開き直しても注意は残り、再同期でチャンネルIDなどを取得できれば解消します。",
      "表示名だけで識別した場合の確認ダイアログは増やしていません。アカウントの識別文字列が変わる場合は既存の確認を使い、同名の別アカウントを区別できない場合は注意表示で知らせます。"
    ]
  },
  {
    "version": "1.42.10",
    "date": "2026-07-11",
    "summary": "高評価同期で、アカウント情報をより確実に読み取るようにしました。 YouTubeのページ内データの書き方が変わっただけで未識別になり、不要な保存確認が出る問題を減らしました。",
    "points": [
      "ページ内データの複数の書き方に対応し、後ろに別の処理が続く場合もアカウント情報を読み取ります。データがない場合と壊れている場合は、引き続き区別して記録します。",
      "ページからアカウント情報が取れなくても、高評価プレイリストの初回応答から復元を試みます。復元できれば未識別の確認を省き、できなければ従来どおり保存前に確認します。",
      "アカウント情報の取得元と、未識別のまま保存を承認した日時を記録します。未識別で保存した場合は、次回も分析画面に注意を表示します。追加応答から復元した場合も、その旨を表示します。"
    ]
  },
  {
    "version": "1.42.9",
    "date": "2026-07-11",
    "summary": "高評価同期で、動画の件数だけでなくプレイリストの構造を優先して取得元を選ぶようにしました。 おすすめ欄の動画が高評価より多い場合に、おすすめを誤って取り込む問題を減らす部分的な改善です。",
    "points": [
      "高評価プレイリスト固有の一覧を優先し、件数にかかわらずそちらを取得元にします。一般的な応答の入れ物の名前は判断材料にせず、件数比較は他の手がかりがないときだけ使います。",
      "固有の手がかりがなく、最多件数の一覧も複数あって区別できない場合は、続きの取得を信用せず「部分同期」と表示します。最多の一覧が1つだけなら従来どおり取得します。",
      "プレイリスト内に入れ子になったおすすめ欄にも、本体と同じ優先度が伝わる問題を修正しました。高評価一覧の直下だけを優先し、内側の別の欄が取得元に選ばれないようにします。"
    ]
  },
  {
    "version": "1.42.8",
    "date": "2026-07-10",
    "summary": "高評価同期で、ページ内の初期データを読めなくても取得を続けられるようにしました。",
    "points": [
      "背景: v1.42.7 で静的HTML由来の continuation フォールバックを撤去し、items も token も 権威ある browseId:'VLLL' browse が供給 するようになった。にもかかわらず parseLikedPlaylistHtml が no-ytInitialData / parse-failed を返すと即 return しており、YouTube が初期データの代入形式を変えただけで高評価同期が丸ごと死ぬ脆さが残っていた。いまや静的HTMLは前座で、parse 失敗で失うのは owner identity だけ。それは account-unknown の明示確認ガードが既にカバーしている。",
      "初期データを読めなくても高評価プレイリストへの問い合わせを続け、読取失敗は記録します。動画を取得できてもアカウントが不明な場合は、従来どおり保存前に明示的な確認を求めます。",
      "partial にはしない: items は権威ある browse から取得しページングも完走しているので完全。parse 失敗を「部分同期」と表示すると v1.42.6 の scope-fallback と同じ偽陽性警告を再生産する。警告としては 警告1件 に出る。",
      "degraded の床（安全弁）: INNERTUBE_API_KEY も InnerTube context も取れないHTMLは、そもそも使えるYouTubeページではない（同意ウォール・エラーページ）。browse が撃てないので 従来どおり元の reason で hard fail し、無意味な「アカウント不明のまま保存しますか？」を出さない。",
      "degraded 時もアカウントガードは一切緩めない（委譲するだけ）。"
    ]
  },
  {
    "version": "1.42.7",
    "date": "2026-07-10",
    "summary": "高評価同期で、高評価プレイリスト由来と確認できる動画と続きの取得先だけを使うようにしました。 応答の入れ物の名前だけでは、おすすめなど別の欄を誤って取り込む場合があったためです。",
    "points": [
      "実際に動画が並ぶ一覧を取得元に選び、その中の動画と続きの取得先だけを使います。既知の高評価一覧を優先し、見つからないときは動画数が最も多い一覧を選びます。",
      "応答全体から続きの取得先を探すのをやめ、動画を取得した一覧の中だけから探します。別の欄へ移ってしまい、おすすめを高評価として保存する問題を防ぎます。",
      "parseLikedPlaylistHtml の「Fallback 1: stringify(data) 正規表現」「Fallback 2: 生HTML 正規表現」を 撤去（現代のLLページでは推薦シェルフの token を掴む常習犯）。静的HTMLに token が無くても、権威ある VLLL browse が本物を供給する。",
      "未証明 token は使わない＋partial で警告: continuationScoped が偽の token はページングに使わず、rejectedTokenCount（primary 外に token があった件数）を返す。拒否したら unproven-continuation を errors に積み partial にする（＝正当な token を拒否してしまった場合でも「同期完了」と偽らない）。",
      "最初の応答で、一覧の名前が未知という理由だけで全動画を無条件に取り込む処理を廃止しました。一覧の構造から取得元を選ぶため、名前が未知なだけで「部分同期」と誤表示することもなくなります。"
    ]
  },
  {
    "version": "1.42.6",
    "date": "2026-07-09",
    "summary": "高評価同期の取得元の確認、部分同期の注意表示、遅れて届く応答の扱いを改善しました。 高評価以外の動画の混入を防ぎ、不完全な結果を完了済みと誤認しにくくします。",
    "points": [
      "高評価プレイリストの一覧に含まれる動画だけを保存し、同じ応答内のおすすめなど別の欄の動画は除きます。除いた件数も確認できるようにしました。",
      "初回の高評価プレイリストへの問い合わせでは、一覧の形式が未知という理由だけで部分同期としません。続きの取得で別の欄へ移っていないかを確認します。",
      "フェーズ別の扱い: ①init-browse（VLLL・権威）= フォールバック許可・zero-scoped は loose を採用するが scopeFallbacks 診断に記録するだけ（errorに積まない＝partialにしない） ②静的HTML = フォールバック禁止（browse が必ず backfill する前座なので loose は捨てる＝推薦のみの静的ページが混入を撒くのを防ぐ） ③継続ページ = フォールバック禁止・zero-scoped は token 逸れ（no-scoped-items＝真のerror→partial）とみなし停止し loose を保存しない。",
      "永続化前に一時タグ source を除去（DBの高評価レコードには残さない）。",
      "注意: 残存リスク（本版時点・→ v1.42.7 で解消済み）: appendContinuationItemsAction/reloadContinuationItemsCommand は LL固有のコンテナではなく continuation 応答の汎用 envelope。よって「逸れた token の応答が同じ標準 envelope で新規 lockup を返す」ケースでは、その item も scoped と判定され保存されうる（no-scoped-items に落ちない）。本版の scoping が証明しているのは「継続 envelope の内側にいる」ことであって「LLプレイリスト由来」ではない。→ v1.42.7 で primary container 方式＋token provenance に置換し解消。",
      "部分同期とその理由をアカウント欄に残し、ページを再読み込みしても「全件取得できていません・再同期推奨」と表示します。おすすめ用プロンプトにも部分同期の注記を付けます。",
      "おすすめ用プロンプトに部分同期の注記が反映されない問題を修正しました。同期状態を読み終えてから表示し、古い応答が新しい状態を上書きしないようにします。",
      "まだ同期していないときに、以前の注意表示の赤色が残る問題を修正しました。",
      "初回取得の形式が未知でも、正しく取得できた場合は部分同期にしない動作を、今後も維持するための検証記録を整えました。",
      "高評価の古い読込応答が遅れて届いても、同期後の新しい一覧を上書きしないようにしました。初回読込みが3秒を超えた場合も、新しい結果を優先します。"
    ]
  },
  {
    "version": "1.42.5",
    "date": "2026-07-05",
    "summary": "高評価同期の完全性と安定性を改善しました。 一部しか取得できていない結果を完了扱いせず、アカウントを識別できない場合は確認してから保存します。",
    "points": [
      "アカウントが不明なまま黙って保存せず、分析画面で確認してから保存します。初回や前回も未識別だった場合に、別アカウントの高評価が混ざる可能性を知らせます。",
      "件数上限への到達、途中の取得失敗、空のページ、初回の問い合わせ失敗などで止まった場合は、「部分同期（全件取得できていません・再同期してください）」と表示し、理由を保存します。",
      "続きのページに新しい動画が1件もない場合は、同じページの繰り返しや取得先の逸れを疑って停止し、部分同期とします。続きの取得先をどこから得たかも確認できるようにしました。",
      "チャンネル名の代わりに再生数や投稿日などを取り込まないようにしました。チャンネルへのリンクがない場合は空欄にし、分析では「チャンネル不明」として扱います。",
      "高評価の読込みが3秒を超えて応答が届いた場合も、一覧とおすすめ用プロンプトを更新します。古いデータや空のデータのまま表示される問題を修正しました。",
      "更新履歴の説明を、実際の動作に合わせて「成功時は最大5000件・50ページ、途中で失敗した場合は部分取得して警告表示」に統一しました。"
    ]
  },
  {
    "version": "1.42.4",
    "date": "2026-07-03",
    "summary": "",
    "points": [
      "動画の長さを保存する際に動画IDを照合し、ページ移動前の動画の長さが混ざる問題を修正しました。IDが一致しない情報やIDがない古い情報は使いません。",
      "meta[itemprop=\"duration\"] / <video>.duration / .ytp-time-duration の fallback は 未ガードのまま維持（これらは live DOM/player を読むうえ、呼び出しは watchMetadataMatches(videoId) が真＝現在動画で DOM が確定した後に限定されるため）。ライブ動画の -1 セマンティクスも保持。seekbar カード経路（getDurationFromCard）はカードスコープで staleness 無縁のため未変更。",
      "退行検出付き合成検証: content.js から実関数を抽出し 8 ケース PASS（win/script の match・mismatch・videoId欠落・no-gate後方互換・live・win mismatch→script fallback）。旧実装は mismatch ケースで前動画長を返し FAIL する＝退行検出力あり。"
    ]
  },
  {
    "version": "1.42.3",
    "date": "2026-07-02",
    "summary": "",
    "points": [
      "履歴や高評価の全削除は、保存処理が確定してから完了を返すようにしました。完了直後の件数表示や書き出しで古い状態が見える問題と、途中で取り消された削除を成功扱いする問題を修正しました。",
      "バックアップの読み込み・統合で、一部の記録が壊れていても、読める記録は復元するようにしました。ファイル全体の構造が不正な場合だけ中止し、個別の不正な記録を除いた場合は完了通知に除外件数を表示します。",
      "Chore: 上記で参照されなくなった validateWatchedRecords / validateLikedRecords（内部・非export）を削除。",
      "複数アカウントの高評価を別々に保存する仕組みへの移行は、今回は行いません。カテゴリの保存方法、接続先の権限の分割、未公開の更新履歴の配置も変更していません。"
    ]
  },
  {
    "version": "1.42.2",
    "date": "2026-07-02",
    "summary": "",
    "points": [
      "視聴済み表示から記録した再生回数0の動画を初めて再生すると、回数が2になる問題を修正しました。初回は1、次は2と数え、視聴済み表示を再検出しただけでは0のまま保持します。ランキングの過大集計を防ぎます。",
      "category とは無関係の既存挙動・低影響（db.js のみ変更）。null/undefined フォールバックは 0（移行済みレコードは v2 migration で playCount≥1・normalizeRecord も 0 既定のため実挙動は不変）。",
      "Chore: アイコン刷新（icon16/48/128.png）。旧アイコンは icons/_old_redcircle/（gitignore）に退避。",
      "注記: 本リリースは未タグだった v1.42.0（category 前進キャプチャ）・v1.42.1（category ハードニング・実機スモークPASS済）を含めて v1.42.2 として一括公開。"
    ]
  },
  {
    "version": "1.42.1",
    "date": "2026-06-29",
    "summary": "",
    "points": [
      "カテゴリを保存する際に動画IDを照合し、ページ移動前の動画のカテゴリが混ざる問題を修正しました。IDが一致しない場合や不明な場合は、そのカテゴリを使いません。動画の長さの取得方法は今回変更していません。",
      "既知の非音楽カテゴリに一致した場合だけ、音楽ではないと判断します。日本語などの表示言語、前後の空白、大文字小文字の違いで音楽動画を誤って除外しないようにしました。未知の値は除外の根拠にせず、確認対象として残します。",
      "バックアップを統合するとき、既存の記録でカテゴリが空欄なら補完します。すでにあるカテゴリは上書きしません。",
      "既存の音楽・非音楽の分類結果が変わらないことを確認しました。動画IDが異なる場合や、表示言語・空白・大文字小文字の違いについても検証しています。"
    ]
  },
  {
    "version": "1.42.0",
    "date": "2026-06-29",
    "summary": "",
    "points": [
      "これから記録する視聴履歴に、YouTubeの「音楽」「ゲーム」「教育」「コメディ」などのカテゴリも保存します。",
      "/watch ページの ytInitialPlayerResponse.microformat.playerMicroformatRenderer.category を duration と同じ経路で抽出し、recordCurrentVideo（source=self）で取得。seekbar カード経路は microformat を持たないため未取得（category: ''）",
      "DB（addWatched / normalizeRecord / isValidRecord）に category 文字列フィールドを追加。新規ストア・index は増やさないため IndexedDB のバージョン bump は不要（既存レコードはキー不在＝分析側で空文字フォールバック）。エクスポートは生レコードを直列化するため自動で category が乗る",
      "過去の履歴を一括で読み直してカテゴリを追加することはしません。これから取得できた分を、分析の補助情報として使います。",
      "分析では、ゲーム・コメディ・教育などのカテゴリを音楽ではないことの補助的な根拠にします。「音楽」カテゴリだけでは確定せず、従来の判定も使います。カテゴリがない記録の扱いは変わりません。",
      "分析に「非音楽ジャンル内訳」を追加しました。カテゴリの記録が蓄積するまでは表示を省きます。",
      "content.js / db.js / offscreen.js のみ変更。background.js / analyzer.js / popup.js は変更なし"
    ]
  },
  {
    "version": "1.41.1",
    "date": "2026-06-28",
    "summary": "",
    "points": [
      "Fix: 高評価同期が no-items で失敗する問題を修正（YouTube側の構造変更への追従）",
      "YouTubeが高評価プレイリストの動画項目を旧 playlistVideoRenderer から新 lockupViewModel 構造へ移行したため、extractItemsAndContinuation が項目を抽出できず0件になっていた。lockupViewModel（contentId=videoId / lockupMetadataViewModel.title.content=タイトル / metadataRows のチャンネルリンク=チャンネル名）に対応",
      "静的HTMLに項目が無くても早期returnせず認証browse（VLLL）フォールバックへ流すよう変更（!continuation || !allItems.length で発火）。最終的に0件のときだけ no-items を返す末尾ガードを追加",
      "continuation応答から次ページトークンを取りこぼし2ページ（200件）で止まる問題も修正（stringify+正規表現フォールバックを追加）。これで最大5000件・50ページまで遡れる",
      "同期失敗時に画面メッセージとconsoleへエラー内訳（errors 配列・例: init-browse: http-401）を表示",
      "旧 playlistVideoRenderer 経路・ログイン状態・アカウント検出・アカウント変更検知のロジックは変更なし"
    ]
  },
  {
    "version": "1.41.0",
    "date": "2026-05-22",
    "summary": "",
    "points": [
      "Feature: チャンネルの「動画」タブでも一括「キューに追加」「後で見る」ボタンを表示",
      "@handle/videos / channel/<id>/videos / c/<name>/videos / user/<name>/videos のフィルター行（新しい順/人気の動画/古い順）の右端に、表示中グリッド動画数つきの既存スタイルボタンを追加（フィルター行が無い場合はグリッド先頭にフォールバック）",
      "対象はDOMにレンダリング済みの表示カードのみとし、Shorts / ライブ / プレイリスト・ミックス / 非表示カードは除外",
      "チャンネルページでは現在再生動画のキューシードを行わず、既存 /watch ページの関連動画一括追加動作は維持",
      "Improve: 50件超の一括処理では確認ダイアログに所要見込みと中止方法の注意を追加",
      "Fix: YouTube SPA遷移時に一括ボタンをページ種別に応じて再配置・削除し、チャンネル動画ページと /watch 間で幽霊ボタンが残りにくいよう調整"
    ]
  },
  {
    "version": "1.40.0",
    "date": "2026-05-16",
    "summary": "",
    "points": [
      "Feature: History Viewer に Enrich Credits UI を追加",
      "未割当 creditsRaw を固定ルール、uta-net、MusicBrainz の順に照合し、composer / lyricist / arranger 候補をチャンネル単位タブで確認できるようにした",
      "composer_rules.json を同梱し、fripSide - Topic / Nobuo Uematsu - Topic / YOASOBI - Topic / Berlinist - Topic の4件の固定作曲者ルールを初期収録",
      "uta-net / MusicBrainz fetch は service worker 経由にし、各ソース1req/秒のレート制限を追加",
      "類似度 sim >= 0.95 は自動選択、0.85 <= sim < 0.95 は目視確認用に未選択、sim < 0.85 は非表示",
      "書き戻し前に確定予定JSONを保存できるボタンを追加し、誤確定時のロールバック材料を残せるようにした",
      "Improve: Enrich Credits の書き戻しは既存DBスキーマを変更せず、既存値が空の role フィールドだけを既存 UPDATE_CREDITS RPC 経由で更新",
      "Note: 既存の Fix Credits（概要欄fetch）ルート、content.js、db.js、popup.js、analyzer.js は変更なし"
    ]
  },
  {
    "version": "1.39.0",
    "date": "2026-05-16",
    "summary": "",
    "points": [
      "Feature: content script の watched 判定キャッシュを3層化",
      "watchedPositive は full preload 成功時に全 watched ID を保持し、50,000件超でも cache を破棄しない",
      "recentLookup は positive / negative の直近判定を LRU 20,000件で保持し、未視聴カードの1秒ポーリング中 DB 再照会を TTL 10分で抑制",
      "同じ動画の視聴済み確認が同時に走った場合は、問い合わせをまとめて重複を減らします。",
      "Improve: watched ID preload を DB_GET_WATCHED_IDS_PAGE の paged key load へ変更",
      "1回 8,000件ずつ openKeyCursor で読み込み、巨大配列を offscreen から content へ単発転送しない",
      "120,000件超は警告のみ、200,000件超は partial mode に切替し、読み込んだ positive Set は保持",
      "Improve: import / merge / delete / clear 後に CACHE_INVALIDATED を YouTube タブへ broadcast",
      "small import / delete は patch、merge / clear / large import は reload で content cache を同期",
      "Improve: GET_STATS に cache diagnostics を追加し、popup Settings に cacheMode badge と positive/recent/pages/load time を表示",
      "Note: DB schema は v5 のまま。追加は RPC と content-side cache のみ"
    ]
  },
  {
    "version": "1.38.1",
    "date": "2026-05-13",
    "summary": "",
    "points": [
      "Fix: Fix Durations のパーサー・一時失敗を durationFetchFailed に永続保存しないよう変更",
      "従来は env系（no-youtube-tab / sorry-redirect / proxy-failed / fetch-error / http-429）のみ除外する blacklist 方式",
      "no-duration / empty-html / no-playerResponse 等の一時失敗も保存されてしまい、次回 Fix Durations の対象から永続除外される問題があった",
      "whitelist 方式に変更し、playability-*（age-restricted・removed・private 等）の動画固有の永続失敗のみ保存するよう修正",
      "history.js の in-memory キャッシュ更新も同ロジックに同期",
      "一時的な取得失敗の後も、動画の長さを再取得できるようにしました。"
    ]
  },
  {
    "version": "1.38.0",
    "date": "2026-05-12",
    "summary": "",
    "points": [
      "Feature: watchedVideos DB schema を v5 に更新し、視聴済みレコードへ durationSec を追加",
      "既存 v4 レコードはアップグレード時に durationSec: null を明示セットし、後続バックフィル対象として判定可能にした",
      "durationSec = -1 はライブ動画の対象外マークとして扱う",
      "Feature: 新規視聴記録時に ytInitialPlayerResponse.videoDetails.lengthSeconds 由来の動画長を保存",
      "取得できない場合は従来どおり視聴記録を優先し、durationSec: null のまま保存",
      "Feature: History のメンテナンス操作に Fix Durations を追加",
      "durationSec === null かつ durationFetchFailed 未設定の動画だけを対象に、YouTube watch HTML から lengthSeconds を補完",
      "Fix Credits と同じ並列数2・500ms + jitter のレート設計、abort、sorry-redirect 自動停止に対応",
      "削除済み・非公開・age-gate などの取得失敗は durationFetchFailed に reason を保存し、次回再処理から除外",
      "Feature: Analyzer のチャンネル別・クレジット別ランキングに「合計時間」列を追加",
      "null は合計から除外し、既知値がある行では「うち N件 不明」を併記",
      "全件不明の行は — 表示。列ヘッダクリックで再生数順 / 合計時間順を切替",
      "Fix: 「キューに追加」「後で見る」一括追加ボタンが表示されない不具合を修正",
      "関連動画サイドバーには chip フィルター用などの 0×0 隠しセクション（ytd-item-section-renderer）が先頭に存在し、querySelector が document order で最初の隠しセクション内のカードをアンカーとして拾っていた",
      "findWatchLaterAnchor() を offsetParent !== null で可視カードのみ採用するよう変更",
      "併せて可視セクション側が display: grid の場合に備え、ボタン style に grid-column: 1 / -1 を追加（防御的・grid 外では無害）",
      "Fix: 「キューに追加 (N)」「後で見る (N)」ボタンの件数表示が実際の表示カード数より多い不具合を修正",
      "同じ隠しセクション問題で、findQueueableCards() / findWatchLaterableCards() も可視カードと隠しカードを混ぜてカウントしていた",
      "両関数に card.offsetParent === null のスキップを追加",
      "Fix: ライブ配信動画で <video>.duration === Infinity の判定が到達不能だった問題を修正（Number.isFinite() で先に弾かれていた）",
      "Fix: History viewer の Fix Durations / Fix Credits / Fix Channels / Analyze ボタンをクリックすると currentSort が破壊されて並べ替えが崩れる問題を修正",
      "旧コードは .sort-btn クラス全部にソートハンドラを付け、id 除外で1個ずつガードしていた",
      "data-sort 属性を持つボタンだけにハンドラを限定する方式に変更",
      "Fix: History viewer のメンテナンス補完（Fix Credits / Fix Durations / Fix Channels / Fix force）を相互排他化",
      "いずれかの補完中は他のメンテナンスボタンを無効化し、共有 fixStatus の奪い合いを防止",
      "Fix Credits と Fix Durations の watch HTML 取得を共通キューへ集約し、全体で並列2・500ms + jitter を維持",
      "sorry-redirect 検知時は共有キュー全体を自動停止し、同時実行時もYouTubeセッション保護を優先",
      "Fix: DB v5 マイグレーション時に indexedDB.open() 全体の 5秒 timeout が継続し、大量レコード（~24,000件）の cursor 全件 update が timeout で失敗するリスクを修正",
      "onupgradeneeded が発火した時点（=blocked 状態を抜けた直後）で timer を clearTimeout し、upgrade transaction の完了を待つ",
      "Note: DB v5 へ上げた後は IndexedDB 仕様上 v4 へのDBダウングレードは不可。v1.37.1以前へ戻す場合は事前エクスポートを推奨"
    ]
  },
  {
    "version": "1.37.1",
    "date": "2026-05-02",
    "summary": "",
    "points": [
      "Improve: 推移タブの見え方を改善",
      "外れ値クリップの閾値を「2番目に大きい値 × 1.1」に変更（従来: P95 × 1.5）。2番手の日が常に完全表示されるため日々の変動が見やすくなる",
      "発動条件を「最大値 ≥ 2番目 × 1.8」に変更（従来: 最大値 > P95 × 3）",
      "データ蓄積期間が選択範囲より短い場合は自動的に「全期間」表示に切替（初期表示時のみ）"
    ]
  },
  {
    "version": "1.37.0",
    "date": "2026-05-02",
    "summary": "",
    "points": [
      "Feature: Analyze に「推移」タブを追加",
      "累計総視聴数の推移（折れ線グラフ）",
      "日別 新規視聴数（棒グラフ・firstWatchedAt ベース）",
      "KPI: 累計 / 今月の新規 / 今日（新規/再視聴）",
      "期間切替: 30日 / 90日 / 1年 / 全期間",
      "Feature: 日別グラフに外れ値圧縮機能を追加",
      "一括取り込み等のスパイクで他の日が潰れる問題を解決",
      "P95×1.5 を上限としてバーをクリップし、上に実数を ↑10,234 形式で表示",
      "最大値が P95×3 を超える場合のみ自動発動。チェックボックスでON/OFF切替可能",
      "Chore: Chart.js v4.4.7 をローカルバンドル（MV3 CSP対応）"
    ]
  },
  {
    "version": "1.36.0",
    "date": "2026-04-29",
    "summary": "",
    "points": [
      "Feature: Export schema v2 を導入",
      "watchedVideos / likedVideos / likedSyncMeta / counts を含むv2 envelopeへ更新",
      "Import側は v1 raw array / v1 envelope (records キー) / v2 envelope すべてに対応",
      "Export側の records alias は廃止（ファイルサイズ約半減・25MB→13MB）。旧v1.35.0以前へのダウングレードが必要な場合は手動で watchedVideos を抜き出すこと",
      "Improve: Auto Backup / Backup Now / 手動Exportを offscreen Blob URL + chrome.downloads.download 経路へ統合",
      "大容量JSONをbase64 data URL化せず、23,000件級バックアップのURL膨張を回避",
      "ダウンロード完了または中断を chrome.downloads.onChanged で検知してからBlob URLをrevoke",
      "失敗理由を chrome.storage.local.lastBackupError に保存",
      "Improve: Popup Settingsで最終バックアップ成功日時・件数・最後の失敗理由を表示",
      "Fix: Export envelope の appVersion が unknown になる問題を修正（backgroundから明示的に渡すよう変更）",
      "Improve: history viewer / popup UI を全面リデザイン",
      "ライト基調（オフホワイト + ネイビーアクセント）に変更、prefers-color-scheme: dark で自動切替",
      "ツールバーを「探す / 並べる・絞る / メンテナンス」の3行構成に再編",
      "CSS変数で配色トークン化、絵文字ゼロのモノトーン設計",
      "Improve: Analyzeクレジットタブの「名義同一」列を「セルフアレンジ曲」に改名",
      "作曲・編曲タブのみ集計対象とし、作詞・未割当タブでは em ダッシュ表示（指標として意味を成さないため）",
      "Improve: Analyze「おすすめ用プロンプト」をブラッシュアップ",
      "用語注釈追加（Topic / 自編曲率 / クレジット率）",
      "多様性要件（裏方クレジット系最低3名、別ジャンル最低2名）",
      "推薦根拠の4観点を明示（共通作家・楽曲構造・コミュニティ・歌詞テーマ）",
      "ハルシネーション対策と確度ラベル、YouTube検索URL生成を要件化",
      "Note: DB schema は v4 のまま。likedVideos複合キー化とCache LRUは後続PRで対応予定"
    ]
  },
  {
    "version": "1.35.0",
    "date": "2026-04-28",
    "summary": "",
    "points": [
      "Feature: IndexedDB owner を YouTube content script から extension offscreen document へ移動",
      "offscreen permission と offscreen.html / offscreen.js を追加",
      "GET_STATS / EXPORT_DATA / IMPORT_DATA / MERGE_IMPORT / DELETE_VIDEO / liked 系 / Fix Credits DB 更新を background → offscreen DB RPC に変更",
      "content script から db.js injection を削除し、content.js は DBClient 経由でDB操作",
      "Feature: v1.34.x 以前の youtube.com origin IndexedDB から extension origin DB へ初回移行",
      "更新後、未移行なら最初に開いた YouTube タブで旧DBの watched / liked をexportし、offscreen DBへ取り込み",
      "衝突時は旧DB側レコードを優先し、旧DB自体は削除しない",
      "YouTubeタブ未起動時は popup に初回同期案内を表示",
      "Improve: Popup件数表示、History Viewer、手動Export、Backup Now が YouTube タブ無しでも DB を読める経路へ移行",
      "Note: DB schema は v4 のまま。DB v6 / Export schema v2 / Blob URL backup / Cache LRU は後続PRで対応予定"
    ]
  },
  {
    "version": "1.34.4",
    "date": "2026-04-27",
    "summary": "",
    "points": [
      "Feature: Analyzerクレジットタブに「未割当」ボタンを追加",
      "Phase B · 区切り解析で取得した creditsRaw のうち、役割が確定しなかったレコード（978件相当）を可視化",
      "名前単位で再生数集計・絞り込み検索に対応",
      "一般含めるトグル・名前フィルタ・Topic/Generalフィルタは既存と共通",
      "Improve: splitCreditField が U+00B7 (·) も区切り文字として認識するよう変更（従来は U+30FB ・ のみ）"
    ]
  },
  {
    "version": "1.34.3",
    "date": "2026-04-27",
    "summary": "",
    "points": [
      "Fix: Fix Credits の取得ペースを下げて bot 判定回避を強化",
      "並列数 3 → 2 に削減",
      "各 worker でフェッチ完了後に 500ms ± 200ms ジッターのウェイトを挟む",
      "実効レート: 約 4 req/秒（従来は無遅延で 3 同時）",
      "7,500件級の一括処理で実セッションが「動画再生不可」になる症状の対策"
    ]
  },
  {
    "version": "1.34.2",
    "date": "2026-04-27",
    "summary": "",
    "points": [
      "Fix: Fix Credits の対象選定ロジックで、creditsRaw を持つ動画も「処理済」として除外",
      "従来は composer / lyricist / arranger のいずれかが空なら対象に含めていたため、Phase B で · 区切り異名パターンを creditsRaw に保存した動画（978件＋部分的に1,715件）が毎回再処理されていた",
      "再フェッチしても同じ説明文から同じ結果しか得られないため無駄",
      "役割フィールド or creditsRaw のいずれかに値があれば対象外に変更"
    ]
  },
  {
    "version": "1.34.1",
    "date": "2026-04-27",
    "summary": "",
    "points": [
      "Fix: 過去バージョンで保存された URL/Twitter ハンドル混入レコードを自動クリーンアップ",
      "例: composer=\"KARUT (Twitter: https://twitter.com/triplebullets)\" → KARUT",
      "約368件相当（全クレジット記録の4.6%）が twitter.com https://... 等を含んだまま保存されていた",
      "次回 Fix Credits 実行開始時にワンタイムで cleanCreditLine を全レコードに再適用",
      "chrome.storage.local のフラグで二重実行防止",
      "Improve: cleanCreditLine を強化",
      "末尾のダッシュ・中黒（- – — ·）と空白を除去（URL剥離後の残骸対応、例: Foo - → Foo）",
      "スプレッドシートエラーリテラル #N/A #REF! および単独 - は空文字に変換",
      "日本語長音符「ー」や K-On! の中間ハイフン、[Alexandros] のような角括弧バンド名は保持",
      "Improve: Topic · 区切り行のフィールド分割で、単独 - – — のフィールドを creditsRaw から除外"
    ]
  },
  {
    "version": "1.34.0",
    "date": "2026-04-26",
    "summary": "",
    "points": [
      "Feature: Topicチャンネルの · 区切りクレジット行を解析（Phase B）",
      "新フィールド creditsRaw を追加。· 区切りの全名前を重複排除して保存（役割不明）",
      "同名検出: · 区切り全要素が同一人物の場合のみ composer/lyricist/arranger に同名割当（誤割当ゼロ）",
      "例: Aiobahn · Aiobahn, Yoko Shimomura ×3, Endorfin. ×4 → 全役割同人物として確定",
      "異なる名前混在の場合は creditsRaw のみ保存（位置ベース分配は配給会社依存で危険なため見送り）",
      "検証20サンプル中、ROLE割当8件・creditsRaw保存7件・情報なし4件",
      "Improve: Author ラベルを lyricist キーワードに追加（Universal Music系列で使われる作詞表記）",
      "Improve: 既存DB上で「クレジットなし」と判定済みの動画は v1.34.0 以降の Fix Credits（チェック済スキップOFF）で再走査することで新パーサが適用される"
    ]
  },
  {
    "version": "1.33.0",
    "date": "2026-04-26",
    "summary": "",
    "points": [
      "Improve: Fix Credits の解析を行ベース＋複合ラベル対応に刷新",
      "Composer, Writer: 麗（カンマ複合）→ composer/lyricist 両方に割当",
      "Composer Lyricist: Daichi Yoshioka（スペース複合）→ 両方に",
      "Recording Arranger:（接頭辞付き）→ arranger に",
      "同役割で複数行ある場合はカンマ区切りで連結",
      "役割キーワード辞書を拡張（songwriter / writer / music composer / 作曲家 等）",
      "既存ラベル形式（作曲： Composer: Music:）は完全互換",
      "既存DB上で「クレジットなし」と判定済みの動画には適用されない。再走査するには creditsCheckedAt をスキップせず Fix Credits を回す必要あり",
      "Topicチャンネルの · 区切り型は引き続き未対応（Phase B で creditsRaw フィールド追加予定）"
    ]
  },
  {
    "version": "1.32.0",
    "date": "2026-04-26",
    "summary": "",
    "points": [
      "Feature: Fix Credits の失敗理由を videoId ごとに永続化（取得率改善のためのデータ収集）",
      "新フィールド creditsFetchFailReason / creditsFetchAttemptedAt を追加",
      "環境系理由（no-youtube-tab / sorry-redirect / proxy-failed）は動画固有の問題ではないため記録対象外",
      "成功時（updateCredits / markCreditsChecked）は過去の失敗理由をクリア",
      "creditsCheckedAt は失敗時にスタンプしないため、次回 Fix Credits で再試行される",
      "エクスポート/マージインポートのスキーマも追従",
      "後続バージョンで history.html に内訳分析タブを追加予定"
    ]
  },
  {
    "version": "1.31.4",
    "date": "2026-04-26",
    "summary": "",
    "points": [
      "表示の安全性、バックアップの復元、高評価同期の安定性を改善しました。",
      "XSS耐性: Analyzer/Popup/Historyの動的レンダリングを innerHTML → DOM API + textContent に置換",
      "外部検索リンクに rel=\"noopener\" 追加",
      "動画リンク生成で videoId を encodeURIComponent（URL injection防止）",
      "EXPORT_DATA がエラー時に空配列でなく {__error, message} を返すよう統一（背景・history・popup）",
      "mergeImport が既存レコードに不足する firstWatchedAt・credit系フィールドを補完",
      "高評価再同期時に既存 likedAt を上書きしない（並び順維持）",
      "高評価同期前に videoId 重複排除",
      "README/privacy.html を v1.31.x の機能（IndexedDB/日次バックアップ/Fix Credits/高評価同期/contextMenus権限/認証付き同一オリジン通信）に追従"
    ]
  },
  {
    "version": "1.31.3",
    "date": "2026-04-26",
    "summary": "",
    "points": [
      "Fix: 高評価プレイリスト（LL）ページングの本格修正",
      "原因1: 認証ヘッダ不足。LL は private playlist のため Authorization: SAPISIDHASH が必須",
      "原因2: X-YouTube-Client-Version / X-Origin / X-Goog-AuthUser ヘッダ不足でinnertube APIに拒否される",
      "原因3: 初期HTMLに continuation token が無く、初回 browse?browseId=VLLL POSTで取得する設計が必要",
      "原因4: 2024+ で continuation が commandExecutorCommand.commands[].continuationCommand.token にラップされる新形式があり、直接 .continuationCommand.token 参照だと取りこぼす（yt-dlp PR #12777）",
      "修正:",
      "content.js に computeSapisidHash() 追加（SAPISID Cookie + SHA-1 で SAPISIDHASH timestamp_hash ヘッダを生成）",
      "FETCH_INNERTUBE_BROWSE でAuthorization・X-YouTube-Client-Name/Version・X-Origin・X-Goog-AuthUser を送信",
      "syncLikedPlaylist で初期HTMLに continuation が無い場合 browseId: VLLL で初回POSTを実行",
      "continuation抽出を再帰的に行い commandExecutorCommand 配下も走査",
      "参考: yt-dlp _tab.py の generate_api_headers / Issue #8732 / Issue #25175"
    ]
  },
  {
    "version": "1.31.2",
    "date": "2026-04-26",
    "summary": "",
    "points": [
      "Fix: continuation token抽出のフォールバックを追加",
      "標準パスの continuationItemRenderer が見つからない場合、stringify(ytInitialData) および raw HTML 全体を正規表現でスキャン",
      "既知の構造変化に追従"
    ]
  },
  {
    "version": "1.31.1",
    "date": "2026-04-26",
    "summary": "",
    "points": [
      "Fix: ページング取得が初回100件で止まる問題を修正",
      "原因: continuation API への送信 context が最小構成 (client.clientName/clientVersion) で、YouTube側がリクエストを拒否していた可能性",
      "修正: HTMLから INNERTUBE_CONTEXT フルオブジェクトをbalanced-brace抽出して送信",
      "同期完了時に diagnostics（continuation検出有無・apiKey有無・context有無）を console に出力"
    ]
  },
  {
    "version": "1.31.0",
    "date": "2026-04-26",
    "summary": "",
    "points": [
      "Feature: 高評価プレイリストのページング対応（過去分まで遡れる）",
      "youtubei/v1/browse API のcontinuation tokenを使って2ページ目以降を取得",
      "最大50ページ（≒5000件）まで自動取得",
      "HTMLから INNERTUBE_API_KEY / INNERTUBE_CLIENT_NAME / INNERTUBE_CLIENT_VERSION を抽出してbrowse APIへ",
      "content.js に FETCH_INNERTUBE_BROWSE 中継ハンドラ追加",
      "同期完了メッセージにページ数・警告件数を表示",
      "取得時間目安: 数十秒〜2分（件数による）"
    ]
  },
  {
    "version": "1.30.2",
    "date": "2026-04-26",
    "summary": "",
    "points": [
      "Fix: DB読み込み無限フリーズ時のフェイルセーフを追加",
      "openDB に5秒タイムアウト → 旧バージョン接続を握ったタブが居る場合に明示的にreject",
      "EXPORT_DATA エラーをhistory.jsで __error 形式で受け取り、復旧手順を画面に表示",
      "旧Y2Tubeタブが古い content.js を保持している環境向けに、画面上で「すべてのYouTubeタブを閉じる→拡張リロード→YouTubeを開く→History再読込」の手順を案内"
    ]
  },
  {
    "version": "1.30.1",
    "date": "2026-04-26",
    "summary": "",
    "points": [
      "Fix: v1.30.0 で発生したDB読み込みのフリーズ問題を修正",
      "原因1: DBスキーマアップグレード(v3→v4)時に onversionchange ハンドラが無く、古いタブの旧バージョン接続が残ったままで新しいタブの open がブロックされ続ける",
      "原因2: Analyzer の高評価データ取得 (GET_LIKED) が background→content.js に中継されておらず、応答がない",
      "修正:",
      "db.js に onversionchange ハンドラ追加（既存接続が自動でcloseしてアップグレードを通す）",
      "background.js に GET_LIKED GET_LIKED_STATS CLEAR_LIKED の中継を追加",
      "analyzer.js の loadLiked に3秒タイムアウト追加（YouTubeタブ未起動でもAnalyzerが固まらない）"
    ]
  },
  {
    "version": "1.30.0",
    "date": "2026-04-26",
    "summary": "",
    "points": [
      "Feature: 高評価（LL）プレイリスト同期機能を追加",
      "Analyzerに「高評価」タブ追加。「高評価を同期」ボタンで youtube.com/playlist?list=LL から直近100件を取得しIndexedDBに保存",
      "DBバージョン 3 → 4。新ストア likedVideos（videoId, title, channel, likedAt, accountId, syncedAt, playlistIndex）",
      "アカウント変更検知：chrome.storage.local.likedSyncMeta に前回のアカウント情報を保存し、別アカウントの高評価が混ざる前に確認ダイアログを表示",
      "おすすめ用プロンプトに「高評価Top30アーティスト」セクション追加",
      "動作には YouTube タブを開いた状態が必要（既存の Fix Credits と同じ仕組み）",
      "※初回ページ（≒最近の高評価100件）のみ。ページング対応は次バージョン予定"
    ]
  },
  {
    "version": "1.29.1",
    "date": "2026-04-26",
    "summary": "",
    "points": [
      "Fix: Fix Credits 抽出時に Twitter URL・括弧内URLをクリーンアップ",
      "parseCreditsFromDescription で (Twitter: https://...) 等を抽出時点で除去",
      "Analyzer 側のサニタイズと二重ガード（既存データもAnalyzer側で除外される）",
      "今後 Fix Credits を再実行した videoId からはノイズが入らなくなる"
    ]
  },
  {
    "version": "1.29.0",
    "date": "2026-04-26",
    "summary": "",
    "points": [
      "Improve: Analyzer「次に聴くべきアーティスト」プロンプトを大幅刷新",
      "旧「音楽系と思われる一般チャンネル Top15」はクレジット紐づき率40%以上＆5件以上の条件で再フィルタ → 実況・ラジオ等の混入を排除",
      "作曲家 Top20・編曲家 Top10 をプロンプトに追加（自編曲率も併記）",
      "作曲家名の Twitter URL・括弧崩れ等のノイズをサニタイズ",
      "「直近の傾向 Top15」（視聴期間後半1/3）を追加",
      "プロンプト末尾に「既出は除外」「作家性も対象」等の制約を明示"
    ]
  },
  {
    "version": "1.28.1",
    "date": "2026-04-20",
    "summary": "",
    "points": [
      "Improve: Analyzer「クレジット」パネルの絞り込みUIをシンプル化",
      "全体 / Topic / 一般 の3ボタン → 一般も含める チェックボックスに変更",
      "デフォルトは Topic のみ（OFF）、チェックON で一般も合算",
      "同一行に集中していたボタンが減り、作曲/作詞/編曲タブとの競合も解消"
    ]
  },
  {
    "version": "1.28.0",
    "date": "2026-04-20",
    "summary": "",
    "points": [
      "Feature: Fix Credits を一般チャンネル（MV・公式配信など）にも拡張",
      "ツールバーに 一般も含める チェックボックス追加（デフォルトOFF＝従来通りTopicのみ）",
      "抽出は既存の「ラベル付き行のみ」正規表現を流用 → 誤検出を最小化",
      "DB に creditsSource（'topic' | 'general'）フィールド追加 → 抽出元を記録",
      "Analyzer「クレジット」パネルに 全体 / Topic / 一般 の絞り込みトグル追加",
      "既存データ（creditsSource 未記録）は channel 名から後方互換で推定"
    ]
  },
  {
    "version": "1.27.3",
    "date": "2026-04-20",
    "summary": "",
    "points": [
      "Improve: Fix Credits に「チェック済みスキップ」トグル追加（デフォルトON）",
      "DBに creditsCheckedAt（スキャン日時）フィールド追加",
      "取得成功時（情報有り/無し問わず）にタイムスタンプを記録",
      "トグルON時は前回スキャン済みのvideoIdを対象から除外 → 再実行が軽くなる",
      "新メッセージ MARK_CREDITS_CHECKED（no-credits時に呼ばれる）"
    ]
  },
  {
    "version": "1.27.2",
    "date": "2026-04-20",
    "summary": "",
    "points": [
      "Fix: Fix Credits が Google の bot 検知（google.com/sorry/index リダイレクト）で全件失敗する問題を修正",
      "watch HTML 取得を拡張オリジン直接 fetch から content script 経由プロキシ に変更",
      "YouTubeタブのCookie付き same-origin リクエストとして飛ぶためbot検知されにくい",
      "新メッセージ FETCH_WATCH_HTML（content.js がfetch実行しHTMLを返す）",
      "sorry-redirect 検知で バッチ自動停止（レート制限を深掘りしないため）",
      "Fix Credits ボタンが処理中は 「■ 中止」 に切替、クリックで即停止",
      "完了ステータスに「 自動停止」「⏸ 中止」の区別を表示",
      "実行前確認ダイアログに「YouTubeタブを開いたままに」の注意書き追加"
    ]
  },
  {
    "version": "1.27.1",
    "date": "2026-04-20",
    "summary": "",
    "points": [
      "Improve: Fix Credits の診断強化",
      "失敗を「情報なし（クレジット行がそもそも無い）」と「取得失敗（HTTP/redirect/DB）」に分類表示",
      "HTMLスライス窓を 20,000→100,000 文字に拡大（keywords等で押し出されるケース対策）",
      "抽出ラベル拡張（Music / Composed by / Written by / Arranged by / Composition 等）",
      "並列数 5→3 に抑制（スロットリング回避）",
      "完了時に失敗理由の内訳をステータスバー＋コンソールに出力"
    ]
  },
  {
    "version": "1.27.0",
    "date": "2026-04-20",
    "summary": "",
    "points": [
      "Add: Topic動画のクレジット（作曲・作詞・編曲）補完機能",
      "Fix Credits ボタン：Topicチャンネルの動画のみを対象にwatchページ概要欄から Composer: Lyricist: Arranger: を抽出",
      "DBスキーマv3：composer / lyricist / arranger フィールド追加",
      "Analyzeに「クレジット」タブ新設：作曲/作詞/編曲の切替＋名義同一率（作曲者＝編曲者）表示",
      "background.js で並列5本の watch HTML fetch（Fix Channelsと同構造）"
    ]
  },
  {
    "version": "1.26.1",
    "date": "2026-04-18",
    "summary": "",
    "points": [
      "Improve: History Harvest の状態表示を強化",
      "走行中: 赤い点滅ドット＋Running · +N / M · idle K/6（停止まで何回残か可視化）",
      "自動停止: 緑バナー 完了（履歴末尾） を表示",
      "手動停止: 灰バナー ⏸ 停止 を表示"
    ]
  },
  {
    "version": "1.26.0",
    "date": "2026-04-18",
    "summary": "",
    "points": [
      "Add: History Harvest モード（Settingsでトグル）",
      "履歴ページ右下に ▶ Start Harvest ボタンを表示",
      "実行中: サムネイル画像を非表示にして読込コストを削減＋自動スクロールでYouTubeの無限スクロールをトリガ",
      "スキャン済みカードをDOMから即削除してページ長を一定に保ち、Chromeクラッシュを回避",
      "95%以上視聴のみをDBに取り込み（既存の判定ロジックをそのまま利用）",
      "新規6連続0件で自動停止 / ■ Stop で任意停止",
      "OFF時は完全に非表示（通常の履歴閲覧に影響なし）"
    ]
  },
  {
    "version": "1.25.0",
    "date": "2026-04-17",
    "summary": "",
    "points": [
      "Add: 視聴済みDBへの新規取り込みを画面右下にトースト表示（+N件 視聴済みに取り込み）",
      "発火: シークバー検知（おすすめ・検索結果・視聴ページ等）および履歴ページのバッチ取り込み",
      "連続取り込みは件数を加算し、3秒静かになるとフェードアウト",
      "Internal: WatchedDB.addWatched() が { isNew } を返すよう変更（既存record時は発火しない）"
    ]
  },
  {
    "version": "1.24.3",
    "date": "2026-04-17",
    "summary": "YouTube側で破棄されMutationObserverが無効化してボタン消失",
    "points": [
      "Fix: 「キューに追加」ボタンが定期的に消える問題を修正",
      "firstCard セレクタの緩いfallbackを廃止し findWatchLaterAnchor() に統一",
      "旧: 関連動画コンテナ外の yt-lockup-view-model を拾うと、観測対象の親ノードが",
      "既存ボタン再配置時に親ノードの違いも検知してObserverを再設定",
      "SPAナビ完了時にも ensureQueueAllButton() を呼ぶよう追加"
    ]
  },
  {
    "version": "1.24.0",
    "date": "2026-04-16",
    "summary": "",
    "points": [
      "Improve: Aboutバージョン表示を chrome.runtime.getManifest().version で動的取得に変更",
      "Improve: Export形式をversioned envelope（schemaVersion, exportedAt, appVersion, count, records）に変更",
      "旧形式（raw array）のインポートは引き続き互換あり",
      "Improve: Import時にレコードの型を正規化（videoId/title/channel/watchedAt等の型チェック）",
      "Improve: 履歴ページからのImport時、セクションヘッダーの日付（今日/昨日/4月14日等）をwatchedAtに使用",
      "旧: 取り込み時点のDate.now() → 新: 実際の視聴日に近い日付を保持",
      "Fix: Watch Later の findWatchLaterAnchor() から /watch 以外の到達不能分岐を削除"
    ]
  },
  {
    "version": "1.23.9",
    "date": "2026-04-16",
    "summary": "",
    "points": [
      "Fix: キューに追加・後で見るボタンがYouTubeのDOM入れ替えで消える問題を修正",
      "ボタン挿入後、親要素をMutationObserverで監視し削除検知後100ms以内に自動再挿入",
      "旧: recoInterval（最大1秒）まで消えたまま → 新: ほぼ即時復元"
    ]
  },
  {
    "version": "1.22.4",
    "date": "2026-04-15",
    "summary": "",
    "points": [
      "Fix: Queue All で関連動画が現在再生中の動画より上に追加されるのを修正",
      "処理開始時にまず現在再生中の動画をキューに追加してシード（seedQueueWithCurrentVideo()）",
      "以降の関連動画は現在の動画の下に順次追加される"
    ]
  },
  {
    "version": "1.22.3",
    "date": "2026-04-15",
    "summary": "",
    "points": [
      "Fix: Queue All で全件失敗していた問題を修正",
      "新UIのメニュー項目 yt-list-item-view-model をセレクタに追加（旧UIの tp-yt-paper-item のみヒットしなくなっていた）",
      "クリックターゲットを内側の button / [role=\"menuitem\"] / .yt-list-item-view-model-wiz__container に変更"
    ]
  },
  {
    "version": "1.22.2",
    "date": "2026-04-15",
    "summary": "",
    "points": [
      "Fix: Queue Allボタンが縦方向に引き伸ばされるビジュアル崩れを修正",
      "親要素のflex/grid stretchを回避するため、最初の関連動画カードの直前に挿入する方式に変更",
      "ボタン自体にmax-height / flex:0 0 auto / align-self:flex-start を明示"
    ]
  },
  {
    "version": "1.22.1",
    "date": "2026-04-15",
    "summary": "",
    "points": [
      "Fix: Queue All が新UI（yt-lockup-view-model）で動作しない問題を修正",
      "kebabボタンのセレクタに aria-label=\"その他の操作\" / More actions を追加",
      "狭いウィンドウ幅でQueue Allボタンが表示されない問題を修正",
      "anchor候補に #secondary-inner / #secondary を追加、最終フォールバックでカードの親要素を使用"
    ]
  },
  {
    "version": "1.22.0",
    "date": "2026-04-15",
    "summary": "",
    "points": [
      "Queue All 機能追加",
      "watchページの関連動画サイドバー上部に「⏭ キューに追加 (N)」ボタンを挿入",
      "クリックで表示中の関連動画を順次キューに追加（各カードの「︙」メニュー→「キューに追加」を自動操作）",
      "Shorts / Live配信 / 視聴済みで非表示にされた動画は自動スキップ",
      "処理中は「追加中 N/M」表示、クリックで中止可能",
      "関連動画リストが増えた時点でボタンラベルの件数も自動更新"
    ]
  },
  {
    "version": "1.21.0",
    "date": "2026-04-15",
    "summary": "",
    "points": [
      "Music Taste Analyzer を history.html に統合",
      "Analyze ボタンで分析ビューに切替",
      "アーティスト（-Topic）/ 全チャンネル / キーワード / おすすめ用プロンプト の4タブ",
      "Topic検索 / YT検索 / 類似検索 のワンクリックリンク",
      "プロンプトTop40アーティスト+Top15一般チャンネルを使っておすすめを取得"
    ]
  },
  {
    "version": "1.20.1",
    "date": "2026-04-14",
    "summary": "",
    "points": [
      "埋め込み禁止動画（oEmbed 401/403）のフォールバック対応",
      "fetchWatchPageMeta(): watchページHTMLから ytInitialPlayerResponse.videoDetails の title/author を抽出",
      "fetchVideoMeta() で oEmbed → HTML の順に試行",
      "公式MV・年齢制限・生配信アーカイブ・CM動画等も補正可能に"
    ]
  },
  {
    "version": "1.20.0",
    "date": "2026-04-14",
    "summary": "",
    "points": [
      "録画時タイトル/チャンネルの取得を堅牢化",
      "backfillTitleChannel() を新設：0.5秒間隔で最大12秒 DOM一致を待ち、タイムアウト時は oEmbed API にフォールバック",
      "recordCurrentVideo(): DOM不整合 or 空フィールド時に backfill 予約",
      "視聴開始時の backfill も同関数に統合（単発setTimeoutから堅牢な再試行へ）",
      "シークバー検知経路でカードからtitle/channelが取れなかった場合もoEmbed補完"
    ]
  },
  {
    "version": "1.19.2",
    "date": "2026-04-14",
    "summary": "",
    "points": [
      "Fix: oEmbed URLの url= パラメータ未エンコードで全件失敗していたバグ修正",
      "エラー時にconsole.warnで詳細を出力"
    ]
  },
  {
    "version": "1.19.1",
    "date": "2026-04-14",
    "summary": "",
    "points": [
      "Fix Channels の進捗をストリーム表示（chrome.runtime.Port）",
      "ステータス欄に「残りN/総件数（更新X / 失敗Y）」をリアルタイム更新",
      "No Channel フィルタ有効時は、補完できた行から即座に一覧から消える"
    ]
  },
  {
    "version": "1.19.0",
    "date": "2026-04-14",
    "summary": "",
    "points": [
      "チャンネル名の補正機能を追加（YouTube oEmbed API経由）",
      "Fix Channels: チャンネル未記録エントリをoEmbedで補完",
      "Fix (force): 表示中エントリをoEmbedで上書き補正（誤登録の修復用）",
      "db.js updateTitleAndChannel(..., force) で強制上書きをサポート",
      "background.js で並列5本の oEmbed fetch（レート制限対策）"
    ]
  },
  {
    "version": "1.18.1",
    "date": "2026-04-14",
    "summary": "",
    "points": [
      "history画面に「No Channel」フィルタ追加（チャンネル未記録エントリの洗い出し用）"
    ]
  },
  {
    "version": "1.18.0",
    "date": "2026-04-14",
    "summary": "",
    "points": [
      "Fix: 再生履歴に誤ったチャンネル名が登録されるバグを修正",
      "SPA自動再生時のURL/DOMレースを watchMetadataMatches() でガード",
      "getWatchPageChannel() を ytd-watch-metadata / #owner 配下に限定（サイドバー推奨の誤拾い防止）",
      "DOM不整合時は videoId のみ記録し、DOM安定後に backfill"
    ]
  }
];
