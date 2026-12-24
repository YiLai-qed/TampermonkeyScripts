// ==UserScript==
// @name         GoFile – Download All
// @namespace    https://github.com/YiLai-qed/TampermonkeyScripts
// @version      1.0.0
// @description  Review and queue files from an open GoFile share, including accessible subfolders.
// @match        https://gofile.io/*
// @run-at       document-start
// @grant        none
// ==/UserScript==

(() => {
  'use strict';
  const share = () => location.pathname.match(/^\/d\/([\w-]+)/)?.[1];
  const listings = new Map();
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

  function fileLink(value) {
    try {
      const u = new URL(value);
      if (u.protocol === 'https:' && !u.username && !u.password &&
          /(^|\.)gofile\.io$/.test(u.hostname) && /^\/download\/(web|direct)\//.test(u.pathname))
        return u.href;
    } catch {}
  }

  // Observe only folder responses already requested by the site. Never copy headers or cookies.
  function listingId(url) {
    try {
      const u = new URL(url);
      if (u.origin === 'https://api.gofile.io')
        return u.pathname.match(/^\/contents\/([\w-]+)\/?$/)?.[1];
    } catch {}
  }

  function remember(id, result) {
    const {status, data, metadata = {}} = result || {};
    if (status !== 'ok' || !data || !(data.children || data.type === 'file')) return;
    const key = data.id || id;
    const record = listings.get(key) || {items: new Map()};
    const items = data.type === 'file' ? [data] : Object.values(data.children);
    for (const item of items) {
      const code = item.code || item.id;
      if (item.type === 'folder' && /^[\w-]+$/.test(code || ''))
        record.items.set(item.id || code, {folder: code});
      else if (fileLink(item.link))
        record.items.set(item.id || item.link, {url: item.link});
      else record.incomplete = true;
    }
    record.total = metadata.totalCount ?? data.childrenCount ?? record.items.size;
    record.more = Boolean(metadata.hasNextPage);
    for (const alias of [id, key, data.code]) if (alias) listings.set(alias, record);
  }

  const originalFetch = window.fetch;
  window.fetch = async function (...args) {
    const response = await originalFetch.apply(this, args);
    const id = listingId(response.url);
    if (id && response.ok) {
      try { response.clone().json().then(body => remember(id, body)).catch(() => {}); } catch {}
    }
    return response;
  };
  const send = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send = function (...args) {
    this.addEventListener('load', () => {
      const id = listingId(this.responseURL);
      if (id) {
        try { remember(id, this.responseType === 'json' ? this.response : JSON.parse(this.responseText)); } catch {}
      }
    }, {once: true});
    return send.apply(this, args);
  };

  function read() {
    const record = listings.get(share());
    if (!record) return;
    return {
      items: [...record.items.values()],
      partial: record.incomplete || record.more || record.items.size < record.total
    };
  }

  // A child share reports only to the parent on this same origin.
  if (window !== top) {
    if (window.name === 'gofile-batch-child') {
      const timer = setInterval(() => {
        const listing = read();
        if (listing) {
          parent.postMessage({batch: share(), ...listing}, location.origin);
          clearInterval(timer);
        }
      }, 250);
    }
    return;
  }

  function childListing(code, signal) {
    return new Promise(resolve => {
      const frame = document.createElement('iframe');
      frame.name = 'gofile-batch-child';
      frame.hidden = true;
      frame.src = '/d/' + code;
      const timeout = setTimeout(() => finish(null), 15000);
      const stop = () => finish(null);
      function receive(event) {
        if (event.origin === location.origin && event.source === frame.contentWindow &&
            event.data?.batch === code && Array.isArray(event.data.items)) finish(event.data);
      }
      function finish(listing) {
        clearTimeout(timeout);
        window.removeEventListener('message', receive);
        signal.removeEventListener('abort', stop);
        frame.remove();
        resolve(listing);
      }
      signal.addEventListener('abort', stop);
      window.addEventListener('message', receive);
      document.body.append(frame);
    });
  }

  function visibleFiles() {
    const links = new Set([...document.querySelectorAll('a[href]')].map(a => fileLink(a.href)).filter(Boolean));
    if (links.size) return [...links].map(url => ({url}));
    return [...document.querySelectorAll('button.item_download')].filter(b =>
      !b.disabled && b.getClientRects().length && !b.closest('nav,header,[role="dialog"]')
    ).map(button => ({button}));
  }

  function mount() {
    const panel = document.createElement('div');
    panel.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:2147483646';
    const ui = panel.attachShadow({mode: 'closed'});
    ui.innerHTML = `<style>
      section{background:#152238;color:white;padding:14px;border:1px solid #43516a;
        border-radius:14px;box-shadow:0 5px 24px #0004;font:14px/1.4 system-ui;width:245px}
      button{cursor:pointer;border:0;border-radius:8px;padding:9px 12px;background:#70e4c0;
        color:#102536;font:600 14px system-ui} button+button{background:#33445f;color:white;margin-left:6px}
      p{margin:0 0 10px;color:#dbe6f8} button:disabled{opacity:.65}
    </style><section><p role="status">Includes accessible subfolders</p><button>Scan folder</button><button>Hide</button></section>`;
    document.body.append(panel);
    const [main, cancel] = ui.querySelectorAll('button');
    const status = ui.querySelector('p');
    let root, controller, queue = [];
    function reset(message) {
      controller?.abort();
      queue = [];
      main.disabled = false;
      main.textContent = 'Scan folder';
      cancel.textContent = 'Hide';
      status.textContent = message;
    }
    function navigate() {
      if (root === share()) return;
      root = share();
      panel.hidden = !root;
      reset('Includes accessible subfolders');
    }
    panel.hidden = true;
    navigate();
    setInterval(navigate, 400);
    cancel.onclick = () => {
      if (cancel.textContent === 'Hide') panel.hidden = true;
      else reset('Stopped. Downloads already sent may continue.');
    };

    main.onclick = async () => {
      if (!root || root !== share()) return navigate();
      controller = new AbortController();
      const {signal} = controller;
      const stale = () => signal.aborted || root !== share();
      main.disabled = true;
      cancel.textContent = 'Stop';
      if (!queue.length) {
        main.textContent = 'Scanning…';
        const initial = read();
        const folders = new Set([root]);
        const files = new Map();
        let partial = 0;
        for (const code of folders) {
          status.textContent = 'Scanning folders · ' + files.size + ' files found';
          const page = code === root ? initial : await childListing(code, signal);
          if (stale()) return;
          if (!page || page.partial) partial++;
          for (const item of page?.items || []) {
            if (item.folder && /^[\w-]+$/.test(item.folder)) folders.add(item.folder);
            const url = fileLink(item.url);
            if (url) files.set(new URL(url).pathname, {url});
          }
        }
        queue = initial ? [...files.values()] : visibleFiles();
        if (!queue.length) return reset('No files found. Unlock or load the folder and try again.');
        const warning = !initial ? 'Page only. ' : partial ? partial + ' incomplete or inaccessible folder(s). ' : '';
        status.textContent = warning + 'Allow multiple downloads in your browser.';
        main.textContent = 'Download all (' + queue.length + ')';
        main.disabled = false;
        cancel.textContent = 'Cancel';
        return;
      }
      main.textContent = 'Sending…';
      let sent = 0;
      for (const {url, button} of queue) {
        if (stale()) return;
        if (button?.isConnected && !button.disabled) button.click();
        else if (url) {
          const a = document.createElement('a');
          a.href = url;
          a.download = '';
          // Keep an expired link or an error page from navigating away from the queue.
          const target = document.createElement('iframe');
          target.hidden = true;
          target.name = 'gofile-save-' + crypto.randomUUID();
          document.body.append(target);
          a.target = target.name;
          setTimeout(() => target.remove(), 120000);
          document.body.append(a);
          a.click();
          a.remove();
        } else continue;
        status.textContent = 'Requested ' + (++sent) + ' of ' + queue.length;
        await delay(1400);
      }
      if (!stale()) reset(sent + ' of ' + queue.length + ' requested. Check browser downloads for completion.');
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, {once:true});
  else mount();
})();
