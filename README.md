# Tampermonkey scripts

## YouTube Comments by Channel

Enable [Tampermonkey](https://www.tampermonkey.net/), then [install YouTube Comments by Channel](https://raw.githubusercontent.com/YiLai-qed/TampermonkeyScripts/main/youtube-comments.user.js) and reload YouTube.

Desktop YouTube watch pages only. The built-in list matches specific news handles. For any video, open Tampermonkey and choose **Hide / show comments for this channel** to override the default. Repeat to reverse it. Overrides are stored per browser. Shorts and live chat are unaffected.

The script hides the interface. YouTube may still download comments.

## GoFile – Download All

[Install GoFile – Download All](https://raw.githubusercontent.com/YiLai-qed/TampermonkeyScripts/main/gofile-download-all.user.js) with Tampermonkey. Reload a GoFile share, unlock it if needed, and select **Scan folder** in the bottom right. Check the count, choose **Download all**, and allow multiple downloads if prompted. **Stop** cancels remaining requests. Reload to restore a hidden panel.

The script reads listings loaded by the site in your browser and opens accessible subfolders in hidden frames. It needs no API key. If the panel reports incomplete results, load any remaining pages and scan again, or open skipped subfolders separately. **Page only** means the script could only detect links or buttons on the current page.

Keep the tab open. Files go to your browser as individual downloads, without the folder structure. Check your browser's downloads for blocked or failed requests. The counter tracks requests, not completed transfers.
