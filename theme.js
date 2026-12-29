/* Day / night switch. Night is the original design; day keeps the same layout and recolours it. */
(function () {
  var KEY = 'mr-theme', root = document.documentElement;
  var done = new Map(); // style object -> original cssText
  var COLOR = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})\b|rgba?\([^()]*\)|(?<![-\w])(?:white|black)(?![-\w])/gi;

  function saved() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function byClock() { var h = new Date().getHours(); return h >= 6 && h < 18 ? 'light' : 'dark'; }

  function parse(c) {
    c = c.toLowerCase();
    if (c === 'white') return [255, 255, 255, 1];
    if (c === 'black') return [0, 0, 0, 1];
    if (c[0] === '#') {
      var h = c.slice(1);
      if (h.length < 6) h = h.replace(/./g, '$&$&');
      var n = [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); });
      n.push(h.length === 8 ? parseInt(h.substr(6), 16) / 255 : 1);
      return n;
    }
    var p = c.match(/[\d.]+%?/g);
    if (!p || p.length < 3) return null; // e.g. rgba(var(--x), .5)
    var a = p[3] === undefined ? 1 : parseFloat(p[3]) / (p[3].slice(-1) === '%' ? 100 : 1);
    return [+p[0], +p[1], +p[2], a];
  }
  function hsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var x = Math.max(r, g, b), n = Math.min(r, g, b), d = x - n, l = (x + n) / 2, h = 0;
    var s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
    if (d) h = 60 * (x === r ? ((g - b) / d + 6) % 6 : x === g ? (b - r) / d + 2 : (r - g) / d + 4);
    return [h, Math.min(s, 1), l];
  }
  function day(token, role) {
    var c = parse(token);
    if (!c || c[3] === 0) return token;
    var v = hsl(c[0], c[1], c[2]), h = v[0], s = v[1], l = v[2], a = c[3];
    // day colours come from the logo: navy text, blue and orange accents
    var wa = c[0] === 37 && c[1] === 211 && c[2] === 102;
    if (wa) return rgba('21,128,61', a);
    if (s > 0.55 && l > 0.3 && l < 0.78) {
      if (h >= 280 && h < 355) return rgba('194,65,12', a);   // pink -> orange
      if (h >= 40 && h < 65) return rgba('161,98,7', a);      // yellow -> amber
      if (h >= 135 && h < 240) return rgba('11,87,208', a);   // cyan, neon green -> blue
      return token;
    }
    if (role === 'shadow') return rgba('11,31,77', a * 0.12);
    if (role === 'bg') {
      if (l >= 0.35) return token;
      return rgba(a < 0.5 ? '11,87,208' : l < 0.08 ? '255,255,255' : l < 0.12 ? '243,247,255' : '232,240,255', a);
    }
    if (l > 0.6) return a < 1 && role === 'text' && a > 0.3 ? 'rgb(71,85,115)' : rgba('11,31,77', a);
    if (l < 0.3) return rgba('255,255,255', a);
    return token;
  }
  function rgba(rgb, a) { return 'rgba(' + rgb + ',' + +a.toFixed(3) + ')'; }
  function roleOf(prop) {
    if (/shadow/.test(prop)) return 'shadow';
    if (/^--(bg|panel|surface|card|dark)/.test(prop) || /^background/.test(prop)) return 'bg';
    return 'text';
  }
  // white text sitting on a solid brand-colour button stays white
  var SOLID = /(^|;)\s*background[-\w]*\s*:[^;]*(var\(--(wa|green|pink|cyan|purple|red)\)|rgb\(37, 211, 102\)|#25d366)/i;
  function recolour(css) {
    var onSolid = SOLID.test(css);
    return css.replace(/(^|;)(\s*)([-\w]+)\s*:((?:\([^)]*\)|"[^"]*"|'[^']*'|[^;])*)/g, function (m, sep, sp, prop, val) {
      if (/^(content|font|src)|mask/.test(prop)) return m;
      if (onSolid && prop === 'color' && /^\s*(#fff(fff)?|white|rgb\(255, 255, 255\))(?![0-9a-f])/i.test(val)) return m;
      var role = roleOf(prop.toLowerCase());
      // leave url(...) untouched so images and data URIs are not edited
      var next = val.split(/(url\([^)]*\))/).map(function (part) {
        return /^url\(/.test(part) ? part : part.replace(COLOR, function (t) { return day(t, role); });
      }).join('');
      return sep + sp + prop + ':' + next;
    });
  }

  function paint(style) {
    if (!style || done.has(style)) return;
    var before = style.cssText, after = recolour(before);
    if (after === before) return;
    done.set(style, before);
    style.cssText = after;
  }
  function walk(rules) {
    Array.prototype.forEach.call(rules, function (r) {
      if (r.style) paint(r.style);
      if (r.cssRules) walk(r.cssRules);
    });
  }
  function paintAll() {
    Array.prototype.forEach.call(document.styleSheets, function (sheet) {
      if (sheet.ownerNode && sheet.ownerNode.id === 'mr-theme-css') return;
      try { walk(sheet.cssRules); } catch (e) { /* outside stylesheets (fonts, icons) are skipped */ }
    });
    document.querySelectorAll('[style]').forEach(function (el) {
      if (!el.matches('.cur,.cur-ring')) paint(el.style);
    });
  }
  function restore() {
    done.forEach(function (css, style) { style.cssText = css; });
    done.clear();
  }

  var button;
  function apply(theme) {
    root.setAttribute('data-theme', theme);
    root.style.colorScheme = theme;
    if (theme === 'light') paintAll(); else restore();
    swapLogo(theme);
    if (button) {
      var light = theme === 'light';
      button.textContent = light ? '\u{1F319}' : '\u2600\uFE0F';
      button.setAttribute('aria-label', light ? 'Switch to night mode' : 'Switch to day mode');
      button.title = button.getAttribute('aria-label');
    }
  }

  function swapLogo(theme) {
    document.querySelectorAll('img[src*="logo.png"],img[src*="logo-night.png"]').forEach(function (img) {
      var src = theme === 'light' ? '/logo.png' : '/logo-night.png';
      if (!/g-logo/.test(img.src) && img.getAttribute('src') !== src) img.setAttribute('src', src);
    });
  }

  function addButton() {
    var css = document.createElement('style');
    css.id = 'mr-theme-css';
    css.textContent =
      '@media(min-width:1101px){.nav-logo{margin-right:18px}.nav-links{gap:14px!important}.nav-dropdown summary{white-space:nowrap}}' +
      // day-only polish: no neon glow or grid, white cards, orange main buttons
      'html[data-theme=light] *{text-shadow:none!important}' +
      'html[data-theme=light] body::before{display:none}' +
      'html[data-theme=light] body{background:linear-gradient(180deg,#eef4ff 0,#fff 700px)!important}' +
      'html[data-theme=light] nav{box-shadow:0 2px 16px rgba(11,31,77,.08)}' +
      'html[data-theme=light] .btn-primary,html[data-theme=light] .cta-wa{background:#c2410c!important;color:#fff!important;box-shadow:0 8px 24px rgba(194,65,12,.25)!important}' +
      '.mr-theme-btn{width:44px;height:44px;flex-shrink:0;border-radius:6px;cursor:pointer;font-size:18px;line-height:1;' +
      'background:var(--bg,#000c24);color:var(--white,#fff);border:1px solid var(--border,#0891b2);padding:0;}' +
      '.mr-theme-btn:focus-visible{outline:2px solid var(--cyan,#0891b2);outline-offset:2px;}' +
      '.mr-theme-float{position:fixed;left:16px;bottom:16px;z-index:9000;}';
    document.head.appendChild(css);
    button = document.createElement('button');
    button.type = 'button';
    button.className = 'mr-theme-btn';
    button.className += ' mr-theme-float';
    document.body.appendChild(button);
    button.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
      try { localStorage.setItem(KEY, next); } catch (e) {}
      apply(next);
    });
  }

  apply(saved() || byClock()); // runs in <head>, before first paint
  document.addEventListener('DOMContentLoaded', function () {
    addButton();
    apply(root.getAttribute('data-theme'));
    // popups and other parts added later by scripts
    new MutationObserver(function (list) {
      if (root.getAttribute('data-theme') !== 'light') return;
      if (list.some(function (m) { return m.addedNodes.length; })) paintAll();
    }).observe(document.body, { childList: true, subtree: true });
  });
})();
