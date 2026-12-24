/* Shrink fitted headings until they fit, then leave layout QA markers for the renderer. */
(function () {
  function fits(el, maxLines) {
    var cs = getComputedStyle(el);
    var lineHeight = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.05;
    // Use offsetHeight, not scrollHeight: tight display line-heights make
    // glyph ink overflow the line box and inflate scrollHeight.
    return el.offsetHeight <= lineHeight * maxLines + 1;
  }

  function fit(el) {
    var maxLines = Number(el.dataset.maxLines || 2);
    var minSize = Number(el.dataset.minSize || 28);
    var size = parseFloat(getComputedStyle(el).fontSize);
    var guard = 0;
    delete el.dataset.fitOverflow;

    while (guard++ < 500) {
      if (fits(el, maxLines)) break;
      if (size <= minSize) {
        size = minSize;
        el.style.fontSize = size + 'px';
        break;
      }
      size = Math.max(minSize, size - 2);
      el.style.fontSize = size + 'px';
    }

    // At the minimum size a long heading can still be too tall. Flag it so
    // the renderer fails instead of silently delivering a clipped title.
    if (!fits(el, maxLines)) el.dataset.fitOverflow = '1';
  }

  function labelOf(el) {
    var cls = typeof el.className === 'string' ? el.className.trim() : '';
    return cls ? '.' + cls.split(/\s+/)[0] : el.tagName.toLowerCase();
  }

  function inspect() {
    var poster = document.querySelector('.poster');
    if (!poster) return;

    var issues = [];
    var seen = Object.create(null);
    function add(issue) {
      if (!seen[issue]) {
        seen[issue] = 1;
        issues.push(issue);
      }
    }

    var pr = poster.getBoundingClientRect();
    var tol = 1.5;

    // 1) Fitted heading still too tall at its minimum size.
    document.querySelectorAll('[data-fit]').forEach(function (el) {
      if (el.dataset.fitOverflow === '1') add('title-overflow');
    });

    // 2) Content blocks outside the poster box. The poster has overflow:hidden,
    // so these would be silently cut off in the PNG.
    var blocks =
      '.topbar, .headline, .hero, .meta, .footer, .points, .statement-body, .statement-footer, .qr-box, .tags, .family-top, .family-head, .family-grid, .family-foot, .product-card';
    document.querySelectorAll(blocks).forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return;
      if (
        r.left < pr.left - tol ||
        r.top < pr.top - tol ||
        r.right > pr.right + tol ||
        r.bottom > pr.bottom + tol
      ) {
        add('clip:' + labelOf(el));
      }
    });

    // 3) Main vertical flow blocks overlapping each other. Absolute decor
    // (circles, quote marks, badges inside hero) is intentionally excluded.
    var flow = Array.prototype.filter.call(poster.children, function (el) {
      var cs = getComputedStyle(el);
      var r = el.getBoundingClientRect();
      return (
        cs.position !== 'absolute' &&
        cs.position !== 'fixed' &&
        r.width > 1 &&
        r.height > 1
      );
    });
    for (var i = 0; i < flow.length; i += 1) {
      for (var j = i + 1; j < flow.length; j += 1) {
        var a = flow[i].getBoundingClientRect();
        var b = flow[j].getBoundingClientRect();
        var overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        var overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (overlapX > 2 && overlapY > 2) {
          add('overlap:' + labelOf(flow[i]) + '+' + labelOf(flow[j]));
        }
      }
    }

    // 4) Text that cannot fit its own box (ellipsis-only brand names are
    // excluded on purpose).
    document
      .querySelectorAll('.topnote, .meta-value, .tag, .cta, .cta-note, .point-no')
      .forEach(function (el) {
        if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1) {
          add('x-overflow:' + labelOf(el));
        }
      });

    // 5) Images that failed to load.
    document.querySelectorAll('img').forEach(function (img) {
      if (img.complete && img.naturalWidth === 0) {
        add('image-failed:' + (img.className || 'img'));
      }
    });

    document.documentElement.dataset.qaIssues = issues.join('|');
    document.documentElement.dataset.qaRan = '1';
  }

  function run() {
    document.querySelectorAll('[data-fit]').forEach(fit);
    inspect();
    document.documentElement.dataset.ready = '1';
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(run);
  } else {
    window.addEventListener('load', run);
  }
  window.addEventListener('load', run);
})();
