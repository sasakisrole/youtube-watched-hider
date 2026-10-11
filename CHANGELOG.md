# Changelog

## v1.60.92 (2026-10-12)

- Clicking the dimmed area outside the External DB enrichment window closes it, like the close button. Generated candidates and selections are kept. A text selection dragged out of the window does not close it.

## v1.60.91 (2026-10-12)

- The External DB enrichment window now fills the browser window instead of stopping at 1180 x 860 px, and the value and source columns widen with it.
- Its table headers read 役割 / 出所 / 一致度 in Japanese, and MusicBrainz details (match type and review reasons such as "version-mismatch") are shown in Japanese.

## v1.60.90 (2026-10-12)

- External DB enrichment shows the source as "固定ルール", "同一楽曲の別動画" or "MusicBrainz" in Japanese instead of "rule" or "same-song", and channel rules show their evidence in Japanese when the browser is in Japanese.

## v1.60.89 (2026-10-12)

- Each description read now records the version of the credit reader used. Refetching a channel in Data repair reads only videos with an empty role that the current reader has not read yet, so instrumental tracks with a filled composer are not read again on every run. Videos read before this version are read once more.
- The reader version survives backup export and import; older backups still import.

## v1.60.88 (2026-10-12)

- A ranking banner such as "**** 2020年6月度 YouTube動画利用数1位 ****" is no longer read as a song heading. It made the credits below it look like another song's, so OpenTracks videos with such a banner stayed blank.

## v1.60.87 (2026-10-12)

- Move the channel refetch from the fill row into Data repair, with its own "Refetch credits for this channel" button and a note on when to use it. The fill-row "Fill credits from description" again follows "Skip checked" and "Include general" only.

## v1.60.86 (2026-10-11)

- "Fill credits from description" can be limited to one channel. Type or pick a channel name and only its videos with an empty role are read again, ignoring "Skip checked" and "Include general". Use it to refill videos read before a parser fix.
- Read colonless credit lines such as "Music & Lyrics by Name", "Music by Name" and "Arranged by Name". Lines such as "Original by", "Remix by" or "Illustration by" are not credits.
- A handle after a credited name ("Name @handle") is dropped from the saved name.
- Add channel composer rules for 19 single-composer channels (for example Masafumi Takada, Toby Fox, a_hisa, Yuki Kajiura, Sakuzyo). A rule now proposes its composer even when the description has no credit line; those videos are not looked up on MusicBrainz. Rule proposals are still reviewed before saving.

## v1.60.85 (2026-10-11)

- The Analyze stat tile "Music plays" is now "Songs (Topic)". It counts Topic channel videos, not plays.
- The recommendation prompt shows video counts instead of play counts in its artist, composer, arranger, liked and music channel lists, so the AI does not read them as "listened N times".

## v1.60.84 (2026-10-11)

- Read composer credits written as "作（編）曲 : Name" (OpenTracks / DOVA-SYNDROME) and "作・編曲: Name", crediting both composer and arranger.
- Keep a credited name followed by a link in parentheses, such as "Composer: Name (X: https://...)". Previously the link ended the name and nothing was saved.
- Read a whole line "Composer - Name" as a credit. A dash elsewhere in a line is still not treated as a label.
- Videos already read with nothing found are not read again for 180 days or more, so they fill in only after their credits are fetched again with "Skip checked" turned off.

## v1.60.83 (2026-10-11)

- Manual review by name now includes songs with some roles already filled, keeping other unassigned names available after the first save. A name listed several times in the Topic credit line stays available until it fills that many roles (for example composer and lyricist); performer or label names are excluded.
- Bulk saving fills only an empty chosen role. Existing values and sources stay unchanged; the result counts unsaved songs and explains when the chosen role was already filled.

## v1.60.82 (2026-10-11)

- Videos whose credits were completed by hand stay in manual review by video, so their manual entries can still be edited or removed after the page is reopened.

## v1.60.81 (2026-10-11)

- Designate a name as a performer or label in manual review by name. It moves out of unknown roles into the corresponding analysis list without changing saved composer, lyricist or arranger credits. Undo designations from the designated names list.
- Name designations survive extension reloads and backup export/import. Older backups remain supported.

## v1.60.80 (2026-10-11)

- Copy matching unassigned names from another channel only when the song title and duration match and all matching donors agree on the role. Other names in donor credits are not copied.
- Group manual credit review by name, with song counts and reference roles from other songs. Choose a role and save it only on checked songs; no role is selected automatically.

## v1.60.79 (2026-10-11)

- Move "Refetch channel names" from the fill-in row to Data repair, since it overwrites saved channel names rather than filling empty ones. Data repair stays open while it runs so its stop button remains reachable.

## v1.60.78 (2026-10-11)

- The proposals-to-review scope checks only videos with a kept proposal or a check that recorded one, instead of revisiting every video held before v1.60.77.

## v1.60.77 (2026-10-11)

- The held recheck scope is split into three: proposals to review, held credits that could not be read, and held videos with no credit in the description. Each check now records why a video stays held, so a scope revisits only its own videos; videos checked before this version are revisited once by every held scope.

## v1.60.76 (2026-10-11)

- A proposal kept from an earlier recheck no longer counts as checked on the reopened page, so its video is fetched again when due and an outdated proposal is replaced.

## v1.60.75 (2026-10-11)

- A credit copied from another video of the same song is cleared, like a description credit, when it carries another work's singer note and the video is not a song (for example an endurance clip). It was only trimmed before, keeping the wrong composer.

## v1.60.74 (2026-10-10)

- Saved credit rechecks use the matching song section before cleaning old values, and hold ambiguous multi-song credits. Compound music, lyrics and arrangement labels are read together.
- Typo annotations no longer add another contributor. Japanese spellings with a confirmed shared MusicBrainz artist identity are combined while preserving the credited Japanese spelling.
- Instrumental and off-vocal titles keep their saved lyricists during MusicBrainz rechecks.

## v1.60.73 (2026-10-10)

- The saved credit recheck also stores participants (part arrangers) from each description it reads, so no separate pass over the whole history is needed. Composer, lyricist and arranger are still never changed by a recheck; the summary reports how many participants were saved.

## v1.60.72 (2026-10-10)

- Move the participants-only option next to the other enrichment options and shorten its label; the full explanation is in its tooltip.

## v1.60.71 (2026-10-10)

- Opening the analysis folds the data management panel so the analysis starts right below the search box; closing it restores the panel as it was. Recent jobs collapse into one line with a count and open on demand.
- Rename the Performers credit list to Artist credits: it holds the Topic channel's own artist name, which can be a project, a band or the composer, plus characters credited with a voice actor.

## v1.60.70 (2026-10-10)

- Split the unassigned credit list: the channel's artist and characters credited with a voice actor move to a new Performers list, labels and sound teams to a new Labels list, and Unassigned keeps only names whose role is unknown.
- External DB credit enrichment remembers a completed search that found nothing for the missing roles, together with the rule version and the saved values. Such a video leaves the targets, estimates and slot limits until the rules or its saved credits change. It is not shown as confirmed, and errors or partial results are not remembered.

## v1.60.69 (2026-10-10)

- Keep part arrangement credits (for example "Drums arrange: Kenbo", "Strings Arrangement", "ピアノ編曲") as participants with their role, outside composer, lyricist, arranger and the unassigned list. History > Analysis > Credits gains a Participants list with a role column, and history search finds participant names.
- To fill existing videos, choose "participants only" and run description credit enrichment; composer, lyricist and arranger values stay unchanged.

## v1.60.68 (2026-10-10)

- A part arrangement credit such as "Strings Arrangement:" or "Drums arrange:" no longer counts as the song's arranger, matching how "ピアノ編曲" was already read. The parser revision changes, so every video becomes a recheck target again.

## v1.60.67 (2026-10-10)

- Fewer recheck proposals need visual review. A romanized name seen beside several unrelated Japanese names (for example Diggy-MO' beside different composers) cannot be one of their readings, so adding it is bulk-adoptable. Removing a name that the description gives only as a producer, label, publisher or song title is bulk-adoptable.
- A non-song credit that only carries an honorific such as 様 (common in cover credits) is cleaned instead of cleared.
- Add a "Held and needs review only" recheck scope. Each check now records whether the video was left with held roles or proposals to review; videos checked before this version are included until they are checked again.

## v1.60.66 (2026-10-10)

- Stop proposing to replace a saved Japanese name with the romanized spelling from a Topic description (for example 宮崎誠 to Makoto Miyazaki). The two are treated as spellings of the same credit, so the Japanese name stays; proposals that add or remove people are unchanged. Saved proposals from the previous rules are rebuilt on the next recheck.

## v1.60.65 (2026-10-10)

- Say what each recheck proposal changes on its card: separators only, names added or removed, extra text removed, a Japanese reading, a spelling change, or a cleared role. Separator-only proposals previously showed two values that looked identical.

## v1.60.64 (2026-10-10)

- Keep the recheck's end-of-run message visible. Each progress update rebuilt the status line and erased it, so a finished overnight run looked stopped; the run now ends with an explicit completion message, including a note when some videos could not be fetched.

## v1.60.63 (2026-10-10)

- Drop saved recheck proposals made under older proposal rules instead of showing them, and mark their videos for the next recheck so the proposals are rebuilt with the current rules.

## v1.60.62 (2026-10-10)

- Narrow the non-song check: only BGM attribution labels count (not phrases such as "Event Menu BGM" or a free-BGM notice), soundtrack uploads and songs named on a "Music title" line are kept, an anime or game name quoted in the title no longer counts as the song, and names match only as whole words. A name followed by a separate singer credit is dropped while the song's own composer stays, and an honorific in the description no longer becomes a proposal.

## v1.60.61 (2026-10-10)

- Offer individually reviewed removal of non-song description credits, prevent automatic refill, and support undo.

## v1.60.60 (2026-10-09)

- Preserve pending recheck proposals across reloads and separate bulk adoption, visual review, and adopted items with accurate counts and report buckets.

## v1.60.59 (2026-10-09)

- Offer individually reviewed cleanup of saved credit honorifics and trailing vocal annotations while preserving affiliations and confirmed values. Space MusicBrainz requests by 1.1 seconds, retry temporary failures within the queue, and export failure details.

## v1.60.58 (2026-10-09)

- Export current recheck proposals and their adopt-all eligibility, including MusicBrainz readings and confirmed-value fixes. Offer bulk-adoptable comma separator cleanup while preserving contributor order, separators inside parentheses, and confirmed values.

## v1.60.57 (2026-10-09)

- Merge romanized and Japanese names in the same credit when an exact-name MusicBrainz artist search confirms the same reading. Japanese-language rechecks with MusicBrainz enabled also revisit mixed-script credits, including confirmed values, without resetting other recheck results.

## v1.60.56 (2026-10-09)

- Adopt-all no longer adds or removes a name that sits beside a name in the other script (romanized vs Japanese). Descriptions sometimes credit one person twice, such as "Eiko Shimamiya" and a Japanese spelling, so these changes are reviewed one by one.

## v1.60.55 (2026-10-09)

- Unify romanized names into the Japanese spelling only when the browser language is Japanese. In other languages, names stay as credited and a MusicBrainz name in another script is only reported.

## v1.60.54 (2026-10-09)

- Correct the adopt-all confirmation: it now says that confirmed values matching the description only return to the recheck source with their value unchanged, besides romanized names unified to Japanese.

## v1.60.53 (2026-10-09)

- A recheck with MusicBrainz now revisits every video last checked without it, so a quick pass without MusicBrainz can be followed by one with it.

## v1.60.52 (2026-10-09)

- Keep earlier recheck results: instead of marking every video unchecked, only videos that have confirmed values are checked once more for the recheck-source change.

## v1.60.51 (2026-10-09)

- Values adopted from a credit recheck now keep the source "Recheck" instead of becoming manual, so later rechecks can still correct them. Only values a person enters are protected as manual.
- A recheck also lists confirmed values that exactly match the video's description (typically ones adopted earlier) and, with "Adopt all proposals", returns them to the recheck source without changing the value. This can be undone.

## v1.60.50 (2026-10-09)

- Keep rechecking batch after batch until no unchecked videos remain ("Keep going until none are left", on by default). The stop button, a YouTube-side stop such as a bot check, or unticking the box ends the run.

## v1.60.49 (2026-10-09)

- In the credit ranking, count one person once when the same credited name differs only in letter case, character width or spacing (for example Mitsukiyo and MITSUKIYO), shown under the spelling used most. Stored credits are unchanged.

## v1.60.48 (2026-10-09)

- Match romanized names against MusicBrainz readings written with macrons (for example "Saitō, Shin'ya").

## v1.60.47 (2026-10-09)

- A recheck with MusicBrainz may also rewrite a confirmed (manual) credit, but only from a romanized name to the Japanese name with the same MusicBrainz reading. These changes are listed, confirmed with "Adopt all proposals", and can be undone with "Undo all adoptions".

## v1.60.46 (2026-10-09)

- When "Also check MusicBrainz" is selected, propose the Japanese spelling for a romanized credit whose reading matches the artist's MusicBrainz sort name, and drop description proposals that only romanize a Japanese credit. Aliases are not used, so another name of a person is still reported, not merged.

## v1.60.45 (2026-10-09)

- Limit "Adopt all proposals" to proposals that add or remove contributors. Changes of spelling, letter case or script, and replacements that share no name with the saved credit, can still be adopted one by one.

## v1.60.44 (2026-10-09)

- In credit enrichment, skip channels whose every video is waiting on the MusicBrainz cooldown without showing them as work, and spend a limited run on videos that can still produce a result first. Results are unchanged.

## v1.60.43 (2026-10-09)

- Use English as the default language, so browsers set to languages other than Japanese or English show English instead of Japanese. Japanese browsers are unchanged.

## v1.60.42 (2026-10-09)

- Keep credits as the name used on the work: a MusicBrainz name that only spells the person differently (real name, other script, alias) is reported as a different name instead of proposed. Matches are reported as matches, and only added contributors become proposals.
- Mark held roles whose names appear on the auto-generated description row, noting that the row cannot confirm the role.

## v1.60.41 (2026-10-09)

- Replace the "recheck checked videos too" button with a checkbox so its state is visible, explain that options apply to the next run, and size the recheck checkboxes normally.

## v1.60.40 (2026-10-09)

- Optionally look up held credit roles on MusicBrainz during a recheck (off by default). Only strict title and artist matches become proposals, and they are reviewed one by one rather than adopted in bulk.

## v1.60.39 (2026-10-09)

- Read role lists that contain multi-word roles such as "Double Bass" or "Mixing Engineer", so a composer on such a line is no longer dropped from recheck proposals.

## v1.60.38 (2026-10-09)

- Remember which credit rechecks are done. A video stays checked across page reloads until its credits change or the description parser is updated; "Recheck checked videos too" still includes everything.

## v1.60.37 (2026-10-09)

- Disable "Adopt all proposals" when nothing is left to adopt, and keep the batch undo available after an empty run.

## v1.60.36 (2026-10-09)

- Ask for confirmation before undoing a batch of adopted credit proposals.

## v1.60.35 (2026-10-09)

- Treat a remix's own title stored in a credit field by older parsing as invalid, so "Repair invalid credit values" can clear it after preview.

## v1.60.34 (2026-10-09)

- Adopt all credit recheck proposals at once, and undo that batch at once. Each role still goes through the stored-value check, manual values are untouched, and only roles whose single proposal came from the recheck are adopted.

## v1.60.33 (2026-10-09)

- Do not treat the label and publisher names ASOBINOTES and Bandai Namco Music Live, Inc. as composers or lyricists.

## v1.60.32 (2026-10-09)

- Save credit recheck results as a JSON file in the youtube-watched-hider-reports folder under Downloads.
- Do not treat the label name MOTTO MUSIC as a composer or lyricist.

## v1.60.31 (2026-10-08)

- Avoid credit recheck proposals when contributor lists differ only in separator spacing, comma style, or order. Preserve meaningful differences within names and continue showing actual contributor additions and removals.

## v1.60.30 (2026-10-08)

- Recover remix composition and lyrics from original credits, recognize decorated role lists and exact song-title variants, and keep notices and hashtags out of song scoping without inheriting original arrangement credits.

## v1.60.29 (2026-10-08)

- Copy credit recheck results as JSON with role-specific evidence, held reasons, and retrieval failures for troubleshooting.

## v1.60.28 (2026-10-08)

- Show role-specific reasons for held credit rechecks and distinct retrieval failure messages, keeping proposed roles out of the held list.

## v1.60.27 (2026-10-08)

- Fix missing roles in comma-separated credit labels and preserve co-contributors across lines during enrichment and rechecking, while keeping song/version boundaries and excluding remix-only credits from arrangement.

## v1.60.26 (2026-10-08)

**保存済みクレジットを再点検する共通機能に変更しました。** 特定の動画の修正表を廃止し、どの利用者の履歴でも現在の概要欄から変更案を生成します。「データ管理・一括処理 → データ修復 → 保存済みクレジットを再点検」でRemix系・履歴全体と1回の件数を選べます。
- 点検では保存値を変更せず、現在値・変更案・根拠行を表示します。手動確定値は保護し、採用時にも現在値を照合します。
- 複数曲や原曲・Remixの区別が不明なクレジットは保留します。通常の概要欄補完にも同じ混在防止を適用します。
- 中止と同ページ内の続行・取り消しに対応します。ページ再読み込みで点検進捗と取り消し情報はリセットされます。概要欄だけでは判断できない値は変更しません。

## v1.60.25 (2026-10-07)

**拡張内で、確認済みのRemixクレジットの誤登録を修正できます。** 履歴の「データ管理・一括処理 → データ修復 → 確認済みの誤登録を修正」から、現在値・修正候補・確認元を見て1項目ずつ採用します。ファイルのインポートは不要です。
- 初回の修正定義は4動画・6項目。動画IDと既知の誤った値が一致する場合だけ対象とし、手動確定値や調査中の曲は変更しません。
- 保存直前にも現在値を照合し、別の操作で変更された値は上書きしません。履歴ページを再読み込みするまでは取り消せます。
- 確認済みの修正定義は今後の更新で追加できます。Remix担当者を編曲者と推測する一括修正は行いません。

## v1.60.24 (2026-10-07)

**外部DBで不足する役割を追加検索し、候補が出ない理由を表示します。**
- 最初の曲情報に作曲者などがあっても、不足する作曲者・作詞者を最大3件の一致する音源情報から探します。見つかった追加候補は手動確認とし、既存の値を上書きせず、別音源の編曲者は転用しません。
- 候補の出典欄に役割ごとの音源情報を表示します。
- 結果に「曲なし」「クレジットなし」「再検索待ち」「候補条件に合わず」「取得エラー」の件数を表示します。

## v1.60.23 (2026-10-07)

**概要欄の装飾付きクレジットを読み取れるようにしました。** 「・作曲：名前」「【作詞】：名前」「[Composer]: 名前」に対応します。
- 作詞・作曲などの明示された役割だけを抽出し、Music・Writer などの曖昧な表記からは推測しません。
- 同じ行の括弧付き Vocal などを、人名へ混ぜないようにしました。

## v1.60.22 (2026-10-07)
**公式チャンネル名を使った外部DB検索の取りこぼしを改善しました。** 元の名前で一致する曲が見つからない場合に限り、末尾の「Official」「YouTube Channel」「公式チャンネル」などを除いた名前でも照合します。
- 名前を整えて見つかったクレジットは手動確認の候補とし、自動では選択しません。
- 元の名前で一致する曲が見つかった場合は、検索語を変更しません。
- 追加照合は1回に制限し、所要時間の見積りにも反映しています。

## v1.60.21 (2026-10-07)
**外部DBの最初の録音にクレジットがない場合、同じ曲の別録音も確認するようにしました。** 曲名・アーティスト・版表記が一致する録音を、最初の1件を含めて最大3件まで確認します。追加で見つかった作曲・作詞は手動確認の候補とし、別録音の編曲者は転記しません。
- 最初の録音で情報が得られた場合は、追加の照合を行いません。
- 確認画面の所要時間と通信回数の見積りにも追加照合を反映しました。
- 再照合の待機期間と、確認済みの値を上書きしない動作は維持しています。

## v1.60.20 (2026-10-07)
**クレジット補完で曲名と複合クレジット表記を正しく読み取るようにしました。** 括弧で囲まれた曲名を空にしてしまう問題と、複数の括弧や参加アーティストの表記を除く際に曲名を壊す問題を修正しました。概要欄の「作詞・作曲」「作詞・作曲・編曲」「Music & Lyrics」なども、明記された役割ごとに読み取ります。
- ライブ・カバー等の手動確認、URL等の誤登録防止、再照合の待機期間は維持しています。
- 「Music:」単独や役割が明記されていない人名の並びからは、担当を推測しません。

## v1.60.19 (2026-10-04)
**履歴読込の失敗表示と応答順を修正** — 履歴を読み込めない場合は「履歴なし」と区別し、開き直す案内を表示します。検索中も失敗の案内を維持し、古い読込応答が新しい結果を上書きしないようにしました。

## v1.60.18 (2026-10-04)
**キーボード操作中の履歴削除ボタンを修正** — ポップアップの履歴をTabキーで操作する際にも削除ボタンを表示し、フォーカスした操作が見えるようにしました。

## v1.60.17 (2026-10-04)
**履歴削除の失敗通知を修正** — ポップアップからの削除に失敗した場合や拡張への通信ができない場合、履歴の表示を保持して再試行の案内を表示します。

## v1.60.16 (2026-10-04)
**履歴削除後の空の日付見出しを修正** — ポップアップである日付の最後の動画を削除したとき、動画のない見出しだけが残らないようにしました。続きの履歴を表示する際の日付見出しも維持します。

## v1.60.15 (2026-10-04)
**削除待ち中に履歴を描き直した場合の表示を修正** — 動画の削除完了を待つ間に検索結果や履歴を描き直すと、削除済み動画が画面に残る問題を修正しました。現在表示中の同じ動画の行を削除します。

## v1.60.14 (2026-10-04)
**履歴を削除した後の追加表示を修正** — ポップアップで表示済みの動画を削除した後、続きの履歴を表示すると動画が抜ける問題を修正しました。検索中の履歴や、複数の削除が続いた場合も追加表示位置を維持します。

## v1.60.13 (2026-10-03)
**設定の反映に失敗したときの扱いを修正** — 設定を保存したあとの読取や、開いているYouTubeタブの取得に失敗した場合、不完全な設定をページへ通知しないようにしました。保存自体の失敗とは区別し、保存済みの設定を適用するにはページを再読み込みするよう案内します。

## v1.60.12 (2026-10-03)
**復元ファイルを選び直したときの確認画面を修正** — 新しいバックアップを選ぶと、前のファイルの差分と復元ボタンをすぐに閉じるようにしました。読取中や差分の計算中に古い確認内容で復元できないようにし、読取失敗・中断時も前のファイルを復元対象として残しません。新しいファイルの差分を確認してから復元できます。

## v1.60.11 (2026-10-03)
**更新履歴画面の表示を修正** — 新しい改善を入れたあとも更新履歴の先頭が v1.58.0 のままになっていた問題を直しました。更新履歴画面にも v1.59.0 以降の機能と修正内容を表示します。日付は通常の形式で表示し、採番の開発メモは画面に出しません。

> 2026-10-03 採番補正：以下の v1.59.0〜v1.60.10 は、v1.58.0 のまま保存されていた改善・修正を、利用者から見た機能単位で遡及採番した記録です。各中間番号の独立した公開・配布版や個別Gitタグはありません。遡及採番時の検証用版は v1.60.10 で、当時はmain未採用・未公開でした。ローカルGitタグは最終補正版だけに付けます。
>
> 合成テストと独立レビューで検証していますが、実ブラウザでの表示・キーボード・ズーム、実IndexedDBの取引とMV3プロセス寿命は未検証です。

## v1.60.10 (2026-10-03)
**履歴削除後の空の日付見出し** — 削除が成功した後に動画のない日付見出しが残る問題を修正しました。Undo待ちの行を含むグループを保持し、描画済みページ数を戻さずに100件・200件の境界で次の日付見出しを正しく表示します。
> 採番区分: PATCH。過去の個別リリースを示すものではありません。

## v1.60.9 (2026-10-03)
**履歴削除の同期送信例外** — 削除要求の送信で同期例外が起きた場合も履歴を復元して失敗を通知し、延期した再取得を再開するようにしました。ほかの削除待ちや検索・並べ替え変更後の表示を保持します。
> 採番区分: PATCH。過去の個別リリースを示すものではありません。

## v1.60.8 (2026-10-03)
**履歴取得失敗後の表示状態** — 履歴再取得が失敗した際に、旧履歴・並べ替えキャッシュ・描画位置・件数を残さないようにしました。エラー表示後のスクロールや検索で古い行が再び表示される問題を修正しました。
> 採番区分: PATCH。過去の個別リリースを示すものではありません。

## v1.60.7 (2026-10-03)
**履歴の再取得と削除・Undoの競合** — 削除猶予中や削除応答待ちの履歴再取得を、削除結果の確定後まで延期するようにしました。削除・Undo後の状態を古い取得結果で上書きしないようにし、取得応答の順序とタイムアウトも確認しました。
> 採番区分: PATCH。過去の個別リリースを示すものではありません。

## v1.60.6 (2026-10-03)
**チャンネル補完後のページング** — チャンネル情報の補完によって表示対象から外れた履歴の分だけ、描画位置を調整するようにしました。後続ページでの履歴の欠落を防ぎます。
> 採番区分: PATCH。過去の個別リリースを示すものではありません。

## v1.60.5 (2026-10-03)
**複数削除の失敗復元順序** — 複数の削除結果が逆順に返った場合でも、削除に失敗した履歴を元の順序へ戻すようにしました。検索・並べ替え変更後の復元も確認しました。
> 採番区分: PATCH。過去の個別リリースを示すものではありません。

## v1.60.4 (2026-10-03)
**最後の表示行をUndoした際のページ位置** — 最後に描画した履歴を削除してからUndoした際、描画件数が復元されず後続の履歴表示がずれる問題を修正しました。
> 採番区分: PATCH。過去の個別リリースを示すものではありません。

## v1.60.3 (2026-10-03)
**履歴検索と並べ替えの効率化** — 検索入力ごとに同じ履歴全件を並べ替え直さず、順序を再利用するようにしました。初回の絞り込みでは一致した履歴だけを並べ替え、削除・Undo・メタデータ更新でキャッシュを無効化します。
> 採番区分: PATCH。過去の個別リリースを示すものではありません。

## v1.60.2 (2026-10-03)
**ページ処理の重複作業削減** — 同じページ内カードの走査結果を複数の非表示判定で共有し、非表示タブでは推薦表示の定期確認を停止して、表示を戻した際に再開するようにしました。
> 採番区分: PATCH。過去の個別リリースを示すものではありません。

## v1.60.1 (2026-10-03)
**新しい状態メッセージの表示時間** — 前の状態メッセージのタイマーが、後から表示したメッセージを早く消してしまう問題を修正しました。新しい通知ごとに表示時間を確保します。
> 採番区分: PATCH。過去の個別リリースを示すものではありません。

## v1.60.0 (2026-10-03)
**設定グループの折り畳み** — 設定を表示・ページ別非表示・記録・バックアップ・同期・データ削除のグループに分け、必要な項目を開いて操作できるようにしました。操作領域とフォーカス表示、狭い表示幅・拡大時の配置を整え、キャッシュの状態を「このツールについて」へ移しました。
> 採番区分: MINOR。過去の個別リリースを示すものではありません。

## v1.59.0 (2026-10-03)
**再生リストの再確認操作** — 現在開いている再生リスト一覧を、キャッシュの期限を待たずに再確認するボタンを追加しました。ページとアカウントごとに再確認し、共有キャッシュ全体は削除しません。日本語・英語の案内を追加しました。
> 採番区分: MINOR。過去の個別リリースを示すものではありません。

## v1.58.0 (2026-10-01)
見終えた再生リストを、再生リスト一覧で隠せるようになりました。
- 「見終えた再生リストを隠す（試験中）」を追加しました。最初はオフです。オンにすると、再生できる動画がすべて視聴済みの再生リストを隠します。半透明表示を選んでいる場合は薄く表示します。
- 削除済み・非公開の動画は判定から除きます。「後で見る」「高く評価した動画」とミックスは対象外です。再生できる動画がないリストや、確認できないリストも隠しません。
- 確認は最大300本・3ページまでです（ほかの人が作った再生リストと自動の「ハイライト」は、続きのページがないもの＝おおむね100本までが対象です）。結果は本数が変わったとき、または7日後に更新するため、視聴・未視聴の変更がすぐには反映されない場合があります。
- 既存の「プレイリストのカード」で一律に隠す設定を優先します。

## v1.57.0 (2026-10-01)
**チャンネルページで動画を隠すかどうかと、検索フィルターを表示するかどうかを選べるようにしました**。ポップアップの「ページ別の非表示」に「各チャンネルページで隠す」を追加しました。オフにすると、各チャンネルのトップや動画・ショート・ライブなどのタブで、視聴済み・ショート・映画や番組を隠さなくなります。視聴記録は続けます。
- 「表示」に「視聴済みを半透明で表示する」を追加しました。オンにすると視聴済み動画を消さずに薄く表示し、マウスを乗せると元の濃さに戻ります。最初はオフで、ページ別に非表示をオフにしたページでは薄くなりません。ショートや映画・番組を隠す設定はそのまま使えます。
- プレイリストやミックスのカードが、先頭の動画を視聴しただけで消えたり薄くなったりする問題を直しました。
- 「ページ別の非表示」に「プレイリストのページで隠す」を追加しました。最初はオンで、オフにするとプレイリストのページに並ぶ視聴済み動画を隠さず、薄くもしません。「未再生をキューに追加」「未再生を後で見る」の対象は変わりません。
- 「プレイリストのカード」で「隠さない」「隠す」を選べるようにしました。最初は「隠さない」です。「隠す」を選ぶと、ホーム・検索結果・関連動画・登録チャンネル・各チャンネルページ・再生リスト一覧から、隠す場所を選べます。最初にチェックが入るのはホーム・検索結果・関連動画です。視聴状態やページ別のスイッチとは別に適用され、半透明表示をオンにしている場合は薄く表示します。選んでいない場所では隠したり薄くしたりしません。設定は開いているタブにも再読み込みなしで反映されます。プレイリストのページに並ぶ動画や、一括追加ボタンの対象は変わりません。
- 「登録チャンネルで隠す」は、これまでどおり登録チャンネルの新着一覧だけが対象です。個別のチャンネルページは、新しい設定で切り替えられます。
- 「映画・番組を隠す」の下に「検索フィルターを表示する」を追加しました。オフにすると公式優先検索フィルターのパネルも畳んだボタンも消え、フィルターによる絞り込みも止まります。開いているタブにも再読み込みなしで反映され、オンに戻すと保存済みの条件を使えます。
- 公式優先検索フィルターは、使い勝手をまだ調整している機能なので「試験中」と表示するようにしました。要らなければ上の設定でオフにできます。
- どちらも最初はオンです。設定を変えなければ、これまでと同じように使えます。
- Test: 回帰ハーネス**76本 0 failed**。チャンネルページ・検索フィルター・半透明表示・プレイリストの扱いに加え、プレイリストのカードを隠す場所の全組み合わせ（64通り×6ページ）を確かめるテストを追加し、変更前のコードでは失敗することを確認しました。
- 実機確認: Chrome で、チャンネルの動画タブが「各チャンネルページで隠す」のオフで視聴済みを表示し、オンで隠すこと、検索画面のパネルが「検索フィルターを表示する」のオフで消え、オンにすると再読み込みなしで戻ることを確認しました。半透明表示で視聴済みのカードが薄く表示されること、再生リスト一覧のカードが先頭の動画で隠れも薄くもならないこと、「高く評価した動画」のページで視聴済みが隠れること、「プレイリストのカード」を「隠す」にすると検索結果と再生リスト一覧のプレイリストのカードが隠れ、普通の動画には影響しないことも確認しました。

## v1.56.1 (2026-09-29)
**プレイリストの「未再生をキューに追加」で、押した曲でなく再生中の曲ばかりがキューに入るのを直しました**。ミニプレーヤーで曲を流したまま押すと、16曲ぶん押しても全部が再生中の1曲になっていました。YouTube は閉じたメニューを見えないまま画面の裏に残しておくことがあり、拡張がその古いメニュー（再生中の曲のもの）の「キューに追加」を先に見つけて押していたためです。いま画面に出ているメニューの項目だけを押すように変えました。「後で見る」の一括追加と、関連動画の一括追加で最初に今の動画を入れる処理も同じ探し方だったので、あわせて直しています。
- Test: 回帰ハーネス**67本 0 failed**。`tests/verify_menu_item_visibility.js` を足しました（見えない古いメニューが先に並んでいても、開いているメニューの項目を押す。キュー・後で見る・今の動画の3経路）。修正前の content.js では FAIL し、修正後は通ることを確認しています。
- 実機確認: 一括でキューに入れたあと、キューに21曲が別々の曲として並ぶことを確認しました。

## v1.56.0 (2026-09-27)
**プレイリストのページに「未再生をキューに追加」「未再生を後で見る」ボタンを付けました**。サントラやアルバムを何曲かつまんで聞いたあと、まだ聞いていない曲だけを続けて聞きたいときに使えます。一覧の上に2つのボタンが出て、かっこ内の数字が対象の件数です。
- **対象は今読み込まれている行だけです**。YouTube はプレイリストを100件ずつ読み込むので、それより多いときは下へスクロールして続きを出してから押してください。
- **「未再生」は、この拡張に再生の記録がなく、サムネイルの進捗バーも閾値に届いていない動画です**。記録があるか確かめられなかった動画は未再生に数えません。
- **「後で見る」のページでは「未再生を後で見る」は0件になります**。あわせて、一括で「後で見る」に追加する処理が、メニューの「[後で見る]から削除」を押さないようにしました。
- Test: 回帰ハーネス**66本 0 failed**。`tests/verify_playlist_unwatched.js` を足しました（判定できない動画を数えない・進捗バーで外す・行の使い回し・後で見るのページ・削除を押さない）。「削除を押さない」「判定できない動画を外す」の判定をそれぞれ外す変異で FAIL し、戻すと通ることを確認しています。拡張を読み込んだ Chromium（未ログイン・視聴履歴が空）で公開プレイリストを開き、ボタンが一覧の上に出て件数が100になること、「未再生をキューに追加」でキューに入り、途中で押すと止まること（15件で中止→キュー 1/15）を確かめました。
- 注意: 「後で見る」への追加はログインが必要なため実機確認は未実施です。**確認観点**: ①プレイリストのページに2つのボタンが出る ②つまみ聞きした曲が件数から外れている ③「未再生を後で見る」で後で見るに入る。

## v1.55.0 (2026-09-27)
**履歴画面・分析画面・使い方のページも英語で出るようにしました**。v1.54.0 ではポップアップと YouTube 上の表示だけが英語に対応していて、履歴画面は日本語のままでした。Chrome の表示言語が英語なら、履歴一覧・「後で見る」の整理・データ管理・クレジット補完と確認・分析タブ（Claude 向けのおすすめプロンプトを含む）・使い方のページが英語で出ます。日本語の表示は変わりません。
- **更新履歴の本文は日本語のままです**。英語表示のときは、その旨を1行添えます。
- 概要欄から作曲・作詞・編曲を読み取る処理は、日本語の表記を探す仕組みなので変えていません。
- Test: 回帰ハーネス**65本 0 failed**。英語表示で日本語が残っていないか・日本語の表示が変わっていないかを、画面ごとに検査するテストを足しました。
- 実機確認: 英語設定の Chromium で、履歴画面・分析タブ・ポップアップ・使い方のページに日本語が残っていないことを確認しました（視聴履歴が空の状態）。

## v1.54.0 (2026-09-27)
**「何％見たら視聴済みにするか」を設定できるようにし、ページごとに隠す／隠さないを切り替えられるようにしました**。これまでは進捗バーが95％以上の動画を一律に隠していました。ポップアップの「設定・データ管理」に、閾値（1〜100％・既定95％）と、ホーム・登録チャンネル・検索結果・関連動画ごとの切替が出ます。既定のままなら、これまでと同じように隠れます。
- **「隠さない」にしたページでも視聴記録は続けます**。隠すかどうかだけが変わります。
- **進捗バーが閾値に届いていない動画は、「途中から再生」の印が出ていても隠さなくなりました**。閾値を下げても上げても設定どおりに判定するためです。進捗バーが無く印だけの動画は、これまでどおり視聴済みとして扱います。
- **英語でも使えるようになりました**。Chrome の表示言語が英語なら、ポップアップ・YouTube 上の通知や進捗表示・公式検索フィルター・拡張の説明文が英語で出ます。日本語の表示は変わりません。履歴画面はまだ日本語のままです。
- Test: 回帰ハーネス**57本 0 failed**。閾値とページ別切替、翻訳キーの抜け・Chrome が読み込めない書き方の検出を足しました。
- 実機確認: 検索結果で視聴済みが隠れること、ポップアップに新しい設定が出ることを確認しました。

## v1.53.8 (2026-09-20)
**ポップアップの「バックアップを保存」ボタンを外し、バックアップの入口を「今すぐバックアップ」1つにまとめました**。2つのボタンは押すと同じ中身のファイルを保存していて、違いはファイル名と、ポップアップの「最終◯月◯日」の表示が更新されるかどうかだけでした。同じことをする入口が並んでいるとどちらを押せばよいか分からないので、最終バックアップの日時まで記録する「今すぐバックアップ」に寄せています。
- **できなくなることはありません**。手元にファイルを残したいときは「今すぐバックアップ」を押してください。同じ日に何度押しても前のファイルは消えません。
- **「バックアップを復元」は変えていません**。これまでに「バックアップを保存」で作ったファイルもそのまま読み込めます。
- Test: 回帰ハーネス**50本 0 failed**。押す入口を消すだけなので新しいテストは足していません。`popup.js` が掴む41個の id が `popup.html` に全て存在することを機械で確認し、取りこぼしが無いことを確かめました。
- 注意: 実機確認は未実施です。**確認観点**: ①ポップアップのバックアップ欄が「今すぐバックアップ」「バックアップを復元」の2つになる ②「今すぐバックアップ」で保存でき、「最終 …」の表示が更新される ③「バックアップを復元」で既存のファイルを読み込める。

## v1.53.7 (2026-09-20)
**バックアップの保存先を、ダウンロードフォルダ直下から `youtube-watched-hider-backup` フォルダへまとめました**。これまでは毎日のバックアップがダウンロードフォルダへ直接たまり、ほかのダウンロードに紛れていました。自動バックアップ・「今すぐバックアップ」・「バックアップを保存」・データを消す前に自動で取る控えの4種類とも、このフォルダの中へ保存します。フォルダは最初の保存のときに自動で作られます。
- **保存の仕方そのものは変えていません**。自動バックアップはこれまでどおり1日1ファイル（同じ日は上書き）、「今すぐバックアップ」は時刻まで入れた名前で別ファイルとして残ります。ファイル名と中身は同じで、古いファイルを自動で消す仕組みも入れていません。
- **すでにダウンロードフォルダにあるファイルは移動しません**。これまでの分をまとめたいときは、手で新しいフォルダへ移してください。
- Test: 回帰ハーネス**50本 0 failed**。`tests/verify_backup_filename_collision.js` に REQ-6（自動・手動とも専用フォルダ配下へ保存する）を足し、フォルダ名はテストへ書き写さず `background.js` の定数から読むようにしました。感応性＝フォルダ名を外す変異で REQ-1 / REQ-2 / REQ-4 / REQ-6 の4件が FAIL し、戻すと全通過します。
- 注意: 実機確認は未実施です。**確認観点**: ①ポップアップの説明が「ダウンロードフォルダの youtube-watched-hider-backup に1日1回保存する」になる ②「今すぐバックアップ」を押すと `Downloads\youtube-watched-hider-backup\yt-watched-backup-YYYY-MM-DD-hhmmss.json` ができる ③翌日、同じフォルダに日付だけの名前のファイルが増える。

## v1.53.6 (2026-09-13)
**クレジット補完の画面で、チャンネルのタブ一覧をマウスホイールで横に送れるようにしました**。タブが画面幅に収まらないとき、これまでは下のスクロールバーをつかんで動かすしかありませんでした。タブの上にカーソルを置いてホイールを回すと横に動きます。端まで行ったときや、タブ以外の場所で回したときは、これまでどおり表や画面がスクロールします。
- **分析画面の表の見出し「再生」を「本数」に直しました**。数えているのは動画の本数で、同じ動画を何回見ても1本です。「N人 / M再生」の表示も「M本」にしています。数え方そのものは変えていません。
- Test: 回帰ハーネス**50本 0 failed**。ホイールの動きは実ブラウザで確かめました（タブの上で回すとタブだけが横に動き、画面は動かない／表の上では画面が動く）。

## v1.53.5 (2026-09-09)
**「キューに追加」「後で見る」の件数が、タイトルに LIVE やライブと入っている動画をまるごと数え落としていたのを直しました**。関連動画に19本並んでいるのにボタンが「(0)」になり、押しても何も追加されない状態です。ライブ配信を対象から外す処理が、配信中の印だけでなくサムネイルの説明文まで見ていたことが原因でした。この説明文には動画のタイトルがそのまま入るため、「Wake Up, Girls！ FINAL LIVE 想い出のパレード」のような通常の動画が19本ともライブ配信と判定されていました。配信中の印だけを見るように変えています。
- **チャンネルの動画一覧でも同じ数え落としが起きていました**。判定を1か所にまとめたので、関連動画とチャンネル一覧の両方が同時に直ります。
- **本物のライブ配信はこれまでどおり対象外です**。新旧どちらの画面デザインの印も引き続き見ており、印の説明文も読みます。
- Test: 回帰ハーネス**50本 0 failed**（1,432件）。今回 `tests/verify_bulk_live_filter.js` を新設しました。感応性＝判定を修正前へ戻すと4件が FAIL し、戻すと全通過します。
- 実機確認: 関連動画で「提供: Wake Up, Girls! - Topic」を選び、タイトルに FINAL LIVE が並ぶ状態で「キューに追加 (19)」「後で見る (19)」と、表示中の本数どおりに数えることを確認しました。本物のライブ配信が件数に入らないことは未確認です（配信中の動画が並ぶ画面に当たっていません）。

## v1.53.4 (2026-09-06)
**高評価の画面で、日本語のアカウント名が記号の羅列になっていたのを直しました**。`@%E3%81%AB%E...` のような表示になっていた箇所が、`@にほんご-abc` のように読める形で出ます。アカウント名がASCII以外の方に起きていました。アカウントが変わったときの確認画面でも同じように読めるようにしています。
- **保存しているデータは変えていません**。表示のときだけ元に戻しています。保存値を書き換えると、保存済みの値と新しく読んだ値が別物に見えて、「アカウントが変更されています」の確認が出なくてよい場面で出てしまうためです。
- Test: 回帰ハーネス**49本 0 failed**（1,420件）。今回 `tests/verify_account_name_display.js` を新設し、壊れた記号列でも落ちないこと・ASCIIの名前を変えないことも固定しました。感応性＝元に戻す処理を外すと2件が FAIL します。
- 実機確認: 高評価同期の3項目（対象タブの固定・アカウント切替・元タブを閉じたとき）を実機で確認しました。元タブを閉じたときは保存を中止し、別のタブへ勝手につなぎ直さないことを画面のメッセージで確認しています。

## v1.53.3 (2026-09-06)
**拡張を入れた直後に、使い方のページを1回だけ開くようにしました**。入れた直後は視聴の記録が0件なので、画面には何も起きませんでした。何をすれば始まるのかが分からないままになるため、初回だけ案内を出します。**すでにお使いの方には表示されません**（更新では開きません）。
- **英語圏の方向けに、説明文へ英語を併記しました**。画面の表示は日本語のみなのに、拡張の名前が英語なため、英語圏の方が内容を知らずに入れてしまう状態でした。説明文で Japanese-only UI と先に伝えます。画面の文言は変えていません。
- Test: 回帰ハーネス**48本 0 failed**。今回 `tests/verify_first_run_guide.js` を新設し、案内を出す処理を外す変異で REQ-1 が FAIL することを確かめました。更新経路でタブを開かないことも回帰で固定しています。
- 実機確認: 未実施です（初回インストールの挙動は、ストア提出前に一時プロファイルで確かめます）。

## v1.53.2 (2026-09-06)
**「今すぐバックアップ」を同じ日に2回押しても、1回目のファイルが消えないようにしました**。これまでは日付だけのファイル名で保存していたため、2回目が1回目を上書きしていました。作業の前に控えを取る使い方では、もっとも残しておきたいものが消えてしまいます。時刻まで入れた名前で保存し、同じ名前があっても別ファイルとして残すようにしました。定期バックアップ（自動）は容量の都合でこれまでどおり1日1ファイルです。
- **クレジット補完で、概要欄に作者の記載がない動画でも、同じ曲の別動画から作曲・作詞・編曲を受け取れるようにしました**。これまでは概要欄に作者らしい記述がある動画だけが対象だったため、同じ曲を持っていても受け取れない動画が多く残っていました。この受け渡しは外部への問い合わせを行わないので、所要時間も通信量も増えません。曲名とチャンネルが一致し、再生時間の差が1割以内で、作者名が1つに定まるときだけ受け取ります。MusicBrainz へ問い合わせる件数の上限はこれまでどおりです。
- Test: 回帰ハーネス**47本 0 failed**（1,409件）。今回 `tests/verify_backup_filename_collision.js` を新設し、`tests/verify_enrich_credits_same_song_donor.js` を拡充しました。感応性＝バックアップ名の分岐を旧仕様へ戻すと3件、転記を無効化すると13件がそれぞれ FAIL し、戻すと全通過しました。
- 実機確認: クレジット補完を実機で実行し、729件の受け渡しが実際に行われることを確認しました（書き戻し後、受け渡し可能件数が 729 から 1 へ減り、737動画・886役割が新たに埋まりました）。バックアップ名の変更は実機未確認です。

## v1.53.1 (2026-09-06)
**更新の案内が、何も操作していないページでも出るようにしました**。v1.53.0 の案内は、拡張が裏側と通信しようとしたときだけ表示される作りでした。おすすめ一覧のように表示が落ち着いたページでは通信が起きないため、更新しても案内が出ないままでした。5秒ごとに自分の状態だけを確認するようにして、操作しなくても案内が出るようにしています。確認は拡張の内部だけで完結し、通信は行いません。

## v1.53.0 (2026-09-06)
**拡張の更新後、開いたままのYouTubeページに再読み込みの案内を出すようにしました**。更新によって履歴の取り込みや視聴の記録が続けられなくなったとき、画面の案内から「再読み込み」を押して再開できます。案内は閉じることもできます。
- **更新後に同じ通信エラーが繰り返し出るのを止めました**。更新を検知したページでは取り込みや監視を停止し、案内を1つだけ表示します。
- **更新が原因で取り込めなかった動画を「失敗」扱いにしないようにしました**。ページを再読み込みすると、取り込みを再開できます。

## v1.52.0 (2026-09-06)
**履歴画面の取り違え・見落としを減らす手当てをまとめて入れました**。一番大きいのは、動画1件の削除に「元に戻す」猶予を付けたことです。ほかは、キーボードで操作したときに見えないボタン、押せない理由が読めないボタン、絞り込むと消える母数、英語のまま残っていた文言、長い一覧で先頭へ戻る手段です。できることの追加は「元に戻す」と「先頭へ戻る」の2つで、削除の対象や条件は変えていません。新しい権限は要求していません。
- **履歴の `×`（1件削除）を5秒だけ取り消せるようにしました**。押すと一覧からは消えますが、実際の削除は5秒後に送ります。その間は左下に「N件を履歴から削除しました／元に戻す」が出て、押せば元の位置へ戻ります。**取り消したときはデータベースに一切触れていません**（消してから書き戻すのではなく、まだ消していません）。データベース側に1件を元どおり書き戻す口が無いため、この作りにしています。
  - **猶予の間にタブを閉じた場合は、その場で実削除を送ります**。送り切れなかったときは削除されないだけで、次に開けば一覧に残っています（消えたか残ったか分からない状態にはしません）。
  - **削除に失敗したときは一覧へ戻して理由を出します**。従来は失敗しても画面には何も出ず、押したのに消えないだけでした。
  - あわせて、削除で一覧が1件減ったときに**次の100件の先頭が1件ぶん飛んで表示されなくなる**問題も直しました（描画済み件数を一緒に詰めていませんでした）。
- **キーボードで削除ボタンへ移動したとき、ボタンが見えるようにしました**。`×` はマウスを乗せたときだけ出る作りで、Tab で移動すると「見えないボタンにフォーカスがある」状態でした。フォーカスが行にあるときも表示し、フォーカス枠も出します。
- **押せないボタンの理由が読めるようにしました**。「1件だけ削除」「まとめて削除」は照合前は押せませんが、押せない状態のときだけ説明のツールチップが出ない作りでした（`pointer-events` を落としていたためです）。**なぜ押せないかの説明が、押せないときだけ読めない**という状態を解消しました。
- **絞り込み中も全体の件数が読めるようにしました**。検索すると右上の件数が絞り込み後の数に置き換わり、母数が分からなくなっていました。「128 件（全33,412件）」の形にしました。
- **英語のまま残っていた画面文言を日本語にしました**（4か所）。`×` の説明、視聴を検出した経路のバッジ2種、そして**読み込みに失敗したときのメッセージ**です。一番困っているときに出る文が英語でした。
- **「先頭へ戻る」ボタンを足しました**。600px 以上スクロールすると右下に出ます。100件ずつ読み込む一覧なので、下へ進むほど先頭が遠くなっていました。
- **保存しているデータの構造（DB_VERSION）は 5 のまま**で、既存のデータを作り替える処理も行いません。外部への送信も増えていません（`permissions` / `host_permissions` は v1.51.0 と同一です）。
- Test: 回帰ハーネス**45本 0 failed**（今回 `tests/verify_history_delete_undo.js` を新設して36件を追加しました）。新設分は出荷版 `history.js` の削除ブロックをそのまま実行し、**DELETE_VIDEO が実際に何件・どのIDで送られたか**を見ています。感応性＝描画済み件数を詰めない・押した瞬間に実削除する・失敗しても戻さない・タブを閉じるときに送らない・隠した行の `display` 打ち消しを外す、の5変異でそれぞれ対応する検査だけが FAIL し、戻すと全通過しました。
- 注意: v1.52.0 という組み合わせでの実機スモークは未実施です。**確認観点**: ①ポップアップの版表示が v1.52.0 ②`×` を押すと左下にトーストが出て、5秒以内に「元に戻す」で同じ位置へ戻る ③5秒待ってから再読み込みすると、その動画が消えている ④検索すると右上が「N 件（全M件）」になる ⑤Tab で `×` に到達したときフォーカス枠が見える ⑥照合前に「まとめて削除」へマウスを乗せると説明が出る ⑦スクロールすると右下に「先頭へ戻る」が出る ⑧ライト・ダーク双方で読める。

## v1.51.0 (2026-09-06)
**「後で見る」のまとめて削除を、件数の決め方の面で軽くしました**。削除する動画の一覧を読んだあと、件数欄まで手を動かして数字を打ち直す手間と、「一覧に出た分をとにかく全部消したい」ときに件数を数えて入力する手間を減らしました。削除の仕組み・順序・安全確認は変えていません。新しい権限は要求していません。
- **件数欄をマウスホイールで増減できるようにしました**。欄の上にポインタを乗せて回すだけで、min（1件）と一覧の件数の間で1ずつ動きます。Chrome の既定はこの欄にフォーカスが当たっているときしか効かないので、一覧を読んだ流れのまま数を決められるようにしました。頭打ち・底打ちのときは値も変わらず、ページも動きません。
- **「全件を削除」ボタンを足しました**。ボタンの文言は開くたびに「全N件を削除」と実際の件数へ書き換わるので、押す前に何件消えるかが読めます。渡す件数は一覧の件数そのもので、件数欄の値は経由しません（欄を触ってから全件を押したときに食い違わないようにするためです）。
- **全件で押したときは確認ダイアログの文面も変わります**（「一覧の全N件を削除します」）。従来どおり取り消せない旨と先頭5件の題名も出ます。候補が200件を超えて一覧が切り詰められている場合、「全件」はその一覧に出ている200件までで、これは一覧の説明文にも従来から出ています。
- **実行中は全件ボタンも押せなくしました**。「削除を実行」と同じ扱いにして、二重に走らせられないようにしています。
- **保存しているデータの構造（DB_VERSION）は 5 のまま**で、既存のデータを作り替える処理も行いません。外部への送信も増えていません（`permissions` / `host_permissions` は v1.50.0 と同一です）。
- Test: 回帰ハーネス**44本 0 failed**（今回 `tests/verify_watch_later_panel_ui.js` を新設して22件を追加しました）。新設分は出荷版のソースから `attachWheelStepper` と `startWatchLaterBatch` を切り出して実行し、**実際に START へ乗る件数**を読んでいます（ソース文字列の一致ではないので、渡す値が入れ替われば落ちます）。感応性＝`passive: false` を外す・max の頭打ちを外す・全件ボタンが件数欄の値を使うように変える、の3変異でそれぞれ対応する検査だけが FAIL し、戻すと全通過しました。
- 注意: v1.51.0 という組み合わせでの実機スモークは未実施です。**確認観点**: ①ポップアップの版表示が v1.51.0 ②「照合」→「まとめて削除」で一覧が出て、件数欄の上でホイールを回すと数字が増減する ③「全件を削除」の文言が一覧の件数と一致する ④全件を押すと確認ダイアログに「一覧の全N件」と出る ⑤Tab で全件ボタンへ到達しフォーカス枠が見える ⑥ライト・ダーク双方で読める。

## v1.50.0 (2026-09-03)
**寄付の導線を1本だけ足しました**。無償で公開しているツールなので、役に立った人が任意で支援できる先へのリンクを、ポップアップの一番下と「使い方・更新情報」ページの末尾に置きました。機能の追加・削除はなく、新しい権限も要求していません。
- **ポップアップの最下部に「開発を支援する（Ko-fi）」リンクを置きました**。設定の折り畳みの外なので開かなくても見えますが、1行のテキストリンクにとどめて、バナーやポップアップでの割り込みはしません。
- **「使い方・更新情報」ページの末尾に同じ導線を置きました**。こちらは自分で開くページなので、経緯を1文添えています。
- **拡張の画面から出すのは Ko-fi だけにしました**。支援する側にアカウント登録が要らず、カード・Apple Pay・Google Pay で送れるためです。GitHub アカウントを前提にすると、この拡張の利用者の大半が通れません。README と GitHub Pages と `.github/FUNDING.yml` では GitHub Sponsors も併記します（そこを見るのは GitHub の利用者なので）。
- **どの画面でも「支援しても機能は増えない・支援しない人と使える範囲は同じ・広告は入れない」と明記しました**。有料機能の存在を匂わせて誤解させないためです。
- **YouTubeのページ側には一切表示しません**。Chrome ウェブストアのポリシーはサードパーティサイト上への表示に開示・帰属などの条件を課しているので、拡張自身の画面と配布ページの中だけに閉じています。
- **README・GitHub Pages・`.github/FUNDING.yml` にも同じ導線を足しました**。
- **新しい権限は要求していません**（`permissions` / `host_permissions` は v1.49.0 と同一です）。保存しているデータの構造（DB_VERSION）は 5 のままで、外部への送信も増えていません。リンクは通常の外部リンクで、拡張から通信は行いません。
- 注意: v1.50.0 という組み合わせでの実機スモークは未実施です。**確認観点**: ①ポップアップの版表示が v1.50.0 ②ポップアップ最下部の支援リンクが見え、押すと GitHub Sponsors が新しいタブで開く ③「使い方・更新情報」の末尾に同じ導線が出る ④ライト・ダーク双方で文字が読める ⑤Tab で支援リンクに到達しフォーカス枠が見える。

## v1.49.0 (2026-08-26)
**「後で見る」の整理まわりの使い勝手を直しました**。よく使う3つの操作が「データ管理・一括処理」の折り畳みの中にあり、削除する動画の一覧は折り畳みの外に出ていたため、一覧を読むには折り畳みを閉じる必要がありました。しかも削除の実行中は折り畳みを閉じられない作りだったので、一番読みたいときに一番読めない状態でした。できることの追加・削除はなく、置き場所と見え方の変更だけです。
- **「後で見る」の3つの操作（照合・1件だけ削除・まとめて削除）を折り畳みの外へ出しました**。並び順・絞り込みと同じ「常に見えている行」に置いたので、データ管理を開かなくても使えます。
- **削除する動画の一覧を画面中央に重ねて出すようにしました**。これまでは画面の途中に差し込む形だったため、上にあるデータ管理を開いていると下へ押し出され、一覧も削除中の進捗も読めませんでした。重ねて出すので、上に何が開いていても全件と進捗が読めます。Escape キーか背景を押すと閉じます（**削除の実行中は閉じません**。進捗がこの中にしか出ないためです）。
- **後で見るの処理中にデータ管理の折り畳みが固定されるのをやめました**。折り畳みを開いたまま閉じられなくする仕組みは、走っている処理の中止ボタンが折り畳みの中にあるためのものですが、後で見るの処理は中止ボタンを持たないのに巻き込まれていました。補完系の処理では従来どおり固定します。
- **新しい権限は要求していません**。保存しているデータの構造（DB_VERSION）は 5 のままで、既存のデータを作り替える処理も行いません。外部への送信も増えていません。
- Test: 回帰ハーネス**36本 0 failed**。画面の受入は、既存の37件に加えて今回20件を追加して全通過しました（データ管理を開いたままでも一覧が画面内に収まること、キーボードでの到達とフォーカス枠、Escape・背景での開閉、削除中は閉じないこと、200%相当の幅で崩れないこと、ライト・ダーク双方）。
- 注意: v1.49.0 という組み合わせでの実機スモークは未実施です。**確認観点**: ①ポップアップの版表示が v1.49.0 ②「後で見る」の3ボタンがデータ管理を開かずに押せる ③「まとめて削除」を押すと一覧が画面中央に出て全件読める ④Escape で閉じられる。

## v1.48.0 (2026-08-26)
**クレジット（作曲・作詞・編曲）まわりの立て直しです**。過去に保存されてしまった壊れた値を戻せるようにし、同じ動画を何度も調べ直す無駄を止め、件数が多いときに画面が固まるのを直しました。新しい権限は要求していません。
- **保存済みの壊れたクレジット値を空欄へ戻せるようにしました**。値を保存する前の検査を入れる以前は、URL・権利表示・説明文の切れ端などがそのまま作曲者名などとして保存されることがありました。これまでの補完処理は空欄しか埋めないため、いったん入った誤った値は誰も上書きできず残り続けていました。履歴画面の「データ管理・一括処理」→**「データ修復」**（既定では畳んであります）から、**下見（何件・どの値を消すかの確認）→実行**の順で戻せます。
  - **下見を通さずに実行することはできません**。下見が使い捨ての引換券を出し、実行はそれを要求します。券には対象の中身の指紋が入っているので、件数が同じでも対象が入れ替わっていれば止まります。実行時にも件数を数え直し、食い違えば1件も書かずに中止します。
  - **消した元の値は各動画の記録として残る**のでバックアップにも入り、**「元に戻す」**で書き戻せます。書き戻すのは空欄の役割だけなので、修復後に正しく補完された値を古い値で上書きしません。
  - **実行直後に自己点検**（読み取りだけ）が走り、消し残しと消しすぎの両方向を確認します。ただし「何を不正とみなすか」の判定基準そのものは点検できない旨も画面に出します。
  - 手で入力した値は修復の対象外です。概要欄から読んだ生データ・最終チェック日時には触れません。
- **概要欄から情報が取れなかった動画を毎月呼び戻すのをやめました**。「作曲・作詞・編曲のどれかが空」だけを条件にしていたため、そもそも概要欄にその記載が無い動画（一般チャンネルでは実測で約95%）が30日ごとに丸ごと対象へ戻っていました。空のまま終わった回数に応じて次に調べる間隔を **30日 → 180日 → 360日 → 720日** と延ばし、期日も動画ごとにずらして一斉復活を防ぎます。手元のデータ32,538件で**対象が3,511件から27件**になりました。何か1つでも埋まれば間隔は30日へ戻ります。
- **その間隔設定の説明が実際と食い違っていたのを直し、押す前に読める場所へ出しました**。これまで説明はホバーしないと出ないツールチップにしかなく、「30日以内」という古い文面のままでした。実行前の確認ダイアログに**今回この間隔待ちで外れた件数**とやり直す方法を出し、対象が0件のときも「対象なし（間隔待ち N件）」と理由が読めるようにしました。
- **外部データベース（MusicBrainz）へ同じ曲を何度も問い合わせるのをやめました**。これまで結果は画面を閉じると消えていたため、情報が無いと分かっている曲も実行のたび調べ直していました。結果の種類ごとに次に調べてよい日を保存します（見つからない・役割なし・候補ありは90日、通信エラーは1時間から最大24時間）。検索条件が変わったときや、足りない役割が増えたときは期限内でも調べ直します。
- **手動確認の一覧を開いた瞬間にブラウザが固まるのを直しました**。対象13,475件でカードを一度に全部組み立てており、**12.5秒**応答しなくなっていました。最初の50件だけ描き、下端まで送ると50件ずつ足す方式に揃えて**0.06秒**になりました。保存済みの行は上限を超えても必ず表示します。
- **外部データベースの照会中、進捗が数分間止まって見えるのを直しました**。1曲あたり1秒の間隔で問い合わせるため、チャンネル単位の表示だと動いていないように見えていました。「N/M曲: 曲名」を出すようにしました。
- **記録に失敗したのに「処理済み」に見える状態をなくしました**。保存に失敗しても非表示だけが先に確定してしまい、その動画が二度と処理されないことがありました。保存が成功したときだけ処理済みとして扱い、失敗はコンソールへ残します。
- **保存しているデータの構造（DB_VERSION）は 5 のまま**で、既存のデータを作り替える処理は行いません。**新しい権限は要求していません**（`permissions` / `host_permissions` は v1.47.0 と同一です）。外部への送信も増えていません。
- Test: 回帰ハーネス**34本 0 failed**。修復機能は独立レビュー2回（1回目は NO-GO・指摘2件を実装で解消しました）、変異23件すべて検出しました。
- 実データでの適用実績: 自分の手元のデータで**528件を空欄化**し、修復前後のバックアップを全件突合して、正常な値の巻き込み0・消し残し0・記録528件すべてに元の値が残っていることを確認済みです（2026-08-25）。
- 注意: v1.48.0 という組み合わせでの実機スモークは未実施です。**確認観点**: ①ポップアップの版表示が v1.48.0 ②「データ修復」の下見→実行→元に戻すが通る ③クレジット補完の確認ダイアログに間隔待ちの件数が出る ④手動確認の一覧がすぐ開く ⑤バックアップの取り込みが通る。

## v1.47.0 (2026-08-25)
**画面まわりの整理です**。よく使う操作とたまにしか使わない操作を分け、時間のかかる処理の進み具合が1か所で読めるようにしました。できることの追加・削除はなく、置き場所と見え方の変更が中心です。
- **ポップアップを日常の操作だけにしました**。常に出ているのは「最近の履歴」「履歴・分析を開く」「使い方・更新履歴」の3つです。バックアップの保存・復元、別PCとの同期、データの削除、このアプリについては「設定・データ管理」の折り畳みへ移しました。復元の差分プレビューも折り畳みの中に置き、押した位置の近くで選べるようにしています。
- **履歴画面のメンテナンス操作を折り畳みへ入れました**（「データ管理・一括処理」）。既定は畳んだ状態で、開いたか閉じたかは次に開いたときも覚えています。**進捗表示だけは折り畳みの外に残した**ので、畳んでいても走っている処理の状況が読めます。処理の実行中は中止ボタンが隠れないよう、折り畳みを開いたまま固定します。
- **時間のかかる処理の進み具合を1か所へまとめました**。進捗バー・1行の状況メッセージ・直近5件の処理履歴を同じ場所に表示します。進み具合は保存されるので、**タブを閉じて開き直しても「何が」「どこまで」進んで終わったのかが読めます**。
- **タブを閉じたときの動きを揃えました**。これまでは処理によって「止まる」ものと「見えないところで走り続ける」ものに分かれていましたが、すべて**中止**に統一しました。ただし「まとめて削除」は削除1件が終わった区切りでだけ止まるので、削除の途中で中断されることはありません。中断された場合も、何件消したかは残ります。
- **処理が途中で失われたときに「実行中」のまま止まって見える状態をなくしました**。バックグラウンドの処理が再起動した場合、残っていた「実行中」の表示を「中断」へ切り替えます。
- **アイコン付きボタンのアイコンが消える不具合を直しました**。「クレジット補完（外部DB）」ボタンは、何かメンテナンス処理を1回走らせるとアイコンだけ消えていました。
- 画面に残っていた英語のラベルを日本語へ揃え、実行後のメッセージもボタンと同じ動詞・対象名にしました（「バックアップを保存」→「バックアップを保存しました」）。
- **新しい権限は要求していません**（`permissions` / `host_permissions` は v1.46.0 と同一です）。処理の進み具合は端末の中にだけ保存され、外部へは送られません。保存するのは件数・処理名・状況メッセージだけで、動画IDやタイトルは含みません。
- Test: 回帰ハーネス**31本 0 failed**。画面の受入確認は実ブラウザ（Chromium）で**34項目すべて通過**しました。感応性＝該当箇所を1行崩すと対応する検査だけが FAIL し、戻すと全通過しました。
- 実機での動作確認は実施済みです。

## v1.46.0 (2026-08-11)
**実際にストアへ提出する版です**。v1.45.0（提出用に組んだが未提出のままだった版）に、その後 main へ入った**クレジット候補の生成をパネルで選んだプロフィールで動かす修正**（cnd7）を足しました。公開版 v1.42.8 からの差分はこの版に全部入っています。
- **公式優先フィルターのクレジット候補が、紐付けていない検索語では1件も出なかったのを直しました**（cnd7）。パネルで選んだプロフィールと、候補生成が実際に見ていたプロフィール（検索語から解決）が別物だったのが原因です。候補リストは選択中のプロフィールで作り、隠す・残すの分類は従来どおり検索語から解決したプロフィールで判定します（分類まで選択中に寄せると無関係な検索で絞り込みが緩むため、この非対称は意図的です）。
- クレジットのデータベース照会は1回のままで増えていません。二段階の明示採用も変更ありません。
- 権限は増えていません（`permissions` / `host_permissions` は v1.45.0 と同一です）。
- Test: 回帰ハーネス**29本 0 failed**。cnd7 分は `tests/verify_official_search_filter_credits.js` に REQ-1〜5 を追加しました（19 passed）。感応性＝呼び出し側の分離を潰す変異で REQ-1/REQ-2 の2件が FAIL・復元後 SHA 一致を確認しました。
- 注意: v1.46.0 という組み合わせでの実機スモークは未実施です。**確認観点**: ①ポップアップの版表示が v1.46.0 ②Fix Credits 後に URL・曲名・別役割ラベルの混ざったクレジットが増えない ③公式優先フィルターで、紐付けていない検索語でもクレジット候補が出る ④後で見るの照合・削除が従来どおり動く ⑤バックアップの取り込みが通る。

## v1.45.0 (2026-08-10)
**実際にストアへ提出する版です**。v1.44.0（v1.43.x の修正まとめ）に、作業ブランチで作っていた**後で見る整理**（v1.43.12）を統合しました。v1.44.0 と v1.43.12 は提出せずローカルに留めた版なので、公開版 v1.42.8 からの差分はこの版に全部入っています。
- **後で見る（Watch Later）の整理**を収載しました: 視聴済みDBとの照合スキャン・1件削除・一覧確認つきのまとめて削除です。削除は「後で見る」から1件外す操作だけに絞ってあり、content script 側の中継が `playlistId` と操作種別を毎回検査して、それ以外の編集要求を拒否します。
- 権限は増えていません（`permissions` / `host_permissions` は v1.44.0 と同一です）。
- 統合で `extractItemsAndContinuation` が `findFirstSetVideoId` を呼ぶようになり、`tests/verify_liked_sync_behavior.js` が本番コードを切り出す際に依存を取りこぼして落ちました。切り出しは「次の関数宣言まで」を拾う作りなので、間に関数が挿入されると手前で切れます。依存する定数・関数を名指しで束ねるよう直しました（本番コードの変更はありません）。
- Test: 回帰ハーネス**29本 0 failed**。感応性＝ページ間で開始時アカウントを固定するのをやめると `verify_liked_sync_behavior` の REQ-A2 が FAIL・復元後 9 passed（`background.js` の sha256 前後一致）。
- 注意: v1.45.0 という組み合わせでの実機スモークは未実施です。**確認観点**: ①ポップアップの版表示が v1.45.0 ②Fix Credits 後に URL・曲名・別役割ラベルの混ざったクレジットが増えない ③後で見るの照合・削除が従来どおり動く ④バックアップの取り込みが通る。

## v1.44.0 (2026-08-10)
**ストア公開版 v1.42.8 以来の提出版**。新機能を足す版ではなく、v1.43.x で積み上げた修正をまとめて利用者へ届けるための版上げ。中でも**概要欄クレジットの誤保存を保存前に止める仕組み**（v1.43.11）が公開版に入るのがこの版の主目的。
- **バックアップの取り込みが「1件でも壊れていると全部落ちる」のをやめた**（2gkw）。読める行は取り込み、壊れた行・形式不正・部分的にしか成功しなかったことを画面に出す。あわせて、不正な高評価同期メタを黙って捨てる／視聴の取り込みが成功した後に高評価側が失敗しても見えない／任意項目の型違いでレコードごと落ちる、の3点を塞いだ。
- **公式プロファイルの「直せない状態」を画面から直せるようにした**（7jos）。v1.43.5〜v1.43.6 で小文字のまま保存されたチャンネルIDを、登録し直さずに修復できる。Analyze の候補登録に検索語の結び付けも追加。
- **クレジット候補生成の推定所要時間の下限を実挙動へ合わせた**（9ni6）。通信が0回になる2経路を反映し、短すぎる表示を解消。
- **公式優先フィルターで、未知の動画のクレジットを明示操作のときだけ調べられるようにした**（qdo5 PR6）。
- **高評価同期の応答が遅れて届いたときに、画面とコピー用プロンプトへ反映されない穴を塞いだ**（l1cm）。
- **外部通信の開示に MusicBrainz を追記**し、公開文書と実装の食い違いを解消（ffkt・`docs/privacy.html`）。
- Test: バックアップ復元のスモークを Playwright で自動化。高評価同期の3経路・公式プロファイル修復導線・所要時間の見積り・視聴3状態に、実コードを走らせる挙動試験を追加。回帰ハーネス28本 0 failed（2026-08-10 実走）。
- 注意: v1.44.0 という組み合わせでの実機スモークは未実施（v1.43.11 単体のスモークは 2026-08-05 に PASS 済み）。**確認観点**: ①ポップアップの版表示が v1.44.0 ②Fix Credits 後に URL・曲名・別役割ラベルの混ざったクレジットが増えない ③バックアップの取り込みが従来どおり通る。

## v1.43.12 (2026-08-08)
**「後で見る」に溜まった視聴済みの動画を、確認しながら消せるようにした**（実測で582件中41件が視聴済みで、手作業では終わらないため）。
- **照合**: 後で見るを全件取得し、視聴済みデータベースと突き合わせて件数だけを出す。ここでは何も削除しない。
- **1件だけ削除 / まとめて削除**: まとめて削除は対象を全件一覧表示してから件数を指定して実行する（既定5件）。取り消せない操作なので、いきなり全部は消さない。進捗は逐次表示する。
- 削除の宛先は動画IDではなく「その行のID」。同じ動画を2回入れていれば行は2つあり、動画IDで消すと片方だけ消えて両方消えたように見えるため。同じ動画が2行あるものはまとめて削除の対象から外す。
- 視聴済みデータベースが答えられなかった動画は候補に入れない（データベースのエラーを「未視聴」に変換しない）。
- 削除の直前にアカウントを取り直して再照合する。1件でも失敗したらそこで停止する。
- 成功は YouTube が明示的に成功を返したときだけとする。応答があっても成功と書かれていなければ「消えたか不明」として扱う。消えていないのに消したと報告するほうが回復不能なため。
- 実測（実機）: 削除しても他の行のIDは振り直されない（578行中0件）。引き継ぎ資料の前提と異なったため、まとめて削除は1回の照合で複数件を消す設計にし、10件ごとの再照合で前提が崩れていないかを確認する。崩れていれば停止する。
- 実測（実機）: 3件削除して「未視聴 537件」は不変。未視聴の行に一度も触れていないことを確認した。
- Test: 新規 `tests/verify_watch_later_core.js` 112件。感応性＝画面から background への開始メッセージを削除すると2件 FAIL・メッセージ名を食い違わせると2件 FAIL・復元後 112 passed。全25ハーネス 0 failed。
- 既知の限界: 画面と background の受け渡しを検査するピンは、当初 background 側しか見ておらず素通りしていた（実機で「削除中…」のまま固まる不具合が出た）。範囲を絞って修正済みだが、同種の契約は他機能にも残っている。
- 注意: まとめて削除の実機実行は未実施。失敗経路（アカウント切替・時間切れ・通信失敗・IDの振り直し）もテストで固定しただけで実機では踏んでいない。**確認観点**: ①照合の件数が実際の本数と合う ②まとめて削除の後も「未視聴」の件数が変わらない ③進捗が動く。

## v1.43.11 (2026-08-04)
**概要欄クレジットの誤保存3類型を保存前に遮断**（独立調査で URL 型以外の汚染値が素通りしていたことが実測で判明したための追加修正）。
- 未認識の単語ラベル（`Xxx:`）を値の境界として扱い、`Composer: Song Title` の曲名や `Lyrics: Vocal: Alice` のような別役割ラベル入りの値を人名として保存しないようにした。
- 人名でない `BGM` を拒否（完全一致のみ・`BGM Records` などの名称は対象外）。
- 動画タイトルと同一の値を NFKC・空白正規化で照合して拒否。取得時に watch ページのタイトルと照合し、保存時も再検査する。
- あわせて収載: クレジット候補生成の推定所要時間を実際の通信モデルへ補正（9ni6）／複数名クレジット（編曲2名など）と creditsRaw の保持に対応（7kyr）。
- Test: `tests/verify_credit_validator.js` 75→90。感応性＝非人物語リストを空にすると2件 FAIL・タイトル同一性判定を無効化すると5件 FAIL・復元後 90 passed。クレジット系4ハーネス 0 failed。
- 注意: 実機スモーク未実施（拡張の再読込が必要）。**確認観点**: ① Fix Credits 後に URL・権利表示・曲名・`BGM`・別役割ラベルの混ざった値が増えない ② 正常な人名の取得が退行しない。

## v1.43.10 (2026-07-30)
**高評価データの復元・同期で、確認できない情報を誤って取り込まないよう安全性を高めた。**
- 持ち主を確認できないバックアップを復元した場合、どの取り込み方法でもアカウント確認を飛ばして同期が進まないように修正。
- YouTube 側の一覧が実際の「高く評価した動画」か確認できない場合、推測した動画情報をデータベースへ保存しないように修正。
- YouTube からの応答に3秒以上かかる場合の回帰テストを5件追加。高評価同期のテストは147件から164件となり、遅い応答でも上記の安全確認が働くことを固定。

## v1.43.9 (2026-07-30)
**拡張の中に「使い方と更新情報」画面を追加**（機能が増えて説明を探す先が無かったため）。ポップアップの Guide から開く。
- **使い方**は「〜したいとき」単位の手書き。いまの状態だけを書き、経緯は書かない（経緯は更新履歴の役割）。
- **更新履歴**は `CHANGELOG.md` から `tools/build_whatsnew.py` で機械生成する（`whatsnew_data.js`）。二重管理にすると必ず片方が古くなるため、正本は CHANGELOG.md ただ1つ。最新8版は詳細つき、それ以前は折りたたみ。
- **腐り検出**を回帰テストに入れた: ①CHANGELOG を更新して再生成し忘れると落ちる（`build_whatsnew.py --check`）②使い方が引用するUI文字列が現物のHTML/JSから消えると落ちる ③manifest のバージョンと最新エントリの不一致 ④配布物への同梱漏れ ⑤更新履歴に絵文字が混ざっていないこと。
- 生成時に CHANGELOG の強調記号（警告・完了マーク）を落とす。UIに絵文字を出さない方針のため、文頭のものは「注意:」へ置き換える。
- Test: 新規 `tests/verify_whatsnew.js` 10件。感応性＝CHANGELOG に版を足して再生成しないと同期検査が FAIL、使い方が指すボタン名を改名すると照合が FAIL。全21ハーネス 0 failed。
- 既知の限界: UI文字列の照合は部分一致なので、**同じ文字列が他の箇所にも残っている改名は検出できない**（例: タブ名だけ変えてもセクション見出しに同じ語が残る）。完全な削除・改名は検出できる。
- 注意: 実機スモーク未実施（拡張の再読込が必要）。**確認観点**: ①ポップアップに Guide が出る ②押すと使い方と更新履歴が表示される ③最新が v1.43.9 と出る。

## v1.43.8 (2026-07-30)
**公式プロファイル候補が「登録済み」を持たない問題をまとめて解消**（実利用フィードバック）。候補一覧が状態を一切持たず、登録しても残り続け、しかも二重登録を止める仕組みが無かった。
- **二重登録の防止（実害）**: `mutateConfirmedRegistration` が毎回 `createProfile` を呼んでいたため、同じ候補を2回登録すると**プロフィールが2つ**できていた（id に `-2` が付く）。既に同じチャンネルが登録されていれば `already-registered` を返して**新しいプロフィールを作らない**ようにした。UI もその旨を出す。
- **登録済みを一覧から外す**: 登録時に候補の出どころ（Analyze の集計チャンネル名）を `sourceChannelName` として保存し、それを主キーに登録済み判定する。プロフィール名を編集して保存しても紐づく。v1.43.7 以前の登録データには無いので、チャンネル表示名・プロフィール表示名でフォールバック照合する。
- **手動で候補から外せるようにした**: 各行に「候補から外す」を追加（複数アーティストが混ざるチャンネルなど）。除外は設定に永続化し、一覧下部に「非表示: 登録済み N件 / 除外 M件（名前）」と**「除外をすべて戻す」**を出す＝誤操作を戻せる。
- **登録・除外の直後に一覧を描き直す**（従来は再読込するまで反映されなかった）。空状態も「候補が無い」ではなく「登録済み N件・除外 M件は非表示」と理由を出す。
- Test: `tests/verify_analyze_official_profiles.js` 21→34。二重登録の拒否・改名しての再登録も拒否・出どころ保存・旧データのフォールバック照合・除外の冪等性と復元・sanitizer 通過・仕分け・除外ボタンの結線・空状態の文言を固定。感応性＝二重登録ガードと `sourceChannelName` を潰すと2件 FAIL・復元後 sha256 一致。全20ハーネス 0 failed。
- ⚠️ 実機スモーク未実施（拡張の再読込が必要）。**確認観点**: ①登録した候補がその場で一覧から消える ②同じチャンネルをもう一度登録しようとすると「登録済みです」と出てプロフィールが増えない ③「候補から外す」で消え、「除外をすべて戻す」で戻る。

## v1.43.7 (2026-07-30)
**「公式プロファイル候補」を専用タブへ分離**（実利用フィードバック＝アーティストタブに常駐していてノイズになる）。
- Analyze 画面のタブに「公式プロファイル」を追加し、候補一覧・確認・登録フォームを `azOfficialPanel` へ移設。アーティストタブは集計テーブルだけに戻した。
- 候補の生成ロジック・登録の確認ゲート・保存内容は**一切変更なし**（表示位置のみ）。
- Test: `tests/verify_analyze_official_profiles.js` 17→21。タブ→パネルの**配線ドリフト検出**を追加（全 `data-aztab` がマップに存在する／全マップ値の id が history.html に実在する／セクションがアーティストタブ側に残っていない／確認UI一式が同じパネル内にある）。感応性＝マップから `official` を外すと2件 FAIL・復元後 sha256 一致。
- ⚠️ 実機スモーク未実施（拡張の再読込が必要）。**確認観点**: ①「公式プロファイル」タブをクリックすると候補一覧が出る ②アーティストタブに候補欄が出ない ③他タブの表示が従来どおり。

## v1.43.6 (2026-07-30)
**「候補チャンネルを開く」がトップページに飛ぶ不具合を修正**（実利用フィードバック / v1.43.5 の 7jos）。候補の多くを占める Topic チャンネルはハンドルを持たないため oEmbed が `/channel/UC...` を返すが、その path を**比較用の正規化関数（小文字化する）**に通してから URL を組み立てていた。YouTube のチャンネルIDは case-sensitive で、小文字化した `/channel/uc...` は **404**（実測）。ハンドル `/@Name` は case-insensitive のため一部だけ動いて見えていた。
- **併発していた実害（同根・こちらの方が重い）**: 保存する `channelId` も同じ小文字 path から切り出していたため、検索結果側が返す実ID（`UC...`・字面保持）と exact 比較で一致せず、**Analyze から登録した公式チャンネルが公式優先フィルターで機能していなかった**。
- Fix: `official_search_filter_core.js` に**字面を保つ** `canonicalChannelPath()` を追加し、`normalizeChannelPath()` はその小文字版として再定義（比較の意味論は不変）。`analyze_official_profiles.channelFromInput()` が遷移URL・保存IDの両方を字面保持側から作るようにした。
- ⚠️ **v1.43.5 で登録済みの公式プロファイルは、チャンネルIDが小文字で保存されている**ため登録し直しが必要（自動移行は入れていない）。
- Test: `tests/verify_analyze_official_profiles.js` 12→17。ID path・ハンドル・保存IDの字面保持、比較正規化が従来どおり畳むこと、字面保持IDで `isSameChannel` が一致することを固定。感応性＝修正を戻すと新規3件が FAIL・復元後 sha256 一致。全20ハーネス 0 failed。

## v1.43.5 (2026-07-29)
**Analyze画面から公式プロファイルを半自動登録できるようにする**（PENDING id:7jos）。公式優先フィルターの初期設定は channelId を手で探して登録する必要があり、コストが高かった。Analyze（分析）画面は既にアーティスト・クレジット・チャンネルを集計しているので、そこから候補を出して確認1回で登録できるようにした。
- `official_profile_store.js` を新設し profile/channel の保存経路を共有化（content script へ追加・**新規権限なし**）。
- Analyze の集計から公式/Topic候補を提示し、**ユーザー確認後に** profile＋channel を保存する。
- 名前一致だけで公式確定はしない原則を維持（未確認時は storage の read/write ゼロ）。
- Test: `tests/verify_analyze_official_profiles.js` 12件。感応性＝confirmed ゲート2箇所を潰すと 3 failed・復元後 12/12。
- ⚠️ 実機スモーク未実施。

## v1.43.4 (2026-07-29)
**クレジット候補生成の事前確認に推定所要時間と件数上限を追加**（PENDING id:9ni6）。v1.42.15 で件数の事前提示は入ったが、「何分かかるか」と「何件で止めるか」は選べなかった。
- 確認ダイアログに、対象件数と `background.js` の実レート制御値から算出した**推定所要時間**を表示。
- 処理件数の上限（全件 / 上位N件）を選べるようにし、生成ループがN件で停止する。
- Test: `tests/verify_manual_credits_ui.js` に3ケース追加（58→61 passed）。感応性＝上限適用行を差し替えると当該1件のみ FAIL・復元後 61/61。
- ⚠️ 実機スモーク未実施。

## v1.43.3 (2026-07-28)
**公式チャンネル候補をクレジットDBから推測して提示する**（PENDING id:7kyr）。公式チャンネル登録が「channelId を自分で探す」手作業でしかできなかったのを減らす。
- 検索結果の videoId 群からクレジットを **DBへ一括取得**（1件ずつ問い合わせない）。
- `creditAliases` を NFKC 正規化して突き合わせ、公式/関連チャンネル候補を生成。
- 候補は**提示のみ**。`userAccepted=true` の明示採用時だけ登録する（名前一致・部分クエリ一致だけでは自動確定しない）。
- `CATEGORY.CREDIT_RELATED` / `hasRelatedCredit` を実配線（従来は false 固定の scaffold）。
- Test: 新規 `tests/verify_official_search_filter_credits.js` 13件・既存全19本 0 failed。感応性＝10変異＋独立変異1件（明示採用チェックを潰すと2件 FAIL・復元後 SHA 一致）。
- ⚠️ 実機スモーク（実YouTube検索DOM・実DB/offscreen lifecycle・SPA遷移）未実施。

## v1.43.2 (2026-07-28)
**高評価同期を開始時のタブ・認証アカウントへ固定する**（HANDOFF §8.1 / PENDING id:w2mp）。同期中に別タブ・別アカウントへ切り替えると、別アカウントの結果を取り込みうる穴があった。
- 同期開始時に syncSessionId / tabId / authUser を固定し、終了時に一致を確認する。
- 途中の fetch 応答が別 authUser だった場合のガードを配線。
- Test: `tests/verify_liked_sync_robustness.js` を 138→147 passed へ。中間HTMLの authUser 照合は**既存テストで無試験だった**（条件を false に潰しても 146 green のまま）ため、開始・終了は同一で fetch 応答だけ別 authUser のケースを追加し、browse未実行・終了時ガード未到達・DB書込み0 を検証。感応性＝正常147 / 変異146+1 failed / 復元147。

## v1.43.1 (2026-07-25)
**不正な likedSyncMeta の import 警告を配線**（PENDING id:2gkw ①）。バックアップ import 時、`likedSyncMeta`（高評価の同期アカウント情報）が存在するのに非plain-object（string/number/boolean/array）だと、従来は**無警告で null 化**され利用者が気づけなかった。既存の `likedStructural`（非配列 likedVideos）と対称に可視化する。**捨てる挙動は不変**（throwしない・meta は従来どおり null 化）＝診断フラグと警告表示の追加のみ。
- `db.js`: `parseImportData` に `likedMetaStructuralError`（present かつ非plain-object限定＝空object・identity欠落の正当metaは誤警告しない）／`diffImport.invalid` へ伝播。
- `offscreen.js`: importPayload・replaceApply 両経路の dropped へ配線。
- `popup.js`: プレビュー / import結果 / sync結果 の3経路に警告表示（droppedNote 配列化で複数理由を併記）。
- Test: `tests/verify_import_modes.js` 13→24。旧コードでは `likedMetaStructuralError=undefined` ＝新テスト FAIL（退行検出力あり）。
- 安全: DB書込 / データ削除 / 外部通信 / manifest権限 / DBスキーマ 変更なし。

## v1.43.0 (2026-07-23)
**YouTube検索に「公式優先フィルター」を導入**（PENDING id:qdo5 / PR1〜PR4＋後続2件）。検索結果でアーティストの公式・本人Topicチャンネルを見やすくする新サブシステム。転載の自動判定はせず、**登録チャンネルのホワイトリスト方式**。
- PR1: 純粋関数 core＋専用テスト（未配線）。
- PR2: 仮UI＋検索結果ページへの安全配線。
- PR3a/3b/3c: 設定保存基盤（`chrome.storage.local`・mode永続化）／プロフィール・投稿元管理／queryBinding・プロフィール別 mode。
- PR4: 発掘モード＋3つのUI契約（公式のみ / 発掘 / すべて表示）。
- 追加: 登録不要のグローバル「その他を隠す」トグル（設定ゼロで使える）／パネルを**既定折りたたみ**の非侵襲UIへ（実利用フィードバック＝常時パネルが YouTube の結果とUIを塞ぐ、への対応）。
- 安全条件: `.ywh-osf-hidden` 限定・`style.display` / watched dataset / 並び順 / 件数に触れない・manifest権限・外部通信の変更なし。
- Test: 全18ハーネス 727 passed / 0 failed。
- ⚠️ 実機スモーク未実施。

## v1.42.15 (2026-07-23)
**クレジットの手動確認とロール別 provenance（サブバッチ1 A/B/C）**。
- A: role別 provenance と manual credit 書込みのデータ層。
- B: 不足クレジットの手動確認UI（MusicBrainz を呼ばない独立view）。
- C: Enrich候補生成の **fetch前ゲート**。対象動画数と対象チャンネル数（distinct）を提示して開始/キャンセルを選べるようにした。キャンセルは fetch・`enrichCreditsMb`・DB書込みを一切出さず状態不変（副作用0）。書き戻し前の既存 confirm は別境界として維持。
- Test: `tests/verify_manual_credits_ui.js` に7チェック追加（独立VERIFYで mutation survival 0/5）。全スイート 535 passed / 0 failed。
- 外部通信先・host_permission の追加なし。

> ⚠️ v1.42.15〜v1.43.5 は、実装時にバージョンを上げそびれたぶんを **2026-07-30 に遡って機能単位で採番**したもの（コードは各コミット時点のまま）。以後は機能ごとにその場で `manifest.json` を上げ、本ファイルへ追記する。

## v1.42.14 (2026-07-12)
**概要欄クレジット補完（Path A）を「動画まるごと」から「不足ロール単位」判定へ**（HANDOFF §3.1 + §3.4 軽量版 / PENDING id:wryh・Path B に続く残り）。「クレジット補完（概要欄）」ボタンの対象選定 `runFixCredits` の targets フィルタが `!(composer || lyricist || arranger || creditsRaw)` ＝**作曲・作詞・編曲のどれか1つでも埋まっていれば永久に除外**していたため、「作曲だけ埋まって編曲が空」の部分クレジット動画が二度と概要欄を再スキャンされなかった（取りこぼし・HANDOFF §14 最優先）。Path B（enrich_credits.js の MusicBrainz/uta-net ウォーターフォール）は v1.42.13 までで role-unit 化済みだが、概要欄バッチ（Path A）は whole-video 判定のまま残っていた。
- **Fix(§3.1・ロール単位判定)**: 対象選定を新モジュール `credit_target.js` の `isFixCreditsTarget()` に集約。composer/lyricist/arranger の**どれかが空なら対象**に含める（既存値は上書きしない＝background の `UPDATE_CREDITS` が `!existing[k]` で空欄のみ埋める挙動は不変）。判定を enrich_credits.js から独立させ Path A を自己完結に保つ（Path B は据え置き・単一ソース原則）。
- **Fix(§3.4 軽量・再取得クールダウン)**: 概要欄は**単一ソース**なので、内容が変わらない動画を即再取得しても同じ結果しか返らず、無制限に再fetchすると YouTube の bot チャレンジを踏む。取得元別 `attempts` スキーマ（§3.4 フル・DB v6 マイグレーション）は**別PRに据え置き**、既存の `creditsCheckedAt`（この経路では＝YouTube取得時刻）を **30日リトライ窓**として流用。「チェック済みスキップ」ON 時は**直近30日以内にチェック済みの動画だけ**を除外し、それより前にチェックした動画（パーサ改善・概要欄編集で拾える可能性）は再取得の対象に戻す。取得失敗（`creditsCheckedAt` 未スタンプ）は従来どおり即再試行可。「スキップ」OFF は不足ロールのある動画を窓に関係なく強制再取得。
- **UI**: 「チェック済みスキップ」チェックボックスの説明を新挙動（最近チェック済み=30日以内を除外／それ以前は再取得対象）に更新。DB スキーマ・background の書き込み経路は不変。
- **Test**: `tests/verify_credit_target.js`（node・**24件**）。§3.1 回帰（旧 whole-video ゲートが部分クレジット動画を EXCLUDE ／新ゲートが INCLUDE を両方 assert・退行検出力を実測）＋ role-unit（部分/全埋め/未取得 Topic）＋ クールダウン（直近スキップ/40日で復活/30日境界/skip OFF 強制/取得失敗は即対象/既定値 true）＋定数 sanity。Path B の `verify_enrich_credits_roles.js`（26件）も回帰 green。**24 + 26 passed**。
- **既知の割り切り（軽量版の範囲）**: 単一 `creditsCheckedAt` を全取得元共通のクールダウンに流用するため、YouTube と MusicBrainz を独立に再試行日管理する用途では不足（＝§3.4 フルの per-source `attempts` は別PR）。概要欄が実際には変わっていない動画も30日窓の満了ごとに再fetch対象になりうる（パーサ改善時に拾える利点とのトレードオフ・件数は実行前の confirm ダイアログで可視）。初回実行時に「30日以上前にチェック済み＋不足ロールあり」の動画がまとまって対象化しうるが、レート制限・中止可能・confirm で件数提示のため暴走はしない。
- ⚠️ **実機スモーク未実施**（拡張再読込が必要）。`history.js` / `history.html` 変更＋新規 `credit_target.js` のみ・DBスキーマ据え置き＝移行なし。**確認観点**: ①「クレジット補完（概要欄）」を開くと、作曲だけ埋まって編曲が空の Topic 動画が**対象件数に含まれる**（旧版では除外されていた）②「チェック済みスキップ」ON で直近チェック済みが除外され、30日以上前は含まれる ③通常の全埋め動画は対象にならない ④confirm ダイアログの件数が想定より極端に多くないか（多ければ中止できる）。

## v1.42.13 (2026-07-12)
**高評価同期: unknown保存の確認が account-change 確認まで同時承認してしまう穴を塞ぐ**（Codex 2026-07-11 wrapup-review_9 M1 / PENDING id:ivhb）。`account-unknown` の初回確認後、analyzer の同期ボタンハンドラが2回目の `SYNC_LIKED` に `confirmUnknownAccount:true` と `confirmAccountChange:true` を**同時に**渡していた。background は unknown ガード（L2466）→ account-change ガード（L2481）の二段構えだが、UI が両フラグを一度に渡すため、**既存 `likedSyncMeta` が既知アカウントでも「未識別のまま保存しますか？」の1確認だけで known→unknown の account-change まで承認扱い**になっていた。実害: owner 抽出が一時的に失敗しただけの同期で、既存の既知アカウントとは別の未識別アカウントの高評価が同じデータセットに混入し、推薦材料・集計・エクスポートが汚染される。
- **Fix(M1・ガードごとに個別確認)**: 確認エスカレーションを純関数 `resolveLikedSync({ doSync, confirm })` に切り出し（DOM 非依存＝ユニットテスト可）、**フラグを個別に累積**するよう変更。`account-unknown` 承認後の再実行は `confirmUnknownAccount` のみを運び、既存メタが既知なら background が `account-changed` を返す → 既存の account-changed ハンドラが「旧: 既知 / 新: unknown」を表示して**第2確認**に進む → 承認で両フラグを付けて保存。ボタンハンドラは `confirm(kind, resp)` コールバックでダイアログ文言を組むだけに縮退。first-sync unknown（メタなし）と unknown→unknown は従来どおり1確認で保存（誤った第2確認は出さない）。
- **Test**: 純関数 `resolveLikedSync` を analyzer.js から brace 抽出し、**フラグ依存の忠実な background モック**（L2466/L2481 のガードを再現）で駆動する escalation テスト11件＋drift guard 3件。known→unknown で①両ガードが順に発火・確認される②再実行が3回（初回＋2再実行）③unknown 再実行は `confirmUnknownAccount` のみ（`confirmAccountChange` を含まない）④最終再実行で両フラグ⑤change を decline すれば保存されず cancel、を検証。**旧ハンドラ（両フラグ同時）では account-changed が発火せず known→unknown が単一確認で保存される＝RED を実測確認**（feedback_regression_test_must_fail_on_old）。**123 passed → 137 passed**。
- **別解は見送り**（Codex disposition どおり）: 別解1（dry-run/commit 分離）・別解3（unknown を別 namespace に隔離）は現行の二段確認で実害を塞げるため過剰。identity 強度モデル（別解2）は v1.42.11/12 の name-only で既に部分導入済み。
- ⚠️ **実機スモーク未実施**（拡張再読込が必要）。`analyzer.js` のみ変更・background/DBスキーマ据え置き＝移行なし。**確認観点**: ①既知アカウントで同期後、owner 抽出が失敗する状況（未ログイン等）で再同期 → 「未識別のまま保存しますか？」を承認 → **続けて「アカウントが変更されています 旧:既知 / 新:(unknown)」の第2確認が出る**こと ②その第2確認を拒否すると保存されないこと ③通常の識別済み同期では確認ダイアログが一切出ないこと。

## v1.42.12 (2026-07-11)
**name-only 弱識別の2つの穴を塞ぐ（強い識別への格上げ＋コピー用プロンプトへの警告伝播）**（Codex 2026-07-11 wrapup-review_10 M1/M2 / PENDING id:eekv）。v1.42.11 で name-only を可視化したが、①格上げ経路と②警告の伝播が弱かった。
- **Fix(M1・強度ランクで格上げ)**: `syncLikedPlaylist` の browse owner 復元条件が `!ownerChannelId && !ownerHandle && !ownerName`（＝**HTML が完全に空のときだけ**）だったため、HTML から**表示名だけ**取れた name-only 状態では、初回 VLLL browse 応答に channelId/handle があっても `extractOwnerIdentity(initResp.data)` を試さず、弱い表示名のまま `accountId` に保存していた（v1.42.11 の「表示名は弱い」という主旨と不整合・同名混入と account-change ノイズが残存）。識別を**強度ランク（channelId/handle=2 > 表示名=1 > なし=0）**で扱い、browse がより強ければ**厳密増加で上書き**するよう変更。VLLL browse は本人の高評価プレイリストに対して authoritative なので identity を丸ごと採用して安全（表示名が食い違えば既存の account-change ガードが発火）。`identitySource` を `html`/`browse` から **`html-strong`/`html-name-only`/`browse-upgraded`** に細分（診断可読性向上・強識別で browse 復元は従来どおり `identityConfidence='browse-recovered'`）。
- **Fix(M2・コピー用プロンプトにも弱識別警告)**: analyzer のメタ行では `name-only`/`unknown-confirmed` を赤表示していたが、`renderPrompt` の高評価 Top30 セクションは `partial` だけ注記し `identityConfidence` を見ていなかった。**Top30 はまさに外部の推薦AIへ持ち出すデータ**なので、コピー後に弱識別警告が落ちると混入リスクのある高評価データが完全なデータとして扱われる。純関数 `likedPromptNotes(meta)` を新設し、`partial`（部分同期）／`unknown-confirmed`（アカウント未識別）／`name-only`（表示名のみ弱識別）の注記をプロンプト本文に出力（DOM 非依存なのでユニットテスト可）。
- **Test**: E2E **Scenario K**（HTML=表示名のみ・browse header に channelId/handle → `accountId` が **channelId に格上げ**・`identityConfidence='browse-recovered'`・`identitySource='browse-upgraded'`）＋ M1 drift guard（強度ランク上書きが body に残ること）＋ M2 `likedPromptNotes` ユニット7件（name-only/unknown-confirmed で警告・強識別で無警告・partial 独立・両立・meta なしで空）＋ renderPrompt drift（`likedPromptNotes(likedMeta)` を実際に消費すること）。**Scenario K/M1 drift は旧コードで RED（4件）・M2 drift も RED＝退行検出力を実測確認**。**110 passed → 123 passed**。
- **別解 L1/L2 は見送り**（Codex disposition どおり）: L1（name-only を保存単位でも隔離 namespace に分離）は現状でも可視化されるため Low・次回 identity 改修で合わせて検討。L2（CHANGELOG 未検証事項をテスト側 pending fixture 化）も任意ドキュメント改善のため見送り。
- ⚠️ **実機スモーク未実施**（拡張再読込が必要）。`background.js` / `analyzer.js` のみ変更・DBスキーマ据え置き＝移行なし。**確認観点**: ①通常時（channelId/handle 取得）はメタ行・プロンプトともに弱識別注記が出ないこと ②HTML が表示名だけ・browse に channelId/handle があるケースで `accountId` が channelId に格上げされ、メタ行が `ℹ️ アカウントはブラウズ応答から復元` になること ③name-only のまま確定するケースでコピーしたプロンプト先頭の高評価セクションに `表示名のみ（弱識別）` 注記が入ること。

## v1.42.11 (2026-07-11)
**高評価同期で「表示名だけの識別」を強い識別扱いしない（`identityConfidence` に `name-only` を追加）**（Codex 2026-07-11 wrapup-review_9 M2 / PENDING id:2oc3）。`extractOwnerIdentity` は `ownerText.runs[0].text` を `ownerName` に入れるが、`navigationEndpoint.browseEndpoint` が無いと channelId/handle を得られない。にもかかわらず `accountId = ownerChannelId || ownerHandle || ownerName || 'unknown'` により**表示名だけを accountId として採用**しており、①`'unknown'` ではないので account-unknown ガードを通らず ②`identityConfidence` も `html` / `browse-recovered` になり**通常の完全識別成功と見分けが付かなかった**。channelId/handle は強い識別だが、表示名だけは**同名の別チャンネル・表示名変更に弱い**——channelId/handle を失った応答で表示名だけが一致すると、別アカウントの高評価が同じデータセットに静かに混入し、account-change 検出も同名同士を区別できない。
- Fix(M2・弱識別マーカー): `strongIdentity = !!(ownerChannelId || ownerHandle)` を判定し、accountId が表示名のみ（強い識別が無い）のときは `identityConfidence = 'name-only'` を記録。強度優先順位は **`unknown-confirmed` > `name-only` > `browse-recovered` / `html`**（browse から復元しても強い識別が無ければ `name-only`）。
- Fix(M2・メタ行で可視化): analyzer のアカウント行に `⚠️ 表示名のみで識別（同名の別アカウント混入に注意・再同期で強い識別が付けば解消）` を赤表示（`liked-partial` クラス付与）。次回開いても「通常の完全成功」と同じ見た目にならない。
- **ブロッキング確認は追加しない（設計判断）**: name-only は `unknown` より強い識別で、v1.42.10 M1 は「browse 復元で不要なプロンプトを減らす」方向だった。name-only ごとに確認を挟むとその設計に逆行しノイズになる。文字列が変わる劣化（強識別 `UCabc` → 表示名 `Ken`）は既存の account-changed ガードが既に発火する。残る静かな穴は「同名の別アカウントで文字列一致」のみで、これは確認ダイアログでも判別不能なため、**可視化が最も正直で過剰でない対処**と判断（Codex 別解2「弱い方向への遷移は警告」を可視化で実装・保存保留は見送り）。
- Test: 単体（`extractOwnerIdentity` が `ownerText.text` のみ・`browseEndpoint` 無しで name 取得・channelId/handle 空）＋ drift guard（body に `'name-only'` 分岐と `ownerChannelId || ownerHandle` 強識別判定が残ること）＋ E2E Scenario J（HTML degraded・browse header が表示名のみ → **confirmUnknownAccount なしで成功**・`accountId='Ken'`・`identityConfidence='name-only'`（`browse-recovered` より優先）・meta 永続）。**Scenario J は旧コードで RED**（name-only を `browse-recovered` と記録＝退行検出力あり）。**100 passed → 110 passed**。
- ⚠️ **実機スモーク未実施**（拡張再読込が必要）。`background.js` / `analyzer.js` のみ変更・DBスキーマ据え置き＝移行なし。**確認観点**: ①通常時（channelId/handle が取れる）はメタ行に `name-only` 注記が出ないこと ②実LL応答で `ownerText` に browseEndpoint が付かないケースが実在すると `⚠️ 表示名のみで識別` が出る（＝弱識別の可視化が意図どおり効く）。

## v1.42.10 (2026-07-11)
**高評価同期の degraded mode でアカウント識別を諦めるのが早すぎる問題を塞ぐ**（Codex 2026-07-10 wrapup-review_8 M1 / PENDING id:fc16）。v1.42.8 の degraded mode（`ytInitialData` parse 失敗でも同期を止めない）は正しかったが、`parseLikedPlaylistHtml` の owner 抽出が **`ytInitialData = {...};</script>` の end-anchored 正規表現1本**に依存しており、YouTube が代入形式・script の包み方を変えただけで、HTML内に owner 情報が残っていても `no-ytInitialData` → owner unknown → `account-unknown` 確認ダイアログへ流れていた。結果「別アカウント混入を人間の確認に依存する時間」が増える。M1 の3改善を実装:
- Fix(M1①・balanced 抽出): `ytInitialData` を `extractInnertubeContext` と同じ **ブレースバランス抽出**（新規共有ヘルパ `matchBalancedJsonObject`）で取得する `extractYtInitialData` を新設。`window["ytInitialData"]=` / `window.ytInitialData=` / `var ytInitialData=` / 素の `ytInitialData=` / `;</script>` アンカー無し・minify・後続 script 混在の各フォームで owner を失わない。全マーカー出現を試し最初に parse 成功したものを採用。返り値 `{data, matched}` で **「マーカーはあったが壊れている＝parse-failed」と「そもそも無い＝no-ytInitialData」を分離**（degraded 診断の粒度を維持）。owner 抽出ロジックは `extractOwnerIdentity(data)` に切り出し（HTMLとbrowse応答の両方に適用可能に）。
- Fix(M1②・browse からの owner 復元): degraded で HTML から owner が取れなくても、権威ある `browseId:'VLLL'` 初回応答の `header`（`playlistHeaderRenderer` / `pageHeaderRenderer`）から owner/channel identity を `extractOwnerIdentity` で復元し `accountId` に反映。復元できれば `account-unknown` プロンプトに落ちない（＝別アカ混入を人手確認に頼る時間が消える）。復元は **追加的**（取れなければ従来どおり unknown ガードに委譲・ガードは一切緩めない）。
- Fix(M1③・identity confidence の可視化): `likedSyncMeta` に `identityConfidence`（`html` / `browse-recovered` / `unknown-confirmed`）＋ `unknownConfirmedAt` を記録。`confirmUnknownAccount` で unknown のまま保存した場合は **次回開いても「通常の完全成功」と同じ見た目にならない**よう、analyzer のメタ行に `⚠️ アカウント未識別のまま保存（確認済・別アカウント混入に注意）` を赤表示。browse 復元時は `ℹ️ アカウントはブラウズ応答から復元` の情報注記。`unknown-confirmed` は unknown ガードが明示 opt-in を強制した後にしか保存されない。
- Test: 単体（`extractYtInitialData` の4代入フォーム＋decoy＋corrupt/absent の matched 分岐・`extractOwnerIdentity` の playlistHeader/pageHeader/空応答）＋ E2E Scenario H（HTML degraded だが browse header で owner 復元 → **confirmUnknownAccount なしで成功**・`identityConfidence=browse-recovered`・meta 永続）・Scenario I（browse も header 無し → unknown ガード発火・confirm 後保存で `unknown-confirmed`＋`unknownConfirmedAt` 記録）。**旧 end-anchored 正規表現は window-bracket/window-dot/no-anchor の3フォームを取りこぼす**ことを別途確認（退行検出力あり）。**75 passed → 100 passed**。
- ⚠️ **実機スモーク未実施**（拡張再読込が必要）。`background.js` / `analyzer.js` のみ変更・DBスキーマ据え置き＝移行なし。**確認観点**: ①通常時は従来どおり「同期完了・警告0件」でメタ行に confidence 注記が出ないこと ②実LL応答の `browseId:'VLLL'` 初回応答が `header.playlistHeaderRenderer` / `pageHeaderRenderer` で owner を実際に carry するか（carry しなければ②は無害に空振りするだけで unknown ガードに委譲）。**残る M1 の別解（unknown は dry-run confirmation で2回目に保存）は未採用**（現行の確認ダイアログ＋confidence 可視化で心理的ハードルは担保できると判断）。

## v1.42.9 (2026-07-11)
**高評価同期の primary container 選定を「件数ヒューリスティック」から「構造アンカー」へ寄せる（部分対応）**（Codex 2026-07-10 wrapup-review_8 H1・M2 / PENDING id:zn5r ①②③④）。v1.42.7 は「コンテナ名は証明でなく tie-breaker」に降格したつもりだったが、`LL_ITEM_CONTAINERS` に **汎用 continuation envelope**（`appendContinuationItemsAction` / `reloadContinuationItemsCommand`）が入ったまま `named` を子孫に伝播していた。そのため兄弟の推薦シェルフが同じ汎用 envelope 配下に入り、本体より多くの lockup を持つと **兄弟が primary に誤選定**され、別セクションの動画が `scoped` として高評価DB・推薦材料・エクスポートを汚染し、token も誤選定側から採るため pagination も逸れうる残存穴があった。
- Fix(H1・構造アンカー化): `LL_ITEM_CONTAINERS` を2つに分割。**`LL_PRIMARY_RENDERERS`**（`playlistVideoListRenderer` / `richGridRenderer`＝プレイリスト固有レンダラ・LL由来の実証拠）だけが `named` を伝播し、primary 選定で **件数に関わらず勝つ**（＝構造アンカー）。**`LL_CONTINUATION_ENVELOPES`**（汎用 envelope）は優先材料から外し、選定にバイアスを与えない（token は元々 primary 部分木からしか採らないので、envelope の名前照合は不要）。素の**件数比較は最後の fallback** に降格。
- Fix(H1・不確実なら partial): アンカーが無く件数 fallback が **同点**（複数の無名配列が最多件数で並ぶ＝どれが本体か証明不能）のとき `primaryUncertain` を立て、**token を信頼せず**（`continuationScoped=false`）、caller が `init-browse: primary-uncertain` / `page-N: primary-uncertain` を積んで **partial** にする（コインフリップの当て推量を「完了」と偽らない）。本体が唯一の最多配列＝strict max のときは従来どおり確定（＝通常応答に誤発火しない）。
- Fix(H1・named の深いネストへのフラッド遮断／Codex 2026-07-11 独立レビュー R 指摘): `named` を **固有レンダラの直下アイテム配列だけ**に限定し、ネストしたオブジェクトへは流さない。配列は `named` を継承する（`renderer.contents` は named 維持）が、ネスト**オブジェクト**へ降りると継承 named を落とし、そのキー自身が固有レンダラのときだけ再付与する。これがないと `richGridRenderer.header.shelfRenderer.contents` のような**固有レンダラ配下の深いネスト棚**が named を継承し、本体より多い lockup を持つと primary を内側から奪う＝H1が子孫経由で再侵入する穴が残っていた（分割前は汎用 envelope、分割後も flood 伝播でこの子孫経路が残存）。
- Test(M2・負け筋を固定): ①`playlistVideoListRenderer` 配下の本体2件 vs 汎用 envelope 配下の兄弟**3件**でアンカー勝ち ②無名2配列の同点で `primaryUncertain`＋token拒否 ③Scenario G で end-to-end に「大きい兄弟の token を **fetch しない**・DBに入れない」 ④`richGridRenderer.header.shelfRenderer` 配下の**深いネスト棚3件**が本体2件を奪わない（named フラッド遮断）。**旧実装／flood版でこれら該当アサーションが RED**（大きい兄弟/ネスト棚を primary に選び token 追従＝退行検出力あり・別スクリプトで確認）。既存の H1 mixed fixture も汎用 envelope → `playlistVideoListRenderer` に更新。**61 passed → 75 passed**。
- ⚠️ **実機スモーク未実施・H1完全クローズは未確定**。今回は「新しいアンカーパスの当て推量を焼き込まない」安全な絞り込み（既知の固有レンダラ名への限定＋不確実時 partial）に留める。**残る観点＝「初回 `browseId:'VLLL'` 応答で高評価本体が実際に `playlistVideoListRenderer` / `richGridRenderer` 配下に来るか」の現物確認**（拡張再読込＋実LL応答の構造確認）。ここを確認するまで「本体も兄弟も汎用 envelope・兄弟の方が多い」最難負け筋は未カバー（当て推量アンカーは v1.42.6 の scope-fallback 偽陽性の轍のため意図的に見送り）。`background.js` のみ変更・DBスキーマ据え置き＝移行なし。

## v1.42.8 (2026-07-10)
**高評価同期を degraded mode 化：`ytInitialData` の parse 失敗で全面停止しない**（Codex 2026-07-10 wrapup-review M3・別解 / PENDING id:2x0d ③）。
- 背景: v1.42.7 で静的HTML由来の continuation フォールバックを撤去し、items も token も **権威ある `browseId:'VLLL'` browse が供給** するようになった。にもかかわらず `parseLikedPlaylistHtml` が `no-ytInitialData` / `parse-failed` を返すと即 return しており、**YouTube が初期データの代入形式を変えただけで高評価同期が丸ごと死ぬ**脆さが残っていた。いまや静的HTMLは前座で、parse 失敗で失うのは **owner identity だけ**。それは `account-unknown` の明示確認ガードが既にカバーしている。
- Fix(M3): parse 失敗時も **owner unknown の skeleton のまま browse へ進む**。parse error は `errors` に `html: <reason>` として積み、`degraded` フラグ（＋ `diagnostics.degraded` / `likedSyncMeta.degraded`）に残す。items が取れて account が unknown なら、従来どおり **既存の明示確認ガード**（analyzer の confirm ダイアログ）に委ねる。
  - **partial にはしない**: items は権威ある browse から取得しページングも完走しているので完全。parse 失敗を「部分同期」と表示すると v1.42.6 の `scope-fallback` と同じ**偽陽性警告**を再生産する。警告としては `警告1件` に出る。
  - **degraded の床（安全弁）**: `INNERTUBE_API_KEY` も InnerTube context も取れないHTMLは、そもそも使えるYouTubeページではない（同意ウォール・エラーページ）。browse が撃てないので **従来どおり元の reason で hard fail** し、無意味な「アカウント不明のまま保存しますか？」を出さない。
  - degraded 時もアカウントガードは一切緩めない（**委譲するだけ**）。
- Test: Scenario E（M3 直接回帰テスト）— parse 失敗でも ①同期が成功し ②browse の items が保存され ③`html: no-ytInitialData` が **停止でなく警告**として出て ④`degraded` が露出し ⑤partial にならず ⑥**未確認時は `account-unknown` ガードが依然発火する**ことを検証。Scenario F は degraded の床（apiKey/context 皆無 → hard fail・browse 未発射・DB未書込）。**旧実装ではE系7件が全FAIL**（＝退行検出力あり）。**52 passed → 61 passed**。
- ⚠️ 実機スモーク未実施（拡張再読込が必要）。`background.js` のみ変更・DBスキーマ据え置き＝移行なし。**確認観点**: 通常時は従来どおり「同期完了・警告0件」（degraded 経路に入らないこと）。

## v1.42.7 (2026-07-10)
**高評価同期の「出どころ証明」を完成させる**（Codex 2026-07-10 wrapup-review H1 / PENDING id:2x0d ①②）。v1.42.6 の scoping は **コンテナ「名前」** を信頼していたが、`appendContinuationItemsAction` / `reloadContinuationItemsCommand` は **LL固有ではなく継続応答の汎用 envelope**。よって逸れた token の応答が同じ envelope で新規 lockup を返すと `scoped` 判定で保存され、`no-scoped-items` にも落ちなかった（v1.42.6 の残存穴）。
- Fix(H1・出どころ証明の完成): **コンテナ名の allowlist を「証明」から降格し、構造的な primary container 選択に置換**。`extractItemsAndContinuation` は ①アイテムが実際に入っている配列（既知LL名を優先、無ければ最多アイテム数の配列）を **primary container** として特定 ②primary 内の item のみ `scoped`（他配列＝推薦シェルフ等は `loose`）③**continuation token は primary container の内側からしか採らない**（兄弟の `continuationItemRenderer`、無ければ **primary の部分木に限定した**正規表現）。
  - **これが H1 を本当に塞ぐ理由**: 旧コードは `JSON.stringify(応答全体)` の最初の `continuationCommand` を拾うフォールバックを持ち、これが**唯一の逸れの入口**だった。いったん別セクションの token を fetch すると、その応答は本物のLLページと構造的に区別できない（同じ汎用 envelope）ため、下流のどんな検査でも検出不能。**アイテムを採った配列の外から token を絶対に採らない**ことで、権威ある `browseId:'VLLL'` 応答を起点に LL 由来が **帰納的に** 保証される。
  - `parseLikedPlaylistHtml` の「Fallback 1: stringify(data) 正規表現」「Fallback 2: 生HTML 正規表現」を **撤去**（現代のLLページでは推薦シェルフの token を掴む常習犯）。静的HTMLに token が無くても、権威ある VLLL browse が本物を供給する。
  - **未証明 token は使わない＋partial で警告**: `continuationScoped` が偽の token はページングに使わず、`rejectedTokenCount`（primary 外に token があった件数）を返す。拒否したら `unproven-continuation` を errors に積み **partial** にする（＝正当な token を拒否してしまった場合でも「同期完了」と偽らない）。
- Fix(M1・Codex 2026-07-10): init-browse の loose フォールバックが loose を全件無条件採用する問題は、**設計ごと消滅**。`allowFallback` / `scopeFallbacks` の救済機構は「コンテナ名で scoped を決めていたから、名前が未知だと scoped が0件になる」ことへの対症療法だった。primary container は構造的に選ばれるので、**アイテムがある応答は必ず scoped を1件以上持つ**（zero-scoped-with-items は起こり得ない）。v1.42.6 の偽陽性 partial（`init-browse: scope-fallback`）も同時に消える。
- Test: Scenario C を **H1 の直接回帰テスト**に置換 — primary container の外（推薦シェルフ）にある token を **一度も fetch しないこと**・そのページの動画がDBに入らないこと・拒否時に partial になり理由が `unproven-continuation` であることを検証。旧実装なら全体正規表現で当該 token を拾って fetch するため **必ず落ちる**（退行検出力あり）。Scenario B は「名前未知のコンテナを構造的に受理し非partial」に更新。**46 passed → 52 passed**。
- ⚠️ 実機スモーク未実施（拡張再読込が必要）。`background.js` のみ変更・DBスキーマ据え置き＝移行なし。**確認観点**: 同期完了・件数が従来どおり（〜4,618件・47ページ）・警告0件。もし「部分同期 [init-browse: unproven-continuation]」が出たら、実LL応答で token がアイテム配列の外に置かれている＝primary container の判定を実応答に合わせて調整する必要がある（**その場合もデータ汚染は起きず、警告として可視化される**）。

## v1.42.6 (2026-07-09)
高評価同期の**完全性の深堀り**（Codex wrapup-review_2026-07-05 / PENDING id:k25d）。v1.42.5 は「異常を検出して止める」前進だったが、根本の「どの item/token が高評価プレイリスト由来か」を証明できていなかった。出所証明・partial永続表示・読み込み世代管理の3点で埋める。
- Fix(H1・出所証明): `extractItemsAndContinuation` を**スコープ認識化**。既知のLLアイテムコンテナ（`playlistVideoListRenderer`/`richGridRenderer`/`appendContinuationItemsAction`/`reloadContinuationItemsCommand`）配下で見つかった item を `source:'scoped'`、圏外を `'loose'` とタグ付け（`continuationScoped` も同様）。`syncLikedPlaylist` は **scoped のみ保存し loose（他セクションの推薦シェルフ等が同一応答に混在した動画）を除外**（`droppedLoose` で診断計上）。従来は応答全体を再帰走査して別セクションの `lockupViewModel` も高評価データとして保存し、推薦プロンプト・集計・エクスポートを静かに汚染しうる余地があった（v1.42.5 の `newOnPage>0` ガードは別セクション由来の**新規**videoIdを返す逸れを止められない）。
  - **scoping の本質は「継続トークンの逸れ検出」**（Codex の懸念＝逸れた token が推薦シェルフを拾う）。初回フェーズ（静的HTML・VLLL init browse）は**その高評価プレイリスト自体のクエリ結果**なので、アンカー未収録コンテナに入っていても中身は正当＝**「未知コンテナだが完全」であって partial ではない**。YouTube は LL のコンテナ構造をリクエストごとに変える（後述スモークで実測）ため、初回応答の scoped 0 を partial 扱いすると偽陽性になる。
  - **フェーズ別の扱い**: ①`init-browse`（VLLL・権威）= フォールバック許可・zero-scoped は loose を採用するが **`scopeFallbacks` 診断に記録するだけ（errorに積まない＝partialにしない）** ②静的HTML = フォールバック禁止（browse が必ず backfill する前座なので loose は捨てる＝推薦のみの静的ページが混入を撒くのを防ぐ） ③継続ページ = フォールバック禁止・zero-scoped は token 逸れ（`no-scoped-items`＝真のerror→partial）とみなし停止し loose を保存しない。
  - 永続化前に一時タグ `source` を除去（DBの高評価レコードには残さない）。
  - ⚠️ **残存リスク（本版時点・→ v1.42.7 で解消済み）**: `appendContinuationItemsAction`/`reloadContinuationItemsCommand` は **LL固有のコンテナではなく continuation 応答の汎用 envelope**。よって「逸れた token の応答が同じ標準 envelope で新規 lockup を返す」ケースでは、その item も `scoped` と判定され保存されうる（`no-scoped-items` に落ちない）。本版の scoping が証明しているのは「継続 envelope の内側にいる」ことであって「LLプレイリスト由来」ではない。→ **v1.42.7 で primary container 方式＋token provenance に置換し解消**。
  - **実機スモーク（2026-07-09・2回）**: (1回目) 前版コードで `取得4617件/47ページ/完了`・`droppedLoose:0`・`accountId`実チャンネルID取得（H1が正当itemを誤除外していない／unknown-guardクリア）を確認。唯一 `html: scope-fallback` ノイズを検出→html を `allowFallback=false` 化。(2回目) 最新コードで **`init-browse: scope-fallback` が「部分同期」として誤警告**されるのを発見（データは4618件全取得できているのに「部分同期・再同期推奨」＝**偽陽性**。YouTube が init 応答のコンテナを間欠的に変えるため）。これは初回フェーズを partial 扱いした設計ミス→上記のとおり **scope-fallback を非partialな `scopeFallbacks` 診断に格下げ**して修正。**この2回目のスモークで M1 の部分同期メタ行赤字表示が実機動作することも確認できた**（`[init-browse: scope-fallback]` が再読込後もメタ行に赤字表示された）。DBスキーマ据え置き＝移行なし。
- Fix(M1・partial永続表示): `renderLikedPanel()` のアカウントメタ行に partial/lastError を**恒久表示**（部分同期時は「⚠️ 部分同期（全件取得できていません・再同期推奨）」＋危険色）。`renderPrompt()` の高評価セクションにも部分同期注記を追加。v1.42.5 は partial を `likedSyncMeta` に保存していたが同期直後の一時トーストにしか出しておらず、**再読込で警告が消え**、不完全な高評価データを完全同期済みと誤認して推薦プロンプトを使える silent partial だった。
- Fix(M2b・Codex 2026-07-10 指摘の実バグ): **推薦プロンプトへの部分同期注記が実際には出ていなかった**のを修正。`renderLikedPanel()` が `GET_LIKED_META` を非同期に投げる一方 `renderPrompt()` は直後に同期実行されるため、`renderPrompt()` は更新前の `likedMeta`（初回は `null`）を読み、上記 M1 の「プロンプトへの partial 注記」が事実上デッドパスだった。meta 取得を `loadLikedMeta()` として Promise 化（`loadLikedSeq` と同型の世代ガード付き）し、`renderLikedPanel()` はキャッシュ済み `likedMeta` を同期読みするだけに変更。全呼出側（`runAnalysis` 初回・同期完了後）で `await` してから描画する。
- Fix(L1・Codex 2026-07-10): meta が無い（未同期）ときに `liked-partial` の危険色クラスが解除されず、「未同期」が赤字のまま残る問題を修正。
- Fix(L2・Codex 2026-07-10): テスト Scenario B のコメントが `fallback + partial` のままで実 assertion（`partial === false`）と矛盾していたのを訂正（将来 v1.42.6 の意図と逆に「直される」のを防ぐ）。
- Fix(M2・読み込み世代管理): `loadLiked()` に単調増加 `loadLikedSeq` を導入し、**最新以外の応答は `likedRecords`/UI を更新しない**。従来は初回表示時の3秒タイムアウト後に遅れて戻った `GET_LIKED` が、同期完了後の `await loadLiked()` で取得した新しい `likedRecords` を古い/空データで上書きしうるレースがあった。
- Test(L1): 合成検証を mirror predicate 依存から脱却。`sendToYouTubeTab`/`sendToOffscreenDb`/`chrome`/`parse+ytcfg` をモック注入し **`syncLikedPlaylist` 本体を実行**して検証（出所不明lockup混在の除外・init-browse フォールバックが**非partial**であること・静的HTML loose の drop+browse backfill・継続ページ逸れ時の停止=partial）。加えて H1 スコープタグ付けの単体検証と M2 世代ガードのシミュレーションを追加。**22 passed → 46 passed（`node tests/verify_liked_sync_robustness.js`）**。
- 実機スモーク（2026-07-09・2回）: **H1・M1 は実機確認済み**（上記 H1 bullet 参照＝正常同期・件数一致・`droppedLoose:0`・unknown-guardクリア／2回目で M1 部分同期メタ行の赤字表示が再読込後も残ることを確認・偽陽性partialは修正済）。**M2（遅延応答の世代破棄）は未発火**＝高評価件数が多く `loadLiked` が3秒超になったときに初めて観測できるため次の機会に持ち越し（合成検証で担保済み）。`background.js`/`analyzer.js`/`history.html`（`.liked-partial` CSS）/`manifest.json` のみ変更・DBスキーマ据え置き＝移行なし。

## v1.42.5 (2026-07-05)
高評価同期（Liked動画取得）の完全性・堅牢性強化。v1.41.1 で「取得できるように」はしたが、部分データを成功扱いする設計・アカウント同一性チェックの弱さを Codex が指摘（wrapup-review_2026-06-28_13 / PENDING id:ywh2）。CWS 公開（id:yt41）前に H1/M1 を中心に対応。
- Fix(H1・実害級): `accountId === 'unknown'` のまま同期成功させない（`background.js` `syncLikedPlaylist`）。従来は静的HTML header から owner を取れないと `accountId='unknown'` で黙って保存でき、初回 unknown や「保存済みも unknown」のとき **別アカウントの高評価が混入してもアカウント変更検知を通過**した（account-change 検知は unknown 同士を区別できない）。`account-unknown` 理由で停止し、Analyzer 側で明示確認（`confirmUnknownAccount`）を取ってからのみ保存。推薦プロンプト・集計・エクスポートの汚染を防ぐ。
- Fix(M1): ページング途中失敗を「同期完了」表示しない。continuation が残ったまま cap 到達／page 失敗／empty-page／init-browse 失敗で打ち切ると、従来は取得済み分を UPSERT して `success:true`＝「同期完了」表示だった。`partial`/`hasMore`/`lastError` を戻り値と `likedSyncMeta` に持たせ、Analyzer は「⚠️ 部分同期（全件取得できていません・再同期してください）」と表示。古い高評価欠落状態を「完了」と誤認させない。
- Fix(M2・完全性ガード): continuation token が逸れる／ループする事故を検知。各ページで**新規 videoId が 0 件**なら（mis-scoped な正規表現 fallback token 等でページングが別セクションへ逸れた兆候）`all-duplicate` として停止し partial 扱い。正規表現 fallback は lockupViewModel 応答で必要なため残置（token 出所は `continuationSource` で判別可能に）。
- Fix(L1): `lockupViewModel` の channel fallback が非チャンネル文字列（再生数・投稿日等）を拾う可能性を排除。browseEndpoint(UC) linked な metadata part が無いときは channel を**空**にする（Analyzer は「チャンネル不明」として扱う）。高評価アーティスト集計の汚染防止。
- Fix(L2): `loadLiked()` の3秒タイムアウト後に `GET_LIKED` 応答が遅延到着したら再描画（`renderLikedPanel`/`renderPrompt`）。高評価件数が多く読み込みが3秒を超えた場合に、古い/空の高評価データで推薦プロンプトが生成される問題を解消。
- CHANGELOG 表現も M1 に合わせ「成功時は最大5000件・50ページ／途中失敗時は部分取得（警告表示）」の実態に整合。
- ⚠️ 実機スモーク（拡張リロード後の同期 UI・unknown 確認ダイアログ・部分同期表示・遅延再描画）は未実施。`background.js`/`analyzer.js`/`manifest.json` のみ変更・DB スキーマ据え置き＝移行なし。合成検証は下記。

## v1.42.4 (2026-07-03)
- Fix(H1 sibling・実害級): `getCurrentVideoDurationSec()` に **videoId 照合** を追加（PENDING id:8v48）。v1.42.1 で category 経路にのみ videoId 照合を入れ duration は「proven path 未変更」として残していたが、`getInitialPlayerResponseDurationSec()` も同じく `document.scripts` を走査するため **同一の盲点**があった。SPA遷移後に前ページの `ytInitialPlayerResponse` script が残っていると現在動画に**前動画の長さ**を保存しうる（長さ分布・長さ別嗜好が静かに汚染）。`getInitialPlayerResponseDurationSec(expectedVideoId)` へ拡張し、`videoDetails.videoId` が一致する player response のみ採用（不一致・videoId 欠落は stale 扱いでスキップ）。`recordCurrentVideo` の watch ページ経路（`domAgrees` 時）から現在 `videoId` を渡す。category の `getCurrentVideoCategory` と同じ `accept` 構造でミラー。
- meta[itemprop="duration"] / `<video>.duration` / `.ytp-time-duration` の fallback は **未ガードのまま維持**（これらは live DOM/player を読むうえ、呼び出しは `watchMetadataMatches(videoId)` が真＝現在動画で DOM が確定した後に限定されるため）。ライブ動画の `-1` セマンティクスも保持。seekbar カード経路（`getDurationFromCard`）はカードスコープで staleness 無縁のため未変更。
- 退行検出付き合成検証: content.js から実関数を抽出し 8 ケース PASS（win/script の match・mismatch・videoId欠落・no-gate後方互換・live・win mismatch→script fallback）。旧実装は mismatch ケースで前動画長を返し FAIL する＝退行検出力あり。
- ⚠️ 実機スモーク（実 watch ページで SPA 遷移後に前動画の長さが混入しないか・正常動画で長さが従来どおり保存されるか）は拡張再読込が必要なため当初未実施だった。**2026-07-03 追記: 自動スモークハーネス `tests/smoke_duration_videoid_gate.py`（Playwright で実拡張をロード→stale 罠を注入→`ended` dispatch→拡張DB照合）で検証済み・PASS**（distinct 罠 id≠B→実長で罠を skip / match 罠 id=B→罠 9999 を観測、で teeth 両立）。content.js のみ変更・DB スキーマ据え置き＝移行なし。

## v1.42.3 (2026-07-02)
- Fix(M2・レース防止): `clearAll()` / `clearLikedByAccount('')` が `request.onsuccess`（transaction コミット前に発火）で resolve していたのを **`tx.oncomplete` で resolve に統一**（PENDING L299 / Codex wrapup-review_5）。await 直後に件数表示・エクスポート・キャッシュ無効化を行うと DB コミット前状態を観測しうる／request success 後に transaction abort しても成功扱いで返るレースを解消。両関数に `tx.onabort` の reject も追加。`clearLikedByAccount` の clear-all 分岐を早期 return から通常フローへ統一。
- Fix(M3・バックアップ復旧の実害軽減): import / merge を **tolerant mode 化**。従来は `validateWatchedRecords()` / `validateLikedRecords()` の事前検証で **1件でも型不一致があると全件拒否**だった（後段の `filter(isValidRecord)` は到達不能な dead code だった）。`parseImportData` / `importData` / `mergeImport` / `importLikedData` を「配列でない＝構造破壊時のみ throw、個別の壊れレコードは落として残りを復元」に変更。除外件数は `parseImportData` が `droppedWatched` / `droppedLiked` として返し、offscreen → background → popup に伝播して import/merge 完了トーストに「N skipped」を表示。壊れた1件でバックアップ全体が復元不能になる事故を防止。
- Chore: 上記で参照されなくなった `validateWatchedRecords` / `validateLikedRecords`（内部・非export）を削除。
- ⚠️ 実機スモーク（拡張リロード後の clear/import/merge 動作・壊れレコード混入バックアップの部分復元・トーストの skipped 表示）は未実施。db.js / offscreen.js / popup.js / manifest.json のみ変更・DB スキーマ（DB_VERSION=5）据え置き＝移行なし。
- 見送り（別PENDING）: M1（高評価の `[accountId, videoId]` 複合キー化）は単一アカウント運用では実益ゼロ・スキーマ移行のブリックリスクと実機検証必須のため今回は見送り。M1 の移行設計は複数アカウント運用が必要になった時に単独リリースする。Low3点（category 正規化の DB 層化 / host 権限分離 / CHANGELOG Unreleased 位置）も見送り。

## v1.42.2 (2026-07-02)
- Fix(M1): `addWatched()` が seekbar 由来レコード（`playCount:0`）を self 再生したとき、再生回数が `0→2` に跳ねる既存バグを修正（PENDING L99）。原因は `(existing.playCount || 1) + 1` の `||` が実数 0 を 1 に coerce していたこと。`??`（nullish）に変更し、真の 0 は保持して `0→1`（初回 self 再生）、`1→2`（2回目）と正しく数える。保持側（seekbar 再検出）も同根で `0→1` に化けていたのを `0→0` へ修正。playCount 過大計上による関与度（artist/channel ランキング）の過大評価を解消。
- category とは無関係の既存挙動・低影響（db.js のみ変更）。null/undefined フォールバックは 0（移行済みレコードは v2 migration で playCount≥1・normalizeRecord も 0 既定のため実挙動は不変）。
- Chore: アイコン刷新（icon16/48/128.png）。旧アイコンは `icons/_old_redcircle/`（gitignore）に退避。
- 注記: 本リリースは未タグだった v1.42.0（category 前進キャプチャ）・v1.42.1（category ハードニング・実機スモークPASS済）を含めて v1.42.2 として一括公開。

## v1.42.1 (2026-06-29)
- Fix(H1・実害級): `getCurrentVideoCategory()` に **videoId 照合** を追加（PENDING L98 / Codex wrapup-review_4）。SPA遷移後に前ページの `ytInitialPlayerResponse` script が `document.scripts` に残っていると、現在動画に**前動画の category** を付けてしまい（音楽タイトル動画が誤って非音楽 veto される）盲点があった。`recordCurrentVideo` から現在 `videoId` を渡し、`videoDetails.videoId` が一致する player response のみ採用（不一致・videoId 欠落は stale 扱いでスキップ＝誤attach するくらいなら空で返す）。duration の proven path は未変更（category 経路のみに限定）。
- Fix(L1・locale堅牢化): category の veto を **既知の非音楽カテゴリ集合**一致時のみに限定（`analyze_video_taste.py`）。従来は `category != 'Music'` の完全一致依存で、JP locale の localized 値（「音楽」等）・空白・大小文字差が来ると全動画が非Music扱いになり音楽タイトルを全 veto する恐れがあった。保存時 `trim()`＋分析時 `strip().casefold()`＋既知集合照合に変更。未知値（localized/将来/typo）は **veto に使わず** §0.6b 監査枠に surface（`category_unknown_values` metric）。
- Fix(M3): `mergeImport()` の既存レコード補完に `category` を追加（db.js）。category 入りバックアップを merge してもローカル既存レコードが欠損のままだった漏れを修正（durationSec backfill と同パターン・前進のみ補完）。
- 退行ゼロ: 実データ 28,039 件で music 17,080 / 非音楽 10,959・§0.5 残存 1 が v1.42.0 baseline と一致（category 空のため pre-fix と同一挙動）。H1（videoId 照合 6 ケース）・L1（locale/strip/casefold/L97保持/強ch優先 9 ケース）は合成データで検証済。
- ⚠️ 実機スモーク（実 watch ページで category が DB 保存され export に乗るか・保存値が en か localized か）は拡張再読込が必要なため未実施。

## v1.42.0 (2026-06-29)
- Feature: 視聴記録に YouTube の microformat `category`（"Music" / "Gaming" / "Education" / "Comedy" …）を**前進キャプチャ**で保存（PENDING L98）
  - `/watch` ページの `ytInitialPlayerResponse.microformat.playerMicroformatRenderer.category` を duration と同じ経路で抽出し、`recordCurrentVideo`（source=self）で取得。seekbar カード経路は microformat を持たないため未取得（`category: ''`）
  - DB（`addWatched` / `normalizeRecord` / `isValidRecord`）に `category` 文字列フィールドを追加。新規ストア・index は増やさないため IndexedDB のバージョン bump は不要（既存レコードはキー不在＝分析側で空文字フォールバック）。エクスポートは生レコードを直列化するため自動で `category` が乗る
  - 履歴の一括 harvest（background.js のクレジット取得経路）は今回触らない＝過去レコードには付かない前進キャプチャのみ。費用対効果が低い「おまけ」のため evidence 扱い限定（`projects/video-taste/music-tagging-detail.md` の 2026-06-29 GO/NO-GO 判定に準拠）
  - 分析側 `analyze_video_taste.py` は `category` を **負の証拠**として使用: `category != "Music"`（Gaming/Comedy/Education…）は最弱の title 正規表現ヒットを veto して非音楽確定。`category == "Music"` は確定証拠にしない（教則/機材/替え歌が全て Music を返すため・2026-06-29 probe）＝既存 is_music へフォールバック。category 欠損時は pre-L98 と完全に同一挙動（実データ 28,039 件で music 17,080 / 非音楽 10,959・§0.5 残存 1 件が baseline と一致を確認）
  - 非音楽側のジャンル粒度（おまけ）として §0.6「非音楽ジャンル内訳」を追加（前進キャプチャ分が蓄積するまでは静かにスキップ）
  - content.js / db.js / offscreen.js のみ変更。background.js / analyzer.js / popup.js は変更なし

## v1.41.1 (2026-06-28)
- Fix: 高評価同期が `no-items` で失敗する問題を修正（YouTube側の構造変更への追従）
  - YouTubeが高評価プレイリストの動画項目を旧 `playlistVideoRenderer` から新 `lockupViewModel` 構造へ移行したため、`extractItemsAndContinuation` が項目を抽出できず0件になっていた。`lockupViewModel`（`contentId`=videoId / `lockupMetadataViewModel.title.content`=タイトル / `metadataRows` のチャンネルリンク=チャンネル名）に対応
  - 静的HTMLに項目が無くても早期returnせず認証browse（VLLL）フォールバックへ流すよう変更（`!continuation || !allItems.length` で発火）。最終的に0件のときだけ `no-items` を返す末尾ガードを追加
  - continuation応答から次ページトークンを取りこぼし2ページ（200件）で止まる問題も修正（stringify+正規表現フォールバックを追加）。これで最大5000件・50ページまで遡れる
  - 同期失敗時に画面メッセージとconsoleへエラー内訳（`errors` 配列・例: `init-browse: http-401`）を表示
  - 旧 `playlistVideoRenderer` 経路・ログイン状態・アカウント検出・アカウント変更検知のロジックは変更なし

## v1.41.0 (2026-05-22)
- Feature: チャンネルの「動画」タブでも一括「キューに追加」「後で見る」ボタンを表示
  - `@handle/videos` / `channel/<id>/videos` / `c/<name>/videos` / `user/<name>/videos` のフィルター行（新しい順/人気の動画/古い順）の右端に、表示中グリッド動画数つきの既存スタイルボタンを追加（フィルター行が無い場合はグリッド先頭にフォールバック）
  - 対象はDOMにレンダリング済みの表示カードのみとし、Shorts / ライブ / プレイリスト・ミックス / 非表示カードは除外
  - チャンネルページでは現在再生動画のキューシードを行わず、既存 `/watch` ページの関連動画一括追加動作は維持
- Improve: 50件超の一括処理では確認ダイアログに所要見込みと中止方法の注意を追加
- Fix: YouTube SPA遷移時に一括ボタンをページ種別に応じて再配置・削除し、チャンネル動画ページと `/watch` 間で幽霊ボタンが残りにくいよう調整

## v1.40.0 (2026-05-16)
- Feature: History Viewer に Enrich Credits UI を追加
  - 未割当 `creditsRaw` を固定ルール、uta-net、MusicBrainz の順に照合し、composer / lyricist / arranger 候補をチャンネル単位タブで確認できるようにした
  - `composer_rules.json` を同梱し、fripSide - Topic / Nobuo Uematsu - Topic / YOASOBI - Topic / Berlinist - Topic の4件の固定作曲者ルールを初期収録
  - uta-net / MusicBrainz fetch は service worker 経由にし、各ソース1req/秒のレート制限を追加
  - 類似度 `sim >= 0.95` は自動選択、`0.85 <= sim < 0.95` は目視確認用に未選択、`sim < 0.85` は非表示
  - 書き戻し前に確定予定JSONを保存できるボタンを追加し、誤確定時のロールバック材料を残せるようにした
- Improve: Enrich Credits の書き戻しは既存DBスキーマを変更せず、既存値が空の role フィールドだけを既存 `UPDATE_CREDITS` RPC 経由で更新
- Note: 既存の Fix Credits（概要欄fetch）ルート、content.js、db.js、popup.js、analyzer.js は変更なし

## v1.39.0 (2026-05-16)
- Feature: content script の watched 判定キャッシュを3層化
  - `watchedPositive` は full preload 成功時に全 watched ID を保持し、50,000件超でも cache を破棄しない
  - `recentLookup` は positive / negative の直近判定を LRU 20,000件で保持し、未視聴カードの1秒ポーリング中 DB 再照会を TTL 10分で抑制
  - `pendingLookup` で同一 videoId の並行 `DB_CHECK_MULTIPLE` を coalesce
- Improve: watched ID preload を `DB_GET_WATCHED_IDS_PAGE` の paged key load へ変更
  - 1回 8,000件ずつ `openKeyCursor` で読み込み、巨大配列を offscreen から content へ単発転送しない
  - 120,000件超は警告のみ、200,000件超は `partial` mode に切替し、読み込んだ positive Set は保持
- Improve: import / merge / delete / clear 後に `CACHE_INVALIDATED` を YouTube タブへ broadcast
  - small import / delete は patch、merge / clear / large import は reload で content cache を同期
- Improve: `GET_STATS` に cache diagnostics を追加し、popup Settings に `cacheMode` badge と positive/recent/pages/load time を表示
- Note: DB schema は v5 のまま。追加は RPC と content-side cache のみ

## v1.38.1 (2026-05-13)
- Fix: Fix Durations のパーサー・一時失敗を `durationFetchFailed` に永続保存しないよう変更
  - 従来は env系（`no-youtube-tab` / `sorry-redirect` / `proxy-failed` / `fetch-error` / `http-429`）のみ除外する blacklist 方式
  - `no-duration` / `empty-html` / `no-playerResponse` 等の一時失敗も保存されてしまい、次回 Fix Durations の対象から永続除外される問題があった
  - whitelist 方式に変更し、`playability-*`（age-restricted・removed・private 等）の動画固有の永続失敗のみ保存するよう修正
  - history.js の in-memory キャッシュ更新も同ロジックに同期
  - レビュー指摘 M1 対応

## v1.38.0 (2026-05-12)
- Feature: watchedVideos DB schema を v5 に更新し、視聴済みレコードへ `durationSec` を追加
  - 既存 v4 レコードはアップグレード時に `durationSec: null` を明示セットし、後続バックフィル対象として判定可能にした
  - `durationSec = -1` はライブ動画の対象外マークとして扱う
- Feature: 新規視聴記録時に `ytInitialPlayerResponse.videoDetails.lengthSeconds` 由来の動画長を保存
  - 取得できない場合は従来どおり視聴記録を優先し、`durationSec: null` のまま保存
- Feature: History のメンテナンス操作に `Fix Durations` を追加
  - `durationSec === null` かつ `durationFetchFailed` 未設定の動画だけを対象に、YouTube watch HTML から `lengthSeconds` を補完
  - Fix Credits と同じ並列数2・500ms + jitter のレート設計、abort、sorry-redirect 自動停止に対応
  - 削除済み・非公開・age-gate などの取得失敗は `durationFetchFailed` に reason を保存し、次回再処理から除外
- Feature: Analyzer のチャンネル別・クレジット別ランキングに「合計時間」列を追加
  - null は合計から除外し、既知値がある行では「うち N件 不明」を併記
  - 全件不明の行は `—` 表示。列ヘッダクリックで再生数順 / 合計時間順を切替
- Fix: 「キューに追加」「後で見る」一括追加ボタンが表示されない不具合を修正
  - 関連動画サイドバーには chip フィルター用などの 0×0 隠しセクション（`ytd-item-section-renderer`）が先頭に存在し、`querySelector` が document order で最初の隠しセクション内のカードをアンカーとして拾っていた
  - `findWatchLaterAnchor()` を `offsetParent !== null` で可視カードのみ採用するよう変更
  - 併せて可視セクション側が `display: grid` の場合に備え、ボタン style に `grid-column: 1 / -1` を追加（防御的・grid 外では無害）
- Fix: 「キューに追加 (N)」「後で見る (N)」ボタンの件数表示が実際の表示カード数より多い不具合を修正
  - 同じ隠しセクション問題で、`findQueueableCards()` / `findWatchLaterableCards()` も可視カードと隠しカードを混ぜてカウントしていた
  - 両関数に `card.offsetParent === null` のスキップを追加
- Fix: ライブ配信動画で `<video>.duration === Infinity` の判定が到達不能だった問題を修正（`Number.isFinite()` で先に弾かれていた）
- Fix: History viewer の Fix Durations / Fix Credits / Fix Channels / Analyze ボタンをクリックすると `currentSort` が破壊されて並べ替えが崩れる問題を修正
  - 旧コードは `.sort-btn` クラス全部にソートハンドラを付け、id 除外で1個ずつガードしていた
  - `data-sort` 属性を持つボタンだけにハンドラを限定する方式に変更
- Fix: History viewer のメンテナンス補完（Fix Credits / Fix Durations / Fix Channels / Fix force）を相互排他化
  - いずれかの補完中は他のメンテナンスボタンを無効化し、共有 `fixStatus` の奪い合いを防止
  - Fix Credits と Fix Durations の watch HTML 取得を共通キューへ集約し、全体で並列2・500ms + jitter を維持
  - `sorry-redirect` 検知時は共有キュー全体を自動停止し、同時実行時もYouTubeセッション保護を優先
- Fix: DB v5 マイグレーション時に `indexedDB.open()` 全体の 5秒 timeout が継続し、大量レコード（~24,000件）の cursor 全件 update が timeout で失敗するリスクを修正
  - `onupgradeneeded` が発火した時点（=blocked 状態を抜けた直後）で timer を `clearTimeout` し、upgrade transaction の完了を待つ
- Note: DB v5 へ上げた後は IndexedDB 仕様上 v4 へのDBダウングレードは不可。v1.37.1以前へ戻す場合は事前エクスポートを推奨

## v1.37.1 (2026-05-02)
- Improve: 推移タブの見え方を改善
  - 外れ値クリップの閾値を「2番目に大きい値 × 1.1」に変更（従来: P95 × 1.5）。2番手の日が常に完全表示されるため日々の変動が見やすくなる
  - 発動条件を「最大値 ≥ 2番目 × 1.8」に変更（従来: 最大値 > P95 × 3）
  - データ蓄積期間が選択範囲より短い場合は自動的に「全期間」表示に切替（初期表示時のみ）

## v1.37.0 (2026-05-02)
- Feature: Analyze に「推移」タブを追加
  - 累計総視聴数の推移（折れ線グラフ）
  - 日別 新規視聴数（棒グラフ・`firstWatchedAt` ベース）
  - KPI: 累計 / 今月の新規 / 今日（新規/再視聴）
  - 期間切替: 30日 / 90日 / 1年 / 全期間
- Feature: 日別グラフに外れ値圧縮機能を追加
  - 一括取り込み等のスパイクで他の日が潰れる問題を解決
  - P95×1.5 を上限としてバーをクリップし、上に実数を `↑10,234` 形式で表示
  - 最大値が P95×3 を超える場合のみ自動発動。チェックボックスでON/OFF切替可能
- Chore: Chart.js v4.4.7 をローカルバンドル（MV3 CSP対応）

## v1.36.0 (2026-04-29)
- Feature: Export schema v2 を導入
  - `watchedVideos` / `likedVideos` / `likedSyncMeta` / `counts` を含むv2 envelopeへ更新
  - Import側は v1 raw array / v1 envelope (`records` キー) / v2 envelope すべてに対応
  - Export側の `records` alias は廃止（ファイルサイズ約半減・25MB→13MB）。旧v1.35.0以前へのダウングレードが必要な場合は手動で `watchedVideos` を抜き出すこと
- Improve: Auto Backup / Backup Now / 手動Exportを offscreen Blob URL + `chrome.downloads.download` 経路へ統合
  - 大容量JSONをbase64 data URL化せず、23,000件級バックアップのURL膨張を回避
  - ダウンロード完了または中断を `chrome.downloads.onChanged` で検知してからBlob URLをrevoke
  - 失敗理由を `chrome.storage.local.lastBackupError` に保存
- Improve: Popup Settingsで最終バックアップ成功日時・件数・最後の失敗理由を表示
- Fix: Export envelope の `appVersion` が `unknown` になる問題を修正（backgroundから明示的に渡すよう変更）
- Improve: history viewer / popup UI を全面リデザイン
  - ライト基調（オフホワイト + ネイビーアクセント）に変更、`prefers-color-scheme: dark` で自動切替
  - ツールバーを「探す / 並べる・絞る / メンテナンス」の3行構成に再編
  - CSS変数で配色トークン化、絵文字ゼロのモノトーン設計
- Improve: Analyzeクレジットタブの「名義同一」列を「セルフアレンジ曲」に改名
  - 作曲・編曲タブのみ集計対象とし、作詞・未割当タブでは em ダッシュ表示（指標として意味を成さないため）
- Improve: Analyze「Claude推薦プロンプト」をブラッシュアップ
  - 用語注釈追加（Topic / 自編曲率 / クレジット率）
  - 多様性要件（裏方クレジット系最低3名、別ジャンル最低2名）
  - 推薦根拠の4観点を明示（共通作家・楽曲構造・コミュニティ・歌詞テーマ）
  - ハルシネーション対策と確度ラベル、YouTube検索URL生成を要件化
- Note: DB schema は v4 のまま。likedVideos複合キー化とCache LRUは後続PRで対応予定

## v1.35.0 (2026-04-28)
- Feature: IndexedDB owner を YouTube content script から extension offscreen document へ移動
  - `offscreen` permission と `offscreen.html` / `offscreen.js` を追加
  - `GET_STATS` / `EXPORT_DATA` / `IMPORT_DATA` / `MERGE_IMPORT` / `DELETE_VIDEO` / liked 系 / Fix Credits DB 更新を background → offscreen DB RPC に変更
  - content script から `db.js` injection を削除し、`content.js` は `DBClient` 経由でDB操作
- Feature: v1.34.x 以前の youtube.com origin IndexedDB から extension origin DB へ初回移行
  - 更新後、未移行なら最初に開いた YouTube タブで旧DBの watched / liked をexportし、offscreen DBへ取り込み
  - 衝突時は旧DB側レコードを優先し、旧DB自体は削除しない
  - YouTubeタブ未起動時は popup に初回同期案内を表示
- Improve: Popup件数表示、History Viewer、手動Export、Backup Now が YouTube タブ無しでも DB を読める経路へ移行
- Note: DB schema は v4 のまま。DB v6 / Export schema v2 / Blob URL backup / Cache LRU は後続PRで対応予定

## v1.34.4 (2026-04-27)
- Feature: Analyzerクレジットタブに「未割当」ボタンを追加
  - Phase B `·` 区切り解析で取得した `creditsRaw` のうち、役割が確定しなかったレコード（978件相当）を可視化
  - 名前単位で再生数集計・絞り込み検索に対応
  - 一般含めるトグル・名前フィルタ・Topic/Generalフィルタは既存と共通
- Improve: `splitCreditField` が U+00B7 (`·`) も区切り文字として認識するよう変更（従来は U+30FB `・` のみ）

## v1.34.3 (2026-04-27)
- Fix: Fix Credits の取得ペースを下げて bot 判定回避を強化
  - 並列数 3 → 2 に削減
  - 各 worker でフェッチ完了後に 500ms ± 200ms ジッターのウェイトを挟む
  - 実効レート: 約 4 req/秒（従来は無遅延で 3 同時）
  - 7,500件級の一括処理で実セッションが「動画再生不可」になる症状の対策

## v1.34.2 (2026-04-27)
- Fix: Fix Credits の対象選定ロジックで、`creditsRaw` を持つ動画も「処理済」として除外
  - 従来は `composer / lyricist / arranger` のいずれかが空なら対象に含めていたため、Phase B で `·` 区切り異名パターンを `creditsRaw` に保存した動画（978件＋部分的に1,715件）が毎回再処理されていた
  - 再フェッチしても同じ説明文から同じ結果しか得られないため無駄
  - 役割フィールド or `creditsRaw` のいずれかに値があれば対象外に変更

## v1.34.1 (2026-04-27)
- Fix: 過去バージョンで保存された URL/Twitter ハンドル混入レコードを自動クリーンアップ
  - 例: `composer="KARUT (Twitter: https://twitter.com/triplebullets)"` → `KARUT`
  - 約368件相当（全クレジット記録の4.6%）が `twitter.com` `https://...` 等を含んだまま保存されていた
  - 次回 Fix Credits 実行開始時にワンタイムで `cleanCreditLine` を全レコードに再適用
  - `chrome.storage.local` のフラグで二重実行防止
- Improve: `cleanCreditLine` を強化
  - 末尾のダッシュ・中黒（`-` `–` `—` `·`）と空白を除去（URL剥離後の残骸対応、例: `Foo -` → `Foo`）
  - スプレッドシートエラーリテラル `#N/A` `#REF!` および単独 `-` は空文字に変換
  - 日本語長音符「ー」や `K-On!` の中間ハイフン、`[Alexandros]` のような角括弧バンド名は保持
- Improve: Topic `·` 区切り行のフィールド分割で、単独 `-` `–` `—` のフィールドを creditsRaw から除外

## v1.34.0 (2026-04-26)
- Feature: Topicチャンネルの `·` 区切りクレジット行を解析（Phase B）
  - 新フィールド `creditsRaw` を追加。`·` 区切りの全名前を重複排除して保存（役割不明）
  - **同名検出**: `·` 区切り全要素が同一人物の場合のみ composer/lyricist/arranger に同名割当（誤割当ゼロ）
    - 例: `Aiobahn · Aiobahn`, `Yoko Shimomura ×3`, `Endorfin. ×4` → 全役割同人物として確定
  - 異なる名前混在の場合は creditsRaw のみ保存（位置ベース分配は配給会社依存で危険なため見送り）
  - 検証20サンプル中、ROLE割当8件・creditsRaw保存7件・情報なし4件
- Improve: `Author` ラベルを lyricist キーワードに追加（Universal Music系列で使われる作詞表記）
- Improve: 既存DB上で「クレジットなし」と判定済みの動画は v1.34.0 以降の Fix Credits（チェック済スキップOFF）で再走査することで新パーサが適用される

## v1.33.0 (2026-04-26)
- Improve: Fix Credits の解析を行ベース＋複合ラベル対応に刷新
  - `Composer, Writer: 麗`（カンマ複合）→ composer/lyricist 両方に割当
  - `Composer Lyricist: Daichi Yoshioka`（スペース複合）→ 両方に
  - `Recording Arranger:`（接頭辞付き）→ arranger に
  - 同役割で複数行ある場合はカンマ区切りで連結
  - 役割キーワード辞書を拡張（songwriter / writer / music composer / 作曲家 等）
  - 既存ラベル形式（`作曲：` `Composer:` `Music:`）は完全互換
  - **既存DB上で「クレジットなし」と判定済みの動画には適用されない**。再走査するには `creditsCheckedAt` をスキップせず Fix Credits を回す必要あり
  - Topicチャンネルの `·` 区切り型は引き続き未対応（Phase B で `creditsRaw` フィールド追加予定）

## v1.32.0 (2026-04-26)
- Feature: Fix Credits の失敗理由を videoId ごとに永続化（取得率改善のためのデータ収集）
  - 新フィールド `creditsFetchFailReason` / `creditsFetchAttemptedAt` を追加
  - 環境系理由（`no-youtube-tab` / `sorry-redirect` / `proxy-failed`）は動画固有の問題ではないため記録対象外
  - 成功時（`updateCredits` / `markCreditsChecked`）は過去の失敗理由をクリア
  - `creditsCheckedAt` は失敗時にスタンプしないため、次回 Fix Credits で再試行される
  - エクスポート/マージインポートのスキーマも追従
  - 後続バージョンで history.html に内訳分析タブを追加予定

## v1.31.4 (2026-04-26)
- Improve: Codexコードレビューの低リスク改修を反映（critical無し）
  - XSS耐性: Analyzer/Popup/Historyの動的レンダリングを `innerHTML` → DOM API + `textContent` に置換
  - 外部検索リンクに `rel="noopener"` 追加
  - 動画リンク生成で `videoId` を `encodeURIComponent`（URL injection防止）
  - `EXPORT_DATA` がエラー時に空配列でなく `{__error, message}` を返すよう統一（背景・history・popup）
  - `mergeImport` が既存レコードに不足する `firstWatchedAt`・credit系フィールドを補完
  - 高評価再同期時に既存 `likedAt` を上書きしない（並び順維持）
  - 高評価同期前に `videoId` 重複排除
  - README/privacy.html を v1.31.x の機能（IndexedDB/日次バックアップ/Fix Credits/高評価同期/contextMenus権限/認証付き同一オリジン通信）に追従

## v1.31.3 (2026-04-26)
- Fix: 高評価プレイリスト（LL）ページングの本格修正
  - 原因1: 認証ヘッダ不足。LL は private playlist のため `Authorization: SAPISIDHASH` が必須
  - 原因2: `X-YouTube-Client-Version` / `X-Origin` / `X-Goog-AuthUser` ヘッダ不足でinnertube APIに拒否される
  - 原因3: 初期HTMLに continuation token が無く、初回 `browse?browseId=VLLL` POSTで取得する設計が必要
  - 原因4: 2024+ で continuation が `commandExecutorCommand.commands[].continuationCommand.token` にラップされる新形式があり、直接 `.continuationCommand.token` 参照だと取りこぼす（yt-dlp PR #12777）
- 修正:
  - `content.js` に `computeSapisidHash()` 追加（SAPISID Cookie + SHA-1 で `SAPISIDHASH timestamp_hash` ヘッダを生成）
  - `FETCH_INNERTUBE_BROWSE` でAuthorization・X-YouTube-Client-Name/Version・X-Origin・X-Goog-AuthUser を送信
  - `syncLikedPlaylist` で初期HTMLに continuation が無い場合 `browseId: VLLL` で初回POSTを実行
  - continuation抽出を再帰的に行い `commandExecutorCommand` 配下も走査
- 参考: yt-dlp `_tab.py` の `generate_api_headers` / Issue #8732 / Issue #25175

## v1.31.2 (2026-04-26)
- Fix: continuation token抽出のフォールバックを追加
  - 標準パスの `continuationItemRenderer` が見つからない場合、`stringify(ytInitialData)` および raw HTML 全体を正規表現でスキャン
  - 既知の構造変化に追従

## v1.31.1 (2026-04-26)
- Fix: ページング取得が初回100件で止まる問題を修正
  - 原因: continuation API への送信 context が最小構成 (`client.clientName/clientVersion`) で、YouTube側がリクエストを拒否していた可能性
  - 修正: HTMLから `INNERTUBE_CONTEXT` フルオブジェクトをbalanced-brace抽出して送信
  - 同期完了時に diagnostics（continuation検出有無・apiKey有無・context有無）を console に出力

## v1.31.0 (2026-04-26)
- Feature: 高評価プレイリストのページング対応（過去分まで遡れる）
  - `youtubei/v1/browse` API のcontinuation tokenを使って2ページ目以降を取得
  - 最大50ページ（≒5000件）まで自動取得
  - HTMLから `INNERTUBE_API_KEY` / `INNERTUBE_CLIENT_NAME` / `INNERTUBE_CLIENT_VERSION` を抽出してbrowse APIへ
  - `content.js` に `FETCH_INNERTUBE_BROWSE` 中継ハンドラ追加
  - 同期完了メッセージにページ数・警告件数を表示
  - 取得時間目安: 数十秒〜2分（件数による）

## v1.30.2 (2026-04-26)
- Fix: DB読み込み無限フリーズ時のフェイルセーフを追加
  - `openDB` に5秒タイムアウト → 旧バージョン接続を握ったタブが居る場合に明示的にreject
  - `EXPORT_DATA` エラーをhistory.jsで `__error` 形式で受け取り、復旧手順を画面に表示
  - 旧Y2Tubeタブが古い content.js を保持している環境向けに、画面上で「すべてのYouTubeタブを閉じる→拡張リロード→YouTubeを開く→History再読込」の手順を案内

## v1.30.1 (2026-04-26)
- Fix: v1.30.0 で発生したDB読み込みのフリーズ問題を修正
  - 原因1: DBスキーマアップグレード(v3→v4)時に `onversionchange` ハンドラが無く、古いタブの旧バージョン接続が残ったままで新しいタブの open がブロックされ続ける
  - 原因2: Analyzer の高評価データ取得 (`GET_LIKED`) が background→content.js に中継されておらず、応答がない
  - 修正:
    - `db.js` に `onversionchange` ハンドラ追加（既存接続が自動でcloseしてアップグレードを通す）
    - `background.js` に `GET_LIKED` `GET_LIKED_STATS` `CLEAR_LIKED` の中継を追加
    - `analyzer.js` の `loadLiked` に3秒タイムアウト追加（YouTubeタブ未起動でもAnalyzerが固まらない）

## v1.30.0 (2026-04-26)
- Feature: 高評価（LL）プレイリスト同期機能を追加
  - Analyzerに「高評価」タブ追加。「高評価を同期」ボタンで `youtube.com/playlist?list=LL` から直近100件を取得しIndexedDBに保存
  - DBバージョン 3 → 4。新ストア `likedVideos`（`videoId, title, channel, likedAt, accountId, syncedAt, playlistIndex`）
  - アカウント変更検知：`chrome.storage.local.likedSyncMeta` に前回のアカウント情報を保存し、別アカウントの高評価が混ざる前に確認ダイアログを表示
  - Claude推薦プロンプトに「高評価Top30アーティスト」セクション追加
  - 動作には YouTube タブを開いた状態が必要（既存の Fix Credits と同じ仕組み）
  - ※初回ページ（≒最近の高評価100件）のみ。ページング対応は次バージョン予定

## v1.29.1 (2026-04-26)
- Fix: Fix Credits 抽出時に Twitter URL・括弧内URLをクリーンアップ
  - `parseCreditsFromDescription` で `(Twitter: https://...)` 等を抽出時点で除去
  - Analyzer 側のサニタイズと二重ガード（既存データもAnalyzer側で除外される）
  - 今後 Fix Credits を再実行した videoId からはノイズが入らなくなる

## v1.29.0 (2026-04-26)
- Improve: Analyzer「次に聴くべきアーティスト」プロンプトを大幅刷新
  - 旧「音楽系と思われる一般チャンネル Top15」はクレジット紐づき率40%以上＆5件以上の条件で再フィルタ → 実況・ラジオ等の混入を排除
  - 作曲家 Top20・編曲家 Top10 をプロンプトに追加（自編曲率も併記）
  - 作曲家名の Twitter URL・括弧崩れ等のノイズをサニタイズ
  - 「直近の傾向 Top15」（視聴期間後半1/3）を追加
  - プロンプト末尾に「既出は除外」「作家性も対象」等の制約を明示

## v1.28.1 (2026-04-20)
- Improve: Analyzer「クレジット」パネルの絞り込みUIをシンプル化
  - `全体 / Topic / 一般` の3ボタン → `一般も含める` チェックボックスに変更
  - デフォルトは Topic のみ（OFF）、チェックON で一般も合算
  - 同一行に集中していたボタンが減り、作曲/作詞/編曲タブとの競合も解消

## v1.28.0 (2026-04-20)
- Feature: Fix Credits を一般チャンネル（MV・公式配信など）にも拡張
  - ツールバーに `一般も含める` チェックボックス追加（デフォルトOFF＝従来通りTopicのみ）
  - 抽出は既存の「ラベル付き行のみ」正規表現を流用 → 誤検出を最小化
  - DB に `creditsSource`（'topic' | 'general'）フィールド追加 → 抽出元を記録
  - Analyzer「クレジット」パネルに `全体 / Topic / 一般` の絞り込みトグル追加
  - 既存データ（`creditsSource` 未記録）は channel 名から後方互換で推定

## v1.27.3 (2026-04-20)
- Improve: Fix Credits に「チェック済みスキップ」トグル追加（デフォルトON）
  - DBに `creditsCheckedAt`（スキャン日時）フィールド追加
  - 取得成功時（情報有り/無し問わず）にタイムスタンプを記録
  - トグルON時は前回スキャン済みのvideoIdを対象から除外 → 再実行が軽くなる
  - 新メッセージ `MARK_CREDITS_CHECKED`（no-credits時に呼ばれる）

## v1.27.2 (2026-04-20)
- Fix: Fix Credits が Google の bot 検知（`google.com/sorry/index` リダイレクト）で全件失敗する問題を修正
  - watch HTML 取得を拡張オリジン直接 fetch から **content script 経由プロキシ** に変更
    - YouTubeタブのCookie付き same-origin リクエストとして飛ぶためbot検知されにくい
    - 新メッセージ `FETCH_WATCH_HTML`（content.js がfetch実行しHTMLを返す）
  - `sorry-redirect` 検知で **バッチ自動停止**（レート制限を深掘りしないため）
  - `Fix Credits` ボタンが処理中は **「■ 中止」** に切替、クリックで即停止
  - 完了ステータスに「⚠ 自動停止」「⏸ 中止」の区別を表示
  - 実行前確認ダイアログに「YouTubeタブを開いたままに」の注意書き追加

## v1.27.1 (2026-04-20)
- Improve: Fix Credits の診断強化
  - 失敗を「情報なし（クレジット行がそもそも無い）」と「取得失敗（HTTP/redirect/DB）」に分類表示
  - HTMLスライス窓を 20,000→100,000 文字に拡大（keywords等で押し出されるケース対策）
  - 抽出ラベル拡張（`Music` / `Composed by` / `Written by` / `Arranged by` / `Composition` 等）
  - 並列数 5→3 に抑制（スロットリング回避）
  - 完了時に失敗理由の内訳をステータスバー＋コンソールに出力

## v1.27.0 (2026-04-20)
- Add: Topic動画のクレジット（作曲・作詞・編曲）補完機能
  - `Fix Credits` ボタン：Topicチャンネルの動画のみを対象にwatchページ概要欄から `Composer:` `Lyricist:` `Arranger:` を抽出
  - DBスキーマv3：`composer` / `lyricist` / `arranger` フィールド追加
  - Analyzeに「クレジット」タブ新設：作曲/作詞/編曲の切替＋名義同一率（作曲者＝編曲者）表示
  - `background.js` で並列5本の watch HTML fetch（Fix Channelsと同構造）

## Unreleased
- Chore: Chrome Web Store 公開準備
  - `docs/privacy.html` 追加（プライバシーポリシー・GitHub Pagesで公開）
  - `docs/index.html` 追加（Pages ルート用）
  - 提出用素材を `store-assets/` に集約（STORE_LISTING / PUBLISH_STEPS / SCREENSHOT_GUIDE）

## v1.26.1 (2026-04-18)
- Improve: History Harvest の状態表示を強化
  - 走行中: 赤い点滅ドット＋`Running · +N / M · idle K/6`（停止まで何回残か可視化）
  - 自動停止: 緑バナー `✅ 完了（履歴末尾）` を表示
  - 手動停止: 灰バナー `⏸ 停止` を表示

## v1.26.0 (2026-04-18)
- Add: History Harvest モード（Settingsでトグル）
  - 履歴ページ右下に `▶ Start Harvest` ボタンを表示
  - 実行中: サムネイル画像を非表示にして読込コストを削減＋自動スクロールでYouTubeの無限スクロールをトリガ
  - スキャン済みカードをDOMから即削除してページ長を一定に保ち、Chromeクラッシュを回避
  - 95%以上視聴のみをDBに取り込み（既存の判定ロジックをそのまま利用）
  - 新規6連続0件で自動停止 / `■ Stop` で任意停止
  - OFF時は完全に非表示（通常の履歴閲覧に影響なし）

## v1.25.0 (2026-04-17)
- Add: 視聴済みDBへの新規取り込みを画面右下にトースト表示（`+N件 視聴済みに取り込み`）
  - 発火: シークバー検知（おすすめ・検索結果・視聴ページ等）および履歴ページのバッチ取り込み
  - 連続取り込みは件数を加算し、3秒静かになるとフェードアウト
- Internal: `WatchedDB.addWatched()` が `{ isNew }` を返すよう変更（既存record時は発火しない）

## v1.24.3 (2026-04-17)
- Fix: 「キューに追加」ボタンが定期的に消える問題を修正
  - firstCard セレクタの緩いfallbackを廃止し `findWatchLaterAnchor()` に統一
    - 旧: 関連動画コンテナ外の `yt-lockup-view-model` を拾うと、観測対象の親ノードが
      YouTube側で破棄されMutationObserverが無効化してボタン消失
  - 既存ボタン再配置時に親ノードの違いも検知してObserverを再設定
  - SPAナビ完了時にも `ensureQueueAllButton()` を呼ぶよう追加

## v1.24.0 (2026-04-16)
- Improve: Aboutバージョン表示を `chrome.runtime.getManifest().version` で動的取得に変更
- Improve: Export形式をversioned envelope（schemaVersion, exportedAt, appVersion, count, records）に変更
  - 旧形式（raw array）のインポートは引き続き互換あり
- Improve: Import時にレコードの型を正規化（videoId/title/channel/watchedAt等の型チェック）
- Improve: 履歴ページからのImport時、セクションヘッダーの日付（今日/昨日/4月14日等）をwatchedAtに使用
  - 旧: 取り込み時点のDate.now() → 新: 実際の視聴日に近い日付を保持
- Fix: Watch Later の findWatchLaterAnchor() から /watch 以外の到達不能分岐を削除

## v1.23.9 (2026-04-16)
- Fix: キューに追加・後で見るボタンがYouTubeのDOM入れ替えで消える問題を修正
  - ボタン挿入後、親要素をMutationObserverで監視し削除検知後100ms以内に自動再挿入
  - 旧: recoInterval（最大1秒）まで消えたまま → 新: ほぼ即時復元

## v1.22.4 (2026-04-15)
- Fix: Queue All で関連動画が現在再生中の動画より上に追加されるのを修正
  - 処理開始時にまず現在再生中の動画をキューに追加してシード（`seedQueueWithCurrentVideo()`）
  - 以降の関連動画は現在の動画の下に順次追加される

## v1.22.3 (2026-04-15)
- Fix: Queue All で全件失敗していた問題を修正
  - 新UIのメニュー項目 `yt-list-item-view-model` をセレクタに追加（旧UIの `tp-yt-paper-item` のみヒットしなくなっていた）
  - クリックターゲットを内側の `button` / `[role="menuitem"]` / `.yt-list-item-view-model-wiz__container` に変更

## v1.22.2 (2026-04-15)
- Fix: Queue Allボタンが縦方向に引き伸ばされるビジュアル崩れを修正
  - 親要素のflex/grid stretchを回避するため、最初の関連動画カードの直前に挿入する方式に変更
  - ボタン自体にmax-height / flex:0 0 auto / align-self:flex-start を明示

## v1.22.1 (2026-04-15)
- Fix: Queue All が新UI（`yt-lockup-view-model`）で動作しない問題を修正
  - kebabボタンのセレクタに `aria-label="その他の操作"` / `More actions` を追加
- 狭いウィンドウ幅でQueue Allボタンが表示されない問題を修正
  - anchor候補に `#secondary-inner` / `#secondary` を追加、最終フォールバックでカードの親要素を使用

## v1.22.0 (2026-04-15)
- Queue All 機能追加
  - watchページの関連動画サイドバー上部に「⏭ キューに追加 (N)」ボタンを挿入
  - クリックで表示中の関連動画を順次キューに追加（各カードの「︙」メニュー→「キューに追加」を自動操作）
  - Shorts / Live配信 / 視聴済みで非表示にされた動画は自動スキップ
  - 処理中は「追加中 N/M」表示、クリックで中止可能
  - 関連動画リストが増えた時点でボタンラベルの件数も自動更新

## v1.21.0 (2026-04-15)
- Music Taste Analyzer を history.html に統合
  - `Analyze` ボタンで分析ビューに切替
  - アーティスト（-Topic）/ 全チャンネル / キーワード / Claude推薦プロンプト の4タブ
  - Topic検索 / YT検索 / 類似検索 のワンクリックリンク
  - プロンプトTop40アーティスト+Top15一般チャンネルをClaudeに渡して推薦取得

## v1.20.1 (2026-04-14)
- 埋め込み禁止動画（oEmbed 401/403）のフォールバック対応
  - `fetchWatchPageMeta()`: watchページHTMLから `ytInitialPlayerResponse.videoDetails` の title/author を抽出
  - `fetchVideoMeta()` で oEmbed → HTML の順に試行
  - 公式MV・年齢制限・生配信アーカイブ・CM動画等も補正可能に

## v1.20.0 (2026-04-14)
- 録画時タイトル/チャンネルの取得を堅牢化
  - `backfillTitleChannel()` を新設：0.5秒間隔で最大12秒 DOM一致を待ち、タイムアウト時は oEmbed API にフォールバック
  - `recordCurrentVideo()`: DOM不整合 or 空フィールド時に backfill 予約
  - 視聴開始時の backfill も同関数に統合（単発setTimeoutから堅牢な再試行へ）
  - シークバー検知経路でカードからtitle/channelが取れなかった場合もoEmbed補完

## v1.19.2 (2026-04-14)
- Fix: oEmbed URLの `url=` パラメータ未エンコードで全件失敗していたバグ修正
- エラー時にconsole.warnで詳細を出力

## v1.19.1 (2026-04-14)
- Fix Channels の進捗をストリーム表示（chrome.runtime.Port）
  - ステータス欄に「残りN/総件数（更新X / 失敗Y）」をリアルタイム更新
  - No Channel フィルタ有効時は、補完できた行から即座に一覧から消える

## v1.19.0 (2026-04-14)
- チャンネル名の補正機能を追加（YouTube oEmbed API経由）
  - `Fix Channels`: チャンネル未記録エントリをoEmbedで補完
  - `Fix (force)`: 表示中エントリをoEmbedで上書き補正（誤登録の修復用）
- db.js `updateTitleAndChannel(..., force)` で強制上書きをサポート
- background.js で並列5本の oEmbed fetch（レート制限対策）

## v1.18.1 (2026-04-14)
- history画面に「No Channel」フィルタ追加（チャンネル未記録エントリの洗い出し用）

## v1.18.0 (2026-04-14)
- Fix: 再生履歴に誤ったチャンネル名が登録されるバグを修正
  - SPA自動再生時のURL/DOMレースを `watchMetadataMatches()` でガード
  - `getWatchPageChannel()` を `ytd-watch-metadata` / `#owner` 配下に限定（サイドバー推奨の誤拾い防止）
  - DOM不整合時は videoId のみ記録し、DOM安定後に backfill

## v1.17.0 以前
- 履歴タイトル表示・再生回数記録・ended検知（〜2026-03-20）
- おすすめ動画非表示（v1.9.0 / 2026-03-20）
