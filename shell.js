(function () {
  var SUN_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2"></path><path d="M12 20v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="m17.66 17.66 1.41 1.41"></path><path d="M2 12h2"></path><path d="M20 12h2"></path><path d="m6.34 17.66-1.41 1.41"></path><path d="m19.07 4.93-1.41 1.41"></path></svg>';
  var MOON_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"></path></svg>';

  function getTheme() {
    return document.documentElement.classList.contains('light') ? 'light' : 'dark';
  }

  function applyTheme(theme) {
    var root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
    root.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('numera-theme', theme);
    } catch (_) {
      /* ignore storage restrictions */
    }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'light' ? '#F4F3EF' : '#0A0A09');
    }
    syncToggleButtons(theme);
  }

  function syncToggleButtons(theme) {
    var isLight = theme === 'light';
    var nextLabel = isLight ? 'Ônix' : 'Algodão';
    var ariaText = isLight ? 'Alternar para tema Ônix (escuro)' : 'Alternar para tema Algodão Cru (claro)';

    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.setAttribute('aria-label', ariaText);
      btn.setAttribute('title', ariaText);
      btn.setAttribute('aria-pressed', String(isLight));
      var iconEl = btn.querySelector('[data-theme-icon]');
      var labelEl = btn.querySelector('[data-theme-label]');
      if (iconEl) iconEl.innerHTML = isLight ? MOON_SVG : SUN_SVG;
      if (labelEl) labelEl.textContent = nextLabel;
    });
  }

  function isLocalEnvironment() {
    var host = window.location.hostname || '';
    return (
      window.location.protocol === 'file:' ||
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === ''
    );
  }

  function isElementVisibleWithSize(el, minW, minH) {
    if (!el) return false;
    var cs = window.getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') {
      return false;
    }
    var rect = el.getBoundingClientRect();
    if (rect.width >= minW && rect.height >= minH) return true;
    var attrW = parseInt(el.getAttribute('width') || '0', 10);
    var attrH = parseInt(el.getAttribute('height') || '0', 10);
    return attrW >= minW && attrH >= minH;
  }

  function docHasPaintedCreative(doc) {
    if (!doc || !doc.body) return false;
    if (doc.body.innerHTML.trim().length === 0) return false;

    if ((doc.body.innerText || '').trim().length > 2) return true;

    var imgs = doc.body.querySelectorAll('img[src]');
    for (var i = 0; i < imgs.length; i++) {
      if (imgs[i].complete && imgs[i].naturalWidth > 10) return true;
    }

    if (doc.body.querySelector('canvas, video, svg')) return true;

    var nested = doc.body.querySelectorAll('iframe');
    for (var j = 0; j < nested.length; j++) {
      var nf = nested[j];
      var src = (nf.getAttribute('src') || '').trim();
      if (!src || src.indexOf('about:blank') === 0) continue;
      if (!isElementVisibleWithSize(nf, 100, 40)) continue;
      if (src.indexOf('https://') === 0 || src.indexOf('//') === 0) {
        try {
          if (nf.contentDocument) {
            if (docHasPaintedCreative(nf.contentDocument)) return true;
          } else {
            return nf.getAttribute('data-load-complete') === 'true';
          }
        } catch (_) {
          return true;
        }
      }
    }

    return false;
  }

  function isSlotFilled(ins) {
    if (!ins) return false;
    var status = ins.getAttribute('data-ad-status');
    if (status !== 'filled') return false;

    var frame = ins.querySelector('iframe');
    if (!frame || !isElementVisibleWithSize(frame, 100, 40)) return false;

    var loadComplete = frame.getAttribute('data-load-complete') === 'true';
    var src = (frame.getAttribute('src') || '').trim();
    if (src.indexOf('about:blank') === 0) return false;

    var sameOriginCreative = null;
    try {
      if (frame.contentDocument) {
        sameOriginCreative = docHasPaintedCreative(frame.contentDocument);
        if (!sameOriginCreative) return false;
      }
    } catch (_) {
      sameOriginCreative = null;
    }

    var nestedComplete = false;
    try {
      if (frame.contentDocument && frame.contentDocument.body) {
        var nestedFrames = frame.contentDocument.body.querySelectorAll('iframe');
        nestedFrames.forEach(function (nf) {
          if (nf.getAttribute('data-load-complete') === 'true') nestedComplete = true;
        });
      }
    } catch (_) {
      /* ignore cross-origin check */
    }

    return Boolean(loadComplete || nestedComplete || sameOriginCreative);
  }

  function syncSidebarGrid(slot) {
    var wrapper = slot ? slot.closest('.ads-layout-wrapper') : document.querySelector('.ads-layout-wrapper');
    if (!wrapper) return;
    var anyReadySidebar = wrapper.querySelector('.ad-sidebar[data-ad-ready="true"]:not([data-ad-collapsed="true"])');
    wrapper.classList.toggle('has-side-ads', Boolean(anyReadySidebar));
  }

  function collapseSlot(slot) {
    if (!slot) return;
    slot.setAttribute('data-ad-ready', 'false');
    slot.setAttribute('data-ad-collapsed', 'true');
    slot.style.display = 'none';
    if (slot._numeraObserver) {
      slot._numeraObserver.disconnect();
      slot._numeraObserver = null;
    }
    syncSidebarGrid(slot);
  }

  function syncSlotState(slot, ins) {
    if (!slot || !ins) return;
    if (slot.getAttribute('data-ad-collapsed') === 'true') return;

    var status = ins.getAttribute('data-ad-status');
    if (status === 'unfilled') {
      collapseSlot(slot);
      return;
    }

    var frames = ins.querySelectorAll('iframe');
    frames.forEach(function (f) {
      if (f.dataset.numeraLoadBound !== '1') {
        f.dataset.numeraLoadBound = '1';
        f.addEventListener('load', function () {
          syncSlotState(slot, ins);
        });
      }
    });

    if (isSlotFilled(ins)) {
      slot.style.display = '';
      slot.setAttribute('data-ad-ready', 'true');
      syncSidebarGrid(slot);

      if (slot.dataset.numeraVerified !== '1') {
        slot.dataset.numeraVerified = '1';
        window.setTimeout(function () {
          if (!isSlotFilled(ins)) {
            collapseSlot(slot);
          }
        }, 450);
      }
    } else {
      slot.setAttribute('data-ad-ready', 'false');
      syncSidebarGrid(slot);
    }
  }

  function initAds(scope) {
    var root = scope || document;
    var slots = root.querySelectorAll('.ad-slot');
    var isLocal = isLocalEnvironment();

    slots.forEach(function (slot) {
      var ins = slot.querySelector('ins.adsbygoogle');
      if (!ins) {
        collapseSlot(slot);
        return;
      }

      if (isLocal) {
        collapseSlot(slot);
        return;
      }

      if (slot.closest('.app-body-hidden')) return;
      if (slot.getAttribute('data-ad-collapsed') === 'true') return;

      syncSlotState(slot, ins);

      if (ins.dataset.adObserved !== '1' && typeof MutationObserver !== 'undefined') {
        ins.dataset.adObserved = '1';
        var observer = new MutationObserver(function () {
          syncSlotState(slot, ins);
        });
        observer.observe(ins, {
          attributes: true,
          attributeFilter: ['data-ad-status', 'data-load-complete', 'style'],
          childList: true,
          subtree: true,
        });
        slot._numeraObserver = observer;
      }

      if (ins.dataset.adPushed !== '1') {
        ins.dataset.adPushed = '1';
        try {
          (window.adsbygoogle = window.adsbygoogle || []).push({});
        } catch (_) {
          collapseSlot(slot);
          return;
        }

        window.setTimeout(function () {
          if (!isSlotFilled(ins)) {
            collapseSlot(slot);
          }
        }, 4000);
      }
    });
  }

  window.numeraInitAds = initAds;

  function initShell() {
    syncToggleButtons(getTheme());

    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var next = getTheme() === 'light' ? 'dark' : 'light';
        applyTheme(next);
      });
    });

    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }

    initAds(document);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initShell);
  } else {
    initShell();
  }
})();
