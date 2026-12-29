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
      var g = role === 'shadow' ? a * 0.4 : a;                  // soft coloured glow
      if (h >= 300 && h < 355) return rgba('230,0,111', g);    // pink
      if (h >= 255 && h < 300) return rgba('124,31,224', g);   // purple
      if (h >= 40 && h < 65) return rgba('201,90,0', g);       // yellow -> orange
      if (h >= 135 && h < 165) return rgba('0,138,71', g);     // green
      if (h >= 165 && h < 255) return rgba('0,102,255', g);    // cyan -> bright blue
      return token;
    }
    if (role === 'shadow') return rgba('11,31,77', a * 0.12);
    if (role === 'bg') {
      if (l >= 0.35) return token;
      return rgba(a < 0.5 ? '11,87,208' : l < 0.08 ? '255,255,255' : l < 0.12 ? '245,240,255' : '255,238,247', a);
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
      if (prop === 'font-weight' && /^\s*([1-5]00|normal|lighter)\b/.test(val)) return sep + sp + prop + ': 700' + (/important/.test(val) ? ' !important' : '');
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
      '@media(min-width:901px) and (max-width:1180px){nav .nav-wa{display:none}nav .nav-links{gap:10px!important}nav .nav-logo{font-size:18px;letter-spacing:2px;margin-right:10px}nav .nav-dropdown summary{white-space:nowrap}}' +
      // day-only look: bold text, colour washes and grid
      'html[data-theme=light] body,html[data-theme=light] input,html[data-theme=light] textarea,html[data-theme=light] select,html[data-theme=light] button{font-weight:700}' +
      'html[data-theme=light] body{background:radial-gradient(circle at 8% 12%,rgba(0,102,255,.16),transparent 38%),radial-gradient(circle at 92% 22%,rgba(230,0,111,.14),transparent 38%),radial-gradient(circle at 15% 85%,rgba(0,190,110,.14),transparent 40%),radial-gradient(circle at 85% 90%,rgba(255,150,0,.16),transparent 40%),#fff!important;background-attachment:fixed!important}' +
      'html[data-theme=light] body::before{background-image:linear-gradient(rgba(0,102,255,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(230,0,111,.06) 1px,transparent 1px)!important}' +
      'html[data-theme=light] nav{box-shadow:0 2px 16px rgba(124,31,224,.12)}' +
      'html[data-theme=light] .btn-primary,html[data-theme=light] .cta-wa{background:linear-gradient(90deg,#d94800,#e6006f)!important;color:#fff!important;box-shadow:0 8px 24px rgba(230,0,111,.3)!important}' +
      '.mr-theme-btn{width:40px;height:40px;flex-shrink:0;border-radius:6px;cursor:pointer;font-size:18px;line-height:1;' +
      'background:var(--bg,#000c24);color:var(--white,#fff);border:1px solid var(--border,#0891b2);padding:0;}' +
      '.mr-theme-btn:focus-visible{outline:2px solid var(--cyan,#0891b2);outline-offset:2px;}' +
      '.mr-theme-float{position:fixed;left:16px;bottom:16px;z-index:9000;}';
    document.head.appendChild(css);
    button = document.createElement('button');
    button.type = 'button';
    button.className = 'mr-theme-btn';
    var right = document.querySelector('nav .nav-right'), nav = document.querySelector('nav');
    if (right) right.insertBefore(button, right.querySelector('.nav-toggle'));
    else if (nav) nav.appendChild(button);
    else { button.className += ' mr-theme-float'; document.body.appendChild(button); }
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
