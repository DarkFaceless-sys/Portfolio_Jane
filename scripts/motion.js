(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const key = 'jane-portfolio:motion';
    const button = document.querySelector('[data-motion]');
    let enabled = true;
    try { enabled = localStorage.getItem(key) !== 'off'; } catch { /* Storage may be disabled. */ }

    const sheet = document.querySelector('link[href*="styles/portfolio.css"]').sheet;
    const rules = [];
    try {
        for (const rule of sheet.cssRules) {
            if (rule.media?.mediaText.includes('prefers-reduced-motion')) {
                rules.push([rule.media, rule.media.mediaText]);
            }
        }
    } catch { /* Keep system defaults if the stylesheet is unavailable. */ }

    function apply() {
        button.hidden = !preference.matches;
        button.textContent = enabled ? 'Animations on' : 'Animations off';
        button.setAttribute('aria-pressed', String(enabled));
        document.documentElement.toggleAttribute('data-motion-enabled', enabled);
        for (const [media, query] of rules) {
            media.mediaText = enabled
                ? query.replace('(prefers-reduced-motion: no-preference)', '(min-width: 0px)')
                       .replace('(prefers-reduced-motion: reduce)', 'not all')
                : query;
        }
        window.dispatchEvent(new Event('portfolio-motion'));
    }

    button.addEventListener('click', () => {
        enabled = !enabled;
        try { localStorage.setItem(key, enabled ? 'on' : 'off'); } catch { /* Session only. */ }
        apply();
    });
    preference.addEventListener('change', apply);
    apply();
})();
