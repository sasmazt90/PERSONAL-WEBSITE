/* Modified distribution. Viewer from the supplied diagrams. Copyright and license notices are embedded in every page. */

    var Archify = {};
    var archifyI18nData = (function () {
      var node = document.getElementById('archify-i18n-data');
      try { return JSON.parse(node ? node.textContent : '{}'); }
      catch (_) { return { locale: 'en', messages: {} }; }
    })();
    Archify.locale = archifyI18nData.locale || 'en';

    function viewerText(key, values) {
      var messages = archifyI18nData.messages || {};
      var template = Object.prototype.hasOwnProperty.call(messages, key) ? messages[key] : key;
      return String(template).replace(/\{([a-zA-Z0-9_]+)\}/g, function (match, name) {
        return values && Object.prototype.hasOwnProperty.call(values, name) ? String(values[name]) : match;
      });
    }

    function viewerCount(key, count, values) {
      var suffix = Number(count) === 1 ? '.one' : '.other';
      var payload = Object.assign({}, values || {}, { count: count });
      return viewerText(key + suffix, payload);
    }

    function viewerKindLabel(value) {
      var normalized = String(value || 'node').toLowerCase();
      var knownKey = 'viewer.kind.' + normalized;
      var known = viewerText(knownKey);
      if (known !== knownKey) return known;
      return normalized
        .replace(/messagebus/gi, 'message bus')
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, function (letter) { return letter.toUpperCase(); });
    }

    function readerLink(state) {
      var template = document.documentElement.getAttribute('data-reading-link-template');
      if (template === null) return location.href.replace(/#.*$/, '') + '#' + state;
      if (!template || template.length > 4096 || template.split('{state}').length !== 2) return null;
      try {
        var url = new URL(template.replace('{state}', encodeURIComponent(state)));
        if (['http:', 'https:', 'file:'].indexOf(url.protocol) === -1 || url.username || url.password) return null;
        return url.href;
      } catch (_) { return null; }
    }

    function copyReaderText(value, container) {
      function fallbackCopy() {
        var previousFocus = document.activeElement;
        var field = document.createElement('textarea');
        field.value = value;
        field.setAttribute('readonly', '');
        field.style.position = 'fixed';
        field.style.opacity = '0';
        (container || document.body).appendChild(field);
        field.select();
        var copied = false;
        try { copied = document.execCommand('copy'); } catch (_) {}
        field.remove();
        if (previousFocus && previousFocus.isConnected && typeof previousFocus.focus === 'function') {
          try { previousFocus.focus({ preventScroll: true }); } catch (_) { try { previousFocus.focus(); } catch (_) {} }
        }
        return copied;
      }
      var policy = document.permissionsPolicy || document.featurePolicy;
      var allowed = !policy || typeof policy.allowsFeature !== 'function' || policy.allowsFeature('clipboard-write');
      if (allowed && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try { return Promise.resolve(navigator.clipboard.writeText(value)).then(function () { return true; }).catch(fallbackCopy); }
        catch (_) {}
      }
      return Promise.resolve(fallbackCopy());
    }

    (function () {
      var trigger = document.getElementById('code-analysis-info');
      if (!trigger) return;
      var dialog = document.getElementById('code-analysis-dialog');
      var status = document.getElementById('code-analysis-copy-status');
      trigger.addEventListener('click', function () {
        status.textContent = '';
        dialog.showModal();
        trigger.setAttribute('aria-expanded', 'true');
      });
      dialog.addEventListener('close', function () {
        trigger.setAttribute('aria-expanded', 'false');
        trigger.focus({ preventScroll: true });
      });
      // Keep Viewer shortcuts outside the modal while allowing native dialog keys.
      dialog.addEventListener('keydown', function (event) { event.stopPropagation(); });
      dialog.addEventListener('click', function (event) {
        if (event.target !== dialog) return;
        var bounds = dialog.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right ||
            event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
      });
      document.getElementById('code-analysis-copy').addEventListener('click', function () {
        var prompt = document.getElementById('code-analysis-prompt').textContent;
        copyReaderText(prompt, dialog).then(function (copied) {
          status.textContent = viewerText(copied ? 'viewer.common.copied' : 'viewer.common.copyFailed');
        });
      });
    })();

    (function () {
      var trigger = document.getElementById('btn-return');
      if (!trigger) return;
      // In a frame, such as a comparison snapshot or a hosted reader, closing
      // could only navigate that frame, so the control stays hidden.
      if (window.self !== window.top) {
        trigger.hidden = true;
        return;
      }
      // A reader who came from the target's site goes back, which keeps that
      // page's scroll position; a direct visit or another referrer navigates.
      trigger.addEventListener('click', function () {
        var target = new URL(trigger.getAttribute('data-return-href'), location.href);
        var cameFromTarget = false;
        try { cameFromTarget = new URL(document.referrer).origin === target.origin; } catch (_) {}
        if (cameFromTarget && history.length > 1) history.back();
        else location.assign(target.href);
      });
    })();

    (function () {
      var menu = document.getElementById('page-feedback-menu');
      if (!menu) return;
      var summary = menu.querySelector('summary');
      var copyBtn = menu.querySelector('[data-copy-email]');
      var copyTimer = null;
      document.addEventListener('click', function (event) {
        if (menu.open && !menu.contains(event.target)) menu.open = false;
      });
      menu.addEventListener('keydown', function (event) {
        if (event.key === 'Escape' && menu.open) {
          event.stopPropagation();
          menu.open = false;
          if (summary) summary.focus({ preventScroll: true });
        }
      });
      if (copyBtn) {
        var label = copyBtn.querySelector('[data-copy-label]');
        var initialText = label ? label.textContent : '';
        copyBtn.addEventListener('click', function () {
          var email = copyBtn.getAttribute('data-copy-email') || '';
          copyReaderText(email, menu).then(function (copied) {
            if (!label) return;
            label.textContent = viewerText(copied ? 'viewer.common.copied' : 'viewer.common.copyFailed');
            copyBtn.classList.toggle('is-copied', Boolean(copied));
            clearTimeout(copyTimer);
            copyTimer = setTimeout(function () {
              label.textContent = initialText;
              copyBtn.classList.remove('is-copied');
            }, 1800);
          });
        });
      }
    })();

    function hasDrawableGeometry(element) {
      if (!element || element.hasAttribute('data-ambient-flow-overlay')) return false;
      var geometries = /^(path|line|polyline)$/i.test(element.tagName)
        ? [element]
        : Array.prototype.slice.call(element.querySelectorAll('path, line, polyline'));
      return geometries.some(function (geometry) {
        if (geometry.hasAttribute('data-ambient-flow-overlay')) return false;
        var source = geometry.tagName.toLowerCase() === 'path'
          ? geometry.getAttribute('d')
          : geometry.tagName.toLowerCase() === 'polyline'
            ? geometry.getAttribute('points')
            : [geometry.getAttribute('x1'), geometry.getAttribute('y1'), geometry.getAttribute('x2'), geometry.getAttribute('y2')].join(' ');
        if (!source || /(?:^|[^a-z])(?:nan|infinity)(?:[^a-z]|$)/i.test(source) || typeof geometry.getTotalLength !== 'function') return false;
        try {
          var length = Number(geometry.getTotalLength());
          return Number.isFinite(length) && length > 0;
        } catch (_) {
          return false;
        }
      });
    }

    (function () {
      function attachToolbarNavigation(toolbar, selector) {
        if (!toolbar) return;
        toolbar.addEventListener('keydown', function (event) {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
          if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
          var controls = Array.from(toolbar.querySelectorAll(selector)).filter(function (control) {
            return !control.disabled && !control.hidden && control.getClientRects().length;
          });
          var current = controls.indexOf(event.target.closest('button'));
          if (current < 0) return;
          var next = event.key === 'Home' ? 0
            : event.key === 'End' ? controls.length - 1
              : (current + (event.key === 'ArrowRight' ? 1 : -1) + controls.length) % controls.length;
          if (next === current) return;
          event.preventDefault();
          controls[next].focus();
        });
      }

      attachToolbarNavigation(
        document.querySelector('.toolbar'),
        ':scope > .toolbar-group > button, :scope > .toolbar-group > .preset-wrap > #btn-preset, :scope > .analysis-entry, :scope > .export-wrap > #btn-export, :scope > #btn-return'
      );
      attachToolbarNavigation(document.querySelector('.diagram-nav'), ':scope > button, #direct-edit-bar > button');
      attachToolbarNavigation(document.querySelector('.rail-controls'), ':scope > button');
    })();

    /* ============================================================
       Sketch Surface — deterministic, zero-dependency hand-drawn
       decoration layer for sketch, pastel, playbook, and notebook
       presets. Rewrites eligible edge paths in-place (preserving
       focus/reach/route/lens/Share Card isolation, change-review
       semantics, and WebM motion signals) and tears down losslessly
       when switching back to classic/signal-flow/blueprint/editorial.
       ============================================================ */
    Archify.sketchSurface = (function () {
      var NS = 'http://www.w3.org/2000/svg';
      var TONES = ['frontend', 'backend', 'database', 'cloud', 'security', 'messagebus', 'external'];
      var HACHURE_TONES = { backend: true, database: true, cloud: true, security: true };
      var MAX_HACHURE_LINES = 140;
      var CONFIGS = {
        sketch: {
          roughness: 1.05, edgeRoughness: 1.15, cornerRadius: 20,
          doublePass: true, edgeDoublePass: true, rx: 11,
          strokeW: 1.9, edgeW: 2.1, arrowStyle: 'open',
          hachure: true,
          softShadow: false, hardShadow: null, offsetFill: null, useInkOutline: false
        },
        pastel: {
          roughness: 0.6, edgeRoughness: 0.72, cornerRadius: 22,
          doublePass: false, edgeDoublePass: false, rx: 14,
          strokeW: 2.0, edgeW: 2.2, arrowStyle: 'open-thick',
          hachure: false,
          softShadow: true, hardShadow: null, offsetFill: null, useInkOutline: false
        },
        playbook: {
          roughness: 0.34, edgeRoughness: 0.3, cornerRadius: 18,
          doublePass: false, edgeDoublePass: false, rx: 10,
          strokeW: 2.0, edgeW: 2.25, arrowStyle: 'filled-bold',
          hachure: false,
          softShadow: false, hardShadow: { dx: 3.5, dy: 3.5 }, offsetFill: null, useInkOutline: true
        },
        notebook: {
          roughness: 1.08, edgeRoughness: 1.02, cornerRadius: 16,
          doublePass: true, edgeDoublePass: false, rx: 6,
          strokeW: 1.75, edgeW: 1.95, arrowStyle: 'open',
          hachure: false,
          softShadow: false, hardShadow: { dx: 3, dy: 3 },
          offsetFill: { dx: 1.6, dy: 1.6, opacity: 0.84 }, useInkOutline: true
        }
      };

      var markerBackups = typeof WeakMap === 'function' ? new WeakMap() : null;

      function isHandDrawn(preset) {
        return Object.prototype.hasOwnProperty.call(CONFIGS, preset);
      }

      function hashStr(str) {
        var h = 2166136261 >>> 0;
        for (var i = 0; i < str.length; i++) {
          h ^= str.charCodeAt(i);
          h = Math.imul(h, 16777619);
        }
        return h >>> 0;
      }

      function createRng(seed) {
        var a = seed >>> 0;
        return function () {
          a = (a + 0x6D2B79F5) >>> 0;
          var t = Math.imul(a ^ (a >>> 15), 1 | a);
          t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
      }

      function svgEl(tag, attrs) {
        var n = document.createElementNS(NS, tag);
        if (attrs) {
          Object.keys(attrs).forEach(function (k) {
            if (attrs[k] !== undefined && attrs[k] !== null) n.setAttribute(k, String(attrs[k]));
          });
        }
        return n;
      }

      function roughRectPath(x, y, w, h, rx, rand, r) {
        var rr = Math.min(rx, w / 3, h / 3);
        function j(k) { return (rand() - 0.5) * r * (k || 1); }
        return [
          'M ' + (x + rr + j(0.6)).toFixed(1) + ' ' + (y + j(0.6)).toFixed(1),
          'Q ' + (x + w * 0.5 + j(0.8)).toFixed(1) + ' ' + (y + j(1.1)).toFixed(1) + ', ' + (x + w - rr + j(0.6)).toFixed(1) + ' ' + (y + j(0.6)).toFixed(1),
          'Q ' + (x + w + j(0.5)).toFixed(1) + ' ' + (y + j(0.5)).toFixed(1) + ', ' + (x + w + j(0.6)).toFixed(1) + ' ' + (y + rr + j(0.6)).toFixed(1),
          'Q ' + (x + w + j(1.0)).toFixed(1) + ' ' + (y + h * 0.5 + j(0.7)).toFixed(1) + ', ' + (x + w + j(0.6)).toFixed(1) + ' ' + (y + h - rr + j(0.6)).toFixed(1),
          'Q ' + (x + w + j(0.5)).toFixed(1) + ' ' + (y + h + j(0.5)).toFixed(1) + ', ' + (x + w - rr + j(0.6)).toFixed(1) + ' ' + (y + h + j(0.6)).toFixed(1),
          'Q ' + (x + w * 0.5 + j(0.8)).toFixed(1) + ' ' + (y + h + j(1.1)).toFixed(1) + ', ' + (x + rr + j(0.6)).toFixed(1) + ' ' + (y + h + j(0.6)).toFixed(1),
          'Q ' + (x + j(0.5)).toFixed(1) + ' ' + (y + h + j(0.5)).toFixed(1) + ', ' + (x + j(0.6)).toFixed(1) + ' ' + (y + h - rr + j(0.6)).toFixed(1),
          'Q ' + (x + j(1.0)).toFixed(1) + ' ' + (y + h * 0.5 + j(0.7)).toFixed(1) + ', ' + (x + j(0.6)).toFixed(1) + ' ' + (y + rr + j(0.6)).toFixed(1),
          'Q ' + (x + j(0.5)).toFixed(1) + ' ' + (y + j(0.5)).toFixed(1) + ', ' + (x + rr + j(0.8)).toFixed(1) + ' ' + (y + j(0.8)).toFixed(1)
        ].join(' ');
      }

      function hachurePath(x, y, w, h, gap, rand) {
        var segs = [];
        var pad = 2.5, x0 = x + pad, y0 = y + pad, x1 = x + w - pad, y1 = y + h - pad;
        var span = (x1 - x0) + (y1 - y0);
        if (!Number.isFinite(span) || span <= gap) return '';
        var step = Math.max(gap, span / MAX_HACHURE_LINES);
        for (var d = step * 0.8; d < span && segs.length < MAX_HACHURE_LINES; d += step) {
          var c = x0 + y0 + d;
          var ax = x0, ay = c - x0;
          if (ay > y1) { ay = y1; ax = c - y1; }
          var bx = x1, by = c - x1;
          if (by < y0) { by = y0; bx = c - y0; }
          if (ax <= x1 && bx >= x0 && Math.hypot(bx - ax, by - ay) > 4) {
            var j1 = (rand() - 0.5) * 1.15, j2 = (rand() - 0.5) * 1.15;
            segs.push(
              'M ' + (ax + j1 * 0.35).toFixed(1) + ' ' + (ay + j2 * 0.35).toFixed(1) +
              ' Q ' + ((ax + bx) / 2 + j1).toFixed(1) + ' ' + ((ay + by) / 2 + j2).toFixed(1) + ', ' +
              (bx + j1 * 0.35).toFixed(1) + ' ' + (by + j2 * 0.35).toFixed(1)
            );
          }
        }
        return segs.join(' ');
      }

      function organicPolyline(pts, cornerR, rand, roughness) {
        if (pts.length < 2) return '';
        function j(k) { return (rand() - 0.5) * roughness * (k || 1); }
        function curveBetween(ax, ay, bx, by, isLast) {
          var dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy);
          if (len < 1) return '';
          var nx = -dy / len, ny = dx / len;
          var bow = (rand() - 0.5) * Math.min(roughness * 2.1, len * 0.045);
          var c1x = ax + dx * 0.34 + nx * bow + j(0.65);
          var c1y = ay + dy * 0.34 + ny * bow + j(0.65);
          var c2x = ax + dx * 0.66 + nx * bow * 0.8 + j(0.65);
          var c2y = ay + dy * 0.66 + ny * bow * 0.8 + j(0.65);
          var ex = bx + (isLast ? 0 : j(0.3));
          var ey = by + (isLast ? 0 : j(0.3));
          return 'C ' + c1x.toFixed(1) + ' ' + c1y.toFixed(1) + ', ' + c2x.toFixed(1) + ' ' + c2y.toFixed(1) + ', ' + ex.toFixed(1) + ' ' + ey.toFixed(1);
        }
        if (pts.length === 2) {
          return 'M ' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1) + ' ' +
            curveBetween(pts[0][0], pts[0][1], pts[1][0], pts[1][1], true);
        }
        var d = 'M ' + pts[0][0].toFixed(1) + ' ' + pts[0][1].toFixed(1);
        var prevX = pts[0][0], prevY = pts[0][1];
        for (var i = 1; i < pts.length - 1; i++) {
          var p0 = pts[i - 1], p1 = pts[i], p2 = pts[i + 1];
          var v1x = p1[0] - p0[0], v1y = p1[1] - p0[1], l1 = Math.hypot(v1x, v1y);
          var v2x = p2[0] - p1[0], v2y = p2[1] - p1[1], l2 = Math.hypot(v2x, v2y);
          if (l1 < 0.5 || l2 < 0.5) continue;
          var r = Math.min(cornerR, l1 * 0.42, l2 * 0.42);
          var bx = p1[0] - (v1x / l1) * r, by = p1[1] - (v1y / l1) * r;
          var ax = p1[0] + (v2x / l2) * r, ay = p1[1] + (v2y / l2) * r;
          d += ' ' + curveBetween(prevX, prevY, bx, by, false);
          d += ' Q ' + (p1[0] + j(0.75)).toFixed(1) + ' ' + (p1[1] + j(0.75)).toFixed(1) + ', ' + ax.toFixed(1) + ' ' + ay.toFixed(1);
          prevX = ax; prevY = ay;
        }
        var last = pts[pts.length - 1];
        d += ' ' + curveBetween(prevX, prevY, last[0], last[1], true);
        return d;
      }

      function extractPathPoints(el) {
        var rawD = el.getAttribute('d') || '';
        // Multi-subpath paths (such as bundled ERD branches that deliberately omit
        // a shared trunk section) must keep their authored subpath gaps intact.
        if ((rawD.match(/[Mm]/g) || []).length > 1) return null;
        var attr = el.getAttribute('data-composition-points');
        if (attr) {
          var pts = attr.split(';').map(function (pair) {
            var p = pair.split(',').map(Number);
            return p.length === 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]) ? p : null;
          }).filter(Boolean);
          if (pts.length >= 2) return pts;
        }
        var m = /^\s*M\s*([-\d.]+)[,\s]+([-\d.]+)\s+L\s*([-\d.]+)[,\s]+([-\d.]+)\s*$/.exec(rawD);
        if (m) return [[+m[1], +m[2]], [+m[3], +m[4]]];
        return null;
      }

      function standardMarkerTone(marker) {
        if (!marker || !marker.id || marker.id.indexOf('arrow') === -1) return null;
        if (/change|added|removed|modified|delta/i.test(marker.id)) return null;
        var child = marker.firstElementChild;
        var cls = child ? (child.getAttribute('class') || '') : '';
        if (/change/i.test(cls)) return null;
        if (cls.indexOf('m-emphasis') >= 0) return 'emphasis';
        if (cls.indexOf('m-security') >= 0) return 'security';
        if (cls.indexOf('m-dashed') >= 0) return 'dashed';
        if (cls.indexOf('m-default') >= 0 || cls === 'm-arrow' || /^arrow(?:-default)?$/i.test(marker.id)) return 'default';
        return null;
      }

      function fitSketchPills(svg) {
        Array.prototype.forEach.call(svg.querySelectorAll('rect.c-pill'), function (pill) {
          var text = pill.nextElementSibling;
          // A two-row pill takes its geometry from CSS, which already reserves the row.
          if (pill.hasAttribute('data-read-pill')) return;
          if (!text || text.tagName.toLowerCase() !== 'text' || text.hasAttribute('textLength')) return;
          var saved = pill.getAttribute('data-sk-orig-pill');
          if (saved) {
            saved = saved.split(' ');
            if (pill.getAttribute('x') !== saved[2] || pill.getAttribute('width') !== saved[3]) return;
          }
          var x = Number(saved ? saved[0] : pill.getAttribute('x'));
          var width = Number(saved ? saved[1] : pill.getAttribute('width'));
          var height = Number(pill.getAttribute('height'));
          var textWidth = 0;
          // Positioned spans share an anchor. The parent advance sums all rows.
          var lines = text.querySelectorAll(':scope > tspan[x]');
          try {
            if (lines.length) lines.forEach(function (line) { textWidth = Math.max(textWidth, line.getComputedTextLength()); });
            else textWidth = text.getComputedTextLength();
          } catch (error) { return; }
          if (![x, width, height, textWidth].every(Number.isFinite) || textWidth <= 0) return;
          var need = Math.max(width, textWidth + 2 * Math.max(4, height / (lines.length || 1) * 0.4));
          var fitX = (x + width / 2 - need / 2).toFixed(2);
          var fitWidth = need.toFixed(2);
          pill.setAttribute('data-sk-orig-pill', [saved ? saved[0] : pill.getAttribute('x'), saved ? saved[1] : pill.getAttribute('width'), fitX, fitWidth].join(' '));
          pill.setAttribute('x', fitX);
          pill.setAttribute('width', fitWidth);
        });
      }

      function teardown(svg) {
        if (!svg) return;
        Array.prototype.forEach.call(svg.querySelectorAll('[data-sketch-art]'), function (node) {
          node.remove();
        });
        Array.prototype.forEach.call(svg.querySelectorAll('.sk-hide'), function (node) {
          node.classList.remove('sk-hide');
        });
        Array.prototype.forEach.call(svg.querySelectorAll('.sk-edge'), function (node) {
          node.classList.remove('sk-edge');
        });
        Array.prototype.forEach.call(svg.querySelectorAll('[data-sk-orig-d]'), function (node) {
          node.setAttribute('d', node.getAttribute('data-sk-orig-d'));
          node.removeAttribute('data-sk-orig-d');
        });
        Array.prototype.forEach.call(svg.querySelectorAll('[data-sk-orig-cx]'), function (node) {
          node.setAttribute('cx', node.getAttribute('data-sk-orig-cx'));
          node.setAttribute('cy', node.getAttribute('data-sk-orig-cy'));
          node.removeAttribute('data-sk-orig-cx');
          node.removeAttribute('data-sk-orig-cy');
        });
        Array.prototype.forEach.call(svg.querySelectorAll('[data-sk-orig-pill]'), function (node) {
          var saved = node.getAttribute('data-sk-orig-pill').split(' ');
          // Leave a pill alone when something else resized it after the fit.
          if (node.getAttribute('x') === saved[2] && node.getAttribute('width') === saved[3]) {
            node.setAttribute('x', saved[0]);
            node.setAttribute('width', saved[1]);
          }
          node.removeAttribute('data-sk-orig-pill');
        });
        Array.prototype.forEach.call(svg.querySelectorAll('[data-sk-orig-refx]'), function (node) {
          node.setAttribute('refX', node.getAttribute('data-sk-orig-refx'));
          node.removeAttribute('data-sk-orig-refx');
        });
        Array.prototype.forEach.call(svg.querySelectorAll('[data-sk-orig-sw]'), function (node) {
          node.setAttribute('stroke-width', node.getAttribute('data-sk-orig-sw'));
          node.removeAttribute('data-sk-orig-sw');
        });
        var backup = markerBackups && markerBackups.get(svg);
        if (backup) {
          Array.prototype.forEach.call(svg.querySelectorAll('defs marker'), function (m) {
            var saved = backup[m.id];
            if (!saved) return;
            ['viewBox', 'markerWidth', 'markerHeight', 'refX', 'refY', 'markerUnits'].forEach(function (attr) {
              if (saved.attrs[attr] === null) m.removeAttribute(attr);
              else m.setAttribute(attr, saved.attrs[attr]);
            });
            m.innerHTML = saved.html;
          });
        }
        svg.removeAttribute('data-sketch-rendered');
      }

      function applyToSvg(svg, preset, theme) {
        if (!svg) return;
        teardown(svg);
        if (!isHandDrawn(preset)) return;

        var cfg = CONFIGS[preset];
        var activeTheme = theme || document.documentElement.getAttribute('data-theme') || 'dark';
        var defs = svg.querySelector('defs');
        if (!defs) {
          defs = svgEl('defs', { 'data-sketch-art': '1' });
          svg.insertBefore(defs, svg.firstChild);
        }

        // Back up original standard markers once per SVG for lossless teardown.
        if (markerBackups && !markerBackups.has(svg)) {
          var map = Object.create(null);
          Array.prototype.forEach.call(svg.querySelectorAll('defs marker'), function (m) {
            if (!m.id) return;
            var attrs = {};
            ['viewBox', 'markerWidth', 'markerHeight', 'refX', 'refY', 'markerUnits'].forEach(function (attr) {
              attrs[attr] = m.getAttribute(attr);
            });
            map[m.id] = { attrs: attrs, html: m.innerHTML };
          });
          markerBackups.set(svg, map);
        }

        if (cfg.softShadow) {
          var flt = svgEl('filter', { id: 'sk-soft-shadow', x: '-15%', y: '-15%', width: '130%', height: '140%', 'data-sketch-art': '1' });
          flt.appendChild(svgEl('feDropShadow', {
            dx: '0', dy: '3', stdDeviation: '3.2',
            class: 'sk-soft-shadow-node'
          }));
          defs.appendChild(flt);
        }

        // 1. Hand-drawn arrowheads for standard semantic arrows only (change-review markers stay untouched)
        Array.prototype.forEach.call(svg.querySelectorAll('defs marker'), function (m) {
          var tone = standardMarkerTone(m);
          if (!tone) return;
          m.setAttribute('viewBox', '0 0 16 14');
          m.setAttribute('markerWidth', '13');
          m.setAttribute('markerHeight', '12');
          m.setAttribute('refX', '13');
          m.setAttribute('refY', '7');
          m.setAttribute('markerUnits', 'userSpaceOnUse');
          m.innerHTML = '';
          if (cfg.arrowStyle === 'filled-bold') {
            m.appendChild(svgEl('path', {
              d: 'M 2.5 2.0 L 13.5 7 L 2.5 12.0 L 5.2 7 Z',
              class: 'sk-m-' + tone,
              'stroke-width': '1.2',
              'stroke-linejoin': 'round'
            }));
          } else {
            m.appendChild(svgEl('path', {
              d: 'M 2.5 1.8 Q 8.0 4.3, 13.6 7.0 M 13.6 7.0 Q 8.0 9.6, 2.2 12.2',
              class: 'sk-m-' + tone,
              'stroke-width': cfg.arrowStyle === 'open-thick' ? '2.25' : '2.05',
              'stroke-linecap': 'round',
              'stroke-linejoin': 'round'
            }));
          }
        });

        // 2. Structural boundaries (regions, security groups, swimlanes)
        var boundarySpecs = [
          ['c-region', 'sk-region-fill', 'sk-region-stroke', '9 7', 16, 1.85],
          ['c-security-group', 'sk-sg-fill', 'sk-sg-stroke', '8 6', 14, 1.75],
          ['c-lane', 'sk-lane-fill', 'sk-lane-stroke', '7 6', 12, 1.35]
        ];
        boundarySpecs.forEach(function (spec) {
          var cls = spec[0], fillCls = spec[1], strokeCls = spec[2], dash = spec[3], rx = spec[4], sw = spec[5];
          Array.prototype.forEach.call(svg.querySelectorAll('rect.' + cls), function (rect, idx) {
            if (rect.closest('[data-sketch-art]')) return;
            if (rect.hasAttribute('data-change') || rect.hasAttribute('data-change-context') || rect.closest('[data-change], [data-change-context]')) return;
            var x = parseFloat(rect.getAttribute('x') || '0');
            var y = parseFloat(rect.getAttribute('y') || '0');
            var w = parseFloat(rect.getAttribute('width') || '0');
            var h = parseFloat(rect.getAttribute('height') || '0');
            if (w < 24 || h < 24) return;
            var rand = createRng(hashStr(preset + ':' + cls + ':' + x + ':' + y + ':' + idx));
            var g = svgEl('g', { 'data-sketch-art': '1', 'pointer-events': 'none' });
            g.appendChild(svgEl('rect', { x: x, y: y, width: w, height: h, rx: rx, ry: rx, class: 'sk-fill ' + fillCls }));
            g.appendChild(svgEl('path', {
              d: roughRectPath(x, y, w, h, rx, rand, Math.max(0.4, cfg.roughness)),
              'stroke-width': sw,
              'stroke-dasharray': dash,
              class: 'sk-stroke ' + strokeCls
            }));
            rect.classList.add('sk-hide');
            rect.parentNode.insertBefore(g, rect.nextSibling);
          });
        });

        // 3. Nodes (supports standard boxes, ERD/Class tables, Tree cards, Timeline/Waterfall items)
        var clipSeq = 0;
        Array.prototype.forEach.call(svg.querySelectorAll('g[data-node-id]'), function (nodeG) {
          if (nodeG.hasAttribute('data-change') || nodeG.hasAttribute('data-change-context') || nodeG.closest('[data-change], [data-change-context]')) return;
          if (nodeG.hasAttribute('data-waterfall-start')) return;
          var rawKind = nodeG.getAttribute('data-node-kind') || '';
          var shapeRect = (TONES.indexOf(rawKind) >= 0 && nodeG.querySelector(':scope > rect.c-' + rawKind)) ||
            nodeG.querySelector(':scope > rect:not(.c-mask):not([data-tree-stack])');
          if (!shapeRect) return;
          if (shapeRect.classList.contains('wf-open') || shapeRect.classList.contains('wf-span') || shapeRect.classList.contains('wf-solid')) return;
          var kind = '';
          for (var ti = 0; ti < TONES.length; ti++) {
            if (shapeRect.classList.contains('c-' + TONES[ti])) { kind = TONES[ti]; break; }
          }
          if (!kind) kind = TONES.indexOf(rawKind) >= 0 ? rawKind : 'external';
          var x = parseFloat(shapeRect.getAttribute('x') || '0');
          var y = parseFloat(shapeRect.getAttribute('y') || '0');
          var w = parseFloat(shapeRect.getAttribute('width') || '0');
          var h = parseFloat(shapeRect.getAttribute('height') || '0');
          if (w < 10 || h < 10) return;

          // Badge geometry belongs to the icon, not a table compartment.
          var isStructuredCard = !nodeG.hasAttribute('data-node-card') &&
            (Boolean(nodeG.querySelector('line')) || nodeG.querySelectorAll('rect:not(.c-mask)').length > 1);
          var id = nodeG.getAttribute('data-node-id') || (x + ',' + y);
          var rand = createRng(hashStr(preset + ':node:' + id + ':' + Math.round(w) + ':' + Math.round(h)));
          var rx = Math.min(cfg.rx, Math.max(4, Math.round(h * 0.22)));
          var strokeColor = (cfg.useInkOutline && kind !== 'security')
            ? 'var(--sketch-ink, var(--text))'
            : 'var(--' + kind + '-stroke)';
          var fillColor = 'var(--' + kind + '-fill)';

          var g = svgEl('g', { 'data-sketch-art': '1', 'pointer-events': 'none' });
          if (cfg.hardShadow && h >= 18) {
            g.appendChild(svgEl('rect', {
              x: x + cfg.hardShadow.dx, y: y + cfg.hardShadow.dy,
              width: w, height: h, rx: rx, ry: rx,
              class: 'sk-shadow'
            }));
          }

          var fx = cfg.offsetFill ? x + cfg.offsetFill.dx : x;
          var fy = cfg.offsetFill ? y + cfg.offsetFill.dy : y;
          var eligibleForHachure = cfg.hachure && !isStructuredCard && h >= 24;

          if (eligibleForHachure) {
            var isPrimaryHachure = Boolean(HACHURE_TONES[kind]);
            var cid = 'sk-clip-' + (++clipSeq);
            var cp = svgEl('clipPath', { id: cid, 'data-sketch-art': '1' });
            cp.appendChild(svgEl('rect', { x: fx, y: fy, width: w, height: h, rx: rx, ry: rx }));
            defs.appendChild(cp);
            g.appendChild(svgEl('rect', {
              x: fx, y: fy, width: w, height: h, rx: rx, ry: rx,
              fill: fillColor,
              class: isPrimaryHachure ? 'sk-fill sk-fill-hachured' : 'sk-fill sk-fill-hachured-extra'
            }));
            var hachureD = hachurePath(fx, fy, w, h, 8.5, rand);
            if (hachureD) {
              g.appendChild(svgEl('path', {
                d: hachureD,
                stroke: 'var(--' + kind + '-stroke)',
                'stroke-width': '1.05',
                'clip-path': 'url(#' + cid + ')',
                class: isPrimaryHachure ? 'sk-hachure' : 'sk-hachure sk-hachure-extra'
              }));
            }
          } else {
            var fillAttrs = {
              x: fx, y: fy, width: w, height: h, rx: rx, ry: rx,
              fill: fillColor,
              class: 'sk-fill'
            };
            if (cfg.offsetFill) fillAttrs.opacity = cfg.offsetFill.opacity;
            if (cfg.softShadow) fillAttrs.filter = 'url(#sk-soft-shadow)';
            g.appendChild(svgEl('rect', fillAttrs));
          }

          g.appendChild(svgEl('path', {
            d: roughRectPath(x, y, w, h, rx, rand, cfg.roughness),
            stroke: strokeColor,
            'stroke-width': h < 22 ? Math.min(1.5, cfg.strokeW) : cfg.strokeW,
            class: 'sk-stroke sk-outline'
          }));
          if (cfg.doublePass && h >= 22) {
            g.appendChild(svgEl('path', {
              d: roughRectPath(x, y, w, h, rx, rand, cfg.roughness * 1.25),
              stroke: strokeColor,
              'stroke-width': (cfg.strokeW * 0.48).toFixed(2),
              opacity: '0.48',
              class: 'sk-stroke'
            }));
          }

          shapeRect.classList.add('sk-hide');
          shapeRect.parentNode.insertBefore(g, shapeRect.nextSibling);
        });

        // 4. Edges — rewrite eligible <path> geometry in-place so focus/reach/route/lens,
        //    Share Cards, change-review styles, and WebM motion signals stay 100% native.
        Array.prototype.forEach.call(svg.querySelectorAll('path'), function (edge, idx) {
          if (edge.closest('[data-sketch-art]') || edge.hasAttribute('data-ambient-flow-overlay')) return;
          if (edge.classList.contains('phase-rule') || edge.classList.contains('c-lane-rule')) return;
          if (edge.getAttribute('stroke-width') === '0.8' && edge.getAttribute('stroke-dasharray') === '3,7') return;
          var isEdge = edge.classList.contains('a-default') || edge.classList.contains('a-emphasis') ||
            edge.classList.contains('a-security') || edge.classList.contains('a-dashed') ||
            edge.classList.contains('tree-edge');
          if (!isEdge) return;
          if (!edge.hasAttribute('data-edge-from') && !edge.closest('[data-edge-from]') && !edge.classList.contains('tree-edge')) return;

          edge.classList.add('sk-edge');
          var isChangeEdge = edge.hasAttribute('data-change') || Boolean(edge.closest('[data-change]'));
          // Scale authored stroke-width proportionally so thinner/thicker links retain
          // their relative hierarchy instead of flattening to one fixed width.
          var origSw = edge.getAttribute('stroke-width');
          if (origSw && !isChangeEdge && !edge.hasAttribute('data-emphasis')) {
            var swNum = parseFloat(origSw);
            if (Number.isFinite(swNum) && swNum > 0) {
              edge.setAttribute('data-sk-orig-sw', origSw);
              edge.setAttribute('stroke-width', (swNum * (cfg.edgeW / 1.4)).toFixed(2));
            }
          }
          // Shared class-hierarchy buses reverse their path and use marker-start;
          // explicit straight routes must preserve their single direct segment.
          // A connector departure port dot is the only marker-start that keeps
          // the hand-drawn pass.
          var startMarker = edge.getAttribute('marker-start');
          if ((startMarker && !/#edge-port-/.test(startMarker)) || edge.getAttribute('data-composition-route') === 'straight') return;
          var pts = extractPathPoints(edge);
          if (!pts) return;

          var rawD = edge.getAttribute('d') || '';
          var rand = createRng(hashStr(preset + ':edge:' + idx + ':' + (edge.getAttribute('data-edge-id') || '')));
          var d1 = organicPolyline(pts, cfg.cornerRadius, rand, cfg.edgeRoughness);
          if (!d1) return;

          edge.setAttribute('data-sk-orig-d', rawD);
          edge.setAttribute('d', d1);

          var computedDash = typeof getComputedStyle === 'function' ? getComputedStyle(edge).strokeDasharray : 'none';
          var isDashedEdge = Boolean(edge.getAttribute('stroke-dasharray')) ||
            (computedDash && computedDash !== 'none') ||
            edge.classList.contains('cl-dashed') ||
            edge.classList.contains('a-security') || edge.classList.contains('a-dashed');
          // A direct line-style override wins over the original semantic
          // class, including on a detached, theme-locked export clone.
          if (edge.style.strokeDasharray) isDashedEdge = edge.style.strokeDasharray !== 'none';
          var isTreeBranch = edge.classList.contains('tree-edge') || edge.hasAttribute('data-tree-ancestors');
          if (cfg.edgeDoublePass && !isChangeEdge && !isDashedEdge && !isTreeBranch) {
            var suffix = edge.classList.contains('a-emphasis') ? 'emphasis' : 'default';
            var d2 = organicPolyline(pts, cfg.cornerRadius, rand, cfg.edgeRoughness * 1.32);
            if (d2) {
              var pass2 = svgEl('path', {
                d: d2,
                'stroke-width': (cfg.edgeW * 0.45).toFixed(2),
                opacity: '0.4',
                class: 'sk-stroke sk-edge-' + suffix,
                'data-sketch-art': '1',
                'data-sketch-edge-pass': '1',
                'pointer-events': 'none'
              });
              edge.parentNode.insertBefore(pass2, edge.nextSibling);
            }
          }
        });

        // Connector junction dots mark where a branch leaves its shared stem.
        // The hand-drawn corners are wider, so re-seat each dot on the stem.
        Array.prototype.forEach.call(svg.querySelectorAll('circle[data-junction-vertex]'), function (dot) {
          var vertex = (dot.getAttribute('data-junction-vertex') || '').split(' ').map(Number);
          var back = (dot.getAttribute('data-junction-back') || '').split(' ').map(Number);
          var limit = Number(dot.getAttribute('data-junction-limit'));
          if (vertex.length !== 2 || back.length !== 2 || !vertex.concat(back).every(Number.isFinite) || !Number.isFinite(limit)) return;
          var r = Math.min(cfg.cornerRadius, limit * 0.42);
          dot.setAttribute('data-sk-orig-cx', dot.getAttribute('cx'));
          dot.setAttribute('data-sk-orig-cy', dot.getAttribute('cy'));
          dot.setAttribute('cx', (vertex[0] - back[0] * r).toFixed(2));
          dot.setAttribute('cy', (vertex[1] - back[1] * r).toFixed(2));
        });

        // Hand-drawn type runs wider than the renderer's measured label, so
        // widen each connector pill to keep its outline clear of the text.
        fitSketchPills(svg);
        if (document.fonts && document.fonts.status !== 'loaded') {
          var rendered = preset + ':' + activeTheme;
          document.fonts.ready.then(function () {
            if (svg.getAttribute('data-sketch-rendered') === rendered) fitSketchPills(svg);
          }).catch(function () {});
        }

        // A hard card shadow would cover the departure dot, so move the dot
        // outward along the departure by the shadow offset.
        if (cfg.hardShadow) {
          Array.prototype.forEach.call(svg.querySelectorAll('marker[data-connector-port]'), function (marker) {
            var refX = Number(marker.getAttribute('refX'));
            if (!Number.isFinite(refX)) return;
            marker.setAttribute('data-sk-orig-refx', marker.getAttribute('refX'));
            marker.setAttribute('refX', String(refX - Math.max(cfg.hardShadow.dx, cfg.hardShadow.dy)));
          });
        }

        svg.setAttribute('data-sketch-rendered', preset + ':' + activeTheme);
      }

      function sync() {
        var svg = document.querySelector('.diagram-container svg');
        if (!svg) return;
        var preset = document.documentElement.getAttribute('data-preset') || 'classic';
        var theme = document.documentElement.getAttribute('data-theme') || 'dark';
        applyToSvg(svg, preset, theme);
      }

      return { tones: TONES.slice(), isHandDrawn: isHandDrawn, applyToSvg: applyToSvg, teardown: teardown, sync: sync };
    })();


    function syncSketchSurface() {
      if (Archify.directEdit) Archify.directEdit.syncSurface();
      else if (Archify.sketchSurface) Archify.sketchSurface.sync();
    }

    /* ============================================================
       Visual style try-on — one topology, eight bundled presets
       (four technical/editorial, four hand-drawn/illustrated).
       The reader's choice is intentionally session-only: it updates the
       live page and canonical SVG together, but never rewrites the source,
       URL, or a later diagram's authored default.
       ============================================================ */
    Archify.preset = (function () {
      var PRESETS = ['classic', 'signal-flow', 'blueprint', 'editorial', 'sketch', 'pastel', 'playbook', 'notebook'];
      var LABELS = {
        classic: viewerText('viewer.preset.classic.short'),
        'signal-flow': viewerText('viewer.preset.flow.short'),
        blueprint: viewerText('viewer.preset.blueprint'),
        editorial: viewerText('viewer.preset.editorial'),
        sketch: viewerText('viewer.preset.sketch'),
        pastel: viewerText('viewer.preset.pastel'),
        playbook: viewerText('viewer.preset.playbook'),
        notebook: viewerText('viewer.preset.notebook')
      };
      var html = document.documentElement;
      var svg = document.querySelector('.diagram-container svg');
      var btn = document.getElementById('btn-preset');
      var label = document.getElementById('preset-label');
      var menu = document.getElementById('preset-menu');
      var options = function () {
        return Array.prototype.slice.call(menu.querySelectorAll('[data-preset-value]'));
      };
      var authored = PRESETS.indexOf(html.getAttribute('data-preset')) >= 0
        ? html.getAttribute('data-preset')
        : 'classic';

      function current() {
        var value = html.getAttribute('data-preset');
        return PRESETS.indexOf(value) >= 0 ? value : authored;
      }
      function nextAfter(preset) {
        return PRESETS[(PRESETS.indexOf(preset) + 1) % PRESETS.length];
      }
      function apply(preset) {
        if (html.getAttribute('data-embed') === 'true') return false;
        if (PRESETS.indexOf(preset) < 0) return false;
        html.setAttribute('data-preset', preset);
        svg.setAttribute('data-preset', preset);
        btn.setAttribute('data-preset-option', preset);
        label.textContent = LABELS[preset];
        btn.setAttribute('aria-label', viewerText('viewer.preset.current', { style: LABELS[preset] }));
        btn.title = viewerText('viewer.preset.choose.title');
        options().forEach(function (option) {
          var selected = option.getAttribute('data-preset-value') === preset;
          option.setAttribute('aria-checked', String(selected));
        });
        syncSketchSurface();
        return true;
      }
      function cycle() { return apply(nextAfter(current())); }

      function isOpen() { return menu.classList.contains('open'); }
      function open(focusLast) {
        if (html.getAttribute('data-embed') === 'true') return false;
        if (Archify.exportMenu && Archify.exportMenu.isOpen()) Archify.exportMenu.close(false);
        menu.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
        var available = options();
        var selected = available.find(function (option) { return option.getAttribute('aria-checked') === 'true'; });
        var target = focusLast ? available[available.length - 1] : (selected || available[0]);
        if (target) target.focus();
        return true;
      }
      function close(focusTrigger) {
        menu.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
        if (focusTrigger) btn.focus();
        return false;
      }

      apply(authored);
      syncSketchSurface();
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (isOpen()) close(false);
        else open(false);
      });
      btn.addEventListener('keydown', function (e) {
        if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          if (!isOpen()) open(e.key === 'ArrowUp');
        }
      });
      document.addEventListener('click', function (e) {
        if (!menu.contains(e.target) && e.target !== btn) close(false);
      });
      menu.addEventListener('click', function (e) {
        var option = e.target.closest('[data-preset-value]');
        if (!option || !menu.contains(option)) return;
        if (apply(option.getAttribute('data-preset-value'))) close(true);
      });
      menu.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { e.preventDefault(); close(true); return; }
        if (e.key === 'Tab') { close(false); return; }
        if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
        var available = options();
        var active = available.indexOf(document.activeElement);
        switch (e.key) {
          case 'ArrowDown':
            e.preventDefault();
            if (available.length) available[(active + 1 + available.length) % available.length].focus();
            break;
          case 'ArrowUp':
            e.preventDefault();
            if (available.length) available[(active - 1 + available.length) % available.length].focus();
            break;
          case 'Home':
            e.preventDefault();
            if (available[0]) available[0].focus();
            break;
          case 'End':
            e.preventDefault();
            if (available.length) available[available.length - 1].focus();
            break;
        }
      });
      return { cycle: cycle, apply: apply, current: current, authored: authored, open: open, close: close, isOpen: isOpen };
    })();

    /* ============================================================
       Theme toggle — persists to localStorage, respects system pref
       ============================================================ */

    Archify.theme = (function () {
      var STORAGE_KEY = 'archify-theme';
      var html = document.documentElement;
      var btn = document.getElementById('btn-theme');
      var label = document.getElementById('theme-label');

      // localStorage can throw (blocked cookies, sandboxed iframes); the whole
      // script element dies on an uncaught error, so guard every access.
      function readStored() {
        try { return localStorage.getItem(STORAGE_KEY); } catch (_) { return null; }
      }
      function writeStored(value) {
        try { localStorage.setItem(STORAGE_KEY, value); } catch (_) {}
      }
      function urlOverride() {
        // URL param wins (useful for deterministic screenshots / share links)
        try {
          var param = new URLSearchParams(window.location.search).get('theme');
          if (param === 'light' || param === 'dark') return param;
        } catch (_) {}
        return null;
      }

      function resolveInitial() {
        var fromUrl = urlOverride();
        if (fromUrl) return fromUrl;
        var saved = readStored();
        if (saved === 'light' || saved === 'dark') return saved;
        return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
      }

      function apply(theme) {
        html.setAttribute('data-theme', theme);
        label.textContent = viewerText(theme === 'dark' ? 'viewer.theme.dark' : 'viewer.theme.light');
        btn.setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false');
        syncSketchSurface();
      }

      function toggle() {
        var next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        apply(next);
        writeStored(next);
      }

      apply(resolveInitial());
      btn.addEventListener('click', toggle);

      // Follow live OS theme changes while the user has no explicit preference.
      try {
        var media = window.matchMedia('(prefers-color-scheme: light)');
        var onChange = function (e) {
          var saved = readStored();
          if (urlOverride() || saved === 'light' || saved === 'dark') return;
          apply(e.matches ? 'light' : 'dark');
        };
        if (media.addEventListener) media.addEventListener('change', onChange);
        else if (media.addListener) media.addListener(onChange);
      } catch (_) {}

      return { toggle: toggle };
    })();

    /* ============================================================
       Export — Share Card / PNG / JPEG / WebP / SVG / Excalidraw / WebM and clipboard

       Raster exports are always rendered at 4x source resolution for
       maximum sharpness. The trick: we set the serialized SVG's
       `width`/`height` to viewBox * 4 so the browser rasterizes the
       vectors at that resolution natively. drawImage then draws at
       the image's natural size (no upscaling = no blur).

       JPEG/WebP paint the current theme's background explicitly since
       those formats have no alpha channel.
       ============================================================ */
    (function () {
      var RASTER_SCALE = 4;
      var MOTION_DURATION = 6000;
      var MOTION_FPS = 30;
      var SHARE_CARD_WIDTH = 1200;
      var SHARE_CARD_HEIGHT = 630;
      var SHARE_CARD_PADDING = 40;
      var SHARE_CARD_HEADER = 124;

      function exportError(key, values) {
        var error = new Error(viewerText(key, values));
        error.archifyViewerMessage = true;
        return error;
      }

      function exportMessage(error) {
        return error && error.archifyViewerMessage
          ? error.message
          : viewerText('viewer.export.unknown');
      }

      function diagramFilename() {
        // Prefer the authored heading: the document title may carry a
        // locale-specific page decoration ("Diagram", "Diagrama", ...).
        // Without a heading, keep the complete document title; suffix-like
        // words in either source are authored text and are not stripped.
        var heading = document.querySelector('.header h1');
        var title = (heading && heading.textContent || '').trim() ||
          (document.title || '').trim();
        // A mark is kept only while attached to a letter or number base;
        // a detached mark (the variation selector after an emoji, say)
        // would otherwise survive as an invisible filename.
        var name = title.replace(/([\p{L}\p{N}])(\p{M}+)|\p{M}+/gu, '$1$2')
                        .replace(/[^\p{L}\p{M}\p{N}_\-]+/gu, '-')
                        .toLowerCase()
                        .replace(/^-+|-+$/g, '');
        return name || 'diagram';
      }

      function currentBg() {
        return getComputedStyle(document.body).backgroundColor || '#ffffff';
      }

      function cleanExportClone(clone) {
        Array.prototype.forEach.call(clone.querySelectorAll('a[data-archify-authored-href]'), function (anchor) {
          anchor.setAttribute('href', anchor.getAttribute('data-archify-authored-href'));
          anchor.removeAttribute('data-archify-authored-href');
        });
        Array.prototype.forEach.call(clone.querySelectorAll('[data-ambient-flow-overlay], [data-edit-overlay]'), function (el) {
          el.remove();
        });
        // Route interaction rewrites CSS declarations through CSSOM. Normalize
        // authored motion delays on the clone so exported bytes do not depend
        // on whether the reader traced a route before downloading.
        Array.prototype.forEach.call(clone.querySelectorAll('[data-animate]'), function (el) {
          var step = el.style.getPropertyValue('--step');
          if (step) el.setAttribute('style', el.style.cssText);
        });
        // View transforms and neighborhood focus are HTML exploration state,
        // never part of a downloaded full-diagram artifact.
        clone.style.removeProperty('transform');
        clone.style.removeProperty('clip-path');
        clone.removeAttribute('data-view-scale');
        clone.removeAttribute('data-focus-active');
        clone.removeAttribute('data-reach-active');
        clone.removeAttribute('data-lens-active');
        clone.removeAttribute('data-lens-flow-count');
        clone.removeAttribute('data-lens-flow-density');
        clone.removeAttribute('data-legend-preview-active');
        clone.removeAttribute('data-relationship-preview-active');
        clone.removeAttribute('data-relationship-direct-active');
        clone.removeAttribute('data-relationship-pin-active');
        clone.removeAttribute('data-intent-trace-active');
        clone.removeAttribute('data-route-picking');
        clone.removeAttribute('data-route-active');
        clone.removeAttribute('data-route-journey');
        clone.removeAttribute('data-share-route');
        clone.removeAttribute('data-share-reach');
        Array.prototype.forEach.call(clone.querySelectorAll('[data-reader-legend-corner]'), function (el) {
          el.removeAttribute('data-reader-legend-corner');
          el.style.removeProperty('--archify-reader-legend-transform');
        });
        Array.prototype.forEach.call(clone.querySelectorAll('[data-intent-trace-overlay]'), function (el) {
          el.remove();
        });
        Array.prototype.forEach.call(clone.querySelectorAll('[data-route-probe-overlay]'), function (el) {
          el.remove();
        });
        Array.prototype.forEach.call(clone.querySelectorAll('[data-route-journey-overlay]'), function (el) {
          el.remove();
        });
        Array.prototype.forEach.call(clone.querySelectorAll('[data-semantic-lens-overlay]'), function (el) {
          el.remove();
        });
        Array.prototype.forEach.call(clone.querySelectorAll('[data-legend-bridge-runtime]'), function (el) {
          el.remove();
        });
        Array.prototype.forEach.call(clone.querySelectorAll('[data-legend-kind]'), function (el) {
          el.removeAttribute('data-legend-kind');
          el.removeAttribute('data-legend-label');
          el.removeAttribute('data-legend-count');
          el.removeAttribute('data-legend-zero');
          el.removeAttribute('data-legend-selected');
          el.removeAttribute('role');
          el.removeAttribute('tabindex');
          el.removeAttribute('aria-label');
          el.removeAttribute('aria-pressed');
          el.removeAttribute('aria-haspopup');
          el.removeAttribute('aria-controls');
          el.removeAttribute('aria-expanded');
        });
        Array.prototype.forEach.call(clone.querySelectorAll('[data-legend-bridge]'), function (el) {
          el.removeAttribute('data-legend-bridge');
          el.removeAttribute('role');
          el.removeAttribute('aria-label');
        });
        Array.prototype.forEach.call(clone.querySelectorAll('[data-relationship-pulse-overlay]'), function (el) {
          el.remove();
        });
        Array.prototype.forEach.call(clone.querySelectorAll('[data-relationship-hit-overlay]'), function (el) {
          el.remove();
        });
        Array.prototype.forEach.call(clone.querySelectorAll('[data-source-evidence-beacon]'), function (el) {
          el.remove();
        });
        Array.prototype.forEach.call(clone.querySelectorAll('[data-source-evidence-count]'), function (el) {
          var originalLabel = el.getAttribute('data-source-evidence-original-label');
          if (originalLabel == null) el.removeAttribute('aria-label');
          else el.setAttribute('aria-label', originalLabel);
          el.removeAttribute('data-source-evidence-count');
          el.removeAttribute('data-source-evidence-original-label');
        });
        Array.prototype.forEach.call(clone.querySelectorAll('[data-focus-match], [data-focus-selected]'), function (el) {
          el.removeAttribute('data-focus-match');
          el.removeAttribute('data-focus-selected');
        });
        Array.prototype.forEach.call(clone.querySelectorAll('[data-reach-match], [data-reach-origin], [data-reach-depth]'), function (el) {
          el.removeAttribute('data-reach-match');
          el.removeAttribute('data-reach-origin');
          el.removeAttribute('data-reach-depth');
        });
        Array.prototype.forEach.call(clone.querySelectorAll('[data-lens-match], [data-lens-selected], [data-lens-peer]'), function (el) {
          el.removeAttribute('data-lens-match');
          el.removeAttribute('data-lens-selected');
          el.removeAttribute('data-lens-peer');
        });
        Array.prototype.forEach.call(clone.querySelectorAll('[data-legend-preview-match], [data-legend-preview-selected], [data-legend-preview-peer]'), function (el) {
          el.removeAttribute('data-legend-preview-match');
          el.removeAttribute('data-legend-preview-selected');
          el.removeAttribute('data-legend-preview-peer');
        });
        Array.prototype.forEach.call(clone.querySelectorAll('[data-relationship-preview], [data-relationship-preview-node], [data-relationship-preview-source], [data-relationship-preview-target]'), function (el) {
          el.removeAttribute('data-relationship-preview');
          el.removeAttribute('data-relationship-preview-node');
          el.removeAttribute('data-relationship-preview-source');
          el.removeAttribute('data-relationship-preview-target');
        });
        Array.prototype.forEach.call(clone.querySelectorAll('[data-intent-trace-match], [data-intent-trace-selected]'), function (el) {
          el.removeAttribute('data-intent-trace-match');
          el.removeAttribute('data-intent-trace-selected');
        });
        Array.prototype.forEach.call(clone.querySelectorAll('[data-route-match], [data-route-start], [data-route-end], [data-route-step], [data-route-candidate], [data-route-journey-state], [data-route-journey-current]'), function (el) {
          el.removeAttribute('data-route-match');
          el.removeAttribute('data-route-start');
          el.removeAttribute('data-route-end');
          el.removeAttribute('data-route-step');
          el.removeAttribute('data-route-candidate');
          el.removeAttribute('data-route-journey-state');
          el.removeAttribute('data-route-journey-current');
          el.style.removeProperty('--route-step');
        });
        Array.prototype.forEach.call(clone.querySelectorAll('[data-share-route-match], [data-share-route-step], [data-share-route-start], [data-share-route-end], [data-share-route-middle]'), function (el) {
          el.removeAttribute('data-share-route-match');
          el.removeAttribute('data-share-route-step');
          el.removeAttribute('data-share-route-start');
          el.removeAttribute('data-share-route-end');
          el.removeAttribute('data-share-route-middle');
        });
        Array.prototype.forEach.call(clone.querySelectorAll('[data-share-reach-match], [data-share-reach-origin], [data-share-reach-depth]'), function (el) {
          el.removeAttribute('data-share-reach-match');
          el.removeAttribute('data-share-reach-origin');
          el.removeAttribute('data-share-reach-depth');
        });
        Array.prototype.forEach.call(clone.querySelectorAll('[data-detail], [data-detail-anchor]'), function (el) {
          el.removeAttribute('data-detail');
          el.removeAttribute('data-detail-anchor');
        });
        Array.prototype.forEach.call(clone.querySelectorAll('[data-node-id][aria-pressed]'), function (el) {
          el.setAttribute('aria-pressed', 'false');
        });
        // A downloaded tree is always the complete hierarchy: collapsing is a
        // reading aid, never a silent change to what the artifact contains.
        clone.removeAttribute('data-tree-any-collapsed');
        Array.prototype.forEach.call(clone.querySelectorAll('[data-tree-hidden], [data-tree-collapsed]'), function (el) {
          el.removeAttribute('data-tree-hidden');
          el.removeAttribute('data-tree-collapsed');
        });
        Array.prototype.forEach.call(clone.querySelectorAll('[data-tree-toggle]'), function (el) {
          el.setAttribute('aria-expanded', 'true');
          el.setAttribute('aria-label', el.getAttribute('data-tree-label-collapse') || '');
        });
        return !clone.hasAttribute('data-view-scale') &&
          !clone.hasAttribute('data-focus-active') &&
          !clone.hasAttribute('data-reach-active') &&
          !clone.hasAttribute('data-lens-active') &&
          !clone.hasAttribute('data-lens-flow-count') &&
          !clone.hasAttribute('data-lens-flow-density') &&
          !clone.hasAttribute('data-legend-preview-active') &&
          !clone.hasAttribute('data-relationship-preview-active') &&
          !clone.hasAttribute('data-relationship-direct-active') &&
          !clone.hasAttribute('data-intent-trace-active') &&
          !clone.hasAttribute('data-route-picking') &&
          !clone.hasAttribute('data-route-active') &&
          !clone.hasAttribute('data-route-journey') &&
          !clone.hasAttribute('data-share-route') &&
          !clone.hasAttribute('data-share-reach') &&
          !clone.hasAttribute('data-tree-any-collapsed') &&
          !clone.style.getPropertyValue('transform') &&
          !clone.style.getPropertyValue('clip-path') &&
          clone.querySelectorAll('[data-ambient-flow-overlay], [data-reader-legend-corner], [data-focus-match], [data-focus-selected], [data-reach-match], [data-reach-origin], [data-reach-depth], [data-semantic-lens-overlay], [data-lens-match], [data-lens-selected], [data-lens-peer], [data-legend-bridge], [data-legend-kind], [data-legend-bridge-runtime], [data-legend-count], [data-legend-zero], [data-legend-selected], [data-legend-preview-match], [data-legend-preview-selected], [data-legend-preview-peer], [data-relationship-hit-overlay], [data-relationship-pulse-overlay], [data-relationship-preview], [data-relationship-preview-node], [data-relationship-preview-source], [data-relationship-preview-target], [data-intent-trace-overlay], [data-intent-trace-match], [data-intent-trace-selected], [data-route-probe-overlay], [data-route-journey-overlay], [data-route-match], [data-route-start], [data-route-end], [data-route-step], [data-route-candidate], [data-route-journey-state], [data-route-journey-current], [data-share-route-match], [data-share-route-step], [data-share-route-start], [data-share-route-end], [data-share-route-middle], [data-share-reach-match], [data-share-reach-origin], [data-share-reach-depth], [data-source-evidence-beacon], [data-source-evidence-count], [data-source-evidence-original-label], [data-detail], [data-detail-anchor], [data-tree-hidden], [data-tree-collapsed]').length === 0;
      }


      /**
       * Serialize the main SVG into a standalone document.
       *
       * Two modes:
       * - Default (opts.autoTheme=false) — locks the serialized SVG to the
       *   viewer's current theme. Used by the raster pipeline
       *   (PNG/JPEG/WebP/clipboard) because canvas rasterization needs
       *   deterministic colors; a raster cannot react to
       *   prefers-color-scheme after encoding.
       * - theme=auto — emits BOTH dark and light variable sets plus a
       *   `@media (prefers-color-scheme)` rule so the resulting SVG
       *   self-themes when embedded in GitHub READMEs or other hosts that
       *   expose a color scheme. Used for the default "Download SVG".
       * - theme=light|dark — locks the standalone SVG to the requested
       *   theme, independently of its source Viewer and host OS themes.
       */
      function applyRouteSnapshot(clone, snapshot) {
        if (!snapshot || !Array.isArray(snapshot.nodeIds) || !Array.isArray(snapshot.edges) ||
            snapshot.nodeIds.length < 2 || snapshot.edges.length !== snapshot.nodeIds.length - 1 ||
            snapshot.hops !== snapshot.edges.length ||
            !snapshot.source || !snapshot.target ||
            snapshot.source.id !== snapshot.nodeIds[0] ||
            snapshot.target.id !== snapshot.nodeIds[snapshot.nodeIds.length - 1]) return false;

        clone.removeAttribute('data-animation');
        Array.prototype.forEach.call(clone.querySelectorAll('[data-animate]'), function (element) {
          element.removeAttribute('data-animate');
          element.style.removeProperty('--step');
        });

        var cloneNodes = Array.prototype.slice.call(clone.querySelectorAll('[data-node-id]'));
        var cloneEdges = Array.prototype.slice.call(clone.querySelectorAll('[data-edge-key]'));
        var nodeIds = Object.create(null);
        var edgeKeys = Object.create(null);
        var nodeMatches = [];
        var edgeMatches = [];

        for (var nodeIndex = 0; nodeIndex < snapshot.nodeIds.length; nodeIndex++) {
          var nodeId = snapshot.nodeIds[nodeIndex];
          if (typeof nodeId !== 'string' || !nodeId || nodeIds[nodeId]) return false;
          var matchedNodes = cloneNodes.filter(function (candidate) {
            return candidate.getAttribute('data-node-id') === nodeId;
          });
          if (matchedNodes.length !== 1) return false;
          nodeIds[nodeId] = true;
          nodeMatches.push(matchedNodes);
        }

        for (var edgeIndex = 0; edgeIndex < snapshot.edges.length; edgeIndex++) {
          var edge = snapshot.edges[edgeIndex];
          var fromId = snapshot.nodeIds[edgeIndex];
          var toId = snapshot.nodeIds[edgeIndex + 1];
          if (!edge || typeof edge.key !== 'string' || !edge.key || edgeKeys[edge.key] ||
              edge.from !== fromId || edge.to !== toId) return false;
          var matchedEdges = cloneEdges.filter(function (candidate) {
            return candidate.getAttribute('data-edge-key') === edge.key;
          });
          var drawableMatches = matchedEdges.filter(hasDrawableGeometry);
          if (!matchedEdges.length || drawableMatches.length !== 1 || !matchedEdges.every(function (candidate) {
            return candidate.getAttribute('data-edge-from') === edge.from &&
              candidate.getAttribute('data-edge-to') === edge.to &&
              (candidate.getAttribute('data-edge-id') || '') === (edge.id || '');
          })) return false;
          edgeKeys[edge.key] = true;
          edgeMatches.push(matchedEdges);
        }

        clone.setAttribute('data-share-route', '');
        nodeMatches.forEach(function (matches, step) {
          matches.forEach(function (element) {
            element.setAttribute('data-share-route-match', '');
            element.setAttribute('data-share-route-step', String(step));
            if (step === 0) element.setAttribute('data-share-route-start', '');
            else if (step === snapshot.nodeIds.length - 1) element.setAttribute('data-share-route-end', '');
            else element.setAttribute('data-share-route-middle', '');
          });
        });
        edgeMatches.forEach(function (matches, step) {
          matches.forEach(function (element) {
            element.setAttribute('data-share-route-match', '');
            element.setAttribute('data-share-route-step', String(step));
          });
        });

        return clone.hasAttribute('data-share-route') &&
          !clone.hasAttribute('data-animation') &&
          !clone.hasAttribute('data-route-active') &&
          !clone.hasAttribute('data-route-journey') &&
          clone.querySelectorAll('[data-animate], [data-route-match], [data-route-step], [data-route-start], [data-route-end], [data-route-journey-state], [data-route-journey-current], [data-route-journey-overlay]').length === 0 &&
          clone.querySelectorAll('[data-share-route-match]').length ===
            nodeMatches.reduce(function (count, matches) { return count + matches.length; }, 0) +
            edgeMatches.reduce(function (count, matches) { return count + matches.length; }, 0);
      }

      function applyReachSnapshot(clone, snapshot) {
        if (!snapshot || (snapshot.direction !== 'upstream' && snapshot.direction !== 'downstream') ||
            !snapshot.origin || typeof snapshot.origin.id !== 'string' || !snapshot.origin.id ||
            typeof snapshot.origin.label !== 'string' || !snapshot.origin.label.trim() ||
            !Array.isArray(snapshot.nodeIds) || snapshot.nodeIds.length < 2 ||
            !Array.isArray(snapshot.edges) || !snapshot.edges.length ||
            !snapshot.depths || typeof snapshot.depths !== 'object' ||
            !Number.isInteger(snapshot.maxDepth) || snapshot.maxDepth < 1 ||
            snapshot.nodeIds[0] !== snapshot.origin.id) return false;

        clone.removeAttribute('data-animation');
        Array.prototype.forEach.call(clone.querySelectorAll('[data-animate]'), function (element) {
          element.removeAttribute('data-animate');
          element.style.removeProperty('--step');
        });

        var cloneNodes = Array.prototype.slice.call(clone.querySelectorAll('[data-node-id]'));
        var cloneEdges = Array.prototype.slice.call(clone.querySelectorAll('[data-edge-key]'));
        var nodeIds = Object.create(null);
        var edgeKeys = Object.create(null);
        var nodeMatches = [];
        var edgeMatches = [];
        var measuredMaxDepth = 0;

        for (var nodeIndex = 0; nodeIndex < snapshot.nodeIds.length; nodeIndex++) {
          var nodeId = snapshot.nodeIds[nodeIndex];
          var depth = snapshot.depths[nodeId];
          if (typeof nodeId !== 'string' || !nodeId || nodeIds[nodeId] ||
              !Number.isInteger(depth) || depth < 0 || depth > snapshot.maxDepth ||
              (nodeId === snapshot.origin.id ? depth !== 0 : depth < 1)) return false;
          var matchedNodes = cloneNodes.filter(function (candidate) {
            return candidate.getAttribute('data-node-id') === nodeId;
          });
          if (matchedNodes.length !== 1) return false;
          nodeIds[nodeId] = true;
          measuredMaxDepth = Math.max(measuredMaxDepth, depth);
          nodeMatches.push({ elements: matchedNodes, id: nodeId, depth: depth });
        }
        if (measuredMaxDepth !== snapshot.maxDepth) return false;

        for (var edgeIndex = 0; edgeIndex < snapshot.edges.length; edgeIndex++) {
          var edge = snapshot.edges[edgeIndex];
          if (!edge || typeof edge.key !== 'string' || !edge.key || edgeKeys[edge.key] ||
              !nodeIds[edge.from] || !nodeIds[edge.to] ||
              !Number.isInteger(edge.depth) || edge.depth < 1 || edge.depth > snapshot.maxDepth ||
              edge.depth !== Math.max(snapshot.depths[edge.from], snapshot.depths[edge.to])) return false;
          var matchedEdges = cloneEdges.filter(function (candidate) {
            return candidate.getAttribute('data-edge-key') === edge.key;
          });
          var drawableMatches = matchedEdges.filter(hasDrawableGeometry);
          if (!matchedEdges.length || drawableMatches.length !== 1 || !matchedEdges.every(function (candidate) {
            return candidate.getAttribute('data-edge-from') === edge.from &&
              candidate.getAttribute('data-edge-to') === edge.to &&
              (candidate.getAttribute('data-edge-id') || '') === (edge.id || '');
          })) return false;
          edgeKeys[edge.key] = true;
          edgeMatches.push({ elements: matchedEdges, depth: edge.depth });
        }

        clone.setAttribute('data-share-reach', snapshot.direction);
        nodeMatches.forEach(function (match) {
          match.elements.forEach(function (element) {
            element.setAttribute('data-share-reach-match', '');
            element.setAttribute('data-share-reach-depth', String(match.depth));
            if (match.id === snapshot.origin.id) element.setAttribute('data-share-reach-origin', '');
          });
        });
        edgeMatches.forEach(function (match) {
          match.elements.forEach(function (element) {
            element.setAttribute('data-share-reach-match', '');
            element.setAttribute('data-share-reach-depth', String(match.depth));
          });
        });

        return clone.getAttribute('data-share-reach') === snapshot.direction &&
          !clone.hasAttribute('data-animation') &&
          !clone.hasAttribute('data-reach-active') &&
          clone.querySelectorAll('[data-animate], [data-reach-match], [data-reach-origin], [data-reach-depth]').length === 0 &&
          clone.querySelectorAll('[data-share-reach-origin]').length === 1 &&
          clone.querySelectorAll('[data-share-reach-match]').length ===
            nodeMatches.reduce(function (count, match) { return count + match.elements.length; }, 0) +
            edgeMatches.reduce(function (count, match) { return count + match.elements.length; }, 0);
      }

      // Only the export grows. Keep the reader's viewBox and all diagram
      // coordinates intact, including the origin of auto-cropped diagrams.
      function exportBounds(svg, clone) {
        var vb = svg.viewBox.baseVal;
        var seen = new Set();
        var y = vb.y + vb.height;
        var width = Math.max(vb.width, 320);
        var measure;
        svg.querySelectorAll('[data-node-id][data-node-detail],[data-edge-key][data-edge-detail]').forEach(function (item) {
          var node = item.hasAttribute('data-node-id');
          var prefix = node ? 'data-node-' : 'data-edge-';
          var key = item.getAttribute(prefix + (node ? 'id' : 'key'));
          if (seen.has(prefix + key)) return;
          seen.add(prefix + key);
          if (!measure) {
            measure = document.createElement('canvas').getContext('2d');
            measure.font = '13px ' + getComputedStyle(svg).fontFamily;
          }
          var identity = node ? key : (item.getAttribute('data-edge-id') || '#' + (Number(key) + 1)) +
            ' · ' + item.getAttribute('data-edge-from') + ' → ' + item.getAttribute('data-edge-to');
          var claim = [identity, item.getAttribute(prefix + 'label'), item.getAttribute(prefix + 'detail')].filter(Boolean).join(' — ');
          y += 8;
          function addLine(line) {
            y += 19;
            if (!clone) return;
            var text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            text.setAttribute('x', vb.x + 16);
            text.setAttribute('y', y);
            text.style.cssText = 'white-space:pre;font-size:13px;fill:var(--text)';
            text.textContent = line;
            clone.appendChild(text);
          }
          (seen.size + '. ' + claim).split(/\r?\n/).forEach(function (paragraph) {
            var line = '';
            Array.from(paragraph).forEach(function (glyph) {
              if (line && measure.measureText(line + glyph).width > width - 40) {
                addLine(line);
                line = '';
              }
              line += glyph;
            });
            addLine(line);
          });
        });
        if (!seen.size) return vb;
        var height = y + 16 - vb.y;
        if (clone) clone.setAttribute('viewBox', [vb.x, vb.y, width, height].join(' '));
        return { x: vb.x, y: vb.y, width: width, height: height };
      }

      function serializeSvg(scale, opts) {
        // scale: multiplier (integer unless the figure is oversized) for intrinsic SVG pixel dimensions used by
        // the raster path. Defaults to 1 (natural size) for SVG download.
        scale = scale || 1;
        opts = opts || {};
        var requestedTheme = opts.theme || (opts.autoTheme === true ? 'auto' : null);
        if (requestedTheme && requestedTheme !== 'auto' && requestedTheme !== 'light' && requestedTheme !== 'dark') {
          throw new Error('Unsupported SVG theme: ' + requestedTheme);
        }
        var autoTheme = requestedTheme === 'auto';
        var svg = document.querySelector('.diagram-container svg');
        var clone = svg.cloneNode(true);
        var softwareNotices = document.getElementById('archify-software-notices');
        if (softwareNotices) {
          var softwareMetadata = document.createElementNS('http://www.w3.org/2000/svg', 'metadata');
          softwareMetadata.setAttribute('id', 'archify-software-notices');
          softwareMetadata.textContent = JSON.parse(softwareNotices.textContent);
          clone.insertBefore(softwareMetadata, clone.firstChild);
        }

        var canonicalStateClean = cleanExportClone(clone);

        var vb = exportBounds(svg, clone);
        var finiteSvgDimensions = Number.isFinite(vb.x) && Number.isFinite(vb.y) &&
          Number.isFinite(vb.width) && Number.isFinite(vb.height) && vb.width > 0 && vb.height > 0;
        var routeStateClean = opts.routeSnapshot
          ? canonicalStateClean && finiteSvgDimensions && applyRouteSnapshot(clone, opts.routeSnapshot)
          : null;
        var reachStateClean = opts.reachSnapshot
          ? canonicalStateClean && finiteSvgDimensions && !opts.routeSnapshot && applyReachSnapshot(clone, opts.reachSnapshot)
          : null;
        // Scale width/height so the browser rasterizes the vectors at target
        // resolution directly. viewBox stays unchanged so coordinates don't
        // shift. This is the key to sharp rasters — do NOT scale later via
        // canvas upscaling.
        clone.setAttribute('width', vb.width * scale);
        clone.setAttribute('height', vb.height * scale);
        // Keep copied Viewer layout rules from overriding the export's size.
        clone.style.width = vb.width * scale + 'px';
        clone.style.height = vb.height * scale + 'px';
        clone.style.minWidth = '0';
        clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');

        // Only the SVG-relevant rules: semantic classes, markers, and the
        // theme variable blocks. Toolbar/cards/print CSS can never apply
        // inside a standalone SVG and would only bloat the export.
        var hostStyle = (function () {
          var out = [];
          Array.prototype.forEach.call(document.styleSheets, function (sheet) {
            var rules;
            try { rules = sheet.cssRules; } catch (_) { return; } // cross-origin
            if (!rules) return;
            Array.prototype.forEach.call(rules, function (rule) {
              if (rule.type === 7 && /^archify-/.test(rule.name || '')) {
                out.push(rule.cssText);
                return;
              }
              if (rule.type !== 1) return; // plain style rules only
              var sel = rule.selectorText || '';
              if (/(^|,)\s*(svg|:root|\[data-theme|\[data-preset|\.c-|\.t-|\.a-|\.m-|\.sk-)/.test(sel)) {
                out.push(rule.cssText);
              } else if (opts.figure && sel.indexOf('.diagram-container > svg') !== -1) {
                // Figures look like the Viewer canvas: keep its preset/theme paint
                // (quiet grid, lifted nodes) by rescoping matching rules to svg.
                var scoped = sel.split(',').map(function (part) {
                  var at = part.indexOf('.diagram-container > svg');
                  if (at === -1) return null;
                  var prefix = part.slice(0, at).trim();
                  try { if (prefix && !document.documentElement.matches(prefix)) return null; } catch (_) { return null; }
                  return 'svg' + part.slice(at + '.diagram-container > svg'.length);
                }).filter(Boolean);
                if (scoped.length) out.push(scoped.join(', ') + ' { ' + rule.style.cssText + ' }');
              }
            });
          });
          return out.join('\n');
        })();

        // Derive the variable list from the stylesheet so newly added theme
        // variables can never be missed by the export pipeline again
        // (--lane-fill/--lane-stroke once were).
        var varNames = (function () {
          var seen = {};
          var names = [];
          (hostStyle.match(/--[a-zA-Z0-9-]+(?=\s*:)/g) || []).forEach(function (n) {
            if (!seen[n]) { seen[n] = true; names.push(n); }
          });
          return names;
        })();

        // Resolve the full variable set for a given data-theme via an
        // off-DOM probe, independent of what the viewer is currently set to.
        function resolveVars(themeAttr) {
          var probe = document.createElement('div');
          probe.setAttribute('data-theme', themeAttr);
          probe.setAttribute('data-preset', document.documentElement.getAttribute('data-preset') || 'classic');
          probe.style.cssText = 'position:absolute;width:0;height:0;visibility:hidden;';
          document.body.appendChild(probe);
          try {
            var c = getComputedStyle(probe);
            return {
              background: c.getPropertyValue('--bg').trim(),
              vars: varNames.map(function (n) {
                return n + ': ' + c.getPropertyValue(n).trim() + ';';
              }).join(' ')
            };
          } finally {
            document.body.removeChild(probe);
          }
        }

        // Keep the same font bytes, character coverage, and attribution in
        // standalone SVGs and the SVG images used by every raster export.
        var fontCss = document.getElementById('archify-fonts').textContent;

        var style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
        var bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        // Cover the real viewBox: auto-cropped canvases start below y=0, and a
        // 100% rect anchored at the origin left an unpainted band at the bottom.
        bgRect.setAttribute('x', vb.x);
        bgRect.setAttribute('y', vb.y);
        bgRect.setAttribute('width', vb.width);
        bgRect.setAttribute('height', vb.height);

        if (autoTheme) {
          // Dual-theme SVG. Dark is the default (so hosts without
          // prefers-color-scheme still render), light swaps in via media
          // query, and svg[data-theme="..."] still lets downstream
          // consumers force a specific theme.
          var darkTheme = resolveVars('dark');
          var lightTheme = resolveVars('light');

          style.textContent =
            fontCss + "\n" +
            "svg { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, 'DejaVu Sans Mono', 'Liberation Mono', 'Noto Sans Mono CJK SC', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', monospace; }\n" +
            hostStyle + "\n" +
            ":root, svg { " + darkTheme.vars + " }\n" +
            "@media (prefers-color-scheme: light) { :root, svg { " + lightTheme.vars + " } }\n" +
            "svg[data-theme=\"light\"] { " + lightTheme.vars + " }\n" +
            "svg[data-theme=\"dark\"] { " + darkTheme.vars + " }\n" +
            "rect.c-bg-rect { fill: var(--bg); }\n";

          // Don't lock the serialized SVG to the viewer's current theme.
          clone.removeAttribute('data-theme');
          // Background follows the CSS variable, not a fixed color, so it
          // swaps with the media query.
          bgRect.setAttribute('class', 'c-bg-rect');
        } else {
          // Raster exports keep the viewer's current theme. Explicit SVG
          // exports instead select their own stable light/dark source.
          var lockedTheme = requestedTheme || document.documentElement.getAttribute('data-theme') || 'dark';
          var resolvedTheme = requestedTheme && resolveVars(lockedTheme);
          var computed = getComputedStyle(document.documentElement);
          var vars = resolvedTheme ? resolvedTheme.vars : varNames.map(function (n) {
            return n + ': ' + computed.getPropertyValue(n).trim() + ';';
          }).join(' ');

          // IMPORTANT: inject the resolved variables AFTER hostStyle,
          // otherwise hostStyle's ":root, [data-theme=\"dark\"] { ... }" rule
          // overrides our chosen theme via later-in-cascade equal-specificity.
          // Keep this order.
          style.textContent =
            fontCss + "\n" +
            "svg { font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, 'DejaVu Sans Mono', 'Liberation Mono', 'Noto Sans Mono CJK SC', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', monospace; }\n" +
            hostStyle + "\n" +
            ":root, svg { " + vars + " }\n";

          if (requestedTheme) {
            clone.setAttribute('data-theme', lockedTheme);
            var activePreset = document.documentElement.getAttribute('data-preset') || 'classic';
            if (Archify.sketchSurface && Archify.sketchSurface.isHandDrawn(activePreset)) {
              Archify.sketchSurface.applyToSvg(clone, activePreset, lockedTheme);
            }
          }
          bgRect.setAttribute('fill', (resolvedTheme ? resolvedTheme.background : computed.getPropertyValue('--bg').trim()) || '#ffffff');
        }

        if (opts.routeSnapshot) {
          style.textContent += "\nsvg[data-share-route] [data-node-id], svg[data-share-route] [data-edge-from], svg[data-share-route] [data-graph-role=\"automatic-crossover-underlay\"] { opacity: 0.18; }\n" +
            "svg[data-share-route] [data-share-route-match], svg[data-share-route] [data-graph-role=\"automatic-crossover\"]:has(> [data-share-route-match]) > [data-graph-role=\"automatic-crossover-underlay\"] { opacity: 1; }\n" +
            "svg[data-share-route] [data-share-route-start] > :is(rect, circle, polygon):not(.c-mask), svg[data-share-route] [data-share-route-start] > [data-sketch-art] > path.sk-outline { stroke-width: 3; stroke-dasharray: 5 3; }\n" +
            "svg[data-share-route] [data-share-route-middle] > :is(rect, circle, polygon):not(.c-mask), svg[data-share-route] [data-share-route-middle] > [data-sketch-art] > path.sk-outline { stroke-width: 2.2; }\n" +
            "svg[data-share-route] [data-share-route-end] > :is(rect, circle, polygon):not(.c-mask), svg[data-share-route] [data-share-route-end] > [data-sketch-art] > path.sk-outline { stroke-width: 3.4; stroke-dasharray: 1 0; }\n";
        }
        if (opts.reachSnapshot) {
          style.textContent += "\nsvg[data-share-reach] [data-node-id], svg[data-share-reach] [data-edge-from], svg[data-share-reach] [data-graph-role=\"automatic-crossover-underlay\"] { opacity: 0.14; }\n" +
            "svg[data-share-reach] [data-share-reach-match], svg[data-share-reach] [data-graph-role=\"automatic-crossover\"]:has(> [data-share-reach-match]) > [data-graph-role=\"automatic-crossover-underlay\"] { opacity: 1; }\n" +
            "svg[data-share-reach] [data-edge-from][data-share-reach-match] { stroke-width: 1.55; }\n" +
            "svg[data-share-reach=\"upstream\"] [data-share-reach-origin] > :is(rect, circle, polygon):not(.c-mask), svg[data-share-reach=\"upstream\"] [data-share-reach-origin] > [data-sketch-art] > path.sk-outline { stroke: var(--database-stroke); stroke-width: 3.4; stroke-dasharray: 5 3; }\n" +
            "svg[data-share-reach=\"downstream\"] [data-share-reach-origin] > :is(rect, circle, polygon):not(.c-mask), svg[data-share-reach=\"downstream\"] [data-share-reach-origin] > [data-sketch-art] > path.sk-outline { stroke: var(--backend-stroke); stroke-width: 3.4; stroke-dasharray: 1 0; }\n" +
            "svg[data-preset=\"blueprint\"][data-share-reach] [data-share-reach-origin], svg[data-preset=\"blueprint\"][data-share-reach] [data-edge-from][data-share-reach-match] { filter: none; }\n";
        }

        // Figures draw the diagram on a painted canvas card, like the Viewer.
        if (opts.figure) bgRect.setAttribute('fill', 'none');

        clone.insertBefore(style, clone.firstChild);
        clone.insertBefore(bgRect, style.nextSibling);

        // The XML declaration pins UTF-8: without it, consumers that guess an
        // encoding instead of defaulting to UTF-8 mangle non-ASCII text.
        return {
          svgString: '<?xml version="1.0" encoding="UTF-8"?>\n' +
            new XMLSerializer().serializeToString(clone),
          width: vb.width * scale,
          height: vb.height * scale,
          canonicalStateClean: canonicalStateClean,
          routeStateClean: routeStateClean,
          reachStateClean: reachStateClean
        };
      }

      function download(blob, filename) {
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = filename;
        // Keep the export-owned activation inside its existing control boundary.
        // The synthetic download click must not dismiss the reader selection.
        menu.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      }

      // BEGIN bundled excalidrawScene from archify/renderers/shared/excalidraw-export.mjs
      function excalidrawScene(svg, { preset, style, variable }) {
        const sketch = preset === 'sketch' || style === 'sketch';
        const roughness = sketch || ['pastel', 'playbook', 'notebook'].includes(preset) ? 1 : 0;
        const elements = [];
        const ids = new Set();
        const nodes = [];
        const frames = [];
        const edges = new Map();
        const directions = new Set();
        const captions = [];
        const guides = [];
        const accents = [];
        const sequence = attr(svg, 'data-sequence-column-fit') !== null;

        function attr(el, name) {
          return el?.getAttribute ? el.getAttribute(name) : el?.attrs?.find(a => a.name === name)?.value ?? null;
        }
        function has(el, cls) {
          return (attr(el, 'class') || '').split(/\s+/).includes(cls);
        }
        function children(el) {
          return Array.from(el.childNodes).filter(child => child.tagName);
        }
        function content(el, nested = false) {
          if (!el) return '';
          if (el.nodeName === '#text') return el.nodeValue ?? el.value;
          const value = Array.from(el.childNodes || [], child => {
            const gap = attr(child, 'dy') || attr(child, 'y') ? '\n' : attr(child, 'dx') ? ' ' : '';
            return gap + content(child, true);
          }).join('');
          return nested ? value : value.trim();
        }
        function finite(value) {
          const number = Number(value);
          if (value == null || value === '' || !Number.isFinite(number)) throw new Error('Invalid SVG geometry.');
          return number;
        }
        function box(rect) {
          const x = finite(attr(rect, 'x') ?? 0);
          const y = finite(attr(rect, 'y') ?? 0);
          const width = finite(attr(rect, 'width'));
          const height = finite(attr(rect, 'height'));
          if (width <= 0 || height <= 0) throw new Error('Invalid diagram rectangle.');
          return { x, y, width, height };
        }

        // Only emit literal colors. Eight-digit hex carries the palette's alpha
        // independently of the outline, including translucent lane backgrounds.
        function color(name, fallback = '#1e1e1e') {
          const paint = variable('--' + name)?.trim();
          if (/^#[0-9a-f]{6}(?:[0-9a-f]{2})?$/i.test(paint)) return paint;
          const channels = paint?.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/);
          if (!channels) return fallback;
          const hex = n => Math.round(n).toString(16).padStart(2, '0');
          return '#' + channels.slice(1, 4).map(hex).join('') + (channels[4] ? hex(255 * Number(channels[4])) : '');
        }
        function tone(el, prefix) {
          return (attr(el, 'class') || '').split(/\s+/).find(cls => cls.startsWith(prefix))?.slice(prefix.length);
        }
        function textColor(el) {
          const key = tone(el, 't-');
          if (key === 'muted' || key === 'dim') return color('text-' + key, color('text-muted'));
          if (key?.startsWith('edge-')) return color(key === 'edge-default' ? 'edge-label' : 'arrow-' + key.slice(5));
          return key ? color(key + '-stroke', color('text')) : color('text');
        }
        function hash(id) {
          let value = 2166136261;
          for (let i = 0; i < id.length; i++) value = Math.imul(value ^ id.charCodeAt(i), 16777619);
          return (value & 0x7fffffff) || 1;
        }
        function add(type, id, fields) {
          if (ids.has(id)) throw new Error('Duplicate diagram element: ' + id);
          ids.add(id);
          const element = {
            id, type, angle: 0, strokeColor: color('text'), backgroundColor: 'transparent',
            fillStyle: 'solid', strokeWidth: 1, strokeStyle: 'solid', roughness,
            opacity: 100, groupIds: [], frameId: null, index: null, roundness: null,
            seed: hash(id), version: 1, versionNonce: hash('version-' + id),
            isDeleted: false, boundElements: [], updated: 1, link: null, locked: false,
            ...fields,
          };
          for (const n of [element.x, element.y, element.width, element.height]) finite(n);
          if (element.width < 0 || element.height < 0 || (!element.width && !element.height)) {
            throw new Error('Empty or invalid diagram element: ' + id);
          }
          elements.push(element);
          return element;
        }

        // Deterministic advances avoid a canvas/font-loading dependency in either
        // host. Leave the editor room to remeasure Excalifont and CJK fallbacks.
        function advance(line) {
          let width = 0;
          for (const ch of line) {
            width += /[^\u0000-\u02ff]/.test(ch) ? 1 : /[ilj.,'! |:]/.test(ch) ? 0.32 : /[MW@%]/.test(ch) ? 0.92 : 0.62;
          }
          return width;
        }
        function wrap(line, limit) {
          const lines = [];
          let part = '';
          let width = 0;
          for (const word of line.split(' ')) {
            const next = advance(word);
            if (part && width + advance(' ') + next > limit) {
              lines.push(part);
              part = '';
              width = 0;
            }
            width += (part ? advance(' ') : 0) + next;
            part += (part ? ' ' : '') + word;
          }
          return [...lines, part];
        }
        function longest(lines) {
          return lines.reduce((width, line) => Math.max(width, advance(line)), 1);
        }
        function text(value, x, y, size, strokeColor, align = 'left', container = null) {
          if (!value) return;
          let lines = value.split('\n');
          let units = longest(lines);
          const lineHeight = 1.25;
          let fontSize = size;
          if (container?.type === 'rectangle') {
            const w = Math.max(1, container.width - 12);
            const h = Math.max(1, container.height - 10);
            fontSize = Math.min(size, w / units, h / (lineHeight * lines.length));
            // Wrap long descriptions when a second line buys a larger readable
            // label. Keep the authored line breaks for subsequent text edits.
            for (let candidate = Math.min(10, size); candidate > fontSize + 0.5; candidate -= 0.5) {
              const wrapped = lines.flatMap(line => wrap(line, w / candidate));
              if (wrapped.length * lineHeight * candidate > h) continue;
              const widest = longest(wrapped);
              if (widest * candidate > w) continue;
              units = widest;
              lines = wrapped;
              fontSize = candidate;
              break;
            }
          }
          const width = units * fontSize;
          const height = fontSize * lineHeight * lines.length;
          const id = container ? 'text-' + container.id : 'caption-' + elements.length;
          if (container) container.boundElements.push({ type: 'text', id });
          return add('text', id, {
            groupIds: container?.groupIds ?? [],
            x: x - (align === 'center' ? width / 2 : align === 'right' ? width : 0),
            y: y - (container ? height / 2 : fontSize), width, height,
            strokeColor, fontFamily: 5, fontSize, lineHeight, text: lines.join('\n'), originalText: value,
            textAlign: align, verticalAlign: container ? 'middle' : 'top',
            containerId: container?.id ?? null, autoResize: true,
          });
        }
        function caption(el) {
          const first = children(el)[0];
          const anchor = attr(el, 'text-anchor');
          return text(content(el), finite(attr(el, 'x') ?? attr(first, 'x') ?? 0), finite(attr(el, 'y') ?? attr(first, 'y') ?? 0),
            finite(attr(el, 'font-size') || 12), textColor(el), anchor === 'middle' ? 'center' : anchor === 'end' ? 'right' : 'left');
        }

        function frame(rect, index) {
          const outline = { ...box(rect), strokeStyle: 'dashed', roundness: { type: 3 } };
          if (attr(rect, 'data-lifecycle-frame') !== null) {
            add('rectangle', 'frame-' + index, {
              ...outline, strokeColor: color('arrow'),
              opacity: Math.round(100 * finite(attr(rect, 'stroke-opacity') ?? 1)),
            });
            return;
          }
          const region = has(rect, 'c-region');
          const security = has(rect, 'c-security-group');
          const kind = region ? 'cloud' : security ? 'security' : 'lane';
          const paint = region ? 'sketch-region' : security ? 'sketch-sg' : 'lane';
          const fill = color(paint + '-fill', color(kind + '-fill'));
          const boundary = add('rectangle', 'frame-' + index, {
            ...outline, strokeColor: color(paint + '-stroke', color(kind + '-stroke')),
            backgroundColor: fill.length === 7 ? fill + '30' : fill,
          });
          const title = attr(rect, 'data-composition-frame-label');
          if (title && !captionValues.has(title)) {
            text(title, boundary.x + 10, boundary.y + 16, 11, boundary.strokeColor);
          }
        }

        function paintedRect(rect, id, kind, fillStyle = 'solid') {
          const width = finite(attr(rect, 'stroke-width') || 1);
          return add('rectangle', id, {
            ...box(rect), roundness: { type: 3 }, fillStyle,
            strokeColor: color(kind + '-stroke', color('external-stroke')),
            backgroundColor: color(kind + '-fill', color('external-fill')),
            // Fractional SVG pen widths can leave empty hachures in the editor.
            strokeWidth: fillStyle === 'hachure' ? Math.max(1, Math.round(width)) : width || 1,
          });
        }

        function changeLabel(change, metadata, el) {
          const mark = change === 'added' ? '+' : change === 'modified' ? '~' : change === 'removed' ? '−' : '';
          const value = metadata || content(el);
          // Without metadata the visible SVG label may already include the badge.
          if (!mark || (!metadata && (value === mark || value.startsWith(mark + ' ')))) return value;
          return value ? mark + ' ' + value : mark;
        }

        function node(group) {
          const parts = children(group);
          const rect = parts.find(el => el.tagName === 'rect' && attr(el, 'data-animate') === 'node')
            || parts.find(el => el.tagName === 'rect' && !has(el, 'c-mask') && attr(el, 'data-tree-stack') === null);
          const kind = tone(rect, 'c-') || attr(group, 'data-node-kind') || 'external';
          const id = 'node-' + attr(group, 'data-node-id');
          const card = paintedRect(rect, id, kind, sketch ? 'hachure' : 'solid');
          const detail = attr(group, 'data-node-detail');
          if (detail) card.customData = { detail };
          const labels = parts.filter(el => el.tagName === 'text');
          const heading = labels.find(el => attr(el, 'data-node-label') !== null) || labels[0];
          const label = changeLabel(attr(group, 'data-change'), attr(group, 'data-node-label'), heading);
          const sublabel = attr(group, 'data-node-sublabel') || content(labels.find(el =>
            el !== heading && attr(el, 'data-node-step') === null && (has(el, 't-muted') || !attr(el, 'class'))));
          const size = finite(attr(heading, 'font-size') || 14);
          // A Waterfall bar encodes duration and can be narrower than one glyph.
          // Bind the name in its own column and group it with the unscaled bar
          // and duration. The full timing description stays on the bar.
          if (attr(group, 'data-waterfall-start') !== null && timeAxis && heading) {
            card.groupIds = ['row-' + id];
            card.customData = { ...card.customData, sublabel };
            const row = box(parts.find(el => has(el, 'wf-row')));
            const x = finite(attr(heading, 'x')) - 6;
            const cell = add('rectangle', 'operation-' + id, {
              x, y: row.y, width: finite(attr(timeAxis, 'x1')) - x - 4, height: row.height,
              strokeColor: 'transparent', groupIds: card.groupIds,
            });
            text(label, cell.x + cell.width / 2, cell.y + cell.height / 2, size, color('text'), 'center', cell);
            for (const el of labels) {
              if (el === heading) continue;
              const entry = caption(el);
              if (entry) entry.groupIds = card.groupIds;
            }
            return;
          }
          const time = labels.find(el => has(el, 'tl-time'));
          const tag = attr(group, 'data-node-tag');
          const lines = [time ? content(time) + ' · ' + label : label, sublabel].filter(Boolean);
          if (tag && !lines.includes(tag) && labels.some(el => content(el) === tag)) lines.push(tag);
          // ER fields and Class signatures share a baseline across several text
          // runs. Keep one editable row per baseline inside the bound label.
          for (const section of parts) {
            if (attr(section, 'data-er-row') === null && attr(section, 'data-class-compartment') === null) continue;
            const rows = new Map();
            for (const run of children(section).filter(el => el.tagName === 'text')) {
              const y = attr(run, 'y');
              rows.set(y, [rows.get(y), content(run)].filter(Boolean).join(' '));
            }
            const change = attr(section, 'data-er-row') !== null ? attr(section, 'data-change') : null;
            for (const row of rows.values()) lines.push(changeLabel(change, row));
          }
          // Keep one editable bound label. Decorative SVG badges stay out of the
          // element list, so the label can use the rectangle's whole padded width.
          const left = attr(group, 'data-node-card') !== null && attr(heading, 'text-anchor') === 'start';
          text(lines.join('\n'), card.x + (left ? 6 : card.width / 2), card.y + card.height / 2,
            size, color('text'), left ? 'left' : 'center', card);
        }

        // Archify's composition points are the route before corner rounding and
        // crossover masks. Older paths and Waterfall guides carry only SVG commands.
        function route(path) {
          const encoded = attr(path, 'data-composition-points');
          if (encoded) return encoded.split(';').map(pair => {
            const values = pair.split(',');
            if (values.length !== 2) throw new Error('Invalid SVG route points.');
            return values.map(finite);
          });
          const d = attr(path, 'data-sk-orig-d') || attr(path, 'd') || '';
          const tokens = d.match(/[a-z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) || [];
          const points = [];
          let command, x = 0, y = 0;
          for (let i = 0; i < tokens.length;) {
            if (/^[a-z]$/i.test(tokens[i])) command = tokens[i++];
            if (!command || !/^[MLHVQ]$/i.test(command)) throw new Error('Unsupported diagram path.');
            const relative = command === command.toLowerCase();
            const originX = relative ? x : 0;
            const originY = relative ? y : 0;
            if (/q/i.test(command)) {
              points.push([originX + finite(tokens[i++]), originY + finite(tokens[i++])]);
            }
            if (!/v/i.test(command)) x = originX + finite(tokens[i++]);
            if (!/h/i.test(command)) y = originY + finite(tokens[i++]);
            points.push([x, y]);
          }
          return points;
        }
        function arrowhead(marker) {
          if (!marker || marker === 'none') return null;
          // A connector departure dot is decoration, not an Excalidraw arrowhead.
          if (marker.includes('#edge-port-')) return null;
          if (marker.includes('#cl-triangle')) return 'triangle_outline';
          if (marker.includes('#cl-diamond')) return marker.includes('hollow') ? 'diamond_outline' : 'diamond';
          if (marker.includes('#er-many')) return marker.includes('optional') ? 'cardinality_zero_or_many' : 'cardinality_many';
          if (marker.includes('#er-one')) return marker.includes('optional') ? 'cardinality_zero_or_one' : 'cardinality_one';
          return 'arrow';
        }
        function linear(type, id, coords, fields) {
          if (coords.length < 2) throw new Error('Incomplete diagram route.');
          const [x, y] = coords[0];
          const points = coords.map(([px, py]) => [finite(px - x), finite(py - y)]);
          const span = axis => points.reduce((max, p) => Math.max(max, p[axis]), 0)
            - points.reduce((min, p) => Math.min(min, p[axis]), 0);
          return add(type, id, {
            x, y, width: span(0), height: span(1), points,
            startBinding: null, endBinding: null, startArrowhead: null, endArrowhead: null,
            lastCommittedPoint: null, ...fields,
          });
        }
        function edgePaint(path, group) {
          const key = name => attr(path, name) ?? attr(group, name);
          const variant = tone(path, 'a-') || key('data-edge-variant');
          const dash = key('stroke-dasharray');
          const dashed = (dash && dash !== 'none') || ['security', 'dashed', 'return'].includes(variant)
            || has(path, 'cl-dashed') || key('data-edge-role') === 'return';
          const hue = tone(path, 'tree-hue-');
          const stroke = color('arrow-' + variant, color('arrow'));
          return {
            strokeStyle: dashed ? 'dashed' : 'solid',
            strokeWidth: finite(key('data-sk-orig-sw') || key('stroke-width') || 1.5),
            strokeColor: hue ? color(hue + '-stroke', stroke) : stroke,
          };
        }
        function arrow({ path, group, labels }, index) {
          if (!path) throw new Error('Missing diagram edge path.');
          const key = name => attr(path, name) ?? attr(group, name);
          const id = key('data-edge-id') ? 'edge-' + key('data-edge-id') : 'route-' + (key('data-edge-key') || index);
          const coords = route(path);
          let startArrowhead = arrowhead(key('marker-start'));
          let endArrowhead = arrowhead(key('marker-end'));
          // The Class renderer reverses the painted bus, but leaves the original
          // composition points in logical source-to-target order.
          if (key('data-class-bus') && key('data-composition-points')) [startArrowhead, endArrowhead] = [endArrowhead, startArrowhead];
          if (!startArrowhead && key('marker-end') === null
            && !['cl-relationship', 'wf-guide', 'tree-edge'].some(cls => has(path, cls))) endArrowhead = 'arrow';
          // A smooth spline through right-angle bends can cut through a card.
          // Excalidraw's elbow arrows keep the original orthogonal segments.
          const elbowed = coords.length > 2 && coords.every(([x, y], i) =>
            !i || x === coords[i - 1][0] || y === coords[i - 1][1]);
          const edge = linear('arrow', id, coords, {
            startArrowhead, endArrowhead, roundness: { type: 2 }, elbowed, ...edgePaint(path, group),
          });
          const label = labels[0];
          if (key('data-edge-detail')) edge.customData = { detail: key('data-edge-detail') };
          const lines = [changeLabel(key('data-change'), key('data-edge-label'), label)];
          for (const extra of labels.slice(1)) {
            // The classification moves with the Dataflow label. Use its semantic
            // class because Viewer cleanup removes progressive detail attributes.
            if (!sequence && has(extra, 't-dim')) lines.push(content(extra));
            else captions.push(extra);
          }
          const value = lines.filter(Boolean).join('\n');
          if (value) {
            const size = finite(attr(label, 'font-size') || 11);
            const center = Math.floor(coords.length / 2);
            const mid = axis => (coords[center][axis] + coords[Math.floor((coords.length - 1) / 2)][axis]) / 2;
            const tx = finite(attr(label, 'x') ?? mid(0));
            const ty = attr(label, 'y') === null ? mid(1) : finite(attr(label, 'y')) - size * 0.35;
            const bound = text(value, tx, ty, size, label ? textColor(label) : edge.strokeColor, 'center', edge);
            // Native labels snap to the arrow midpoint. Stagger reciprocal vertical
            // transitions towards their respective sources so the labels stay legible.
            if (!edge.width && edge.height && directions.has(JSON.stringify([key('data-edge-to'), key('data-edge-from')]))) {
              bound.labelPosition = Math.max(0.3, 0.5 - bound.height / edge.height);
              bound.x = edge.x - bound.width / 2;
              bound.y = edge.y + edge.points.at(-1)[1] * bound.labelPosition - bound.height / 2;
            }
          }
        }

        function edgeFor(el) {
          const from = attr(el, 'data-edge-from');
          const to = attr(el, 'data-edge-to');
          if (from && to) directions.add(JSON.stringify([from, to]));
          const index = attr(el, 'data-edge-key');
          const key = index !== null ? 'index-' + index : attr(el, 'data-edge-id') ? 'id-' + attr(el, 'data-edge-id') : el;
          if (!edges.has(key)) edges.set(key, { labels: [] });
          return edges.get(key);
        }
        function accent(el, index) {
          const id = 'accent-' + index;
          if (el.tagName === 'rect') {
            paintedRect(el, id, tone(el, 'c-'));
          } else if (el.tagName === 'path') {
            linear('line', id, route(el), edgePaint(el));
          } else {
            const r = finite(attr(el, 'r'));
            const fill = tone(el, 't-') ? textColor(el) : color('arrow-emphasis');
            add('rectangle', id, {
              x: finite(attr(el, 'cx')) - r, y: finite(attr(el, 'cy')) - r, width: 2 * r, height: 2 * r,
              strokeColor: fill, backgroundColor: fill, roundness: { type: 3 },
            });
          }
        }
        function visit(el, edge) {
          const tag = el.tagName;
          if (['defs', 'style', 'script', 'metadata', 'symbol', 'marker', 'svg'].includes(tag)
            || ['data-sketch-art', 'data-tree-toggle', 'data-tree-expand-all', 'data-ambient-flow-overlay']
              .some(name => attr(el, name) !== null)) return;
          if (tag === 'g' && attr(el, 'data-node-id') !== null) {
            nodes.push(el);
            return;
          }
          if (tag === 'g' && attr(el, 'data-edge-from') !== null) {
            edge = edgeFor(el);
            edge.group = el;
          }
          if (tag === 'g' && attr(el, 'data-legend-semantic-kind') !== null) {
            const swatch = children(el).find(item => item.tagName === 'circle'
              || (item.tagName === 'rect' && tone(item, 'c-')) || (item.tagName === 'path' && tone(item, 'a-')));
            if (swatch) accents.push(swatch);
          }
          if (tag === 'rect' && (attr(el, 'data-lifecycle-frame') !== null
            || ['c-region', 'c-security-group', 'c-lane', 'tl-lane'].some(cls => has(el, cls)))) {
            frames.push(el);
          } else if (sequence && tag === 'rect' && el.parentNode === svg && tone(el, 'c-') && !has(el, 'c-mask')) {
            accents.push(el);
          } else if (tag === 'path' && (edge || attr(el, 'data-edge-from') !== null || attr(el, 'data-composition-edge-from') !== null || has(el, 'tree-edge'))) {
            (edge || edgeFor(el)).path = el;
          } else if (tag === 'text') {
            (edge ? edge.labels : captions).push(el);
          } else if (tag === 'line' && ['tl-lane-line', 'tl-stem', 'tl-axis', 'wf-axis'].some(cls => has(el, cls))) {
            guides.push([[finite(attr(el, 'x1')), finite(attr(el, 'y1'))], [finite(attr(el, 'x2')), finite(attr(el, 'y2'))]]);
          } else if (sequence && tag === 'path' && el.parentNode === svg && has(el, 'a-default') && attr(el, 'stroke-dasharray')) {
            guides.push(route(el));
          }
          if (tag === 'g' || tag === 'a') {
            for (const child of children(el)) visit(child, edge);
          }
        }
        const roots = children(svg);
        const timeAxis = roots.find(el => has(el, 'wf-axis'));
        for (const el of roots) visit(el);
        if (!nodes.length) throw new Error('The diagram SVG contains no Archify nodes.');
        const captionValues = new Set(captions.map(el => content(el)));
        frames.forEach(frame);
        guides.forEach((points, index) => linear('line', 'guide-' + index, points, {
          strokeColor: color('lane-stroke'), strokeStyle: sequence ? 'dashed' : 'solid',
          roughness: 0,
        }));
        accents.forEach(accent);
        Array.from(edges.values()).forEach(arrow);
        nodes.forEach(node);
        const title = content(roots.find(el => el.tagName === 'title'));
        if (title && !captionValues.has(title)) {
          const [x, y] = (attr(svg, 'viewBox') || '0 0').trim().split(/[\s,]+/).map(finite);
          text(title, x + 24, y - 16, 22, color('text'));
        }
        captions.forEach(caption);
        return {
          type: 'excalidraw', version: 2, source: 'https://archify.si', elements,
          appState: { viewBackgroundColor: color('bg', '#ffffff'), gridSize: null }, files: {},
        };
      }
      // END bundled excalidrawScene

      // The shared converter consumes absolute SVG geometry and semantic
      // labels. Flatten session edits only on its detached input.
      function prepareEditedScene(clone, edits) {
        if (Object.keys(edits.nodes).length) clone.querySelectorAll('g[data-node-id]').forEach(function (node) {
          var offset = edits.nodes[node.dataset.nodeId];
          if (!offset || (!offset.dx && !offset.dy)) return;
          node.querySelectorAll(':scope > rect, :scope > text').forEach(function (part) {
            if (part.hasAttribute('x')) part.setAttribute('x', Number(part.getAttribute('x')) + offset.dx);
            if (part.hasAttribute('y')) part.setAttribute('y', Number(part.getAttribute('y')) + offset.dy);
          });
        });
        if (Object.keys(edits.nodes).length || Object.keys(edits.edges).length) clone.querySelectorAll('[data-edge-from]').forEach(function (part) {
          // Plates are translated as a unit, including wrapped text runs.
          // The converter reads absolute label anchors, ignoring transforms.
          if (part.matches('g[transform]') && !part.querySelector('path')) {
            var shift = part.transform.baseVal.consolidate().matrix;
            part.querySelectorAll('text, tspan').forEach(function (el) {
              if (el.hasAttribute('x')) el.setAttribute('x', Number(el.getAttribute('x')) + shift.e);
              if (el.hasAttribute('y')) el.setAttribute('y', Number(el.getAttribute('y')) + shift.f);
            });
          }
          var edit = edits.edges[part.dataset.edgeId || part.dataset.edgeKey];
          if (!edit || (!edit.hidden && edit.label !== '')) return;
          part.removeAttribute('data-edge-label');
          part.removeAttribute('data-change');
          // Keep the empty first label slot so a sequence note stays a caption.
          part.querySelectorAll('text').forEach(function (text) {
            if (text.style.opacity === '0') text.textContent = '';
          });
        });
      }

      function downloadExcalidraw(base) {
        var clone = document.querySelector('.diagram-container svg').cloneNode(true);
        var canonical = cleanExportClone(clone);
        var edits = Archify.directEdit && Archify.directEdit.patch();
        if (edits) prepareEditedScene(clone, edits);
        var root = document.documentElement;
        var colors = getComputedStyle(root);
        var scene = excalidrawScene(clone, {
          preset: root.getAttribute('data-preset') || 'classic',
          variable: function (name) { return colors.getPropertyValue(name); }
        });
        // An explicit solid override must also win over semantic defaults
        // (e.g. security links and returns) without changing their color.
        if (edits && Object.keys(edits.edges).length) scene.elements.forEach(function (element) {
          if (element.type !== 'arrow') return;
          var edit = edits.edges[element.id.replace(/^(edge|route)-/, '')];
          if (edit && typeof edit.dashed === 'boolean') element.strokeStyle = edit.dashed ? 'dashed' : 'solid';
        });
        var blob = new Blob([JSON.stringify(scene, null, 2) + '\n'], { type: 'application/vnd.excalidraw+json' });
        recordExportReceipt('excalidraw', blob, canonical);
        download(blob, base + '.excalidraw');
      }

      // Conservative upper bound on total canvas pixels. Older Safari on iOS
      // silently produces a blank canvas above ~16 Mpx; Chrome / Firefox /
      // desktop Safari are far higher but start failing on memory-constrained
      // devices. We pick the largest integer scale in {4,3,2,1} whose target
      // pixel count fits under this cap; a figure too large even at 1x is
      // downscaled to fit rather than allocating an oversized canvas.
      var MAX_CANVAS_PIXELS = 16 * 1024 * 1024;

      function pickSafeScale(vbW, vbH) {
        for (var s = RASTER_SCALE; s >= 1; s--) {
          if (vbW * s * vbH * s <= MAX_CANVAS_PIXELS) return s;
        }
        return Math.sqrt(MAX_CANVAS_PIXELS / (vbW * vbH)) * 0.999;
      }

      // Raster exports reproduce the Viewer page without its controls: the
      // title row with its accent dot, then the diagram on the same rounded
      // canvas card (fill, hairline, shadow, dot field). CSS pixels.
      var FIGURE_MARGIN = 28;
      var FIGURE_CARD_PADDING = 24;
      var FIGURE_TITLE_SIZE = 24;
      var FIGURE_SUBTITLE_SIZE = 14;

      function figureLayout(vb) {
        var titleNode = document.querySelector('.header h1');
        var subtitleNode = document.querySelector('.header .subtitle');
        var container = document.querySelector('.diagram-container');
        var root = getComputedStyle(document.documentElement);
        var card = container ? getComputedStyle(container) : null;
        var title = titleNode ? titleNode.textContent.trim() : '';
        var subtitle = subtitleNode ? subtitleNode.textContent.trim() : '';
        var header = title ? 32 + (subtitle ? 24 : 0) + 18 : 0;
        var cardWidth = vb.width + FIGURE_CARD_PADDING * 2;
        var cardHeight = vb.height + FIGURE_CARD_PADDING * 2;
        var cardFill = card && card.backgroundColor && !/rgba\(0, 0, 0, 0\)|transparent/.test(card.backgroundColor)
          ? card.backgroundColor : (root.getPropertyValue('--panel').trim() || 'transparent');
        return {
          title: title,
          subtitle: subtitle,
          family: titleNode ? getComputedStyle(titleNode).fontFamily : 'sans-serif',
          text: root.getPropertyValue('--text').trim() || '#111827',
          muted: root.getPropertyValue('--text-muted').trim() || '#64748b',
          accent: root.getPropertyValue('--frontend-stroke').trim() || '#0891b2',
          bg: root.getPropertyValue('--bg').trim() || currentBg(),
          cardFill: cardFill,
          cardBorder: root.getPropertyValue('--panel-border').trim() || 'transparent',
          dot: card && /radial-gradient/.test(card.backgroundImage) ? (root.getPropertyValue('--canvas-dot').trim() || '') : '',
          light: (document.documentElement.getAttribute('data-theme') || 'dark') === 'light',
          header: header,
          cardWidth: cardWidth,
          cardHeight: cardHeight,
          width: cardWidth + FIGURE_MARGIN * 2,
          height: cardHeight + FIGURE_MARGIN * 2 + header
        };
      }

      function paintFigure(ctx, layout) {
        var m = FIGURE_MARGIN;
        ctx.fillStyle = layout.bg;
        ctx.fillRect(0, 0, layout.width, layout.height);
        if (layout.title) {
          var titleMid = m + 16;
          ctx.fillStyle = layout.accent;
          ctx.globalAlpha = 0.16;
          ctx.beginPath(); ctx.arc(m + 5, titleMid, 9, 0, Math.PI * 2); ctx.fill();
          ctx.globalAlpha = 1;
          ctx.beginPath(); ctx.arc(m + 5, titleMid, 5, 0, Math.PI * 2); ctx.fill();
          ctx.textBaseline = 'middle';
          ctx.fillStyle = layout.text;
          ctx.fillText(fitCanvasText(ctx, layout.title, layout.width - m * 2 - 22, FIGURE_TITLE_SIZE, 14, '650', layout.family), m + 22, titleMid + 1);
          if (layout.subtitle) {
            ctx.fillStyle = layout.muted;
            ctx.fillText(fitCanvasText(ctx, layout.subtitle, layout.width - m * 2, FIGURE_SUBTITLE_SIZE, 11, '400', layout.family), m, titleMid + 30);
          }
          ctx.textBaseline = 'alphabetic';
        }
        var x = m, y = m + layout.header, w = layout.cardWidth, h = layout.cardHeight, r = 16;
        function cardPath() {
          ctx.beginPath();
          if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, r);
          else ctx.rect(x, y, w, h);
        }
        ctx.save();
        if (layout.light) {
          ctx.shadowColor = 'rgba(15, 23, 42, 0.08)';
          ctx.shadowBlur = 28;
          ctx.shadowOffsetY = 10;
        }
        cardPath();
        ctx.fillStyle = layout.bg;
        ctx.fill();
        ctx.restore();
        cardPath();
        ctx.fillStyle = layout.cardFill;
        ctx.fill();
        if (layout.dot) {
          ctx.save();
          cardPath();
          ctx.clip();
          ctx.fillStyle = layout.dot;
          for (var dy = y + 1; dy < y + h; dy += 20) {
            for (var dx = x + 1; dx < x + w; dx += 20) {
              ctx.beginPath(); ctx.arc(dx, dy, 1, 0, Math.PI * 2); ctx.fill();
            }
          }
          ctx.restore();
        }
        cardPath();
        ctx.strokeStyle = layout.cardBorder;
        ctx.lineWidth = 1;
        ctx.stroke();
        return { x: x + FIGURE_CARD_PADDING, y: y + FIGURE_CARD_PADDING };
      }

      function rasterize(format) {
        // Serialize at a safe scale (RASTER_SCALE=4 by default, reduced if the
        // resulting canvas would exceed MAX_CANVAS_PIXELS). The SVG itself is
        // rasterized at target resolution natively; drawImage draws at natural
        // size — no upsampling blur.
        var svg = document.querySelector('.diagram-container svg');
        var vb = exportBounds(svg);
        var layout = figureLayout(vb);
        var scale = pickSafeScale(layout.width, layout.height);
        var data = serializeSvg(scale, { figure: true });
        var svgBlob = new Blob([data.svgString], { type: 'image/svg+xml;charset=utf-8' });
        var svgUrl = URL.createObjectURL(svgBlob);

        return new Promise(function (resolve, reject) {
          var img = new Image();
          img.onload = function () {
            try {
              var canvas = document.createElement('canvas');
              canvas.width = Math.round(layout.width * scale);
              canvas.height = Math.round(layout.height * scale);
              var ctx = canvas2dOrThrow(canvas, format);
              // Paint in CSS pixels; the SVG image is already rendered at scale,
              // so drawing it at CSS size under this transform stays 1:1.
              ctx.setTransform(scale, 0, 0, scale, 0, 0);
              var origin = paintFigure(ctx, layout);
              ctx.drawImage(img, origin.x, origin.y, vb.width, vb.height);
              ctx.setTransform(1, 0, 0, 1, 0, 0);
              URL.revokeObjectURL(svgUrl);
              var mime = format === 'jpeg' ? 'image/jpeg' :
                         format === 'webp' ? 'image/webp' : 'image/png';
              var quality = format === 'png' ? undefined : 0.95;
              canvas.toBlob(function (blob) {
                if (!blob) reject(exportError('viewer.export.error.toBlobNull', { label: format }));
                else resolve(blob);
              }, mime, quality);
            } catch (error) {
              URL.revokeObjectURL(svgUrl);
              reject(error);
            }
          };
          img.onerror = function (e) {
            URL.revokeObjectURL(svgUrl);
            reject(e);
          };
          img.src = svgUrl;
        });
      }

      function fitCanvasText(ctx, text, maxWidth, startSize, minSize, weight, fontFamily) {
        var value = String(text || '').trim();
        var size = startSize;
        var family = fontFamily || "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
        while (size > minSize) {
          ctx.font = (weight || '600') + ' ' + size + 'px ' + family;
          if (ctx.measureText(value).width <= maxWidth) return value;
          size -= 1;
        }
        ctx.font = (weight || '600') + ' ' + minSize + 'px ' + family;
        if (ctx.measureText(value).width <= maxWidth) return value;
        var suffix = '\u2026';
        while (value.length > 1 && ctx.measureText(value + suffix).width > maxWidth) {
          value = value.slice(0, -1);
        }
        return value + suffix;
      }

      function canvas2dOrThrow(canvas, label) {
        if (!canvas || typeof canvas.getContext !== 'function') {
          throw exportError('viewer.export.error.canvasUnavailable', { label: label });
        }
        var ctx = canvas.getContext('2d');
        if (!ctx) throw exportError('viewer.export.error.contextUnavailable', { label: label });
        if (typeof canvas.toBlob !== 'function') throw exportError('viewer.export.error.toBlobUnavailable', { label: label });
        return ctx;
      }

      function renderShareCard(options) {
        var routeSnapshot = options.routeSnapshot || null;
        var reachSnapshot = options.reachSnapshot || null;
        if (routeSnapshot && reachSnapshot) return Promise.reject(exportError('viewer.export.error.variantsCombined'));
        var svg = document.querySelector('.diagram-container svg');
        var vb = exportBounds(svg);
        var sourceScale = Math.min(2, pickSafeScale(vb.width, vb.height));
        var data = serializeSvg(sourceScale, { routeSnapshot: routeSnapshot, reachSnapshot: reachSnapshot, figure: true });
        if (!data.canonicalStateClean) return Promise.reject(exportError('viewer.export.error.viewerState'));
        if (routeSnapshot && !data.routeStateClean) return Promise.reject(exportError('viewer.export.error.routeState'));
        if (reachSnapshot && !data.reachStateClean) return Promise.reject(exportError('viewer.export.error.reachState'));
        var svgBlob = new Blob([data.svgString], { type: 'image/svg+xml;charset=utf-8' });
        var svgUrl = URL.createObjectURL(svgBlob);

        return new Promise(function (resolve, reject) {
          var img = new Image();
          img.onload = function () {
            try {
              var canvas = document.createElement('canvas');
              canvas.width = SHARE_CARD_WIDTH;
              canvas.height = SHARE_CARD_HEIGHT;
              var ctx = canvas2dOrThrow(canvas, viewerText('viewer.export.shareCard'));
              var computed = getComputedStyle(document.documentElement);
              var bg = computed.getPropertyValue('--bg').trim() || currentBg();
              var text = computed.getPropertyValue('--text').trim() || '#ffffff';
              var muted = computed.getPropertyValue('--text-muted').trim() || '#94a3b8';
              var border = computed.getPropertyValue('--panel-border').trim() || '#334155';
              var accentProperty = reachSnapshot
                ? (reachSnapshot.direction === 'upstream' ? '--database-stroke' : '--backend-stroke')
                : '--frontend-stroke';
              var accent = computed.getPropertyValue(accentProperty).trim() || '#22d3ee';
              var titleNode = document.querySelector('.header h1');
              var title = titleNode ? titleNode.textContent : document.title;
              var directionLabel = reachSnapshot
                ? viewerText('viewer.export.direction.' + reachSnapshot.direction)
                : '';
              var subtitle = routeSnapshot
                ? viewerCount('viewer.export.card.routeSummary', routeSnapshot.hops, {
                    source: routeSnapshot.source.label,
                    target: routeSnapshot.target.label
                  })
                : viewerText('viewer.export.card.reachSummary', {
                    direction: directionLabel,
                    origin: reachSnapshot.origin.label,
                    nodes: viewerCount('viewer.export.card.node', reachSnapshot.nodeIds.length - 1),
                    links: viewerCount('viewer.export.card.link', reachSnapshot.edges.length),
                    hops: viewerCount('viewer.export.card.hop', reachSnapshot.maxDepth)
                  });
              var cardLabel = routeSnapshot
                ? viewerText('viewer.export.card.routeBadge', {
                    hops: viewerCount('viewer.export.card.hop', routeSnapshot.hops).toUpperCase()
                  })
                : viewerText('viewer.export.card.reachBadge', { direction: directionLabel.toUpperCase() });

              var family = titleNode ? getComputedStyle(titleNode).fontFamily : 'sans-serif';
              var panelFill = bg;

              ctx.fillStyle = bg;
              ctx.fillRect(0, 0, SHARE_CARD_WIDTH, SHARE_CARD_HEIGHT);

              // Header: a short accent rule and badge over the title and summary.
              ctx.fillStyle = accent;
              ctx.fillRect(SHARE_CARD_PADDING, 34, 28, 3);
              ctx.textBaseline = 'alphabetic';
              ctx.font = '600 12px ' + family;
              ctx.textAlign = 'right';
              ctx.fillStyle = muted;
              ctx.fillText(cardLabel, SHARE_CARD_WIDTH - SHARE_CARD_PADDING, 40);
              ctx.textAlign = 'left';

              ctx.fillStyle = text;
              var fittedTitle = fitCanvasText(ctx, title, SHARE_CARD_WIDTH - SHARE_CARD_PADDING * 2 - 260, 30, 18, '650', family);
              ctx.fillText(fittedTitle, SHARE_CARD_PADDING, 74);

              ctx.fillStyle = muted;
              var fittedSubtitle = fitCanvasText(ctx, subtitle, SHARE_CARD_WIDTH - SHARE_CARD_PADDING * 2, 15, 12, '400', family);
              ctx.fillText(fittedSubtitle, SHARE_CARD_PADDING, 99);

              // The diagram sits on one soft rounded panel with an even inset.
              var panelX = SHARE_CARD_PADDING;
              var panelY = SHARE_CARD_HEADER;
              var panelWidth = SHARE_CARD_WIDTH - SHARE_CARD_PADDING * 2;
              var panelHeight = SHARE_CARD_HEIGHT - SHARE_CARD_HEADER - SHARE_CARD_PADDING;
              var inset = 18;
              ctx.beginPath();
              if (typeof ctx.roundRect === 'function') ctx.roundRect(panelX, panelY, panelWidth, panelHeight, 14);
              else ctx.rect(panelX, panelY, panelWidth, panelHeight);
              ctx.fillStyle = panelFill;
              ctx.fill();
              ctx.strokeStyle = border;
              ctx.lineWidth = 1;
              ctx.stroke();

              var availableWidth = panelWidth - inset * 2;
              var availableHeight = panelHeight - inset * 2;
              var fit = Math.min(availableWidth / data.width, availableHeight / data.height);
              var drawWidth = data.width * fit;
              var drawHeight = data.height * fit;
              var drawX = panelX + inset + (availableWidth - drawWidth) / 2;
              var drawY = panelY + inset + (availableHeight - drawHeight) / 2;
              ctx.drawImage(img, drawX, drawY, drawWidth, drawHeight);
              URL.revokeObjectURL(svgUrl);

              canvas.toBlob(function (blob) {
                if (!blob) reject(exportError('viewer.export.error.toBlobNull', { label: viewerText('viewer.export.shareCard') }));
                else resolve(blob);
              }, 'image/png');
            } catch (error) {
              URL.revokeObjectURL(svgUrl);
              reject(error);
            }
          };
          img.onerror = function (e) {
            URL.revokeObjectURL(svgUrl);
            reject(e);
          };
          img.src = svgUrl;
        });
      }

      function rasterizeShareCard(options) {
        options = options || {};
        if (options.variant !== 'route' && options.variant !== 'reach') {
          return Promise.reject(exportError('viewer.export.unknownVariant', { variant: options.variant }));
        }
        if (options.variant === 'route') {
          var routeSnapshot = Archify.routeProbe && Archify.routeProbe.exportSnapshot();
          if (!routeSnapshot) return Promise.reject(exportError('viewer.export.routeRequired'));
          return renderShareCard({ routeSnapshot: routeSnapshot });
        }
        var snapshot = Archify.focus && typeof Archify.focus.reachabilitySnapshot === 'function'
          ? Archify.focus.reachabilitySnapshot()
          : null;
        if (!snapshot) return Promise.reject(exportError('viewer.export.reachRequired'));
        return renderShareCard({ reachSnapshot: snapshot });
      }

      function motionMimeType() {
        if (typeof MediaRecorder === 'undefined') return '';
        var candidates = [
          'video/webm;codecs=vp9',
          'video/webm;codecs=vp8',
          'video/webm'
        ];
        for (var i = 0; i < candidates.length; i++) {
          if (!MediaRecorder.isTypeSupported || MediaRecorder.isTypeSupported(candidates[i])) return candidates[i];
        }
        return '';
      }

      function canRecordMotion() {
        var svg = document.querySelector('.diagram-container svg');
        return !!(svg && svg.getAttribute('data-animation') === 'trace' &&
          typeof MediaRecorder !== 'undefined' && motionMimeType() &&
          typeof HTMLCanvasElement !== 'undefined' &&
          typeof HTMLCanvasElement.prototype.captureStream === 'function');
      }

      // Record the live CSS animation without Puppeteer, ffmpeg, or a network
      // dependency. SVG files loaded through Image are commonly rasterized as
      // one cached bitmap, so repeatedly drawing that Image does not reliably
      // advance its CSS animation. Keep one crisp static SVG background, then
      // render an explicit time-varying signal scene over the real authored
      // relationship geometry on every captured canvas frame.
      function recordWebm(options) {
        options = options || {};
        if (!canRecordMotion()) {
          return Promise.reject(exportError('viewer.export.error.webmRequirements'));
        }
        var fps = Math.max(1, Number(options.fps) || MOTION_FPS);
        var svg = document.querySelector('.diagram-container svg');
        var vb = exportBounds(svg);
        var scale = Math.min(1, 1280 / vb.width);
        var data = serializeSvg(scale);
        var governor = Archify.motionGovernor;
        var sequence = governor && governor.sequenceRecordingPlan ? governor.sequenceRecordingPlan() : null;
        var timeScale = (governor && governor.timeScale) || 1;
        // Without a caller duration, capture the scaled Sequence cycle or the
        // scaled default length. A caller duration stays exact; a Sequence
        // cycle is fitted into it so handoffs and the final arrival stay visible.
        var duration = Math.max(250, Number(options.duration) || (sequence ? sequence.cycle * 1000 : MOTION_DURATION) * timeScale);
        var secondsPerPlanSecond = sequence ? duration / (1000 * sequence.cycle) : 1;
        var clockScale = sequence ? 1 : timeScale;

        function createMotionScene(root) {
          var rootMatrix = root.getCTM ? root.getCTM() : null;

          function pointInRoot(element, point) {
            if (!rootMatrix || !element.getCTM || !point.matrixTransform) return { x: point.x, y: point.y };
            try {
              var elementMatrix = element.getCTM();
              if (!elementMatrix) return { x: point.x, y: point.y };
              var mapped = point.matrixTransform(rootMatrix.inverse().multiply(elementMatrix));
              return { x: mapped.x, y: mapped.y };
            } catch (_) {
              return { x: point.x, y: point.y };
            }
          }

          function samplesFor(element) {
            if (typeof element.getTotalLength !== 'function' || typeof element.getPointAtLength !== 'function') return [];
            var geometry = element;
            if (element.getAttribute('data-motion-path')) {
              geometry = element.cloneNode(false);
              geometry.setAttribute('d', element.getAttribute('data-motion-path'));
            }
            var length;
            try { length = geometry.getTotalLength(); } catch (_) { return []; }
            if (!Number.isFinite(length) || length <= 0) return [];
            var count = Math.max(12, Math.min(72, Math.ceil(length / 12)));
            var points = [];
            for (var i = 0; i <= count; i++) {
              points.push(pointInRoot(element, geometry.getPointAtLength(length * i / count)));
            }
            return points;
          }

          function authoredStep(element, fallback) {
            var raw = element.style.getPropertyValue('--step') || getComputedStyle(element).getPropertyValue('--step');
            var value = Number(raw);
            return Number.isFinite(value) ? value : fallback;
          }

          var edges = Array.prototype.slice.call(root.querySelectorAll('[data-animate="edge"]')).map(function (element, index) {
            var cue = sequence && sequence.edges.get(element);
            if (sequence && !cue) return null;
            var computed = getComputedStyle(element);
            return {
              points: samplesFor(element),
              color: computed.stroke && computed.stroke !== 'none' ? computed.stroke : '#22d3ee',
              width: Math.max(1.5, parseFloat(computed.strokeWidth) || 1.5),
              delay: cue ? cue.depart * secondsPerPlanSecond : Math.min(12, authoredStep(element, index)) * 0.16,
              travel: cue ? cue.travel * secondsPerPlanSecond : 1.75
            };
          }).filter(function (edge) { return edge && edge.points.length > 1; });

          var nodeSelector = sequence ? '[data-animate="node"]' : '[data-node-id][data-animate="node"]';
          var nodes = Array.prototype.slice.call(root.querySelectorAll(nodeSelector)).map(function (element, index) {
            var wrapper = sequence ? element.closest('[data-node-id]') : element;
            if (!wrapper) return null;
            var box;
            try { box = element.getBBox(); } catch (_) { return null; }
            var painted = element.querySelector('[class*="c-"]') || element;
            var computed = getComputedStyle(painted);
            var windows = sequence && sequence.nodes[wrapper.getAttribute('data-node-id')];
            return {
              x: box.x,
              y: box.y,
              width: box.width,
              height: box.height,
              color: computed.stroke && computed.stroke !== 'none' ? computed.stroke : '#22d3ee',
              pulses: sequence ? (windows || []).map(function (window) {
                return { delay: window.start * secondsPerPlanSecond, duration: 0.35 * secondsPerPlanSecond };
              }) : [{ delay: Math.min(12, authoredStep(element, index)) * 0.16, duration: 2.6 }]
            };
          }).filter(Boolean);

          return { edges: edges, nodes: nodes, x: vb.x, y: vb.y, width: vb.width, height: vb.height };
        }

        function pointAlong(points, progress) {
          var scaled = Math.max(0, Math.min(1, progress)) * (points.length - 1);
          var index = Math.min(points.length - 2, Math.floor(scaled));
          var mix = scaled - index;
          return {
            x: points[index].x + (points[index + 1].x - points[index].x) * mix,
            y: points[index].y + (points[index + 1].y - points[index].y) * mix
          };
        }

        function roundedRectPath(ctx, x, y, width, height, radius) {
          var r = Math.max(0, Math.min(radius, width / 2, height / 2));
          ctx.beginPath();
          ctx.moveTo(x + r, y);
          ctx.lineTo(x + width - r, y);
          ctx.quadraticCurveTo(x + width, y, x + width, y + r);
          ctx.lineTo(x + width, y + height - r);
          ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
          ctx.lineTo(x + r, y + height);
          ctx.quadraticCurveTo(x, y + height, x, y + height - r);
          ctx.lineTo(x, y + r);
          ctx.quadraticCurveTo(x, y, x + r, y);
          ctx.closePath();
        }

        function drawMotionFrame(ctx, backgroundImage, motionScene, elapsed) {
          ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
          ctx.drawImage(backgroundImage, 0, 0, ctx.canvas.width, ctx.canvas.height);
          ctx.save();
          ctx.scale(ctx.canvas.width / motionScene.width, ctx.canvas.height / motionScene.height);
          ctx.translate(-motionScene.x, -motionScene.y);

          motionScene.edges.forEach(function (edge) {
            var progress = (elapsed - edge.delay) / edge.travel;
            if (progress < 0 || progress > 1) return;
            var head = Math.max(0, Math.min(1, progress));
            var tail = Math.max(0, head - 0.24);
            var opacity = Math.sin(Math.PI * Math.min(1, progress));

            ctx.save();
            ctx.strokeStyle = edge.color;
            ctx.fillStyle = edge.color;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.lineWidth = Math.max(3.2, edge.width * 2.2);
            ctx.globalAlpha = 0.42 + opacity * 0.5;
            ctx.shadowColor = edge.color;
            ctx.shadowBlur = 10;
            ctx.beginPath();
            for (var i = 0; i <= 14; i++) {
              var trailPoint = pointAlong(edge.points, tail + (head - tail) * i / 14);
              if (i === 0) ctx.moveTo(trailPoint.x, trailPoint.y);
              else ctx.lineTo(trailPoint.x, trailPoint.y);
            }
            ctx.stroke();

            var point = pointAlong(edge.points, head);
            ctx.globalAlpha = 0.95;
            ctx.beginPath();
            ctx.arc(point.x, point.y, 4.8, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          });

          motionScene.nodes.forEach(function (node) {
            var pulse = node.pulses.reduce(function (peak, window) {
              var progress = (elapsed - window.delay) / window.duration;
              return progress < 0 || progress > 1 ? peak : Math.max(peak, Math.sin(Math.PI * progress));
            }, 0);
            if (pulse <= 0.02) return;
            ctx.save();
            ctx.strokeStyle = node.color;
            ctx.lineWidth = 1.4 + pulse * 1.8;
            ctx.globalAlpha = pulse * 0.5;
            ctx.shadowColor = node.color;
            ctx.shadowBlur = 12 * pulse;
            var inset = 2 + pulse * 3;
            roundedRectPath(ctx, node.x - inset, node.y - inset, node.width + inset * 2, node.height + inset * 2, 8);
            ctx.stroke();
            ctx.restore();
          });

          ctx.restore();
        }

        var motionScene = createMotionScene(svg);

        return new Promise(function (resolve, reject) {
          var sourceUrl = null;
          var backgroundImage = null;
          var stream = null;
          var recorder = null;
          var raf = 0;
          var durationTimer = 0;
          var flushTimer = 0;
          var settled = false;

          function finish(error, blob) {
            if (settled) return;
            // 先锁定终态：停止录制和释放流可能产生晚到的编码事件。
            settled = true;
            cancelAnimationFrame(raf);
            clearTimeout(durationTimer);
            clearTimeout(flushTimer);
            if (backgroundImage) {
              backgroundImage.onload = null;
              backgroundImage.onerror = null;
            }
            if (recorder) {
              recorder.ondataavailable = null;
              recorder.onerror = null;
              recorder.onstop = null;
              try { if (recorder.state !== 'inactive') recorder.stop(); } catch (_) {}
            }
            if (stream) stream.getTracks().forEach(function (track) { track.stop(); });
            if (sourceUrl) URL.revokeObjectURL(sourceUrl);
            if (blob) resolve(blob);
            else reject(error);
          }

          try {
            sourceUrl = URL.createObjectURL(new Blob([data.svgString], { type: 'image/svg+xml;charset=utf-8' }));
            backgroundImage = new Image();
            backgroundImage.onload = function () {
              if (settled) return;
              try {
                var canvas = document.createElement('canvas');
                canvas.width = Math.max(2, Math.round(data.width / 2) * 2);
                canvas.height = Math.max(2, Math.round(data.height / 2) * 2);
                var ctx = canvas.getContext('2d');
                if (!ctx) throw exportError('viewer.export.error.contextUnavailable', { label: 'WebM' });
                stream = canvas.captureStream(fps);
                var mime = motionMimeType();
                recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6000000 });
                var chunks = [];
                var startedAt = performance.now();
                function draw(now) {
                  if (settled) return;
                  try {
                    var elapsed = Math.max(0, ((Number(now) || performance.now()) - startedAt) / 1000);
                    drawMotionFrame(ctx, backgroundImage, motionScene, elapsed / clockScale);
                    raf = requestAnimationFrame(draw);
                  } catch (error) { finish(error); }
                }
                recorder.ondataavailable = function (event) {
                  if (!settled && event.data && event.data.size) chunks.push(event.data);
                };
                recorder.onerror = function (event) {
                  finish(event.error || exportError('viewer.export.error.mediaRecorder'));
                };
                recorder.onstop = function () {
                  if (settled) return;
                  try {
                    var blob = new Blob(chunks, { type: recorder.mimeType || mime });
                    if (!blob.size) throw exportError('viewer.export.error.emptyWebm');
                    finish(null, blob);
                  } catch (error) { finish(error); }
                };
                drawMotionFrame(ctx, backgroundImage, motionScene, 0);
                recorder.start(250);
                if (settled) return;
                startedAt = performance.now();
                raf = requestAnimationFrame(draw);
                durationTimer = setTimeout(function () {
                  if (settled || recorder.state === 'inactive') return;
                  // 保留最佳努力的编码器 flush；失败后仍通过 stop 收集最后的片段。
                  try { recorder.requestData(); } catch (_) {}
                  if (settled) return;
                  flushTimer = setTimeout(function () {
                    if (settled) return;
                    try { if (recorder.state !== 'inactive') recorder.stop(); }
                    catch (error) { finish(error); }
                  }, 120);
                }, duration);
              } catch (error) { finish(error); }
            };
            backgroundImage.onerror = function () {
              finish(exportError('viewer.export.error.webmBackground'));
            };
            backgroundImage.src = sourceUrl;
          } catch (error) { finish(error); }
        });
      }

      var menu = document.getElementById('export-menu');
      var btn = document.getElementById('btn-export');
      var routeShareItem = menu.querySelector('button[data-action="route-share-card"]');
      var reachShareItem = menu.querySelector('button[data-action="reach-share-card"]');
      var items = function () {
        return Array.prototype.slice.call(menu.querySelectorAll('button[role="menuitem"]'));
      };

      function syncRouteShareItem() {
        var snapshot = Archify.routeProbe && typeof Archify.routeProbe.exportSnapshot === 'function'
          ? Archify.routeProbe.exportSnapshot()
          : null;
        routeShareItem.hidden = !snapshot;
        routeShareItem.disabled = !snapshot;
        return snapshot;
      }

      function syncReachShareItem() {
        var snapshot = Archify.focus && typeof Archify.focus.reachabilitySnapshot === 'function'
          ? Archify.focus.reachabilitySnapshot()
          : null;
        reachShareItem.hidden = !snapshot;
        reachShareItem.disabled = !snapshot;
        return snapshot;
      }

      // ---- Clipboard support ----------------------------------------------
      function canCopyImage() {
        return typeof ClipboardItem !== 'undefined' &&
               navigator.clipboard &&
               typeof navigator.clipboard.write === 'function';
      }

      // ---- Raster format detection ----------------------------------------
      // canvas.toBlob('image/webp') silently returns a PNG on browsers without
      // WebP encoding (older Safari), so detect explicitly.
      function supports(format) {
        if (format === 'svg' || format === 'svg-light' || format === 'svg-dark' || format === 'png' || format === 'excalidraw') return true;
        if (format === 'webm') return canRecordMotion();
        var mime = format === 'jpeg' ? 'image/jpeg' : 'image/webp';
        try {
          var c = document.createElement('canvas');
          c.width = c.height = 2;
          return c.toDataURL(mime).indexOf('data:' + mime) === 0;
        } catch (_) { return false; }
      }

      // Gray out unsupported items.
      items().forEach(function (it) {
        if (it.dataset.format && !supports(it.dataset.format)) {
          it.disabled = true;
          it.title = viewerText('viewer.export.unsupported');
        }
        if (it.dataset.action === 'copy' && !canCopyImage()) {
          it.disabled = true;
          it.title = viewerText('viewer.export.clipboardUnsupported');
        }
      });

      // ---- Toast ----------------------------------------------------------
      // A live region only announces CHANGES to an existing node, so the toast
      // element is created once up front and updated in place.
      var toastEl = document.createElement('div');
      toastEl.className = 'archify-toast';
      toastEl.setAttribute('role', 'status');
      document.body.appendChild(toastEl);
      var toastTimer = null;

      function toast(msg) {
        toastEl.textContent = '';
        requestAnimationFrame(function () {
          toastEl.textContent = msg;
          toastEl.classList.add('show');
        });
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 1500);
      }

      function open(focusLast) {
        if (Archify.preset && Archify.preset.isOpen()) Archify.preset.close(false);
        if (Archify.semanticLens && typeof Archify.semanticLens.clearPreview === 'function') Archify.semanticLens.clearPreview();
        if (Archify.semanticLens && Archify.semanticLens.isOpen()) Archify.semanticLens.close({ restoreFocus: false });
        syncRouteShareItem();
        syncReachShareItem();
        menu.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
        var available = items().filter(function (i) { return !i.hidden && !i.disabled; });
        var target = focusLast ? available[available.length - 1] : available[0];
        if (target) target.focus();
      }
      function close(focusTrigger) {
        menu.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
        if (focusTrigger) btn.focus();
      }
      function isOpen() { return menu.classList.contains('open'); }

      document.getElementById('edit-patch').addEventListener('click', function () {
        var json = JSON.stringify(Archify.directEdit.patch(), null, 2) + '\n';
        download(new Blob([json], { type: 'application/json' }), diagramFilename() + '.patch.json');
      });

      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        if (isOpen()) close(false);
        else open();
      });
      // APG menu-button pattern: ArrowDown/ArrowUp on the trigger opens the menu.
      btn.addEventListener('keydown', function (e) {
        if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          if (!isOpen()) open(e.key === 'ArrowUp');
        }
      });
      document.addEventListener('click', function (e) {
        if (!menu.contains(e.target) && e.target !== btn) close(false);
      });

      // Keyboard navigation inside the menu.
      //   Menu items: Up/Down, Home/End.
      //   Esc closes + returns focus to trigger; Tab closes.
      menu.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { e.preventDefault(); close(true); return; }
        if (e.key === 'Tab')    { close(false); return; }
        if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;

        var available = items().filter(function (i) { return !i.hidden && !i.disabled; });
        var current = available.indexOf(document.activeElement);
        switch (e.key) {
          case 'ArrowDown':
            e.preventDefault();
            if (available.length) available[(current + 1 + available.length) % available.length].focus();
            break;
          case 'ArrowUp':
            e.preventDefault();
            if (available.length) available[(current - 1 + available.length) % available.length].focus();
            break;
          case 'Home':
            e.preventDefault();
            if (available[0]) available[0].focus();
            break;
          case 'End':
            e.preventDefault();
            if (available.length) available[available.length - 1].focus();
            break;
        }
      });

      function runExport(format) {
        if (['svg', 'svg-light', 'svg-dark', 'png', 'jpeg', 'webp', 'excalidraw', 'webm'].indexOf(format) === -1) {
          return Promise.reject(exportError('viewer.export.unsupported'));
        }
        var base = diagramFilename();
        var svgTheme = format === 'svg' ? 'auto' :
          format === 'svg-light' ? 'light' :
          format === 'svg-dark' ? 'dark' : null;
        close(true);
        clearExportReceipt();
        if (format === 'webm') toast(viewerText('viewer.export.recording'));
        return (svgTheme
          ? Promise.resolve(serializeSvg(1, { theme: svgTheme })).then(function (d) {
              var blob = new Blob([d.svgString], { type: 'image/svg+xml;charset=utf-8' });
              recordExportReceipt('svg', blob, d.canonicalStateClean);
              download(blob, base + (svgTheme === 'auto' ? '' : '-' + svgTheme) + '.svg');
            })
          : format === 'excalidraw'
            ? Promise.resolve().then(function () { downloadExcalidraw(base); })
          : format === 'webm'
            ? recordWebm().then(function (blob) {
                document.documentElement.setAttribute('data-last-motion-bytes', String(blob.size));
                recordExportReceipt('webm', blob, true);
                download(blob, base + '.webm');
                toast(viewerText('viewer.export.downloadedWebm'));
              })
          : rasterize(format).then(function (blob) {
              recordExportReceipt(format, blob, true);
              download(blob, base + '.' + format);
            })
        ).catch(function (err) {
          console.error(err);
          var technicalMessage = err && err.message ? err.message : format;
          var message = exportMessage(err);
          document.documentElement.setAttribute('data-last-export-error-format', format);
          document.documentElement.setAttribute('data-last-export-error', technicalMessage);
          if (format === 'webm') {
            var motionItem = menu.querySelector('button[data-format="webm"]');
            if (motionItem) {
              motionItem.disabled = true;
              motionItem.title = viewerText('viewer.export.motionUnavailable');
              motionItem.style.opacity = '0.5';
            }
            toast(viewerText('viewer.export.webmUnavailable'));
            return;
          }
          alert(viewerText('viewer.export.failed', { message: message }));
        });
      }

      function runRouteShareCard() {
        close(false);
        clearExportReceipt();
        var snapshot = Archify.routeProbe && Archify.routeProbe.exportSnapshot();
        var blobPromise = snapshot
          ? renderShareCard({ routeSnapshot: snapshot })
          : Promise.reject(exportError('viewer.export.routeRequired'));
        return blobPromise.then(function (blob) {
          recordExportReceipt('share-card', blob, false, { width: SHARE_CARD_WIDTH, height: SHARE_CARD_HEIGHT }, 'route', true);
          download(blob, diagramFilename() + '-route-share-card.png');
          toast(viewerText('viewer.export.downloadedRoute'));
          return blob;
        }).catch(function (err) {
          console.error(err);
          var technicalMessage = err && err.message ? err.message : 'share-card';
          var message = exportMessage(err);
          document.documentElement.setAttribute('data-last-export-error-format', 'share-card');
          document.documentElement.setAttribute('data-last-export-error', technicalMessage);
          alert(viewerText('viewer.export.routeFailed', { message: message }));
        });
      }

      function runReachShareCard() {
        close(false);
        clearExportReceipt();
        var snapshot = Archify.focus && typeof Archify.focus.reachabilitySnapshot === 'function'
          ? Archify.focus.reachabilitySnapshot()
          : null;
        var blobPromise = snapshot
          ? renderShareCard({ reachSnapshot: snapshot })
          : Promise.reject(exportError('viewer.export.reachRequired'));
        return blobPromise.then(function (blob) {
          recordExportReceipt('share-card', blob, false, { width: SHARE_CARD_WIDTH, height: SHARE_CARD_HEIGHT }, 'reach', false, true);
          download(blob, diagramFilename() + '-' + snapshot.direction + '-reach-share-card.png');
          toast(viewerText('viewer.export.downloadedReach'));
          return blob;
        }).catch(function (err) {
          console.error(err);
          var technicalMessage = err && err.message ? err.message : 'share-card';
          var message = exportMessage(err);
          document.documentElement.setAttribute('data-last-export-error-format', 'share-card');
          document.documentElement.setAttribute('data-last-export-error', technicalMessage);
          alert(viewerText('viewer.export.reachFailed', { message: message }));
        });
      }

      // A compact, machine-readable receipt for local QA and generated proof
      // galleries. It exposes no diagram contents, only the completed format,
      // byte count, and whether temporary viewer state was excluded.
      function recordExportReceipt(format, blob, canonical, dimensions, variant, routeStateClean, reachStateClean) {
        document.documentElement.setAttribute('data-last-export-format', format);
        document.documentElement.setAttribute('data-last-export-bytes', String(blob.size));
        document.documentElement.setAttribute('data-last-export-canonical', canonical ? 'true' : 'false');
        if (variant) {
          document.documentElement.setAttribute('data-last-export-variant', variant);
        } else {
          document.documentElement.removeAttribute('data-last-export-variant');
        }
        if (routeStateClean === true) {
          document.documentElement.setAttribute('data-last-export-route-state-clean', 'true');
        } else {
          document.documentElement.removeAttribute('data-last-export-route-state-clean');
        }
        if (reachStateClean === true) {
          document.documentElement.setAttribute('data-last-export-reach-state-clean', 'true');
        } else {
          document.documentElement.removeAttribute('data-last-export-reach-state-clean');
        }
        if (dimensions) {
          document.documentElement.setAttribute('data-last-export-width', String(dimensions.width));
          document.documentElement.setAttribute('data-last-export-height', String(dimensions.height));
        } else {
          document.documentElement.removeAttribute('data-last-export-width');
          document.documentElement.removeAttribute('data-last-export-height');
        }
      }

      function clearExportReceipt() {
        document.documentElement.removeAttribute('data-last-export-format');
        document.documentElement.removeAttribute('data-last-export-bytes');
        document.documentElement.removeAttribute('data-last-export-canonical');
        document.documentElement.removeAttribute('data-last-export-width');
        document.documentElement.removeAttribute('data-last-export-height');
        document.documentElement.removeAttribute('data-last-export-variant');
        document.documentElement.removeAttribute('data-last-export-route-state-clean');
        document.documentElement.removeAttribute('data-last-export-reach-state-clean');
        document.documentElement.removeAttribute('data-last-export-error-format');
        document.documentElement.removeAttribute('data-last-export-error');
      }

      function writePngToClipboard(blobPromise) {
        // WebKit requires ClipboardItem to be constructed synchronously inside
        // the user gesture. Chromium accepts the same pending Promise<Blob>;
        // engines that reject promise values fall back to an awaited Blob.
        try {
          return navigator.clipboard.write([new ClipboardItem({ 'image/png': blobPromise })]);
        } catch (_) {
          return blobPromise.then(function (blob) {
            return navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          });
        }
      }

      function runCopy() {
        close(true);
        clearExportReceipt();
        if (!canCopyImage()) {
          alert(viewerText('viewer.export.clipboardUnsupported.short'));
          return;
        }
        var blobPromise = rasterize('png');
        return writePngToClipboard(blobPromise).then(function () {
          toast(viewerText('viewer.export.copiedPng'));
        }).catch(function (err) {
          console.error(err);
          alert(viewerText('viewer.export.copyFailed', {
            message: exportMessage(err)
          }));
        });
      }

      menu.addEventListener('click', function (e) {
        var routeShareCardBtn = e.target.closest('button[data-action="route-share-card"]');
        if (routeShareCardBtn && !routeShareCardBtn.disabled && !routeShareCardBtn.hidden) { runRouteShareCard(); return; }

        var reachShareCardBtn = e.target.closest('button[data-action="reach-share-card"]');
        if (reachShareCardBtn && !reachShareCardBtn.disabled && !reachShareCardBtn.hidden) { runReachShareCard(); return; }

        var copyBtn = e.target.closest('button[data-action="copy"]');
        if (copyBtn && !copyBtn.disabled) { runCopy(); return; }

        var formatBtn = e.target.closest('button[data-format]');
        if (formatBtn && !formatBtn.disabled) { runExport(formatBtn.dataset.format); }
      });

      Archify.motion = { canRecord: canRecordMotion, recordWebm: recordWebm };
      Archify.exportMenu = {
        open: open,
        close: close,
        isOpen: isOpen,
        run: runExport,
        shareCard: rasterizeShareCard,
        downloadRouteShareCard: runRouteShareCard,
        downloadReachShareCard: runReachShareCard,
        syncRouteShare: syncRouteShareItem,
        syncReachShare: syncReachShareItem
      };

      // Auto-open on page load for demo/screenshot purposes: ?openExport=1
      // Wait for fonts (so the menu doesn't flash before typography lands)
      // and paint before opening. Fallback timeout for browsers without the
      // Font Loading API.
      try {
        if (new URLSearchParams(window.location.search).get('openExport') === '1') {
          var openWhenReady = function () {
            requestAnimationFrame(function () { requestAnimationFrame(open); });
          };
          if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(openWhenReady);
          } else {
            setTimeout(openWhenReady, 200);
          }
        }
      } catch (_) {}
    })();


    /* ============================================================
       Motion Governor — one reader switch and one motion budget. Ambient
       trace yields to the strongest semantic owner; Still also parks bounded
       viewer signals without discarding their static meaning.
       ============================================================ */
    Archify.motionGovernor = (function () {
      var STORAGE_KEY = 'archify-motion';
      var html = document.documentElement;
      var svg = document.querySelector('.diagram-container svg');
      var btn = document.getElementById('btn-motion');
      var label = document.getElementById('motion-label');
      var motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
      var rendering = html.hasAttribute('data-motion-render');
      if (rendering) {
        // Render frames seek native animations, including styles from earlier HTML.
        function prepareRules(rules) {
          Array.prototype.forEach.call(rules, function (rule) {
            if (rule.media && rule.media.mediaText === '(prefers-reduced-motion: reduce)') rule.media.mediaText = 'not all';
            if (rule.cssRules) prepareRules(rule.cssRules);
          });
        }
        Array.prototype.forEach.call(document.styleSheets, function (sheet) {
          var rules;
          try { rules = sheet.cssRules; } catch (_) { return; }
          prepareRules(rules);
        });
      }
      var capable = !!(svg && svg.getAttribute('data-animation') === 'trace');
      var readerPaused = false;
      var suspensions = Object.create(null);
      var explicitOwner = '';
      var owner = '';
      var ownerToken = 0;
      var ownerCleanup = null;
      var lastEffectivePaused = null;
      var entryStarted = false;
      var entryPending = new Set();
      var flowCount = 0;
      var sequencePlan = null;
      // The authored plan runs at 1x; CSS times are stretched to the default 0.55x ambient pace.
      var AMBIENT_TIME_SCALE = 1 / 0.55;

      // Runtime decoration carries geometry and tree visibility only. Keep each
      // flow beside its authored edge so transforms, clipping and crossover
      // paint order apply.
      // Each renderer may declare a choreography that matches what its diagram
      // means. Relay (the default) sends a comet from each source when the
      // signal reaches it; stream adds a packet train for continuous data; walk
      // moves one token along the main state path; sequence plays messages in
      // authored order; sweep runs a playhead along a timeline; replay fills
      // waterfall spans in proportion to their measured time. Motion Governor
      // plans the timeline and per-element keyframes; viewer.css owns looks.
      var SVG_NS = 'http://www.w3.org/2000/svg';
      var choreography = svg ? (svg.getAttribute('data-motion-choreography') || 'relay') : 'relay';
      var RELAY = {
        speed: 280,
        minTravel: 0.42,
        maxTravel: 1.5,
        handoff: 0.1,
        dwell: 0.55,
        maxSpan: 9,
        land: 0.9,
        rest: 1.4,
        minCycle: 3.6
      };
      function stepOf(element, fallback) {
        var step = parseFloat(element && element.style ? element.style.getPropertyValue('--step') : '');
        return Number.isFinite(step) ? step : fallback;
      }
      function byStep(a, b) { return a.step - b.step || a.index - b.index; }
      function addWindow(windows, id, start, end, strong) {
        if (!id) return;
        (windows[id] = windows[id] || []).push({ start: start, end: end, strong: !!strong });
      }
      function planRelay(records, windows) {
        var arrive = Object.create(null);
        var seeded = Object.create(null);
        var targets = Object.create(null);
        records.forEach(function (record) { if (record.from !== record.to) targets[record.to] = true; });
        function seed(id) {
          if (arrive[id] !== undefined) return;
          arrive[id] = 0;
          seeded[id] = true;
        }
        function relax() {
          // Earliest arrival over a few dozen edges; a scan per settle keeps
          // cycles and fan-in deterministic without a priority queue.
          var settled = Object.create(null);
          for (;;) {
            var next = null;
            Object.keys(arrive).forEach(function (id) {
              if (!settled[id] && (next === null || arrive[id] < arrive[next])) next = id;
            });
            if (next === null) return;
            settled[next] = true;
            var depart = arrive[next] + (seeded[next] ? 0 : RELAY.handoff);
            records.forEach(function (record) {
              if (record.from !== next) return;
              var at = depart + record.travel;
              if (arrive[record.to] === undefined || at < arrive[record.to]) arrive[record.to] = at;
            });
          }
        }
        records.forEach(function (record) { if (!targets[record.from]) seed(record.from); });
        relax();
        for (;;) {
          // A closed cycle has no entry; start it at its earliest authored edge.
          var orphan = records.filter(function (record) { return arrive[record.from] === undefined; }).sort(byStep)[0];
          if (!orphan) break;
          seed(orphan.from);
          relax();
        }
        records.forEach(function (record) {
          record.depart = arrive[record.from] + (seeded[record.from] ? 0 : RELAY.handoff);
          record.active = true;
        });
        Object.keys(arrive).forEach(function (id) { addWindow(windows, id, arrive[id], arrive[id]); });
      }
      function planWalk(records, windows) {
        // A state machine is in one state at a time: follow the first authored
        // transition to an unvisited state and let the current state stay lit.
        var targets = Object.create(null);
        records.forEach(function (record) { if (record.from !== record.to) targets[record.to] = true; });
        var ordered = records.slice().sort(byStep);
        var start = (ordered.find(function (record) { return !targets[record.from]; }) || ordered[0]).from;
        var visited = Object.create(null);
        var current = start;
        var clock = 0;
        var enteredAt = 0;
        visited[start] = true;
        for (var hops = 0; hops < 16; hops += 1) {
          var next = ordered.find(function (record) { return record.from === current && !visited[record.to]; });
          if (!next) break;
          next.active = true;
          next.depart = clock + RELAY.dwell;
          addWindow(windows, current, enteredAt, next.depart, true);
          clock = next.depart + next.travel;
          enteredAt = clock;
          current = next.to;
          visited[current] = true;
        }
        addWindow(windows, current, enteredAt, enteredAt + 1.2, true);
      }
      function planSequence(records, windows) {
        var clock = 0;
        records.slice().sort(byStep).forEach(function (record) {
          record.active = true;
          record.depart = clock;
          clock += record.travel + RELAY.handoff;
          addWindow(windows, record.from, record.depart, record.depart);
          addWindow(windows, record.to, record.depart + record.travel, record.depart + record.travel);
        });
      }
      function scalePlan(records, windows, span) {
        var scale = span > RELAY.maxSpan ? RELAY.maxSpan / span : 1;
        if (scale === 1) return span;
        records.forEach(function (record) {
          if (!record.active) return;
          record.depart *= scale;
          record.travel *= scale;
        });
        Object.keys(windows).forEach(function (id) {
          windows[id].forEach(function (window) { window.start *= scale; window.end *= scale; });
        });
        return span * scale;
      }
      function nodeShapes() {
        var shapes = Object.create(null);
        Array.prototype.forEach.call(svg.querySelectorAll('[data-animate="node"]'), function (shape) {
          var wrapper = shape.closest('[data-node-id]');
          var id = wrapper ? wrapper.getAttribute('data-node-id') : '';
          if (id) (shapes[id] = shapes[id] || []).push(shape);
        });
        return shapes;
      }
      function sceneBounds(elements) {
        var box = null;
        elements.forEach(function (element) {
          var b = null;
          try { b = element.getBBox(); } catch (_) {}
          if (!b || !(b.width || b.height)) return;
          if (!box) box = { x: b.x, y: b.y, right: b.x + b.width, bottom: b.y + b.height };
          else {
            box.x = Math.min(box.x, b.x); box.y = Math.min(box.y, b.y);
            box.right = Math.max(box.right, b.x + b.width); box.bottom = Math.max(box.bottom, b.y + b.height);
          }
        });
        return box;
      }
      function overlay(tag, cls, attrs, parent, before) {
        var element = document.createElementNS(SVG_NS, tag);
        Object.keys(attrs).forEach(function (name) { element.setAttribute(name, attrs[name]); });
        element.setAttribute('class', 'ambient-edge-flow ' + cls);
        element.setAttribute('data-ambient-flow-overlay', 'true');
        element.setAttribute('aria-hidden', 'true');
        parent.insertBefore(element, before || null);
        return element;
      }
      // Timeline and waterfall share a playhead: a lit vertical rule and its
      // bloom travel the time axis linearly, because time is the subject.
      function addPlayhead(box, x0, x1, lead, sweep, extras) {
        var anchor = svg.querySelector('[data-node-id]');
        var parent = anchor ? anchor.parentNode : svg;
        var attrs = { x1: x0.toFixed(1), x2: x0.toFixed(1), y1: (box.y - 10).toFixed(1), y2: (box.bottom + 10).toFixed(1) };
        ['playhead-glow', 'playhead'].forEach(function (kind) {
          var line = overlay('line', 'ambient-flow-' + kind, attrs, parent, anchor);
          line.style.setProperty('--flow-name', 'archify-motion-playhead');
          extras.push(line);
        });
        extras.playhead = { distance: x1 - x0, lead: lead, sweep: sweep };
      }
      function planSweep(windows, extras) {
        var events = Array.prototype.filter.call(svg.querySelectorAll('[data-node-id][data-timeline-x]'), function (node) {
          return Number.isFinite(parseFloat(node.getAttribute('data-timeline-x')));
        });
        if (!events.length) return 0;
        var xs = events.map(function (node) { return parseFloat(node.getAttribute('data-timeline-x')); });
        var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs);
        var lead = 0.35;
        var sweep = Math.min(7, Math.max(3.2, events.length * 0.6));
        events.forEach(function (node, index) {
          var at = lead + (x1 > x0 ? (xs[index] - x0) / (x1 - x0) : 0) * sweep;
          addWindow(windows, node.getAttribute('data-node-id'), at, at + 0.35, true);
        });
        var box = sceneBounds(Array.prototype.slice.call(svg.querySelectorAll('[data-timeline-lane]')));
        if (box && x1 > x0) addPlayhead(box, x0, x1, lead, sweep, extras);
        return lead + sweep + 0.6;
      }
      function planReplay(windows, extras) {
        var spans = [];
        Array.prototype.forEach.call(svg.querySelectorAll('[data-node-id][data-waterfall-start]'), function (node) {
          var start = parseFloat(node.getAttribute('data-waterfall-start'));
          var end = parseFloat(node.getAttribute('data-waterfall-end'));
          var bar = node.querySelector('[data-animate="node"]');
          if (!bar || !Number.isFinite(start) || !(end >= start)) return;
          var width = parseFloat(bar.getAttribute('width'));
          var x = parseFloat(bar.getAttribute('x'));
          if (!(width > 0) || !Number.isFinite(x)) return;
          spans.push({ node: node, bar: bar, start: start, end: end, x: x, width: width });
        });
        if (!spans.length) return 0;
        var t0 = Math.min.apply(null, spans.map(function (span) { return span.start; }));
        var t1 = Math.max.apply(null, spans.map(function (span) { return span.end; }));
        if (!(t1 > t0)) return 0;
        var ruler = spans.reduce(function (best, span) { return span.end - span.start > best.end - best.start ? span : best; });
        var pxPerUnit = ruler.width / Math.max(ruler.end - ruler.start, 1e-9);
        var x0 = ruler.x - (ruler.start - t0) * pxPerUnit;
        var lead = 0.35;
        var replay = Math.min(6, Math.max(3.4, spans.length * 0.45));
        var at = function (t) { return lead + (t - t0) / (t1 - t0) * replay; };
        var settle = lead + replay + 0.9;
        spans.forEach(function (span) {
          var fill = overlay('rect', 'ambient-flow-fill', {
            x: span.bar.getAttribute('x'), y: span.bar.getAttribute('y'),
            width: span.bar.getAttribute('width'), height: span.bar.getAttribute('height'),
            rx: span.bar.getAttribute('rx') || '0'
          }, span.bar.parentNode, span.bar.nextSibling);
          var tone = /(?:^|\s)c-([a-z]+)(?:\s|$)/.exec(span.bar.getAttribute('class') || '');
          if (tone) fill.style.setProperty('--flow-fill', 'var(--' + tone[1] + '-stroke)');
          if (span.node.getAttribute('data-waterfall-status') && span.node.getAttribute('data-waterfall-status') !== 'ok') {
            fill.classList.add('ambient-flow-fill-failed');
          }
          fill.timing = { start: at(span.start), end: Math.max(at(span.end), at(span.start) + 0.08), settle: settle };
          extras.push(fill);
          addWindow(windows, span.node.getAttribute('data-node-id'), fill.timing.end, fill.timing.end);
        });
        var box = sceneBounds(spans.map(function (span) { return span.bar; }));
        if (box) addPlayhead(box, x0, x0 + (t1 - t0) * pxPerUnit, lead, replay, extras);
        return settle;
      }
      function writeKeyframes(records, windows, extras, cycle) {
        function at(seconds) {
          return (Math.min(100, Math.max(0, seconds / cycle * 100))).toFixed(3) + '%';
        }
        var ease = 'animation-timing-function: cubic-bezier(0.45, 0.05, 0.35, 1);';
        var rules = [
          '@keyframes archify-relay-ripple {',
          '  0% { r: 2px; opacity: var(--flow-peak, 0.6); }',
          '  ' + at(0.75) + ', 100% { r: 20px; opacity: 0; }',
          '}'
        ];
        records.forEach(function (record) {
          if (!record.active) return;
          var travel = record.travel;
          rules.push(
            '@keyframes archify-relay-comet-' + record.index + ' {',
            '  0% { stroke-dashoffset: calc(var(--flow-len, 0px) + var(--flow-shift, 0px)); opacity: 0; ' + ease + ' }',
            '  ' + at(Math.min(0.12, travel * 0.2)) + ' { opacity: var(--flow-peak, 0.9); }',
            '  ' + at(travel) + ' { stroke-dashoffset: var(--flow-shift, 0px); opacity: var(--flow-peak, 0.9); }',
            '  ' + at(travel + 0.16) + ', 100% { stroke-dashoffset: var(--flow-shift, 0px); opacity: 0; }',
            '}',
            // A solid wake draws the travelled path behind the head on the same
            // easing; a dashed wake only brightens its authored segments.
            '@keyframes archify-relay-wake-' + record.index + ' {',
            record.dashed
              ? '  0%, ' + at(travel * 0.3) + ' { opacity: 0; }'
              : '  0% { stroke-dashoffset: var(--flow-len, 0px); opacity: var(--flow-peak, 0.3); ' + ease + ' }',
            record.dashed
              ? '  ' + at(travel) + ' { opacity: var(--flow-peak, 0.3); }'
              : '  ' + at(travel) + ' { stroke-dashoffset: 0px; opacity: var(--flow-peak, 0.3); }',
            '  ' + at(travel + 0.9) + ', 100% { stroke-dashoffset: 0px; opacity: 0; }',
            '}'
          );
        });
        var glow = function (strong) {
          return 'filter: var(--ambient-node-base-filter,) drop-shadow(0 0 ' + (strong ? 14 : 10) + 'px var(--arrow-emphasis));';
        };
        var base = 'filter: var(--ambient-node-base-filter, none);';
        Object.keys(windows).forEach(function (id, index) {
          var merged = [];
          windows[id].slice().sort(function (a, b) { return a.start - b.start; }).forEach(function (window) {
            var peakEnd = Math.max(window.end, window.start + 0.42);
            var last = merged[merged.length - 1];
            if (last && window.start <= last.peakEnd + 0.78) {
              last.peakEnd = Math.max(last.peakEnd, peakEnd);
              last.strong = last.strong || window.strong;
            } else merged.push({ start: window.start, peakEnd: peakEnd, strong: window.strong });
          });
          var frames = ['  0%, 100% { ' + base + ' }'];
          merged.forEach(function (window) {
            frames.push(
              '  ' + at(window.start) + ' { ' + base + ' }',
              '  ' + at(window.start + 0.12) + ', ' + at(window.peakEnd) + ' { ' + glow(window.strong) + ' }',
              '  ' + at(window.peakEnd + 0.78) + ' { ' + base + ' }'
            );
          });
          rules.push('@keyframes archify-relay-node-' + index + ' {', frames.join('\n'), '}');
          windows[id].keyframes = 'archify-relay-node-' + index;
        });
        if (extras.playhead) {
          var p = extras.playhead;
          rules.push(
            '@keyframes archify-motion-playhead {',
            '  0% { transform: translateX(0px); opacity: 0; }',
            '  ' + at(Math.max(0.05, p.lead - 0.2)) + ' { transform: translateX(0px); opacity: 0; }',
            '  ' + at(p.lead) + ' { transform: translateX(0px); opacity: var(--flow-peak, 0.9); }',
            '  ' + at(p.lead + p.sweep) + ' { transform: translateX(' + p.distance.toFixed(1) + 'px); opacity: var(--flow-peak, 0.9); }',
            '  ' + at(p.lead + p.sweep + 0.45) + ', 100% { transform: translateX(' + p.distance.toFixed(1) + 'px); opacity: 0; }',
            '}'
          );
        }
        extras.forEach(function (element, index) {
          if (!element.timing) return;
          var t = element.timing;
          rules.push(
            '@keyframes archify-replay-fill-' + index + ' {',
            '  0%, ' + at(t.start) + ' { transform: scaleX(0); opacity: var(--flow-peak, 0.4); }',
            '  ' + at(t.end) + ', ' + at(t.settle) + ' { transform: scaleX(1); opacity: var(--flow-peak, 0.4); }',
            '  ' + at(t.settle + 0.7) + ', 100% { transform: scaleX(1); opacity: 0; }',
            '}'
          );
          element.style.setProperty('--flow-name', 'archify-replay-fill-' + index);
        });
        var style = document.createElement('style');
        style.setAttribute('data-ambient-flow-keyframes', 'true');
        style.textContent = rules.join('\n');
        document.head.appendChild(style);
      }
      function createFlows() {
        var records = [];
        Array.prototype.forEach.call(svg.querySelectorAll('path[data-animate="edge"]'), function (shape, index) {
          var d = shape.getAttribute('data-motion-path') || shape.getAttribute('d');
          if (!d) return;
          var anchor = shape;
          // Tree Branches initializes after these overlays and includes their
          // inherited ancestors in its existing collapse/expand lifecycle.
          function tagOverlay(flow) {
            flow.setAttribute('data-ambient-flow-overlay', 'true');
            flow.setAttribute('aria-hidden', 'true');
            if (shape.hasAttribute('data-tree-ancestors')) {
              flow.setAttribute('data-tree-ancestors', shape.getAttribute('data-tree-ancestors'));
            }
          }
          function addPath(cls) {
            var flow = document.createElementNS(SVG_NS, 'path');
            flow.setAttribute('d', d);
            ['transform', 'mask', 'clip-path', 'vector-effect'].forEach(function (name) {
              if (shape.hasAttribute(name)) flow.setAttribute(name, shape.getAttribute(name));
            });
            flow.setAttribute('class', 'ambient-edge-flow ambient-flow-' + cls);
            tagOverlay(flow);
            shape.parentNode.insertBefore(flow, anchor.nextSibling);
            anchor = flow;
            return flow;
          }
          var wake = addPath('wake');
          var len = 0;
          try { len = wake.getTotalLength(); } catch (_) {}
          if (!(len > 0)) {
            wake.remove();
            return;
          }
          var record = {
            index: records.length,
            shape: shape,
            len: len,
            from: shape.getAttribute('data-edge-from') || shape.getAttribute('data-composition-edge-from') || '',
            to: shape.getAttribute('data-edge-to') || shape.getAttribute('data-composition-edge-to') || '',
            step: stepOf(shape, index),
            travel: Math.min(RELAY.maxTravel, Math.max(RELAY.minTravel, len / RELAY.speed)),
            depart: 0,
            active: false,
            layers: []
          };
          records.push(record);
          // Dashed authored lines keep their dash language through the relay:
          // the wake brightens only the authored segments and never fills the
          // gaps back into a solid line.
          var authoredDash = '';
          try { authoredDash = window.getComputedStyle(shape).strokeDasharray; } catch (_) {}
          record.dashed = !!(authoredDash && authoredDash !== 'none');
          wake.style.setProperty('--flow-dasharray', record.dashed ? authoredDash : len.toFixed(1) + ' ' + len.toFixed(1));
          // Absolute caps keep the comet a slim streak on long edges instead
          // of growing into a bright slab; the tail disintegrates into a
          // sparkle of fragments behind the head, and --flow-shift trails
          // each layer behind the head tip by its own length.
          var headLen = Math.min(14, Math.max(7, len * 0.03));
          var haloLen = Math.min(22, Math.max(12, len * 0.07));
          var trail = len >= 120
            ? { pattern: '2.5 2 4 3 5.5 4.5 8 ' + (len - 30).toFixed(1), length: 30 }
            : (len >= 60
              ? { pattern: '3 3 7 ' + (len - 13).toFixed(1), length: 13 }
              : { pattern: '5 ' + Math.max(4, len - 5).toFixed(1), length: 5 });
          record.layers.push(
            { flow: wake, kind: 'wake', dash: len, shift: 0 },
            { flow: addPath('glow'), kind: 'comet', dash: haloLen, shift: (haloLen - headLen) / 2 },
            { flow: addPath('halo'), kind: 'comet', dash: haloLen, shift: (haloLen - headLen) / 2 },
            { flow: addPath('tail'), kind: 'comet', dash: trail.length, shift: trail.length - headLen, dasharray: trail.pattern },
            { flow: addPath('head'), kind: 'comet', dash: headLen, shift: 0 }
          );
          if (choreography === 'stream') {
            // A packet train behind the comet reads as a continuous stream.
            [1, 2, 3].forEach(function (order) {
              record.layers.push({ flow: addPath('head packet'), kind: 'comet', dash: Math.max(4, headLen * 0.55), shift: 0, packet: order });
            });
          }
          // The ripple lands where the comet does; keep it out of the edge's
          // mask so it can bloom over the node boundary.
          var end = null;
          try { end = wake.getPointAtLength(len); } catch (_) {}
          if (end) {
            var ripple = document.createElementNS(SVG_NS, 'circle');
            ripple.setAttribute('cx', end.x.toFixed(1));
            ripple.setAttribute('cy', end.y.toFixed(1));
            ripple.setAttribute('r', '2');
            if (shape.hasAttribute('transform')) ripple.setAttribute('transform', shape.getAttribute('transform'));
            ripple.setAttribute('class', 'ambient-edge-flow ambient-flow-ripple');
            tagOverlay(ripple);
            shape.parentNode.insertBefore(ripple, anchor.nextSibling);
            record.ripple = ripple;
          }
        });
        var windows = Object.create(null);
        var extras = [];
        var span = 0;
        if (choreography === 'sweep') span = planSweep(windows, extras);
        else if (choreography === 'replay') span = planReplay(windows, extras);
        else if (records.length) {
          var linked = records.filter(function (record) { return record.from && record.to; });
          if (choreography === 'sequence' || linked.length < records.length) planSequence(records, windows);
          else if (choreography === 'walk') planWalk(records, windows);
          else planRelay(records, windows);
          span = records.reduce(function (max, record) {
            return record.active ? Math.max(max, record.depart + record.travel) : max;
          }, 0);
          span = scalePlan(records, windows, span);
        }
        records.forEach(function (record) {
          if (record.active) return;
          record.layers.forEach(function (layer) { layer.flow.remove(); });
          if (record.ripple) record.ripple.remove();
        });
        var active = records.filter(function (record) { return record.active; });
        if (!active.length && !extras.length) return;
        var cycle = Math.max(RELAY.minCycle, span + RELAY.land + RELAY.rest);
        if (choreography === 'sequence') {
          sequencePlan = {
            cycle: cycle,
            edges: new Map(active.map(function (record) {
              return [record.shape, { depart: record.depart, travel: record.travel }];
            })),
            nodes: windows
          };
        }
        writeKeyframes(active, windows, extras, cycle);
        var duration = (cycle * AMBIENT_TIME_SCALE).toFixed(3) + 's';
        svg.style.setProperty('--flow-cycle', duration);
        html.style.setProperty('--flow-cycle-chrome', duration);
        active.forEach(function (record) {
          var gap = Math.min(0.22, record.travel * 0.28);
          record.layers.forEach(function (layer) {
            var flow = layer.flow;
            flow.style.setProperty('--flow-len', record.len.toFixed(1) + 'px');
            flow.style.setProperty('--flow-delay', ((record.depart + (layer.packet || 0) * gap) * AMBIENT_TIME_SCALE).toFixed(3) + 's');
            flow.style.setProperty('--flow-dash', layer.dash.toFixed(1) + 'px');
            flow.style.setProperty('--flow-shift', layer.shift.toFixed(1) + 'px');
            flow.style.setProperty('--flow-name', 'archify-relay-' + layer.kind + '-' + record.index);
            if (layer.dasharray) flow.style.setProperty('--flow-dasharray', layer.dasharray);
          });
          if (record.ripple) {
            record.ripple.style.setProperty('--flow-delay', ((record.depart + record.travel) * AMBIENT_TIME_SCALE).toFixed(3) + 's');
            record.ripple.style.setProperty('--flow-name', 'archify-relay-ripple');
          }
        });
        var shapes = nodeShapes();
        Object.keys(windows).forEach(function (id) {
          (shapes[id] || []).forEach(function (shape) {
            shape.style.setProperty('--flow-node-name', windows[id].keyframes);
          });
        });
        flowCount = active.length + extras.length;
      }
      function settleEntry() {
        entryPending.clear();
        svg.removeEventListener('animationend', onEntryBoundary, true);
        svg.removeEventListener('animationcancel', onEntryBoundary, true);
        html.setAttribute('data-ambient-entry', 'settled');
      }
      function onEntryBoundary(event) {
        if (!entryPending.has(event.target)) return;
        // The entrance settles only when each node's pulse finishes; the
        // shorter fade-rise enter animation may end first without ending it.
        if (event.animationName && !/node-pulse/.test(event.animationName)) return;
        entryPending.delete(event.target);
        if (!entryPending.size) settleEntry();
      }
      function renderAmbient(suppressed) {
        html.setAttribute('data-ambient-motion', flowCount ? (suppressed ? 'paused' : 'running') : 'empty');
        if (suppressed) {
          entryStarted = true;
          settleEntry();
        } else if (!entryStarted) {
          entryStarted = true;
          entryPending = new Set(Array.prototype.slice.call(svg.querySelectorAll('[data-animate="node"]')));
          if (!entryPending.size) settleEntry();
          else {
            svg.addEventListener('animationend', onEntryBoundary, true);
            svg.addEventListener('animationcancel', onEntryBoundary, true);
            html.setAttribute('data-ambient-entry', 'running');
          }
        }
      }

      function readStored() {
        try { return localStorage.getItem(STORAGE_KEY); } catch (_) { return null; }
      }
      function writeStored() {
        try {
          if (readerPaused) localStorage.removeItem(STORAGE_KEY);
          else localStorage.setItem(STORAGE_KEY, 'live');
        } catch (_) {}
      }
      function reducedMotion() {
        return !rendering && !!(motionQuery && motionQuery.matches);
      }
      function hasSuspension() {
        return Object.keys(suspensions).length > 0;
      }
      function effectivePaused() {
        return readerPaused || reducedMotion() || hasSuspension();
      }
      function ownerLabel(value) {
        if (value === 'route') return viewerText('viewer.owner.route');
        if (value === 'lens') return viewerText('viewer.owner.lens');
        if (value === 'relationship') return viewerText('viewer.owner.relationship');
        if (value === 'intent') return viewerText('viewer.owner.intent');
        if (value === 'focus') return viewerText('viewer.owner.focus');
        if (value === 'legend') return viewerText('viewer.owner.legend');
        return viewerText('viewer.owner.reader');
      }
      function render() {
        if (!capable) return;
        var systemPaused = reducedMotion();
        var paused = effectivePaused();
        html.setAttribute('data-motion', paused ? 'still' : 'live');
        renderAmbient(paused || owner || html.hasAttribute('data-embed') || html.hasAttribute('data-share-playback') || html.hasAttribute('data-document-hidden'));
        btn.setAttribute('aria-pressed', paused ? 'false' : 'true');
        btn.disabled = systemPaused;
        label.textContent = viewerText(paused ? 'viewer.motion.still' : 'viewer.motion.live');
        if (paused && lastEffectivePaused !== true && Archify.routeProbe && Archify.routeProbe.isJourneyPlaying && Archify.routeProbe.isJourneyPlaying()) {
          Archify.routeProbe.pauseJourney({ preserveElapsed: true, reason: systemPaused ? 'reduced-motion' : (hasSuspension() ? 'hidden' : 'still') });
        }
        lastEffectivePaused = paused;
        if (Archify.routeProbe && typeof Archify.routeProbe.syncMotion === 'function') Archify.routeProbe.syncMotion();
        if (systemPaused) {
          btn.setAttribute('aria-label', viewerText('viewer.motion.reduced'));
          btn.title = viewerText('viewer.motion.reduced');
        } else if (hasSuspension()) {
          btn.setAttribute('aria-label', viewerText('viewer.motion.hidden'));
          btn.title = viewerText('viewer.motion.hidden');
        } else if (paused) {
          btn.setAttribute('aria-label', viewerText('viewer.motion.resume'));
          btn.title = viewerText('viewer.motion.resume');
        } else if (owner) {
          btn.setAttribute('aria-label', viewerText('viewer.motion.yielding', { owner: ownerLabel(owner) }));
          btn.title = viewerText('viewer.motion.yielding.title', { owner: ownerLabel(owner) });
        } else {
          btn.setAttribute('aria-label', viewerText('viewer.motion.pause'));
          btn.title = viewerText('viewer.motion.pause');
        }
      }
      function setPaused(next, options) {
        options = options || {};
        readerPaused = !!next;
        if (options.persist !== false) writeStored();
        render();
        return readerPaused;
      }
      function publishOwner() {
        owner = explicitOwner || deriveOwner();
        if (owner) html.setAttribute('data-motion-owner', owner);
        else html.removeAttribute('data-motion-owner');
        render();
        return owner;
      }
      function deriveOwner() {
        if (!svg) return '';
        if (svg.hasAttribute('data-route-picking') || svg.hasAttribute('data-route-active')) return 'route';
        if (svg.hasAttribute('data-lens-active')) return 'lens';
        if (svg.hasAttribute('data-relationship-preview-active')) return 'relationship';
        if (svg.hasAttribute('data-intent-trace-active')) return 'intent';
        if (svg.hasAttribute('data-focus-active')) return 'focus';
        if (svg.hasAttribute('data-legend-preview-active')) return 'legend';
        return '';
      }
      function clearClaim(preempted) {
        var cleanup = ownerCleanup;
        ownerCleanup = null;
        explicitOwner = '';
        if (preempted && cleanup) {
          try { cleanup(); } catch (_) {}
        }
      }
      function claim(next, cleanup) {
        if (!capable || !next) return 0;
        clearClaim(true);
        ownerToken += 1;
        explicitOwner = next;
        ownerCleanup = typeof cleanup === 'function' ? cleanup : null;
        publishOwner();
        return ownerToken;
      }
      function release(token) {
        if (!capable || token !== ownerToken || !explicitOwner) return false;
        clearClaim(false);
        ownerToken += 1;
        publishOwner();
        return true;
      }
      function suspend(reason) {
        var key = String(reason || 'runtime');
        var active = true;
        suspensions[key] = (suspensions[key] || 0) + 1;
        render();
        return function () {
          if (!active) return false;
          active = false;
          if (suspensions[key] > 1) suspensions[key] -= 1;
          else delete suspensions[key];
          render();
          return true;
        };
      }
      function syncVisibility() {
        if (document.hidden && !rendering) {
          suspensions.visibility = true;
          html.setAttribute('data-document-hidden', 'true');
        } else {
          delete suspensions.visibility;
          html.removeAttribute('data-document-hidden');
        }
        render();
      }

      if (!capable) {
        btn.hidden = true;
        html.removeAttribute('data-motion-capable');
        html.removeAttribute('data-motion');
        html.removeAttribute('data-motion-owner');
        html.removeAttribute('data-ambient-motion');
        html.removeAttribute('data-ambient-entry');
        return {
          capable: false,
          pause: function () { return false; },
          resume: function () { return false; },
          toggle: function () { return false; },
          setMode: function () { return 'still'; },
          mode: function () { return 'still'; },
          claim: function () { return 0; },
          release: function () { return false; },
          suspend: function () { return function () { return false; }; },
          isPaused: function () { return true; },
          reducedMotion: reducedMotion,
          owner: function () { return ''; }
        };
      }

      createFlows();
      html.setAttribute('data-motion-capable', 'true');
      btn.hidden = false;
      readerPaused = readStored() !== 'live';
      btn.addEventListener('click', function () { setPaused(!readerPaused); });
      if (motionQuery) {
        if (typeof motionQuery.addEventListener === 'function') motionQuery.addEventListener('change', render);
        else if (typeof motionQuery.addListener === 'function') motionQuery.addListener(render);
      }
      document.addEventListener('visibilitychange', syncVisibility);
      if (typeof MutationObserver !== 'undefined') {
        var contextObserver = new MutationObserver(render);
        contextObserver.observe(html, { attributes: true, attributeFilter: ['data-embed', 'data-share-playback'] });
      }
      if (document.documentElement.getAttribute('data-embed') !== 'true' && typeof MutationObserver !== 'undefined' && typeof Node !== 'undefined' && svg instanceof Node) {
        var ownerObserver = new MutationObserver(function () { publishOwner(); });
        ownerObserver.observe(svg, {
          attributes: true,
          attributeFilter: [
            'data-route-picking', 'data-route-active',
            'data-lens-active', 'data-relationship-preview-active', 'data-intent-trace-active',
            'data-focus-active', 'data-legend-preview-active'
          ]
        });
      }
      syncVisibility();
      publishOwner();
      render();

      return {
        capable: true,
        timeScale: AMBIENT_TIME_SCALE,
        sequenceRecordingPlan: function () { return sequencePlan; },
        pause: function () { return setPaused(true); },
        resume: function () { return setPaused(false); },
        toggle: function () { return setPaused(!readerPaused); },
        setMode: function (next, options) {
          setPaused(next === 'still', options);
          return effectivePaused() ? 'still' : 'live';
        },
        mode: function () { return effectivePaused() ? 'still' : 'live'; },
        claim: claim,
        release: release,
        suspend: suspend,
        isPaused: effectivePaused,
        reducedMotion: reducedMotion,
        owner: function () { return owner; }
      };
    })();


    /* Authored node explanations are passport-only prose. They are read from
       one JSON block outside the SVG, so canonical exports stay free of them,
       and an artifact without explanations carries no block at all. */
    Archify.explanations = (function () {
      var element = document.getElementById('archify-explanations-data');
      var payload = null;
      if (element) {
        try {
          var parsed = JSON.parse(element.textContent || 'null');
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) payload = parsed;
        } catch (_) {}
      }
      return {
        node: function (id) {
          var value = payload && Object.prototype.hasOwnProperty.call(payload, id) ? payload[id] : null;
          return typeof value === 'string' && value.trim() ? value : null;
        },
        count: function () { return payload ? Object.keys(payload).length : 0; }
      };
    })();
    /* Message and flow payloads are reader-only review context keyed by the
       relationship's data-edge-id. They live in one JSON block outside the SVG
       so canonical exports never carry them. */
    Archify.payloads = (function () {
      var element = document.getElementById('archify-payloads-data');
      var payloads = null;
      if (element) {
        try {
          var parsed = JSON.parse(element.textContent || 'null');
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) payloads = parsed;
        } catch (_) {}
      }
      return {
        edge: function (id) {
          var value = payloads && id && Object.prototype.hasOwnProperty.call(payloads, id) ? payloads[id] : null;
          return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
        },
        count: function () { return payloads ? Object.keys(payloads).length : 0; }
      };
    })();
    /* Verified repository evidence is emitted only after the renderer checks
       the authored GitHub revision, source blobs, and optional line ranges
       against the explicit --repo-root. It remains outside the SVG so every
       canonical visual export stays free of repository paths. */
    Archify.sourceEvidence = (function () {
      var element = document.getElementById('archify-source-evidence-data');
      var payload = null;
      if (element) {
        try {
          var parsed = JSON.parse(element.textContent || 'null');
          if (parsed && parsed.verified === true && parsed.repository && parsed.nodes) payload = parsed;
        } catch (_) {}
      }
      // Claim keys are authored relationship indices, including parallel
      // arrows without IDs. Node claims never enter this index.
      var relationships = new Map();
      if (payload && Array.isArray(payload.claims)) payload.claims.forEach(function (claim) {
        if (claim && typeof claim.edgeKey === 'string' && Array.isArray(claim.sources)) {
          relationships.set(claim.edgeKey, claim.sources);
        }
      });
      // Keep verified evidence discoverable to screen readers without adding
      // visual marks. Restore first so repeated initialization never appends
      // another count or retains one after evidence becomes unavailable.
      var svg = document.querySelector('.diagram-container svg');
      if (svg) Array.prototype.forEach.call(svg.querySelectorAll('[data-node-id]'), function (node) {
        if (node.hasAttribute('data-source-evidence-count')) {
          var savedLabel = node.getAttribute('data-source-evidence-original-label');
          if (savedLabel == null) node.removeAttribute('aria-label');
          else node.setAttribute('aria-label', savedLabel);
          node.removeAttribute('data-source-evidence-count');
          node.removeAttribute('data-source-evidence-original-label');
        }
        var sources = payload && payload.nodes[node.getAttribute('data-node-id')];
        if (!Array.isArray(sources) || !sources.length) return;
        var originalLabel = node.getAttribute('aria-label');
        node.setAttribute('data-source-evidence-count', String(sources.length));
        if (originalLabel != null) node.setAttribute('data-source-evidence-original-label', originalLabel);
        node.setAttribute('aria-label', (originalLabel ? originalLabel + ', ' : '') +
          viewerCount('viewer.passport.sourceCount', sources.length));
      });
      return {
        available: function () { return Boolean(payload); },
        repository: function () { return payload ? payload.repository : null; },
        relationship: function (key) { return (relationships.get(String(key)) || []).slice(); },
        node: function (id) {
          var sources = payload && payload.nodes ? payload.nodes[id] : null;
          return Array.isArray(sources) ? sources.slice() : [];
        }
      };
    })();

    /* ============================================================
       Tree Branches — expand/collapse for hierarchy diagrams. The renderer
       lays out the complete tree once and tags every node, link, and toggle
       with its ancestors; collapsing only hides descendants, so visible nodes
       never move and the reader keeps their place. Selecting a hidden node
       through Finder, Outline, or a shared link expands its ancestors. Export
       always writes the complete tree (see Export Cleanup).
       ============================================================ */
    Archify.treeBranches = (function () {
      var svg = document.querySelector('.diagram-container > svg[data-tree-ui]');
      if (!svg) return { active: false };
      var collapsed = Object.create(null);
      var toggles = Object.create(null);
      Array.prototype.forEach.call(svg.querySelectorAll('[data-tree-toggle]'), function (toggle) {
        toggles[toggle.getAttribute('data-tree-toggle')] = toggle;
      });
      var expandAll = svg.querySelector('[data-tree-expand-all]');

      function ancestors(el) {
        return (el.getAttribute('data-tree-ancestors') || '').split(' ').filter(Boolean);
      }

      function apply() {
        Array.prototype.forEach.call(svg.querySelectorAll('[data-tree-ancestors]'), function (el) {
          var hidden = ancestors(el).some(function (id) { return collapsed[id]; });
          if (hidden) el.setAttribute('data-tree-hidden', '');
          else el.removeAttribute('data-tree-hidden');
        });
        var any = false;
        Object.keys(toggles).forEach(function (id) {
          var toggle = toggles[id];
          var isCollapsed = Boolean(collapsed[id]);
          any = any || isCollapsed;
          toggle.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');
          toggle.setAttribute('aria-label', toggle.getAttribute(isCollapsed ? 'data-tree-label-expand' : 'data-tree-label-collapse') || '');
          var node = svg.querySelector('[data-node-id="' + id + '"]');
          if (node) {
            if (isCollapsed) node.setAttribute('data-tree-collapsed', '');
            else node.removeAttribute('data-tree-collapsed');
          }
        });
        if (any) svg.setAttribute('data-tree-any-collapsed', '');
        else svg.removeAttribute('data-tree-any-collapsed');
      }

      function setCollapsed(id, value) {
        if (!toggles[id]) return false;
        if (value) collapsed[id] = true;
        else delete collapsed[id];
        apply();
        return true;
      }

      function toggle(id) { return setCollapsed(id, !collapsed[id]); }

      // Reveal a node by expanding every collapsed ancestor; nothing else moves.
      function reveal(id) {
        var node = svg.querySelector('[data-node-id="' + id + '"]');
        if (!node) return false;
        var changed = false;
        ancestors(node).forEach(function (ancestor) {
          if (collapsed[ancestor]) { delete collapsed[ancestor]; changed = true; }
        });
        if (changed) apply();
        return changed;
      }

      function restoreAll() {
        collapsed = Object.create(null);
        apply();
      }

      function activate(event) {
        var target = event.target.closest('[data-tree-toggle], [data-tree-expand-all]');
        if (!target || !svg.contains(target)) return false;
        event.preventDefault();
        event.stopPropagation();
        if (target.hasAttribute('data-tree-expand-all')) {
          restoreAll();
          var root = svg.querySelector('[data-tree-toggle]:not([data-tree-ancestors])');
          if (root) root.focus();
        } else {
          toggle(target.getAttribute('data-tree-toggle'));
          target.focus();
        }
        return true;
      }

      // Capture phase so the canvas focus handler never treats a toggle press
      // as a background click that clears the current focus.
      svg.addEventListener('click', activate, true);
      svg.addEventListener('keydown', function (event) {
        if (event.key === 'Enter' || event.key === ' ') { activate(event); return; }
        var node = event.target.closest('[data-node-id]');
        if (!node || !svg.contains(node)) return;
        var id = node.getAttribute('data-node-id');
        // Arrow keys follow the tree convention: left collapses, right expands.
        if (event.key === 'ArrowLeft' && toggles[id] && !collapsed[id]) { event.preventDefault(); setCollapsed(id, true); }
        else if (event.key === 'ArrowRight' && collapsed[id]) { event.preventDefault(); setCollapsed(id, false); }
      }, true);

      // Focus reveals ancestors synchronously before positioning its lens.
      // The observer also covers paths that change pressed state directly.
      new MutationObserver(function (records) {
        records.forEach(function (record) {
          var el = record.target;
          if (el.hasAttribute && el.hasAttribute('data-tree-hidden') && el.getAttribute('aria-pressed') === 'true') {
            reveal(el.getAttribute('data-node-id'));
          }
        });
      }).observe(svg, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'] });

      Object.keys(toggles).forEach(function (id) {
        if (toggles[id].hasAttribute('data-tree-initially-collapsed')) collapsed[id] = true;
      });
      apply();

      return {
        active: true,
        toggle: toggle,
        collapse: function (id) { return setCollapsed(id, true); },
        expand: function (id) { return setCollapsed(id, false); },
        reveal: reveal,
        restoreAll: restoreAll,
        collapsedIds: function () { return Object.keys(collapsed); },
        expandAllControl: expandAll
      };
    })();


    /* ============================================================
       Explore — stable-ID neighborhood focus + dependency-free pan/zoom.
       Renderer IDs become deep-linkable semantic hooks without turning the
       standalone artifact into a canvas editor.
       ============================================================ */
    Archify.focus = (function () {
      var html = document.documentElement;
      var container = document.querySelector('.diagram-container');
      var svg = container.querySelector('svg');
      var chip = document.getElementById('focus-chip');
      var label = document.getElementById('focus-label');
      var detail = document.getElementById('focus-detail');
      var kind = document.getElementById('focus-kind');
      var context = document.getElementById('focus-context');
      var tag = document.getElementById('focus-tag');
      var semanticId = document.getElementById('focus-id');
      var evidence = document.getElementById('focus-evidence');
      var repositoryLink = document.getElementById('focus-repository');
      var evidenceLinks = document.getElementById('focus-evidence-links');
      var summary = document.getElementById('focus-summary');
      var reachSection = document.getElementById('focus-reach');
      var reachStatus = document.getElementById('focus-reach-status');
      var upstreamBtn = document.getElementById('btn-reach-upstream');
      var downstreamBtn = document.getElementById('btn-reach-downstream');
      var upstreamCount = document.getElementById('focus-reach-upstream-count');
      var downstreamCount = document.getElementById('focus-reach-downstream-count');
      var relationshipList = document.getElementById('relationship-lens-list');
      var copyBtn = document.getElementById('btn-focus-copy');
      var explainBtn = document.getElementById('btn-focus-explain');
      var explanationFace = document.getElementById('focus-explanation');
      var explanationTitle = document.getElementById('focus-explanation-title');
      var explanationBody = document.getElementById('focus-explanation-body');
      var explanationBack = document.getElementById('focus-explanation-back');
      var explanationBaseHeight = 0;
      var relationsBtn = document.getElementById('btn-focus-relations');
      var clearBtn = document.getElementById('btn-focus-clear');
      var parentBackBar = document.getElementById('parent-back-bar');
      var parentBackBtn = document.getElementById('btn-parent-back');
      var drilldownsSection = document.getElementById('focus-drilldowns');
      var drilldownsList = document.getElementById('focus-drilldowns-list');
      var payloadSection = document.getElementById('focus-payload');
      var payloadRole = document.getElementById('focus-payload-role');
      var payloadType = document.getElementById('focus-payload-type');
      var payloadSummary = document.getElementById('focus-payload-summary');
      var payloadStatus = document.getElementById('focus-payload-status');
      var payloadBody = document.getElementById('focus-payload-body');
      var moveBtn = document.getElementById('btn-focus-move');
      var activeIds = [];
      var hoveredRelationship = null;
      var focusedRelationship = null;
      var pinnedRelationship = null;
      var pinnedRelationshipKey = null;
      var activeRelationshipPreview = null;
      var relationshipHitOverlay = null;
      var relationshipHitTargets = [];
      var directPreviewTimer = null;
      var lensDrag = null;
      var lensDragClickPointer = null;
      var manualLensPosition = null;
      var reachabilityMode = null;
      var activeReachability = null;
      var svgNamespace = 'http://www.w3.org/2000/svg';
      var reducedMotionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
      var finePointerQuery = window.matchMedia ? window.matchMedia('(hover: hover) and (pointer: fine)') : null;

      function nodes() {
        return Array.prototype.slice.call(svg.querySelectorAll('[data-node-id]'));
      }
      function edges() {
        return Array.prototype.slice.call(svg.querySelectorAll('[data-edge-from][data-edge-to]'));
      }
      function nodeLabel(node, fallback) {
        return node.getAttribute('data-node-label') || (node.getAttribute('aria-label') || fallback).replace(/^Focus\s+/, '');
      }
      function reachabilityRelationships() {
        var seen = Object.create(null);
        var relationships = [];
        edges().forEach(function (edge) {
          var from = edge.getAttribute('data-edge-from');
          var to = edge.getAttribute('data-edge-to');
          var key = edge.getAttribute('data-edge-key') || (from + '\u0000' + to + '\u0000' + (edge.getAttribute('data-edge-label') || ''));
          if (!from || !to || seen[key]) return;
          seen[key] = true;
          relationships.push({ key: key, from: from, to: to });
        });
        return relationships;
      }
      function computeReachability(originId, direction, relationships) {
        if (typeof originId !== 'string' || !originId ||
            (direction !== 'upstream' && direction !== 'downstream') ||
            !Array.isArray(relationships)) return null;
        var records = [];
        var seenKeys = Object.create(null);
        relationships.forEach(function (relationship, index) {
          if (!relationship || typeof relationship.from !== 'string' || !relationship.from ||
              typeof relationship.to !== 'string' || !relationship.to) return;
          var key = typeof relationship.key === 'string' && relationship.key
            ? relationship.key : String(index);
          if (seenKeys[key]) return;
          seenKeys[key] = true;
          records.push({ key: key, from: relationship.from, to: relationship.to });
        });

        var depths = Object.create(null);
        var order = [];
        var queue = [originId];
        depths[originId] = 0;
        for (var cursor = 0; cursor < queue.length; cursor += 1) {
          var current = queue[cursor];
          records.forEach(function (relationship) {
            var next = null;
            if (direction === 'downstream' && relationship.from === current) next = relationship.to;
            else if (direction === 'upstream' && relationship.to === current) next = relationship.from;
            if (next == null || Object.prototype.hasOwnProperty.call(depths, next)) return;
            depths[next] = depths[current] + 1;
            queue.push(next);
          });
        }
        queue.forEach(function (id) { order.push(id); });

        var edgeKeys = [];
        records.forEach(function (relationship) {
          if (Object.prototype.hasOwnProperty.call(depths, relationship.from) &&
              Object.prototype.hasOwnProperty.call(depths, relationship.to)) edgeKeys.push(relationship.key);
        });
        var maxDepth = order.reduce(function (maximum, id) {
          return Math.max(maximum, depths[id]);
        }, 0);
        return {
          direction: direction,
          originId: originId,
          nodeIds: order,
          edgeKeys: edgeKeys,
          depths: depths,
          maxDepth: maxDepth
        };
      }
      function reachabilityFor(id, direction) {
        return computeReachability(id, direction, reachabilityRelationships());
      }
      function resetReachabilityButtons() {
        upstreamBtn.setAttribute('aria-pressed', 'false');
        downstreamBtn.setAttribute('aria-pressed', 'false');
      }
      function clearReachability(options) {
        options = options || {};
        reachabilityMode = null;
        activeReachability = null;
        svg.removeAttribute('data-reach-active');
        chip.removeAttribute('data-reach-mode');
        nodes().forEach(function (node) {
          node.removeAttribute('data-reach-match');
          node.removeAttribute('data-reach-origin');
          node.removeAttribute('data-reach-depth');
        });
        edges().forEach(function (edge) {
          edge.removeAttribute('data-reach-match');
          edge.removeAttribute('data-reach-depth');
        });
        resetReachabilityButtons();
        reachStatus.textContent = '';
        reachStatus.hidden = true;
        if (Archify.exportMenu && typeof Archify.exportMenu.syncReachShare === 'function') {
          Archify.exportMenu.syncReachShare();
        }
        if (options.updateUrl === true && activeIds.length === 1) {
          try {
            history.replaceState(null, '', location.pathname + location.search + '#focus=' + encodeURIComponent(activeIds[0]));
          } catch (_) {}
        }
      }
      function renderReachabilityControls(id) {
        var upstream = reachabilityFor(id, 'upstream');
        var downstream = reachabilityFor(id, 'downstream');
        var upstreamReach = upstream ? Math.max(0, upstream.nodeIds.length - 1) : 0;
        var downstreamReach = downstream ? Math.max(0, downstream.nodeIds.length - 1) : 0;
        upstreamCount.textContent = String(upstreamReach);
        downstreamCount.textContent = String(downstreamReach);
        upstreamBtn.disabled = upstreamReach === 0;
        downstreamBtn.disabled = downstreamReach === 0;
        upstreamBtn.setAttribute('aria-label', upstreamReach
          ? viewerCount('viewer.passport.reach.upstream', upstreamReach)
          : viewerText('viewer.passport.reach.noUpstream'));
        downstreamBtn.setAttribute('aria-label', downstreamReach
          ? viewerCount('viewer.passport.reach.downstream', downstreamReach)
          : viewerText('viewer.passport.reach.noDownstream'));
        reachSection.hidden = false;
      }
      function applyReachability(direction, options) {
        options = options || {};
        if (activeIds.length !== 1 || (direction !== 'upstream' && direction !== 'downstream')) return false;
        if (reachabilityMode === direction && options.toggle !== false) {
          clearReachability({ updateUrl: options.updateUrl !== false });
          return true;
        }
        var result = reachabilityFor(activeIds[0], direction);
        if (!result || result.nodeIds.length <= 1) return false;
        if (pinnedRelationshipKey) renderPassport(activeIds[0], svg.querySelector('[data-focus-selected]'));
        clearRelationshipPreview({ clearPin: true });
        clearReachability({ updateUrl: false });
        reachabilityMode = direction;
        activeReachability = result;
        var edgeKeySet = Object.create(null);
        result.edgeKeys.forEach(function (key) { edgeKeySet[key] = true; });
        svg.setAttribute('data-reach-active', direction);
        chip.setAttribute('data-reach-mode', direction);
        nodes().forEach(function (node) {
          var id = node.getAttribute('data-node-id');
          if (!Object.prototype.hasOwnProperty.call(result.depths, id)) return;
          node.setAttribute('data-reach-match', '');
          node.setAttribute('data-reach-depth', String(result.depths[id]));
          if (id === result.originId) node.setAttribute('data-reach-origin', '');
        });
        edges().forEach(function (edge) {
          var key = edge.getAttribute('data-edge-key') || (
            edge.getAttribute('data-edge-from') + '\u0000' +
            edge.getAttribute('data-edge-to') + '\u0000' +
            (edge.getAttribute('data-edge-label') || '')
          );
          if (!edgeKeySet[key]) return;
          edge.setAttribute('data-reach-match', '');
          var fromDepth = result.depths[edge.getAttribute('data-edge-from')];
          var toDepth = result.depths[edge.getAttribute('data-edge-to')];
          edge.setAttribute('data-reach-depth', String(Math.max(fromDepth || 0, toDepth || 0)));
        });
        resetReachabilityButtons();
        var activeButton = direction === 'upstream' ? upstreamBtn : downstreamBtn;
        activeButton.setAttribute('aria-pressed', 'true');
        var reachableCount = result.nodeIds.length - 1;
        var directionLabel = viewerText(direction === 'upstream'
          ? 'viewer.passport.upstream'
          : 'viewer.passport.downstream');
        reachStatus.textContent = viewerText('viewer.passport.reach.status', {
          direction: directionLabel,
          nodes: reachableCount,
          links: result.edgeKeys.length,
          hops: result.maxDepth
        });
        reachStatus.hidden = false;
        if (Archify.exportMenu && typeof Archify.exportMenu.syncReachShare === 'function') {
          Archify.exportMenu.syncReachShare();
        }
        if (options.updateUrl !== false) {
          try {
            history.replaceState(null, '', location.pathname + location.search + '#focus=' +
              encodeURIComponent(activeIds[0]) + '&reach=' + direction);
          } catch (_) {}
        }
        if (options.reveal !== false && Archify.view && typeof Archify.view.reveal === 'function') {
          Archify.view.reveal(result.nodeIds, { includeNeighbors: false, reason: 'reachability' });
        }
        placeRelationshipLens();
        return true;
      }
      function reachabilitySnapshot() {
        if (!activeReachability || activeIds.length !== 1 ||
            (reachabilityMode !== 'upstream' && reachabilityMode !== 'downstream') ||
            activeReachability.direction !== reachabilityMode ||
            activeReachability.originId !== activeIds[0] ||
            svg.getAttribute('data-reach-active') !== reachabilityMode) return null;

        var originId = activeReachability.originId;
        var nodeIds = activeReachability.nodeIds.slice();
        var edgeKeys = activeReachability.edgeKeys.slice();
        if (nodeIds.length < 2 || nodeIds[0] !== originId || !edgeKeys.length ||
            !activeReachability.depths || !Number.isInteger(activeReachability.maxDepth) ||
            activeReachability.maxDepth < 1) return null;

        var allNodes = nodes();
        var allEdges = edges();
        var seenNodeIds = Object.create(null);
        var seenEdgeKeys = Object.create(null);
        var nodeIdSet = Object.create(null);
        var depths = Object.create(null);
        var originNode = null;
        var measuredMaxDepth = 0;

        if (nodeIds.some(function (id) {
          var depth = activeReachability.depths[id];
          var matches = allNodes.filter(function (node) {
            return node.getAttribute('data-node-id') === id;
          });
          if (typeof id !== 'string' || !id || seenNodeIds[id] || matches.length !== 1 ||
              !matches[0].hasAttribute('data-reach-match') ||
              !Number.isInteger(depth) || depth < 0 || depth > activeReachability.maxDepth ||
              (id === originId
                ? (!matches[0].hasAttribute('data-reach-origin') || depth !== 0)
                : depth < 1)) return true;
          seenNodeIds[id] = true;
          nodeIdSet[id] = true;
          depths[id] = depth;
          measuredMaxDepth = Math.max(measuredMaxDepth, depth);
          if (id === originId) originNode = matches[0];
          return false;
        }) || !originNode || measuredMaxDepth !== activeReachability.maxDepth ||
            allNodes.filter(function (node) { return node.hasAttribute('data-reach-match'); }).length !== nodeIds.length) return null;

        var edgeRecords = [];
        if (edgeKeys.some(function (key) {
          if (typeof key !== 'string' || !key || seenEdgeKeys[key]) return true;
          var fragments = allEdges.filter(function (edge) {
            return edge.getAttribute('data-edge-key') === key;
          });
          var drawableFragments = fragments.filter(hasDrawableGeometry);
          if (!fragments.length || drawableFragments.length !== 1 ||
              !fragments.every(function (fragment) { return fragment.hasAttribute('data-reach-match'); })) return true;
          var first = fragments[0];
          var from = first.getAttribute('data-edge-from');
          var to = first.getAttribute('data-edge-to');
          var id = first.getAttribute('data-edge-id') || '';
          var labelValue = first.getAttribute('data-edge-label') || '';
          if (!nodeIdSet[from] || !nodeIdSet[to] || !fragments.every(function (fragment) {
            return fragment.getAttribute('data-edge-from') === from &&
              fragment.getAttribute('data-edge-to') === to &&
              (fragment.getAttribute('data-edge-id') || '') === id;
          })) return true;
          seenEdgeKeys[key] = true;
          edgeRecords.push({
            key: key,
            id: id,
            from: from,
            to: to,
            label: labelValue,
            depth: Math.max(depths[from], depths[to])
          });
          return false;
        })) return null;

        var liveEdgeKeys = Object.create(null);
        if (allEdges.some(function (edge) {
          if (!edge.hasAttribute('data-reach-match')) return false;
          var key = edge.getAttribute('data-edge-key');
          if (!key || !seenEdgeKeys[key]) return true;
          liveEdgeKeys[key] = true;
          return false;
        }) || Object.keys(liveEdgeKeys).length !== edgeKeys.length) return null;

        return {
          direction: reachabilityMode,
          origin: { id: originId, label: nodeLabel(originNode, originId) },
          nodeIds: nodeIds,
          depths: depths,
          maxDepth: activeReachability.maxDepth,
          edges: edgeRecords
        };
      }
      function setPassportValue(element, value) {
        var normalized = value == null ? '' : String(value).trim();
        element.textContent = normalized;
        element.hidden = !normalized;
      }
      function renderSourceEvidence(sources) {
        evidenceLinks.textContent = '';
        repositoryLink.removeAttribute('href');
        repositoryLink.removeAttribute('aria-label');
        repositoryLink.textContent = '';
        var repository = Archify.sourceEvidence.repository();
        if (!repository || !sources.length) {
          evidence.hidden = true;
          return;
        }
        var revision = sources[0].revision || repository.revision;
        var shortRevision = revision.slice(0, 7);
        repositoryLink.textContent = repository.label + ' @ ' + shortRevision;
        if (repository.href) {
          repositoryLink.href = repository.href.replace(repository.revision, revision);
          repositoryLink.setAttribute('aria-label', viewerText('viewer.passport.repository.open', { revision: revision }));
        }
        evidence.title = viewerText('viewer.passport.verificationScope');
        sources.forEach(function (source) {
          var link = document.createElement(source.href ? 'a' : 'div');
          link.className = 'semantic-passport-source';
          if (source.href) {
            link.href = source.href;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.referrerPolicy = 'no-referrer';
            link.setAttribute('aria-label', viewerText('viewer.passport.source.open', { path: source.path, revision: shortRevision }));
          }
          var name = document.createElement('strong');
          name.textContent = source.label || source.path.split('/').pop() || source.path;
          var location = document.createElement('code');
          location.textContent = source.line
            ? 'L' + source.line + (source.endLine && source.endLine !== source.line ? '–' + source.endLine : '') + (source.href ? ' ↗' : '')
            : source.href ? viewerText('viewer.passport.source.openLink') : '';
          var sourcePath = document.createElement('small');
          sourcePath.textContent = source.path;
          link.appendChild(name);
          link.appendChild(location);
          link.appendChild(sourcePath);
          evidenceLinks.appendChild(link);
        });
        evidence.hidden = false;
      }
      function explanationFor(id) {
        return Archify.explanations && typeof Archify.explanations.node === 'function' ? Archify.explanations.node(id) : null;
      }
      function payloadFor(edgeId) {
        return Archify.payloads && typeof Archify.payloads.edge === 'function' ? Archify.payloads.edge(edgeId) : null;
      }
      /* Flatten a payload document into leaf fields keyed by a stable path.
         Object keys are sorted so before/after line up regardless of authored
         order; arrays keep their index so reordering shows as a change. */
      function flattenPayload(value, path, out) {
        if (value && typeof value === 'object') {
          var keys = Array.isArray(value)
            ? value.map(function (_, index) { return index; })
            : Object.keys(value).sort();
          if (!keys.length) { out.push({ path: path || '$', value: Array.isArray(value) ? '[]' : '{}' }); return out; }
          keys.forEach(function (key) {
            var segment = Array.isArray(value) ? '[' + key + ']' : (path ? '.' : '') + key;
            flattenPayload(value[key], path + segment, out);
          });
          return out;
        }
        out.push({ path: path || '$', value: payloadLeafText(value) });
        return out;
      }
      function payloadLeafText(value) {
        if (value === null) return 'null';
        if (value === undefined) return 'undefined';
        if (typeof value === 'string') return JSON.stringify(value);
        return String(value);
      }
      function diffPayloadFields(before, after) {
        var left = {};
        var right = {};
        var order = [];
        flattenPayload(before, '', []).forEach(function (field) { left[field.path] = field.value; order.push(field.path); });
        flattenPayload(after, '', []).forEach(function (field) {
          right[field.path] = field.value;
          if (!Object.prototype.hasOwnProperty.call(left, field.path)) order.push(field.path);
        });
        return order.map(function (path) {
          var hasLeft = Object.prototype.hasOwnProperty.call(left, path);
          var hasRight = Object.prototype.hasOwnProperty.call(right, path);
          if (hasLeft && !hasRight) return { path: path, state: 'removed', before: left[path] };
          if (!hasLeft && hasRight) return { path: path, state: 'added', after: right[path] };
          if (left[path] !== right[path]) return { path: path, state: 'modified', before: left[path], after: right[path] };
          return { path: path, state: 'unchanged', after: right[path] };
        });
      }
      function payloadFieldRow(field) {
        var row = document.createElement('div');
        row.className = 'semantic-passport-payload-field';
        row.setAttribute('data-diff', field.state);
        var sign = document.createElement('span');
        sign.className = 'semantic-passport-payload-sign';
        sign.setAttribute('aria-hidden', 'true');
        sign.textContent = field.state === 'added' ? '+' : field.state === 'removed' ? '-' : field.state === 'modified' ? '~' : '';
        var path = document.createElement('code');
        path.className = 'semantic-passport-payload-path';
        path.textContent = field.path;
        var value = document.createElement('span');
        value.className = 'semantic-passport-payload-value';
        if (field.state === 'modified') {
          var oldValue = document.createElement('del');
          oldValue.textContent = field.before;
          var newValue = document.createElement('ins');
          newValue.textContent = field.after;
          value.appendChild(oldValue);
          value.appendChild(document.createTextNode(' \u2192 '));
          value.appendChild(newValue);
        } else {
          value.textContent = field.state === 'removed' ? field.before : field.after;
        }
        row.setAttribute('aria-label', viewerText('viewer.passport.payload.field.' + field.state, {
          path: field.path,
          before: field.before == null ? '' : field.before,
          after: field.after == null ? '' : field.after
        }));
        row.appendChild(sign);
        row.appendChild(path);
        row.appendChild(value);
        return row;
      }
      function clearPayload() {
        if (!payloadSection) return;
        payloadSection.hidden = true;
        payloadSection.removeAttribute('data-payload-mode');
        payloadRole.hidden = true;
        payloadRole.textContent = '';
        payloadType.hidden = true;
        payloadType.textContent = '';
        payloadSummary.hidden = true;
        payloadSummary.textContent = '';
        payloadStatus.hidden = true;
        payloadStatus.textContent = '';
        payloadBody.textContent = '';
      }
      function renderPayload(record) {
        clearPayload();
        if (!payloadSection || !record || !record.id) return false;
        var payload = payloadFor(record.id);
        if (!payload) return false;
        var hasBefore = Object.prototype.hasOwnProperty.call(payload, 'before');
        var hasAfter = Object.prototype.hasOwnProperty.call(payload, 'after');
        var hasSample = Object.prototype.hasOwnProperty.call(payload, 'sample');
        var role = payload.role === 'response' || payload.role === 'request' || payload.role === 'flow' ? payload.role : null;
        if (role) {
          payloadRole.textContent = viewerText('viewer.passport.payload.role.' + role);
          payloadRole.hidden = false;
        }
        if (typeof payload.contentType === 'string' && payload.contentType.trim()) {
          payloadType.textContent = payload.contentType.trim();
          payloadType.hidden = false;
        }
        if (typeof payload.summary === 'string' && payload.summary.trim()) {
          payloadSummary.textContent = payload.summary.trim();
          payloadSummary.hidden = false;
        }
        var mode;
        if (hasBefore && hasAfter) {
          mode = 'diff';
          var fields = diffPayloadFields(payload.before, payload.after);
          var counts = { added: 0, removed: 0, modified: 0, unchanged: 0 };
          var unchanged = [];
          fields.forEach(function (field) {
            counts[field.state] += 1;
            if (field.state === 'unchanged') unchanged.push(field);
            else payloadBody.appendChild(payloadFieldRow(field));
          });
          if (unchanged.length) {
            var fold = document.createElement('details');
            fold.className = 'semantic-passport-payload-unchanged';
            var foldLabel = document.createElement('summary');
            foldLabel.textContent = viewerText('viewer.passport.payload.unchanged', { count: unchanged.length });
            fold.appendChild(foldLabel);
            unchanged.forEach(function (field) { fold.appendChild(payloadFieldRow(field)); });
            payloadBody.appendChild(fold);
          }
          payloadStatus.textContent = viewerText('viewer.passport.payload.diff', counts);
          payloadStatus.hidden = false;
        } else if (hasAfter || hasSample || hasBefore) {
          mode = hasSample ? 'sample' : hasAfter ? 'after' : 'before';
          var document_ = hasSample ? payload.sample : hasAfter ? payload.after : payload.before;
          flattenPayload(document_, '', []).forEach(function (field) {
            payloadBody.appendChild(payloadFieldRow({ path: field.path, state: 'unchanged', after: field.value }));
          });
          payloadStatus.textContent = viewerText('viewer.passport.payload.' + mode);
          payloadStatus.hidden = false;
        } else {
          mode = 'summary';
        }
        payloadSection.setAttribute('data-payload-mode', mode);
        payloadSection.hidden = false;
        placeRelationshipLens();
        return true;
      }
      function compactPassportViewport() {
        return window.innerWidth <= 720 && window.innerHeight <= 480;
      }
      function compactPassportHeight() {
        var toolbar = document.querySelector('.toolbar');
        var top = Math.max(8, toolbar ? toolbar.getBoundingClientRect().bottom + 8 : 8);
        chip.style.setProperty('--passport-viewport-top', top + 'px');
        return Math.max(0, window.innerHeight - top - 8);
      }
      function closeExplanation(options) {
        options = options || {};
        if (!explanationFace) return false;
        var wasOpen = chip.getAttribute('data-explaining') === 'true';
        chip.removeAttribute('data-explaining');
        chip.style.height = '';
        explanationBaseHeight = 0;
        explanationFace.hidden = true;
        if (wasOpen) placeRelationshipLens();
        if (wasOpen && options.restoreFocus !== false && explainBtn && !explainBtn.hidden) {
          try { explainBtn.focus({ preventScroll: true }); } catch (_) { try { explainBtn.focus(); } catch (_) {} }
          if (compactPassportViewport()) {
            var controlRect = explainBtn.getBoundingClientRect();
            var panelRect = chip.getBoundingClientRect();
            if (controlRect.bottom > panelRect.bottom) chip.scrollTop += controlRect.bottom - panelRect.bottom;
            else if (controlRect.top < panelRect.top) chip.scrollTop -= panelRect.top - controlRect.top;
          }
        }
        return wasOpen;
      }
      function fitExplanation() {
        if (chip.getAttribute('data-explaining') !== 'true') return;
        var rect = container.getBoundingClientRect();
        var padding = window.innerWidth <= 720 ? 8 : 16;
        var available = Math.max(0, Math.min(rect.bottom - padding, window.innerHeight - padding)
          - Math.max(rect.top + padding, padding));
        if (compactPassportViewport()) available = compactPassportHeight();
        var needed = explanationFace.scrollHeight - explanationBody.clientHeight + explanationBody.scrollHeight + 2;
        chip.style.height = Math.ceil(Math.min(available, Math.max(explanationBaseHeight, needed))) + 'px';
      }
      function openExplanation() {
        if (!explanationFace || chip.hidden || activeIds.length !== 1) return false;
        var text = explanationFor(activeIds[0]);
        if (!text) return false;
        var title = label.textContent;
        explanationTitle.textContent = title;
        while (explanationBody.firstChild) explanationBody.removeChild(explanationBody.firstChild);
        text.split(/\n\s*\n/).forEach(function (paragraph) {
          var trimmed = paragraph.trim();
          if (!trimmed) return;
          var p = document.createElement('p');
          p.textContent = trimmed;
          explanationBody.appendChild(p);
        });
        explanationBaseHeight = chip.offsetHeight;
        explanationFace.hidden = false;
        chip.setAttribute('data-explaining', 'true');
        explanationBody.scrollTop = 0;
        chip.scrollTop = 0;
        fitExplanation();
        placeRelationshipLens();
        if (explanationBack) { try { explanationBack.focus({ preventScroll: true }); } catch (_) { try { explanationBack.focus(); } catch (_) {} } }
        return true;
      }
      function toggleExplanation() {
        return chip.getAttribute('data-explaining') === 'true' ? !closeExplanation() : openExplanation();
      }
      // One read-only preview for keyboard and pointer exploration. The
      // selected claim remains scrollable in the passport after activation.
      var detailPreview;
      function previewDetail(element) {
        var value = element && (element.getAttribute('data-node-detail') || element.getAttribute('data-edge-detail') || element.getAttribute('aria-description'));
        if (!value) {
          if (detailPreview) detailPreview.hidden = true;
          return;
        }
        if (!detailPreview) {
          detailPreview = document.createElement('div');
          detailPreview.className = 'claim-preview';
          detailPreview.setAttribute('aria-hidden', 'true');
          document.body.appendChild(detailPreview);
        }
        detailPreview.textContent = value;
        detailPreview.hidden = false;
      }
      if (svg.querySelector('[data-node-detail],[data-edge-detail]')) {
        ['pointerover', 'focusin'].forEach(function (event) {
          svg.addEventListener(event, function (e) {
            previewDetail(e.target.closest('[data-node-detail],[data-edge-detail]'));
          });
        });
        ['pointerout', 'focusout'].forEach(function (event) {
          svg.addEventListener(event, function () { previewDetail(null); });
        });
        nodes().forEach(function (node) {
          if (node.hasAttribute('data-node-detail')) node.setAttribute('aria-description', node.getAttribute('data-node-detail'));
        });
      }
      function showClaim(node, edge) {
        var caption = node && node.getAttribute('data-node-sublabel');
        var value = edge ? edge.getAttribute('data-edge-detail') : node.getAttribute('data-node-detail');
        detail.classList.toggle('has-claim', !!value);
        if (value) detail.setAttribute('tabindex', '0');
        else detail.removeAttribute('tabindex');
        detail.scrollTop = 0;
        setPassportValue(detail, [caption, value && caption !== value && !(caption || '').endsWith(' — ' + value) ? value : ''].filter(Boolean).join('\n'));
      }
      function renderPassport(id, node) {
        closeExplanation({ restoreFocus: false });
        clearPayload();
        if (explainBtn) explainBtn.hidden = !explanationFor(id);
        showClaim(node);
        setPassportValue(kind, viewerKindLabel(node.getAttribute('data-node-kind') || 'node'));
        setPassportValue(context, node.getAttribute('data-node-context'));
        setPassportValue(tag, node.getAttribute('data-node-tag'));
        setPassportValue(document.getElementById('focus-brand'), node.getAttribute('data-node-brand'));
        semanticId.textContent = id;
        semanticId.hidden = false;
        renderDrilldowns(node);
        renderSourceEvidence(Archify.sourceEvidence.node(id));
      }
      /**
       * 仅允许同目录文件名.html（可选 ?query / #fragment）。
       * 与 schema relativeHtmlHref / isSiblingHtmlHref 对齐：拒绝协议、/、..，防跳出产物目录。
       */
      function isSafeRelativeHtmlHref(value) {
        if (typeof value !== 'string') return false;
        var href = value.trim();
        if (!href || href.length > 512) return false;
        return /^[A-Za-z0-9][A-Za-z0-9._-]*\.html(?:\?[A-Za-z0-9._~/=&%+!?$-]*)?(?:#[A-Za-z0-9._~/=&%+!?$-]*)?$/.test(href);
      }
      function currentPageHref() {
        var parts = (location.pathname || '').split('/');
        var filename = parts[parts.length - 1] || '';
        return withReaderContext(filename);
      }
      /**
       * 跳子图时带上 ?from=当前页，子图无 meta.parentHref 时仍可返回。
       */
      function withReaderContext(targetHref) {
        if (!isSafeRelativeHtmlHref(targetHref)) return null;
        var hashIndex = targetHref.indexOf('#');
        var hash = hashIndex >= 0 ? targetHref.slice(hashIndex) : '';
        var target = hashIndex >= 0 ? targetHref.slice(0, hashIndex) : targetHref;
        var queryIndex = target.indexOf('?');
        var filename = queryIndex >= 0 ? target.slice(0, queryIndex) : target;
        var params = new URLSearchParams(queryIndex >= 0 ? target.slice(queryIndex + 1) : '');
        var current = new URLSearchParams(location.search);
        ['theme', 'embed', 'present'].forEach(function (key) {
          if (!params.has(key) && current.has(key)) params.set(key, current.get(key));
        });
        var query = params.toString();
        return filename + (query ? '?' + query : '') + hash;
      }
      function hrefWithFrom(targetHref) {
        var next = withReaderContext(targetHref);
        if (!next) return null;
        var from = currentPageHref();
        if (!from || !isSafeRelativeHtmlHref(from)) return next;
        var hashIndex = next.indexOf('#');
        var hash = hashIndex >= 0 ? next.slice(hashIndex) : '';
        var target = hashIndex >= 0 ? next.slice(0, hashIndex) : next;
        var queryIndex = target.indexOf('?');
        var filename = queryIndex >= 0 ? target.slice(0, queryIndex) : target;
        var params = new URLSearchParams(queryIndex >= 0 ? target.slice(queryIndex + 1) : '');
        params.set('from', from);
        return filename + '?' + params.toString() + hash;
      }
      function resolveParentHref() {
        try {
          var from = new URLSearchParams(location.search).get('from');
          if (from && isSafeRelativeHtmlHref(from)) return from.trim();
        } catch (_) {}
        var authored = svg.getAttribute('data-parent-href');
        if (authored && isSafeRelativeHtmlHref(authored)) return authored.trim();
        return null;
      }
      function navigateToRelativeHtml(href) {
        var next = hrefWithFrom(href);
        if (!next) return false;
        location.assign(next);
        return true;
      }
      function navigateToParent() {
        var parent = resolveParentHref();
        if (!parent) return false;
        location.assign(withReaderContext(parent));
        return true;
      }
      function syncParentBackControls() {
        var parent = resolveParentHref();
        if (parentBackBar) parentBackBar.hidden = !parent;
        if (parentBackBtn) {
          if (parent) parentBackBtn.setAttribute('data-parent-href', parent);
          else parentBackBtn.removeAttribute('data-parent-href');
        }
      }
      /**
       * 渲染时 <a href> 是裸文件名；打开页后再补 ?from=，子图无 parentHref 也能回。
       * 只改 data-archify-drilldown，不动 Passport / 证据链接。
       */
      function rewriteDrilldownAnchors() {
        Array.prototype.forEach.call(svg.querySelectorAll('a[data-archify-drilldown]'), function (anchor) {
          var authored = anchor.getAttribute('href');
          anchor.setAttribute('data-archify-authored-href', authored);
          var next = hrefWithFrom(authored);
          if (next) anchor.setAttribute('href', next);
        });
      }
      function parseNodeDrilldowns(node) {
        if (!node) return [];
        var raw = node.getAttribute('data-node-drilldowns');
        if (!raw) return [];
        try {
          var list = JSON.parse(raw);
          if (!Array.isArray(list)) return [];
          return list.filter(function (entry) {
            return entry
              && typeof entry === 'object'
              && isSafeRelativeHtmlHref(entry.href)
              && entry.label
              && String(entry.label).trim();
          }).map(function (entry) {
            return {
              href: String(entry.href).trim(),
              label: String(entry.label).trim(),
              diagram_type: entry.diagram_type ? String(entry.diagram_type).trim() : ''
            };
          });
        } catch (_) {
          return [];
        }
      }
      function openPrimaryDrilldown(node) {
        var targets = parseNodeDrilldowns(node);
        if (!targets.length) return false;
        return navigateToRelativeHtml(targets[0].href);
      }

      function renderDrilldowns(node) {
        if (!drilldownsSection || !drilldownsList) return;
        drilldownsList.textContent = '';
        var targets = parseNodeDrilldowns(node);
        if (!targets.length) {
          drilldownsSection.hidden = true;
          return;
        }
        targets.forEach(function (target, index) {
          var link = document.createElement('a');
          link.className = 'semantic-passport-drilldown';
          link.href = hrefWithFrom(target.href) || target.href;
          link.setAttribute('data-drilldown-index', String(index));
          link.setAttribute('aria-label', viewerText('viewer.passport.drilldowns.open', { label: target.label }));
          var title = document.createElement('span');
          title.textContent = target.label;
          link.appendChild(title);
          if (target.diagram_type) {
            var type = document.createElement('small');
            type.textContent = target.diagram_type;
            link.appendChild(type);
          }
          drilldownsList.appendChild(link);
        });
        drilldownsSection.hidden = false;
      }

      function relationshipsFor(id, byId) {
        var seen = {};
        var relationships = [];
        edges().forEach(function (edge) {
          var from = edge.getAttribute('data-edge-from');
          var to = edge.getAttribute('data-edge-to');
          if (from !== id && to !== id) return;
          var edgeLabel = edge.getAttribute('data-edge-label') || '';
          var edgeKey = edge.getAttribute('data-edge-key') || (from + '\u0000' + to + '\u0000' + edgeLabel);
          var edgeId = edge.getAttribute('data-edge-id') || '';
          if (seen[edgeKey]) return;
          seen[edgeKey] = true;
          var direction = from === id && to === id ? 'loop' : (from === id ? 'out' : 'in');
          var neighborId = direction === 'in' ? from : to;
          var neighbor = byId[neighborId];
          relationships.push({
            key: edgeKey,
            id: edgeId,
            from: from,
            to: to,
            direction: direction,
            detail: edge.getAttribute('data-edge-detail'),
            neighborId: neighborId,
            neighborLabel: neighbor ? nodeLabel(neighbor, neighborId) : neighborId,
            label: edgeLabel || viewerText(direction === 'loop'
              ? 'viewer.passport.relationship.loopsBack'
              : direction === 'out'
                ? 'viewer.passport.relationship.connectsTo'
                : 'viewer.passport.relationship.connectsFrom')
          });
        });
        return relationships;
      }
      function relationshipEdgeShapes(edge) {
        if (!edge) return [];
        if (/^(path|line|polyline)$/i.test(edge.tagName || '')) return [edge];
        return Array.prototype.slice.call(edge.querySelectorAll('path:not([data-ambient-flow-overlay]), line, polyline'));
      }
      function relationshipHitRecords() {
        var recordsByKey = {};
        var recordsById = Object.create(null);
        var byId = Object.create(null);
        nodes().forEach(function (node) { byId[node.getAttribute('data-node-id')] = node; });
        var records = [];
        edges().forEach(function (edge) {
          var shapes = relationshipEdgeShapes(edge);
          if (!shapes.length) return;
          var from = edge.getAttribute('data-edge-from');
          var to = edge.getAttribute('data-edge-to');
          var labelValue = edge.getAttribute('data-edge-label') || '';
          var edgeId = edge.getAttribute('data-edge-id') || '';
          var key = edge.getAttribute('data-edge-key') || (from + '\u0000' + to + '\u0000' + labelValue);
          var existing = recordsByKey[key];
          if (existing) {
            if (existing.from !== from || existing.to !== to || existing.labelValue !== labelValue || existing.id !== edgeId) {
              existing.invalid = true;
              return;
            }
            shapes.forEach(function (shape) {
              if (existing.shapes.indexOf(shape) === -1) existing.shapes.push(shape);
            });
            return;
          }
          var record = {
            key: key,
            id: edgeId,
            from: from,
            to: to,
            fromLabel: byId[from] ? nodeLabel(byId[from], from) : from,
            toLabel: byId[to] ? nodeLabel(byId[to], to) : to,
            labelValue: labelValue,
            label: labelValue || viewerText(from === to
              ? 'viewer.passport.relationship.loopsBack'
              : 'viewer.passport.relationship.connectsTo'),
            edge: edge,
            shapes: shapes,
            invalid: false
          };
          recordsByKey[key] = record;
          if (edgeId) {
            if (recordsById[edgeId]) {
              recordsById[edgeId].invalid = true;
              record.invalid = true;
            } else {
              recordsById[edgeId] = record;
            }
          }
          records.push(record);
        });
        return records.filter(function (record) { return !record.invalid && record.from && record.to; });
      }
      function relationshipRecordForKey(key) {
        return relationshipHitRecords().find(function (record) { return record.key === key; }) || null;
      }
      function pinnedRelationshipRecord() {
        return pinnedRelationshipKey ? relationshipRecordForKey(pinnedRelationshipKey) : null;
      }
      function renderRelationshipCopyAction() {
        var record = pinnedRelationshipRecord();
        if (record && record.id) {
          copyBtn.textContent = viewerText('viewer.passport.copyRelation');
          copyBtn.setAttribute('aria-label', viewerText('viewer.passport.copyPinned'));
        } else if (pinnedRelationshipKey) {
          copyBtn.textContent = viewerText('viewer.passport.copyNode');
          copyBtn.setAttribute('aria-label', viewerText('viewer.passport.copySource'));
        } else {
          copyBtn.textContent = viewerText('viewer.passport.copy');
          copyBtn.setAttribute('aria-label', viewerText('viewer.passport.copy.focus'));
        }
      }
      function relationshipHitGeometry(shape, className) {
        var clone = shape.cloneNode(false);
        clone.removeAttribute('id');
        clone.removeAttribute('class');
        clone.removeAttribute('style');
        clone.removeAttribute('filter');
        clone.removeAttribute('marker-start');
        clone.removeAttribute('marker-mid');
        clone.removeAttribute('marker-end');
        clone.removeAttribute('role');
        clone.removeAttribute('tabindex');
        clone.removeAttribute('aria-label');
        clone.removeAttribute('aria-labelledby');
        clone.removeAttribute('aria-hidden');
        clone.removeAttribute('data-animate');
        clone.removeAttribute('data-edge-from');
        clone.removeAttribute('data-edge-to');
        clone.removeAttribute('data-edge-key');
        clone.removeAttribute('data-edge-id');
        clone.removeAttribute('data-edge-label');
        clone.setAttribute('class', className || 'relationship-hit-rail');
        return clone;
      }
      function removeRelationshipPulse() {
        Array.prototype.forEach.call(svg.querySelectorAll('[data-relationship-pulse-overlay]'), function (element) {
          element.remove();
        });
      }
      function relationshipPulseGeometry(shape) {
        var clone = shape.cloneNode(false);
        if (shape.getAttribute('data-motion-path')) clone.setAttribute('d', relationshipTokenPath(shape));
        clone.removeAttribute('data-motion-path');
        clone.removeAttribute('id');
        clone.removeAttribute('class');
        clone.removeAttribute('style');
        clone.removeAttribute('transform');
        clone.removeAttribute('filter');
        clone.removeAttribute('marker-start');
        clone.removeAttribute('marker-mid');
        clone.removeAttribute('marker-end');
        clone.removeAttribute('role');
        clone.removeAttribute('tabindex');
        clone.removeAttribute('aria-label');
        clone.removeAttribute('aria-hidden');
        clone.removeAttribute('data-animate');
        clone.removeAttribute('data-edge-from');
        clone.removeAttribute('data-edge-to');
        clone.removeAttribute('data-edge-key');
        clone.removeAttribute('data-edge-id');
        clone.removeAttribute('data-edge-label');
        clone.removeAttribute('data-focus-match');
        clone.removeAttribute('data-relationship-preview');
        clone.setAttribute('class', 'relationship-flow-pulse');
        clone.setAttribute('pathLength', '1');
        return clone;
      }
      function relationshipTokenKind(edge) {
        var shapes = relationshipEdgeShapes(edge);
        var classEvidence = [edge.getAttribute('class') || ''].concat(shapes.map(function (shape) {
          return shape.getAttribute('class') || '';
        })).join(' ');
        var from = edge.getAttribute('data-edge-from') || '';
        var to = edge.getAttribute('data-edge-to') || '';
        var source = nodes().find(function (node) { return node.getAttribute('data-node-id') === from; });
        var target = nodes().find(function (node) { return node.getAttribute('data-node-id') === to; });
        var sourceKind = source ? source.getAttribute('data-node-kind') || 'neutral' : 'neutral';
        var targetKind = target ? target.getAttribute('data-node-kind') || 'neutral' : 'neutral';
        if (/\ba-security\b/.test(classEvidence) || sourceKind === 'security' || targetKind === 'security' || targetKind === 'failure') return 'security';
        if (/\ba-dashed\b/.test(classEvidence) || sourceKind === 'messagebus' || targetKind === 'messagebus') return 'event';
        if (sourceKind === 'database' || targetKind === 'database') return 'data';
        if (targetKind === 'waiting' || targetKind === 'success') return 'state';
        return 'call';
      }
      function relationshipTokenPath(shape) {
        if (!shape) return '';
        var tagName = String(shape.tagName || '').toLowerCase();
        if (tagName === 'path') return shape.getAttribute('data-motion-path') || shape.getAttribute('d') || '';
        if (tagName === 'line') {
          return 'M ' + shape.getAttribute('x1') + ' ' + shape.getAttribute('y1') +
            ' L ' + shape.getAttribute('x2') + ' ' + shape.getAttribute('y2');
        }
        if (tagName === 'polyline' && shape.points && shape.points.numberOfItems > 1) {
          var commands = [];
          for (var i = 0; i < shape.points.numberOfItems; i += 1) {
            var point = shape.points.getItem(i);
            commands.push((i === 0 ? 'M ' : 'L ') + point.x + ' ' + point.y);
          }
          return commands.join(' ');
        }
        return '';
      }
      function relationshipTokenPart(tagName, className, attrs) {
        var part = document.createElementNS(svgNamespace, tagName);
        part.setAttribute('class', className);
        Object.keys(attrs || {}).forEach(function (name) { part.setAttribute(name, attrs[name]); });
        return part;
      }
      function relationshipTokenGeometry(shape, kind, key, options) {
        options = options || {};
        var pathData = relationshipTokenPath(shape);
        if (!pathData) return null;
        var token = document.createElementNS(svgNamespace, 'g');
        token.setAttribute('class', 'semantic-flow-token ' + (options.className || 'relationship-flow-token'));
        token.setAttribute('data-token-kind', kind);
        token.setAttribute('data-token-edge-key', key);
        token.setAttribute('aria-hidden', 'true');
        token.appendChild(relationshipTokenPart('circle', 'semantic-flow-token-halo', { cx: '0', cy: '0', r: '7' }));
        if (kind === 'data') {
          token.appendChild(relationshipTokenPart('rect', 'relationship-flow-token-shape', { x: '-5', y: '-4', width: '10', height: '8', rx: '2' }));
          token.appendChild(relationshipTokenPart('path', 'relationship-flow-token-ink', { d: 'M -2.8 -1.2 h 5.6 M -2.8 1.4 h 3.8' }));
        } else if (kind === 'event') {
          token.appendChild(relationshipTokenPart('rect', 'relationship-flow-token-shape', { x: '-7', y: '-3', width: '4', height: '6', rx: '1' }));
          token.appendChild(relationshipTokenPart('rect', 'relationship-flow-token-shape', { x: '-2', y: '-3', width: '4', height: '6', rx: '1' }));
          token.appendChild(relationshipTokenPart('rect', 'relationship-flow-token-shape', { x: '3', y: '-3', width: '4', height: '6', rx: '1' }));
        } else if (kind === 'security') {
          token.appendChild(relationshipTokenPart('path', 'relationship-flow-token-shape', { d: 'M 0 -5 L 4 -3.4 V 0 c 0 3 -1.6 4.5 -4 5.5 C -2.4 4.5 -4 3 -4 0 v -3.4 Z' }));
          token.appendChild(relationshipTokenPart('path', 'relationship-flow-token-ink', { d: 'm -2 .2 1.4 1.4 L 2 -1.4' }));
        } else if (kind === 'state') {
          token.appendChild(relationshipTokenPart('circle', 'relationship-flow-token-shape', { cx: '0', cy: '0', r: '5' }));
          token.appendChild(relationshipTokenPart('circle', 'relationship-flow-token-dot', { cx: '0', cy: '0', r: '1.35' }));
        } else {
          token.appendChild(relationshipTokenPart('path', 'relationship-flow-token-ink', { d: 'M -5 -3 L -1 0 L -5 3 M 0 -3 L 4 0 L 0 3' }));
        }
        var motion = document.createElementNS(svgNamespace, 'animateMotion');
        motion.setAttribute('path', pathData);
        motion.setAttribute('dur', options.duration || '1.2s');
        motion.setAttribute('begin', '0s');
        motion.setAttribute('fill', 'freeze');
        motion.setAttribute('rotate', 'auto');
        motion.setAttribute('calcMode', 'spline');
        motion.setAttribute('keyTimes', '0;1');
        motion.setAttribute('keySplines', '.2 0 .2 1');
        token.appendChild(motion);
        return token;
      }
      function createSemanticFlowToken(edge, shape, options) {
        if (!edge || !shape) return null;
        var key = edge.getAttribute('data-edge-key') || (
          edge.getAttribute('data-edge-from') + '\u0000' +
          edge.getAttribute('data-edge-to') + '\u0000' +
          (edge.getAttribute('data-edge-label') || '')
        );
        return relationshipTokenGeometry(shape, relationshipTokenKind(edge), key, options);
      }
      Archify.flowTokens = {
        create: createSemanticFlowToken,
        kind: function (edge) { return relationshipTokenKind(edge); },
        path: relationshipTokenPath
      };
      function renderRelationshipPulse(key) {
        removeRelationshipPulse();
        if (!key || document.documentElement.getAttribute('data-embed') === 'true') return false;
        if (document.hidden || (Archify.motionGovernor && Archify.motionGovernor.isPaused())) return false;
        if (reducedMotionQuery && reducedMotionQuery.matches) return false;
        var matchingEdges = edges().filter(function (edge) {
          return edge.getAttribute('data-edge-key') === key;
        });
        if (!matchingEdges.length) return false;
        var overlay = document.createElementNS(svgNamespace, 'g');
        overlay.setAttribute('class', 'relationship-pulse-overlay');
        overlay.setAttribute('data-relationship-pulse-overlay', '');
        overlay.setAttribute('data-relationship-pulse-key', key);
        overlay.setAttribute('aria-hidden', 'true');
        var tokenAdded = false;
        matchingEdges.forEach(function (edge) {
          var wrapper = document.createElementNS(svgNamespace, 'g');
          if (edge.hasAttribute('transform')) wrapper.setAttribute('transform', edge.getAttribute('transform'));
          var shapes = relationshipEdgeShapes(edge);
          shapes.forEach(function (shape) {
            wrapper.appendChild(relationshipPulseGeometry(shape));
          });
          if (!tokenAdded && shapes.length) {
            var tokenKind = relationshipTokenKind(edge);
            var token = relationshipTokenGeometry(shapes[0], tokenKind, key);
            if (token) {
              wrapper.appendChild(token);
              overlay.setAttribute('data-relationship-token-kind', tokenKind);
              tokenAdded = true;
            }
          }
          if (wrapper.childNodes.length) overlay.appendChild(wrapper);
        });
        if (!overlay.childNodes.length) return false;
        var finishPulse = function () {
          if (overlay.parentNode) overlay.remove();
        };
        overlay.addEventListener('animationend', finishPulse, { once: true });
        overlay.addEventListener('animationcancel', finishPulse, { once: true });
        var firstNode = svg.querySelector('[data-node-id]');
        if (firstNode) svg.insertBefore(overlay, firstNode);
        else svg.appendChild(overlay);
        return true;
      }
      function clearRelationshipPreview(options) {
        options = options || {};
        if (directPreviewTimer) window.clearTimeout(directPreviewTimer);
        directPreviewTimer = null;
        removeRelationshipPulse();
        if (activeRelationshipPreview) previewDetail(null);
        activeRelationshipPreview = null;
        svg.removeAttribute('data-relationship-preview-active');
        svg.removeAttribute('data-relationship-direct-active');
        if (options.clearPin === true) {
          pinnedRelationship = null;
          pinnedRelationshipKey = null;
          svg.removeAttribute('data-relationship-pin-active');
          clearPayload();
        }
        chip.removeAttribute('data-relationship-previewing');
        edges().forEach(function (edge) { edge.removeAttribute('data-relationship-preview'); });
        nodes().forEach(function (node) {
          node.removeAttribute('data-relationship-preview-node');
          node.removeAttribute('data-relationship-preview-source');
          node.removeAttribute('data-relationship-preview-target');
        });
        Array.prototype.forEach.call(relationshipList.querySelectorAll('[data-preview-active]'), function (button) {
          button.removeAttribute('data-preview-active');
        });
        relationshipHitTargets.forEach(function (target) {
          target.setAttribute('aria-pressed', pinnedRelationshipKey && target.getAttribute('data-relationship-key') === pinnedRelationshipKey ? 'true' : 'false');
          target.removeAttribute('data-preview-active');
        });
        renderRelationshipCopyAction();
        placeRelationshipLens();
      }
      function previewRelationship(button, options) {
        options = options || {};
        if (pinnedRelationshipKey && pinnedRelationship && button !== pinnedRelationship) return;
        clearRelationshipPreview();
        if (!button) return;
        var key = button.getAttribute('data-relationship-key');
        var from = button.getAttribute('data-relationship-from');
        var to = button.getAttribute('data-relationship-to');
        if (!key || !from || !to) return;
        svg.setAttribute('data-relationship-preview-active', key);
        if (options.direct === true) svg.setAttribute('data-relationship-direct-active', key);
        edges().forEach(function (edge) {
          if (edge.getAttribute('data-edge-key') === key) edge.setAttribute('data-relationship-preview', '');
        });
        nodes().forEach(function (node) {
          var id = node.getAttribute('data-node-id');
          if (id !== from && id !== to) return;
          node.setAttribute('data-relationship-preview-node', '');
          if (id === from) node.setAttribute('data-relationship-preview-source', '');
          if (id === to) node.setAttribute('data-relationship-preview-target', '');
        });
        button.setAttribute('data-preview-active', 'true');
        if (!chip.hidden && options.direct !== true) chip.setAttribute('data-relationship-previewing', 'true');
        if (button.hasAttribute('aria-description')) previewDetail(button);
        activeRelationshipPreview = button;
        renderRelationshipPulse(key);
        placeRelationshipLens();
      }
      function syncRelationshipPreview() {
        var next = pinnedRelationship || focusedRelationship || hoveredRelationship;
        if (next === activeRelationshipPreview) return;
        previewRelationship(next, { direct: !!(next && next.hasAttribute('data-relationship-hit-key')) });
      }
      function directRelationshipBlocked() {
        return html.getAttribute('data-embed') === 'true' ||
          html.getAttribute('data-guide-open') === 'true' ||
          container.classList.contains('is-panning') ||
          (activeIds.length > 0 && !pinnedRelationshipKey) ||
          svg.hasAttribute('data-route-picking') ||
          svg.hasAttribute('data-route-active') ||
          svg.hasAttribute('data-lens-active');
      }
      function scheduleDirectRelationshipPreview(target) {
        if (directPreviewTimer) window.clearTimeout(directPreviewTimer);
        if (pinnedRelationshipKey) return;
        directPreviewTimer = window.setTimeout(function () {
          directPreviewTimer = null;
          if (pinnedRelationshipKey || hoveredRelationship !== target || directRelationshipBlocked()) return;
          previewRelationship(target, { direct: true });
        }, reducedMotionQuery && reducedMotionQuery.matches ? 0 : 90);
      }
      function relationshipHitTarget(key) {
        return relationshipHitTargets.find(function (target) {
          return target.getAttribute('data-relationship-key') === key;
        }) || null;
      }
      function revealPinnedRelationship(record) {
        function reveal() {
          if (!record || pinnedRelationshipKey !== record.key) return true;
          if (!Archify.view || typeof Archify.view.reveal !== 'function') return false;
          Archify.view.reveal([record.from, record.to], { reason: 'relationship-direct' });
          return true;
        }
        if (!reveal()) requestAnimationFrame(reveal);
      }
      function inspectRelationship(key, options) {
        options = options || {};
        if (html.getAttribute('data-embed') === 'true') return false;
        if (directPreviewTimer) window.clearTimeout(directPreviewTimer);
        directPreviewTimer = null;
        hoveredRelationship = null;
        focusedRelationship = null;
        if (pinnedRelationshipKey === key) {
          if (options.toggle === false) return true;
          clear({ updateUrl: options.updateUrl !== false });
          return true;
        }
        var record = relationshipRecordForKey(key);
        if (!record) return false;
        set(record.from, { toggle: false, updateUrl: false });
        var row = Array.prototype.slice.call(relationshipList.querySelectorAll('[data-relationship-key]')).find(function (candidate) {
          return candidate.getAttribute('data-relationship-key') === key;
        });
        if (!row) return false;
        previewRelationship(row);
        pinnedRelationship = row;
        pinnedRelationshipKey = key;
        svg.setAttribute('data-relationship-pin-active', key);
        var target = relationshipHitTarget(key);
        if (target) target.setAttribute('aria-pressed', 'true');
        renderRelationshipCopyAction();
        summary.textContent = viewerText('viewer.passport.relationship.pinned', {
          from: record.fromLabel,
          to: record.toLabel,
          label: record.label
        });
        revealPinnedRelationship(record);
        renderPayload(record);
        previewDetail(null);
        showClaim(null, record.edge);
        var authoredKey = record.edge.getAttribute('data-edge-authored-index') || record.key;
        renderSourceEvidence(Archify.sourceEvidence.relationship(authoredKey));
        placeRelationshipLens();
        if (options.updateUrl !== false && record.id) {
          try { history.replaceState(null, '', location.pathname + location.search + '#relation=' + encodeURIComponent(record.id)); } catch (_) {}
        }
        return true;
      }
      function inspectRelationshipById(id, options) {
        var record = relationshipHitRecords().find(function (item) { return item.id === id; });
        return record ? inspectRelationship(record.key, options) : false;
      }
      function installRelationshipHitTargets() {
        if (html.getAttribute('data-embed') === 'true') return 0;
        var records = relationshipHitRecords();
        if (!records.length) return 0;
        relationshipHitOverlay = document.createElementNS(svgNamespace, 'g');
        relationshipHitOverlay.setAttribute('class', 'relationship-hit-overlay');
        relationshipHitOverlay.setAttribute('data-relationship-hit-overlay', '');
        relationshipHitOverlay.setAttribute('role', 'group');
        relationshipHitOverlay.setAttribute('aria-label', viewerText('viewer.passport.relationship.explorer'));
        var relationshipHelp = document.createElementNS(svgNamespace, 'desc');
        relationshipHelp.id = 'archify-relationship-help';
        relationshipHelp.textContent = viewerText('viewer.passport.relationship.help');
        relationshipHitOverlay.appendChild(relationshipHelp);
        records.forEach(function (record, index) {
          var target = document.createElementNS(svgNamespace, 'g');
          target.setAttribute('class', 'relationship-hit-target');
          target.setAttribute('data-relationship-hit-key', record.key);
          target.setAttribute('data-relationship-key', record.key);
          target.setAttribute('data-relationship-from', record.from);
          target.setAttribute('data-relationship-to', record.to);
          if (record.id) target.setAttribute('data-relationship-id', record.id);
          if (record.id && payloadFor(record.id)) target.setAttribute('data-relationship-payload', '');
          target.setAttribute('role', 'button');
          target.setAttribute('tabindex', index === 0 ? '0' : '-1');
          target.setAttribute('aria-pressed', 'false');
          target.setAttribute('aria-describedby', relationshipHelp.id);
          var claim = record.edge.getAttribute('data-edge-detail');
          if (claim) target.setAttribute('aria-description', claim);
          var description = viewerText('viewer.passport.relationship.inspect', {
            index: index + 1,
            total: records.length,
            from: record.fromLabel,
            to: record.toLabel,
            label: record.label
          });
          target.setAttribute('aria-label', description);
          var title = document.createElementNS(svgNamespace, 'title');
          title.textContent = record.fromLabel + ' \u2192 ' + record.toLabel + ' \u00b7 ' + record.label;
          target.appendChild(title);
          record.shapes.forEach(function (shape) {
            target.appendChild(relationshipHitGeometry(shape));
            target.appendChild(relationshipHitGeometry(shape, 'relationship-focus-rail'));
          });
          if (target.childNodes.length > 1) {
            relationshipHitTargets.push(target);
            relationshipHitOverlay.appendChild(target);
          }
        });
        if (!relationshipHitTargets.length) return 0;
        var firstNode = svg.querySelector('[data-node-id]');
        var nodeLayer = firstNode;
        while (nodeLayer && nodeLayer.parentNode && nodeLayer.parentNode !== svg) nodeLayer = nodeLayer.parentNode;
        if (nodeLayer && nodeLayer.parentNode === svg) svg.insertBefore(relationshipHitOverlay, nodeLayer);
        else svg.appendChild(relationshipHitOverlay);

        relationshipHitOverlay.addEventListener('pointerdown', function (event) {
          if (event.target.closest('[data-relationship-hit-key]')) event.stopPropagation();
        });
        relationshipHitOverlay.addEventListener('pointerover', function (event) {
          if (event.pointerType === 'touch') return;
          if (finePointerQuery && !finePointerQuery.matches) return;
          var target = event.target.closest('[data-relationship-hit-key]');
          if (!target || directRelationshipBlocked() || pinnedRelationshipKey) return;
          if (event.relatedTarget && target.contains(event.relatedTarget)) return;
          hoveredRelationship = target;
          scheduleDirectRelationshipPreview(target);
        });
        relationshipHitOverlay.addEventListener('pointerout', function (event) {
          var target = event.target.closest('[data-relationship-hit-key]');
          if (!target || (event.relatedTarget && target.contains(event.relatedTarget))) return;
          if (hoveredRelationship === target) hoveredRelationship = null;
          syncRelationshipPreview();
        });
        relationshipHitOverlay.addEventListener('focusin', function (event) {
          var target = event.target.closest('[data-relationship-hit-key]');
          if (!target || directRelationshipBlocked()) return;
          focusedRelationship = target;
          if (!pinnedRelationshipKey) previewRelationship(target, { direct: true });
        });
        relationshipHitOverlay.addEventListener('focusout', function (event) {
          var target = event.target.closest('[data-relationship-hit-key]');
          if (!target || (event.relatedTarget && target.contains(event.relatedTarget))) return;
          if (focusedRelationship === target) focusedRelationship = null;
          syncRelationshipPreview();
        });
        relationshipHitOverlay.addEventListener('click', function (event) {
          var target = event.target.closest('[data-relationship-hit-key]');
          if (!target || directRelationshipBlocked()) return;
          event.preventDefault();
          event.stopPropagation();
          focusedRelationship = null;
          hoveredRelationship = null;
          inspectRelationship(target.getAttribute('data-relationship-key'));
        });
        relationshipHitOverlay.addEventListener('keydown', function (event) {
          if (event.isComposing || event.keyCode === 229) return;
          var target = event.target.closest('[data-relationship-hit-key]');
          if (!target) return;
          if (event.key === 'Escape' && pinnedRelationshipKey) {
            event.preventDefault();
            clear({ updateUrl: false });
            return;
          }
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            focusedRelationship = null;
            hoveredRelationship = null;
            inspectRelationship(target.getAttribute('data-relationship-key'));
            return;
          }
          if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft' && event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Home' && event.key !== 'End') return;
          var index = relationshipHitTargets.indexOf(target);
          if (event.key === 'Home') index = 0;
          else if (event.key === 'End') index = relationshipHitTargets.length - 1;
          else if (event.key === 'ArrowRight' || event.key === 'ArrowDown') index = (index + 1) % relationshipHitTargets.length;
          else index = (index - 1 + relationshipHitTargets.length) % relationshipHitTargets.length;
          event.preventDefault();
          relationshipHitTargets.forEach(function (item, itemIndex) { item.setAttribute('tabindex', itemIndex === index ? '0' : '-1'); });
          try { relationshipHitTargets[index].focus({ preventScroll: true }); }
          catch (_) { try { relationshipHitTargets[index].focus(); } catch (_) {} }
        });
        return relationshipHitTargets.length;
      }
      function renderRelationshipLens(id, byId) {
        hoveredRelationship = null;
        focusedRelationship = null;
        clearRelationshipPreview({ clearPin: true });
        renderPassport(id, byId[id]);
        var relationships = relationshipsFor(id, byId);
        chip.removeAttribute('data-relations-expanded');
        relationsBtn.setAttribute('aria-expanded', 'false');
        relationsBtn.textContent = viewerCount('viewer.passport.relationship.count', relationships.length);
        relationsBtn.setAttribute('aria-label', viewerCount('viewer.passport.relationship.show', relationships.length));
        var counts = { out: 0, in: 0, loop: 0 };
        relationships.forEach(function (relationship) { counts[relationship.direction] += 1; });
        summary.textContent = viewerText('viewer.passport.relationship.summary', {
          out: counts.out,
          in: counts.in,
          loops: counts.loop ? viewerText('viewer.passport.relationship.loops', { count: counts.loop }) : ''
        });
        renderReachabilityControls(id);
        relationshipList.textContent = '';
        if (!relationships.length) {
          var empty = document.createElement('p');
          empty.className = 'relationship-lens-empty';
          empty.textContent = viewerText('viewer.passport.relationship.none');
          relationshipList.appendChild(empty);
          return;
        }

        [
          { id: 'out', label: viewerText('viewer.passport.relationship.group.out') },
          { id: 'in', label: viewerText('viewer.passport.relationship.group.in') },
          { id: 'loop', label: viewerText('viewer.passport.relationship.group.loop') }
        ].forEach(function (group) {
          var items = relationships.filter(function (relationship) { return relationship.direction === group.id; });
          if (!items.length) return;
          var section = document.createElement('div');
          section.className = 'relationship-lens-group';
          var heading = document.createElement('span');
          heading.className = 'relationship-lens-group-title';
          heading.textContent = group.label + ' · ' + items.length;
          section.appendChild(heading);
          items.forEach(function (relationship) {
            var button = document.createElement('button');
            button.type = 'button';
            button.className = 'relationship-lens-row';
            button.setAttribute('data-direction', relationship.direction);
            button.setAttribute('data-relationship-target', relationship.neighborId);
            button.setAttribute('data-relationship-key', relationship.key);
            button.setAttribute('data-relationship-from', relationship.from);
            button.setAttribute('data-relationship-to', relationship.to);
            if (relationship.detail) button.setAttribute('aria-description', relationship.detail);
            if (relationship.id) button.setAttribute('data-relationship-id', relationship.id);
            button.setAttribute('aria-label', viewerText('viewer.passport.relationship.row', {
              group: group.label,
              relationship: relationship.label,
              neighbor: relationship.neighborLabel
            }));
            var direction = document.createElement('span');
            direction.className = 'relationship-lens-direction';
            direction.setAttribute('aria-hidden', 'true');
            direction.textContent = viewerText(relationship.direction === 'out'
              ? 'viewer.passport.relationship.direction.out'
              : relationship.direction === 'in'
                ? 'viewer.passport.relationship.direction.in'
                : 'viewer.passport.relationship.direction.loop');
            var target = document.createElement('strong');
            target.textContent = relationship.neighborLabel;
            var relation = document.createElement('small');
            relation.textContent = relationship.label;
            button.appendChild(direction);
            button.appendChild(target);
            button.appendChild(relation);
            section.appendChild(button);
          });
          relationshipList.appendChild(section);
        });
      }
      function lensPlacementBounds() {
        var containerRect = container.getBoundingClientRect();
        if (containerRect.width <= 0 || containerRect.height <= 0 || chip.offsetWidth <= 0 || chip.offsetHeight <= 0) return null;
        var padding = window.innerWidth <= 720 ? 8 : 16;
        var visibleLeft = Math.max(padding, -containerRect.left + padding);
        var visibleRight = Math.min(
          container.clientWidth - padding,
          window.innerWidth - containerRect.left - padding
        );
        var visibleTop = Math.max(padding, -containerRect.top + padding);
        var visibleBottom = Math.min(
          container.clientHeight - padding,
          window.innerHeight - containerRect.top - padding
        );
        var minLeft = visibleLeft;
        var minTop = Math.min(visibleTop, Math.max(padding, visibleBottom - chip.offsetHeight));
        return {
          containerRect: containerRect,
          minLeft: minLeft,
          maxLeft: Math.max(minLeft, visibleRight - chip.offsetWidth),
          minTop: minTop,
          maxTop: Math.max(minTop, visibleBottom - chip.offsetHeight)
        };
      }
      function manualLensPlacementAvailable() {
        return window.innerWidth > 720 && (!finePointerQuery || finePointerQuery.matches);
      }
      function clampLensPosition(position, bounds) {
        if (!position || !bounds) return null;
        return {
          left: Math.max(bounds.minLeft, Math.min(bounds.maxLeft, position.left)),
          top: Math.max(bounds.minTop, Math.min(bounds.maxTop, position.top))
        };
      }
      function currentLensPosition() {
        var bounds = lensPlacementBounds();
        if (!bounds) return null;
        var rect = chip.getBoundingClientRect();
        return clampLensPosition({
          left: rect.left - bounds.containerRect.left,
          top: rect.top - bounds.containerRect.top
        }, bounds);
      }
      function applyManualLensPosition(position) {
        if (!manualLensPlacementAvailable()) return false;
        var bounds = lensPlacementBounds();
        var clamped = clampLensPosition(position, bounds);
        if (!clamped) return false;
        manualLensPosition = clamped;
        chip.setAttribute('data-manual-placement', 'true');
        chip.style.left = Math.round(clamped.left) + 'px';
        chip.style.top = Math.round(clamped.top) + 'px';
        if (Archify.radar && typeof Archify.radar.sync === 'function') Archify.radar.sync();
        return true;
      }
      function resetLensPlacement(options) {
        options = options || {};
        manualLensPosition = null;
        chip.removeAttribute('data-manual-placement');
        chip.style.removeProperty('left');
        chip.style.removeProperty('top');
        if (options.reposition !== false && !chip.hidden) requestLensPlacement();
      }
      function beginLensDrag(event) {
        if (!manualLensPlacementAvailable() || event.button !== 0 || lensDrag) return;
        var start = currentLensPosition();
        if (!start) return;
        event.preventDefault();
        event.stopPropagation();
        lensDrag = {
          pointerId: event.pointerId,
          originX: event.clientX,
          originY: event.clientY,
          start: start,
          previousManual: manualLensPosition ? { left: manualLensPosition.left, top: manualLensPosition.top } : null,
          moved: false
        };
        chip.setAttribute('data-panel-dragging', 'true');
        try { moveBtn.setPointerCapture(event.pointerId); } catch (_) {}
      }
      function moveLensDrag(event) {
        if (!lensDrag || lensDrag.pointerId !== event.pointerId) return;
        var dx = event.clientX - lensDrag.originX;
        var dy = event.clientY - lensDrag.originY;
        if (!lensDrag.moved && Math.hypot(dx, dy) <= 3) return;
        lensDrag.moved = true;
        event.preventDefault();
        event.stopPropagation();
        applyManualLensPosition({ left: lensDrag.start.left + dx, top: lensDrag.start.top + dy });
      }
      function finishLensDrag(event, cancel) {
        if (!lensDrag || lensDrag.pointerId !== event.pointerId) return;
        event.preventDefault();
        event.stopPropagation();
        var activeDrag = lensDrag;
        lensDrag = null;
        if (activeDrag.moved) lensDragClickPointer = activeDrag.pointerId;
        chip.removeAttribute('data-panel-dragging');
        try { moveBtn.releasePointerCapture(event.pointerId); } catch (_) {}
        if (!cancel) return;
        manualLensPosition = activeDrag.previousManual
          ? { left: activeDrag.previousManual.left, top: activeDrag.previousManual.top }
          : null;
        if (manualLensPosition && manualLensPlacementAvailable()) {
          applyManualLensPosition(manualLensPosition);
        } else {
          chip.removeAttribute('data-manual-placement');
          chip.style.removeProperty('left');
          chip.style.removeProperty('top');
          if (!chip.hidden) requestLensPlacement();
        }
      }
      function moveLensWithKeyboard(event) {
        if (event.key === 'Home') {
          event.preventDefault();
          resetLensPlacement();
          return;
        }
        if (event.metaKey || event.ctrlKey || event.altKey || !manualLensPlacementAvailable()) return;
        var directions = {
          ArrowLeft: [-1, 0],
          ArrowRight: [1, 0],
          ArrowUp: [0, -1],
          ArrowDown: [0, 1]
        };
        var direction = directions[event.key];
        if (!direction) return;
        event.preventDefault();
        var current = manualLensPosition || currentLensPosition();
        if (!current) return;
        var distance = event.shiftKey ? 4 : 16;
        applyManualLensPosition({
          left: current.left + direction[0] * distance,
          top: current.top + direction[1] * distance
        });
      }
      var lensFrame = 0;
      function placeRelationshipLens() {
        if (lensFrame) {
          cancelAnimationFrame(lensFrame);
          lensFrame = 0;
        }
        if (chip.hidden || activeIds.length !== 1) return;
        if (compactPassportViewport()) compactPassportHeight();
        else {
          chip.style.removeProperty('--passport-viewport-top');
          chip.scrollTop = 0;
        }
        var node = svg.querySelector('[data-node-id="' + activeIds[0] + '"]');
        if (!node) return;
        var containerRect = container.getBoundingClientRect();
        var nodeRect = node.getBoundingClientRect();
        if (containerRect.bottom <= 0 || containerRect.top >= window.innerHeight) return;
        fitExplanation();
        var padding = window.innerWidth <= 720 ? 8 : 16;
        var visibleTop = Math.max(padding, -containerRect.top + padding);
        var visibleBottom = Math.min(containerRect.height - padding, window.innerHeight - containerRect.top - padding);
        var maxTop = Math.max(padding, visibleBottom - chip.offsetHeight);
        var minTop = Math.min(visibleTop, maxTop);
        var mobile = window.innerWidth <= 720;
        if (!manualLensPlacementAvailable()) {
          chip.removeAttribute('data-manual-placement');
          chip.style.removeProperty('left');
        } else if (manualLensPosition) {
          applyManualLensPosition(manualLensPosition);
          return;
        }
        var nodeCenter = nodeRect.top - containerRect.top + nodeRect.height / 2;
        var previewingOnMobile = mobile && chip.getAttribute('data-relationship-previewing') === 'true';
        var compactOnMobile = mobile && chip.getAttribute('data-relations-expanded') !== 'true';
        var preferred;
        if (compactOnMobile) {
          var nodeTop = nodeRect.top - containerRect.top;
          var nodeBottom = nodeRect.bottom - containerRect.top;
          var gap = 10;
          var above = nodeTop - chip.offsetHeight - gap;
          var below = nodeBottom + gap;
          if (above >= visibleTop) preferred = above;
          else if (below + chip.offsetHeight <= visibleBottom - 56) preferred = below;
          else preferred = nodeCenter < (visibleTop + visibleBottom) / 2
            ? Math.max(minTop, visibleBottom - chip.offsetHeight - 56)
            : visibleTop;
        } else if (previewingOnMobile) {
          var pinnedTop = visibleTop;
          var pinnedBottom = Math.max(minTop, visibleBottom - chip.offsetHeight - 56);
          preferred = nodeCenter < (visibleTop + visibleBottom) / 2 ? pinnedBottom : pinnedTop;
        } else {
          preferred = nodeCenter - chip.offsetHeight / 2;
        }
        var top = Math.max(minTop, Math.min(maxTop, preferred));
        var chipRect = chip.getBoundingClientRect();
        var safeGap = 10;
        var protectViewerChrome = !mobile || compactOnMobile || previewingOnMobile;
        var protectedRects = (protectViewerChrome
          ? [svg.querySelector('[data-legend]'), container.querySelector('.diagram-nav')]
          : [])
          .filter(function (element) {
            if (!element || element.hidden) return false;
            var style = window.getComputedStyle(element);
            return style.display !== 'none' && style.visibility !== 'hidden';
          })
          .map(function (element) { return element.getBoundingClientRect(); })
          .filter(function (rect) {
            return rect.width > 0 && rect.height > 0 &&
              chipRect.left < rect.right + safeGap && chipRect.right > rect.left - safeGap;
          });
        if (protectedRects.length) {
          var candidates = [top, minTop, maxTop];
          protectedRects.forEach(function (rect) {
            candidates.push(
              rect.top - containerRect.top - chip.offsetHeight - safeGap,
              rect.bottom - containerRect.top + safeGap
            );
          });
          var valid = candidates.map(function (candidate) {
            return Math.max(minTop, Math.min(maxTop, candidate));
          }).filter(function (candidate, index, all) {
            if (all.indexOf(candidate) !== index) return false;
            var candidateTop = containerRect.top + candidate;
            var candidateBottom = candidateTop + chip.offsetHeight;
            return protectedRects.every(function (rect) {
              return candidateBottom <= rect.top - safeGap || candidateTop >= rect.bottom + safeGap;
            });
          });
          valid.sort(function (first, second) {
            return Math.abs(first - preferred) - Math.abs(second - preferred);
          });
          if (valid.length) top = valid[0];
        }
        chip.style.top = Math.round(top) + 'px';
        if (Archify.radar && typeof Archify.radar.sync === 'function') Archify.radar.sync();
      }
      function requestLensPlacement() {
        if (lensFrame) return;
        lensFrame = requestAnimationFrame(placeRelationshipLens);
      }
      function clear(options) {
        options = options || {};
        if (lensDrag) {
          var dragPointerId = lensDrag.pointerId;
          lensDrag = null;
          chip.removeAttribute('data-panel-dragging');
          try { moveBtn.releasePointerCapture(dragPointerId); } catch (_) {}
        }
        var restoreNode = options.restoreFocus === true && activeIds.length === 1
          ? svg.querySelector('[data-node-id="' + activeIds[0] + '"]')
          : null;
        clearReachability({ updateUrl: false });
        if (Archify.intentTrace && typeof Archify.intentTrace.clear === 'function') {
          Archify.intentTrace.clear({ announce: false });
        }
        hoveredRelationship = null;
        focusedRelationship = null;
        clearRelationshipPreview({ clearPin: true });
        activeIds = [];
        svg.removeAttribute('data-focus-active');
        nodes().forEach(function (node) {
          node.removeAttribute('data-focus-match');
          node.removeAttribute('data-focus-selected');
          node.setAttribute('aria-pressed', 'false');
        });
        edges().forEach(function (edge) { edge.removeAttribute('data-focus-match'); });
        closeExplanation({ restoreFocus: false });
        if (explainBtn) explainBtn.hidden = true;
        chip.hidden = true;
        label.textContent = '';
        detail.textContent = '';
        detail.hidden = true;
        kind.textContent = '';
        kind.hidden = true;
        context.textContent = '';
        context.hidden = true;
        tag.textContent = '';
        tag.hidden = true;
        semanticId.textContent = '';
        semanticId.hidden = true;
        evidence.hidden = true;
        evidenceLinks.textContent = '';
        repositoryLink.removeAttribute('href');
        repositoryLink.textContent = '';
        summary.textContent = '';
        reachSection.hidden = true;
        upstreamCount.textContent = '0';
        downstreamCount.textContent = '0';
        upstreamBtn.disabled = true;
        downstreamBtn.disabled = true;
        relationshipList.textContent = '';
        copyBtn.textContent = viewerText('viewer.passport.copy');
        copyBtn.setAttribute('aria-label', viewerText('viewer.passport.copy.focus'));
        relationsBtn.textContent = viewerText('viewer.passport.relations');
        relationsBtn.setAttribute('aria-label', viewerText('viewer.passport.relations.show'));
        relationsBtn.setAttribute('aria-expanded', 'false');
        chip.removeAttribute('data-relations-expanded');
        if (options.preserveLensPlacement !== true) resetLensPlacement({ reposition: false });
        if (options.preserveView !== true && Archify.view && typeof Archify.view.reset === 'function') {
          Archify.view.reset({ automatic: true });
        }
        if (options.updateUrl !== false) {
          try { history.replaceState(null, '', location.pathname + location.search); } catch (_) {}
        }
        if (restoreNode) {
          try { restoreNode.focus({ preventScroll: true }); }
          catch (_) { try { restoreNode.focus(); } catch (_) {} }
        }
      }

      function setMany(ids, options) {
        options = options || {};
        if (Archify.semanticLens && typeof Archify.semanticLens.clearPreview === 'function') Archify.semanticLens.clearPreview();
        if (Archify.semanticLens && Archify.semanticLens.active()) {
          Archify.semanticLens.clear({ updateUrl: false, preserveView: true, closePanel: true });
        }
        if (options.preserveRoute !== true && Archify.routeProbe && typeof Archify.routeProbe.clear === 'function') {
          Archify.routeProbe.clear({ updateUrl: false, restoreFocus: false });
        }
        var nodeList = nodes();
        var byId = Object.create(null);
        nodeList.forEach(function (node) { byId[node.getAttribute('data-node-id')] = node; });
        var normalized = [];
        (ids || []).forEach(function (id) {
          if (byId[id] && normalized.indexOf(id) === -1) normalized.push(id);
        });
        if (!normalized.length) return false;
        // Hash restoration and internal selections use this path too. Reveal
        // tree ancestors before measuring the selected node for its lens.
        if (Archify.treeBranches && Archify.treeBranches.active) {
          normalized.forEach(function (id) { Archify.treeBranches.reveal(id); });
        }
        if (normalized.length === activeIds.length && normalized.every(function (id, index) { return activeIds[index] === id; }) && options.toggle !== false) {
          clear();
          return true;
        }

        var preserveLensPlacement = activeIds.length === 1 && normalized.length === 1 && !chip.hidden;
        clear({ updateUrl: false, preserveView: true, preserveLensPlacement: preserveLensPlacement });
        activeIds = normalized;
        var selected = Object.create(null);
        var related = Object.create(null);
        var seenEdges = {};
        var matchedEdges = 0;
        normalized.forEach(function (id) { selected[id] = true; related[id] = true; });
        var selectionMode = options.mode === 'selection' || normalized.length > 1;

        edges().forEach(function (edge) {
          var from = edge.getAttribute('data-edge-from');
          var to = edge.getAttribute('data-edge-to');
          var match = selectionMode ? selected[from] && selected[to] : selected[from] || selected[to];
          if (!match) return;
          edge.setAttribute('data-focus-match', '');
          if (!selectionMode) { related[from] = true; related[to] = true; }
          var edgeKey = edge.getAttribute('data-edge-key') || (from + '\u0000' + to + '\u0000' + (edge.getAttribute('data-edge-label') || ''));
          if (!seenEdges[edgeKey]) { seenEdges[edgeKey] = true; matchedEdges += 1; }
        });
        nodeList.forEach(function (node) {
          var nodeId = node.getAttribute('data-node-id');
          if (related[nodeId]) node.setAttribute('data-focus-match', '');
          if (selected[nodeId]) {
            node.setAttribute('data-focus-selected', '');
            node.setAttribute('aria-pressed', 'true');
          }
        });
        svg.setAttribute('data-focus-active', normalized.join(' '));
        var defaultLabel = normalized.length === 1
          ? nodeLabel(byId[normalized[0]], normalized[0])
          : viewerText('viewer.focus.selectedNodes', { count: normalized.length });
        label.textContent = options.label || defaultLabel;
        chip.hidden = options.hideChip === true || normalized.length !== 1 || selectionMode;
        if (!chip.hidden) {
          renderRelationshipLens(normalized[0], byId);
          placeRelationshipLens();
        }
        if (options.updateUrl !== false) {
          var key = options.urlKey || 'focus';
          var value = options.urlValue || normalized[0];
          try { history.replaceState(null, '', location.pathname + location.search + '#' + key + '=' + encodeURIComponent(value)); } catch (_) {}
        }
        return true;
      }

      function set(id, options) {
        options = options || {};
        options.mode = 'neighborhood';
        return setMany([id], options);
      }

      function copyFocusLink() {
        if (activeIds.length !== 1) return Promise.resolve(false);
        var record = pinnedRelationshipRecord();
        var relationId = record && record.id;
        var value = readerLink(relationId
          ? 'relation=' + encodeURIComponent(relationId)
          : 'focus=' + encodeURIComponent(activeIds[0]) + (reachabilityMode ? '&reach=' + reachabilityMode : ''));
        return (value === null ? Promise.resolve(false) : copyReaderText(value)).then(function (copied) {
          copyBtn.textContent = viewerText(copied ? 'viewer.common.copied' : 'viewer.common.copyFailed');
          copyBtn.setAttribute('aria-label', copied
            ? viewerText(relationId ? 'viewer.passport.copy.pinned.success' : 'viewer.passport.copy.focused.success')
            : viewerText(relationId ? 'viewer.passport.copy.pinned.failed' : 'viewer.passport.copy.focused.failed'));
          window.setTimeout(function () {
            renderRelationshipCopyAction();
          }, 1600);
          return copied;
        });
      }

      svg.addEventListener('click', function (event) {
        if (container.getAttribute('data-just-panned') === 'true') return;
        var node = event.target.closest('[data-node-id]');
        if (node) {
          // Ctrl/Cmd+单击：跳过 focus，直接打开 Passport 列表第一项子图
          if ((event.ctrlKey || event.metaKey) && openPrimaryDrilldown(node)) {
            event.preventDefault();
            return;
          }
          // Alt+单击：即使节点包了原生 <a> 也不跳，只 focus（审稿：探路仍要能选中）
          if (event.altKey) {
            event.preventDefault();
          } else if (event.target.closest('a[data-archify-drilldown]')) {
            // 单目标：交给浏览器跟 <a>，不再 set(id) 以免抢导航
            return;
          }
          var id = node.getAttribute('data-node-id');
          set(id);
          if (activeIds.indexOf(id) !== -1 && Archify.view && typeof Archify.view.reveal === 'function') {
            Archify.view.reveal([id], { includeNeighbors: true, reason: 'focus' });
          }
        }
        else if (activeIds.length) clear();
      });
      // 双击同样默认打开排在最上面的子图（与 Ctrl+单击一致）
      svg.addEventListener('dblclick', function (event) {
        if (container.getAttribute('data-just-panned') === 'true') return;
        var node = event.target.closest('[data-node-id]');
        if (!node) return;
        if (openPrimaryDrilldown(node)) {
          event.preventDefault();
        }
      });

      svg.addEventListener('keydown', function (event) {
        var node = event.target.closest('[data-node-id]');
        if (!node || (event.key !== 'Enter' && event.key !== ' ')) return;
        event.preventDefault();
        var id = node.getAttribute('data-node-id');
        set(id);
        if (activeIds.indexOf(id) !== -1 && Archify.view && typeof Archify.view.reveal === 'function') {
          Archify.view.reveal([id], { includeNeighbors: true, reason: 'focus' });
        }
      });
      moveBtn.addEventListener('pointerdown', beginLensDrag);
      moveBtn.addEventListener('pointermove', moveLensDrag);
      moveBtn.addEventListener('pointerup', function (event) { finishLensDrag(event, false); });
      moveBtn.addEventListener('pointercancel', function (event) { finishLensDrag(event, true); });
      moveBtn.addEventListener('lostpointercapture', function (event) { finishLensDrag(event, true); });
      moveBtn.addEventListener('dblclick', function (event) {
        event.preventDefault();
        event.stopPropagation();
        resetLensPlacement();
      });
      moveBtn.addEventListener('keydown', moveLensWithKeyboard);
      clearBtn.addEventListener('click', function () { clear({ restoreFocus: true }); });
      copyBtn.addEventListener('click', copyFocusLink);
      if (explainBtn) explainBtn.addEventListener('click', function (event) { event.stopPropagation(); toggleExplanation(); });
      if (explanationBack) {
        explanationBack.addEventListener('click', function (event) { event.stopPropagation(); closeExplanation(); });
      }
      if (parentBackBtn) parentBackBtn.addEventListener('click', navigateToParent);
      rewriteDrilldownAnchors();
      syncParentBackControls();
      upstreamBtn.addEventListener('click', function () { applyReachability('upstream'); });
      downstreamBtn.addEventListener('click', function () { applyReachability('downstream'); });
      relationsBtn.addEventListener('click', function () {
        var expanded = chip.getAttribute('data-relations-expanded') === 'true';
        if (expanded) chip.removeAttribute('data-relations-expanded');
        else chip.setAttribute('data-relations-expanded', 'true');
        relationsBtn.setAttribute('aria-expanded', expanded ? 'false' : 'true');
        relationsBtn.setAttribute('aria-label', viewerText(expanded
          ? 'viewer.passport.relations.show'
          : 'viewer.passport.relations.hide'));
        placeRelationshipLens();
      });
      relationshipList.addEventListener('click', function (event) {
        var button = event.target.closest('[data-relationship-target]');
        if (!button) return;
        var id = button.getAttribute('data-relationship-target');
        set(id, { toggle: false });
        if (Archify.view && typeof Archify.view.reveal === 'function') {
          Archify.view.reveal([id], { includeNeighbors: true, reason: 'relationship' });
        }
        var node = svg.querySelector('[data-node-id="' + id + '"]');
        if (node) {
          try { node.focus({ preventScroll: true }); } catch (_) { try { node.focus(); } catch (_) {} }
        }
      });
      relationshipList.addEventListener('pointerover', function (event) {
        if (event.pointerType === 'touch') return;
        if (finePointerQuery && !finePointerQuery.matches) return;
        var button = event.target.closest('[data-relationship-key]');
        if (!button || !relationshipList.contains(button)) return;
        if (event.relatedTarget && button.contains(event.relatedTarget)) return;
        hoveredRelationship = button;
        syncRelationshipPreview();
      });
      relationshipList.addEventListener('pointerout', function (event) {
        var button = event.target.closest('[data-relationship-key]');
        if (!button || (event.relatedTarget && button.contains(event.relatedTarget))) return;
        if (hoveredRelationship === button) hoveredRelationship = null;
        syncRelationshipPreview();
      });
      relationshipList.addEventListener('focusin', function (event) {
        var button = event.target.closest('[data-relationship-key]');
        if (!button) return;
        focusedRelationship = button;
        syncRelationshipPreview();
      });
      relationshipList.addEventListener('focusout', function (event) {
        var button = event.target.closest('[data-relationship-key]');
        if (!button || (event.relatedTarget && button.contains(event.relatedTarget))) return;
        if (focusedRelationship === button) focusedRelationship = null;
        syncRelationshipPreview();
      });
      relationshipList.addEventListener('keydown', function (event) {
        if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Home' && event.key !== 'End') return;
        var buttons = Array.prototype.slice.call(relationshipList.querySelectorAll('[data-relationship-target]'));
        if (!buttons.length) return;
        var index = buttons.indexOf(document.activeElement);
        if (event.key === 'Home') index = 0;
        else if (event.key === 'End') index = buttons.length - 1;
        else if (event.key === 'ArrowDown') index = Math.min(buttons.length - 1, Math.max(0, index + 1));
        else index = Math.max(0, index < 0 ? 0 : index - 1);
        event.preventDefault();
        buttons[index].focus();
      });
      document.addEventListener('pointerdown', function () {
        lensDragClickPointer = null;
      }, true);
      document.addEventListener('click', function (event) {
        // Losing capture (for example when a resize hides the handle) can
        // retarget this drag's final click to the page. It is not dismissal.
        // A new pointerdown releases the guard; keyboard clicks remain live.
        if (lensDragClickPointer != null && event.detail > 0 &&
            (event.pointerId == null || event.pointerId === lensDragClickPointer)) {
          lensDragClickPointer = null;
          event.preventDefault();
          event.stopPropagation();
          return;
        }
        var target = event.target;
        if (chip.hidden || !target || typeof target.closest !== 'function' || chip.contains(target)) return;
        if (container.getAttribute('data-just-panned') === 'true') return;
        // Export consumes the active semantic snapshot and the diagram nav
        // operates on it; neither is an outside selection. Genuine outside
        // activation still clears it.
        if (target.closest('[data-node-id], [data-relationship-hit-key], .overview-map, .diagram-nav, #btn-export, #export-menu')) return;
        clear();
      }, true);
      window.addEventListener('scroll', requestLensPlacement, { passive: true });
      window.addEventListener('resize', requestLensPlacement);
      container.addEventListener('scroll', requestLensPlacement, { passive: true });
      // Reader and Chrome may finish resizing the stage after window resize.
      // The absolute Passport does not resize its container when reclamped.
      if (typeof ResizeObserver === 'function') {
        new ResizeObserver(function () {
          if (!chip.hidden) requestLensPlacement();
        }).observe(container);
      }
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) removeRelationshipPulse();
      });
      function syncRelationshipMotionPreference(event) {
        if (event.matches) removeRelationshipPulse();
      }
      if (reducedMotionQuery) {
        if (typeof reducedMotionQuery.addEventListener === 'function') {
          reducedMotionQuery.addEventListener('change', syncRelationshipMotionPreference);
        } else if (typeof reducedMotionQuery.addListener === 'function') {
          reducedMotionQuery.addListener(syncRelationshipMotionPreference);
        }
      }

      installRelationshipHitTargets();

      function syncFocusFromHash() {
        try {
          var params = new URLSearchParams(location.hash.replace(/^#/, ''));
          var relation = params.get('relation');
          var initial = params.get('focus');
          var reach = params.get('reach');
          if (relation) {
            if (html.getAttribute('data-embed') === 'true' ||
                !inspectRelationshipById(relation, { updateUrl: false, toggle: false })) clear({ updateUrl: false });
          }
          else if (initial) {
            if (set(initial, { updateUrl: false, toggle: false }) &&
                (reach === 'upstream' || reach === 'downstream')) {
              applyReachability(reach, { updateUrl: false, toggle: false, reveal: false });
            }
          }
          else clear({ updateUrl: false });
        } catch (_) {}
      }

      window.addEventListener('hashchange', syncFocusFromHash);
      syncFocusFromHash();

      return {
        set: set,
        setMany: setMany,
        clear: clear,
        copyLink: copyFocusLink,
        explain: toggleExplanation,
        explaining: function () { return chip.getAttribute('data-explaining') === 'true'; },
        reach: applyReachability,
        clearReach: clearReachability,
        reachabilitySnapshot: reachabilitySnapshot,
        inspectRelationship: inspectRelationship,
        inspectRelationshipById: inspectRelationshipById,
        reposition: placeRelationshipLens,
        relationship: function () {
          var record = pinnedRelationshipRecord();
          return record ? { id: record.id || null, key: record.key, from: record.from, to: record.to, label: record.label } : null;
        },
        reachability: function () {
          return activeReachability ? {
            direction: activeReachability.direction,
            originId: activeReachability.originId,
            nodeIds: activeReachability.nodeIds.slice(),
            edgeKeys: activeReachability.edgeKeys.slice(),
            maxDepth: activeReachability.maxDepth
          } : null;
        },
        active: function () { return activeIds.length === 0 ? null : (activeIds.length === 1 ? activeIds[0] : activeIds.slice()); }
      };
    })();


    /* ============================================================
       Intent Trace — temporary one-hop topology before durable focus.
       Fine-pointer hover and keyboard focus share the same stable-ID preview;
       touch continues directly to the existing click-to-focus contract.
       ============================================================ */
    Archify.intentTrace = (function () {
      var html = document.documentElement;
      var container = document.querySelector('.diagram-container');
      var svg = container.querySelector(':scope > svg');
      var status = document.getElementById('intent-trace-status');
      var namespace = 'http://www.w3.org/2000/svg';
      var activeId = null;
      var hoveredNode = null;
      var focusedNode = null;
      var enterTimer = null;

      function nodes() {
        return Array.prototype.slice.call(svg.querySelectorAll('[data-node-id]'));
      }
      function edges() {
        return Array.prototype.slice.call(svg.querySelectorAll('[data-edge-from][data-edge-to]'));
      }
      function nodeLabel(node, fallback) {
        return node.getAttribute('data-node-label') ||
          (node.getAttribute('aria-label') || fallback).replace(/^Focus\s+/, '').split(',')[0];
      }
      function finePointer() {
        return !window.matchMedia || window.matchMedia('(hover: hover) and (pointer: fine)').matches;
      }
      function reducedMotion() {
        return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      }
      function blocked() {
        return html.getAttribute('data-embed') === 'true' ||
          html.getAttribute('data-guide-open') === 'true' ||
          container.classList.contains('is-panning') ||
          svg.hasAttribute('data-lens-active') ||
          svg.hasAttribute('data-relationship-preview-active') ||
          !!(Archify.routeProbe && typeof Archify.routeProbe.active === 'function' && Archify.routeProbe.active()) ||
          !!(Archify.focus && typeof Archify.focus.active === 'function' && Archify.focus.active());
      }
      function edgeShapes(edge) {
        if (/^(path|line|polyline)$/i.test(edge.tagName)) return [edge];
        return Array.prototype.slice.call(edge.querySelectorAll('path:not([data-ambient-flow-overlay]), line, polyline'));
      }
      function removeOverlay() {
        Array.prototype.forEach.call(svg.querySelectorAll('[data-intent-trace-overlay]'), function (overlay) {
          overlay.remove();
        });
      }
      function clear(options) {
        options = options || {};
        if (enterTimer) window.clearTimeout(enterTimer);
        enterTimer = null;
        activeId = null;
        svg.removeAttribute('data-intent-trace-active');
        removeOverlay();
        nodes().forEach(function (node) {
          node.removeAttribute('data-intent-trace-match');
          node.removeAttribute('data-intent-trace-selected');
        });
        edges().forEach(function (edge) { edge.removeAttribute('data-intent-trace-match'); });
        if (options.announce !== false) status.textContent = '';
      }
      function traceGeometry(shape, direction) {
        var clone = shape.cloneNode(false);
        if (shape.getAttribute('data-motion-path')) clone.setAttribute('d', shape.getAttribute('data-motion-path'));
        clone.removeAttribute('data-motion-path');
        clone.removeAttribute('id');
        clone.removeAttribute('class');
        clone.removeAttribute('style');
        clone.removeAttribute('marker-start');
        clone.removeAttribute('marker-mid');
        clone.removeAttribute('marker-end');
        clone.removeAttribute('role');
        clone.removeAttribute('aria-label');
        clone.removeAttribute('aria-labelledby');
        clone.removeAttribute('data-animate');
        clone.removeAttribute('data-edge-from');
        clone.removeAttribute('data-edge-to');
        clone.removeAttribute('data-edge-key');
        clone.removeAttribute('data-edge-id');
        clone.removeAttribute('data-edge-label');
        clone.removeAttribute('data-intent-trace-match');
        clone.removeAttribute('data-intent-trace-selected');
        clone.setAttribute('class', 'intent-trace-flow');
        clone.setAttribute('data-direction', direction);
        clone.setAttribute('pathLength', '1');
        return clone;
      }
      function show(id, options) {
        options = options || {};
        if (!id || blocked()) {
          clear({ announce: false });
          return false;
        }
        if (activeId === id) return true;
        clear({ announce: false });
        var nodeList = nodes();
        var edgeList = edges();
        var byId = Object.create(null);
        nodeList.forEach(function (node) { byId[node.getAttribute('data-node-id')] = node; });
        var selected = byId[id];
        if (!selected) return false;

        var overlay = document.createElementNS(namespace, 'g');
        overlay.setAttribute('class', 'intent-trace-overlay');
        overlay.setAttribute('data-intent-trace-overlay', '');
        overlay.setAttribute('aria-hidden', 'true');
        var related = Object.create(null);
        var seen = {};
        var counts = { out: 0, in: 0, loop: 0 };
        related[id] = true;

        edgeList.forEach(function (edge) {
          var from = edge.getAttribute('data-edge-from');
          var to = edge.getAttribute('data-edge-to');
          if (from !== id && to !== id) return;
          var direction = from === id && to === id ? 'loop' : (from === id ? 'out' : 'in');
          var key = edge.getAttribute('data-edge-key') ||
            (from + '\u0000' + to + '\u0000' + (edge.getAttribute('data-edge-label') || ''));
          if (!seen[key]) {
            seen[key] = true;
            counts[direction] += 1;
          }
          related[from] = true;
          related[to] = true;
          edge.setAttribute('data-intent-trace-match', '');
          var wrapper = document.createElementNS(namespace, 'g');
          if (edge.hasAttribute('transform')) wrapper.setAttribute('transform', edge.getAttribute('transform'));
          edgeShapes(edge).forEach(function (shape) {
            wrapper.appendChild(traceGeometry(shape, direction));
          });
          if (wrapper.childNodes.length) overlay.appendChild(wrapper);
        });

        nodeList.forEach(function (node) {
          var nodeId = node.getAttribute('data-node-id');
          if (related[nodeId]) node.setAttribute('data-intent-trace-match', '');
          if (nodeId === id) node.setAttribute('data-intent-trace-selected', '');
        });
        if (overlay.childNodes.length) {
          var firstEdge = edgeList[0];
          var firstNode = svg.querySelector('[data-node-id]');
          if (firstEdge && firstEdge.parentNode) firstEdge.parentNode.insertBefore(overlay, firstEdge);
          else if (firstNode) svg.insertBefore(overlay, firstNode);
          else svg.appendChild(overlay);
        }
        activeId = id;
        svg.setAttribute('data-intent-trace-active', id);
        if (options.announce === true) {
          var total = counts.out + counts.in + counts.loop;
          status.textContent = viewerText('viewer.intent.summary', {
            label: nodeLabel(selected, id),
            out: counts.out,
            in: counts.in,
            loops: counts.loop ? viewerText('viewer.intent.loops', { count: counts.loop }) : '',
            total: total
          });
        }
        return true;
      }
      function schedule(node) {
        if (enterTimer) window.clearTimeout(enterTimer);
        enterTimer = window.setTimeout(function () {
          enterTimer = null;
          if (hoveredNode === node) show(node.getAttribute('data-node-id'), { announce: false });
        }, reducedMotion() ? 0 : 90);
      }
      function sync() {
        var candidate = focusedNode || hoveredNode;
        if (!candidate) {
          clear();
          return;
        }
        show(candidate.getAttribute('data-node-id'), { announce: candidate === focusedNode });
      }

      svg.addEventListener('pointerover', function (event) {
        var node = event.target.closest('[data-node-id]');
        if (!node || !finePointer() || event.pointerType === 'touch') return;
        if (event.relatedTarget && node.contains(event.relatedTarget)) return;
        hoveredNode = node;
        schedule(node);
      });
      svg.addEventListener('pointerout', function (event) {
        var node = event.target.closest('[data-node-id]');
        if (!node || (event.relatedTarget && node.contains(event.relatedTarget))) return;
        if (hoveredNode === node) hoveredNode = null;
        sync();
      });
      svg.addEventListener('focusin', function (event) {
        var node = event.target.closest('[data-node-id]');
        if (!node) return;
        focusedNode = node;
        show(node.getAttribute('data-node-id'), { announce: true });
      });
      svg.addEventListener('focusout', function (event) {
        var node = event.target.closest('[data-node-id]');
        if (!node || (event.relatedTarget && node.contains(event.relatedTarget))) return;
        if (focusedNode === node) focusedNode = null;
        sync();
      });
      container.addEventListener('pointerdown', function (event) {
        if (!event.target.closest('[data-node-id]')) clear({ announce: false });
      });
      window.addEventListener('blur', function () { clear({ announce: false }); });

      return {
        show: show,
        clear: clear,
        active: function () { return activeId; }
      };
    })();


    /* ============================================================
       Adaptive Reader Shell — one diagram across laptop and monitor.
       The canonical SVG and viewBox never change. On ordinary desktop pages,
       wide diagrams and measured intrinsic tall workflows receive enough outer width to use the available
       height without pushing summary cards below the viewport. Mobile,
       embed, presentation, print, and unmarked non-wide diagrams retain their own
       established layout contracts.
       ============================================================ */
    // Fixed script-private participants; the CLI sees only the joint wait below.
    const archifyLayoutOwners = { reader: null, viewerChrome: null };
    Archify.waitForStableLayout = function (options) {
      options = options || {};
      var maximumFrames = Math.max(1, Number(options.maximumFrames) || 240);
      var fontsReady = document.fonts && document.fonts.ready
        ? document.fonts.ready.catch(function () {})
        : Promise.resolve();
      return fontsReady.then(function () {
        if (typeof options.schedule === 'function') options.schedule();
        return new Promise(function (resolve, reject) {
          var previous = '';
          var stableFrames = 0;
          var sampledFrames = 0;
          function sample() {
            sampledFrames += 1;
            if (typeof options.pending === 'function' && options.pending()) {
              previous = '';
              stableFrames = 0;
            } else {
              var current = typeof options.snapshot === 'function' ? options.snapshot() : '';
              if (current === previous) stableFrames += 1;
              else {
                previous = current;
                stableFrames = 0;
              }
              if (stableFrames >= 3) {
                resolve({ stable: true, snapshot: current, sampledFrames: sampledFrames });
                return;
              }
            }
            if (sampledFrames >= maximumFrames) {
              reject(new Error(options.timeoutMessage || 'Layout did not reach stable dimensions.'));
              return;
            }
            requestAnimationFrame(sample);
          }
          requestAnimationFrame(sample);
        });
      });
    };

    Archify.readerLayout = (function () {
      var html = document.documentElement;
      var body = document.body;
      var shell = document.querySelector('.container');
      var diagram = document.querySelector('.diagram-container');
      var svg = diagram && diagram.querySelector(':scope > svg');
      var legend = svg && svg.querySelector('[data-legend]');
      var header = shell && shell.querySelector('.header');
      var cards = shell && shell.querySelector('.cards');
      var viewBox = svg && svg.viewBox && svg.viewBox.baseVal;
      var ratio = viewBox && viewBox.height > 0 ? viewBox.width / viewBox.height : 0;
      var readerFit = svg && svg.getAttribute('data-reader-fit');
      var fitCards = svg && svg.hasAttribute('data-reader-fit-cards');
      var widthFirstReading = readerFit === 'width-first';
      var automaticSequence = widthFirstReading && svg.hasAttribute('data-sequence-column-fit');
      var automaticLifecycle = widthFirstReading && svg.hasAttribute('data-lifecycle-layout');
      var readingScroll = widthFirstReading;
      var measuredHeightFit = readerFit === 'intrinsic-height' || widthFirstReading;
      var frame = 0;
      var settleFrame = 0;
      var lastWidth = 0;
      var automaticAreaHeight = 0;
      // Widest reader the overflow settle has accepted for this viewport (0 =
      // uncapped). Card copy rewraps as the reader narrows, so recomputing
      // from fixed heights alone would widen again and oscillate; only a
      // resize lifts the cap.
      var settledCap = 0;
      var sequenceShellFloor = 0;
      var WIDE_RATIO = 1.55;
      var MIN_DESKTOP_WIDTH = 1024;
      var MIN_READER_WIDTH = 960;
      var MAX_READER_WIDTH = 1920;
      var MAX_AUTOMATIC_SCALE = 1.5;
      var MIN_PROJECTED_NODE_TEXT_PX = 6;
      var declaredMinimumText = svg ? parseFloat(svg.getAttribute('data-reader-min-text') || '') : null;
      var requestedMinimumText = Number.isFinite(declaredMinimumText)
        ? Math.max(MIN_PROJECTED_NODE_TEXT_PX, declaredMinimumText)
        : MIN_PROJECTED_NODE_TEXT_PX;
      var declaredPrimaryText = svg ? parseFloat(svg.getAttribute('data-reader-primary-text') || '') : null;
      var SAFE_BOTTOM_GAP = 12;
      // The optional right rail uses spare width for notes.
      var RAIL_MIN_VIEWPORT = 1280;
      var RAIL_WIDTH = 288;
      var RAIL_GAP = 20;
      // A default rail must leave primary node labels comfortably readable;
      // otherwise it starts collapsed and the reader can still open it.
      var RAIL_COMFORT_PRIMARY_PX = 12;
      var railPanel = shell && shell.querySelector('.reader-rail');
      var feedback = document.querySelector('.page-feedback');
      var railReveal = document.getElementById('rail-reveal');
      var railCollapse = document.getElementById('rail-collapse');
      var railPlacement = document.getElementById('rail-placement');
      var RAIL_COLLAPSED_KEY = 'archify-rail-collapsed';
      var RAIL_PLACEMENT_KEY = 'archify-rail-placement';
      // Memory is the page's source of truth; storage only carries the choice
      // to later artifacts, so a blocked or full localStorage cannot freeze it.
      var preferences = Object.create(null);
      function readPreference(key) {
        if (key in preferences) return preferences[key];
        try { return localStorage.getItem(key); } catch (_) { return null; }
      }
      function writePreference(key, value) {
        preferences[key] = value;
        try { localStorage.setItem(key, value); } catch (_) {}
      }

      if (diagram && ratio >= WIDE_RATIO) {
        diagram.setAttribute('data-wide-diagram', 'true');
        html.setAttribute('data-diagram-shape', 'wide');
      }

      function number(value) {
        var parsed = parseFloat(value);
        return Number.isFinite(parsed) ? parsed : 0;
      }
      function visible(element) {
        return Boolean(element && !element.hidden && window.getComputedStyle(element).display !== 'none');
      }
      function outerHeight(element) {
        if (!visible(element)) return 0;
        var style = window.getComputedStyle(element);
        return element.getBoundingClientRect().height + number(style.marginTop) + number(style.marginBottom);
      }
      // Smallest scale that keeps node text at the requested floor and
      // context relationship labels readable. A declared wide reader holds
      // relationship labels to the requested floor too; every other reader
      // still keeps them at the 6px hard floor the browser gate enforces, so
      // a first-screen fit can never push them below it.
      function minimumReadableScale() {
        var nodeMinimum = null;
        var edgeMinimum = null;
        var selectors = 'text[data-node-label], text[data-boundary-label], text[data-detail="context"], g[data-detail="context"] text';
        Array.from(svg.querySelectorAll(selectors)).forEach(function (text) {
          if (text.getAttribute('data-detail') === 'fine' || text.closest('[data-detail="fine"]')) return;
          var sourceFontPx = parseFloat(text.getAttribute('font-size') || '');
          if (!Number.isFinite(sourceFontPx)) return;
          var primary = text.hasAttribute('data-node-label') || text.hasAttribute('data-boundary-label');
          var context = text.getAttribute('data-detail') === 'context' || Boolean(text.closest('g[data-detail="context"]'));
          if (!primary && context && text.closest('[data-edge-from][data-edge-to]')) {
            edgeMinimum = edgeMinimum == null ? sourceFontPx : Math.min(edgeMinimum, sourceFontPx);
          } else if (primary || text.closest('[data-node-id]')) {
            nodeMinimum = nodeMinimum == null ? sourceFontPx : Math.min(nodeMinimum, sourceFontPx);
          }
        });
        var edgeTarget = measuredHeightFit && ratio >= WIDE_RATIO && Number.isFinite(declaredMinimumText)
          ? requestedMinimumText
          : MIN_PROJECTED_NODE_TEXT_PX;
        var scale = 0;
        if (nodeMinimum != null) scale = Math.max(scale, requestedMinimumText / nodeMinimum);
        if (edgeMinimum != null) scale = Math.max(scale, edgeTarget / edgeMinimum);
        return scale > 0 ? Math.min(1, scale) : 1;
      }
      var sourcePrimary = null;
      if (svg) Array.from(svg.querySelectorAll('text[data-node-label]')).forEach(function (text) {
        var size = parseFloat(text.getAttribute('font-size') || '');
        if (Number.isFinite(size) && size > 0) sourcePrimary = sourcePrimary == null ? size : Math.max(sourcePrimary, size);
      });
      // SVG width at which the largest node label renders at targetPx. Every
      // renderer writes label font sizes, so the rail comfort check works for
      // all diagram types; only the renderer-declared floor needs metadata.
      function labelWidth(targetPx) {
        return sourcePrimary == null || !viewBox ? 0 : viewBox.width * targetPx / sourcePrimary;
      }
      function primaryReadingWidth() {
        if (!measuredHeightFit || !Number.isFinite(declaredPrimaryText) || declaredPrimaryText <= 0) return 0;
        // Primary labels should remain comfortable to read when cards or
        // auxiliary rows make a one-screen fit too small. Ordinary page
        // scroll preserves that reading size; viewport width still caps it.
        // A long title may already use a smaller fitted font. Preserve that
        // hierarchy rather than enlarging every other node to compensate.
        return labelWidth(declaredPrimaryText);
      }
      function eligible() {
        return Boolean(
          shell && diagram && svg && (ratio >= WIDE_RATIO || measuredHeightFit) &&
          window.innerWidth >= MIN_DESKTOP_WIDTH &&
          html.getAttribute('data-embed') !== 'true' &&
          html.getAttribute('data-present') !== 'true' &&
          (!window.matchMedia || !window.matchMedia('print').matches)
        );
      }
      function resetWidthLimits() {
        settledCap = 0;
        sequenceShellFloor = 0;
      }
      function clear() {
        html.style.removeProperty('--archify-reader-width');
        html.style.removeProperty('--archify-diagram-max-width');
        html.style.removeProperty('--archify-diagram-min-height');
        html.removeAttribute('data-reader-area');
        html.removeAttribute('data-reader-narrow');
        html.removeAttribute('data-reader-layout');
        html.removeAttribute('data-reader-overflow');
        setRail(false);
        lastWidth = 0;
        automaticAreaHeight = 0;
        resetWidthLimits();
        clearLegend();
      }
      function clearLegend() {
        if (!legend || !legend.hasAttribute('data-reader-legend-corner')) return;
        legend.removeAttribute('data-reader-legend-corner');
        legend.style.removeProperty('--archify-reader-legend-transform');
      }
      // Keep the original legend in its SVG: renderer hover/focus selectors and
      // canonical export still own that same group. Ordinary capped reading
      // and fitted automatic sequences borrow the outer corner at 25–100%.
      function syncLegend() {
        var cameraScale = Number(svg && svg.getAttribute('data-view-scale')) || 1;
        var cornerReading = html.getAttribute('data-reader-area') === 'true' || automaticSequence && !readingScroll;
        if (!legend || !eligible() || !cornerReading || cameraScale > 1.001) {
          clearLegend();
          return;
        }
        var box = legend.getBBox();
        var parentMatrix = legend.parentNode.getScreenCTM();
        if (!parentMatrix || !box.width || !box.height) {
          clearLegend();
          return;
        }
        var rect = diagram.getBoundingClientRect();
        var style = window.getComputedStyle(diagram);
        var scale = Math.min(svg.clientWidth / viewBox.width, svg.clientHeight / viewBox.height);
        if (!Number.isFinite(scale) || scale <= 0) {
          clearLegend();
          return;
        }
        var left = rect.left + number(style.borderLeftWidth) + number(style.paddingLeft);
        var right = rect.right - number(style.borderRightWidth) - number(style.paddingRight);
        var bottom = rect.bottom - number(style.borderBottomWidth) - number(style.paddingBottom);
        var top = bottom - box.height * scale;
        var nav = diagram.querySelector('.diagram-nav');
        var navRect = visible(nav) ? nav.getBoundingClientRect() : null;
        // Long or multi-row legends retain their canonical position if the
        // spare corner cannot hold them clear of the dock and content area.
        if (left + box.width * scale > right || top < rect.top + number(style.paddingTop) + number(style.borderTopWidth) ||
            (navRect && left < navRect.right + 10 && left + box.width * scale > navRect.left - 10 &&
              top < navRect.bottom + 10 && bottom > navRect.top - 10)) {
          clearLegend();
          return;
        }
        var matrix = parentMatrix.inverse().translate(left, top).scale(scale).translate(-box.x, -box.y);
        var value = 'matrix(' + [matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f].join(',') + ')';
        if (legend.style.getPropertyValue('--archify-reader-legend-transform') !== value) {
          legend.style.setProperty('--archify-reader-legend-transform', value);
        }
        if (!legend.hasAttribute('data-reader-legend-corner')) legend.setAttribute('data-reader-legend-corner', '');
      }
      // Rail modes: "true" docks beside the diagram, "collapsed" leaves only the
      // reveal control, "overlay" opens a drawer when docking would break the
      // readable floor, and "bottom" stacks notes and index below the diagram.
      function setRail(mode) {
        if (mode) {
          html.setAttribute('data-reader-rail', mode);
          html.style.setProperty('--archify-rail-width', RAIL_WIDTH + 'px');
          html.style.setProperty('--archify-rail-gap', RAIL_GAP + 'px');
        } else {
          html.removeAttribute('data-reader-rail');
          html.style.removeProperty('--archify-rail-width');
          html.style.removeProperty('--archify-rail-gap');
        }
        if (railReveal) railReveal.hidden = mode !== 'collapsed';
        if (railCollapse) {
          railCollapse.hidden = mode !== 'true' && mode !== 'overlay';
          railCollapse.setAttribute('aria-expanded', String(mode === 'true' || mode === 'overlay'));
        }
        if (railPlacement) {
          railPlacement.hidden = !mode || mode === 'collapsed' || (mode === 'bottom' && window.innerWidth < RAIL_MIN_VIEWPORT);
          railPlacement.setAttribute('data-placement', mode === 'bottom' ? 'bottom' : 'right');
          railPlacement.setAttribute('aria-label', viewerText(mode === 'bottom' ? 'viewer.rail.right' : 'viewer.rail.bottom'));
          railPlacement.title = railPlacement.getAttribute('aria-label');
        }
      }
      var outline = document.getElementById('node-outline');
      function hasCards() {
        return Boolean((cards && cards.children.length && !cards.hidden) || (outline && !outline.hidden));
      }
      function fitBottomCards() {
        return fitCards && html.getAttribute('data-reader-rail') === 'bottom' && visible(cards);
      }
      // The diagram can pass containment on its own when bottom notes or the
      // page colophon sit below the fold. First-screen card fitting is best effort.
      function belowFold() {
        return (html.getAttribute('data-reader-rail') === 'bottom' ? outerHeight(railPanel) : 0) +
          outerHeight(feedback);
      }
      // A docked rail may run past a short diagram down to the viewport floor,
      // so the index uses that space instead of scrolling inside the diagram's
      // height; it never pushes the page into overflow.
      function fitDockedRail() {
        if (html.getAttribute('data-reader-rail') !== 'true' || !railPanel) return;
        var top = railPanel.getBoundingClientRect().top + window.scrollY;
        var floor = window.innerHeight - number(window.getComputedStyle(body).paddingBottom) - top;
        html.style.setProperty('--archify-rail-max', Math.max(diagram.getBoundingClientRect().height, floor) + 'px');
      }
      function chromeMetrics() {
        var bodyStyle = window.getComputedStyle(body);
        var diagramStyle = window.getComputedStyle(diagram);
        var diagramTop = number(diagramStyle.paddingTop) + number(diagramStyle.borderTopWidth);
        return {
          bodyX: number(bodyStyle.paddingLeft) + number(bodyStyle.paddingRight),
          bodyY: number(bodyStyle.paddingTop) + number(bodyStyle.paddingBottom),
          diagramX: number(diagramStyle.paddingLeft) + number(diagramStyle.paddingRight) +
            number(diagramStyle.borderLeftWidth) + number(diagramStyle.borderRightWidth),
          diagramTop: diagramTop,
          diagramY: diagramTop + number(diagramStyle.paddingBottom) + number(diagramStyle.borderBottomWidth)
        };
      }
      function sequenceContentScale(chrome) {
        if (!legend || legend.hasAttribute('hidden')) return 0;
        var style = window.getComputedStyle(legend);
        if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return 0;
        // getBBox ignores the temporary corner placement and camera transform.
        // Measure the stage origin in document coordinates, even when scrolled.
        var box = legend.getBBox();
        // Text hinting can move the same baseline by a fraction of a unit as
        // the SVG resizes. Snap it once in source units to avoid width jitter.
        var canonicalLegendBottom = Math.round(box.y + box.height - viewBox.y);
        if (!(box.width > 0 && box.height > 0 && canonicalLegendBottom > 0)) return 0;
        var diagramContentTop = diagram.getBoundingClientRect().top + window.scrollY + chrome.diagramTop;
        var available = window.innerHeight - diagramContentTop;
        if (available < canonicalLegendBottom) return 0;
        return Math.max(1, (available - SAFE_BOTTOM_GAP) / canonicalLegendBottom);
      }
      // `width` is the diagram's reading width. The page shell never narrows
      // below the desktop reader floor, so a narrow, tall diagram keeps a
      // usable header, toolbar, and controls; its SVG is centred instead.
      function applyWidth(width, minWidth) {
        var rounded = Math.max(Math.ceil(minWidth || 0), Math.round(width));
        var changed = Math.abs(rounded - lastWidth) >= 1;
        lastWidth = rounded;
        var chrome = chromeMetrics();
        var shellFloor = Math.min(MIN_READER_WIDTH, Math.max(0, window.innerWidth - chrome.bodyX));
        var shellWidth = Math.max(rounded, shellFloor, sequenceShellFloor);
        html.style.setProperty('--archify-reader-width', shellWidth + 'px');
        var railShare = html.getAttribute('data-reader-rail') === 'true' ? RAIL_WIDTH + RAIL_GAP : 0;
        var diagramWidth = Math.max(1, rounded - railShare - chrome.diagramX);
        // The SVG takes the narrower reading width. With first-screen cards,
        // let the stage follow that SVG's height and leave room for the notes.
        var automaticWidthCap = measuredHeightFit && viewBox && viewBox.width > 0
          ? viewBox.width * MAX_AUTOMATIC_SCALE : 0;
        var capped = automaticWidthCap > 0 && diagramWidth > automaticWidthCap;
        if (capped) diagramWidth = automaticWidthCap;
        // The natural SVG already includes the Lifecycle legend. Keep the
        // dock's measured padding, without centering a short run in empty space.
        var lifecycleFits = automaticLifecycle && diagramWidth / ratio + chrome.diagramY <= automaticAreaHeight;
        if (capped && !fitBottomCards() && !lifecycleFits) {
          html.style.setProperty('--archify-diagram-min-height', automaticAreaHeight + 'px');
          html.setAttribute('data-reader-area', 'true');
        } else {
          html.style.removeProperty('--archify-diagram-min-height');
          html.removeAttribute('data-reader-area');
        }
        if (diagramWidth < shellWidth - railShare - chrome.diagramX) {
          html.style.setProperty('--archify-diagram-max-width', diagramWidth + 'px');
          html.setAttribute('data-reader-narrow', 'true');
        } else {
          html.style.removeProperty('--archify-diagram-max-width');
          html.removeAttribute('data-reader-narrow');
        }
        html.setAttribute('data-reader-layout', 'adaptive');
        syncLegend();
        return changed;
      }
      function settleOverflow(minWidth) {
        if (settleFrame) cancelAnimationFrame(settleFrame);
        settleFrame = requestAnimationFrame(function () {
          settleFrame = 0;
          if (!eligible() || !lastWidth) return;
          fitDockedRail();
          var overflow = Math.max(
            document.documentElement.scrollHeight,
            document.body.scrollHeight
          ) - window.innerHeight - belowFold();
          // visual-check fails any page whose rounded-up height exceeds the
          // viewport, so even a 1px remainder must be reduced or declared.
          if (overflow > 0 && !readingScroll && lastWidth > Math.ceil(minWidth)) {
            applyWidth(Math.max(minWidth, lastWidth - overflow * ratio - 4), minWidth);
            settledCap = lastWidth;
            html.setAttribute('data-reader-overflow', 'reduced');
          } else if (overflow > 0) {
            html.setAttribute('data-reader-overflow', 'authored');
          } else {
            html.removeAttribute('data-reader-overflow');
          }
        });
      }
      function measure() {
        frame = 0;
        if (!eligible()) {
          clear();
          return null;
        }
        var chrome = chromeMetrics();
        var viewportCap = Math.max(0, window.innerWidth - chrome.bodyX);
        // Sequence first-screen fitting preserves source text sizes instead
        // of shrinking to the shared hard readability floor.
        var readableWidth = viewBox && viewBox.width > 0
          ? viewBox.width * (automaticSequence ? 1 : minimumReadableScale()) + chrome.diagramX
          : MIN_READER_WIDTH;
        var maxWidth = Math.min(MAX_READER_WIDTH, viewportCap);
        var readableMinimumWidth = automaticSequence || measuredHeightFit && ratio < WIDE_RATIO
          ? readableWidth
          : measuredHeightFit && ratio >= WIDE_RATIO && Number.isFinite(declaredMinimumText)
            ? Math.max(MIN_READER_WIDTH, readableWidth)
            : MIN_READER_WIDTH;
        var minWidth;
        if (automaticSequence) {
          minWidth = Math.min(readableMinimumWidth, maxWidth);
        } else if (measuredHeightFit && ratio < WIDE_RATIO) {
          minWidth = Math.min(readableMinimumWidth, viewportCap);
        } else if (measuredHeightFit && ratio >= WIDE_RATIO && Number.isFinite(declaredMinimumText)) {
          minWidth = Math.min(readableMinimumWidth, maxWidth);
        } else {
          minWidth = Math.min(readableMinimumWidth, viewportCap);
        }
        var primaryWidth = primaryReadingWidth();
        var railExtra = RAIL_WIDTH + RAIL_GAP;
        var mode = null;
        // Notes default below the diagram; the right rail is the reader's
        // opt-in and needs a wide viewport.
        if (hasCards() && (readPreference(RAIL_PLACEMENT_KEY) !== 'right' || window.innerWidth < RAIL_MIN_VIEWPORT)) {
          mode = 'bottom';
        } else if (hasCards()) {
          var fitsReadable = readableMinimumWidth + railExtra <= maxWidth;
          var comfortWidth = labelWidth(RAIL_COMFORT_PRIMARY_PX);
          var comfortable = fitsReadable && (!comfortWidth || comfortWidth + chrome.diagramX + railExtra <= maxWidth);
          var collapsedPreference = readPreference(RAIL_COLLAPSED_KEY);
          if (collapsedPreference === '1' || (collapsedPreference !== '0' && !comfortable)) mode = 'collapsed';
          else mode = fitsReadable ? 'true' : 'overlay';
        }
        // Height-fit families with notes below the fold may shrink to their
        // readable floor. Width-first families choose their reading width
        // below and retain page scrolling instead.
        if (mode === 'bottom') primaryWidth = 0;
        if (primaryWidth > 0) minWidth = Math.max(minWidth, Math.min(maxWidth, primaryWidth + chrome.diagramX));
        var docked = mode === 'true';
        setRail(mode);
        chrome = chromeMetrics();
        if (docked) minWidth = Math.min(maxWidth, minWidth + railExtra);
        // Keep the index outside the height budget. If cards need more room
        // than the readable width permits, they can continue below the fold.
        var stackedBelow = mode === 'bottom' || docked ? 0 : outerHeight(cards);
        if (fitBottomCards()) {
          minWidth = Math.max(minWidth, Math.min(maxWidth, readableWidth));
          stackedBelow = outerHeight(cards) + number(window.getComputedStyle(railPanel).marginTop);
        }
        var fixedHeight = chrome.bodyY + chrome.diagramY + SAFE_BOTTOM_GAP +
          outerHeight(header) + stackedBelow;
        var availableSvgHeight = Math.max(1, window.innerHeight - fixedHeight);
        var diagramChromeX = chrome.diagramX + (docked ? railExtra : 0);
        var desiredWidth = availableSvgHeight * ratio + diagramChromeX;
        // Compact automatic sequences fit the first screen without shrinking
        // their authored text. Longer sequences retain reading width and page
        // scroll; other width-first families keep their existing strategy.
        // Body and stage padding already bound the actual viewport. The
        // optional bottom gap may yield to the source-text floor; otherwise
        // a late header reflow can select an enlarged, scrolling diagram
        // even though its original size still fits the screen.
        var sourceWidth = readableWidth + (docked ? railExtra : 0);
        var sourceWidthFits = automaticSequence && sourceWidth <= maxWidth;
        var sequenceFits = sourceWidthFits && desiredWidth + SAFE_BOTTOM_GAP * ratio >= sourceWidth;
        readingScroll = widthFirstReading && !sequenceFits;
        if (readingScroll) {
          desiredWidth = maxWidth;
          // Let the dock and notes scroll when the canonical legend and all
          // messages above it can still fit at source size or larger.
          if (sourceWidthFits) {
            settledCap = 0;
            var maxContentScale = sequenceContentScale(chrome);
            if (maxContentScale >= 1) {
              // Keep the header wide through settling. Otherwise the title
              // can rewrap and alternate between full-stage and content fit.
              sequenceShellFloor = maxWidth;
              desiredWidth = Math.min(maxWidth, Math.floor(viewBox.width * maxContentScale + diagramChromeX));
            }
          }
        }
        // Only a binding enlargement cap needs a separate normal reader area.
        // Uncapped diagrams keep their existing natural height and Chrome fit.
        automaticAreaHeight = availableSvgHeight + chrome.diagramY;
        var width = Math.max(minWidth, Math.min(maxWidth, desiredWidth, settledCap || desiredWidth));
        applyWidth(width, minWidth);
        settleOverflow(minWidth);
        return {
          ratio: ratio,
          width: lastWidth,
          availableSvgHeight: Math.round(availableSvgHeight),
          fixedHeight: Math.round(fixedHeight)
        };
      }
      function schedule() {
        if (frame) return;
        frame = requestAnimationFrame(measure);
      }
      function stableSnapshot() {
        var shellRect = shell ? shell.getBoundingClientRect() : { width: 0, height: 0 };
        var diagramRect = diagram ? diagram.getBoundingClientRect() : { width: 0, height: 0 };
        return [
          lastWidth,
          html.getAttribute('data-reader-layout') || '',
          html.getAttribute('data-reader-overflow') || '',
          Math.ceil(document.documentElement.scrollWidth),
          Math.ceil(document.documentElement.scrollHeight),
          Math.ceil(document.body.scrollWidth),
          Math.ceil(document.body.scrollHeight),
          Math.round(shellRect.width * 100) / 100,
          Math.round(shellRect.height * 100) / 100,
          Math.round(diagramRect.width * 100) / 100,
          Math.round(diagramRect.height * 100) / 100,
          legend && legend.hasAttribute('data-reader-legend-corner') ? legend.style.getPropertyValue('--archify-reader-legend-transform') : ''
        ].join('|');
      }
      function layoutPending() { return Boolean(frame || settleFrame); }
      function whenStable() {
        return Archify.waitForStableLayout({
          schedule: schedule,
          pending: layoutPending,
          snapshot: stableSnapshot,
          timeoutMessage: 'Adaptive reader layout did not reach stable dimensions.'
        });
      }
      archifyLayoutOwners.reader = { schedule: schedule, pending: layoutPending, snapshot: stableSnapshot };

      window.addEventListener('resize', function () {
        resetWidthLimits();
        schedule();
      }, { passive: true });
      window.addEventListener('load', schedule, { once: true });
      window.addEventListener('beforeprint', clearLegend);
      window.addEventListener('afterprint', schedule);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule).catch(function () {});
      if (typeof ResizeObserver === 'function') {
        var resizeObserver = new ResizeObserver(schedule);
        [header, cards].forEach(function (element) { if (element) resizeObserver.observe(element); });
      }
      if (typeof MutationObserver === 'function') {
        var contentObserver = new MutationObserver(schedule);
        if (cards) contentObserver.observe(cards, { attributes: true, childList: true, subtree: true });
        contentObserver.observe(html, { attributes: true, attributeFilter: ['data-embed', 'data-present'] });
      }
      // Reader choices persist across artifacts; a resize-style remeasure
      // applies them without reloading.
      function chooseRail(key, value) {
        writePreference(key, value);
        resetWidthLimits();
        schedule();
      }
      function collapseRail() {
        chooseRail(RAIL_COLLAPSED_KEY, '1');
        if (railReveal) requestAnimationFrame(function () { try { railReveal.focus({ preventScroll: true }); } catch (_) {} });
      }
      if (railReveal) railReveal.addEventListener('click', function () { chooseRail(RAIL_COLLAPSED_KEY, '0'); });
      if (railCollapse) railCollapse.addEventListener('click', collapseRail);
      if (railPlacement) railPlacement.addEventListener('click', function () {
        var toBottom = html.getAttribute('data-reader-rail') !== 'bottom';
        if (!toBottom) writePreference(RAIL_COLLAPSED_KEY, '0');
        chooseRail(RAIL_PLACEMENT_KEY, toBottom ? 'bottom' : 'right');
      });
      document.addEventListener('keydown', function (event) {
        if (event.isComposing || event.keyCode === 229) return;
        if (event.key === 'Escape' && html.getAttribute('data-reader-rail') === 'overlay') collapseRail();
      });
      document.addEventListener('pointerdown', function (event) {
        if (html.getAttribute('data-reader-rail') !== 'overlay' || !railPanel) return;
        if (!railPanel.contains(event.target) && !(railReveal && railReveal.contains(event.target))) chooseRail(RAIL_COLLAPSED_KEY, '1');
      });
      if (typeof ResizeObserver === 'function' && railPanel) new ResizeObserver(schedule).observe(railPanel);
      schedule();

      return {
        measure: measure,
        schedule: schedule,
        whenStable: whenStable,
        syncLegend: syncLegend,
        active: function () { return html.getAttribute('data-reader-layout') === 'adaptive'; },
        receipt: function () { return { ratio: ratio, width: lastWidth }; }
      };
    })();

    /* ============================================================
       Viewer Chrome Layout — keep HTML controls clear of the canonical SVG
       stage without changing authored geometry. The dock keeps its floating
       appearance while a small bottom stage rail becomes part of the reader
       budget whenever its zero-reserve position would enter the stage.
       ============================================================ */
    Archify.viewerChromeLayout = (function () {
      var html = document.documentElement;
      var toolbar = document.querySelector('.toolbar');
      var header = document.querySelector('.container > .header');
      var row = header && header.querySelector('.header-row');
      var title = row && row.querySelector('h1');
      var container = document.querySelector('.diagram-container');
      var svg = container && container.querySelector(':scope > svg');
      var nav = container && container.querySelector('.diagram-nav');
      var legend = svg && svg.querySelector('[data-legend]');
      var diagramType = svg && svg.dataset.diagramType;
      var architecture = diagramType === 'architecture' || (svg && !diagramType && svg.dataset.readerPrimaryText === '14');
      var workflow = diagramType === 'workflow' || (svg && !diagramType && !architecture &&
        Boolean(svg.querySelector('[data-composition-frame-kind="lane"]')));
      var sequence = diagramType === 'sequence' || (svg && !diagramType && svg.hasAttribute('data-sequence-column-fit'));
      var checkDiagramContent = architecture || workflow || sequence ||
        ['class', 'erd', 'tree'].includes(diagramType) ||
        (svg && !diagramType && svg.matches('[data-class-ui], [data-erd-ui], [data-tree-ui]'));
      var frame = 0;
      var settleFrame = 0;
      var reserve = 0;
      var railLatched = false;
      var probingBaseline = false;
      var probePromise = null;
      var baselineIntersectionArea = 0;
      var baselineStageGap = null;
      var restorableReserve = 0;
      var probeFallbackReserve = 0;
      var lastReceipt = null;
      var SAFE_GAP = 10;
      // One lift check per frame. If a dense stage exceeds the measurement
      // budget, keep the dock in its scrollable slot below the SVG.
      var MAX_DOCK_OBSTACLES = 512;
      // 13-menus.css switches to the mobile toolbar at max-width: 720px.
      var MOBILE_MAX_WIDTH = 720;
      // Keep room for a line of twelve full-width characters before stacking.
      var MIN_TITLE_EM = 12;

      function fitHeader() {
        if (!toolbar || !title || window.innerWidth <= MOBILE_MAX_WIDTH) return;
        var tools = toolbar.getBoundingClientRect();
        if (!usable(tools)) return;
        var headerRect = header.getBoundingClientRect();
        var gap = parseFloat(window.getComputedStyle(row).columnGap);
        var space = Math.max(0, Math.ceil(headerRect.right - tools.left + gap));
        // Keep the CSS fallback as a floor for stacking, even when the toolbar is above the title.
        var defaultSpace = Number(window.getComputedStyle(header).getPropertyValue('--archify-toolbar-reserve-rem'))
          * parseFloat(window.getComputedStyle(html).fontSize);
        // The fit-content row includes the dot, gaps and any localized preset badge.
        var extras = row.getBoundingClientRect().width - title.getBoundingClientRect().width;
        var minimum = MIN_TITLE_EM * parseFloat(window.getComputedStyle(title).fontSize) + extras;
        var stack = header.clientWidth - Math.max(defaultSpace, space) < minimum;
        header.style.setProperty('--archify-toolbar-space', space + 'px');
        header.style.setProperty('--archify-toolbar-height', tools.height + 'px');
        header.toggleAttribute('data-toolbar-above', stack);
      }

      function visible(element) {
        if (!element || element.hidden) return false;
        var style = window.getComputedStyle(element);
        return style.display !== 'none' && style.visibility !== 'hidden';
      }
      function usable(rect) {
        return Boolean(rect && rect.width > 0 && rect.height > 0);
      }
      function intersectionArea(a, b) {
        var width = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
        var height = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
        return width * height;
      }
      function protectedStageRect() {
        if (!svg) return null;
        var rect = svg.getBoundingClientRect();
        var transform = '';
        try { transform = window.getComputedStyle(svg).transform || ''; } catch (_) {}
        var scaleX = 1;
        var scaleY = 1;
        var translateX = 0;
        var translateY = 0;
        var matrix = transform.match(/^matrix\(([^)]+)\)$/);
        var matrix3d = transform.match(/^matrix3d\(([^)]+)\)$/);
        if (matrix) {
          var values = matrix[1].split(',').map(Number);
          if (values.length === 6 && values.every(Number.isFinite)) {
            scaleX = Math.abs(values[0]) || 1;
            scaleY = Math.abs(values[3]) || 1;
            translateX = values[4];
            translateY = values[5];
          }
        } else if (matrix3d) {
          var values3d = matrix3d[1].split(',').map(Number);
          if (values3d.length === 16 && values3d.every(Number.isFinite)) {
            scaleX = Math.abs(values3d[0]) || 1;
            scaleY = Math.abs(values3d[5]) || 1;
            translateX = values3d[12];
            translateY = values3d[13];
          }
        }
        var width = rect.width / scaleX;
        var height = rect.height / scaleY;
        var left = rect.left - translateX;
        var top = rect.top - translateY;
        return {
          x: left,
          y: top,
          left: left,
          top: top,
          right: left + width,
          bottom: top + height,
          width: width,
          height: height
        };
      }
      function eligible() {
        return Boolean(
          container && svg && nav &&
          window.innerWidth > MOBILE_MAX_WIDTH &&
          html.getAttribute('data-embed') !== 'true' &&
          (!window.matchMedia || !window.matchMedia('print').matches) &&
          visible(nav)
        );
      }
      function cameraAtBaseline() {
        var scale = Number(svg && svg.getAttribute('data-view-scale'));
        return !Number.isFinite(scale) || Math.abs(scale - 1) < 0.001;
      }
      function writeReserve(next, options) {
        options = options || {};
        next = Math.max(0, Math.ceil(next));
        if (Math.abs(next - reserve) < 1) return false;
        reserve = next;
        if (reserve) {
          if (options.remember !== false) restorableReserve = reserve;
          container.style.setProperty('--archify-nav-reserve', reserve + 'px');
          container.setAttribute('data-nav-stage-rail', 'true');
          html.setAttribute('data-nav-stage-rail', 'true');
        } else {
          container.style.removeProperty('--archify-nav-reserve');
          container.removeAttribute('data-nav-stage-rail');
          html.removeAttribute('data-nav-stage-rail');
        }
        if (Archify.readerLayout && typeof Archify.readerLayout.schedule === 'function') {
          Archify.readerLayout.schedule();
        }
        if (options.quiet !== true) {
          if (settleFrame) cancelAnimationFrame(settleFrame);
          settleFrame = requestAnimationFrame(function () {
            settleFrame = 0;
            schedule();
          });
        }
        return true;
      }
      function clear(options) {
        options = options || {};
        railLatched = false;
        if (options.preserveBaseline !== true) {
          baselineIntersectionArea = 0;
          baselineStageGap = null;
          restorableReserve = 0;
        }
        writeReserve(0, { quiet: probingBaseline });
        lastReceipt = {
          eligible: false,
          active: false,
          reserve: 0,
          gap: SAFE_GAP,
          baselineStageGap: null,
          stageGap: null,
          stageIntersectionArea: 0,
          baselineIntersectionArea: 0,
          intersectionArea: 0
        };
        return lastReceipt;
      }
      /* When the stage runs below the viewport, the dock lifts to the viewport
         floor so its controls stay reachable while reading. Stage-rail
         decisions and receipts use its resting position, so the lift never
         feeds back into layout. */
      var lift = 0;
      var liftFrame = 0;
      function restingNavRect() {
        var rect = nav.getBoundingClientRect();
        if (!lift) return rect;
        return { x: rect.x, y: rect.y + lift, left: rect.left, right: rect.right, top: rect.top + lift, bottom: rect.bottom + lift, width: rect.width, height: rect.height };
      }
      function segmentReachesDock(start, end, rect, margin) {
        var entry = 0;
        var exit = 1;
        var limits = [[rect.left, rect.right], [rect.top, rect.bottom]];
        for (var axis = 0; axis < 2; axis += 1) {
          var lo = limits[axis][0] - margin;
          var hi = limits[axis][1] + margin;
          var change = end[axis] - start[axis];
          if (!change) {
            if (start[axis] < lo || start[axis] > hi) return false;
            continue;
          }
          var a = (lo - start[axis]) / change;
          var b = (hi - start[axis]) / change;
          entry = Math.max(entry, Math.min(a, b));
          exit = Math.min(exit, Math.max(a, b));
          if (entry > exit) return false;
        }
        return true;
      }
      function visibleDiagramContent(element) {
        // Detail levels can hide the entire label group while its children still have bounds.
        for (var part = element; part; part = part.parentElement) {
          var style = window.getComputedStyle(part);
          if (part.hasAttribute('hidden') || style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') return false;
          if (part === svg) break;
        }
        return true;
      }
      function coversDiagram(dock, amount) {
        var lifted = { left: dock.left, right: dock.right, top: dock.top - amount, bottom: dock.bottom - amount };
        // A lifted dock can reach the legend even when its resting slot is clear.
        if (visible(legend) && intersectionArea(lifted, legend.getBoundingClientRect())) return true;
        if (!checkDiagramContent) return false;
        if (!intersectionArea(lifted, protectedStageRect())) return false;
        // Measure cards and labels, leaving empty lanes and segments available.
        // Sequence activation bars have their own masks at the SVG root.
        var content = svg.querySelectorAll(architecture
          ? 'g[data-node-id], g[data-edge-from] > rect, [data-boundary-label]'
          : 'g[data-node-id] > rect, g[data-edge-from] rect, text' + (sequence ? ', :scope > rect.c-mask' : ''));
        if (content.length > MAX_DOCK_OBSTACLES) return true;
        if (Array.prototype.some.call(content, function (element) {
          return intersectionArea(lifted, element.getBoundingClientRect()) > 0 && visibleDiagramContent(element);
        })) return true;
        // Sequence puts the endpoints on the message group. Transparent
        // hit targets copy the route points but omit data-edge-from.
        var routes = svg.querySelectorAll(architecture
          ? 'path[data-composition-points]'
          : 'path[data-edge-from][data-composition-points], g[data-edge-from] path[data-composition-points]');
        if (content.length + routes.length > MAX_DOCK_OBSTACLES) return true;
        return Array.prototype.some.call(routes, function (edge) {
          var matrix = edge.getScreenCTM();
          if (!matrix) return false;
          var scale = Math.max(Math.hypot(matrix.a, matrix.b), Math.hypot(matrix.c, matrix.d));
          var stroke = Number(edge.getAttribute('stroke-width')) || 1.5;
          var pad = Math.max(8, stroke / 2) * scale;
          var points = edge.dataset.compositionPoints.split(';').map(function (point) {
            var coords = point.split(',').map(Number);
            return [matrix.a * coords[0] + matrix.c * coords[1] + matrix.e, matrix.b * coords[0] + matrix.d * coords[1] + matrix.f];
          });
          var reachesDock = points.slice(1).some(function (end, index) {
            var start = points[index];
            // On short approaches a wide arrowhead can extend past the
            // last corner. Include that overhang as well as the stroke.
            var margin = index === points.length - 2 && edge.hasAttribute('marker-end')
              ? Math.max(pad, 3.5 * stroke * scale, 9 * stroke * scale - Math.hypot(end[0] - start[0], end[1] - start[1]))
              : pad;
            return segmentReachesDock(start, end, lifted, margin);
          });
          return reachesDock && visibleDiagramContent(edge);
        });
      }
      function updateLift() {
        liftFrame = 0;
        var next = 0;
        if (eligible()) {
          var rest = restingNavRect();
          var box = container.getBoundingClientRect();
          next = Math.round(Math.max(0, Math.min(rest.bottom - (window.innerHeight - 16), rest.top - box.top - 16)));
          if (next && coversDiagram(rest, next)) next = 0;
        }
        if (next === lift) return;
        lift = next;
        if (lift) container.style.setProperty('--archify-dock-lift', lift + 'px');
        else container.style.removeProperty('--archify-dock-lift');
      }
      function scheduleLift() {
        if (!liftFrame) liftFrame = requestAnimationFrame(updateLift);
      }
      function measure() {
        frame = 0;
        fitHeader();
        scheduleLift();
        if (probingBaseline) return null;
        if (!eligible()) return clear({ preserveBaseline: !cameraAtBaseline() });

        /* Camera transforms enlarge and translate authored paint inside the
           fixed, clipped root SVG viewport. They must not redefine the
           reader's baseline rail.
           Restore that baseline after temporary mobile/embed/print states.
           Camera Reset preserves the established rail while viewport, mode,
           and content changes remain responsible for baseline reprobes. */
        if (!cameraAtBaseline()) {
          if (reserve === 0 && restorableReserve > 0) {
            if (writeReserve(restorableReserve)) return null;
          }
          var cameraNavRect = restingNavRect();
          var cameraLegendRect = visible(legend) ? legend.getBoundingClientRect() : null;
          var cameraStageRect = protectedStageRect();
          var cameraIntersectionArea = usable(cameraLegendRect) && intersectionArea(cameraNavRect, cameraStageRect) > 0
            ? intersectionArea(cameraNavRect, cameraLegendRect)
            : 0;
          lastReceipt = {
            eligible: true,
            active: reserve > 0,
            reserve: reserve,
            gap: SAFE_GAP,
            baselineStageGap: baselineStageGap == null ? null : Math.round(baselineStageGap * 100) / 100,
            stageGap: Math.round((cameraNavRect.top - cameraStageRect.bottom) * 100) / 100,
            stageIntersectionArea: Math.round(intersectionArea(cameraNavRect, cameraStageRect) * 100) / 100,
            baselineIntersectionArea: Math.round(baselineIntersectionArea * 100) / 100,
            intersectionArea: Math.round(cameraIntersectionArea * 100) / 100
          };
          return lastReceipt;
        }

        var navRect = restingNavRect();
        var legendRect = visible(legend) ? legend.getBoundingClientRect() : null;
        var stageRect = protectedStageRect();
        if (!usable(navRect) || !usable(stageRect)) return clear();

        var actualIntersectionArea = usable(legendRect) ? intersectionArea(navRect, legendRect) : 0;
        var stageGap = navRect.top - stageRect.bottom;
        if (!railLatched && reserve === 0) {
          baselineIntersectionArea = actualIntersectionArea;
          baselineStageGap = stageGap;
          if (stageGap < SAFE_GAP) {
            railLatched = true;
            if (writeReserve(Math.max(0, SAFE_GAP - stageGap))) return null;
          }
        } else if (railLatched && reserve > 0 && stageGap < SAFE_GAP) {
          /* Keep the decision latched while Adaptive Reader incorporates the
             rail. Presentation and rounded layout values can require one
             bounded follow-up before the full stage gap is established. */
          var remaining = Math.max(1, SAFE_GAP - stageGap);
          if (writeReserve(reserve + remaining)) return null;
        }

        navRect = restingNavRect();
        legendRect = visible(legend) ? legend.getBoundingClientRect() : null;
        stageRect = protectedStageRect();
        stageGap = navRect.top - stageRect.bottom;
        lastReceipt = {
          eligible: true,
          active: reserve > 0,
          reserve: reserve,
          gap: SAFE_GAP,
          baselineStageGap: baselineStageGap == null ? null : Math.round(baselineStageGap * 100) / 100,
          stageGap: Math.round(stageGap * 100) / 100,
          stageIntersectionArea: Math.round(intersectionArea(navRect, stageRect) * 100) / 100,
          baselineIntersectionArea: Math.round(baselineIntersectionArea * 100) / 100,
          intersectionArea: Math.round((usable(legendRect) ? intersectionArea(navRect, legendRect) : 0) * 100) / 100
        };
        return lastReceipt;
      }
      function reprobe() {
        if (probingBaseline) return probePromise || Promise.resolve(false);
        if (!cameraAtBaseline()) {
          schedule();
          return Promise.resolve(false);
        }
        if (!reserve && !railLatched && !restorableReserve) {
          schedule();
          return Promise.resolve(false);
        }
        probeFallbackReserve = restorableReserve || reserve;
        probingBaseline = true;
        railLatched = false;
        baselineIntersectionArea = 0;
        baselineStageGap = null;
        restorableReserve = 0;
        writeReserve(0, { quiet: true });
        var readerReady = Archify.readerLayout && typeof Archify.readerLayout.whenStable === 'function'
          ? Archify.readerLayout.whenStable().catch(function () {})
          : Promise.resolve();
        probePromise = readerReady.then(function () {
          probingBaseline = false;
          probePromise = null;
          if (!cameraAtBaseline() && probeFallbackReserve > 0) {
            restorableReserve = probeFallbackReserve;
          }
          probeFallbackReserve = 0;
          schedule();
          return true;
        });
        return probePromise;
      }
      function schedule() {
        if (frame) return;
        frame = requestAnimationFrame(measure);
      }
      function stableSnapshot() {
        var containerRect = container ? container.getBoundingClientRect() : { width: 0, height: 0 };
        var navRect = nav ? restingNavRect() : { top: 0, left: 0 };
        var legendRect = legend ? legend.getBoundingClientRect() : { top: 0, left: 0 };
        return [
          reserve,
          lift,
          Math.round(containerRect.width * 100) / 100,
          Math.round(containerRect.height * 100) / 100,
          Math.round(navRect.left * 100) / 100,
          Math.round(navRect.top * 100) / 100,
          Math.round(legendRect.left * 100) / 100,
          Math.round(legendRect.top * 100) / 100,
          railLatched ? 'latched' : 'clear',
          lastReceipt ? lastReceipt.stageGap : ''
        ].join('|');
      }
      function layoutPending() { return Boolean(frame || settleFrame || liftFrame || probingBaseline); }
      function whenStable() {
        return Archify.waitForStableLayout({
          schedule: schedule,
          pending: layoutPending,
          snapshot: stableSnapshot,
          timeoutMessage: 'Viewer chrome layout did not reach stable dimensions.'
        });
      }
      archifyLayoutOwners.viewerChrome = { schedule: schedule, pending: layoutPending, snapshot: stableSnapshot };

      window.addEventListener('resize', reprobe, { passive: true });
      window.addEventListener('scroll', scheduleLift, { passive: true });
      window.addEventListener('load', schedule, { once: true });
      window.addEventListener('beforeprint', schedule);
      window.addEventListener('afterprint', reprobe);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(reprobe).catch(function () {});
      if (typeof ResizeObserver === 'function') {
        var resizeObserver = new ResizeObserver(schedule);
        [toolbar, header, nav, svg, legend].forEach(function (element) { if (element) resizeObserver.observe(element); });
        // Camera zoom changes outer page flow without changing intrinsic SVG
        // size. Follow that box for dock placement, independently of scrolling
        // and the baseline stage-rail measurement.
        new ResizeObserver(scheduleLift).observe(container);
      }
      if (typeof MutationObserver === 'function') {
        var contentObserver = new MutationObserver(function (records) {
          // A theme switch changes paint, not the stage geometry. Reprobing
          // drops the bottom rail for several frames and makes the diagram jump.
          var viewerModeChanged = records.some(function (record) {
            return record.target === html && record.attributeName !== 'data-theme';
          });
          if (viewerModeChanged) reprobe();
          else schedule();
        });
        if (legend) contentObserver.observe(legend, { attributes: true, childList: true, subtree: true });
        contentObserver.observe(html, {
          attributes: true,
          attributeFilter: ['data-embed', 'data-present', 'data-preset', 'data-theme']
        });
      }
      schedule();

      return {
        measure: measure,
        schedule: schedule,
        reprobe: reprobe,
        whenStable: whenStable,
        stageRect: protectedStageRect,
        dockRect: function () { return nav ? restingNavRect() : null; },
        active: function () { return reserve > 0; },
        receipt: function () { return lastReceipt || measure(); }
      };
    })();

    Archify.layoutStability = {
      whenStable: function () {
        var reader = archifyLayoutOwners.reader;
        var chrome = archifyLayoutOwners.viewerChrome;
        if (!reader || !chrome) {
          return Promise.reject(new Error('Joint layout owners are unavailable.'));
        }
        var observedFontsReady = document.fonts && document.fonts.ready;
        var fontCyclePending = false;
        var fontGeneration = 0;
        function scheduleOwners() { reader.schedule(); chrome.schedule(); }
        function fontsPending() {
          var fonts = document.fonts;
          var ready = fonts && fonts.ready;
          if (ready && (ready !== observedFontsReady || (fonts.status === 'loading' && !fontCyclePending))) {
            observedFontsReady = ready;
            fontCyclePending = true;
            var generation = ++fontGeneration;
            ready.catch(function () {}).then(function () {
              if (generation !== fontGeneration) return;
              fontCyclePending = false;
              scheduleOwners();
            });
          }
          return fontCyclePending || Boolean(fonts && fonts.status === 'loading');
        }
        return Archify.waitForStableLayout({
          maximumFrames: 960,
          schedule: scheduleOwners,
          pending: function () {
            // Recapture readiness for font cycles that begin during sampling.
            return fontsPending() || reader.pending() || chrome.pending();
          },
          snapshot: function () {
            return JSON.stringify([
              ['reader', reader.snapshot()],
              ['viewerChrome', chrome.snapshot()]
            ]);
          },
          timeoutMessage: 'Joint reader and viewer chrome layout did not reach stable dimensions.'
        });
      }
    };
    Archify.view = (function () {
      var container = document.querySelector('.diagram-container');
      var svg = container.querySelector('svg');
      var outBtn = container.querySelector('[data-view="out"]');
      var resetBtn = container.querySelector('[data-view="reset"]');
      var resetDetailLabel = resetBtn.querySelector('[data-view-detail]');
      var resetPercentLabel = resetBtn.querySelector('[data-view-percent]');
      var inBtn = container.querySelector('[data-view="in"]');
      var state = { scale: 1, x: 0, y: 0, mode: 'overview' };
      var minimumZoom = 0.25;
      var maximumZoom = 3;
      var drag = null;
      var cameraTimer = null;
      var cameraFrame = null;
      var cameraGeneration = 0;
      var cameraTransaction = null;
      var clipFrame = 0;
      var resizeFrame = 0;
      var autoScrollUntil = 0;
      var originalFlowHeight = container.style.getPropertyValue('height');
      var originalFlowHeightPriority = container.style.getPropertyPriority('height');
      var originalFlowAlignment = container.style.getPropertyValue('align-items');
      var originalFlowAlignmentPriority = container.style.getPropertyPriority('align-items');
      var compactPageFlow = false;

      var viewBox = svg.viewBox && svg.viewBox.baseVal;

      function clamp() {
        var width = svg.clientWidth || 1;
        var height = svg.clientHeight || 1;
        if (state.scale < 1) {
          var visibleWidth = Math.min(width, container.clientWidth);
          var availableX = visibleWidth - width * state.scale;
          state.x = availableX >= 0 ? container.scrollLeft + availableX / 2
            : Math.max(container.scrollLeft + availableX, Math.min(container.scrollLeft, state.x));
          // Long sequences keep their first rows in view instead of centering
          // inside a layout box that can be several screens tall.
          state.y = height > window.innerHeight ? 0 : height * (1 - state.scale) / 2;
          return;
        }
        state.x = Math.min(0, Math.max(width - width * state.scale, state.x));
        state.y = Math.min(0, Math.max(height - height * state.scale, state.y));
      }
      function reducedMotion() {
        return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      }
      function contentMetrics() {
        if (!viewBox || viewBox.width <= 0 || viewBox.height <= 0) return null;
        var width = svg.clientWidth || 1;
        var height = svg.clientHeight || 1;
        var scale = Math.min(width / viewBox.width, height / viewBox.height);
        return {
          width: width,
          height: height,
          scale: scale,
          offsetX: (width - viewBox.width * scale) / 2,
          offsetY: (height - viewBox.height * scale) / 2
        };
      }
      function logicalViewport() {
        var metrics = contentMetrics();
        if (!metrics) return null;
        var camera = sampleRenderedState();
        var x;
        var y;
        var width;
        var height;
        if (window.innerWidth <= 720 && container.hasAttribute('data-wide-diagram') && camera.scale >= 1) {
          x = viewBox.x + container.scrollLeft / metrics.scale;
          y = viewBox.y;
          width = Math.min(viewBox.width, Math.max(1, container.clientWidth / metrics.scale));
          height = viewBox.height;
        } else {
          x = viewBox.x + (((container.scrollLeft - camera.x) / camera.scale) - metrics.offsetX) / metrics.scale;
          y = viewBox.y + ((-camera.y / camera.scale) - metrics.offsetY) / metrics.scale;
          width = Math.min(viewBox.width, Math.min(metrics.width, container.clientWidth) / camera.scale / metrics.scale);
          height = Math.min(viewBox.height, metrics.height / camera.scale / metrics.scale);
        }
        width = Math.max(1, Math.min(viewBox.width, width));
        height = Math.max(1, Math.min(viewBox.height, height));
        x = Math.max(viewBox.x, Math.min(viewBox.x + viewBox.width - width, x));
        y = Math.max(viewBox.y, Math.min(viewBox.y + viewBox.height - height, y));
        // The camera's layout box can span several browser screens. Intersect
        // its logical bounds with the actual window, including page scrolling.
        var matrix = svg.getScreenCTM();
        if (matrix && matrix.d > 0) {
          var end = y + height;
          y = Math.max(y, Math.min(end - 1, -matrix.f / matrix.d));
          height = Math.max(1, Math.min(end, (window.innerHeight - matrix.f) / matrix.d) - y);
        }
        return { x: x, y: y, width: width, height: height, scale: camera.scale };
      }
      function detailLevel() {
        if (state.mode === 'semantic') return 'full';
        if (state.scale >= 1.75) return 'full';
        if (state.scale >= 1) return 'read';
        return 'map';
      }
      function renderControls() {
        var semantic = state.mode === 'semantic' && state.scale > 1.01;
        var detail = detailLevel();
        var percent = Math.round(state.scale * 100) + '%';
        var levelLabel = viewerText('viewer.nav.level.' + detail);
        var detailHint = detail === 'map'
          ? viewerText('viewer.nav.detail.map')
          : detail === 'read'
            ? viewerText('viewer.nav.detail.read')
            : viewerText('viewer.nav.detail.full');
        var resolvedLevel = semantic ? viewerText('viewer.nav.level.auto') : levelLabel;
        var showDetailLevel = semantic || detail !== 'read';
        if (resetDetailLabel) {
          resetDetailLabel.textContent = resolvedLevel;
          resetDetailLabel.hidden = !showDetailLevel;
        }
        if (resetPercentLabel) resetPercentLabel.textContent = percent;
        resetBtn.toggleAttribute('data-detail-visible', showDetailLevel);
        resetBtn.title = viewerText('viewer.nav.camera.title', {
          semantic: semantic ? viewerText('viewer.nav.camera.semantic') : '',
          hint: detailHint
        });
        var readout = (showDetailLevel ? resolvedLevel + ' ' : '') + percent;
        resetBtn.setAttribute('aria-label', readout + ' · ' + viewerText('viewer.nav.camera', { hint: detailHint }));
        resetBtn.setAttribute('data-detail-level', detail);
        container.setAttribute('data-detail-level', detail);
        container.setAttribute('data-camera-mode', state.mode);
        container.setAttribute('data-camera-indicator', semantic ? 'true' : 'false');
      }
      function clipToViewport(camera) {
        camera = camera || state;
        if (camera.scale <= 1.001) {
          svg.style.removeProperty('clip-path');
          return;
        }
        var width = svg.clientWidth || 1;
        var height = svg.clientHeight || 1;
        var scale = camera.scale;
        var top = Math.max(0, Math.min(height, -camera.y / scale));
        var left = Math.max(0, Math.min(width, -camera.x / scale));
        var right = Math.max(0, Math.min(width, width - (width - camera.x) / scale));
        var bottom = Math.max(0, Math.min(height, height - (height - camera.y) / scale));
        svg.style.clipPath = 'inset(' + [top, right, bottom, left].map(function (value) {
          return Math.round(value * 1000) / 1000 + 'px';
        }).join(' ') + ')';
      }
      function cameraSettled(rendered) {
        return Math.abs(rendered.scale - state.scale) < 0.001 &&
          Math.abs(rendered.x - state.x) < 0.05 &&
          Math.abs(rendered.y - state.y) < 0.05;
      }
      // CSS transforms keep the SVG's intrinsic layout size. Shrink only its
      // outer page-flow box for long ordinary diagrams, never the SVG itself:
      // changing its height would feed the smaller size back into camera math.
      function ordinaryPage() {
        var html = document.documentElement;
        return html.getAttribute('data-embed') !== 'true' &&
          html.getAttribute('data-present') !== 'true' &&
          (!window.matchMedia || !window.matchMedia('print').matches);
      }
      function syncPageFlow(camera) {
        camera = camera || state;
        var height = svg.clientHeight;
        var ordinary = ordinaryPage();
        // Restore ordinary flow as soon as the target reaches 100%. Chrome
        // uses that target to resume baseline rail measurement; retaining a
        // partially shrunk box during the CSS transition would inflate reserve.
        if (ordinary && state.scale < 1 && camera.scale < 1 && height > window.innerHeight) {
          var style = getComputedStyle(container);
          var chrome = ['paddingTop', 'paddingBottom', 'borderTopWidth', 'borderBottomWidth']
            .reduce(function (total, key) { return total + (parseFloat(style[key]) || 0); }, 0);
          var flowHeight = Math.ceil(height * camera.scale + Math.max(0, camera.y) + chrome) + 'px';
          if (container.style.getPropertyValue('height') !== flowHeight) container.style.setProperty('height', flowHeight);
          // The SVG keeps its unscaled layout box while the container is
          // compacted. Centering that box would push the drawing above the
          // frame, so pin its top until the ordinary flow is restored.
          if (container.style.getPropertyValue('align-items') !== 'flex-start') container.style.setProperty('align-items', 'flex-start');
          compactPageFlow = true;
        } else if (compactPageFlow) {
          if (originalFlowHeight) container.style.setProperty('height', originalFlowHeight, originalFlowHeightPriority);
          else container.style.removeProperty('height');
          if (originalFlowAlignment) container.style.setProperty('align-items', originalFlowAlignment, originalFlowAlignmentPriority);
          else container.style.removeProperty('align-items');
          compactPageFlow = false;
        }
      }
      function syncViewportClip() {
        if (clipFrame) cancelAnimationFrame(clipFrame);
        clipFrame = 0;
        function sample() {
          clipFrame = 0;
          var rendered = sampleRenderedState();
          syncPageFlow(rendered);
          clipToViewport(rendered);
          if (Archify.directEdit && Archify.directEdit.active()) Archify.directEdit.schedulePosition();
          if (Archify.radar && Archify.radar.isOpen()) Archify.radar.sync();
          if (Archify.readerLayout && typeof Archify.readerLayout.syncLegend === 'function') Archify.readerLayout.syncLegend();
          if (!cameraSettled(rendered)) clipFrame = requestAnimationFrame(sample);
        }
        sample();
      }
      function apply() {
        clamp();
        svg.style.transform = 'translate(' + state.x + 'px,' + state.y + 'px) scale(' + state.scale + ')';
        svg.setAttribute('data-view-scale', String(state.scale));
        syncViewportClip();
        renderControls();
        outBtn.disabled = state.scale <= minimumZoom;
        inBtn.disabled = state.scale >= maximumZoom;
        container.classList.toggle('is-pannable', state.scale > 1);
        if (Archify.radar && typeof Archify.radar.sync === 'function') Archify.radar.sync();
        if (Archify.viewerChromeLayout && typeof Archify.viewerChromeLayout.schedule === 'function') {
          Archify.viewerChromeLayout.schedule();
        }
      }
      function sampleRenderedState() {
        var transform = '';
        try { transform = getComputedStyle(svg).transform || ''; } catch (_) {}
        var match = transform.match(/^matrix\(([^)]+)\)$/);
        if (!match) return { scale: state.scale, x: state.x, y: state.y, mode: state.mode };
        var values = match[1].split(',').map(Number);
        if (values.length !== 6 || !values.every(Number.isFinite)) {
          return { scale: state.scale, x: state.x, y: state.y, mode: state.mode };
        }
        return { scale: values[0], x: values[4], y: values[5], mode: state.mode };
      }
      function finishCameraTransaction(transaction, outcome) {
        if (!transaction || transaction.settled) return false;
        transaction.settled = true;
        transaction.state = outcome || 'complete';
        if (transaction.frame) cancelAnimationFrame(transaction.frame);
        if (transaction.timer) clearTimeout(transaction.timer);
        transaction.frame = null;
        transaction.timer = null;
        if (cameraTransaction === transaction) cameraTransaction = null;
        cameraFrame = null;
        cameraTimer = null;
        container.classList.remove('is-camera-moving');
        container.classList.remove('is-camera-transaction');
        container.removeAttribute('data-camera-transaction');
        if (Archify.focus && Archify.focus.reposition) Archify.focus.reposition();
        transaction.resolve({ id: transaction.id, state: transaction.state });
        return true;
      }
      function cameraReceipt(target, options) {
        var resolver;
        var transaction = {
          id: ++cameraGeneration,
          state: 'running',
          target: target,
          settled: false,
          frame: null,
          timer: null,
          finished: new Promise(function (resolve) { resolver = resolve; }),
          resolve: resolver,
          cancel: function (reason, commitTarget) {
            if (transaction.settled) return false;
            if (commitTarget && transaction.target) {
              if (Object.prototype.hasOwnProperty.call(transaction.target, 'scrollLeft')) {
                container.scrollLeft = transaction.target.scrollLeft;
              } else {
                state = {
                  scale: transaction.target.scale,
                  x: transaction.target.x,
                  y: transaction.target.y,
                  mode: transaction.target.mode
                };
                apply();
              }
            }
            return finishCameraTransaction(transaction, reason || 'cancelled');
          }
        };
        return transaction;
      }
      function stopCameraMotion(reason, commitTarget) {
        if (cameraTransaction && !cameraTransaction.settled) {
          cameraTransaction.cancel(reason || 'cancelled', commitTarget === true);
          return;
        }
        if (cameraTimer) clearTimeout(cameraTimer);
        if (cameraFrame) cancelAnimationFrame(cameraFrame);
        cameraTimer = null;
        cameraFrame = null;
        container.classList.remove('is-camera-moving');
        container.classList.remove('is-camera-transaction');
        container.removeAttribute('data-camera-transaction');
      }
      function interruptCamera(reason) {
        var rendered = sampleRenderedState();
        stopCameraMotion(reason || 'manual', false);
        state = rendered;
        state.mode = 'manual';
        apply();
        renderControls();
        if (Archify.routeProbe && Archify.routeProbe.isJourneyPlaying && Archify.routeProbe.isJourneyPlaying()) {
          Archify.routeProbe.pauseJourney({ preserveElapsed: true, reason: reason || 'manual' });
        }
      }
      function zoom(next, options) {
        options = options || {};
        if (options.manual !== false) interruptCamera();
        var previous = state.scale;
        next = Math.max(minimumZoom, Math.min(maximumZoom, Math.round(next * 4) / 4));
        if (next === previous) return;
        var longDiagram = svg.clientHeight > window.innerHeight && Math.min(previous, next) < 1;
        var before = longDiagram ? svg.getBoundingClientRect() : null;
        var anchorY = before ? Math.max(0, Math.min(window.innerHeight, before.bottom) + Math.max(0, before.top)) / 2 : 0;
        if (before && (before.bottom <= 0 || before.top >= window.innerHeight)) anchorY = window.innerHeight / 2;
        var logicalY = before ? Math.max(0, Math.min(svg.clientHeight, (anchorY - before.top) / previous)) : 0;
        var documentTop = before ? window.scrollY + before.top - state.y : 0;
        var centerX = (svg.clientWidth || 1) / 2;
        var centerY = (svg.clientHeight || 1) / 2;
        var contentX = (centerX - state.x) / previous;
        var contentY = (centerY - state.y) / previous;
        state.scale = next;
        state.x = centerX - contentX * next;
        state.y = centerY - contentY * next;
        apply();
        if (longDiagram) {
          var scaledHeight = svg.clientHeight * next;
          var pageY = scaledHeight <= window.innerHeight ? documentTop + state.y
            : documentTop + state.y + logicalY * next - anchorY;
          window.scrollTo({ left: window.scrollX, top: Math.max(0, pageY), behavior: 'instant' });
        }
      }
      function reset(options) {
        options = options || {};
        if (options.automatic !== true) interruptCamera();
        else stopCameraMotion('reset', false);
        state = { scale: 1, x: 0, y: 0, mode: 'overview' };
        apply();
      }
      function scrollLongDiagramTo(contentY, metrics, options) {
        if (!ordinaryPage() || metrics.height <= window.innerHeight) return;
        // apply() may still be animating its CSS transform. Recover the layout
        // origin from the painted transform, then use the final camera target.
        var painted = sampleRenderedState();
        var rect = svg.getBoundingClientRect();
        var pixelScale = rect.height / metrics.height / painted.scale;
        var documentTop = window.scrollY + rect.top - painted.y * pixelScale;
        var target = documentTop + (state.y + contentY * state.scale) * pixelScale - window.innerHeight / 2;
        window.scrollTo({ left: window.scrollX, top: Math.max(0, target), behavior: options.instant ? 'instant' : 'smooth' });
      }
      function centerAt(logicalX, logicalY, options) {
        options = options || {};
        logicalX = Number(logicalX);
        logicalY = Number(logicalY);
        var metrics = contentMetrics();
        if (!metrics || !Number.isFinite(logicalX) || !Number.isFinite(logicalY)) return false;
        interruptCamera();
        if (window.innerWidth <= 720 && container.hasAttribute('data-wide-diagram')) {
          state.scale = 1;
          state.x = 0;
          state.y = 0;
          state.mode = 'manual';
          apply();
          var mobileTarget = (logicalX - viewBox.x) * metrics.scale - container.clientWidth / 2;
          mobileTarget = Math.max(0, Math.min(svg.clientWidth - container.clientWidth, mobileTarget));
          autoScrollUntil = Date.now() + 80;
          try { container.scrollTo({ left: mobileTarget, behavior: options.instant ? 'auto' : 'smooth' }); }
          catch (_) { container.scrollLeft = mobileTarget; }
          scrollLongDiagramTo(metrics.offsetY + (logicalY - viewBox.y) * metrics.scale, metrics, options);
          return true;
        }
        var minimumScale = Math.max(1, Math.min(3, Number(options.minimumScale) || 1));
        var requestedScale = Number(options.scale);
        state.scale = Math.max(minimumScale, Math.min(3, Number.isFinite(requestedScale) ? requestedScale : state.scale));
        var contentX = metrics.offsetX + (logicalX - viewBox.x) * metrics.scale;
        var contentY = metrics.offsetY + (logicalY - viewBox.y) * metrics.scale;
        state.x = metrics.width / 2 - contentX * state.scale;
        state.y = metrics.height / 2 - contentY * state.scale;
        state.mode = 'manual';
        apply();
        scrollLongDiagramTo(contentY, metrics, options);
        if (Archify.focus && Archify.focus.reposition) Archify.focus.reposition();
        return true;
      }
      function semanticIds(ids, includeNeighbors) {
        var seeds = Object.create(null);
        var wanted = Object.create(null);
        (ids || []).forEach(function (id) { seeds[id] = true; wanted[id] = true; });
        if (includeNeighbors) {
          Array.prototype.forEach.call(svg.querySelectorAll('[data-edge-from][data-edge-to]'), function (edge) {
            var from = edge.getAttribute('data-edge-from');
            var to = edge.getAttribute('data-edge-to');
            if (seeds[from] || seeds[to]) { wanted[from] = true; wanted[to] = true; }
          });
        }
        return wanted;
      }
      // getBBox omits the group's own transform. Cancel the root viewport
      // transform so edits are measured in diagram units at any camera zoom.
      function diagramBounds(node) {
        try {
          const box = node.getBBox();
          const matrix = svg.getCTM().inverse().multiply(node.getCTM());
          const x = box.x, y = box.y, right = x + box.width, bottom = y + box.height;
          const corners = [[x, y], [right, y], [right, bottom], [x, bottom]]
            .map(([cx, cy]) => new DOMPoint(cx, cy).matrixTransform(matrix));
          const xs = corners.map(point => point.x), ys = corners.map(point => point.y);
          const left = Math.min(...xs), top = Math.min(...ys);
          return new DOMRect(left, top, Math.max(...xs) - left, Math.max(...ys) - top);
        } catch (_) { return null; }
      }
      function boxesFor(ids, includeNeighbors) {
        var wanted = semanticIds(ids, includeNeighbors);
        return Array.prototype.slice.call(svg.querySelectorAll('[data-node-id]'))
          .filter(function (node) { return wanted[node.getAttribute('data-node-id')]; })
          .map(diagramBounds)
          .filter(Boolean);
      }
      function frameDesktop(ids, options) {
        options = options || {};
        var boxes = boxesFor(ids, options.includeNeighbors === true);
        if (!boxes.length || !viewBox || viewBox.width <= 0 || viewBox.height <= 0) return false;
        var svgWidth = svg.clientWidth || 1;
        var svgHeight = svg.clientHeight || 1;
        var contentScale = Math.min(svgWidth / viewBox.width, svgHeight / viewBox.height);
        var contentOffsetX = (svgWidth - viewBox.width * contentScale) / 2;
        var contentOffsetY = (svgHeight - viewBox.height * contentScale) / 2;
        var minX = Math.min.apply(Math, boxes.map(function (box) { return box.x; }));
        var minY = Math.min.apply(Math, boxes.map(function (box) { return box.y; }));
        var maxX = Math.max.apply(Math, boxes.map(function (box) { return box.x + box.width; }));
        var maxY = Math.max.apply(Math, boxes.map(function (box) { return box.y + box.height; }));
        var bounds = {
          x: contentOffsetX + (minX - viewBox.x) * contentScale,
          y: contentOffsetY + (minY - viewBox.y) * contentScale,
          width: Math.max(1, (maxX - minX) * contentScale),
          height: Math.max(1, (maxY - minY) * contentScale)
        };
        var padding = options.padding || 48;
        var left = padding;
        var right = svgWidth - padding;
        var top = padding;
        var bottom = svgHeight - Math.max(padding, 72);
        var containerRect = container.getBoundingClientRect();
        var visibleTop = Math.max(0, -containerRect.top);
        var visibleBottom = Math.min(svgHeight, window.innerHeight - containerRect.top);
        if (visibleBottom - visibleTop >= 240) {
          top = Math.max(top, visibleTop + padding);
          bottom = Math.min(bottom, visibleBottom - Math.max(padding, 72));
        }
        var chip = document.getElementById('focus-chip');
        if (chip && !chip.hidden) {
          var lensEnd = chip.offsetLeft + chip.offsetWidth + 24 - (svg.offsetLeft || 0);
          left = Math.max(left, Math.min(svgWidth * 0.42, lensEnd));
        }
        var routeReceipt = document.getElementById('route-probe');
        if (routeReceipt && !routeReceipt.hidden && routeReceipt.hasAttribute('data-route-journey')) {
          var receiptTop = routeReceipt.offsetTop;
          var receiptBottom = receiptTop + routeReceipt.offsetHeight;
          if (receiptTop < svgHeight / 2) top = Math.max(top, receiptBottom + 24);
          else bottom = Math.min(bottom, receiptTop - 24);
        }
        if (right <= left || bottom <= top) return false;
        var maxScale = options.maxScale || (options.includeNeighbors ? 1.9 : 2.15);
        var targetScale = Math.min((right - left) / bounds.width, (bottom - top) / bounds.height) * 0.9;
        targetScale = Math.max(1, Math.min(maxScale, targetScale));
        if (targetScale < 1.08) targetScale = 1;
        var target = {
          scale: Math.round(targetScale * 100) / 100,
          x: 0,
          y: 0,
          mode: 'semantic'
        };
        target.x = (left + right) / 2 - (bounds.x + bounds.width / 2) * target.scale;
        target.y = (top + bottom) / 2 - (bounds.y + bounds.height / 2) * target.scale;
        var start = sampleRenderedState();
        stopCameraMotion('replaced', false);
        var transaction = cameraReceipt(target, options);
        cameraTransaction = transaction;
        var instant = options.instant === true || reducedMotion() || document.hidden;
        if (instant) {
          state = target;
          apply();
          finishCameraTransaction(transaction, reducedMotion() ? 'reduced-motion' : (document.hidden ? 'hidden' : 'complete'));
          return transaction;
        }
        var duration = Math.max(180, Math.min(520, Number(options.duration) || 420));
        var startedAt = 0;
        state = start;
        state.mode = 'semantic';
        apply();
        container.classList.add('is-camera-moving');
        container.classList.add('is-camera-transaction');
        container.setAttribute('data-camera-transaction', String(transaction.id));
        var step = function (timestamp) {
          if (cameraTransaction !== transaction || transaction.settled) return;
          if (!startedAt) startedAt = timestamp;
          var fraction = Math.max(0, Math.min(1, (timestamp - startedAt) / duration));
          var eased = 1 - Math.pow(1 - fraction, 3);
          state = {
            scale: start.scale + (target.scale - start.scale) * eased,
            x: start.x + (target.x - start.x) * eased,
            y: start.y + (target.y - start.y) * eased,
            mode: 'semantic'
          };
          apply();
          if (fraction < 1) {
            transaction.frame = requestAnimationFrame(step);
            cameraFrame = transaction.frame;
          } else {
            state = target;
            apply();
            finishCameraTransaction(transaction, 'complete');
          }
        };
        transaction.frame = requestAnimationFrame(step);
        cameraFrame = transaction.frame;
        return transaction;
      }
      function reveal(ids, options) {
        options = options || {};
        if (window.innerWidth > 720) return frameDesktop(ids, options);
        stopCameraMotion('replaced', false);
        state.scale = 1;
        state.x = 0;
        state.y = 0;
        state.mode = 'semantic';
        apply();
        if (!container.hasAttribute('data-wide-diagram')) {
          var contained = cameraReceipt({ scale: 1, x: 0, y: 0, mode: 'semantic' }, options);
          cameraTransaction = contained;
          finishCameraTransaction(contained, 'complete');
          return contained;
        }
        var boxes = boxesFor(ids, options.includeNeighbors === true);
        if (!boxes.length || !viewBox || viewBox.width <= 0) return false;
        var minX = Math.min.apply(Math, boxes.map(function (box) { return box.x; }));
        var maxX = Math.max.apply(Math, boxes.map(function (box) { return box.x + box.width; }));
        var center = (((minX + maxX) / 2 - viewBox.x) / viewBox.width) * (svg.clientWidth || 1);
        var target = Math.max(0, Math.min(svg.clientWidth - container.clientWidth, center - container.clientWidth / 2));
        var transaction = cameraReceipt({ scrollLeft: target }, options);
        cameraTransaction = transaction;
        var instant = options.instant === true || reducedMotion() || document.hidden;
        autoScrollUntil = Date.now() + (instant ? 50 : 470);
        try { container.scrollTo({ left: target, behavior: instant ? 'auto' : 'smooth' }); }
        catch (_) { container.scrollLeft = target; }
        if (instant) finishCameraTransaction(transaction, reducedMotion() ? 'reduced-motion' : (document.hidden ? 'hidden' : 'complete'));
        else {
          transaction.timer = setTimeout(function () { finishCameraTransaction(transaction, 'complete'); }, 460);
          cameraTimer = transaction.timer;
          container.classList.add('is-camera-moving');
          container.setAttribute('data-camera-transaction', String(transaction.id));
        }
        return transaction;
      }
      function syncSemantic() {
        var active = Archify.focus && typeof Archify.focus.active === 'function' ? Archify.focus.active() : null;
        if (typeof active === 'string') return reveal([active], { includeNeighbors: true, reason: 'focus-sync' });
        if (Array.isArray(active) && active.length) return reveal(active, { reason: 'selection-sync' });
        return false;
      }
      function pinControls() {
        container.style.setProperty('--archify-scroll-x', container.scrollLeft + 'px');
      }
      function onScroll() {
        pinControls();
        if (Archify.radar && typeof Archify.radar.sync === 'function') Archify.radar.sync();
        if (window.innerWidth <= 720 && container.hasAttribute('data-wide-diagram') && Date.now() > autoScrollUntil) {
          interruptCamera();
        }
      }
      function onPointerEnd(event) {
        if (!drag) return;
        var moved = drag.moved;
        drag = null;
        container.classList.remove('is-panning');
        try { container.releasePointerCapture(event.pointerId); } catch (_) {}
        if (moved) {
          container.setAttribute('data-just-panned', 'true');
          setTimeout(function () { container.removeAttribute('data-just-panned'); }, 80);
        }
      }

      inBtn.addEventListener('click', function () { zoom(state.scale + 0.25); });
      outBtn.addEventListener('click', function () { zoom(state.scale - 0.25); });
      resetBtn.addEventListener('click', reset);
      container.addEventListener('pointerdown', function (event) {
        if (state.scale <= 1 || event.button !== 0 || event.target.closest('.diagram-nav, .focus-chip, .node-finder, .diagram-guide, .overview-map, .route-probe, .semantic-lens')) return;
        if (event.target.closest('[data-node-id], [data-relationship-hit-key]') && !document.documentElement.hasAttribute('data-edit-pan')) return;
        interruptCamera();
        drag = { startX: event.clientX, startY: event.clientY, x: state.x, y: state.y, moved: false };
        container.classList.add('is-panning');
        try { container.setPointerCapture(event.pointerId); } catch (_) {}
      });
      container.addEventListener('pointermove', function (event) {
        if (!drag) return;
        var dx = event.clientX - drag.startX;
        var dy = event.clientY - drag.startY;
        if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true;
        state.x = drag.x + dx;
        state.y = drag.y + dy;
        apply();
      });
      container.addEventListener('pointerup', onPointerEnd);
      container.addEventListener('pointercancel', onPointerEnd);
      container.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', function () {
        if (resizeFrame) cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(function () {
          resizeFrame = 0;
          if (state.mode === 'semantic') syncSemantic();
          else apply();
        });
      });
      // Reader width and Chrome reserve can change without a window resize.
      // Observe their resulting sizes; the SVG remains intrinsically sized, so
      // the outer flow height cannot feed back into its camera base.
      if (typeof ResizeObserver === 'function') {
        var flowObserver = new ResizeObserver(function () { syncPageFlow(sampleRenderedState()); });
        flowObserver.observe(svg);
        flowObserver.observe(container);
      }
      if (typeof MutationObserver === 'function') {
        new MutationObserver(function () { syncPageFlow(sampleRenderedState()); })
          .observe(document.documentElement, { attributes: true, attributeFilter: ['data-embed', 'data-present'] });
      }
      var printMedia = window.matchMedia && window.matchMedia('print');
      if (printMedia && printMedia.addEventListener) printMedia.addEventListener('change', function () { syncPageFlow(sampleRenderedState()); });
      window.addEventListener('hashchange', function () { requestAnimationFrame(syncSemantic); });
      apply();
      pinControls();
      requestAnimationFrame(syncSemantic);

      return {
        zoomIn: function () { zoom(state.scale + 0.25); },
        zoomOut: function () { zoom(state.scale - 0.25); },
        reset: reset,
        diagramBounds: diagramBounds,
        reveal: reveal,
        centerAt: centerAt,
        logicalViewport: logicalViewport,
        sync: syncSemantic,
        state: function () { return { scale: state.scale, x: state.x, y: state.y, mode: state.mode }; }
      };
    })();

    /* ============================================================
       Semantic Radar — simplified semantic bounds + live viewport.
       The radar is built at runtime so the checked artifact still contains
       one canonical SVG block, and export serialization remains untouched.
       ============================================================ */
    Archify.radar = (function () {
      var container = document.querySelector('.diagram-container');
      var diagram = container.querySelector(':scope > svg');
      var panel = document.getElementById('overview-map');
      var panelHead = panel.querySelector('.overview-map-head');
      var surface = document.getElementById('overview-map-surface');
      var status = document.getElementById('overview-map-status');
      var trigger = document.getElementById('btn-overview-map');
      var closeBtn = document.getElementById('overview-map-close');
      var expandBtn = document.getElementById('overview-map-expand');
      var feedback = document.getElementById('overview-map-feedback');
      var navigation = container.querySelector('.diagram-nav');
      var passport = document.getElementById('focus-chip');
      var namespace = 'http://www.w3.org/2000/svg';
      var viewBox = diagram.viewBox && diagram.viewBox.baseVal;
      var mapSvg = document.createElementNS(namespace, 'svg');
      var nodeLayer = document.createElementNS(namespace, 'g');
      var viewport = document.createElementNS(namespace, 'rect');
      var nodes = [];
      var viewportDrag = null;
      var panelDrag = null;
      var manualPosition = null;
      var lastPlacement = null;
      var requestedOpen = false;
      var passportYielded = false;
      var passportPreviousAriaHidden = null;
      var syncFrame = 0;
      var spaceRetryTimer = 0;
      var spaceRetryCount = 0;
      var placementGap = 16;

      mapSvg.setAttribute('role', 'group');
      mapSvg.setAttribute('aria-label', viewerText('viewer.radar.nodes'));
      mapSvg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      nodeLayer.setAttribute('class', 'overview-map-nodes');
      viewport.setAttribute('class', 'overview-map-viewport');
      viewport.setAttribute('rx', '3');
      viewport.setAttribute('ry', '3');
      mapSvg.appendChild(nodeLayer);
      mapSvg.appendChild(viewport);
      surface.appendChild(mapSvg);

      function nodeLabel(node, fallback) {
        return node.getAttribute('data-node-label') ||
          (node.getAttribute('aria-label') || fallback).replace(/^Focus\s+/, '').split(',')[0];
      }
      function build() {
        if (!viewBox || viewBox.width <= 0 || viewBox.height <= 0) return false;
        mapSvg.setAttribute('viewBox', [viewBox.x, viewBox.y, viewBox.width, viewBox.height].join(' '));
        nodeLayer.textContent = '';
        nodes = [];
        Array.prototype.forEach.call(diagram.querySelectorAll('[data-node-id]'), function (node) {
          var box = Archify.view.diagramBounds(node);
          if (!box || box.width <= 0 || box.height <= 0) return;
          var id = node.getAttribute('data-node-id');
          var rect = document.createElementNS(namespace, 'rect');
          rect.setAttribute('class', 'overview-map-node');
          rect.setAttribute('x', String(box.x));
          rect.setAttribute('y', String(box.y));
          rect.setAttribute('width', String(Math.max(3, box.width)));
          rect.setAttribute('height', String(Math.max(3, box.height)));
          rect.setAttribute('rx', String(Math.max(2, Math.min(8, Math.min(box.width, box.height) * 0.1))));
          rect.setAttribute('data-radar-node-id', id);
          rect.setAttribute('data-kind', node.getAttribute('data-node-kind') || 'neutral');
          rect.setAttribute('tabindex', '0');
          rect.setAttribute('role', 'button');
          rect.setAttribute('aria-label', viewerText('viewer.radar.focus', { label: nodeLabel(node, id) }));
          nodeLayer.appendChild(rect);
          nodes.push({ id: id, node: node, rect: rect });
        });
        status.textContent = viewerText('viewer.radar.fullMap', { count: nodes.length });
        return true;
      }
      function visibleRect(element) {
        if (!element || element.hidden) return null;
        var rect = element.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0 || rect.right <= 0 || rect.bottom <= 0 || rect.left >= window.innerWidth || rect.top >= window.innerHeight) return null;
        return { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height };
      }
      function panelRectAt(position) {
        return {
          left: position.left,
          top: position.top,
          right: position.left + panel.offsetWidth,
          bottom: position.top + panel.offsetHeight,
          width: panel.offsetWidth,
          height: panel.offsetHeight
        };
      }
      function rectsIntersect(first, second, gap) {
        gap = Number(gap) || 0;
        return first.left < second.right + gap &&
          first.right > second.left - gap &&
          first.top < second.bottom + gap &&
          first.bottom > second.top - gap;
      }
      function intersectionArea(first, second) {
        var width = Math.max(0, Math.min(first.right, second.right) - Math.max(first.left, second.left));
        var height = Math.max(0, Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top));
        return width * height;
      }
      function clamp(value, minimum, maximum) {
        if (maximum < minimum) return minimum;
        return Math.max(minimum, Math.min(maximum, value));
      }
      function placementContext() {
        var containerRect = visibleRect(container);
        if (!containerRect) return null;
        var controlRect = visibleRect(navigation);
        var left = Math.max(placementGap, containerRect.left + placementGap);
        var top = Math.max(placementGap, containerRect.top + placementGap);
        var right = Math.min(window.innerWidth - placementGap, containerRect.right - placementGap);
        var bottom = Math.min(window.innerHeight - placementGap, containerRect.bottom - placementGap);
        if (controlRect) bottom = Math.min(bottom, controlRect.top - placementGap);
        var lens = document.getElementById('focus-chip');
        var lensRect = visibleRect(lens);
        var legendRect = visibleRect(diagram.querySelector('[data-legend]'));
        var active = diagram.querySelector('[data-focus-selected]');
        var activeRect = visibleRect(active);
        return {
          bounds: { left: left, top: top, right: right, bottom: bottom },
          hardBlockers: [lensRect, controlRect, legendRect].filter(Boolean),
          softBlockers: [activeRect].filter(Boolean),
          preferredSide: !activeRect || activeRect.left + activeRect.width / 2 > window.innerWidth / 2 ? 'left' : 'right'
        };
      }
      function positionIsValid(position, context) {
        if (!position || !context) return false;
        var rect = panelRectAt(position);
        var bounds = context.bounds;
        if (rect.left < bounds.left || rect.top < bounds.top || rect.right > bounds.right || rect.bottom > bounds.bottom) return false;
        return context.hardBlockers.every(function (blocker) { return !rectsIntersect(rect, blocker, placementGap); });
      }
      function cornerCandidates(context) {
        var bounds = context.bounds;
        var left = bounds.left;
        var right = Math.max(left, bounds.right - panel.offsetWidth);
        var top = bounds.top;
        var bottom = Math.max(top, bounds.bottom - panel.offsetHeight);
        var preferredLeft = context.preferredSide === 'left' ? left : right;
        var alternateLeft = context.preferredSide === 'left' ? right : left;
        return [
          { left: preferredLeft, top: bottom },
          { left: alternateLeft, top: bottom },
          { left: preferredLeft, top: top },
          { left: alternateLeft, top: top }
        ].filter(function (candidate, index, all) {
          return all.findIndex(function (other) { return other.left === candidate.left && other.top === candidate.top; }) === index;
        });
      }
      function nearbyCandidates(context, reference) {
        var bounds = context.bounds;
        var maximumLeft = bounds.right - panel.offsetWidth;
        var maximumTop = bounds.bottom - panel.offsetHeight;
        var requested = reference ? {
          left: clamp(reference.left, bounds.left, maximumLeft),
          top: clamp(reference.top, bounds.top, maximumTop)
        } : null;
        var horizontal = [bounds.left, maximumLeft];
        var vertical = [bounds.top, maximumTop];
        if (requested) {
          horizontal.push(requested.left);
          vertical.push(requested.top);
        }
        context.hardBlockers.forEach(function (blocker) {
          horizontal.push(
            blocker.left - placementGap - panel.offsetWidth,
            blocker.right + placementGap
          );
          vertical.push(
            blocker.top - placementGap - panel.offsetHeight,
            blocker.bottom + placementGap
          );
        });
        horizontal = horizontal.map(function (left) { return clamp(left, bounds.left, maximumLeft); });
        vertical = vertical.map(function (top) { return clamp(top, bounds.top, maximumTop); });
        var candidates = [];
        horizontal.forEach(function (left) {
          vertical.forEach(function (top) { candidates.push({ left: left, top: top }); });
        });
        return candidates.filter(function (candidate, index, all) {
          return all.findIndex(function (other) { return other.left === candidate.left && other.top === candidate.top; }) === index;
        });
      }
      function placementScore(position, context, reference, softWeight) {
        var rect = panelRectAt(position);
        var referenceLeft = reference ? reference.left : (context.preferredSide === 'left' ? context.bounds.left : context.bounds.right - panel.offsetWidth);
        var referenceTop = reference ? reference.top : context.bounds.bottom - panel.offsetHeight;
        var distance = Math.pow(position.left - referenceLeft, 2) + Math.pow(position.top - referenceTop, 2);
        var softOverlap = context.softBlockers.reduce(function (total, blocker) { return total + intersectionArea(rect, blocker); }, 0);
        return distance + softOverlap * softWeight;
      }
      function chooseRadarPlacement(context, reference, options) {
        options = options || {};
        var softWeight = Number.isFinite(options.softWeight) ? options.softWeight : 100;
        var candidates = nearbyCandidates(context, reference).concat(cornerCandidates(context));
        var valid = candidates.filter(function (candidate) { return positionIsValid(candidate, context); });
        valid.sort(function (first, second) {
          return placementScore(first, context, reference, softWeight) - placementScore(second, context, reference, softWeight);
        });
        return valid.length ? valid[0] : null;
      }
      function applyPlacement(position, remember) {
        var useLeft = position.left + panel.offsetWidth / 2 <= window.innerWidth / 2;
        panel.setAttribute('data-docked', 'true');
        panel.setAttribute('data-dock-side', useLeft ? 'left' : 'right');
        if (useLeft) {
          panel.style.setProperty('--archify-radar-left', Math.round(position.left) + 'px');
          panel.style.removeProperty('--archify-radar-right');
        } else {
          panel.style.setProperty('--archify-radar-right', Math.round(window.innerWidth - position.left - panel.offsetWidth) + 'px');
          panel.style.removeProperty('--archify-radar-left');
        }
        panel.style.setProperty('--archify-radar-top', Math.round(position.top) + 'px');
        if (remember !== false) lastPlacement = { left: position.left, top: position.top };
      }
      function resetDockingStyles() {
        panel.removeAttribute('data-docked');
        panel.removeAttribute('data-dock-side');
        panel.removeAttribute('data-panel-dragging');
        panel.removeAttribute('data-placement-invalid');
        panel.removeAttribute('data-placement-degraded');
        panel.removeAttribute('data-placement-unavailable');
        panel.removeAttribute('data-compact');
        panel.removeAttribute('title');
        panel.style.removeProperty('visibility');
        panel.style.removeProperty('--archify-radar-right');
        panel.style.removeProperty('--archify-radar-left');
        panel.style.removeProperty('--archify-radar-top');
      }
      function updateDocking() {
        var options = arguments[0] || {};
        if (panel.hidden) return false;
        if (panelDrag) return true;
        panel.removeAttribute('data-compact');
        panel.removeAttribute('data-placement-degraded');
        panel.removeAttribute('data-placement-invalid');
        panel.removeAttribute('data-placement-unavailable');
        panel.removeAttribute('title');
        panel.style.removeProperty('visibility');
        var context = placementContext();
        if (!context) {
          resetDockingStyles();
          return false;
        }
        var reference = manualPosition || lastPlacement;
        var placementOptions = { softWeight: manualPosition ? 0 : 100 };
        var placement = manualPosition && positionIsValid(manualPosition, context)
          ? manualPosition
          : chooseRadarPlacement(context, reference, placementOptions);
        var compact = false;
        if (!placement && options.allowCompact !== false) {
          compact = true;
          panel.setAttribute('data-compact', 'true');
          panel.setAttribute('data-placement-degraded', 'true');
          panel.setAttribute('title', viewerText('viewer.radar.compacted'));
          context = placementContext();
          placement = chooseRadarPlacement(context, reference, placementOptions);
        }
        if (!placement) {
          resetDockingStyles();
          panel.setAttribute('data-placement-unavailable', 'true');
          return false;
        }
        if (manualPosition && !compact) manualPosition = { left: placement.left, top: placement.top };
        applyPlacement(placement, true);
        return true;
      }
      function clearSpaceRetry() {
        if (spaceRetryTimer) window.clearTimeout(spaceRetryTimer);
        spaceRetryTimer = 0;
      }
      function yieldPassport() {
        if (!passport || passport.hidden || passportYielded) return passportYielded;
        passportPreviousAriaHidden = passport.getAttribute('aria-hidden');
        passportYielded = true;
        passport.setAttribute('data-radar-yielded', 'true');
        passport.setAttribute('aria-hidden', 'true');
        return true;
      }
      function restorePassport() {
        if (!passport || !passportYielded) return;
        passportYielded = false;
        passport.removeAttribute('data-radar-yielded');
        if (passportPreviousAriaHidden === null) passport.removeAttribute('aria-hidden');
        else passport.setAttribute('aria-hidden', passportPreviousAriaHidden);
        passportPreviousAriaHidden = null;
      }
      function reflectVisible() {
        panel.hidden = false;
        panel.removeAttribute('data-placement-unavailable');
        trigger.setAttribute('aria-expanded', 'true');
        trigger.removeAttribute('data-radar-space-limited');
        trigger.setAttribute('aria-label', viewerText('viewer.radar.close'));
        trigger.title = viewerText('viewer.nav.radar.title');
        feedback.hidden = true;
      }
      function scheduleSpaceRetry() {
        if (!requestedOpen || spaceRetryTimer || spaceRetryCount >= 4) return;
        spaceRetryCount += 1;
        spaceRetryTimer = window.setTimeout(function () {
          spaceRetryTimer = 0;
          attemptRequestedOpen();
        }, 60);
      }
      function reflectUnavailable() {
        restorePassport();
        panel.hidden = true;
        panel.setAttribute('data-placement-unavailable', 'true');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.setAttribute('aria-label', viewerText('viewer.radar.cancelWaiting'));
        trigger.setAttribute('data-radar-space-limited', 'true');
        trigger.title = viewerText('viewer.radar.needsSpace');
        feedback.hidden = false;
        scheduleSpaceRetry();
      }
      function attemptRequestedOpen(options) {
        options = options || {};
        if (!requestedOpen) return false;
        panel.hidden = false;
        if (!updateDocking(options)) {
          reflectUnavailable();
          return false;
        }
        clearSpaceRetry();
        spaceRetryCount = 0;
        reflectVisible();
        sync();
        if (options.focus === true && !panel.hasAttribute('data-compact')) surface.focus();
        return true;
      }
      function expandCompactRadar() {
        if (!requestedOpen || panel.hidden || !panel.hasAttribute('data-compact')) return false;
        yieldPassport();
        if (!updateDocking({ allowCompact: false })) {
          restorePassport();
          if (!updateDocking()) {
            reflectUnavailable();
            return false;
          }
        }
        reflectVisible();
        sync();
        if (!panel.hasAttribute('data-compact')) surface.focus();
        return !panel.hasAttribute('data-compact');
      }
      function syncNow() {
        syncFrame = 0;
        if (panel.hidden || !Archify.view || typeof Archify.view.logicalViewport !== 'function') return;
        if (!updateDocking()) {
          reflectUnavailable();
          return;
        }
        if (passportYielded && panel.hasAttribute('data-compact')) {
          restorePassport();
          if (!updateDocking()) {
            reflectUnavailable();
            return;
          }
        }
        reflectVisible();
        var visible = Archify.view.logicalViewport();
        if (!visible) return;
        viewport.setAttribute('x', String(visible.x));
        viewport.setAttribute('y', String(visible.y));
        viewport.setAttribute('width', String(visible.width));
        viewport.setAttribute('height', String(visible.height));
        var full = visible.width >= viewBox.width * 0.98 && visible.height >= viewBox.height * 0.98;
        var mobileWide = window.innerWidth <= 720 && container.hasAttribute('data-wide-diagram');
        var viewportCopy = full
          ? viewerText('viewer.radar.viewport.full')
          : (mobileWide
            ? viewerText('viewer.radar.viewport.width', { percent: Math.round(visible.width / viewBox.width * 100) })
            : viewerText('viewer.radar.viewport.scale', { percent: Math.round(visible.scale * 100) }));
        status.textContent = viewerText('viewer.radar.status', { count: nodes.length, viewport: viewportCopy });
        nodes.forEach(function (item) {
          var active = item.node.hasAttribute('data-focus-selected');
          if (active) item.rect.setAttribute('data-radar-active', 'true');
          else item.rect.removeAttribute('data-radar-active');
        });
      }
      function sync() {
        if (requestedOpen && panel.hidden) {
          attemptRequestedOpen();
          return;
        }
        if (syncFrame) return;
        syncFrame = requestAnimationFrame(syncNow);
      }
      function setOpen(next, options) {
        options = options || {};
        next = Boolean(next);
        if (next && Archify.semanticLens && typeof Archify.semanticLens.clearPreview === 'function') Archify.semanticLens.clearPreview();
        if (next && Archify.semanticLens && Archify.semanticLens.isOpen()) {
          Archify.semanticLens.close({ restoreFocus: false });
        }
        requestedOpen = next;
        if (next) {
          clearSpaceRetry();
          spaceRetryCount = 0;
          trigger.setAttribute('data-radar-requested', 'true');
          build();
          attemptRequestedOpen(options);
        } else {
          clearSpaceRetry();
          spaceRetryCount = 0;
          viewportDrag = null;
          panelDrag = null;
          container.classList.remove('is-panning');
          panel.hidden = true;
          resetDockingStyles();
          restorePassport();
          feedback.hidden = true;
          // Focus before collapsing: the dock hides this trigger at 100% unless it holds focus.
          if (options.restoreFocus === true) trigger.focus();
          trigger.setAttribute('aria-expanded', 'false');
          trigger.removeAttribute('data-radar-requested');
          trigger.removeAttribute('data-radar-space-limited');
          trigger.setAttribute('aria-label', viewerText('viewer.nav.radar'));
          trigger.title = viewerText('viewer.nav.radar.title');
        }
        return next;
      }
      function toggle() { return setOpen(!requestedOpen, { focus: false }); }
      function close(options) { return setOpen(false, options); }
      function bringNodeIntoWindow(node) {
        var delay = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 540;
        window.setTimeout(function () {
          var rect = node.getBoundingClientRect();
          var safeTop = 64;
          var safeBottom = window.innerHeight - 64;
          if (rect.top >= safeTop && rect.bottom <= safeBottom) return;
          var top = Math.max(0, window.scrollY + rect.top + rect.height / 2 - window.innerHeight / 2);
          try { window.scrollTo({ top: top, behavior: delay ? 'smooth' : 'auto' }); }
          catch (_) { window.scrollTo(0, top); }
        }, delay);
      }
      function focusNode(id) {
        var main = diagram.querySelector('[data-node-id="' + id + '"]');
        if (!main) return false;
        if (Archify.focus && typeof Archify.focus.set === 'function') {
          Archify.focus.set(id, { toggle: false });
        }
        if (Archify.view && typeof Archify.view.reveal === 'function') {
          Archify.view.reveal([id], { includeNeighbors: true, reason: 'radar' });
        }
        bringNodeIntoWindow(main);
        try { main.focus({ preventScroll: true }); } catch (_) { try { main.focus(); } catch (_) {} }
        sync();
        return true;
      }
      function diagramPoint(event) {
        var matrix = mapSvg.getScreenCTM();
        if (!matrix) return null;
        var point = mapSvg.createSVGPoint();
        point.x = event.clientX;
        point.y = event.clientY;
        return point.matrixTransform(matrix.inverse());
      }
      function navigate(event) {
        var point = diagramPoint(event);
        if (!point || !Archify.view || typeof Archify.view.centerAt !== 'function') return;
        Archify.view.centerAt(point.x, point.y, { minimumScale: 1.5, instant: true });
        sync();
      }
      function endViewportDrag(event) {
        if (!viewportDrag) return;
        viewportDrag = null;
        panel.removeAttribute('data-dragging');
        container.classList.remove('is-panning');
        try { surface.releasePointerCapture(event.pointerId); } catch (_) {}
      }
      function beginPanelDrag(event) {
        if (event.button !== 0 || event.target.closest('button, a, input, [role="button"]')) return;
        var context = placementContext();
        if (!context) return;
        var rect = panel.getBoundingClientRect();
        event.preventDefault();
        event.stopPropagation();
        panelDrag = {
          pointerId: event.pointerId,
          originX: event.clientX,
          originY: event.clientY,
          start: { left: rect.left, top: rect.top },
          current: { left: rect.left, top: rect.top },
          previousManual: manualPosition ? { left: manualPosition.left, top: manualPosition.top } : null
        };
        panel.setAttribute('data-panel-dragging', 'true');
        try { panelHead.setPointerCapture(event.pointerId); } catch (_) {}
      }
      function movePanelDrag(event) {
        if (!panelDrag || panelDrag.pointerId !== event.pointerId) return;
        var context = placementContext();
        if (!context) return;
        event.preventDefault();
        event.stopPropagation();
        var bounds = context.bounds;
        var position = {
          left: clamp(panelDrag.start.left + event.clientX - panelDrag.originX, bounds.left, bounds.right - panel.offsetWidth),
          top: clamp(panelDrag.start.top + event.clientY - panelDrag.originY, bounds.top, bounds.bottom - panel.offsetHeight)
        };
        panelDrag.current = position;
        if (positionIsValid(position, context)) panel.removeAttribute('data-placement-invalid');
        else panel.setAttribute('data-placement-invalid', 'true');
        applyPlacement(position, false);
      }
      function finishPanelDrag(event, cancel) {
        if (!panelDrag || panelDrag.pointerId !== event.pointerId) return;
        event.preventDefault();
        event.stopPropagation();
        var activeDrag = panelDrag;
        panelDrag = null;
        panel.removeAttribute('data-panel-dragging');
        panel.removeAttribute('data-placement-invalid');
        try { panelHead.releasePointerCapture(event.pointerId); } catch (_) {}
        var context = placementContext();
        if (!context) return;
        if (cancel) {
          manualPosition = activeDrag.previousManual;
          lastPlacement = { left: activeDrag.start.left, top: activeDrag.start.top };
          updateDocking();
          return;
        }
        var requested = activeDrag.current;
        manualPosition = { left: requested.left, top: requested.top };
        updateDocking();
      }

      trigger.addEventListener('click', toggle);
      closeBtn.addEventListener('click', function () { close({ restoreFocus: true }); });
      expandBtn.addEventListener('click', expandCompactRadar);
      panelHead.addEventListener('pointerdown', beginPanelDrag);
      panelHead.addEventListener('pointermove', movePanelDrag);
      panelHead.addEventListener('pointerup', function (event) { finishPanelDrag(event, false); });
      panelHead.addEventListener('pointercancel', function (event) { finishPanelDrag(event, true); });
      surface.addEventListener('pointerdown', function (event) {
        if (event.button !== 0 || event.target.closest('[data-radar-node-id]')) return;
        event.preventDefault();
        viewportDrag = { pointerId: event.pointerId };
        panel.setAttribute('data-dragging', 'true');
        container.classList.add('is-panning');
        try { surface.setPointerCapture(event.pointerId); } catch (_) {}
        navigate(event);
      });
      surface.addEventListener('pointermove', function (event) {
        if (!viewportDrag || viewportDrag.pointerId !== event.pointerId) return;
        navigate(event);
      });
      surface.addEventListener('pointerup', endViewportDrag);
      surface.addEventListener('pointercancel', endViewportDrag);
      surface.addEventListener('click', function (event) {
        var node = event.target.closest('[data-radar-node-id]');
        if (node) focusNode(node.getAttribute('data-radar-node-id'));
      });
      surface.addEventListener('keydown', function (event) {
        if (event.isComposing || event.keyCode === 229) return;
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          close({ restoreFocus: true });
          return;
        }
        var node = event.target.closest('[data-radar-node-id]');
        if (node && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          focusNode(node.getAttribute('data-radar-node-id'));
          return;
        }
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
        var visible = Archify.view && Archify.view.logicalViewport ? Archify.view.logicalViewport() : null;
        if (!visible) return;
        event.preventDefault();
        var x = visible.x + visible.width / 2;
        var y = visible.y + visible.height / 2;
        var stepX = Math.max(12, visible.width * 0.24);
        var stepY = Math.max(12, visible.height * 0.24);
        if (event.key === 'ArrowLeft') x -= stepX;
        else if (event.key === 'ArrowRight') x += stepX;
        else if (event.key === 'ArrowUp') y -= stepY;
        else y += stepY;
        Archify.view.centerAt(x, y, { minimumScale: 1.5, instant: true });
        sync();
      });
      document.addEventListener('keydown', function (event) {
        if (event.isComposing || event.keyCode === 229) return;
        if (!panelDrag || event.key !== 'Escape') return;
        finishPanelDrag({
          pointerId: panelDrag.pointerId,
          preventDefault: function () { event.preventDefault(); },
          stopPropagation: function () { event.stopPropagation(); }
        }, true);
      }, true);
      function reflow() {
        if (!requestedOpen) return;
        clearSpaceRetry();
        spaceRetryCount = 0;
        sync();
      }
      window.addEventListener('resize', reflow);
      window.addEventListener('scroll', reflow, { passive: true });
      if (typeof ResizeObserver === 'function') {
        var radarResizeObserver = new ResizeObserver(function (entries) {
          if (!requestedOpen) return;
          if (panel.hidden && entries.every(function (entry) { return entry.target === panel; })) return;
          reflow();
        });
        [container, navigation, document.getElementById('focus-chip'), panel].filter(Boolean).forEach(function (element) {
          radarResizeObserver.observe(element);
        });
      }
      requestAnimationFrame(build);

      return {
        open: function () { return setOpen(true); },
        close: close,
        toggle: toggle,
        sync: sync,
        focus: focusNode,
        isOpen: function () { return requestedOpen; },
        count: function () { return nodes.length; }
      };
    })();


    /* ============================================================
       Presentation Stage — a shareable, viewport-filling live view.
       It changes only HTML layout and URL state; SVG semantics and export
       serialization remain untouched. Escape first clears an active
       focus, then exits the stage.
       ============================================================ */
    Archify.presentation = (function () {
      var html = document.documentElement;
      var btn = document.getElementById('btn-present');
      var label = document.getElementById('present-label');
      var previousScrollY = 0;

      function active() { return html.getAttribute('data-present') === 'true'; }

      function updateUrl(next) {
        try {
          var url = new URL(window.location.href);
          if (next) url.searchParams.set('present', '1');
          else url.searchParams.delete('present');
          history.replaceState(null, '', url.pathname + url.search + url.hash);
        } catch (_) {}
      }

      function render(next) {
        btn.setAttribute('aria-pressed', next ? 'true' : 'false');
        btn.setAttribute('aria-label', viewerText(next ? 'viewer.present.exit' : 'viewer.present.enter'));
        btn.title = viewerText(next ? 'viewer.present.exit.title' : 'viewer.present.enter.title');
        label.textContent = viewerText(next ? 'viewer.present.exit.label' : 'viewer.present.present');
      }

      function setActive(next, options) {
        options = options || {};
        next = Boolean(next);
        if (next === active()) {
          render(next);
          return next;
        }
        if (next) {
          if (Archify.semanticLens && typeof Archify.semanticLens.clearPreview === 'function') Archify.semanticLens.clearPreview();
          previousScrollY = window.scrollY || 0;
          html.setAttribute('data-present', 'true');
          try { window.scrollTo(0, 0); } catch (_) {}
        } else {
          html.removeAttribute('data-present');
        }
        render(next);
        if (options.updateUrl !== false) updateUrl(next);
        requestAnimationFrame(function () {
          if (Archify.view && typeof Archify.view.reset === 'function') {
            Archify.view.reset({ automatic: true });
            requestAnimationFrame(function () {
              if (Archify.view && typeof Archify.view.sync === 'function') Archify.view.sync();
            });
          }
          if (!next && previousScrollY) {
            try { window.scrollTo(0, previousScrollY); } catch (_) {}
          }
        });
        return next;
      }

      function toggle() { return setActive(!active()); }

      render(active());
      btn.addEventListener('click', toggle);

      return {
        enter: function () { return setActive(true); },
        exit: function () { return setActive(false); },
        toggle: toggle,
        active: active
      };
    })();

    /* ============================================================
       Node Finder — stable-ID search over the existing semantic SVG.
       Search never changes the IR or SVG geometry: selecting a result resets
       the viewport and delegates to semantic focus.
       ============================================================ */
    Archify.finder = (function () {
      var html = document.documentElement;
      var container = document.querySelector('.diagram-container');
      var svg = container.querySelector('svg');
      var trigger = document.getElementById('btn-node-finder');
      var panel = document.getElementById('node-finder');
      var heading = document.getElementById('node-finder-title');
      var closeBtn = document.getElementById('node-finder-close');
      var input = document.getElementById('node-finder-input');
      var results = document.getElementById('node-finder-results');
      var empty = document.getElementById('node-finder-empty');
      var status = document.getElementById('node-finder-status');
      var visibleItems = [];

      function defaultContext() {
        return {
          kind: 'focus',
          title: viewerText('viewer.finder.title'),
          placeholder: viewerText('viewer.finder.placeholder'),
          empty: viewerText('viewer.finder.empty'),
          resultsLabel: viewerText('viewer.finder.results'),
          availableNoun: viewerText('viewer.finder.noun.nodes'),
          allowedIds: null,
          badges: null
        };
      }

      var context = defaultContext();

      function semanticType(node) {
        var authored = node.getAttribute('data-node-kind');
        if (authored) return authored;
        var types = ['frontend', 'backend', 'database', 'cloud', 'security', 'messagebus', 'external'];
        return types.find(function (type) { return node.querySelector('.c-' + type); }) || 'node';
      }

      function connectionsFor(id) {
        var count = 0;
        var seen = {};
        Array.prototype.forEach.call(svg.querySelectorAll('[data-edge-from][data-edge-to]'), function (edge) {
          var from = edge.getAttribute('data-edge-from');
          var to = edge.getAttribute('data-edge-to');
          var key = from + '\u0000' + to;
          if ((from === id || to === id) && !seen[key]) {
            seen[key] = true;
            count += 1;
          }
        });
        return count;
      }

      function itemFor(node) {
        var id = node.getAttribute('data-node-id');
        var label = node.getAttribute('data-node-label') || (node.getAttribute('aria-label') || id).replace(/^Focus\s+/, '');
        var text = [node.textContent, node.getAttribute('data-node-detail')].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
        var sublabel = node.getAttribute('data-node-sublabel') || '';
        var context = node.getAttribute('data-node-context') || '';
        var tag = node.getAttribute('data-node-tag') || '';
        var brand = node.getAttribute('data-node-brand') || '';
        var type = semanticType(node);
        var sources = Archify.sourceEvidence.node(id);
        var sourceSearch = sources.map(function (source) {
          return [source.path, source.label, source.line, source.endLine].filter(Boolean).join(' ');
        }).join(' ');
        return {
          id: id,
          label: label,
          type: type,
          sublabel: sublabel,
          context: context,
          tag: tag,
          brand: brand,
          sources: sources,
          links: connectionsFor(id),
          search: (id + ' ' + label + ' ' + type + ' ' + sublabel + ' ' + context + ' ' + tag + ' ' + sourceSearch + ' ' + text).toLowerCase() + ' ' + brand.toLowerCase(),
          node: node
        };
      }

      var items = Array.from(svg.querySelectorAll('[data-node-id]'), itemFor);
      var detailedEdges = new Map();
      svg.querySelectorAll('[data-edge-key][data-edge-detail]').forEach(function (edge) {
        var key = edge.getAttribute('data-edge-key');
        var endpoints = edge.getAttribute('data-edge-from') + ' → ' + edge.getAttribute('data-edge-to');
        var label = edge.getAttribute('data-edge-label') || endpoints;
        var id = '#' + (edge.getAttribute('data-edge-id') || (Number(key) + 1));
        var value = edge.getAttribute('data-edge-detail');
        detailedEdges.set(id, { id: id, key: key, label: label, type: 'relationship', links: 1,
          sublabel: value, context: endpoints, search: [label, id, endpoints, value].join(' ').toLowerCase() });
      });
      function refreshNode(node) {
        var index = items.findIndex(item => item.node === node);
        if (index < 0) return;
        items[index] = itemFor(node);
        if (!panel.hidden) render(input.value);
      }

      function resultButtons() {
        return Array.prototype.slice.call(results.querySelectorAll('.node-finder-result'));
      }

      function resolveContext(options) {
        var requested = options && options.context ? options.context : null;
        if (!requested && Archify.routeProbe && typeof Archify.routeProbe.finderContext === 'function') {
          requested = Archify.routeProbe.finderContext();
        }
        if (!requested) return defaultContext();
        var resolved = defaultContext();
        Object.keys(requested).forEach(function (key) { resolved[key] = requested[key]; });
        return resolved;
      }

      function availableItems() {
        if (!context.allowedIds) return context.kind === 'focus' ? items.concat(Array.from(detailedEdges.values())) : items.slice();
        return items.filter(function (item) { return context.allowedIds.indexOf(item.id) !== -1; });
      }

      function applyContext() {
        panel.setAttribute('data-context', context.kind);
        heading.textContent = context.title;
        input.placeholder = context.placeholder;
        empty.textContent = context.empty;
        results.setAttribute('aria-label', context.resultsLabel);
      }

      function select(id) {
        var edge = detailedEdges.get(id);
        if (edge && context.kind === 'focus') {
          close({ restoreFocus: false });
          return Archify.focus.inspectRelationship(edge.key, { toggle: false });
        }
        var item = items.find(function (candidate) { return candidate.id === id; });
        if (!item) return false;
        // The Node Index also calls select() while the Finder is closed.
        // Only the live Route phase determines whether this picks an endpoint.
        var routeProbe = Archify.routeProbe;
        var routeMode = routeProbe && routeProbe.active();
        if (routeMode === 'source' || routeMode === 'target') {
          if (!routeProbe.choose(id)) return false;
          if (routeProbe.active() === 'target' && Archify.view && typeof Archify.view.reveal === 'function') {
            Archify.view.reveal([id], { includeNeighbors: true, reason: 'route-pick' });
          }
          close({ restoreFocus: false });
          try { item.node.focus({ preventScroll: true }); } catch (_) { try { item.node.focus(); } catch (_) {} }
          return true;
        }
        if (Archify.view && typeof Archify.view.reset === 'function') Archify.view.reset({ automatic: true });
        Archify.focus.set(id, { toggle: false });
        if (Archify.view && typeof Archify.view.reveal === 'function') {
          Archify.view.reveal([id], { includeNeighbors: true, reason: 'finder' });
        }
        close({ restoreFocus: false });
        try { item.node.focus({ preventScroll: true }); } catch (_) { try { item.node.focus(); } catch (_) {} }
        return true;
      }

      function render(query) {
        query = (query || '').trim().toLowerCase();
        var available = availableItems();
        visibleItems = available.filter(function (item) { return !query || item.search.indexOf(query) !== -1; });
        results.textContent = '';
        visibleItems.forEach(function (item) {
          var button = document.createElement('button');
          button.type = 'button';
          button.className = 'node-finder-result';
          button.setAttribute('data-node-id', item.id);
          var badge = context.badges && context.badges[item.id]
            ? context.badges[item.id]
            : context.kind === 'focus'
              ? viewerCount('viewer.finder.link', item.links)
              : String(item.links);
          var action = context.kind === 'route-source'
            ? viewerText('viewer.finder.result.routeStart', { label: item.label })
            : context.kind === 'route-target'
              ? viewerText('viewer.finder.result.routeTarget', { label: item.label, links: badge })
              : viewerCount('viewer.finder.result.focus', item.links, { label: item.label });
          button.setAttribute('aria-label', action);

          var name = document.createElement('strong');
          name.textContent = item.label;
          var links = document.createElement('em');
          links.textContent = badge;
          links.title = context.kind === 'focus' ? badge : action;
          if (item.links === 0) links.setAttribute('data-zero', 'true');
          var meta = document.createElement('small');
          meta.textContent = [viewerKindLabel(item.type), item.id, item.sublabel, item.tag].filter(Boolean).join(' \u00b7 ');
          meta.title = [viewerKindLabel(item.type), item.id, item.context, item.sublabel, item.tag].filter(Boolean).join(' \u00b7 ');
          button.appendChild(name);
          button.appendChild(links);
          button.appendChild(meta);
          button.addEventListener('click', function () { select(item.id); });
          results.appendChild(button);
        });
        empty.hidden = visibleItems.length !== 0;
        status.textContent = query
          ? viewerText('viewer.finder.status.filtered', {
              visible: visibleItems.length,
              available: available.length,
              noun: context.availableNoun
            })
          : viewerText('viewer.finder.status.all', { available: available.length, noun: context.availableNoun });
      }

      function open(options) {
        if (html.getAttribute('data-embed') === 'true') return false;
        if (Archify.semanticLens && typeof Archify.semanticLens.clearPreview === 'function') Archify.semanticLens.clearPreview();
        if (Archify.exportMenu && Archify.exportMenu.isOpen()) Archify.exportMenu.close(false);
        if (Archify.semanticLens && Archify.semanticLens.isOpen()) Archify.semanticLens.close({ restoreFocus: false });
        context = resolveContext(options || {});
        applyContext();
        panel.hidden = false;
        trigger.setAttribute('aria-expanded', 'true');
        if (context.kind.indexOf('route-') === 0 && Archify.routeProbe && typeof Archify.routeProbe.finderOpening === 'function') {
          Archify.routeProbe.finderOpening();
        }
        input.value = '';
        render('');
        requestAnimationFrame(function () { input.focus(); });
        return true;
      }

      function close(options) {
        options = options || {};
        var routeContext = context.kind.indexOf('route-') === 0;
        panel.hidden = true;
        trigger.setAttribute('aria-expanded', 'false');
        input.value = '';
        if (routeContext && Archify.routeProbe && typeof Archify.routeProbe.finderClosed === 'function') {
          Archify.routeProbe.finderClosed({ restoreFocus: options.restoreFocus !== false });
        } else if (options.restoreFocus !== false) {
          trigger.focus();
        }
      }

      function toggle() { return panel.hidden ? open() : (close(), false); }

      trigger.addEventListener('click', toggle);
      closeBtn.addEventListener('click', function () { close(); });
      input.addEventListener('input', function () { render(input.value); });
      input.addEventListener('keydown', function (event) {
        if (event.isComposing || event.keyCode === 229) return;
        if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
        var buttons = resultButtons();
        if (event.key === 'ArrowDown' && buttons.length) {
          event.preventDefault();
          buttons[0].focus();
        } else if (event.key === 'Enter' && visibleItems.length) {
          event.preventDefault();
          select(visibleItems[0].id);
        }
      });
      results.addEventListener('keydown', function (event) {
        if (event.isComposing || event.keyCode === 229) return;
        if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
        var buttons = resultButtons();
        var index = buttons.indexOf(document.activeElement);
        if (index < 0 || !buttons.length) return;
        var next = null;
        if (event.key === 'ArrowDown') next = (index + 1) % buttons.length;
        else if (event.key === 'ArrowUp') next = (index - 1 + buttons.length) % buttons.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = buttons.length - 1;
        if (next !== null) {
          event.preventDefault();
          buttons[next].focus();
        }
      });
      panel.addEventListener('keydown', function (event) {
        if (event.isComposing || event.keyCode === 229) return;
        if (event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        close();
      });
      document.addEventListener('click', function (event) {
        if (!panel.hidden && !panel.contains(event.target) && !event.target.closest('[data-node-finder-trigger]')) close({ restoreFocus: false });
      });

      render('');
      return {
        refreshNode: refreshNode,
        open: open,
        close: close,
        toggle: toggle,
        select: select,
        isOpen: function () { return !panel.hidden; },
        context: function () { return context.kind; },
        count: items.length
      };
    })();


    /* ============================================================
       Node Outline — a rail index of the semantic nodes, grouped by their
       authored context. Hover previews neighbors through Intent Trace;
       selection delegates to the Finder's focus-and-reveal path. It reads
       the canonical SVG and never changes geometry or export state.
       ============================================================ */
    Archify.outline = (function () {
      var panel = document.getElementById('node-outline');
      var list = document.getElementById('node-outline-list');
      var count = document.getElementById('node-outline-count');
      var svg = document.querySelector('.diagram-container > svg');
      if (!panel || !list || !svg) return { count: 0 };
      var TONES = ['frontend', 'backend', 'database', 'cloud', 'security', 'messagebus', 'external'];
      var nodes = Array.from(svg.querySelectorAll('[data-node-id]')).filter(function (node) {
        return !node.closest('[data-legend-hit], .legend') && node.getAttribute('data-node-label');
      });
      var buttons = Object.create(null);

      function tone(node) {
        var shape = node.querySelector('[class*="c-"]:not(.c-mask)');
        var match = shape && /(?:^|\s)c-([a-z]+)/.exec(shape.getAttribute('class') || '');
        return match && TONES.indexOf(match[1]) !== -1 ? match[1] : 'external';
      }
      function refreshNode(node) {
        var button = buttons[node.getAttribute('data-node-id')];
        if (!button) return;
        button.style.setProperty('--outline-tone', 'var(--' + tone(node) + '-stroke)');
        button.querySelector('strong').textContent = node.getAttribute('data-node-label');
        var detail = button.querySelector('small');
        var sublabel = node.getAttribute('data-node-sublabel');
        if (sublabel) {
          if (!detail) detail = button.appendChild(document.createElement('small'));
          detail.textContent = sublabel;
        } else if (detail) detail.remove();
        var heading = button.closest('.node-outline-group')?.querySelector('.node-outline-heading > span');
        if (heading) heading.textContent = (node.getAttribute('data-node-context') || '').split(' \u203a ')[0];
      }
      function preview(id) {
        if (Archify.intentTrace && typeof Archify.intentTrace.show === 'function') Archify.intentTrace.show(id);
      }
      function clearPreview() {
        if (Archify.intentTrace && typeof Archify.intentTrace.clear === 'function') Archify.intentTrace.clear({ announce: false });
      }
      function select(id) {
        clearPreview();
        var finder = Archify.finder;
        if (finder && typeof finder.select === 'function') {
          if (finder.select(id)) return;
          var routeMode = Archify.routeProbe && typeof Archify.routeProbe.active === 'function' ? Archify.routeProbe.active() : 'idle';
          // Only an active endpoint picker owns a refused selection.
          if (routeMode === 'source' || routeMode === 'target') return;
        }
        if (Archify.focus && typeof Archify.focus.set === 'function') Archify.focus.set(id, { toggle: false });
      }

      var groups = [];
      var byContext = Object.create(null);
      nodes.forEach(function (node) {
        // Group by the outermost context (lane or stage); deeper segments
        // such as workflow groups and columns would split the index into
        // one-node sections.
        var context = (node.getAttribute('data-node-context') || '').split(' \u203a ')[0];
        if (!byContext[context]) {
          byContext[context] = { label: context, nodes: [] };
          groups.push(byContext[context]);
        }
        byContext[context].nodes.push(node);
      });

      groups.forEach(function (group) {
        var section = document.createElement('li');
        section.className = 'node-outline-group';
        if (groups.length > 1 && group.label) {
          var heading = document.createElement('span');
          heading.className = 'node-outline-heading';
          var headingLabel = document.createElement('span');
          headingLabel.textContent = group.label;
          var headingCount = document.createElement('small');
          headingCount.textContent = String(group.nodes.length);
          heading.appendChild(headingLabel);
          heading.appendChild(headingCount);
          section.appendChild(heading);
        }
        var items = document.createElement('ul');
        group.nodes.forEach(function (node) {
          var id = node.getAttribute('data-node-id');
          var item = document.createElement('li');
          var button = document.createElement('button');
          button.type = 'button';
          button.className = 'node-outline-item';
          button.setAttribute('data-outline-node', id);
          var dot = document.createElement('span');
          dot.className = 'node-outline-dot';
          dot.setAttribute('aria-hidden', 'true');
          button.appendChild(dot);
          button.appendChild(document.createElement('strong'));
          button.addEventListener('pointerenter', function () { preview(id); });
          button.addEventListener('focus', function () { preview(id); });
          button.addEventListener('pointerleave', clearPreview);
          button.addEventListener('blur', clearPreview);
          button.addEventListener('click', function () { select(id); });
          buttons[id] = button;
          refreshNode(node);
          item.appendChild(button);
          items.appendChild(item);
        });
        section.appendChild(items);
        list.appendChild(section);
      });

      var previewing = null;
      function syncCurrent() {
        nodes.forEach(function (node) {
          var button = buttons[node.getAttribute('data-node-id')];
          if (!button) return;
          if (node.getAttribute('aria-pressed') === 'true') button.setAttribute('aria-current', 'true');
          else button.removeAttribute('aria-current');
        });
        // Mirror a diagram-side hover so the index answers "where is this?".
        var active = buttons[svg.getAttribute('data-intent-trace-active') || ''] || null;
        if (active === previewing) return;
        if (previewing) previewing.removeAttribute('data-previewing');
        previewing = active;
        if (!active) return;
        active.setAttribute('data-previewing', '');
        if (!active.matches(':hover') && panel.offsetParent) {
          var box = list.getBoundingClientRect();
          var item = active.getBoundingClientRect();
          if (item.top < box.top || item.bottom > box.bottom - 24) {
            list.scrollTop += item.top - box.top - box.height / 2 + item.height / 2;
          }
        }
      }
      if (typeof MutationObserver === 'function') {
        new MutationObserver(syncCurrent).observe(svg, { attributes: true, subtree: true, attributeFilter: ['aria-pressed', 'data-intent-trace-active'] });
      }
      if (count) count.textContent = String(nodes.length);
      panel.hidden = nodes.length < 2;
      syncCurrent();
      if (Archify.readerLayout && typeof Archify.readerLayout.schedule === 'function') Archify.readerLayout.schedule();

      return { count: nodes.length, select: select, refreshNode: refreshNode };
    })();



    /* ============================================================
       Route Probe — shortest directed path over compiled semantics.
       The graph is read from renderer-owned stable IDs and relationship
       endpoints. BFS order follows authored DOM edge order, so equal-length
       choices are deterministic without adding weights or a graph runtime.
       ============================================================ */
    Archify.routeProbe = (function () {
      var html = document.documentElement;
      var container = document.querySelector('.diagram-container');
      var svg = container.querySelector(':scope > svg');
      var trigger = document.getElementById('btn-route-probe');
      var panel = document.getElementById('route-probe');
      var title = document.getElementById('route-probe-title');
      var path = document.getElementById('route-probe-path');
      var status = document.getElementById('route-probe-status');
      var findBtn = document.getElementById('route-probe-find');
      var copyBtn = document.getElementById('route-probe-copy');
      var clearBtn = document.getElementById('route-probe-clear');
      var journeyControls = document.getElementById('route-journey-controls');
      var journeyPrevBtn = document.getElementById('route-journey-prev');
      var journeyPlayBtn = document.getElementById('route-journey-play');
      var journeyPlayIcon = document.getElementById('route-journey-play-icon');
      var journeyPlayLabel = document.getElementById('route-journey-play-label');
      var journeyNextBtn = document.getElementById('route-journey-next');
      var journeyOverviewBtn = document.getElementById('route-journey-overview');
      var namespace = 'http://www.w3.org/2000/svg';
      var mode = 'idle';
      var startId = null;
      var endId = null;
      var activeNodeIds = [];
      var activeEdges = [];
      var journeyIndex = -1;
      var journeyPlaying = false;
      var journeyComplete = false;
      var journeyGeneration = 0;
      var journeyTimer = null;
      var journeyStartedAt = 0;
      var journeyElapsedMs = 0;
      var journeyOwnerToken = 0;
      var JOURNEY_DWELL_MS = 1100;

      function nodes() {
        return Array.prototype.slice.call(svg.querySelectorAll('[data-node-id]'));
      }
      function edges() {
        return Array.prototype.slice.call(svg.querySelectorAll('[data-edge-from][data-edge-to]'));
      }
      // One relationship renders as several fragments that share one
      // data-edge-key: its path plus its label group (and any other element
      // the renderer emits for the same relationship). Route state belongs to
      // the relationship, so it must reach every fragment, not just the one
      // fragment shortestDirectedPath happens to return first.
      function edgeFragments(edge) {
        var key = edge.getAttribute('data-edge-key');
        if (!key) return [edge];
        return edges().filter(function (fragment) {
          return fragment.getAttribute('data-edge-key') === key;
        });
      }
      function nodesById() {
        var out = Object.create(null);
        nodes().forEach(function (node) { out[node.getAttribute('data-node-id')] = node; });
        return out;
      }
      function nodeLabel(node, fallback) {
        return node.getAttribute('data-node-label') ||
          (node.getAttribute('aria-label') || fallback).replace(/^Focus\s+/, '').split(',')[0];
      }
      function exportSnapshot() {
        if (mode !== 'result' || activeNodeIds.length < 2 || activeEdges.length !== activeNodeIds.length - 1) return null;
        var allNodes = nodes();
        var byId = nodesById();
        var seenNodeIds = Object.create(null);
        var seenEdgeKeys = Object.create(null);
        if (startId !== activeNodeIds[0] || endId !== activeNodeIds[activeNodeIds.length - 1] ||
            activeNodeIds.some(function (id) {
              if (seenNodeIds[id] || allNodes.filter(function (node) {
                return node.getAttribute('data-node-id') === id;
              }).length !== 1) return true;
              seenNodeIds[id] = true;
              return !byId[id];
            }) ||
            activeEdges.some(function (edge, index) {
              if (!edge || !svg.contains(edge)) return true;
              var edgeKey = edge.getAttribute('data-edge-key');
              var edgeId = edge.getAttribute('data-edge-id') || '';
              if (!edgeKey || seenEdgeKeys[edgeKey]) return true;
              seenEdgeKeys[edgeKey] = true;
              var fragments = Array.prototype.slice.call(svg.querySelectorAll('[data-edge-key]')).filter(function (candidate) {
                return candidate.getAttribute('data-edge-key') === edgeKey;
              });
              var drawableFragments = fragments.filter(hasDrawableGeometry);
              return !fragments.length || !fragments.every(function (fragment) {
                return fragment.getAttribute('data-edge-from') === activeNodeIds[index] &&
                  fragment.getAttribute('data-edge-to') === activeNodeIds[index + 1] &&
                  (fragment.getAttribute('data-edge-id') || '') === edgeId;
              }) || drawableFragments.length !== 1 || drawableFragments[0] !== edge ||
                edge.getAttribute('data-edge-from') !== activeNodeIds[index] ||
                edge.getAttribute('data-edge-to') !== activeNodeIds[index + 1];
            })) return null;
        return {
          source: { id: startId, label: nodeLabel(byId[startId], startId) },
          target: { id: endId, label: nodeLabel(byId[endId], endId) },
          nodeIds: activeNodeIds.slice(),
          hops: activeEdges.length,
          edges: activeEdges.map(function (edge) {
            return {
              key: edge.getAttribute('data-edge-key'),
              id: edge.getAttribute('data-edge-id') || '',
              from: edge.getAttribute('data-edge-from'),
              to: edge.getAttribute('data-edge-to'),
              label: edge.getAttribute('data-edge-label') || ''
            };
          })
        };
      }
      function edgeShapes(edge) {
        if (/^(path|line|polyline)$/i.test(edge.tagName)) return [edge];
        return Array.prototype.slice.call(edge.querySelectorAll('path:not([data-ambient-flow-overlay]), line, polyline'));
      }
      function removeOverlay() {
        Array.prototype.forEach.call(svg.querySelectorAll('[data-route-probe-overlay]'), function (overlay) {
          overlay.remove();
        });
      }
      function removeJourneyPulse(options) {
        options = options || {};
        Array.prototype.forEach.call(svg.querySelectorAll('[data-route-journey-overlay]'), function (overlay) {
          overlay.remove();
        });
        if (journeyOwnerToken && options.release !== false && Archify.motionGovernor) {
          var token = journeyOwnerToken;
          journeyOwnerToken = 0;
          Archify.motionGovernor.release(token);
        }
      }
      function stopJourneyTimer(options) {
        options = options || {};
        journeyGeneration += 1;
        if (journeyTimer) {
          if (options.preserveElapsed === true && journeyStartedAt) {
            journeyElapsedMs = Math.min(JOURNEY_DWELL_MS, journeyElapsedMs + Math.max(0, Date.now() - journeyStartedAt));
          }
          window.clearTimeout(journeyTimer);
        }
        journeyTimer = null;
        journeyStartedAt = 0;
        if (options.preserveElapsed !== true) journeyElapsedMs = 0;
      }
      function clearJourneyPresentation(options) {
        options = options || {};
        removeJourneyPulse();
        svg.removeAttribute('data-route-journey');
        panel.removeAttribute('data-route-journey');
        nodes().forEach(function (node) {
          node.removeAttribute('data-route-journey-state');
          node.removeAttribute('data-route-journey-current');
        });
        edges().forEach(function (edge) {
          edge.removeAttribute('data-route-journey-state');
          edge.removeAttribute('data-route-journey-current');
        });
        Array.prototype.forEach.call(path.querySelectorAll('[data-route-journey-index]'), function (button, index) {
          button.removeAttribute('data-route-journey-state');
          button.removeAttribute('aria-current');
          button.setAttribute('tabindex', index === 0 ? '0' : '-1');
        });
        if (options.keepControls !== true) journeyControls.hidden = true;
        journeyControls.setAttribute('data-playing', 'false');
      }
      function resetJourneyState() {
        stopJourneyTimer();
        journeyPlaying = false;
        journeyComplete = false;
        journeyIndex = -1;
        clearJourneyPresentation();
      }
      function cleanSvgState() {
        resetJourneyState();
        svg.removeAttribute('data-route-picking');
        svg.removeAttribute('data-route-active');
        removeOverlay();
        nodes().forEach(function (node) {
          node.removeAttribute('data-route-match');
          node.removeAttribute('data-route-start');
          node.removeAttribute('data-route-end');
          node.removeAttribute('data-route-step');
          node.removeAttribute('data-route-candidate');
          node.style.removeProperty('--route-step');
        });
        edges().forEach(function (edge) {
          edge.removeAttribute('data-route-match');
          edge.removeAttribute('data-route-step');
          edge.style.removeProperty('--route-step');
        });
        panel.removeAttribute('data-route-dock');
      }
      function replaceRouteHash(value) {
        try {
          history.replaceState(null, '', location.pathname + location.search + (value ? '#route=' + value : ''));
        } catch (_) {}
      }
      function renderPlaceholder(copy) {
        path.textContent = '';
        var placeholder = document.createElement('span');
        placeholder.className = 'route-probe-placeholder';
        placeholder.textContent = copy;
        path.appendChild(placeholder);
      }
      function renderPath(ids, options) {
        options = options || {};
        var byId = nodesById();
        path.textContent = '';
        ids.forEach(function (id, index) {
          if (index) {
            var arrow = document.createElement('span');
            arrow.className = 'route-probe-arrow';
            arrow.setAttribute('aria-hidden', 'true');
            arrow.textContent = '\u2192';
            path.appendChild(arrow);
          }
          var item = document.createElement(options.interactive === true ? 'button' : 'span');
          if (options.interactive === true) {
            item.type = 'button';
            item.setAttribute('data-route-journey-index', String(index));
            item.setAttribute('data-route-node-id', id);
            item.setAttribute('tabindex', index === 0 ? '0' : '-1');
            item.setAttribute('aria-label', viewerText('viewer.route.position', {
              index: index + 1,
              total: ids.length,
              label: nodeLabel(byId[id], id)
            }));
          }
          item.className = 'route-probe-node';
          item.textContent = nodeLabel(byId[id], id);
          item.title = nodeLabel(byId[id], id) + ' · ' + id;
          if (index === 0) item.setAttribute('data-endpoint', 'start');
          if (index === ids.length - 1 && ids.length > 1) item.setAttribute('data-endpoint', 'end');
          path.appendChild(item);
        });
      }
      function setTrigger(active) {
        trigger.setAttribute('aria-pressed', active ? 'true' : 'false');
        trigger.setAttribute('aria-label', viewerText(active ? 'viewer.route.trigger.clear' : 'viewer.guide.route.aria'));
      }
      function clear(options) {
        options = options || {};
        var wasActive = mode !== 'idle';
        if (Archify.finder && Archify.finder.isOpen() && typeof Archify.finder.context === 'function' && Archify.finder.context().indexOf('route-') === 0) {
          Archify.finder.close({ restoreFocus: false });
        }
        mode = 'idle';
        startId = null;
        endId = null;
        activeNodeIds = [];
        activeEdges = [];
        cleanSvgState();
        panel.hidden = true;
        panel.setAttribute('data-state', 'idle');
        panel.removeAttribute('data-finder-open');
        title.textContent = viewerText('viewer.route.start');
        renderPlaceholder(viewerText('viewer.route.pickTwo'));
        status.textContent = viewerText('viewer.route.instructions');
        findBtn.hidden = true;
        findBtn.textContent = viewerText('viewer.route.start.find');
        findBtn.setAttribute('aria-label', viewerText('viewer.route.start.find.aria'));
        copyBtn.hidden = true;
        copyBtn.textContent = viewerText('viewer.route.copy');
        if (Archify.exportMenu && typeof Archify.exportMenu.syncRouteShare === 'function') Archify.exportMenu.syncRouteShare();
        setTrigger(false);
        if (wasActive && options.preserveView !== true && Archify.view && typeof Archify.view.reset === 'function') {
          Archify.view.reset({ automatic: true });
        }
        if (options.updateUrl !== false) replaceRouteHash('');
        if (options.restoreFocus === true) trigger.focus();
      }
      function outgoingByNode() {
        var byId = nodesById();
        var outgoing = Object.create(null);
        edges().forEach(function (edge) {
          var from = edge.getAttribute('data-edge-from');
          var to = edge.getAttribute('data-edge-to');
          if (!byId[from] || !byId[to] || from === to) return;
          if (!outgoing[from]) outgoing[from] = [];
          outgoing[from].push({ edge: edge, to: to });
        });
        return outgoing;
      }
      function reachableFrom(source) {
        var outgoing = outgoingByNode();
        var reached = Object.create(null);
        var queue = [source];
        reached[source] = true;
        for (var cursor = 0; cursor < queue.length; cursor += 1) {
          var links = outgoing[queue[cursor]] || [];
          links.forEach(function (link) {
            if (reached[link.to]) return;
            reached[link.to] = true;
            queue.push(link.to);
          });
        }
        return reached;
      }
      function hopDistancesFrom(source) {
        var outgoing = outgoingByNode();
        var distances = Object.create(null);
        var queue = [source];
        distances[source] = 0;
        for (var cursor = 0; cursor < queue.length; cursor += 1) {
          var links = outgoing[queue[cursor]] || [];
          links.forEach(function (link) {
            if (Object.prototype.hasOwnProperty.call(distances, link.to)) return;
            distances[link.to] = distances[queue[cursor]] + 1;
            queue.push(link.to);
          });
        }
        return distances;
      }
      function shortestDirectedPath(source, target) {
        if (source === target) return null;
        var outgoing = outgoingByNode();
        var previous = Object.create(null);
        var queue = [source];
        previous[source] = null;
        for (var cursor = 0; cursor < queue.length && !Object.prototype.hasOwnProperty.call(previous, target); cursor += 1) {
          var links = outgoing[queue[cursor]] || [];
          links.some(function (link) {
            if (Object.prototype.hasOwnProperty.call(previous, link.to)) return false;
            previous[link.to] = { from: queue[cursor], edge: link.edge };
            queue.push(link.to);
            return link.to === target;
          });
        }
        if (!Object.prototype.hasOwnProperty.call(previous, target)) return null;
        var nodeIds = [target];
        var routeEdges = [];
        var current = target;
        while (current !== source) {
          var step = previous[current];
          if (!step) return null;
          routeEdges.unshift(step.edge);
          nodeIds.unshift(step.from);
          current = step.from;
        }
        return { nodes: nodeIds, edges: routeEdges };
      }
      function traceGeometry(shape, step) {
        var clone = shape.cloneNode(false);
        if (shape.getAttribute('data-motion-path')) clone.setAttribute('d', shape.getAttribute('data-motion-path'));
        clone.removeAttribute('data-motion-path');
        clone.removeAttribute('id');
        clone.removeAttribute('class');
        clone.removeAttribute('style');
        clone.removeAttribute('marker-start');
        clone.removeAttribute('marker-mid');
        clone.removeAttribute('marker-end');
        clone.removeAttribute('role');
        clone.removeAttribute('aria-label');
        clone.removeAttribute('aria-labelledby');
        clone.removeAttribute('data-animate');
        clone.removeAttribute('data-edge-from');
        clone.removeAttribute('data-edge-to');
        clone.removeAttribute('data-edge-key');
        clone.removeAttribute('data-edge-id');
        clone.removeAttribute('data-edge-label');
        clone.removeAttribute('data-route-match');
        clone.removeAttribute('data-route-step');
        clone.setAttribute('class', 'route-probe-flow');
        clone.setAttribute('pathLength', '1');
        clone.style.setProperty('--route-step', String(step));
        return clone;
      }
      function renderOverlay(routeEdges) {
        removeOverlay();
        if (!routeEdges.length) return;
        var overlay = document.createElementNS(namespace, 'g');
        overlay.setAttribute('class', 'route-probe-overlay');
        overlay.setAttribute('data-route-probe-overlay', '');
        overlay.setAttribute('aria-hidden', 'true');
        routeEdges.forEach(function (edge, step) {
          var wrapper = document.createElementNS(namespace, 'g');
          if (edge.hasAttribute('transform')) wrapper.setAttribute('transform', edge.getAttribute('transform'));
          edgeShapes(edge).forEach(function (shape) { wrapper.appendChild(traceGeometry(shape, step)); });
          if (wrapper.childNodes.length) overlay.appendChild(wrapper);
        });
        var firstNode = svg.querySelector('[data-node-id]');
        if (firstNode) svg.insertBefore(overlay, firstNode);
        else svg.appendChild(overlay);
      }
      function journeyButtons() {
        return Array.prototype.slice.call(path.querySelectorAll('[data-route-journey-index]'));
      }
      function journeyMotionAllowed() {
        return html.getAttribute('data-embed') !== 'true' &&
          !document.hidden &&
          Archify.motionGovernor &&
          Archify.motionGovernor.capable === true &&
          !Archify.motionGovernor.isPaused();
      }
      function routeOverviewStatus() {
        return viewerText('viewer.route.overview.status', {
          nodes: viewerCount('viewer.route.overview.node', activeNodeIds.length),
          hops: viewerCount('viewer.route.overview.hop', activeEdges.length)
        });
      }
      function centerJourneyButton(button) {
        if (!button) return;
        var target = button.offsetLeft - Math.max(0, (path.clientWidth - button.offsetWidth) / 2);
        path.scrollLeft = Math.max(0, target);
      }
      function focusJourneyButton(index) {
        var buttons = journeyButtons();
        if (!buttons.length) return false;
        var next = Math.max(0, Math.min(buttons.length - 1, index));
        buttons.forEach(function (button, buttonIndex) {
          button.setAttribute('tabindex', buttonIndex === next ? '0' : '-1');
        });
        try { buttons[next].focus({ preventScroll: true }); } catch (_) { buttons[next].focus(); }
        centerJourneyButton(buttons[next]);
        return true;
      }
      function renderJourneyControls() {
        var hasRoute = mode === 'result' && activeNodeIds.length > 1;
        var canPlay = hasRoute && journeyMotionAllowed();
        journeyControls.hidden = !hasRoute;
        journeyControls.setAttribute('data-playing', journeyPlaying ? 'true' : 'false');
        journeyPrevBtn.disabled = !hasRoute || journeyIndex <= 0;
        journeyNextBtn.disabled = !hasRoute || journeyIndex >= activeNodeIds.length - 1;
        journeyOverviewBtn.disabled = !hasRoute || journeyIndex < 0;
        journeyPlayBtn.disabled = !canPlay;
        journeyPlayBtn.setAttribute('aria-pressed', journeyPlaying ? 'true' : 'false');
        if (journeyPlaying) {
          journeyPlayIcon.textContent = '\u275a\u275a';
          journeyPlayLabel.textContent = viewerText('viewer.route.pause.label');
          journeyPlayBtn.setAttribute('aria-label', viewerText('viewer.route.pause'));
          journeyPlayBtn.title = viewerText('viewer.route.pause');
        } else if (journeyComplete || journeyIndex === activeNodeIds.length - 1) {
          journeyPlayIcon.textContent = '\u21bb';
          journeyPlayLabel.textContent = viewerText('viewer.route.replay.label');
          journeyPlayBtn.setAttribute('aria-label', viewerText('viewer.route.replay'));
          journeyPlayBtn.title = viewerText(canPlay ? 'viewer.route.replay' : 'viewer.route.motionRequired');
        } else {
          journeyPlayIcon.textContent = '\u25b6';
          journeyPlayLabel.textContent = viewerText('viewer.route.journey');
          journeyPlayBtn.setAttribute('aria-label', viewerText('viewer.route.play'));
          journeyPlayBtn.title = viewerText(canPlay ? 'viewer.route.play' : 'viewer.route.motionRequired');
        }
      }
      function journeyGeometry(shape) {
        var clone = shape.cloneNode(false);
        if (shape.getAttribute('data-motion-path')) clone.setAttribute('d', shape.getAttribute('data-motion-path'));
        clone.removeAttribute('data-motion-path');
        clone.removeAttribute('id');
        clone.removeAttribute('class');
        clone.removeAttribute('style');
        clone.removeAttribute('marker-start');
        clone.removeAttribute('marker-mid');
        clone.removeAttribute('marker-end');
        clone.removeAttribute('role');
        clone.removeAttribute('aria-label');
        clone.removeAttribute('aria-labelledby');
        clone.removeAttribute('data-animate');
        clone.removeAttribute('data-edge-from');
        clone.removeAttribute('data-edge-to');
        clone.removeAttribute('data-edge-key');
        clone.removeAttribute('data-edge-id');
        clone.removeAttribute('data-edge-label');
        clone.removeAttribute('data-route-match');
        clone.removeAttribute('data-route-step');
        clone.removeAttribute('data-route-journey-state');
        clone.removeAttribute('data-route-journey-current');
        clone.setAttribute('class', 'route-journey-flow');
        clone.setAttribute('pathLength', '1');
        return clone;
      }
      function renderJourneyPulse(edge) {
        removeJourneyPulse();
        if (!edge || !journeyMotionAllowed()) return false;
        var overlay = document.createElementNS(namespace, 'g');
        overlay.setAttribute('class', 'route-journey-overlay');
        overlay.setAttribute('data-route-journey-overlay', '');
        overlay.setAttribute('aria-hidden', 'true');
        var wrapper = document.createElementNS(namespace, 'g');
        if (edge.hasAttribute('transform')) wrapper.setAttribute('transform', edge.getAttribute('transform'));
        edgeShapes(edge).forEach(function (shape) { wrapper.appendChild(journeyGeometry(shape)); });
        if (!wrapper.childNodes.length) return false;
        overlay.appendChild(wrapper);
        var firstNode = svg.querySelector('[data-node-id]');
        if (firstNode) svg.insertBefore(overlay, firstNode);
        else svg.appendChild(overlay);
        if (Archify.motionGovernor && Archify.motionGovernor.capable) {
          var token = 0;
          token = Archify.motionGovernor.claim('route', function () {
            if (journeyOwnerToken === token) journeyOwnerToken = 0;
            removeJourneyPulse({ release: false });
          });
          journeyOwnerToken = token;
        }
        overlay.addEventListener('animationend', function () {
          if (overlay.isConnected) removeJourneyPulse();
        }, { once: true });
        window.setTimeout(function () {
          if (overlay.isConnected) removeJourneyPulse();
        }, 860);
        return true;
      }
      function applyJourneyState(index, options) {
        options = options || {};
        if (mode !== 'result' || !activeNodeIds.length) return false;
        var byId = nodesById();
        journeyIndex = Math.max(0, Math.min(activeNodeIds.length - 1, index));
        removeJourneyPulse();
        svg.setAttribute('data-route-journey', (journeyIndex + 1) + '/' + activeNodeIds.length);
        panel.setAttribute('data-route-journey', String(journeyIndex));
        activeNodeIds.forEach(function (id, step) {
          var node = byId[id];
          if (!node) return;
          var state = step < journeyIndex ? 'past' : (step === journeyIndex ? 'current' : 'future');
          node.setAttribute('data-route-journey-state', state);
          if (step === journeyIndex) node.setAttribute('data-route-journey-current', '');
          else node.removeAttribute('data-route-journey-current');
        });
        activeEdges.forEach(function (edge, step) {
          var destination = step + 1;
          var state = destination < journeyIndex ? 'past' : (destination === journeyIndex ? 'current' : 'future');
          // Journey dimming keys off data-route-journey-state, so every
          // fragment of the hop dims and glows with its path; otherwise a
          // label would stay at full opacity while its path dims.
          edgeFragments(edge).forEach(function (fragment) {
            fragment.setAttribute('data-route-journey-state', state);
            if (destination === journeyIndex) fragment.setAttribute('data-route-journey-current', '');
            else fragment.removeAttribute('data-route-journey-current');
          });
        });
        var buttons = journeyButtons();
        buttons.forEach(function (button, step) {
          var state = step < journeyIndex ? 'past' : (step === journeyIndex ? 'current' : 'future');
          button.setAttribute('data-route-journey-state', state);
          button.setAttribute('tabindex', step === journeyIndex ? '0' : '-1');
          if (step === journeyIndex) button.setAttribute('aria-current', 'step');
          else button.removeAttribute('aria-current');
        });
        if (options.center !== false) centerJourneyButton(buttons[journeyIndex]);
        var phase = viewerText(journeyPlaying
          ? 'viewer.route.phase.playing'
          : journeyComplete
            ? 'viewer.route.phase.complete'
            : 'viewer.route.phase.inspecting');
        status.textContent = viewerText('viewer.route.step', {
          index: journeyIndex + 1,
          total: activeNodeIds.length,
          phase: phase,
          label: nodeLabel(byId[activeNodeIds[journeyIndex]], activeNodeIds[journeyIndex])
        });
        if (options.pulse === true && journeyIndex > 0) renderJourneyPulse(activeEdges[journeyIndex - 1]);
        if (options.reveal !== false && Archify.view && typeof Archify.view.reveal === 'function') {
          Archify.view.reveal(activeNodeIds.slice(Math.max(0, journeyIndex - 1), Math.min(activeNodeIds.length, journeyIndex + 2)), {
            includeNeighbors: false,
            reason: 'route-journey',
            maxScale: 1.65,
            padding: 64,
            duration: 360,
            instant: !journeyMotionAllowed()
          });
        }
        renderJourneyControls();
        requestDocking();
        return true;
      }
      function pauseJourney(options) {
        options = options || {};
        if (!journeyPlaying && options.complete !== true) {
          renderJourneyControls();
          return false;
        }
        stopJourneyTimer({ preserveElapsed: options.complete !== true && options.preserveElapsed !== false });
        journeyPlaying = false;
        journeyComplete = options.complete === true;
        if (journeyComplete) journeyElapsedMs = 0;
        removeJourneyPulse();
        if (journeyIndex >= 0) applyJourneyState(journeyIndex, { center: false, pulse: false, reveal: false });
        else renderJourneyControls();
        return true;
      }
      function selectJourneyIndex(index) {
        if (mode !== 'result') return false;
        stopJourneyTimer();
        journeyPlaying = false;
        journeyComplete = false;
        return applyJourneyState(index, { pulse: true, reveal: true });
      }
      function showJourneyOverview(options) {
        options = options || {};
        if (mode !== 'result') return false;
        stopJourneyTimer();
        journeyPlaying = false;
        journeyComplete = false;
        journeyIndex = -1;
        clearJourneyPresentation({ keepControls: true });
        status.textContent = routeOverviewStatus();
        renderJourneyControls();
        if (options.reveal !== false && Archify.view && typeof Archify.view.reveal === 'function') {
          Archify.view.reveal(activeNodeIds, { includeNeighbors: false, reason: 'route', instant: !journeyMotionAllowed() });
        }
        requestDocking();
        return true;
      }
      function scheduleJourney() {
        if (!journeyPlaying || !journeyMotionAllowed()) {
          pauseJourney({ preserveElapsed: true });
          return false;
        }
        var generation = ++journeyGeneration;
        var remaining = Math.max(0, JOURNEY_DWELL_MS - journeyElapsedMs);
        journeyStartedAt = Date.now();
        journeyTimer = window.setTimeout(function () {
          if (generation !== journeyGeneration || !journeyPlaying) return;
          journeyTimer = null;
          journeyStartedAt = 0;
          journeyElapsedMs = 0;
          if (journeyIndex >= activeNodeIds.length - 1) {
            pauseJourney({ complete: true, preserveElapsed: false });
            return;
          }
          applyJourneyState(journeyIndex + 1, { pulse: true, reveal: true });
          // Camera and motion-owner handoff are allowed to synchronously
          // settle the previous step. The new step always starts with a fresh
          // dwell; never carry cleanup time into the next scheduler lease.
          journeyElapsedMs = 0;
          journeyStartedAt = 0;
          scheduleJourney();
        }, remaining);
        return true;
      }
      function playJourney() {
        if (mode !== 'result' || activeNodeIds.length < 2 || !journeyMotionAllowed()) {
          renderJourneyControls();
          return false;
        }
        if (journeyPlaying) return true;
        if (journeyComplete || journeyIndex >= activeNodeIds.length - 1) {
          journeyIndex = -1;
          journeyElapsedMs = 0;
          journeyComplete = false;
        }
        journeyPlaying = true;
        if (journeyIndex < 0) applyJourneyState(0, { pulse: false, reveal: true });
        else applyJourneyState(journeyIndex, { center: false, pulse: false, reveal: false });
        scheduleJourney();
        return true;
      }
      function toggleJourney() {
        return journeyPlaying ? pauseJourney({ preserveElapsed: true }) : playJourney();
      }
      function previousJourney() {
        return selectJourneyIndex(Math.max(0, journeyIndex < 0 ? 0 : journeyIndex - 1));
      }
      function nextJourney() {
        return selectJourneyIndex(Math.min(activeNodeIds.length - 1, journeyIndex + 1));
      }
      function overlapArea(a, b) {
        var width = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
        var height = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
        return width * height;
      }
      function updateDocking() {
        if (panel.hidden) {
          panel.removeAttribute('data-route-dock');
          return;
        }
        var containerRect = container.getBoundingClientRect();
        var width = panel.offsetWidth;
        var height = panel.offsetHeight;
        if (!width || !height) return;
        var currentRect = panel.getBoundingClientRect();
        var left = currentRect.left;
        var topCandidate = {
          left: left,
          right: left + width,
          top: containerRect.top + 8,
          bottom: containerRect.top + 8 + height
        };
        var nav = container.querySelector('.diagram-nav');
        var navRect = nav ? nav.getBoundingClientRect() : null;
        var bottom = navRect ? navRect.top - 9 : containerRect.bottom - 8;
        var bottomCandidate = {
          left: left,
          right: left + width,
          top: bottom - height,
          bottom: bottom
        };
        var byId = nodesById();
        var relevant = activeNodeIds.length ? activeNodeIds : (startId ? [startId] : []);
        var blockers = relevant.map(function (id) { return byId[id]; }).filter(Boolean).map(function (node) {
          return node.getBoundingClientRect();
        });
        function score(candidate) {
          var value = blockers.reduce(function (sum, rect) { return sum + overlapArea(candidate, rect); }, 0);
          if (navRect) value += overlapArea(candidate, navRect) * 4;
          if (candidate.top < containerRect.top || candidate.bottom > containerRect.bottom) value += 1000000;
          return value;
        }
        if (score(topCandidate) <= score(bottomCandidate)) panel.setAttribute('data-route-dock', 'top');
        else panel.setAttribute('data-route-dock', 'bottom');
      }
      function requestDocking() {
        requestAnimationFrame(updateDocking);
        window.setTimeout(updateDocking, 120);
        window.setTimeout(updateDocking, 560);
      }
      function chooseStart(id) {
        var byId = nodesById();
        if (!byId[id]) return false;
        cleanSvgState();
        startId = id;
        endId = null;
        mode = 'target';
        var reached = reachableFrom(id);
        byId[id].setAttribute('data-route-start', '');
        byId[id].setAttribute('data-route-match', '');
        Object.keys(reached).forEach(function (candidateId) {
          if (candidateId !== id && byId[candidateId]) byId[candidateId].setAttribute('data-route-candidate', '');
        });
        svg.setAttribute('data-route-picking', 'target');
        panel.setAttribute('data-state', 'target');
        title.textContent = viewerText('viewer.route.destination', { label: nodeLabel(byId[id], id) });
        renderPath([id]);
        var count = Math.max(0, Object.keys(reached).length - 1);
        status.textContent = count
          ? viewerCount('viewer.route.destination.count', count)
          : viewerText('viewer.route.noOutgoing');
        findBtn.hidden = false;
        findBtn.textContent = viewerText('viewer.route.destination.find');
        findBtn.setAttribute('aria-label', viewerText('viewer.route.destination.find.aria'));
        requestDocking();
        return true;
      }
      function showResult(result, options) {
        options = options || {};
        var byId = nodesById();
        cleanSvgState();
        mode = 'result';
        startId = result.nodes[0];
        endId = result.nodes[result.nodes.length - 1];
        activeNodeIds = result.nodes.slice();
        activeEdges = result.edges.slice();
        result.nodes.forEach(function (id, step) {
          var node = byId[id];
          if (!node) return;
          node.setAttribute('data-route-match', '');
          node.setAttribute('data-route-step', String(step));
          node.style.setProperty('--route-step', String(step));
          if (step === 0) node.setAttribute('data-route-start', '');
          if (step === result.nodes.length - 1) node.setAttribute('data-route-end', '');
        });
        result.edges.forEach(function (edge, step) {
          // Mark every fragment of the hop, not just the path element:
          // a traced route's own label groups must stay at full opacity
          // with their paths instead of being dimmed to 0.11 with the
          // non-route elements.
          edgeFragments(edge).forEach(function (fragment) {
            fragment.setAttribute('data-route-match', '');
            fragment.setAttribute('data-route-step', String(step));
            fragment.style.setProperty('--route-step', String(step));
          });
        });
        svg.setAttribute('data-route-active', startId + '~' + endId);
        renderOverlay(result.edges);
        renderPath(result.nodes, { interactive: true });
        panel.setAttribute('data-state', 'result');
        panel.hidden = false;
        title.textContent = viewerText('viewer.route.result.title', {
          source: nodeLabel(byId[startId], startId),
          target: nodeLabel(byId[endId], endId)
        });
        findBtn.hidden = true;
        copyBtn.hidden = false;
        setTrigger(true);
        if (Archify.exportMenu && typeof Archify.exportMenu.syncRouteShare === 'function') Archify.exportMenu.syncRouteShare();
        if (options.updateUrl !== false) {
          replaceRouteHash(encodeURIComponent(startId) + '~' + encodeURIComponent(endId));
        }
        showJourneyOverview({ reveal: false });
        if (Archify.view && typeof Archify.view.reveal === 'function') {
          Archify.view.reveal(result.nodes, { includeNeighbors: false, reason: 'route' });
        }
        return true;
      }
      function choose(id, options) {
        options = options || {};
        var byId = nodesById();
        if (!byId[id]) return false;
        if (mode === 'source') return chooseStart(id);
        if (mode !== 'target') return false;
        if (id === startId) {
          panel.setAttribute('data-state', 'error');
          title.textContent = viewerText('viewer.route.differentDestination');
          status.textContent = viewerText('viewer.route.distinct');
          return false;
        }
        var result = shortestDirectedPath(startId, id);
        if (!result) {
          panel.setAttribute('data-state', 'error');
          title.textContent = viewerText('viewer.route.unreachable', { label: nodeLabel(byId[id], id) });
          status.textContent = viewerText('viewer.route.unreachable.detail', {
            target: nodeLabel(byId[id], id),
            source: nodeLabel(byId[startId], startId)
          });
          return false;
        }
        return showResult(result, options);
      }
      function begin(options) {
        options = options || {};
        if (html.getAttribute('data-embed') === 'true') return false;
        if (Archify.semanticLens && typeof Archify.semanticLens.clearPreview === 'function') Archify.semanticLens.clearPreview();
        if (Archify.semanticLens && Archify.semanticLens.active()) {
          Archify.semanticLens.clear({ updateUrl: false, preserveView: true, closePanel: true });
        }
        var focused = options.source || (Archify.focus && typeof Archify.focus.active === 'function' ? Archify.focus.active() : null);
        if (Array.isArray(focused)) focused = null;
        clear({ updateUrl: false, preserveView: true, restoreFocus: false });
        if (Archify.intentTrace && typeof Archify.intentTrace.clear === 'function') Archify.intentTrace.clear({ announce: false });
        if (Archify.focus && typeof Archify.focus.clear === 'function') {
          Archify.focus.clear({ updateUrl: false, preserveView: true });
        }
        if (Archify.finder && Archify.finder.isOpen()) Archify.finder.close({ restoreFocus: false });
        if (Archify.radar && Archify.radar.isOpen()) Archify.radar.close({ restoreFocus: false });
        mode = 'source';
        panel.hidden = false;
        panel.setAttribute('data-state', 'source');
        svg.setAttribute('data-route-picking', 'source');
        title.textContent = viewerText('viewer.route.start');
        renderPlaceholder(viewerText('viewer.route.pickOne'));
        status.textContent = viewerText('viewer.route.start.instructions');
        findBtn.hidden = false;
        findBtn.textContent = viewerText('viewer.route.start.find');
        findBtn.setAttribute('aria-label', viewerText('viewer.route.start.find.aria'));
        copyBtn.hidden = true;
        setTrigger(true);
        if (focused && nodesById()[focused]) chooseStart(focused);
        if (options.focusNode === true && !focused) {
          var first = nodes()[0];
          if (first) {
            try { first.focus({ preventScroll: true }); } catch (_) { try { first.focus(); } catch (_) {} }
          }
        }
        return true;
      }
      function toggle(options) {
        if (mode !== 'idle') {
          clear({ restoreFocus: true });
          return false;
        }
        return begin(options);
      }
      function finderContext() {
        var byId = nodesById();
        if (mode === 'source') {
          var outgoing = outgoingByNode();
          var sourceIds = nodes().map(function (node) { return node.getAttribute('data-node-id'); }).filter(function (id) {
            return outgoing[id] && outgoing[id].length;
          });
          var sourceBadges = Object.create(null);
          sourceIds.forEach(function (id) { sourceBadges[id] = viewerText('viewer.route.finder.source.badge'); });
          return {
            kind: 'route-source',
            title: viewerText('viewer.route.finder.source.title'),
            placeholder: viewerText('viewer.route.finder.source.placeholder'),
            empty: viewerText('viewer.route.finder.source.empty'),
            resultsLabel: viewerText('viewer.route.finder.source.results'),
            availableNoun: viewerText('viewer.route.finder.source.noun'),
            allowedIds: sourceIds,
            badges: sourceBadges
          };
        }
        if (mode === 'target' && startId && byId[startId]) {
          var distances = hopDistancesFrom(startId);
          var targetIds = Object.keys(distances).filter(function (id) { return id !== startId && byId[id]; });
          var targetBadges = Object.create(null);
          targetIds.forEach(function (id) {
            targetBadges[id] = viewerCount('viewer.route.hop', distances[id]);
          });
          return {
            kind: 'route-target',
            title: viewerText('viewer.route.finder.target.title', { label: nodeLabel(byId[startId], startId) }),
            placeholder: viewerText('viewer.route.finder.target.placeholder'),
            empty: viewerText('viewer.route.finder.target.empty'),
            resultsLabel: viewerText('viewer.route.finder.target.results'),
            availableNoun: viewerText('viewer.route.finder.target.noun'),
            allowedIds: targetIds,
            badges: targetBadges
          };
        }
        return null;
      }
      function finderOpening() {
        panel.setAttribute('data-finder-open', 'true');
      }
      function finderClosed(options) {
        options = options || {};
        panel.removeAttribute('data-finder-open');
        requestDocking();
        if (options.restoreFocus === true && !findBtn.hidden) findBtn.focus();
      }
      function openFinder() {
        var context = finderContext();
        if (!context || !Archify.finder) return false;
        return Archify.finder.open({ context: context });
      }
      function copyLink() {
        if (mode !== 'result') return Promise.resolve(false);
        var value = readerLink('route=' + encodeURIComponent(startId) + '~' + encodeURIComponent(endId));
        return (value === null ? Promise.resolve(false) : copyReaderText(value)).then(function (copied) {
          copyBtn.textContent = viewerText(copied ? 'viewer.common.copied' : 'viewer.common.copyFailed');
          copyBtn.setAttribute('aria-label', viewerText(copied ? 'viewer.route.copy.success' : 'viewer.route.copy.failed'));
          window.setTimeout(function () {
            copyBtn.textContent = viewerText('viewer.route.copy');
            copyBtn.setAttribute('aria-label', viewerText('viewer.route.copy.aria'));
          }, 1600);
          return copied;
        });
      }
      function interceptSelection(event) {
        if (mode !== 'source' && mode !== 'target') return;
        if (container.getAttribute('data-just-panned') === 'true') return;
        var node = event.target.closest('[data-node-id]');
        if (!node) return;
        if (event.type === 'keydown' && event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        event.stopImmediatePropagation();
        choose(node.getAttribute('data-node-id'));
      }
      function syncFromHash() {
        try {
          var params = new URLSearchParams(location.hash.replace(/^#/, ''));
          var route = params.get('route');
          if (!route) {
            if (mode !== 'idle') clear({ updateUrl: false, restoreFocus: false });
            return;
          }
          var parts = route.split('~');
          if (parts.length !== 2) return;
          var byId = nodesById();
          if (!byId[parts[0]] || !byId[parts[1]]) return;
          begin({ source: parts[0], focusNode: false });
          choose(parts[1], { updateUrl: false });
        } catch (_) {}
      }
      function escapeRoute(options) {
        options = options || {};
        if (journeyPlaying) {
          pauseJourney({ preserveElapsed: true });
          if (options.restoreFocus === true) journeyPlayBtn.focus();
          return 'paused';
        }
        if (journeyIndex >= 0) {
          showJourneyOverview({ reveal: true });
          if (options.restoreFocus === true) journeyOverviewBtn.focus();
          return 'overview';
        }
        clear({ restoreFocus: options.restoreFocus === true });
        return 'cleared';
      }
      function syncJourneyMotion() {
        if (journeyPlaying && !journeyMotionAllowed()) pauseJourney({ preserveElapsed: true });
        renderJourneyControls();
        return journeyMotionAllowed();
      }

      trigger.addEventListener('click', function () { toggle({ focusNode: false }); });
      findBtn.addEventListener('click', openFinder);
      clearBtn.addEventListener('click', function () { clear({ restoreFocus: true }); });
      copyBtn.addEventListener('click', copyLink);
      journeyPrevBtn.addEventListener('click', previousJourney);
      journeyPlayBtn.addEventListener('click', toggleJourney);
      journeyNextBtn.addEventListener('click', nextJourney);
      journeyOverviewBtn.addEventListener('click', function () { showJourneyOverview({ reveal: true }); });
      path.addEventListener('click', function (event) {
        var button = event.target.closest('[data-route-journey-index]');
        if (!button) return;
        selectJourneyIndex(Number(button.getAttribute('data-route-journey-index')));
      });
      path.addEventListener('focusin', function (event) {
        if (journeyPlaying && event.target.closest('[data-route-journey-index]')) pauseJourney({ preserveElapsed: true });
      });
      path.addEventListener('keydown', function (event) {
        if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
        var button = event.target.closest('[data-route-journey-index]');
        if (!button) return;
        var index = Number(button.getAttribute('data-route-journey-index'));
        var next = null;
        if (event.key === 'ArrowRight') next = Math.min(activeNodeIds.length - 1, index + 1);
        else if (event.key === 'ArrowLeft') next = Math.max(0, index - 1);
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = activeNodeIds.length - 1;
        if (next !== null) {
          event.preventDefault();
          focusJourneyButton(next);
          return;
        }
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          selectJourneyIndex(index);
        }
      });
      svg.addEventListener('click', interceptSelection, true);
      svg.addEventListener('keydown', interceptSelection, true);
      container.addEventListener('scroll', updateDocking, { passive: true });
      window.addEventListener('resize', requestDocking);
      window.addEventListener('beforeprint', function () {
        if (journeyPlaying) pauseJourney({ preserveElapsed: true, reason: 'print' });
        else removeJourneyPulse();
      });
      window.addEventListener('hashchange', function () { requestAnimationFrame(syncFromHash); });
      syncFromHash();

      return {
        begin: begin,
        choose: choose,
        clear: clear,
        toggle: toggle,
        escape: escapeRoute,
        copyLink: copyLink,
        playJourney: playJourney,
        pauseJourney: pauseJourney,
        showOverview: showJourneyOverview,
        selectJourneyIndex: selectJourneyIndex,
        syncMotion: syncJourneyMotion,
        isJourneyPlaying: function () { return journeyPlaying; },
        finderContext: finderContext,
        finderOpening: finderOpening,
        finderClosed: finderClosed,
        openFinder: openFinder,
        exportSnapshot: exportSnapshot,
        active: function () { return mode === 'idle' ? null : mode; },
        result: function () {
          return mode === 'result'
            ? { source: startId, target: endId, nodes: activeNodeIds.slice(), hops: activeEdges.length, journey: journeyIndex, playing: journeyPlaying }
            : null;
        }
      };
    })();


    /* ============================================================
       Semantic Lens — a counted, viewer-only legend over data-node-kind.
       One selected kind reveals every authored relationship touching it.
       Two selected kinds compare only direct cross-kind relationships while
       preserving the full diagram as a dimmed spatial reference.
       ============================================================ */
    Archify.semanticLens = (function () {
      var html = document.documentElement;
      var container = document.querySelector('.diagram-container');
      var svg = container.querySelector(':scope > svg');
      var trigger = document.getElementById('btn-semantic-lens');
      var panel = document.getElementById('semantic-lens');
      var closeBtn = document.getElementById('semantic-lens-close');
      var kindsRoot = document.getElementById('semantic-lens-kinds');
      var status = document.getElementById('semantic-lens-status');
      var copyBtn = document.getElementById('semantic-lens-copy');
      var clearBtn = document.getElementById('semantic-lens-clear');
      var legendBridge = svg.querySelector('[data-legend-bridge]');
      var legendEntries = [];
      var hoveredLegendEntry = null;
      var focusedLegendEntry = null;
      var activeLegendPreview = null;
      var lensOpener = trigger;
      var selectedKinds = [];
      var namespace = 'http://www.w3.org/2000/svg';
      var finePointerQuery = window.matchMedia ? window.matchMedia('(hover: hover) and (pointer: fine)') : null;
      var MAX_LENS_FLOW_EDGES = 24;

      function nodesById() {
        var byId = Object.create(null);
        Array.prototype.forEach.call(svg.querySelectorAll('[data-node-id][data-node-kind]'), function (node) {
          var id = node.getAttribute('data-node-id');
          if (id && !byId[id]) byId[id] = node;
        });
        return byId;
      }
      function collectKinds() {
        var kinds = {};
        var byId = nodesById();
        Object.keys(byId).forEach(function (id) {
          var node = byId[id];
          var value = node.getAttribute('data-node-kind') || 'neutral';
          var kind = kinds[value] || (kinds[value] = { id: value, label: viewerKindLabel(value), nodes: [] });
          kind.nodes.push(node);
        });
        return Object.keys(kinds).map(function (key) { return kinds[key]; }).sort(function (a, b) {
          return b.nodes.length - a.nodes.length || a.label.localeCompare(b.label);
        });
      }
      function edgeGroups() {
        var groups = {};
        Array.prototype.forEach.call(svg.querySelectorAll('[data-edge-from][data-edge-to]'), function (edge) {
          var from = edge.getAttribute('data-edge-from');
          var to = edge.getAttribute('data-edge-to');
          var key = edge.getAttribute('data-edge-key') || [from, to, edge.getAttribute('data-edge-label') || ''].join('\u0000');
          if (!groups[key]) groups[key] = { key: key, from: from, to: to, members: [] };
          groups[key].members.push(edge);
        });
        return Object.keys(groups).map(function (key) { return groups[key]; });
      }
      function edgeShapes(edge) {
        if (!edge) return [];
        if (/^(path|line|polyline)$/i.test(edge.tagName || '')) return [edge];
        return Array.prototype.slice.call(edge.querySelectorAll('path:not([data-ambient-flow-overlay]), line, polyline'));
      }
      function legendSourceBounds(entry) {
        var bounds = null;
        Array.prototype.forEach.call(entry.children, function (child) {
          if (child.hasAttribute('data-legend-bridge-runtime')) return;
          var box;
          try { box = child.getBBox(); } catch (_) { return; }
          if (!box || !Number.isFinite(box.x) || !Number.isFinite(box.y)) return;
          var next = { left: box.x, top: box.y, right: box.x + box.width, bottom: box.y + box.height };
          if (!bounds) bounds = next;
          else {
            bounds.left = Math.min(bounds.left, next.left);
            bounds.top = Math.min(bounds.top, next.top);
            bounds.right = Math.max(bounds.right, next.right);
            bounds.bottom = Math.max(bounds.bottom, next.bottom);
          }
        });
        return bounds;
      }
      function layoutLegendEntry(entry) {
        var bounds = legendSourceBounds(entry);
        var hit = entry.querySelector('[data-legend-hit]');
        var badge = entry.querySelector('[data-legend-count-badge]');
        if (!bounds || !hit || !badge) return false;
        var count = entry.getAttribute('data-legend-count') || '0';
        var centerY = (bounds.top + bounds.bottom) / 2;
        var badgeWidth = Math.max(14, count.length * 5 + 8);
        var badgeX = bounds.right + 3;
        var hitX = bounds.left - 5;
        var hitRight = badgeX + badgeWidth + 4;
        hit.setAttribute('x', hitX.toFixed(2));
        hit.setAttribute('y', (centerY - 12).toFixed(2));
        hit.setAttribute('width', Math.max(24, hitRight - hitX).toFixed(2));
        hit.setAttribute('height', '24');
        hit.setAttribute('rx', '4');
        var badgeRect = badge.querySelector('rect');
        var badgeText = badge.querySelector('text');
        badgeRect.setAttribute('x', badgeX.toFixed(2));
        badgeRect.setAttribute('y', (centerY - 7).toFixed(2));
        badgeRect.setAttribute('width', badgeWidth.toFixed(2));
        badgeRect.setAttribute('height', '14');
        badgeRect.setAttribute('rx', '7');
        badgeText.setAttribute('x', (badgeX + badgeWidth / 2).toFixed(2));
        badgeText.setAttribute('y', (centerY + 2.5).toFixed(2));
        return true;
      }
      function layoutLegendBridge() {
        legendEntries.forEach(layoutLegendEntry);
        if (!legendBridge) return;
        Array.prototype.forEach.call(legendBridge.querySelectorAll('[data-legend-zero]'), layoutLegendEntry);
      }
      function decorateLegendBridge() {
        legendEntries = [];
        if (!legendBridge || html.getAttribute('data-embed') === 'true') return false;
        var facts = {};
        collectKinds().forEach(function (kind) { facts[kind.id] = kind; });
        Array.prototype.forEach.call(legendBridge.querySelectorAll('[data-legend-kind]'), function (entry) {
          var kind = entry.getAttribute('data-legend-kind');
          var fact = facts[kind];
          var count = fact ? fact.nodes.length : 0;
          entry.setAttribute('data-legend-count', String(count));
          var hit = document.createElementNS(namespace, 'rect');
          hit.setAttribute('data-legend-bridge-runtime', '');
          hit.setAttribute('data-legend-hit', '');
          hit.setAttribute('aria-hidden', 'true');
          entry.insertBefore(hit, entry.firstChild);
          var badge = document.createElementNS(namespace, 'g');
          badge.setAttribute('data-legend-bridge-runtime', '');
          badge.setAttribute('data-legend-count-badge', '');
          badge.setAttribute('aria-hidden', 'true');
          badge.appendChild(document.createElementNS(namespace, 'rect'));
          var countText = document.createElementNS(namespace, 'text');
          countText.textContent = String(count);
          badge.appendChild(countText);
          entry.appendChild(badge);
          if (!fact || !count) {
            entry.setAttribute('data-legend-zero', '');
            return;
          }
          entry.setAttribute('role', 'button');
          entry.setAttribute('tabindex', legendEntries.length ? '-1' : '0');
          var visibleLabel = entry.getAttribute('data-legend-label') || fact.label;
          entry.setAttribute('aria-label', viewerCount('viewer.lens.legend.inspect', count, { label: visibleLabel }));
          entry.setAttribute('aria-pressed', 'false');
          entry.setAttribute('aria-haspopup', 'dialog');
          entry.setAttribute('aria-controls', 'semantic-lens');
          entry.setAttribute('aria-expanded', 'false');
          legendEntries.push(entry);
        });
        if (!legendEntries.length) return false;
        legendBridge.setAttribute('role', legendEntries.length >= 3 ? 'toolbar' : 'group');
        legendBridge.setAttribute('aria-label', viewerText('viewer.lens.legend'));
        syncLegendBridge();
        layoutLegendBridge();
        try {
          if (document.fonts && document.fonts.ready) document.fonts.ready.then(layoutLegendBridge);
        } catch (_) {}
        return true;
      }
      function syncLegendBridge() {
        legendEntries.forEach(function (entry) {
          var selected = selectedKinds.indexOf(entry.getAttribute('data-legend-kind')) >= 0;
          entry.setAttribute('aria-pressed', selected ? 'true' : 'false');
          entry.setAttribute('aria-expanded', !panel.hidden && lensOpener === entry ? 'true' : 'false');
          if (selected) entry.setAttribute('data-legend-selected', '');
          else entry.removeAttribute('data-legend-selected');
        });
      }
      function clearLegendPreview() {
        activeLegendPreview = null;
        svg.removeAttribute('data-legend-preview-active');
        Array.prototype.forEach.call(svg.querySelectorAll('[data-legend-preview-match], [data-legend-preview-selected], [data-legend-preview-peer]'), function (element) {
          element.removeAttribute('data-legend-preview-match');
          element.removeAttribute('data-legend-preview-selected');
          element.removeAttribute('data-legend-preview-peer');
        });
      }
      function strongerLegendOwnerActive() {
        return selectedKinds.length > 0 || !panel.hidden || html.getAttribute('data-present') === 'true' ||
          svg.hasAttribute('data-focus-active') || svg.hasAttribute('data-intent-trace-active') ||
          svg.hasAttribute('data-route-picking') || svg.hasAttribute('data-route-active') ||
          svg.hasAttribute('data-relationship-preview-active');
      }
      function previewLegendKind(entry) {
        clearLegendPreview();
        if (!entry || strongerLegendOwnerActive()) return false;
        var kind = entry.getAttribute('data-legend-kind');
        var byId = nodesById();
        var matches = Object.keys(byId).filter(function (id) {
          return (byId[id].getAttribute('data-node-kind') || 'neutral') === kind;
        });
        if (!matches.length) return false;
        var chosen = Object.create(null);
        matches.forEach(function (id) {
          chosen[id] = true;
          byId[id].setAttribute('data-legend-preview-match', '');
          byId[id].setAttribute('data-legend-preview-selected', '');
        });
        edgeGroups().forEach(function (edge) {
          if (!chosen[edge.from] && !chosen[edge.to]) return;
          edge.members.forEach(function (member) { member.setAttribute('data-legend-preview-match', ''); });
          [edge.from, edge.to].forEach(function (id) {
            if (!byId[id] || chosen[id]) return;
            byId[id].setAttribute('data-legend-preview-match', '');
            byId[id].setAttribute('data-legend-preview-peer', '');
          });
        });
        svg.setAttribute('data-legend-preview-active', kind);
        activeLegendPreview = entry;
        return true;
      }
      function syncLegendPreview() {
        var next = focusedLegendEntry || hoveredLegendEntry;
        if (next === activeLegendPreview) return;
        clearLegendPreview();
        if (next) previewLegendKind(next);
      }
      function activateLegendEntry(entry) {
        if (!entry || entry.getAttribute('role') !== 'button') return false;
        clearLegendPreview();
        select(entry.getAttribute('data-legend-kind'));
        return open({ opener: entry });
      }
      function removeFlowOverlay() {
        Array.prototype.forEach.call(svg.querySelectorAll('[data-semantic-lens-overlay]'), function (element) {
          element.remove();
        });
        svg.removeAttribute('data-lens-flow-count');
        svg.removeAttribute('data-lens-flow-density');
      }
      function flowGeometry(shape, direction, step) {
        var clone = shape.cloneNode(false);
        if (shape.getAttribute('data-motion-path')) clone.setAttribute('d', shape.getAttribute('data-motion-path'));
        clone.removeAttribute('data-motion-path');
        clone.removeAttribute('id');
        clone.removeAttribute('class');
        clone.removeAttribute('style');
        clone.removeAttribute('marker-start');
        clone.removeAttribute('marker-mid');
        clone.removeAttribute('marker-end');
        clone.removeAttribute('role');
        clone.removeAttribute('aria-label');
        clone.removeAttribute('aria-hidden');
        clone.removeAttribute('data-animate');
        clone.removeAttribute('data-edge-from');
        clone.removeAttribute('data-edge-to');
        clone.removeAttribute('data-edge-key');
        clone.removeAttribute('data-edge-id');
        clone.removeAttribute('data-edge-label');
        clone.removeAttribute('data-lens-match');
        clone.setAttribute('class', 'semantic-lens-flow');
        clone.setAttribute('data-direction', direction);
        clone.setAttribute('pathLength', '1');
        clone.style.setProperty('--lens-flow-delay', (step * 0.08).toFixed(2) + 's');
        return clone;
      }
      function renderFlowOverlay(entries) {
        removeFlowOverlay();
        svg.setAttribute('data-lens-flow-count', String(entries.length));
        if (!entries.length || html.getAttribute('data-embed') === 'true') return false;
        if (entries.length > MAX_LENS_FLOW_EDGES) {
          svg.setAttribute('data-lens-flow-density', 'quiet');
          return false;
        }
        var overlay = document.createElementNS(namespace, 'g');
        overlay.setAttribute('class', 'semantic-lens-overlay');
        overlay.setAttribute('data-semantic-lens-overlay', '');
        overlay.setAttribute('aria-hidden', 'true');
        entries.forEach(function (entry, step) {
          var wrapper = document.createElementNS(namespace, 'g');
          if (entry.edge.members[0].hasAttribute('transform')) {
            wrapper.setAttribute('transform', entry.edge.members[0].getAttribute('transform'));
          }
          edgeShapes(entry.edge.members[0]).forEach(function (shape) {
            wrapper.appendChild(flowGeometry(shape, entry.direction, step));
          });
          if (wrapper.childNodes.length) overlay.appendChild(wrapper);
        });
        if (!overlay.childNodes.length) return false;
        var firstNode = svg.querySelector('[data-node-id]');
        if (firstNode) svg.insertBefore(overlay, firstNode);
        else svg.appendChild(overlay);
        return true;
      }
      function cleanSvgState() {
        removeFlowOverlay();
        svg.removeAttribute('data-lens-active');
        Array.prototype.forEach.call(svg.querySelectorAll('[data-lens-match], [data-lens-selected], [data-lens-peer]'), function (element) {
          element.removeAttribute('data-lens-match');
          element.removeAttribute('data-lens-selected');
          element.removeAttribute('data-lens-peer');
        });
      }
      function renderKinds() {
        kindsRoot.textContent = '';
        collectKinds().forEach(function (kind) {
          var button = document.createElement('button');
          button.type = 'button';
          button.className = 'semantic-lens-kind';
          button.setAttribute('data-kind', kind.id);
          button.setAttribute('aria-pressed', selectedKinds.indexOf(kind.id) >= 0 ? 'true' : 'false');
          button.setAttribute('aria-label', viewerCount('viewer.lens.kind.count', kind.nodes.length, { label: kind.label }));
          button.disabled = selectedKinds.length >= 2 && selectedKinds.indexOf(kind.id) === -1;
          var swatch = document.createElement('span');
          swatch.className = 'semantic-lens-swatch';
          swatch.setAttribute('aria-hidden', 'true');
          var label = document.createElement('strong');
          label.textContent = kind.label;
          var count = document.createElement('em');
          count.textContent = String(kind.nodes.length);
          button.appendChild(swatch);
          button.appendChild(label);
          button.appendChild(count);
          kindsRoot.appendChild(button);
        });
      }
      function updateHash() {
        try {
          var hash = selectedKinds.length
            ? '#lens=' + selectedKinds.map(encodeURIComponent).join('~')
            : '';
          history.replaceState(null, '', location.pathname + location.search + hash);
        } catch (_) {}
      }
      function updateTrigger() {
        var active = selectedKinds.length > 0;
        trigger.setAttribute('aria-pressed', active ? 'true' : 'false');
        trigger.setAttribute('aria-label', viewerText(active ? 'viewer.lens.openActive' : 'viewer.lens.open'));
        copyBtn.hidden = !active;
        syncLegendBridge();
      }
      function overlapArea(a, b) {
        var width = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
        var height = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
        return width * height;
      }
      function dockPanel(byId) {
        panel.removeAttribute('data-dock-side');
        if (panel.hidden || window.innerWidth <= 720) return 'right';
        var panelRect = panel.getBoundingClientRect();
        var containerRect = container.getBoundingClientRect();
        if (!panelRect.width || !panelRect.height) return 'right';
        var selectedRects = Object.keys(byId).filter(function (id) {
          return selectedKinds.indexOf(byId[id].getAttribute('data-node-kind') || 'neutral') >= 0;
        }).map(function (id) { return byId[id].getBoundingClientRect(); });
        var top = panelRect.top;
        var width = panelRect.width;
        var leftCandidate = { left: containerRect.left + 16, right: containerRect.left + 16 + width, top: top, bottom: panelRect.bottom };
        var rightCandidate = { left: containerRect.right - 16 - width, right: containerRect.right - 16, top: top, bottom: panelRect.bottom };
        var leftScore = selectedRects.reduce(function (score, rect) { return score + overlapArea(leftCandidate, rect); }, 0);
        var rightScore = selectedRects.reduce(function (score, rect) { return score + overlapArea(rightCandidate, rect); }, 0);
        var legend = svg.querySelector('[data-legend]');
        var nav = container.querySelector('.diagram-nav');
        var protectedRects = [legend, nav].filter(function (element) {
          return element && !element.hidden && window.getComputedStyle(element).display !== 'none';
        }).map(function (element) { return element.getBoundingClientRect(); });
        leftScore += protectedRects.reduce(function (score, rect) {
          return score + overlapArea(leftCandidate, rect) * 1000;
        }, 0);
        rightScore += protectedRects.reduce(function (score, rect) {
          return score + overlapArea(rightCandidate, rect) * 1000;
        }, 0);
        var side = leftScore < rightScore ? 'left' : 'right';
        panel.setAttribute('data-dock-side', side);
        return side;
      }
      function applySelection(options) {
        options = options || {};
        cleanSvgState();
        var byId = nodesById();
        var nodeKind = Object.create(null);
        Object.keys(byId).forEach(function (id) { nodeKind[id] = byId[id].getAttribute('data-node-kind') || 'neutral'; });
        if (!selectedKinds.length) {
          status.textContent = viewerText('viewer.lens.choose');
          updateTrigger();
          renderKinds();
          dockPanel(byId);
          if (options.updateUrl !== false) updateHash();
          return false;
        }

        var chosen = {};
        selectedKinds.forEach(function (kind) { chosen[kind] = true; });
        Object.keys(byId).forEach(function (id) {
          if (!chosen[nodeKind[id]]) return;
          byId[id].setAttribute('data-lens-match', '');
          byId[id].setAttribute('data-lens-selected', '');
        });

        var touching = 0;
        var forward = 0;
        var reverse = 0;
        var crossKind = selectedKinds.length === 2;
        var matchedFlow = [];
        edgeGroups().forEach(function (edge) {
          var fromKind = nodeKind[edge.from];
          var toKind = nodeKind[edge.to];
          var match = false;
          if (crossKind) {
            if (fromKind === selectedKinds[0] && toKind === selectedKinds[1]) { match = true; forward += 1; }
            if (fromKind === selectedKinds[1] && toKind === selectedKinds[0]) { match = true; reverse += 1; }
          } else if (fromKind === selectedKinds[0] || toKind === selectedKinds[0]) {
            match = true;
            touching += 1;
          }
          if (!match) return;
          var direction = 'within';
          if (crossKind) {
            direction = fromKind === selectedKinds[0] ? 'forward' : 'reverse';
          } else {
            direction = fromKind === selectedKinds[0] && toKind !== selectedKinds[0] ? 'out'
              : (toKind === selectedKinds[0] && fromKind !== selectedKinds[0] ? 'in' : 'within');
          }
          matchedFlow.push({ edge: edge, direction: direction });
          edge.members.forEach(function (member) { member.setAttribute('data-lens-match', ''); });
          if (!crossKind) {
            [edge.from, edge.to].forEach(function (id) {
              if (!byId[id]) return;
              byId[id].setAttribute('data-lens-match', '');
              if (!chosen[nodeKind[id]]) byId[id].setAttribute('data-lens-peer', '');
            });
          }
        });

        svg.setAttribute('data-lens-active', selectedKinds.join(' '));
        renderFlowOverlay(matchedFlow);
        if (crossKind) {
          var total = forward + reverse;
          status.textContent = viewerCount('viewer.lens.compare', total, {
            first: viewerKindLabel(selectedKinds[0]),
            second: viewerKindLabel(selectedKinds[1]),
            forward: forward,
            reverse: reverse
          });
        } else {
          var nodeCount = collectKinds().filter(function (kind) { return kind.id === selectedKinds[0]; })[0].nodes.length;
          status.textContent = viewerText('viewer.lens.single', {
            nodes: viewerCount('viewer.lens.node', nodeCount, { label: viewerKindLabel(selectedKinds[0]) }),
            relationships: viewerCount('viewer.lens.relationship', touching)
          });
        }
        updateTrigger();
        renderKinds();
        dockPanel(byId);
        if (options.updateUrl !== false) updateHash();
        return true;
      }
      function prepareForLens() {
        clearLegendPreview();
        if (Archify.focus && typeof Archify.focus.clear === 'function') {
          Archify.focus.clear({ updateUrl: false, preserveView: true });
        }
        if (Archify.routeProbe && typeof Archify.routeProbe.clear === 'function') {
          Archify.routeProbe.clear({ updateUrl: false, restoreFocus: false });
        }
        if (Archify.intentTrace && typeof Archify.intentTrace.clear === 'function') {
          Archify.intentTrace.clear({ announce: false });
        }
      }
      function select(kind, options) {
        options = options || {};
        clearLegendPreview();
        var exists = collectKinds().some(function (entry) { return entry.id === kind; });
        if (!exists) return false;
        var index = selectedKinds.indexOf(kind);
        if (index >= 0) selectedKinds.splice(index, 1);
        else {
          if (selectedKinds.length >= 2) return false;
          if (!selectedKinds.length) prepareForLens();
          selectedKinds.push(kind);
        }
        return applySelection(options);
      }
      function close(options) {
        options = options || {};
        panel.hidden = true;
        trigger.setAttribute('aria-expanded', 'false');
        updateTrigger();
        if (options.restoreFocus !== false && lensOpener && typeof lensOpener.focus === 'function') lensOpener.focus();
        return false;
      }
      function open(options) {
        options = options || {};
        if (html.getAttribute('data-embed') === 'true') return false;
        lensOpener = options.opener || trigger;
        if (Archify.exportMenu && Archify.exportMenu.isOpen()) Archify.exportMenu.close(false);
        if (Archify.finder && Archify.finder.isOpen()) Archify.finder.close({ restoreFocus: false });
        if (Archify.radar && Archify.radar.isOpen()) Archify.radar.close({ restoreFocus: false });
        if (Archify.guide && Archify.guide.isOpen()) Archify.guide.close({ restoreFocus: false });
        renderKinds();
        panel.hidden = false;
        trigger.setAttribute('aria-expanded', 'true');
        updateTrigger();
        requestAnimationFrame(function () {
          dockPanel(nodesById());
          var activeButton = kindsRoot.querySelector('[aria-pressed="true"]');
          var firstButton = activeButton || kindsRoot.querySelector('button:not(:disabled)');
          if (firstButton) firstButton.focus();
        });
        return true;
      }
      function toggle() { return panel.hidden ? open({ opener: trigger }) : close(); }
      function clear(options) {
        options = options || {};
        selectedKinds = [];
        cleanSvgState();
        panel.removeAttribute('data-dock-side');
        updateTrigger();
        renderKinds();
        status.textContent = viewerText('viewer.lens.choose');
        if (options.updateUrl !== false) updateHash();
        if (options.preserveView !== true && Archify.view && typeof Archify.view.reset === 'function') {
          Archify.view.reset({ automatic: true });
        }
        if (options.closePanel === true) close({ restoreFocus: false });
        return false;
      }
      function copyLink() {
        if (!selectedKinds.length) return Promise.resolve(false);
        var value = readerLink('lens=' + selectedKinds.map(encodeURIComponent).join('~'));
        return (value === null ? Promise.resolve(false) : copyReaderText(value)).then(function (copied) {
          copyBtn.textContent = viewerText(copied ? 'viewer.common.copied' : 'viewer.common.copyFailed');
          copyBtn.setAttribute('aria-label', viewerText(copied ? 'viewer.common.copied' : 'viewer.common.copyFailed'));
          window.setTimeout(function () {
            copyBtn.textContent = viewerText('viewer.common.copyLink');
            copyBtn.setAttribute('aria-label', viewerText('viewer.lens.copy'));
          }, 1600);
          return copied;
        });
      }
      function syncFromHash() {
        try {
          var params = new URLSearchParams(location.hash.replace(/^#/, ''));
          var value = params.get('lens');
          if (!value) {
            if (selectedKinds.length) clear({ updateUrl: false, preserveView: true });
            return;
          }
          var available = collectKinds().map(function (kind) { return kind.id; });
          var requested = value.split('~').filter(function (kind, index, list) {
            return available.indexOf(kind) >= 0 && list.indexOf(kind) === index;
          }).slice(0, 2);
          if (!requested.length) return;
          prepareForLens();
          selectedKinds = requested;
          applySelection({ updateUrl: false });
        } catch (_) {}
      }

      trigger.addEventListener('click', toggle);
      if (decorateLegendBridge()) {
        legendBridge.addEventListener('click', function (event) {
          var entry = event.target.closest('[data-legend-kind][role="button"]');
          if (entry) activateLegendEntry(entry);
        });
        legendBridge.addEventListener('pointerover', function (event) {
          if (event.pointerType === 'touch' || (finePointerQuery && !finePointerQuery.matches)) return;
          var entry = event.target.closest('[data-legend-kind][role="button"]');
          if (!entry || (event.relatedTarget && entry.contains(event.relatedTarget))) return;
          hoveredLegendEntry = entry;
          syncLegendPreview();
        });
        legendBridge.addEventListener('pointerout', function (event) {
          var entry = event.target.closest('[data-legend-kind][role="button"]');
          if (!entry || (event.relatedTarget && entry.contains(event.relatedTarget))) return;
          if (hoveredLegendEntry === entry) hoveredLegendEntry = null;
          syncLegendPreview();
        });
        legendBridge.addEventListener('focusin', function (event) {
          var entry = event.target.closest('[data-legend-kind][role="button"]');
          if (!entry) return;
          focusedLegendEntry = entry;
          legendEntries.forEach(function (candidate) {
            candidate.setAttribute('tabindex', candidate === entry ? '0' : '-1');
          });
          syncLegendPreview();
        });
        legendBridge.addEventListener('focusout', function (event) {
          var entry = event.target.closest('[data-legend-kind][role="button"]');
          if (!entry || (event.relatedTarget && entry.contains(event.relatedTarget))) return;
          if (focusedLegendEntry === entry) focusedLegendEntry = null;
          syncLegendPreview();
        });
        legendBridge.addEventListener('keydown', function (event) {
          var entry = event.target.closest('[data-legend-kind][role="button"]');
          if (!entry) return;
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            activateLegendEntry(entry);
            return;
          }
          var index = legendEntries.indexOf(entry);
          var next = null;
          if (event.key === 'ArrowRight') next = (index + 1) % legendEntries.length;
          else if (event.key === 'ArrowLeft') next = (index - 1 + legendEntries.length) % legendEntries.length;
          else if (event.key === 'Home') next = 0;
          else if (event.key === 'End') next = legendEntries.length - 1;
          if (next === null) return;
          event.preventDefault();
          legendEntries.forEach(function (candidate, candidateIndex) {
            candidate.setAttribute('tabindex', candidateIndex === next ? '0' : '-1');
          });
          legendEntries[next].focus();
        });
      }
      closeBtn.addEventListener('click', function () { close(); });
      clearBtn.addEventListener('click', function () { clear({ preserveView: true }); });
      copyBtn.addEventListener('click', copyLink);
      kindsRoot.addEventListener('click', function (event) {
        var button = event.target.closest('[data-kind]');
        if (!button || button.disabled) return;
        select(button.getAttribute('data-kind'));
      });
      kindsRoot.addEventListener('keydown', function (event) {
        if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
        var buttons = Array.prototype.slice.call(kindsRoot.querySelectorAll('button:not(:disabled)'));
        var index = buttons.indexOf(document.activeElement);
        var next = null;
        if (index >= 0 && (event.key === 'ArrowRight' || event.key === 'ArrowDown')) next = (index + 1) % buttons.length;
        else if (index >= 0 && (event.key === 'ArrowLeft' || event.key === 'ArrowUp')) next = (index - 1 + buttons.length) % buttons.length;
        else if (event.key === 'Home' && buttons.length) next = 0;
        else if (event.key === 'End' && buttons.length) next = buttons.length - 1;
        if (next !== null) { event.preventDefault(); buttons[next].focus(); }
      });
      panel.addEventListener('keydown', function (event) {
        if (event.isComposing || event.keyCode === 229) return;
        if (event.key !== 'Escape') return;
        event.preventDefault();
        event.stopPropagation();
        close();
      });
      document.addEventListener('click', function (event) {
        var eventPath = typeof event.composedPath === 'function' ? event.composedPath() : [];
        var clickedInside = eventPath.indexOf(panel) >= 0 || panel.contains(event.target);
        var clickedLauncher = event.target === trigger || legendEntries.some(function (entry) {
          return event.target === entry || entry.contains(event.target);
        });
        if (!panel.hidden && !clickedInside && !clickedLauncher) close({ restoreFocus: false });
      });
      window.addEventListener('hashchange', syncFromHash);
      window.addEventListener('resize', function () {
        if (!panel.hidden && selectedKinds.length) dockPanel(nodesById());
        layoutLegendBridge();
      });
      renderKinds();
      syncFromHash();

      return {
        open: open,
        close: close,
        toggle: toggle,
        clear: clear,
        clearPreview: clearLegendPreview,
        select: select,
        copyLink: copyLink,
        isOpen: function () { return !panel.hidden; },
        active: function () { return selectedKinds.length ? selectedKinds.slice() : null; },
        kinds: function () { return collectKinds().map(function (kind) { return { id: kind.id, count: kind.nodes.length }; }); }
      };
    })();


    /* ============================================================
       Diagram Guide — a factual command deck over existing interactions.
       Counts come from compiled semantics; actions delegate to Finder, Route
       Probe, Semantic Radar, Semantic Lens, Presentation, theme, export, and
       camera without adding a second command implementation or SVG state.
       ============================================================ */
    Archify.guide = (function () {
      var html = document.documentElement;
      var container = document.querySelector('.diagram-container');
      var svg = container.querySelector(':scope > svg');
      var trigger = document.getElementById('btn-diagram-guide');
      var panel = document.getElementById('diagram-guide');
      var closeBtn = document.getElementById('diagram-guide-close');
      var stats = document.getElementById('diagram-guide-stats');
      var actions = document.getElementById('diagram-guide-actions');
      var feedback = document.getElementById('diagram-guide-feedback');
      var routePanel = document.getElementById('route-probe');
      var returnFocus = null;

      function relationshipCount() {
        var seen = {};
        Array.prototype.forEach.call(svg.querySelectorAll('[data-edge-from][data-edge-to]'), function (edge) {
          var key = edge.getAttribute('data-edge-key') || [
            edge.getAttribute('data-edge-from'),
            edge.getAttribute('data-edge-to'),
            edge.getAttribute('data-edge-label') || ''
          ].join('\u0000');
          seen[key] = true;
        });
        return Object.keys(seen).length;
      }
      function renderFacts() {
        var nodes = svg.querySelectorAll('[data-node-id]').length;
        var relationships = relationshipCount();
        stats.textContent = viewerText('viewer.guide.facts', {
          nodes: viewerCount('viewer.guide.fact.node', nodes),
          relationships: viewerCount('viewer.guide.fact.relationship', relationships)
        });
      }
      function actionButtons() {
        return Array.prototype.slice.call(actions.querySelectorAll('.diagram-guide-action:not(:disabled)'));
      }
      function close(options) {
        options = options || {};
        panel.hidden = true;
        html.removeAttribute('data-guide-open');
        routePanel.removeAttribute('data-guide-open');
        trigger.setAttribute('aria-expanded', 'false');
        trigger.setAttribute('aria-label', viewerText('viewer.guide.open'));
        feedback.textContent = '';
        if (options.restoreFocus !== false) {
          // Return focus where the reader was when the guide opened; the
          // trigger itself is only the fallback when that element is gone.
          var target = returnFocus && returnFocus.isConnected ? returnFocus : trigger;
          if (target && typeof target.focus === 'function') target.focus();
        }
        return false;
      }
      function open() {
        if (html.getAttribute('data-embed') === 'true') return false;
        if (Archify.semanticLens && typeof Archify.semanticLens.clearPreview === 'function') Archify.semanticLens.clearPreview();
        if (Archify.exportMenu && Archify.exportMenu.isOpen()) Archify.exportMenu.close(false);
        if (Archify.finder && Archify.finder.isOpen()) Archify.finder.close({ restoreFocus: false });
        if (Archify.radar && Archify.radar.isOpen()) Archify.radar.close({ restoreFocus: false });
        if (Archify.semanticLens && Archify.semanticLens.isOpen()) Archify.semanticLens.close({ restoreFocus: false });
        if (Archify.routeProbe && Archify.routeProbe.isJourneyPlaying && Archify.routeProbe.isJourneyPlaying()) {
          Archify.routeProbe.pauseJourney({ preserveElapsed: true, reason: 'guide' });
        }
        returnFocus = document.activeElement;
        renderFacts();
        panel.hidden = false;
        html.setAttribute('data-guide-open', 'true');
        routePanel.setAttribute('data-guide-open', 'true');
        trigger.setAttribute('aria-expanded', 'true');
        trigger.setAttribute('aria-label', viewerText('viewer.guide.close'));
        feedback.textContent = '';
        requestAnimationFrame(function () {
          var first = actionButtons()[0];
          if (first) first.focus();
        });
        return true;
      }
      function toggle() { return panel.hidden ? open() : close(); }
      function execute(action) {
        feedback.textContent = '';
        close({ restoreFocus: false });
        if (action === 'find') return Archify.finder.open();
        if (action === 'route') return Archify.routeProbe.begin({ focusNode: true });
        if (action === 'map') return Archify.radar.open();
        if (action === 'lens') return Archify.semanticLens.open();
        if (action === 'present') return Archify.presentation.enter();
        if (action === 'export') return Archify.exportMenu.open();
        if (action === 'theme') return Archify.theme.toggle();
        if (action === 'preset') return Archify.preset.cycle();
        if (action === 'reset') return Archify.view.reset();
        if (action === 'zoom-in') return Archify.view.zoomIn();
        if (action === 'zoom-out') return Archify.view.zoomOut();
        return false;
      }
      function actionForKey(key) {
        return {
          '/': 'find',
          r: 'route',
          m: 'map',
          l: 'lens',
          f: 'present',
          e: 'export',
          t: 'theme',
          s: 'preset',
          '0': 'reset',
          '+': 'zoom-in',
          '=': 'zoom-in',
          '-': 'zoom-out'
        }[key] || null;
      }

      trigger.addEventListener('click', toggle);
      closeBtn.addEventListener('click', function () { close(); });
      actions.addEventListener('click', function (event) {
        var button = event.target.closest('[data-guide-action]');
        if (!button || button.disabled) return;
        event.stopPropagation();
        execute(button.getAttribute('data-guide-action'));
      });
      panel.addEventListener('keydown', function (event) {
        if (event.isComposing || event.keyCode === 229) return;
        if (event.key === 'Escape' || event.key === '?') {
          event.preventDefault();
          event.stopPropagation();
          close();
          return;
        }
        var buttons = actionButtons();
        var index = buttons.indexOf(document.activeElement);
        var next = null;
        if (index >= 0 && event.key === 'ArrowRight') next = (index + 1) % buttons.length;
        else if (index >= 0 && event.key === 'ArrowDown') next = (index + 1) % buttons.length;
        else if (index >= 0 && event.key === 'ArrowLeft') next = (index - 1 + buttons.length) % buttons.length;
        else if (index >= 0 && event.key === 'ArrowUp') next = (index - 1 + buttons.length) % buttons.length;
        else if (event.key === 'Home' && buttons.length) next = 0;
        else if (event.key === 'End' && buttons.length) next = buttons.length - 1;
        if (next !== null) {
          event.preventDefault();
          event.stopPropagation();
          buttons[next].focus();
          return;
        }
        var action = actionForKey(event.key.length === 1 ? event.key.toLowerCase() : event.key);
        if (!action || (action === 'export' && event.shiftKey)) return;
        event.preventDefault();
        event.stopPropagation();
        execute(action);
      });
      document.addEventListener('click', function (event) {
        // Clicks anywhere on the trigger (including its icon span) are the
        // toggle itself, never an outside dismissal.
        if (!panel.hidden && !panel.contains(event.target) && !trigger.contains(event.target)) close({ restoreFocus: false });
      });

      renderFacts();
      return {
        open: open,
        close: close,
        toggle: toggle,
        execute: execute,
        isOpen: function () { return !panel.hidden; },
        facts: function () {
          return {
            nodes: svg.querySelectorAll('[data-node-id]').length,
            relationships: relationshipCount()
          };
        }
      };
    })();

    /* Standalone, opt-in editing. Keep authored geometry, live previews and
       committed values separate. Reading never indexes or restores a draft. */
    Archify.directEdit = (function () {
      const html = document.documentElement;
      const svg = document.querySelector('.diagram-container > svg');
      const fixedLayout = svg.matches('[data-sequence-column-fit], [data-timeline-ui], [data-waterfall-ui]');
      const byId = id => document.getElementById(id);
      const message = name => viewerText('viewer.edit.' + name);
      const button = byId('btn-direct-edit');
      const bar = byId('direct-edit-bar');
      const input = byId('direct-edit-input');
      const undoButton = byId('edit-undo');
      const redoButton = byId('edit-redo');
      const resetButton = byId('edit-reset');
      const patchButton = byId('edit-patch');
      const copyButton = byId('edit-copy');
      const importButton = byId('edit-import');
      const file = byId('edit-file');
      const doneButton = byId('edit-done');
      const nodePanel = byId('direct-edit-node');
      const edgePanel = byId('direct-edit-edge');
      const alignPanel = byId('direct-edit-align');
      const toneButton = byId('edit-tone');
      const swatches = byId('edit-swatches');
      const visibility = byId('edit-visibility');
      const styleButton = byId('edit-style');
      const help = byId('direct-edit-help');
      const files = byId('direct-edit-files');
      const draft = byId('direct-edit-draft');
      const status = byId('direct-edit-status');
      const compact = typeof window.matchMedia === 'function' ? window.matchMedia('(max-width: 720px)') : null;
      const tones = Archify.sketchSurface.tones;
      const nodes = new Map();
      const edges = new Map();
      const groups = new Map();
      const labels = new Map();
      const branches = [];
      const composites = [];
      const junctions = [];
      let trunks, unbundled = false;
      const selection = new Set();
      const undoStack = [];
      const redoStack = [];
      const origin = { dx: 0, dy: 0 };
      let session = null;
      let drag = null;
      let editing = null;
      let selectedEdge = null;
      let overlay, rings, guides, marquee;
      let popup, popover, statusTimer, draftKey, ownKey, pendingDraft;
      const otherDrafts = [];
      let space = false;
      let positionFrame = 0;

      function active() { return session !== null; }
      function restore(el, name, value) {
        if (value == null) el.removeAttribute(name);
        else el.setAttribute(name, value);
      }
      function shape(tag, attrs) {
        const el = document.createElementNS(svg.namespaceURI, tag);
        for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
        return el;
      }
      function round(value) { return Math.round(value * 1000) / 1000; }
      function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
      function diagramTitle() {
        const title = svg.querySelector('#archify-diagram-title') || document.querySelector('.header h1');
        return title ? title.textContent : document.title;
      }
      function edgeId(el) { return el.dataset.edgeId || el.dataset.edgeKey; }
      function indexDiagram() {
        svg.querySelectorAll('g[data-node-id]').forEach(el => {
          const card = el.querySelector(':scope > rect[data-animate="node"], :scope > rect[class*="c-"]:not(.c-mask)');
          const tone = tones.find(name => card?.classList.contains('c-' + name));
          const node = {
            id: el.dataset.nodeId, el, card: card || el, transform: el.getAttribute('transform'),
            links: [], base: { ...origin, ...(tone && { tone }) }
          };
          nodes.set(node.id, node);
          registerLabel(node, 'label', el.querySelector(':scope > text[data-node-label]'));
          registerLabel(node, 'sublabel', el.querySelector(':scope > text.t-muted[data-detail="context"]:not([data-node-step])'));
          if (!node.sublabel && !el.hasAttribute('data-node-sublabel')) prepareSecondLine(node);
        });
        svg.querySelectorAll('g[data-tree-toggle]').forEach(toggle => {
          const node = nodes.get(toggle.dataset.treeToggle);
          if (node) node.toggle = toggle;
        });
        svg.querySelectorAll('[data-edge-from][data-edge-to]').forEach(el => {
          // Paths and their plates can live in different painting layers.
          const id = edgeId(el);
          if (id == null) return;
          if (!edges.has(id)) {
            const from = nodes.get(el.dataset.edgeFrom);
            const to = nodes.get(el.dataset.edgeTo);
            const edge = { id, from, to, parts: [], base: { label: '', hidden: false } };
            edges.set(id, edge);
            if (from) from.links.push(edge);
            if (to && to !== from) to.links.push(edge);
          }
          const edge = edges.get(id);
          edge.parts.push(el);
          const path = el.matches('path') ? el : el.querySelector('path[data-composition-points]');
          if (path) {
            edge.path = path;
            edge.pathStyle = path.getAttribute('style');
            // A return role can be drawn as a solid emphasis link.
            edge.base.dashed = getComputedStyle(path).strokeDasharray !== 'none';
            edge.points = (path.dataset.compositionPoints || '').split(';').filter(Boolean).map(pair => pair.split(',').map(Number));
          }
          // Sequence nests its plate beside the message path and note.
          const text = el.querySelector(':scope > text:not([data-detail]), :scope > g[data-detail] > text') ||
            el.querySelector(':scope > text[data-detail="fine"]');
          if (text) {
            edge.plate = text.parentElement;
            edge.pill = edge.plate.querySelector(':scope > rect.c-mask');
            edge.visibility = edge.pill?.getAttribute('visibility');
            registerLabel(edge, 'label', text);
          }
        });
        svg.querySelectorAll('[data-relationship-hit-key]').forEach(hit => {
          const edge = edges.get(hit.dataset.relationshipId || hit.dataset.relationshipHitKey);
          if (edge) edge.hit = hit;
        });
        trunks = Array.from(svg.querySelectorAll('path')).filter(path => path.dataset.erTrunk !== undefined);
        if (trunks.length) edges.forEach(edge => {
          const source = edge.path?.getAttribute('d');
          if (source?.includes(' M ')) branches.push({ edge, source });
        });
        indexGroups();
        indexComposites();
        indexJunctions();
        for (const collection of [nodes, edges, groups]) collection.forEach(owner => { owner.state = owner.base; });
        draftKey = storageKey();
      }

      // A lifecycle composite paints several semantic transitions on top of
      // one another. Their common exit belongs to the frame, not a single
      // state. Keep the original insets as its member bounds change.
      function indexComposites() {
        svg.querySelectorAll('rect[data-lifecycle-frame]').forEach(rect => {
          const box = bounds(rect);
          const exits = Array.from(edges.values()).filter(edge => {
            if (!edge.path?.hasAttribute('data-composition-junction') || !edge.from || !edge.points.length) return false;
            const [x, y] = edge.points[0];
            return x >= box.left && x <= box.right && Math.abs(y - box.bottom) < 0.01;
          });
          if (!exits.length) return;
          const members = Array.from(new Set(exits.map(edge => edge.from)), node => ({ node, box: bounds(node.card) }));
          const original = ['x', 'y', 'width', 'height'].map(name => [name, rect.getAttribute(name)]);
          const frame = { rect, box, original, exits, members, start: union(members.map(m => m.box)), offset: origin };
          composites.push(frame);
          for (const edge of exits) {
            edge.frame = frame;
            // Sketch uses a different stroke seed for each semantic link.
            edge.shared = exits.filter(other => other.to === edge.to &&
              other.path.dataset.compositionPoints === edge.path.dataset.compositionPoints);
            if (!edge.label) {
              edge.labelOwner = edge.shared.find(other => other.label);
              edge.metadata = edge.path.getAttribute('data-edge-label');
            }
          }
        });
      }
      // A connector junction dot marks where two routes leave one shared
      // stem. Once a member route moves the stem no longer exists, so the dot
      // stays hidden until every member returns to its authored geometry.
      function indexJunctions() {
        const byKey = new Map();
        edges.forEach(edge => edge.parts.forEach(part => {
          if (part.dataset.edgeKey != null) byKey.set(part.dataset.edgeKey, edge);
        }));
        svg.querySelectorAll('circle[data-junction-keys]').forEach(dot => {
          const members = dot.dataset.junctionKeys.split(' ').map(key => byKey.get(key)).filter(Boolean);
          if (members.length) junctions.push({ dot, members, visibility: dot.getAttribute('visibility') });
        });
      }
      function syncJunctions() {
        for (const { dot, members, visibility } of junctions) {
          const moved = members.some(edge => endpoint(edge.from) !== origin || endpoint(edge.to) !== origin
            || (edge.frame && edge.frame.offset !== origin));
          restore(dot, 'visibility', moved ? 'hidden' : visibility);
        }
      }
      function syncComposites(routes) {
        for (const frame of composites) {
          const { members, exits, start, rect, box } = frame;
          // Only one transition owns the painted label. The converter also
          // reads metadata from its coincident paths, including hidden ones.
          for (const edge of exits) {
            if (!edge.labelOwner || edge.state.label) continue;
            const owner = edge.labelOwner;
            const omit = owner.state.hidden || owner.state.label !== owner.base.label;
            // Keep the attribute in place so Undo preserves XML order.
            if (edge.metadata != null) edge.path.setAttribute('data-edge-label', omit ? '' : edge.metadata);
          }
          if (!exits.some(edge => routes.has(edge))) continue;
          exits.forEach(edge => routes.add(edge));
          if (members.every(m => endpoint(m.node) === origin)) {
            frame.offset = origin;
            frame.original.forEach(([name, value]) => restore(rect, name, value));
            continue;
          }
          const now = union(members.map(({ node, box }) => {
            const { dx, dy } = node.state;
            return { left: box.left + dx, top: box.top + dy, right: box.right + dx, bottom: box.bottom + dy };
          }));
          const left = now.left - start.left, right = now.right - start.right;
          const top = now.top - start.top, bottom = now.bottom - start.bottom;
          frame.offset = { dx: (left + right) / 2, dy: bottom };
          rect.setAttribute('x', round(box.left + left));
          rect.setAttribute('y', round(box.top + top));
          rect.setAttribute('width', round(box.right - box.left + right - left));
          rect.setAttribute('height', round(box.bottom - box.top + bottom - top));
        }
      }
      function indexGroups() {
        function add(id, text, parts, box) {
          if (!text || labels.has(text) || groups.has(id)) return;
          const group = { id, parts, box, base: {} };
          groups.set(id, group);
          registerLabel(group, 'label', text);
        }
        const frames = new Map();
        svg.querySelectorAll('rect[data-composition-frame-id]').forEach(rect => {
          const id = rect.dataset.compositionFrameId;
          frames.set(id, rect);
          // Workflow headings follow their frame, skipping sketch decoration
          // and the inset border of an exception lane.
          if (!['lane', 'group', 'stage'].includes(rect.dataset.compositionFrameKind)) return;
          let next = rect.nextElementSibling;
          while (next?.matches('[data-sketch-art], rect[data-composition-frame-kind="exception-lane"]')) {
            next = next.nextElementSibling;
          }
          if (next?.matches('text')) add(id, next, [rect], rect);
        });
        svg.querySelectorAll('g[data-group-id], g[data-composition-frame-id], g[data-segment-id], g[data-timeline-lane], g[data-domain-band]').forEach(el => {
          const id = el.dataset.groupId ?? el.dataset.compositionFrameId ?? el.dataset.segmentId ??
            el.dataset.timelineLane ?? el.dataset.domainBand;
          const text = el.querySelector(':scope > text[data-boundary-label], :scope > text[data-group-label], :scope > text');
          add(id, text, [el, frames.get(id)].filter(Boolean), el.querySelector(':scope > rect.c-mask'));
        });
        svg.querySelectorAll('rect.phase-chip + text').forEach((text, i) => {
          add('phase-' + i, text, [], text.previousElementSibling);
        });
        // Finder and the outline use authored context segments. Only bind
        // exact, unambiguous names, never replace arbitrary substrings.
        const names = new Map();
        groups.forEach(group => {
          const title = group.base.label;
          for (const name of new Set([title, shortName(title)])) names.set(name, names.has(name) ? null : group);
        });
        nodes.forEach(node => {
          const context = node.el.dataset.nodeContext;
          if (!context) return;
          const parts = context.split(' › ').map(name => {
            const group = names.get(name);
            if (!group) return name;
            if (!group.members) group.members = new Set();
            group.members.add(node);
            return { group, numbered: name === group.base.label };
          });
          if (parts.some(part => part.group)) node.context = { original: context, parts };
        });
      }
      function shortName(value) { return value.replace(/^(?:\d+|EX)\s+\/\s+/, ''); }

      // Use the renderer's absolute commands, including rounded corners,
      // hand-drawn cubic passes and disjoint ER branches. Interpolate the two
      // offsets along each axis separately so elbows stay square. A straight
      // segment uses its one moving axis for both coordinates.
      function routeWriter(el, attr, reverse) {
        const source = el.getAttribute(attr);
        const encoded = attr === 'data-composition-points';
        const tokens = source.match(/[a-z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi);
        const points = [];
        let x = 0, y = 0, width = 0, height = 0;
        for (let i = 0; i < tokens.length;) {
          let command = /^[A-Z]$/.test(tokens[i]) ? tokens[i++] : '';
          const px = command === 'V' ? x : Number(tokens[i++]);
          const py = command === 'H' ? y : Number(tokens[i++]);
          if (!Number.isFinite(px) || !Number.isFinite(py)) return () => {};
          if (command === 'H' || command === 'V') command = 'L';
          if (points.length) {
            width += Math.abs(px - x);
            height += Math.abs(py - y);
          }
          points.push({ command, x: px, y: py, tx: width, ty: height });
          x = px;
          y = py;
        }
        // A sketched straight line has small perpendicular control point
        // offsets. Using that jitter as a denominator would kink the curve.
        const straight = points.length === 4 && points[1].command === 'C';
        for (const p of points) {
          const progress = (p.tx + p.ty) / (width + height || 1);
          p.tx = width && !straight ? p.tx / width : progress;
          p.ty = height && !straight ? p.ty / height : progress;
        }
        return (from, to) => {
          if (from === origin && to === origin) return el.setAttribute(attr, source);
          if (reverse) [from, to] = [to, from];
          const value = points.map(p => {
            const px = round(p.x + from.dx + (to.dx - from.dx) * p.tx);
            const py = round(p.y + from.dy + (to.dy - from.dy) * p.ty);
            return encoded ? px + ',' + py : (p.command ? p.command + ' ' : '') + px + ' ' + py;
          });
          el.setAttribute(attr, value.join(encoded ? ';' : ' '));
        };
      }
      function captureRoute(edge) {
        const path = edge.path;
        const reverse = path.hasAttribute('data-class-bus');
        const writers = [routeWriter(path, 'd', reverse)];
        for (const name of ['data-sk-orig-d', 'data-motion-path', 'data-composition-points']) {
          if (path.hasAttribute(name)) writers.push(routeWriter(path, name, false));
        }
        const underlay = path.previousElementSibling;
        if (underlay && underlay.matches('[data-graph-role="automatic-crossover-underlay"]')) {
          writers.push(routeWriter(underlay, 'd', false));
        }
        for (let el = path.nextElementSibling; el && el.matches('[data-sketch-edge-pass], [data-ambient-flow-overlay]'); el = el.nextElementSibling) {
          if (el.matches('path')) writers.push(routeWriter(el, 'd', false));
          if (el.matches('circle')) {
            const cx = el.getAttribute('cx'), cy = el.getAttribute('cy');
            writers.push((from, to) => {
              el.setAttribute('cx', to.dx ? round(Number(cx) + to.dx) : cx);
              el.setAttribute('cy', to.dy ? round(Number(cy) + to.dy) : cy);
            });
          }
        }
        if (edge.hit) edge.hit.querySelectorAll('path').forEach(el => {
          writers.push(routeWriter(el, 'd', reverse));
          if (el.hasAttribute('data-composition-points')) writers.push(routeWriter(el, 'data-composition-points', false));
        });
        return writers;
      }

      // Preserve the label's authored clearance from its closest segment.
      // For an unlabelled edge, insert a new plate at half the route length.
      function labelAnchor(edge) {
        const points = edge.points;
        const pill = edge.pill;
        const x = pill && Number(pill.getAttribute('x')) + Number(pill.getAttribute('width')) / 2;
        const y = pill && Number(pill.getAttribute('y')) + Number(pill.getAttribute('height')) / 2;
        let width = 0, height = 0, length = 0;
        const segments = [];
        for (let i = 1; i < points.length; i++) {
          const [ax, ay] = points[i - 1];
          const dx = points[i][0] - ax, dy = points[i][1] - ay;
          const size = Math.hypot(dx, dy);
          if (!size) continue;
          segments.push({ ax, ay, dx, dy, size, width, height, length });
          width += Math.abs(dx);
          height += Math.abs(dy);
          length += size;
        }
        if (!segments.length) {
          const mid = edge.path.getPointAtLength(edge.path.getTotalLength() / 2);
          return { x: mid.x, y: mid.y, dx: 0.5, dy: 0.5 };
        }
        let closest, best = Number.MAX_VALUE;
        for (const s of segments) {
          const fraction = clamp(pill
            ? ((x - s.ax) * s.dx + (y - s.ay) * s.dy) / (s.size * s.size)
            : (length / 2 - s.length) / s.size, 0, 1);
          const px = s.ax + s.dx * fraction, py = s.ay + s.dy * fraction;
          const distance = pill ? Math.hypot(px - x, py - y) : Math.abs(s.length + s.size * fraction - length / 2);
          if (distance >= best) continue;
          best = distance;
          const t = (s.length + s.size * fraction) / length;
          closest = { x: px, y: py,
            dx: width ? (s.width + Math.abs(s.dx) * fraction) / width : t,
            dy: height ? (s.height + Math.abs(s.dy) * fraction) / height : t };
        }
        return closest;
      }
      function endpoint(node) {
        return node && (node.state.dx || node.state.dy) ? node.state : origin;
      }
      function drawPlate(edge) {
        if (!edge.plate) return;
        if (!edge.anchor) edge.anchor = labelAnchor(edge);
        const from = edge.frame?.offset || endpoint(edge.from), to = endpoint(edge.to);
        const dx = round(from.dx + (to.dx - from.dx) * edge.anchor.dx);
        const dy = round(from.dy + (to.dy - from.dy) * edge.anchor.dy);
        restore(edge.plate, 'transform', dx || dy ? 'translate(' + dx + ' ' + dy + ')' : edge.plateTransform);
      }
      function drawRoute(edge) {
        if (!edge.path) return;
        if (!edge.writers) edge.writers = captureRoute(edge);
        const from = edge.frame?.offset || endpoint(edge.from), to = endpoint(edge.to);
        edge.writers.forEach(write => write(from, to));
        if (from === origin && to === origin) edge.writers = null;
        drawPlate(edge);
      }
      function restoreRoute(edge) {
        if (!edge.writers) return;
        edge.writers.forEach(write => write(origin, origin));
        edge.writers = null;
      }
      // The ER renderer omits shared runs from the individual paths. Once
      // branches move independently a single trunk can no longer serve them.
      // Join the authored gaps until all branch geometry and styles return.
      function syncBranches(routes) {
        const separate = branches.some(({ edge }) => endpoint(edge.from) !== origin ||
          endpoint(edge.to) !== origin || edge.state.dashed !== edge.base.dashed);
        if (separate === unbundled) return;
        unbundled = separate;
        trunks.forEach(path => restore(path, 'visibility', separate ? 'hidden' : null));
        for (const { edge, source } of branches) {
          restoreRoute(edge);
          const d = separate ? source.replaceAll(' M ', ' L ') : source;
          edge.path.setAttribute('d', d);
          edge.hit?.querySelectorAll('path').forEach(path => path.setAttribute('d', d));
          routes.add(edge);
        }
      }
      function syncSurface() {
        // Seed both sketch passes on authored geometry. A repaint replaces
        // secondary paths, so all touched routes must capture the new passes.
        const touched = Array.from(edges.values()).filter(edge => edge.writers);
        touched.forEach(restoreRoute);
        Archify.sketchSurface.sync();
        touched.forEach(drawRoute);
        if (active()) schedulePosition();
      }
      function move(node) {
        const offset = endpoint(node);
        const translate = 'translate(' + offset.dx + ', ' + offset.dy + ')';
        restore(node.el, 'transform', offset === origin ? node.transform : translate + (node.transform ? ' ' + node.transform : ''));
        if (node.toggle) restore(node.toggle, 'transform', offset === origin ? null : translate);
      }

      function registerLabel(owner, key, text) {
        if (!text) return;
        const name = owner.el ? 'data-node-' + key : owner.plate ? 'data-edge-label' : 'data-composition-frame-label';
        const original = (owner.el || text.parentElement.closest('[data-edge-from]') || text.parentElement).getAttribute(name) || text.textContent;
        const field = {
          owner, key, text, name, original, children: Array.from(text.childNodes),
          length: text.getAttribute('textLength'), adjust: text.getAttribute('lengthAdjust')
        };
        if (owner.pill?.hasAttribute('data-pill-multiline')) {
          const pill = owner.pill;
          field.mask = Object.fromEntries(['x', 'y', 'width', 'height', 'rx', 'data-pill-multiline']
            .map(name => [name, pill.getAttribute(name)]));
          // The editor may first open in Sketch. Save the underlying SVG box.
          const saved = pill.getAttribute('data-sk-orig-pill')?.split(' ');
          if (saved) [field.mask.x, field.mask.width] = saved;
          if (pill.hasAttribute('data-read-pill')) {
            field.noteY = text.nextElementSibling.getAttribute('y');
            field.maskStyle = ['--archify-pill-x', '--archify-pill-w', '--archify-pill-h', '--archify-read-dx']
              .map(name => [name, pill.style.getPropertyValue(name)]);
          }
        }
        labels.set(text, field);
        owner[key] = field;
        owner.base[key] = original;
        if (owner.plate) owner.plateTransform = owner.plate.getAttribute('transform');
      }
      function prepareSecondLine(node) {
        // Card rows share an origin and a finite text column. Leave table
        // headers, time axes and wrapped titles alone.
        const title = node.label?.text, card = node.card;
        const column = Number(title?.dataset.cardWidth);
        if (!title || (!column && title.getAttribute('text-anchor') !== 'middle') || title.hasAttribute('transform') ||
          title.querySelectorAll('tspan[x]').length > 1 || !card.matches('rect') ||
          card.matches('.er-table, .cl-type, .tl-card') || card.height.baseVal.value < 48) return;
        const tag = title.dataset.detailAnchor === 'tag';
        const text = shape('text', {
          'data-detail': 'context', 'text-anchor': column ? 'start' : 'middle', 'font-size': 10.5,
          class: node.el.hasAttribute('data-tree-depth') ? 't-muted tree-sublabel' : 't-muted',
          x: column ? title.getAttribute('x') : card.x.baseVal.value + card.width.baseVal.value / 2,
          y: card.y.baseVal.value + card.height.baseVal.value / 2 + (tag ? Math.min(4.5, card.height.baseVal.value / 12) : 12)
        });
        if (column) {
          const right = card.x.baseVal.value + card.width.baseVal.value - 20;
          const limit = node.el.querySelector('.archify-drilldown-mark') ? Math.min(column, right - Number(text.getAttribute('x'))) : column;
          text.setAttribute('data-card-width', limit);
          if (tag) text.setAttribute('data-detail-anchor', 'stack');
        }
        registerLabel(node, 'sublabel', text);
        node.sublabel.added = true;
      }
      function createEdgeLabel(edge) {
        const part = edge.parts[0];
        const plate = shape('g', { 'data-detail': 'context' });
        for (const name of ['data-edge-from', 'data-edge-to', 'data-edge-key', 'data-edge-id', 'data-tree-ancestors']) {
          restore(plate, name, part.getAttribute(name));
        }
        const anchor = edge.anchor = labelAnchor(edge);
        const text = shape('text', { x: anchor.x, y: anchor.y + 3.5, class: 't-edge-default', 'font-size': 10, 'text-anchor': 'middle' });
        edge.pill = shape('rect', { y: anchor.y - 8, height: 16, rx: 8, class: 'c-mask c-pill c-pill-default' });
        plate.append(edge.pill, text);
        edge.plate = plate;
        edge.parts.push(plate);
        registerLabel(edge, 'label', text);
        edge.added = true;
      }
      let ruler;
      function textWidth(el, value) {
        if (!ruler) ruler = document.createElement('canvas').getContext('2d');
        ruler.font = getComputedStyle(el).font;
        return ruler.measureText(value).width;
      }
      function fitEditedMask(field, reset) {
        const { owner: { pill }, text, mask } = field;
        pill.removeAttribute('data-sk-orig-pill');
        for (const [name, value] of Object.entries(mask)) restore(pill, name, value);
        const note = field.noteY && text.nextElementSibling;
        if (note) restore(note, 'y', reset ? field.noteY : Number(text.getAttribute('y')) + 11);
        if (reset) {
          field.maskStyle?.forEach(([name, value]) => pill.style.setProperty(name, value));
          return;
        }

        pill.removeAttribute('data-pill-multiline');
        const center = Number(text.getAttribute('x'));
        const readWidth = Math.min(Number(mask.width), Math.max(30, Math.ceil(text.getComputedTextLength()) + 12));
        const width = note ? Math.max(readWidth, Math.ceil(note.getComputedTextLength()) + 12) : readWidth;
        const height = note ? 27 : 16;
        const x = center - width / 2;
        pill.setAttribute('x', x);
        pill.setAttribute('width', width);
        pill.setAttribute('y', Number(text.getAttribute('y')) - 11);
        pill.setAttribute('height', height);
        pill.setAttribute('rx', height / 2);
        // The dataflow classification keeps a separate row at full detail.
        if (note) {
          pill.style.setProperty('--archify-pill-x', x + 'px');
          pill.style.setProperty('--archify-pill-w', width + 'px');
          pill.style.setProperty('--archify-pill-h', height + 'px');
          pill.style.setProperty('--archify-read-dx', ((width - readWidth) / 2) + 'px');
        }
      }
      function fitLabel(field) {
        const { owner, text, length, adjust, key } = field;
        const box = owner.el?.querySelector(':scope > rect.c-mask') || owner.pill || owner.box;
        let limit = Number(text.dataset.cardWidth) || Number(length) || (box && box.width.baseVal.value - (owner.el ? 16 : 8));
        if (field.mask) limit = Number(field.mask.width) - 12;
        if (owner.el?.hasAttribute('data-waterfall-start')) {
          limit = Number(svg.querySelector('.wf-axis')?.getAttribute('x1')) - Number(text.getAttribute('x')) - 8;
        }
        // Measure independently of the old textLength. Never stretch a shorter replacement.
        if ((owner.added || limit > 0) && owner.state[key] !== field.original) {
          if (text.hasAttribute('data-card-width')) {
            text.removeAttribute('textLength');
            text.removeAttribute('lengthAdjust');
            if (text.getComputedTextLength() > limit) {
              text.setAttribute('textLength', limit);
              text.setAttribute('lengthAdjust', 'spacingAndGlyphs');
            }
            return;
          }
          const width = textWidth(text, text.textContent);
          if (owner.added) {
            limit = Math.min(160, Math.max(24, width));
            owner.pill.setAttribute('x', owner.anchor.x - limit / 2 - 7);
            owner.pill.setAttribute('width', limit + 14);
          }
          if (width && (length || width > limit)) {
            text.setAttribute('textLength', Math.min(width, limit));
            text.setAttribute('lengthAdjust', 'spacingAndGlyphs');
            return;
          }
        }
        restore(text, 'textLength', length);
        restore(text, 'lengthAdjust', adjust);
      }
      function alignPrimary(node, sublabel) {
        const primary = node.label.text;
        if (primary.hasAttribute('data-card-width')) {
          const tag = node.el.querySelector(':scope > text[data-detail="fine"]:not([data-node-step])');
          const tile = node.el.querySelector(':scope > [data-sigil-anchor]');
          if (tile || tag || node.sublabel.added) {
            const center = node.card.y.baseVal.value + node.card.height.baseVal.value / 2;
            if (!node.rows) node.rows = {
              y: primary.getAttribute('y'), anchor: primary.getAttribute('data-detail-anchor'),
              tag: tag?.getAttribute('y'), icon: tile?.firstElementChild.getAttribute('transform')
            };
            const reset = Boolean(sublabel) === Boolean(node.sublabel.original);
            const scale = Math.min(1, node.card.height.baseVal.value / (tag && sublabel ? 54 : 38));
            const firstLine = Number(tag?.querySelector('tspan[x]')?.getAttribute('dy') || 0);
            const titleOffset = tag && sublabel ? -12 : tag || sublabel ? -4.5 : 4;
            const y = reset ? node.rows.y : center + titleOffset * scale + firstLine;
            const anchor = reset ? node.rows.anchor : tag ? (sublabel ? 'stack' : 'tag') : sublabel ? '' : null;
            restore(primary, 'y', y);
            restore(primary, 'data-detail-anchor', anchor);
            if (tile) {
              restore(tile, 'data-detail-anchor', anchor);
              // Reading depth owns the wrapper transform, including during edit.
              const shift = reset ? '' : 'translate(0 ' + (y - node.rows.y) + ') ';
              restore(tile.firstElementChild, 'transform', shift + node.rows.icon);
            }
            if (tag) {
              const offset = sublabel ? Math.max(18, 9 + Number(tag.getAttribute('font-size'))) : 12;
              restore(tag, 'y', reset ? node.rows.tag : center + offset * scale);
            }
            return;
          }
        }
        if (node.sublabel.added) {
          restore(primary, 'transform', sublabel ? 'translate(0 -8)' : null);
          return;
        }
        if (sublabel) {
          if (node.alignment) {
            restore(primary, 'transform', node.alignment.transform);
            restore(primary, 'data-detail-anchor', node.alignment.anchor);
            node.alignment = null;
          }
          return;
        }
        // Replace the map zoom shift with SVG geometry that also survives export.
        const transform = primary.getAttribute('transform');
        node.alignment = { transform, anchor: primary.getAttribute('data-detail-anchor') };
        primary.removeAttribute('data-detail-anchor');
        const card = (node.el.querySelector(':scope > rect.c-mask') || node.el).getBBox();
        const line = primary.getBBox();
        const dy = round(card.y + card.height / 2 - line.y - line.height / 2);
        primary.setAttribute('transform', 'translate(0 ' + dy + ')' + (transform ? ' ' + transform : ''));
      }
      function writeLabel(field, value) {
        const { owner, key, text, name, original } = field;
        if (field.added) {
          if (value) owner.el.append(text);
          else text.remove();
        }
        if (owner.added && value && !owner.plate.isConnected) {
          restore(owner.plate, 'data-tree-hidden', owner.path.getAttribute('data-tree-hidden'));
          svg.append(owner.plate);
          drawPlate(owner);
        }
        if (!field.attrs) field.attrs = (owner.parts || [owner.el])
          .filter(el => owner.el || owner.path || el.hasAttribute(name))
          .map(el => [el, el.getAttribute(name)]);
        const reset = value === original;
        field.attrs.forEach(([el, before]) => restore(el, name, reset ? before : value));
        // Preserve the original positioned tspans for Reset, and keep the
        // first baseline and any authored change badge when replacing text.
        if (reset) text.replaceChildren(...field.children);
        else if (!value) text.replaceChildren();
        else {
          const line = field.children.find(child => child.nodeType === 1 && child.hasAttribute('x'));
          const target = line && !text.hasAttribute('y') ? line.cloneNode(false) : text;
          const badge = (line ? Array.from(line.children) : field.children).find(child =>
            child.nodeType === 1 && child.matches('[class*="t-change-badge"]'));
          target.replaceChildren(value);
          if (badge) target.prepend(badge.cloneNode(true));
          if (target !== text) text.replaceChildren(target);
        }
        fitLabel(field);
        if (field.mask) fitEditedMask(field, reset);
        if (owner.pill) restore(owner.pill, 'visibility', value ? owner.visibility : 'hidden');
        if (owner.added && !value) owner.plate.remove();
        if (key === 'sublabel' && owner.label) alignPrimary(owner, value);
      }
      function refreshDescription(node) {
        const title = node.el.querySelector(':scope > title');
        if (!node.description) node.description = {
          title: title && title.textContent, aria: node.el.getAttribute('aria-label'),
          evidence: node.el.getAttribute('data-source-evidence-original-label')
        };
        const fields = [node.label, node.sublabel].filter(Boolean).map(field => [field.original, node.state[field.key]]);
        if (node.context) {
          const context = node.context.parts.map(part => {
            if (!part.group) return part;
            return part.numbered ? part.group.state.label : shortName(part.group.state.label);
          }).join(' › ');
          node.el.dataset.nodeContext = context;
          fields.push([node.context.original, context]);
        }
        function describe(source) {
          if (!source) return source;
          let start = 0, out = '';
          for (const [original, value] of fields) {
            if (!original) {
              if (value) out += ' · ' + value;
              continue;
            }
            const index = source.indexOf(original, start);
            if (index < 0) continue;
            const separator = source.slice(start, index);
            if (value || !/^[, ·]+$/.test(separator)) out += separator + value;
            start = index + original.length;
          }
          return out + source.slice(start);
        }
        if (title) title.textContent = describe(node.description.title);
        restore(node.el, 'aria-label', describe(node.description.aria));
        restore(node.el, 'data-source-evidence-original-label', describe(node.description.evidence));
        Archify.finder.refreshNode(node.el);
        Archify.outline.refreshNode?.(node.el);
      }
      function setHidden(edge, hidden) {
        // Showing a renamed caption must retain its current mask geometry.
        if (!edge.opacity) edge.opacity = Array.from(edge.plate.querySelectorAll('rect, text'), el =>
          [el, el.style.opacity, el.style.getPropertyPriority('opacity')]);
        edge.opacity.forEach(([el, value, priority]) => {
          el.style.setProperty('opacity', hidden ? '0' : value, hidden ? 'important' : priority);
          if (!el.style.length) el.removeAttribute('style');
        });
      }

      // A tone changes paint only. The Finder, Legend and Passport still
      // describe the authored type (e.g. a class remains a class).
      function setTone(node, before, after) {
        if (!node.paint) {
          node.paint = [];
          for (const el of node.el.querySelectorAll(':scope > [class], :scope > [data-sigil-anchor] > [class]')) {
            for (const prefix of ['c-', 's-', 't-', 'tree-stack-', 'tl-accent-']) {
              if (el.classList.contains(prefix + before)) node.paint.push({ el, prefix });
            }
          }
          node.style = node.el.getAttribute('style');
          node.cardStyle = node.card.getAttribute('style');
        }
        for (const { el, prefix } of node.paint) el.classList.replace(prefix + before, prefix + after);
        // Domain, compartment and branch accents can have their own authored
        // hue, independent of the card's semantic class. Preserve that class.
        const family = node.card.matches('.er-table') ? 'er' : node.card.matches('.cl-type') ? 'cl' :
          node.el.hasAttribute('data-tree-depth') ? 'tree' : null;
        if (!family) return;
        if (after === node.base.tone) {
          restore(node.el, 'style', node.style);
          restore(node.card, 'style', node.cardStyle);
        } else {
          const stroke = 'var(--' + after + '-stroke)';
          node.el.style.setProperty('--' + family + '-hue', stroke);
          node.el.style.setProperty('--' + family + '-wash', 'var(--' + after + '-fill)');
          if (node.card.matches('.tree-root')) node.card.style.fill = 'color-mix(in srgb, ' + stroke + ' 60%, var(--text))';
          if (node.card.matches('.tree-leaf')) node.card.style.fill = 'var(--' + after + '-fill)';
        }
      }
      function setDashed(edge, dashed) {
        if (dashed === edge.base.dashed) restore(edge.path, 'style', edge.pathStyle);
        else edge.path.style.setProperty('stroke-dasharray', dashed ? '6 4' : 'none', 'important');
      }

      // One immutable before/after pair per affected object. Saving, history
      // and reset all use the same scalar fields as the v1 patch.
      function change(owner, fields) {
        return { owner, before: owner.state, after: { ...owner.state, ...fields } };
      }
      function differs(a, b) { return Object.keys(a).some(key => a[key] !== b[key]); }
      function edited(owner) { return differs(owner.state, owner.base); }
      function write(changes, side) {
        const routes = new Set();
        const descriptions = new Set();
        let repaint = false;
        for (const item of changes) {
          const { owner } = item;
          const before = owner.state, after = item[side];
          owner.state = after;
          if (before.dx !== after.dx || before.dy !== after.dy) {
            move(owner);
            owner.links.forEach(edge => routes.add(edge));
          }
          if (before.label !== after.label) {
            if (!owner.label) createEdgeLabel(owner);
            writeLabel(owner.label, after.label);
            if (owner.label.mask) repaint = true;
            owner.members?.forEach(node => descriptions.add(node));
          }
          if (before.sublabel !== after.sublabel) writeLabel(owner.sublabel, after.sublabel);
          if (owner.el && (before.label !== after.label || before.sublabel !== after.sublabel)) descriptions.add(owner);
          if (before.hidden !== after.hidden) setHidden(owner, after.hidden);
          if (before.tone !== after.tone) {
            setTone(owner, before.tone, after.tone);
            if (!descriptions.has(owner)) Archify.outline.refreshNode?.(owner.el);
            repaint = true;
          }
          if (before.dashed !== after.dashed) {
            setDashed(owner, after.dashed);
            repaint = true;
          }
        }
        descriptions.forEach(refreshDescription);
        if (branches.length) syncBranches(routes);
        if (composites.length) syncComposites(routes);
        routes.forEach(drawRoute);
        if (junctions.length && routes.size) syncJunctions();
        if (repaint && Archify.sketchSurface.isHandDrawn(html.dataset.preset)) syncSurface();
      }
      function patch() {
        const result = { schemaVersion: 1, diagramTitle: diagramTitle(), nodes: Object.create(null), edges: Object.create(null) };
        for (const [name, collection] of [['nodes', nodes], ['edges', edges], ['groups', groups]]) {
          collection.forEach(owner => {
            if (!edited(owner)) return;
            const entry = owner.el ? { dx: owner.state.dx, dy: owner.state.dy } : {};
            for (const [key, value] of Object.entries(owner.state)) {
              if (value !== owner.base[key]) entry[key] = value;
            }
            if (!result[name]) result[name] = Object.create(null);
            result[name][owner.id] = entry;
          });
        }
        return result;
      }
      function hasEdits(edits) {
        return !!(edits.groups || Object.keys(edits.nodes).length || Object.keys(edits.edges).length);
      }
      function updateBar(save) {
        const focused = document.activeElement;
        undoButton.disabled = !undoStack.length;
        redoButton.disabled = !redoStack.length;
        const edits = patch();
        resetButton.disabled = patchButton.disabled = copyButton.disabled = !hasEdits(edits);
        if (save) saveDraft(edits);
        // Disabling the focused control otherwise drops keyboard navigation
        // out of the dock after the last undo, redo or reset.
        if ((bar.contains(focused) || files.contains(focused)) && focused.disabled) {
          const next = focused === undoButton ? redoButton : focused === redoButton ? undoButton : doneButton;
          (next.disabled ? doneButton : next).focus({ preventScroll: true });
        }
        refreshSelection();
      }
      function commit(changes) {
        const batch = changes.filter(item => differs(item.before, item.after));
        if (!batch.length) return false;
        write(batch, 'after');
        undoStack.push(batch);
        redoStack.length = 0;
        updateBar(true);
        return true;
      }
      function step(source, destination, side) {
        if (!active() || drag || editing || !source.length) return;
        const batch = source.pop();
        write(batch, side);
        destination.push(batch);
        updateBar(true);
      }
      function undo() { step(undoStack, redoStack, 'before'); }
      function redo() { step(redoStack, undoStack, 'after'); }
      function reset() {
        if (!active()) return;
        finishText(false);
        cancelDrag();
        clearSelection();
        closePopover();
        const all = [...nodes.values(), ...edges.values(), ...groups.values()];
        write(all.filter(edited).map(owner => change(owner, owner.base)), 'after');
        undoStack.length = redoStack.length = 0;
        updateBar(true);
      }

      // Treat files and browser storage alike. Resolve and validate every
      // target before touching the first node, including on fixed layouts.
      function record(value) {
        return value && typeof value === 'object' && [null, Object.prototype].includes(Object.getPrototypeOf(value));
      }
      function validText(owner, key, value) {
        return typeof value === 'string' && value.length <= input.maxLength &&
          !/[\u0000-\u001f\u007f\ud800-\udfff\ufffe\uffff]/u.test(value) &&
          (value.trim().length > 0 || (value === '' && (key === 'sublabel' || !!owner.path)));
      }
      function readPatch(data) {
        if (!record(data) || data.schemaVersion !== 1 || data.diagramTitle !== diagramTitle() ||
          Object.keys(data).some(key => !['schemaVersion', 'diagramTitle', 'nodes', 'edges', 'groups'].includes(key))) return null;
        const changes = [];
        for (const [entries, collection] of [[data.nodes, nodes], [data.edges, edges], [data.groups === undefined ? {} : data.groups, groups]]) {
          if (!record(entries)) return null;
          for (const [id, fields] of Object.entries(entries)) {
            const owner = collection.get(id);
            if (!owner || !record(fields) || (collection === edges && !owner.path)) return null;
            for (const [key, value] of Object.entries(fields)) {
              if (!Object.hasOwn(owner.base, key)) return null;
              if (key === 'dx' || key === 'dy') {
                if (!Number.isFinite(value) || (fixedLayout && value !== 0)) return null;
              } else if (key === 'tone') {
                if (!tones.includes(value)) return null;
              } else if (key === 'dashed' || key === 'hidden') {
                if (typeof value !== 'boolean' || !owner.path) return null;
              } else if (!validText(owner, key, value)) return null;
            }
            const item = change(owner, fields);
            if (owner.el && (item.after.dx || item.after.dy)) {
              const { dx, dy } = item.after;
              const box = bounds(owner.card);
              const view = svg.viewBox.baseVal;
              if (!box || box.left + dx - owner.state.dx < view.x || box.right + dx - owner.state.dx > view.x + view.width ||
                box.top + dy - owner.state.dy < view.y || box.bottom + dy - owner.state.dy > view.y + view.height) return null;
            }
            // Older v1 patches can clear and hide the same authored plate.
            if (item.after.hidden && !item.after.label && !owner.plate) return null;
            changes.push(item);
          }
        }
        return changes;
      }
      function applyPatch(data) {
        if (!active() || drag || editing) return false;
        let changes;
        try { changes = readPatch(typeof data === 'string' ? JSON.parse(data) : data); }
        catch (_) { return false; }
        if (!changes) return false;
        commit(changes);
        return true;
      }
      function storageKey() {
        // Ignore camera, theme, preset and URL query. Include the authored
        // topology, labels and coordinates so a re-render at the same path
        // cannot silently inherit an unrelated layout.
        const source = JSON.stringify([location.pathname, diagramTitle(), svg.getAttribute('viewBox'),
          Array.from(nodes.values(), n => [n.id, n.base, ...['x', 'y', 'width', 'height'].map(k => n.card.getAttribute(k))]),
          Array.from(edges.values(), e => [e.id, e.from?.id, e.to?.id, e.base, e.points]),
          Array.from(groups.values(), g => [g.id, g.base])]);
        let hash = 2166136261;
        for (let i = 0; i < source.length; i++) hash = Math.imul(hash ^ source.charCodeAt(i), 16777619);
        return 'archify:direct-edit:1:' + source.length + ':' + (hash >>> 0).toString(36);
      }
      function showNextDraft() {
        pendingDraft = otherDrafts.shift();
        draft.hidden = !pendingDraft;
        schedulePosition();
      }
      function offerDraft() {
        if (pendingDraft) draft.hidden = false;
        if (pendingDraft || undoStack.length || redoStack.length) return;
        try {
          // Each open document writes only its own slot, even when two tabs
          // enter Edit before either saves. Also read the original unsuffixed key.
          ownKey ??= draftKey + ':' + crypto.getRandomValues(new Uint32Array(4)).join('-');
          for (const key of Object.keys(localStorage)) {
            if (key === ownKey || (key !== draftKey && !key.startsWith(draftKey + ':'))) continue;
            const raw = localStorage.getItem(key);
            let data;
            try { data = JSON.parse(raw); } catch (_) { continue; }
            const saved = data?.pending || data?.current || data;
            if (!readPatch(saved)?.length) continue;
            otherDrafts.push({ key, raw, saved, waitingFor: data.waitingFor });
            if (data.pending && readPatch(data.current)?.length) {
              otherDrafts.push({ key, raw, saved: data.current, waitingFor: key });
            }
          }
          // Resume work started alongside an unanswered offer. Independent
          // tabs have no such link and each requires an explicit choice.
          const [first, second] = otherDrafts;
          let current;
          if (otherDrafts.length === 2) {
            if (second.waitingFor === first.key) current = otherDrafts.pop();
            else if (first.waitingFor === second.key) current = otherDrafts.shift();
          }
          showNextDraft();
          if (current && applyPatch(current.saved) && current.key !== pendingDraft.key && saveDraft(patch())) {
            forgetDraft(current);
          }
        } catch (_) { /* Storage is optional, including for file: URLs. */ }
      }
      function forgetDraft({ key, raw }) {
        try {
          if (localStorage.getItem(key) === raw) localStorage.removeItem(key);
        } catch (_) { /* Another tab may still own this draft. */ }
      }
      function saveDraft(edits) {
        if (!ownKey) return;
        try {
          if (hasEdits(edits)) {
            const saved = pendingDraft ? { waitingFor: pendingDraft.key, current: edits } : edits;
            localStorage.setItem(ownKey, JSON.stringify(saved));
          } else localStorage.removeItem(ownKey);
          return true;
        } catch (_) { /* Copy and download remain available. */ }
      }
      function resolveDraft(restore) {
        if (!pendingDraft) return;
        const previous = pendingDraft;
        pendingDraft = null;
        draft.hidden = true;
        if (restore && !applyPatch(previous.saved)) {
          pendingDraft = previous;
          draft.hidden = false;
          notify(message('invalid'));
          return;
        }
        showNextDraft();
        if (saveDraft(patch()) || !restore) forgetDraft(previous);
        doneButton.focus({ preventScroll: true });
      }

      // Read layout once when a click becomes a drag, then preview from
      // the same origin in diagram units on every animation frame.
      function bounds(el) {
        const box = Archify.view.diagramBounds(el);
        if (!box) return null;
        return { left: round(box.left), top: round(box.top), right: round(box.right), bottom: round(box.bottom) };
      }
      function union(boxes) {
        return {
          left: Math.min(...boxes.map(b => b.left)), right: Math.max(...boxes.map(b => b.right)),
          top: Math.min(...boxes.map(b => b.top)), bottom: Math.max(...boxes.map(b => b.bottom))
        };
      }
      function measure(node) {
        const card = bounds(node.card);
        const outer = union([bounds(node.el), node.toggle && bounds(node.toggle), card].filter(Boolean));
        return { node, card, outer, before: node.state };
      }
      function limits(box) {
        const view = svg.viewBox.baseVal;
        return {
          left: Math.min(0, view.x + 4 - box.left), right: Math.max(0, view.x + view.width - box.right - 4),
          top: Math.min(0, view.y + 4 - box.top), bottom: Math.max(0, view.y + view.height - box.bottom - 4)
        };
      }
      function translate(items, dx, dy) {
        return items.map(({ node, before }) => ({
          owner: node, before, after: { ...before, dx: round(before.dx + dx), dy: round(before.dy + dy) }
        }));
      }
      function nudge(dx, dy) {
        const items = Array.from(selection, measure);
        const limit = limits(union(items.map(item => item.outer)));
        commit(translate(items, clamp(dx, limit.left, limit.right), clamp(dy, limit.top, limit.bottom)));
      }
      function align(action) {
        if (fixedLayout || drag || selection.size < 2) return;
        const vertical = action.endsWith('-y');
        const first = vertical ? 'top' : 'left', last = vertical ? 'bottom' : 'right';
        const items = Array.from(selection, measure).sort((a, b) => a.card[first] - b.card[first]);
        const box = union(items.map(item => item.card));
        const size = card => card[last] - card[first];
        const gap = (size(box) - items.reduce((sum, item) => sum + size(item.card), 0)) / (items.length - 1);
        let cursor = box[first];
        commit(items.map(item => {
          const { card, outer } = item;
          const limit = limits(outer);
          let target = box[first];
          if (action.startsWith('center')) target += (size(box) - size(card)) / 2;
          if (action.startsWith('distribute')) {
            target = cursor;
            cursor += size(card) + gap;
          }
          const delta = clamp(target - card[first], limit[first], limit[last]);
          return translate([item], vertical ? 0 : delta, vertical ? delta : 0)[0];
        }));
      }
      function anchors(box, axis) {
        const a = axis === 'x' ? box.left : box.top;
        const b = axis === 'x' ? box.right : box.bottom;
        return [a, (a + b) / 2, b];
      }
      function snap(axis, delta) {
        const { box, peers, scale, limit } = drag;
        const vertical = axis === 'x';
        const low = vertical ? limit.left : limit.top, high = vertical ? limit.right : limit.bottom;
        let best = null;
        const moving = anchors(box, axis);
        for (const peer of peers) {
          for (const [i, mark] of peer[axis].entries()) {
            for (const [j, start] of moving.entries()) {
              // Center-to-edge snaps are especially sticky in dense trees.
              if ((i === 1) !== (j === 1)) continue;
              const next = mark - start;
              const distance = Math.abs(next - delta) * scale;
              if (distance > 4 || next < low || next > high) continue;
              // Prefer matching centers or like edges when distances tie.
              const score = distance + (i === j ? 0 : 0.1);
              if (!best || score < best.score) best = { delta: next, mark, score };
            }
          }
        }
        return best;
      }
      function guide(axis, match, crossDelta) {
        const vertical = axis === 'x';
        const a = vertical ? 'top' : 'left', b = vertical ? 'bottom' : 'right';
        let start = drag.box[a] + crossDelta, end = drag.box[b] + crossDelta;
        for (const peer of drag.peers) {
          if (!peer[axis].includes(match.mark)) continue;
          start = Math.min(start, peer.box[a]);
          end = Math.max(end, peer.box[b]);
        }
        start -= 8 / drag.scale;
        end += 8 / drag.scale;
        const line = shape('line', vertical
          ? { x1: match.mark, x2: match.mark, y1: start, y2: end }
          : { y1: match.mark, y2: match.mark, x1: start, x2: end });
        line.dataset.editGuide = axis;
        guides.append(line);
      }
      function selectNodes(list, focus) {
        selectedEdge = null;
        selection.clear();
        list.forEach(node => selection.add(node));
        if (focus) (selection.has(focus) ? focus.el : selection.values().next().value?.el || doneButton).focus({ preventScroll: true });
        refreshSelection();
      }
      function selectEdge(edge) {
        selection.clear();
        selectedEdge = edge;
        refreshSelection();
        (edge.hit || byId('edit-label')).focus({ preventScroll: true });
      }
      function clearSelection() {
        selection.clear();
        selectedEdge = null;
        refreshSelection();
      }
      function drawRings(boxes) {
        rings.removeAttribute('transform');
        rings.replaceChildren(...boxes.map(box => shape('rect', {
          x: box.left - 4, y: box.top - 4,
          width: box.right - box.left + 8, height: box.bottom - box.top + 8, rx: 10
        })));
      }
      function refreshSelection() {
        if (!active() || drag?.moved) return;
        const previous = popup;
        popup = null;
        const node = selection.values().next().value;
        const edge = selectedEdge;
        if (edge?.path) {
          rings.replaceChildren(shape('path', { d: edge.path.getAttribute('d') }));
          visibility.disabled = !edge.state.label;
          visibility.textContent = message(edge.state.hidden ? 'show' : 'hide');
          styleButton.setAttribute('aria-pressed', String(edge.state.dashed));
          byId('edit-line-style').textContent = message(edge.state.dashed ? 'dashed' : 'solid');
          byId('edit-reset-edge').disabled = !edited(edge);
          popup = edgePanel;
        } else {
          drawRings(Array.from(selection, n => bounds(n.card)).filter(Boolean));
          if (selection.size > 1) {
            byId('edit-count').textContent = selection.size;
            alignPanel.querySelectorAll('[data-align^="distribute"]').forEach(btn => { btn.disabled = selection.size < 3; });
            popup = alignPanel;
          } else if (node) {
            toneButton.hidden = !node.state.tone;
            toneButton.style.setProperty('--tone', 'var(--' + node.state.tone + '-stroke)');
            for (const btn of swatches.children) btn.setAttribute('aria-pressed', String(btn.dataset.tone === node.state.tone));
            byId('edit-reset-node').disabled = !edited(node);
            popup = nodePanel;
          }
        }
        if (previous && previous !== popup) previous.hidden = true;
        if (popup) popup.hidden = !!(editing || popover);
        positionEditor();
      }
      function hit(event) {
        const target = event.target;
        const node = nodes.get(target.closest('g[data-node-id]')?.dataset.nodeId);
        let field = labels.get(target.closest('text'));
        const rail = target.closest('[data-relationship-hit-key]');
        const part = target.closest('[data-edge-from]');
        let edge = edges.get(rail ? rail.dataset.relationshipId || rail.dataset.relationshipHitKey : part && edgeId(part));
        if (edge?.labelOwner && !edge.state.label) edge = edge.labelOwner;
        if (edge && !field && (edge.plate?.contains(target) || rail && edge.pill && inside(edge.pill.getBoundingClientRect(), event))) {
          field = edge.label;
        }
        return { node, edge, field };
      }
      function inside(box, event) {
        return event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top && event.clientY <= box.bottom;
      }
      function startDrag(event) {
        if (event.button !== 0 || !event.isPrimary || drag) return;
        if (space) { space = true; return; }
        finishText(true);
        const { node, edge, field } = hit(event);
        const marqueeDrag = !node && !edge && !field && event.shiftKey && !fixedLayout;
        if (!node && !edge && !field && !marqueeDrag) {
          clearSelection();
          return; // Empty canvas remains available to the camera.
        }
        event.stopPropagation();
        // On time-based layouts, wait for a tap before selecting. A native
        // swipe across a participant should not leave an editor behind.
        if (fixedLayout && event.pointerType === 'touch') return;
        event.preventDefault();
        if (edge) return selectEdge(edge);
        if (!node && !marqueeDrag) return clearSelection();
        if (fixedLayout) return selectNodes([node], node);
        const toggle = node && event.shiftKey && selection.has(node);
        if (node && !selection.has(node)) selectNodes(event.shiftKey ? [...selection, node] : [node], node);
        else if (node) node.el.focus({ preventScroll: true });
        const inverse = svg.getScreenCTM().inverse();
        const start = new DOMPoint(event.clientX, event.clientY).matrixTransform(inverse);
        drag = {
          node, toggle, inverse, start, scale: 1 / Math.hypot(inverse.a, inverse.b),
          pointer: event.pointerId, target: event.target, last: event
        };
        // Capture the actual text/tspan to preserve native double clicks.
        event.target.setPointerCapture(event.pointerId);
      }
      function measureDrag() {
        drag.peers = [];
        nodes.forEach(candidate => {
          if (selection.has(candidate) || candidate.el.hasAttribute('data-tree-hidden')) return;
          const box = bounds(candidate.card);
          if (box) drag.peers.push({ node: candidate, box, x: anchors(box, 'x'), y: anchors(box, 'y') });
        });
        drag.items = Array.from(selection, measure);
        if (drag.node) {
          drag.box = union(drag.items.map(item => item.card));
          drag.limit = limits(union(drag.items.map(item => item.outer)));
        }
      }
      function previewDrag() {
        const { last, inverse, start, node, scale } = drag;
        drag.frame = 0;
        const point = new DOMPoint(last.clientX, last.clientY).matrixTransform(inverse);
        let dx = point.x - start.x, dy = point.y - start.y;
        if (!drag.moved && Math.hypot(dx, dy) * scale < 3) return;
        if (!drag.moved) {
          measureDrag();
          drag.moved = true;
          html.dataset.directEdit = node ? 'dragging' : 'marquee';
          if (popup) popup.hidden = true;
        }
        const { items, limit } = drag;
        if (!node) {
          const left = Math.min(point.x, start.x), top = Math.min(point.y, start.y);
          const right = Math.max(point.x, start.x), bottom = Math.max(point.y, start.y);
          marquee.replaceChildren(shape('rect', { x: left, y: top, width: right - left, height: bottom - top }));
          drag.matches = drag.peers.filter(({ box }) => box.right >= left && box.left <= right && box.bottom >= top && box.top <= bottom);
          drawRings([...items.map(item => item.card), ...drag.matches.map(peer => peer.box)]);
          return;
        }
        guides.replaceChildren();
        if (!last.altKey && last.shiftKey) {
          const { before } = items.find(item => item.node === node);
          dx = Math.round((before.dx + dx) / 8) * 8 - before.dx;
          dy = Math.round((before.dy + dy) / 8) * 8 - before.dy;
        } else if (!last.altKey) {
          const x = snap('x', dx), y = snap('y', dy);
          if (x) dx = x.delta;
          if (y) dy = y.delta;
          if (x) guide('x', x, dy);
          if (y) guide('y', y, dx);
        }
        dx = clamp(dx, limit.left, limit.right);
        dy = clamp(dy, limit.top, limit.bottom);
        rings.setAttribute('transform', 'translate(' + dx + ' ' + dy + ')');
        drag.changes = translate(items, dx, dy);
        write(drag.changes, 'after');
      }
      function queueDrag(event) {
        if (!drag || drag.pointer !== event.pointerId) return;
        drag.last = event;
        if (!drag.frame) drag.frame = requestAnimationFrame(previewDrag);
      }
      function endDrag(event) {
        if (!drag || (event && drag.pointer !== event.pointerId)) return;
        const save = event?.type === 'pointerup';
        if (drag.frame) cancelAnimationFrame(drag.frame);
        if (save) {
          drag.last = event;
          previewDrag();
        }
        const { node, toggle, changes, target, pointer, matches, moved } = drag;
        drag = null;
        if (moved) {
          html.dataset.directEdit = 'movable';
          guides.replaceChildren();
          marquee.replaceChildren();
        }
        if (target.hasPointerCapture(pointer)) target.releasePointerCapture(pointer);
        if (changes) {
          if (save && commit(changes)) return;
          if (!save) write(changes, 'before');
        } else if (save && matches) {
          return selectNodes([...selection, ...matches.map(peer => peer.node)], matches[0]?.node || selection.values().next().value);
        } else if (save && node && !moved) {
          if (toggle) return selectNodes([...selection].filter(other => other !== node), node);
          if (!event.shiftKey && selection.size > 1) selectNodes([node], node);
          return;
        }
        refreshSelection();
      }
      function cancelDrag() { endDrag(null); }

      // Panels live outside the SVG and follow both the camera and the
      // visual viewport (including a phone's on-screen keyboard).
      function edgeRect(edge) {
        if (edge.plate?.isConnected && edge.pill) return edge.pill.getBoundingClientRect();
        const path = edge.path;
        const mid = path.getPointAtLength(path.getTotalLength() / 2).matrixTransform(path.getScreenCTM());
        return new DOMRect(mid.x - 4, mid.y - 4, 8, 8);
      }
      function positionEditor() {
        if (!active() || drag?.moved) return;
        const viewport = window.visualViewport;
        const left = (viewport?.offsetLeft || 0) + 8, top = (viewport?.offsetTop || 0) + 8;
        const right = left + (viewport?.width || innerWidth) - 16, bottom = top + (viewport?.height || innerHeight) - 16;
        function place(control, anchor, avoid = []) {
          const w = control.offsetWidth, h = control.offsetHeight;
          const x = (anchor.left + anchor.right - w) / 2;
          const y = (anchor.top + anchor.bottom - h) / 2;
          const above = anchor.top - h - 12, below = anchor.bottom + 12;
          const choices = control === input ? [[x, y]] : [[x, above], [x, below]];
          if (control === popup) {
            // Slide just past the label/card blocking the preferred slot.
            // Try only nearby obstacles so placement stays local on large maps.
            const cx = clamp(x, left, right - w);
            for (const box of avoid) {
              if (box === anchor || box.right < cx || box.left > cx + w) continue;
              for (const cy of [above, below]) {
                if (box.top > cy + h + 6 || box.bottom < cy - 6) continue;
                choices.push([box.left - w - 8, cy], [box.right + 8, cy]);
                choices.push([x, box.top - h - 8], [x, box.bottom + 8]);
              }
            }
            choices.push([anchor.right + 12, y], [anchor.left - w - 12, y]);
          }
          let best = Number.MAX_VALUE, position;
          for (const [px, py] of choices) {
            const cx = clamp(px, left, right - w), cy = clamp(py, top, bottom - h);
            let cost = Math.abs(x - cx) + 2 * Math.min(Math.abs(above - cy), Math.abs(below - cy));
            for (const box of avoid) {
              const dx = Math.min(cx + w, box.right + 4) - Math.max(cx, box.left - 4);
              const dy = Math.min(cy + h, box.bottom + 4) - Math.max(cy, box.top - 4);
              if (dx > 0 && dy > 0) cost += dx * dy * (box === anchor ? 100 : 1);
            }
            if (cost < best) {
              position = [cx, cy];
              best = cost;
            }
            if (!cost) break;
          }
          control.style.left = Math.round(position[0]) + 'px';
          control.style.top = Math.round(position[1]) + 'px';
        }
        const dock = bar.parentElement.getBoundingClientRect();
        if (popover) {
          if (popover === help) {
            const header = document.querySelector('.header').getBoundingClientRect();
            const room = Math.max(dock.top - Math.max(top, header.bottom + 4), bottom - dock.bottom);
            help.style.maxHeight = Math.min(bottom - top, Math.max(120, room - 12)) + 'px';
          }
          place(popover, dock, [dock]);
        }
        if (!draft.hidden) place(draft, dock, [dock]);
        if (!status.hidden) place(status, draft.hidden ? dock : draft.getBoundingClientRect(), [dock]);
        if (editing) {
          const { owner, key, text } = editing;
          const rect = owner.state[key] ? text.getBoundingClientRect() :
            owner.path ? edgeRect(owner) : owner.card.getBoundingClientRect();
          const anchor = text.isConnected ? text : owner.el || owner.path;
          const style = getComputedStyle(anchor);
          const matrix = anchor.getScreenCTM();
          input.style.fontFamily = style.fontFamily;
          input.style.fontWeight = style.fontWeight;
          input.style.fontStyle = style.fontStyle;
          input.style.textAlign = text.hasAttribute('data-card-width') ? 'start' : '';
          input.style.fontSize = clamp((parseFloat(style.fontSize) || 12) * Math.hypot(matrix.c, matrix.d), compact?.matches ? 16 : 13, 36) + 'px';
          const minimum = owner.card ? clamp(owner.card.getBoundingClientRect().width - 16, 128, 300) : 128;
          input.style.width = Math.min(right - left, Math.max(minimum, rect.width + 16, textWidth(input, input.value) + 24)) + 'px';
          place(input, rect);
        } else if (popup && !popup.hidden) {
          const rect = selectedEdge ? edgeRect(selectedEdge) : rings.getBoundingClientRect();
          const canvas = svg.parentElement.getBoundingClientRect();
          const visible = rect.right >= Math.max(left, canvas.left) && rect.left <= Math.min(right, canvas.right) &&
            rect.bottom >= Math.max(top, canvas.top) && rect.top <= Math.min(bottom, canvas.bottom);
          popup.style.visibility = visible ? '' : 'hidden';
          if (!visible) return;
          const avoid = [rect, dock, document.querySelector('.toolbar').getBoundingClientRect(), document.querySelector('.header').getBoundingClientRect()];
          const legend = svg.querySelector('[data-legend]');
          if (legend) avoid.push(legend.getBoundingClientRect());
          if (!draft.hidden) avoid.push(draft.getBoundingClientRect());
          if (!status.hidden) avoid.push(status.getBoundingClientRect());
          nodes.forEach(node => { if (!selection.has(node)) avoid.push(node.card.getBoundingClientRect()); });
          groups.forEach(group => avoid.push(group.label.text.getBoundingClientRect()));
          edges.forEach(edge => { if (edge.pill && !edge.state.hidden && edge.state.label) avoid.push(edge.pill.getBoundingClientRect()); });
          place(popup, rect, avoid);
        }
      }
      function schedulePosition() {
        if (!positionFrame && active() && (editing || popup || popover || !draft.hidden || !status.hidden)) {
          positionFrame = requestAnimationFrame(() => {
            positionFrame = 0;
            positionEditor();
          });
        }
      }
      function showSwatches(open) {
        swatches.hidden = !open;
        toneButton.setAttribute('aria-expanded', String(open));
      }
      function closePopover() {
        if (popover) {
          popover.hidden = true;
          const trigger = byId(popover === help ? 'edit-help' : 'edit-files');
          trigger.setAttribute('aria-expanded', 'false');
          if (popover.contains(document.activeElement)) trigger.focus({ preventScroll: true });
          popover = null;
        }
        if (popup && !editing && !drag?.moved) popup.hidden = false;
        if (pendingDraft) draft.hidden = false;
      }
      function togglePopover(panel) {
        const open = popover !== panel;
        closePopover();
        if (open) {
          showSwatches(false);
          if (popup) popup.hidden = true;
          draft.hidden = true;
          status.hidden = true;
          popover = panel;
          panel.hidden = false;
          byId(panel === help ? 'edit-help' : 'edit-files').setAttribute('aria-expanded', 'true');
          (panel === files ? panel.querySelector('button:enabled') : panel).focus({ preventScroll: true });
        }
        positionEditor();
      }
      function layoutBar() {
        closePopover();
        const trigger = byId('edit-files');
        const collapse = compact?.matches || svg.clientHeight > innerHeight;
        trigger.hidden = !collapse;
        // Use the very same controls and listeners in the mobile file menu.
        if (collapse) files.append(copyButton, patchButton, importButton);
        else trigger.before(copyButton, patchButton, importButton);
        schedulePosition();
      }
      function notify(text) {
        status.textContent = text;
        status.hidden = false;
        positionEditor();
        clearTimeout(statusTimer);
        statusTimer = setTimeout(() => { status.hidden = true; }, 2400);
      }

      function startText(field) {
        if (!field || !active() || drag) return;
        closePopover();
        showSwatches(false);
        if (popup) popup.hidden = true;
        editing = field;
        input.value = field.owner.state[field.key];
        input.hidden = false;
        positionEditor();
        input.focus({ preventScroll: true });
        input.select();
      }
      function finishText(save) {
        if (!editing) return;
        const { owner, key } = editing;
        editing = null;
        input.hidden = true;
        const value = input.value.trim();
        if (save && validText(owner, key, value) && value !== owner.state[key]) {
          const fields = { [key]: value };
          if (owner.path && !value) fields.hidden = false;
          commit([change(owner, fields)]);
        } else refreshSelection();
      }
      function handleClick(event) {
        event.preventDefault();
        event.stopPropagation();
        const { node, edge, field } = hit(event);
        if (event.type === 'click' && event.detail !== 0) {
          if (fixedLayout && event.pointerType === 'touch') {
            if (edge) selectEdge(edge);
            else if (node) selectNodes([node], node);
          }
          return;
        }
        if (edge && !edge.label) createEdgeLabel(edge);
        if (node && !selection.has(node)) selectNodes([node], node);
        startText(field || edge?.label || (node?.state.sublabel === '' && !node.sublabel.added ? node.sublabel : node?.label));
      }
      function handleKey(event) {
        if (event.isComposing || event.keyCode === 229 || event.defaultPrevented) return;
        const { target } = event;
        const key = event.key.toLowerCase();
        if (target === input && editing) {
          const { owner } = editing;
          if (key === 'tab' && owner.el && owner.sublabel &&
            (event.shiftKey ? editing === owner.sublabel : editing === owner.label)) {
            event.preventDefault();
            finishText(true);
            startText(event.shiftKey ? owner.label : owner.sublabel);
          } else if (key === 'enter' || key === 'escape') {
            event.preventDefault();
            finishText(key === 'enter');
            (owner.el || owner.hit || doneButton).focus({ preventScroll: true });
          }
          return;
        }
        if (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
        if (drag) {
          if (key === 'escape') cancelDrag();
          else if (key === 'alt' || key === 'shift') updateModifiers(event);
          event.preventDefault();
          return;
        }
        if (event.altKey) return;
        if (event.metaKey || event.ctrlKey) {
          if (key === 'z') {
            event.preventDefault();
            if (event.shiftKey) redo();
            else undo();
          }
          return;
        }
        if (Archify.preset.isOpen() || Archify.exportMenu.isOpen()) return;
        if (key === 'escape') {
          event.preventDefault();
          if (popover) closePopover();
          else if (!swatches.hidden) {
            showSwatches(false);
            toneButton.focus({ preventScroll: true });
            positionEditor();
          } else exit();
        } else if (key === '?') {
          event.preventDefault();
          togglePopover(help);
        } else if (['r', 'm', 'l', 'f', '/'].includes(key)) {
          exit();
        } else if (key === ' ') {
          if (!event.repeat) space = target;
          html.dataset.editPan = '';
          event.preventDefault();
          event.stopPropagation();
        } else {
          const node = nodes.get(target.closest('g[data-node-id]')?.dataset.nodeId);
          const rail = target.closest('[data-relationship-hit-key]');
          const delta = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[key];
          if (delta && swatches.contains(target)) {
            event.preventDefault();
            event.stopPropagation();
            const options = Array.from(swatches.children);
            options[(options.indexOf(target) + delta[0] + delta[1] + options.length) % options.length].focus({ preventScroll: true });
          } else if (delta && selection.size && (node || popup?.contains(target) || target === document.body)) {
            event.preventDefault();
            event.stopPropagation();
            const amount = event.shiftKey ? 8 : 1;
            if (!fixedLayout) nudge(delta[0] * amount, delta[1] * amount);
          } else if (key === 'enter' && (node || rail)) {
            event.preventDefault();
            event.stopPropagation();
            if (node) startText(event.shiftKey && node.sublabel || node.label);
            else if (selectedEdge) byId('edit-label').click();
          } else if (rail && delta) {
            event.stopPropagation();
            event.preventDefault();
            const targets = Array.from(edges.values(), edge => !edge.labelOwner && edge.hit).filter(Boolean);
            targets[(targets.indexOf(rail) + delta[0] + delta[1] + targets.length) % targets.length]?.focus();
          }
        }
      }
      function updateModifiers(event) {
        if (!drag) return;
        const { clientX, clientY, pointerId } = drag.last;
        queueDrag({ clientX, clientY, pointerId, shiftKey: event.shiftKey, altKey: event.altKey });
      }
      function releaseSpace(event) {
        const target = space;
        space = false;
        delete html.dataset.editPan;
        if (event && target && target !== true && target === document.activeElement) {
          if (target.matches('button')) target.click();
          else if (selectedEdge) byId('edit-label').click();
          else startText(nodes.get(target.closest('g[data-node-id]')?.dataset.nodeId)?.label);
        }
      }
      function handleFocus(event) {
        event.stopPropagation();
        const { node, edge } = hit(event);
        if (node && !selection.has(node)) selectNodes([node]);
        if (edge && edge !== selectedEdge) selectEdge(edge);
      }
      function outside(event) {
        const target = event.target;
        if (!nodePanel.contains(target) && !swatches.hidden) {
          showSwatches(false);
          schedulePosition();
        }
        if (!target.closest('#edit-help, #edit-files') && !popover?.contains(target)) closePopover();
        if (!target.closest('.edit-panel, .diagram-nav, #direct-edit-input, .diagram-container > svg') && !space) clearSelection();
      }
      function enter() {
        if (active() || button.hidden || (typeof window.matchMedia === 'function' && window.matchMedia('print').matches)) return active();
        const close = { restoreFocus: false, preserveView: true };
        if (Archify.exportMenu.isOpen()) Archify.exportMenu.close(false);
        if (Archify.preset.isOpen()) Archify.preset.close(false);
        if (Archify.guide.isOpen()) Archify.guide.close(close);
        if (Archify.finder.isOpen()) Archify.finder.close(close);
        if (Archify.radar.isOpen()) Archify.radar.close(close);
        if (Archify.routeProbe.active()) Archify.routeProbe.clear(close);
        if (Archify.semanticLens.isOpen()) Archify.semanticLens.close(close);
        if (Archify.semanticLens.active()) Archify.semanticLens.clear(close);
        Archify.semanticLens.clearPreview();
        Archify.focus.clear({ preserveView: true, updateUrl: !!Archify.focus.active() });
        if (!nodes.size) indexDiagram();
        session = new AbortController();
        const capture = { capture: true, signal: session.signal };
        const stop = event => event.stopPropagation();
        svg.addEventListener('pointerover', stop, capture);
        svg.addEventListener('focusin', handleFocus, capture);
        svg.addEventListener('pointerdown', startDrag, capture);
        svg.addEventListener('pointermove', queueDrag, capture);
        svg.addEventListener('pointerup', endDrag, capture);
        svg.addEventListener('pointercancel', endDrag, capture);
        svg.addEventListener('lostpointercapture', endDrag, capture);
        svg.addEventListener('click', handleClick, capture);
        svg.addEventListener('dblclick', handleClick, capture);
        document.addEventListener('keydown', handleKey, capture);
        document.addEventListener('keyup', event => {
          if (event.key === ' ') releaseSpace(event);
          if (event.key === 'Alt' || event.key === 'Shift') updateModifiers(event);
        }, capture);
        document.addEventListener('pointerdown', outside, capture);
        window.addEventListener('resize', schedulePosition, capture);
        window.addEventListener('scroll', schedulePosition, capture);
        window.visualViewport?.addEventListener('resize', schedulePosition, capture);
        window.visualViewport?.addEventListener('scroll', schedulePosition, capture);
        compact?.addEventListener?.('change', layoutBar, capture);
        window.addEventListener('blur', () => { releaseSpace(); cancelDrag(); }, { signal: session.signal });
        window.addEventListener('pagehide', () => finishText(true), { signal: session.signal });
        html.dataset.directEdit = fixedLayout ? 'labels' : 'movable';
        overlay = shape('g', { 'data-edit-overlay': '', class: 'no-print', 'aria-hidden': 'true', 'pointer-events': 'none' });
        rings = shape('g', { 'data-edit-selection': '' });
        guides = shape('g', {});
        marquee = shape('g', { 'data-edit-marquee': '' });
        overlay.append(rings, guides, marquee);
        svg.append(overlay);
        button.setAttribute('aria-pressed', 'true');
        byId('edit-locked').hidden = !fixedLayout;
        bar.hidden = false;
        layoutBar();
        offerDraft();
        updateBar();
        doneButton.focus({ preventScroll: true });
        return true;
      }
      function exit() {
        if (!active()) return false;
        finishText(true);
        cancelDrag();
        releaseSpace();
        showSwatches(false);
        closePopover();
        clearSelection();
        clearTimeout(statusTimer);
        status.hidden = draft.hidden = true;
        if (positionFrame) cancelAnimationFrame(positionFrame);
        positionFrame = 0;
        overlay.remove();
        session.abort();
        session = null;
        delete html.dataset.directEdit;
        button.setAttribute('aria-pressed', 'false');
        bar.hidden = true;
        button.focus({ preventScroll: true });
        return false;
      }
      function toggle() { return active() ? exit() : enter(); }

      button.hidden = window.self !== window.top || html.dataset.embed === 'true' || !svg.querySelector('g[data-node-id]');
      button.addEventListener('click', toggle);
      undoButton.addEventListener('click', undo);
      redoButton.addEventListener('click', redo);
      resetButton.addEventListener('click', reset);
      doneButton.addEventListener('click', exit);
      input.addEventListener('blur', () => finishText(true));
      input.addEventListener('input', schedulePosition);
      byId('edit-help').addEventListener('click', () => togglePopover(help));
      byId('edit-files').addEventListener('click', () => togglePopover(files));
      patchButton.addEventListener('click', closePopover);
      copyButton.addEventListener('click', async () => {
        const current = session;
        const copied = await copyReaderText(JSON.stringify(patch(), null, 2) + '\n');
        if (current && session === current) {
          closePopover();
          notify(viewerText(copied ? 'viewer.common.copied' : 'viewer.common.copyFailed'));
        }
      });
      importButton.addEventListener('click', () => {
        closePopover();
        file.click();
      });
      file.addEventListener('change', async () => {
        const current = session;
        const selected = file.files[0];
        file.value = '';
        if (!selected || !current) return;
        let json;
        try { if (selected.size <= 1024 * 1024) json = await selected.text(); } catch (_) {}
        if (session === current) notify(message(applyPatch(json) ? 'applied' : 'invalid'));
      });
      byId('edit-restore').addEventListener('click', () => resolveDraft(true));
      byId('edit-discard').addEventListener('click', () => resolveDraft(false));
      byId('edit-text').addEventListener('click', () => startText(selection.values().next().value.label));
      byId('edit-label').addEventListener('click', () => {
        if (!selectedEdge.label) createEdgeLabel(selectedEdge);
        startText(selectedEdge.label);
      });
      visibility.addEventListener('click', () => commit([change(selectedEdge, { hidden: !selectedEdge.state.hidden })]));
      styleButton.addEventListener('click', () => {
        const stroke = selectedEdge.shared || [selectedEdge];
        commit(stroke.map(edge => change(edge, { dashed: !selectedEdge.state.dashed })));
      });
      function resetSelected() {
        const owner = selectedEdge || selection.values().next().value;
        commit((owner.shared || [owner]).map(item => change(item, item.base)));
      }
      byId('edit-reset-node').addEventListener('click', resetSelected);
      byId('edit-reset-edge').addEventListener('click', resetSelected);
      alignPanel.addEventListener('click', event => {
        const action = event.target.closest('[data-align]')?.dataset.align;
        if (action) align(action);
      });
      toneButton.addEventListener('click', () => {
        if (!swatches.children.length) tones.forEach(tone => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.title = viewerKindLabel(tone);
          btn.setAttribute('aria-label', btn.title);
          btn.dataset.tone = tone;
          btn.style.setProperty('--tone', 'var(--' + tone + '-stroke)');
          const dot = document.createElement('span');
          dot.className = 'edit-dot';
          btn.append(dot);
          btn.addEventListener('click', () => {
            const node = selection.values().next().value;
            showSwatches(false);
            commit([change(node, { tone })]);
            toneButton.focus({ preventScroll: true });
            positionEditor();
          });
          swatches.append(btn);
        });
        showSwatches(swatches.hidden);
        refreshSelection();
        if (!swatches.hidden) swatches.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
      });

      return { active, enter, exit, toggle, undo, redo, reset, patch, applyPatch, syncSurface, schedulePosition };
    })();


    /* ============================================================
       Global keyboard shortcuts
       ? -> open Diagram Guide
       T -> toggle theme
       S -> cycle visual style
       E -> open export menu
       Shift+E -> toggle direct editing
         F -> toggle presentation stage
         M -> toggle Semantic Radar
         L -> toggle Semantic Lens
         R -> start/clear Route Probe
         / -> open node finder or the active route endpoint picker
         + / - -> zoom, 0 -> reset view
         Escape -> clear temporary trace/focus/view first, then exit presentation
       Ignored when focus is inside an input/textarea/contenteditable.
       ============================================================ */
    document.addEventListener('keydown', function (e) {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.shiftKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End')) return;
      if (e.defaultPrevented) return;
      var t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (Archify.preset && Archify.preset.isOpen() && e.key !== 'Escape' && e.key !== 's' && e.key !== 'S') {
        Archify.preset.close(false);
      }
      if (e.key === '?') {
        e.preventDefault();
        Archify.guide.toggle();
      } else if (e.key === '/') {
        e.preventDefault();
        Archify.finder.open();
      } else if (e.key === 't' || e.key === 'T') {
        e.preventDefault();
        Archify.theme.toggle();
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        Archify.preset.cycle();
      } else if (e.key === 'e' || e.key === 'E') {
        e.preventDefault();
        if (e.shiftKey) Archify.directEdit.toggle();
        else if (!Archify.exportMenu.isOpen()) Archify.exportMenu.open();
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        Archify.presentation.toggle();
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        Archify.radar.toggle();
      } else if (e.key === 'l' || e.key === 'L') {
        e.preventDefault();
        Archify.semanticLens.toggle();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        Archify.routeProbe.toggle({ focusNode: true });
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        Archify.view.zoomIn();
      } else if (e.key === '-') {
        e.preventDefault();
        Archify.view.zoomOut();
      } else if (e.key === '0') {
        e.preventDefault();
        Archify.view.reset();
      } else if (e.key === 'Escape' && Archify.preset.isOpen()) {
        e.preventDefault();
        Archify.preset.close(true);
      } else if (e.key === 'Escape' && Archify.semanticLens.isOpen()) {
        e.preventDefault();
        Archify.semanticLens.close({ restoreFocus: true });
      } else if (e.key === 'Escape' && Archify.semanticLens.active()) {
        e.preventDefault();
        Archify.semanticLens.clear({ preserveView: true });
      } else if (e.key === 'Escape' && Archify.guide.isOpen()) {
        e.preventDefault();
        Archify.guide.close({ restoreFocus: true });
      } else if (e.key === 'Escape' && Archify.radar.isOpen()) {
        e.preventDefault();
        Archify.radar.close({ restoreFocus: true });
      } else if (e.key === 'Escape' && Archify.routeProbe.active()) {
        e.preventDefault();
        Archify.routeProbe.escape({ restoreFocus: true });
      } else if (e.key === 'Escape' && Archify.intentTrace.active()) {
        e.preventDefault();
        Archify.intentTrace.clear();
      } else if (e.key === 'Escape' && Archify.focus.explaining()) {
        e.preventDefault();
        Archify.focus.explain();
      } else if (e.key === 'Escape' && Archify.focus.active()) {
        e.preventDefault();
        Archify.focus.clear({ restoreFocus: true });
      } else if (e.key === 'Escape' && Archify.presentation.active()) {
        e.preventDefault();
        Archify.presentation.exit();
      }
    });
  