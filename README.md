# Tampermonkey scripts

## YouTube Comments by Channel

1. Sign in to GitHub on the target machine and enable [Tampermonkey](https://www.tampermonkey.net/).
2. Open [youtube-comments.user.js](./youtube-comments.user.js) and select **Copy raw file**.
3. In Tampermonkey choose **Create a new script**, replace the template with the copied code, save and reload YouTube.

For updates, replace the code in the existing script and save. Keep temporary private download links out of script metadata.

Desktop YouTube watch pages only. The built-in list matches specific news handles. For any video, open Tampermonkey and choose **Hide / show comments for this channel** to override the default. Repeat to reverse it. Overrides are stored per browser. Shorts and live chat are unaffected.

The script hides the interface. YouTube may still download comments.
