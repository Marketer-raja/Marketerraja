/* Microsoft Advertising UET consent only; does not control other vendors. */
(function () {
    'use strict';
    var key = 'mr_uet_consent_v1';
    function readChoice() {
        try { return localStorage.getItem(key); } catch (e) { return null; }
    }
    function saveChoice(value) {
        try { localStorage.setItem(key, value); } catch (e) { /* session choice only */ }
        window.uetq = window.uetq || [];
        window.uetq.push('consent', 'update', { ad_storage: value });
    }
    function showConsent() {
        if (document.getElementById('mr-uet-consent')) return;
        var panel = document.createElement('section');
        panel.id = 'mr-uet-consent';
        panel.setAttribute('aria-label', 'Microsoft advertising cookie preferences');
        panel.style.cssText = 'position:fixed;bottom:12px;left:12px;width:min(420px,calc(100% - 24px));max-height:calc(100vh - 24px);overflow:auto;box-sizing:border-box;padding:16px;background:#092044;color:#fff;border:1px solid #65d8e8;border-radius:12px;box-shadow:0 6px 24px #0006;z-index:2147483646;font:14px/1.5 system-ui,sans-serif;text-align:left;';
        var title = document.createElement('strong');
        title.textContent = 'Microsoft advertising cookies';
        var message = document.createElement('p');
        message.style.cssText = 'margin:8px 0 12px;color:inherit;font:inherit;';
        message.textContent = 'Allow Microsoft Advertising to use advertising cookies to measure ad performance? You can decline and change your choice in our privacy notice.';
        var link = document.createElement('a');
        link.href = '/privacy.html';
        link.textContent = 'Privacy notice';
        link.style.cssText = 'color:#9deeff;text-decoration:underline;display:block;margin:0 0 12px;';
        var controls = document.createElement('div');
        controls.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;';
        [['Decline', 'denied'], ['Accept', 'granted']].forEach(function (item) {
            var button = document.createElement('button');
            button.type = 'button';
            button.textContent = item[0];
            button.style.cssText = 'flex:1;padding:9px 12px;border:1px solid #65d8e8;border-radius:6px;background:#10345c;color:#fff;font:600 14px system-ui,sans-serif;cursor:pointer;';
            button.addEventListener('click', function () { saveChoice(item[1]); panel.remove(); });
            controls.appendChild(button);
        });
        panel.append(title, message, link, controls);
        document.body.appendChild(panel);
    }
    function init() {
        var preferenceButton = document.getElementById('mr-uet-preferences');
        if (preferenceButton) preferenceButton.addEventListener('click', showConsent);
        var choice = readChoice();
        if (choice !== 'granted' && choice !== 'denied') showConsent();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
