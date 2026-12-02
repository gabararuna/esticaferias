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

  function hasPositiveSize(el) {
    if (!el) return false;
    var rect = el.getBoundingClientRect();
    if (rect.height > 10 && rect.width > 10) return true;
    var attrH = parseInt(el.getAttribute('height') || '0', 10);
    var attrW = parseInt(el.getAttribute('width') || '0', 10);
    return attrH > 10 && attrW > 10;
  }

  function isSlotFilled(ins) {
    if (!ins) return false;
    var status = ins.getAttribute('data-ad-status');
    if (status !== 'filled') return false;

    var frame = ins.querySelector('iframe');
    if (!frame) return false;
    if (!hasPositiveSize(frame)) return false;

    var loadComplete = frame.getAttribute('data-load-complete') === 'true';
    var innerComplete = Boolean(frame.querySelector && frame.querySelector('iframe[data-load-complete="true"]'));

    try {
      var doc = frame.contentDocument;
      if (doc) {
        if (!doc.body || doc.body.innerHTML.trim().length === 0) return false;
        var nested = doc.body.querySelector('iframe');
        if (nested) {
          var nStyle = window.getComputedStyle(nested);
          if (nStyle.display === 'none' || !hasPositiveSize(nested)) return false;
          if (nested.getAttribute('data-load-complete') === 'true') innerComplete = true;
        }
      }
    } catch (_) {
      /* cross-origin frame has rendered content; still require load completion */
    }

    return loadComplete || innerComplete;
  }

  function collapseSlot(slot) {
    if (!slot) return;
    slot.setAttribute('data-ad-ready', 'false');
    slot.style.display = 'none';
  }

  function syncSlotState(slot, ins) {
    if (!slot || !ins) return;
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
    } else {
      slot.setAttribute('data-ad-ready', 'false');
    }
  }

  function initAds(scope) {
    var root = scope || document;
    var slots = root.querySelectorAll('.ad-slot');
    slots.forEach(function (slot) {
      var ins = slot.querySelector('ins.adsbygoogle');
      if (!ins) return;
      if (slot.closest('.app-body-hidden')) return;
      if (window.getComputedStyle(slot).display === 'none') return;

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
        }, 5000);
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
