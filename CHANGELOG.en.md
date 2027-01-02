# Changelog (English)

## v1.81.9 (2027-01-02)

- Removing several Watch Later videos at once works again instead of ending with 0 videos removed.
- When a bulk removal cannot start, the reason is now shown.

## v1.81.8 (2027-01-02)

- Cleaning up Watch Later removes only the videos shown in the confirmation, and stops if the account changes or cannot be verified.
- Entering anything other than a whole number of videos to remove now shows a message instead of removing videos.
- Credit proposals open in several tabs no longer overwrite each other, and a failed save is no longer reported as saved.
- When several names share the same reading, the proposal is shown for you to check instead of being decided automatically.
- Different versions of a song, such as remixes, are no longer treated as the same song.
- Registering official channels in quick succession no longer loses the earlier one.

## v1.81.7 (2026-12-30)

- Saving to any playlist whose name only contains "Watch Later" is no longer taken for the result of adding to Watch Later.
- Failures during bulk adding are still reported when YouTube redraws the list.

## v1.81.6 (2026-12-30)

- Saving to a playlist with a similar name, such as "Music Watch Later", is no longer taken for the result of adding to Watch Later.
- The result of bulk adding stays readable after you come back from another tab or when YouTube redraws the list.
- Stopping bulk adding takes effect at once instead of waiting for videos you pressed before it.

## v1.81.5 (2026-12-30)

- In search results, pressing Watch Later on another video while the previous one is still waiting for YouTube now adds it in turn.
- When bulk adding stops partway, the reason stays on the button long enough to read.

## v1.81.4 (2026-12-30)

- Adding to Watch Later now waits up to 30 seconds for YouTube's reply. If there is none, bulk adding stops and says so.
- Other notifications that appear while a video is being added are no longer taken for its result.
- The bulk add button no longer stays blank when YouTube redraws the list during a run.
- Plays go to the right video when you move on just after starting one, and are kept when you open the same link again.
- Watched videos that load late on watch history are hidden too.

## v1.81.3 (2026-12-30)

- When you skip to another video partway, the next video's play no longer goes to the previous one. Jumping to another time in the same video no longer loses its play.
- If YouTube does not reply when you add a video to Watch Later, the button now says "No reply from YouTube. Try again" instead of showing it as added. Bulk adding stops there.
- Saving something else while a video is being added to Watch Later no longer mixes up the result.
- On watch history, a video you deleted from your records is no longer recorded again when you move to another page.
- On watch history, unfinished videos are no longer recorded as watched by mistake.
- Videos you have a watched record for stay hidden when you come back to watch history, even if YouTube shows them as partly played.

## v1.81.2 (2026-12-30)

- Videos opened from Home or another page now count a play when you watch them to the end; some were missed. When autoplay moves on, the next video's play no longer goes to the previous one.
- When adding videos to Watch Later in bulk, a late reply from YouTube no longer mixes up which video failed and which was saved. If you stop partway, the video saved just before stopping is counted.
- With watched videos hidden on watch history, hidden videos no longer reappear when you come back to the page, and unfinished videos are no longer hidden by mistake.
- Videos taken in from watch history are hidden or dimmed right away in your other open tabs.
- Lowering the watched threshold checks the videos shown on watch history again and records those that now count.
- Turning the extension back on brings back the Add unwatched to queue button on playlists right away.
- "Find Japanese names" sends MusicBrainz only the artists shown in the list, and looking up names in two tabs no longer loses the first results.
- After syncing liked videos, the text for recommendations still counts songs on "Release" channels under their actual artists.

## v1.81.1 (2026-12-30)

- Fixed videos being marked as added to Watch Later when YouTube failed to save them. The button in search results now says it could not be added, and you can press it again.

## v1.81.0 (2026-12-30)

- You can now hide videos that are already in Watch Later from search results too (off by default). Use the "Hide Watch Later" button above the results or "Hide Watch Later videos in search results" on the settings page. It is separate from the Home setting.
- Videos you save while the results are open stay in place and are hidden the next time you search.

## v1.80.0 (2026-12-30)

- Watched videos are no longer hidden on YouTube's watch history page by default, so you can find them again. Recording and importing work as before.
- The watch history page now has a "Hide watched" button. You can also switch it with "Hide on watch history" under "Hide videos by page" on the settings page.
- The settings that hide Shorts and movies also work on watch history only while this is on.

## v1.79.0 (2026-12-30)

- Home now has a "Hide Watch Later" button, so you can hide or show those videos without opening the settings page.
- The button shows how many videos it covers. It does not appear when the setting is off and Home has no Watch Later videos.

## v1.78.0 (2026-12-30)

- You can now hide Watch Later videos on Home. It is off by default; turn on "Hide Watch Later videos on Home" on the settings page.
- Only Home is affected. Search results and related videos still show them with a badge.
- Videos you save while Home is open stay in place and are hidden the next time you open Home.

## v1.77.2 (2026-12-29)

- The settings page now shows a sample of the button or mark each setting adds to YouTube.

## v1.77.1 (2026-12-29)

- Each setting on the settings page now has an icon. Settings that add a button or mark on YouTube use the same icon as on the page.
- The settings page now says how "Hide watched" starts out for each playlist.

## v1.77.0 (2026-12-29)

- Playlist pages now have a "Hide watched" button. Each playlist remembers whether it is on or off.
- Watch Later no longer hides watched videos by default. Turn the same button on to hide them.
- Playlists you changed are listed under "Hide videos by page" on the settings page, where you can switch them too.
- The buttons on playlist pages now stay together at the top of the list, even when the first videos are hidden.

## v1.76.4 (2026-12-28)

- Switching to the next video partway through no longer counts the next video's play for the previous one.
- Videos you finish in one tab are now hidden or dimmed right away in your other open tabs, and the hide and dim settings now work on playlist pages.
- Restoring a backup now also restores how many times a credit lookup found nothing.
- Only people who both composed and arranged a track are counted as self-arranged.
- Credit lookups no longer pick up the description of a related video, no longer mix singer or illustrator names into composer credits, and no longer treat same-titled tracks by different artists on "Release" channels as one song.

## v1.76.3 (2026-12-27)

- Turning the extension back on or lowering the watched threshold while YouTube's history page is open now records the matching videos and hides or dims them.
- Videos imported from YouTube's history page now keep their duration.
- Videos you finished in another tab are now hidden or dimmed on YouTube's history page too.
- Playlists on YouTube's history page are no longer hidden as watched videos.
- An ad shown while autoplay switches videos no longer counts as a play of the next video.

## v1.76.2 (2026-12-27)

- If your watch history or likes change after you preview a backup, replacement stops and shows the updated counts for you to confirm again.
- After you delete one video or clear your history, progress bars on pages already open no longer add videos back. Finishing a video again still records a new play.
- Opening YouTube's history page directly now records the date from each section heading.
- If autoplay starts the next video before the page URL changes, the play is now recorded for the next video.
- Adding unwatched playlist videos to the queue or Watch Later now skips videos you finished in another tab.
- When you return to the analysis view after deleting a history entry, the Trends charts reflect the new totals.

## v1.76.1 (2026-12-27)

- Bulk history import no longer stops early when the page has already checked newly loaded videos. The added count includes only newly saved videos.
- When autoplay moves to the next video, the play counts toward the video you finished. Ads no longer add plays.
- Importing history no longer overwrites the play count, watch date or duration of a video you just finished in another tab.
- History import now reads the year in Japanese and English date headings. Unreadable dates appear as "Unknown date".
- Sorting history by play count now puts videos with zero plays after videos with one play.

## v1.76.0 (2026-12-26)

- The artist list in the analysis view switches between Topic, Music and All. Music also counts channels whose videos mostly carry song credits, puts an official channel and a Topic channel with the same name on one row, and counts OpenTracks (formerly DOVA-SYNDROME) songs under their composers.
- Songs that YouTube files under "Release - Topic" can be counted under their actual artists. Press "Split Release songs by artist" in the list to read the artist names from the descriptions.
- Data repair has a new button that reads songs without credits again. It covers only music-channel videos with no composer, lyricist or arranger.
- Names ending in ".JP", such as SAKURA BEATZ.JP, and composers listed below a collaboration notice are now read.
- "Find Japanese names" looks up music names only, even while All is shown.

## v1.75.2 (2026-12-26)

- "Find Japanese names" no longer stops with "Failed to fetch" when MusicBrainz is busy. It waits and continues by itself, and you can press Stop while it waits.

## v1.75.1 (2026-12-26)

- When several artists share a reading, the Japanese name is now shown if MusicBrainz ranks one of them far above the others (for example Ryo Fukui).

## v1.75.0 (2026-12-26)

- The artist list in the analysis view has a "Japanese name" column. Press "Find Japanese names" to look up romanized artist names on MusicBrainz, for example Nana Mizuki. The column stays blank when several artists share a name and none can be chosen.
- The artist list can also be filtered by Japanese name.

## v1.74.0 (2026-12-21)

- Playlist and album pages now show the clock badge on videos that are in Watch Later. The Watch Later page itself does not show it.

## v1.73.7 (2026-12-20)

- Changed the name shown in the store and on Chrome's extensions page to "YouTube Watched Hider - Hide Watched Videos" so it is easier to find in search.
- Added "Rate on the Chrome Web Store" to the settings page and the toolbar popup. It opens the store's reviews page.
- Translated the remaining Japanese text in the English interface: the right-click menu, bulk action progress and errors, and these release notes.
- The status line in settings no longer shows "error" when YouTube simply is not open.
- Fixed "DB error" sometimes appearing right after installation or browser startup when nothing was wrong.

## v1.73.6 (2026-12-12)

- Fixed old watch records or hidden states sometimes remaining after importing history, deleting records, or switching videos. Also fixed detection when the progress bar appears late, or when video lengths and track counts use full-width characters.

## v1.73.5 (2026-12-11)

- "Fill in channel names" now also skips deleted and private videos. Filling in channel names or credits shows how many videos were excluded and why, before you start and in the results. Clear "Skip checked videos" to try them again.

## v1.73.4 (2026-12-11)

- Filling in credits from descriptions now skips deleted and private videos. They used to be retried every time, which increased the number of failed fetches. Clear "Skip checked videos" to try them again.

## v1.73.3 (2026-12-10)

- When the toolbar popup shows all settings, an "Open page" button now appears next to "Settings and data", so you can go to the settings page without expanding the section.

## v1.73.2 (2026-12-10)

- The settings page now uses one column, in the same order as the list on the left.
- Centered the on/off switch at the top left.
- Fixed the descriptions of "Dim watched videos instead of hiding" and "Hide Shorts" appearing too far from their names.

## v1.73.1 (2026-12-10)

- Each setting on the settings page now sits on one row, with its name and description on the left and the switch on the right, separated by lines. The list on the left highlights the section you are viewing.

## v1.73.0 (2026-12-10)

- Added "Also hide completed playlists on Home and related videos (experimental)". It is off by default. When on, playlists you have finished are hidden on Home and in related videos as well as in playlist lists.
- Album playlists that show a track count, such as "14 songs", can now be checked for completion.
- Added a button that opens the settings page in a new tab when the toolbar popup shows all settings.
