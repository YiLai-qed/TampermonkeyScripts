// ==UserScript==
// @name         YouTube Comments by Channel
// @namespace    https://github.com/YiLai-qed/TampermonkeyScripts
// @version      1.0.0
// @description  Hide comments on selected channels and toggle exceptions from Tampermonkey.
// @match        https://www.youtube.com/*
// @noframes
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        GM_addStyle
// ==/UserScript==

(() => {
  'use strict';
  const news = new Set(`
    bbcnews skynews itvnews channel4news gbnews thesun telegraph guardiannews
    independent thesundaytimesandthetimes financialtimes theeconomist
    cnn foxnews abcnews cbsnews nbcnews msnbc msnow pbsnewshour cnbc
    bloombergtelevision bloombergnews wsj nytimes washingtonpost
    reuters associatedpress aljazeeraenglish dwnews france24_en euronews
    cbcnews globalnews abcnewsaustralia skynewsaustralia 9newsaus
    channelnewsasia cna scmpnews cgtn nhkworldjapan wion firstpost
  `.trim().split(/\s+/));

  GM_addStyle(`
    html[data-hide-yt-comments] ytd-watch-flexy :is(#comments, ytd-comments,
      #comments-teaser, ytd-comments-entry-point-header-renderer),
    html[data-hide-yt-comments] ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-comments-section"] {
      display: none !important;
    }
  `);

  function channel() {
    if (location.pathname !== '/watch') return;
    const link = document.querySelector(
      'ytd-watch-flexy:not([hidden]) :is(ytd-video-owner-renderer, #owner) #channel-name a[href]'
    );
    if (!link) return;
    const path = link.pathname.split('/').filter(Boolean);
    if (path[0]?.startsWith('@')) return decodeURIComponent(path[0]).toLowerCase();
    if (path[0] === 'channel' && path[1]) return path[1];
  }

  function hidden(id) {
    return GM_getValue('channel:' + id, id.startsWith('@') && news.has(id.slice(1)));
  }

  function refresh() {
    const id = channel();
    document.documentElement.toggleAttribute('data-hide-yt-comments', !!id && hidden(id));
  }

  GM_registerMenuCommand('Hide / show comments for this channel', () => {
    const id = channel();
    if (!id) return alert('Open a video and wait for its channel name to appear.');
    GM_setValue('channel:' + id, !hidden(id));
    refresh();
  });

  // YouTube reuses the watch page and may replace the owner after navigation.
  document.addEventListener('yt-navigate-finish', refresh);
  document.addEventListener('yt-page-data-updated', refresh);
  window.addEventListener('focus', refresh);
  setInterval(refresh, 750);
  refresh();
})();
