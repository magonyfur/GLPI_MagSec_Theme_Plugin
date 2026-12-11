/*!
 * MagSec Galaxy Theme for GLPI - effects.
 *
 * Draws the starfield, comets and paw prints, adds Nova the space fox and a
 * per-browser switch for all of it. Everything here is decoration: if this
 * script fails, the stylesheet alone still gives the galaxy look.
 */
(function () {
    'use strict';

    var script = document.currentScript;
    // Base URL of the plugin's public files, e.g. ".../plugins/magsec/public/".
    var base = script && script.src ? script.src.replace(/js\/magsec(\.min)?\.js(\?.*)?$/, '') : '';

    var STORE_EFFECTS = 'magsec-effects';
    var STORE_NOVA = 'magsec-nova';
    var SESSION_GREETED = 'magsec-greeted';

    var defaults = {
        starfield: true,
        shootingStars: true,
        floatingPaws: true,
        clickPaws: true,
        mascot: true,
        starDensity: 100,
        panelOpacity: 92
    };

    function t(text) {
        // GLPI provides __() for translations; English otherwise.
        return typeof window.__ === 'function' ? window.__(text, 'magsec') : text;
    }

    function readConfig() {
        var config = Object.assign({}, defaults);
        var meta = document.querySelector('meta[name="magsec-config"]');
        if (meta) {
            try {
                Object.assign(config, JSON.parse(meta.getAttribute('content')));
            } catch (e) {
                // Keep the defaults.
            }
        }
        return config;
    }

    function store(storage, key, value) {
        try {
            if (value === null) {
                storage.removeItem(key);
            } else {
                storage.setItem(key, value);
            }
        } catch (e) {
            // Private mode or storage disabled: the choice lasts for this page.
        }
    }

    function load(storage, key) {
        try {
            return storage.getItem(key);
        } catch (e) {
            return null;
        }
    }

    function random(min, max) {
        return min + Math.random() * (max - min);
    }

    var config = readConfig();
    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var root = document.documentElement;

    /* --------------------------------------------------------------------
     * Page setup (runs as soon as the body exists)
     * ----------------------------------------------------------------- */
    function setupPage() {
        var body = document.body;

        // Pages shown inside frames and modals stay plain.
        if (window.self !== window.top || body.classList.contains('iframed') || body.classList.contains('in_modal')) {
            return false;
        }

        root.style.setProperty('--magsec-panel-alpha', String(Math.max(60, Math.min(100, config.panelOpacity)) / 100));

        // A dark GLPI palette gives light body text: switch to dark glass panels.
        if (!body.classList.contains('welcome-anonymous') && isLight(getComputedStyle(body).color)) {
            root.classList.add('magsec-dark');
        }

        // Paw-planet favicon.
        if (base) {
            var icon = document.createElement('link');
            icon.rel = 'icon';
            icon.type = 'image/svg+xml';
            icon.href = base + 'pics/favicon.svg';
            document.head.appendChild(icon);
        }
        return true;
    }

    function isLight(color) {
        var m = color && color.match(/\d+(\.\d+)?/g);
        if (!m || m.length < 3) {
            return false;
        }
        var lum = (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255;
        return lum > 0.6;
    }

    /* --------------------------------------------------------------------
     * Starfield
     * ----------------------------------------------------------------- */
    var sky = null;

    function Starfield() {
        var canvas = document.createElement('canvas');
        canvas.id = 'magsec-sky';
        canvas.setAttribute('aria-hidden', 'true');
        document.body.insertBefore(canvas, document.body.firstChild);

        var ctx = canvas.getContext('2d');
        var stars = [];
        var frame = null;
        var width = 0;
        var height = 0;
        var colors = ['#ffffff', '#ffffff', '#ffe9fb', '#dff9ff', '#fff4d6', '#e9dcff'];

        function resize() {
            var dpr = Math.min(window.devicePixelRatio || 1, 2);
            width = window.innerWidth;
            height = window.innerHeight;
            canvas.width = Math.round(width * dpr);
            canvas.height = Math.round(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            // starDensity is the count for a 1920x1080 screen.
            var count = Math.round(config.starDensity * (width * height) / (1920 * 1080));
            count = Math.max(15, Math.min(400, count));
            stars = [];
            for (var i = 0; i < count; i++) {
                stars.push({
                    x: Math.random() * width,
                    y: Math.random() * height,
                    r: Math.random() < 0.08 ? random(1.3, 2.1) : random(0.4, 1.1),
                    phase: Math.random() * Math.PI * 2,
                    speed: random(0.6, 2.2),
                    drift: random(0.004, 0.02),
                    color: colors[i % colors.length]
                });
            }
            draw(performance.now());
        }

        function draw(now) {
            var time = now / 1000;
            ctx.clearRect(0, 0, width, height);
            for (var i = 0; i < stars.length; i++) {
                var s = stars[i];
                var alpha = reducedMotion ? 0.8 : 0.45 + 0.55 * Math.abs(Math.sin(s.phase + time * s.speed * 0.6));
                if (!reducedMotion) {
                    s.x -= s.drift;
                    if (s.x < -2) {
                        s.x = width + 2;
                    }
                }
                ctx.globalAlpha = alpha;
                ctx.fillStyle = s.color;
                ctx.beginPath();
                ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
                ctx.fill();
                if (s.r > 1.2) {
                    // Little cross flare on the brightest stars.
                    ctx.globalAlpha = alpha * 0.45;
                    ctx.fillRect(s.x - s.r * 3, s.y - 0.3, s.r * 6, 0.6);
                    ctx.fillRect(s.x - 0.3, s.y - s.r * 3, 0.6, s.r * 6);
                }
            }
            ctx.globalAlpha = 1;
        }

        function loop(now) {
            draw(now);
            frame = window.requestAnimationFrame(loop);
        }

        function start() {
            if (!frame && !reducedMotion && !document.hidden) {
                frame = window.requestAnimationFrame(loop);
            }
        }

        function stop() {
            if (frame) {
                window.cancelAnimationFrame(frame);
                frame = null;
            }
        }

        var resizeTimer = null;
        function onResize() {
            window.clearTimeout(resizeTimer);
            resizeTimer = window.setTimeout(resize, 150);
        }

        function onVisibility() {
            if (document.hidden) {
                stop();
            } else {
                start();
            }
        }

        window.addEventListener('resize', onResize);
        document.addEventListener('visibilitychange', onVisibility);
        resize();
        start();

        this.destroy = function () {
            stop();
            window.removeEventListener('resize', onResize);
            document.removeEventListener('visibilitychange', onVisibility);
            canvas.remove();
        };
    }

    /* --------------------------------------------------------------------
     * Comets and floating paws
     * ----------------------------------------------------------------- */
    var timers = [];

    function every(minMs, maxMs, fn) {
        var handle = {id: null};
        function next() {
            handle.id = window.setTimeout(function () {
                if (!document.hidden) {
                    fn();
                }
                next();
            }, random(minMs, maxMs));
        }
        next();
        timers.push(handle);
    }

    function spawn(className, styles, lifetimeMs) {
        var el = document.createElement('div');
        el.className = className;
        el.setAttribute('aria-hidden', 'true');
        Object.keys(styles).forEach(function (key) {
            el.style.setProperty(key, styles[key]);
        });
        document.body.appendChild(el);
        window.setTimeout(function () {
            el.remove();
        }, lifetimeMs);
        return el;
    }

    function comet() {
        var w = window.innerWidth;
        var h = window.innerHeight;
        var angle = random(15, 35);
        var distance = random(500, 900);
        var rad = angle * Math.PI / 180;
        spawn('magsec-comet', {
            left: random(w * 0.35, w * 1.05) + 'px',
            top: random(-20, h * 0.35) + 'px',
            '--magsec-angle': (180 + angle) + 'deg',
            '--magsec-dx': (-Math.cos(rad) * distance) + 'px',
            '--magsec-dy': (Math.sin(rad) * distance) + 'px'
        }, 1500);
    }

    function floatingPaw() {
        if (document.querySelectorAll('.magsec-paw-float').length >= 6) {
            return;
        }
        var duration = random(14, 24);
        var size = random(20, 40);
        spawn('magsec-paw-float', {
            left: random(0, window.innerWidth - 40) + 'px',
            top: random(window.innerHeight * 0.3, window.innerHeight - 40) + 'px',
            width: size + 'px',
            height: size + 'px',
            'animation-duration': duration + 's',
            '--magsec-rot': random(-40, 40) + 'deg',
            '--magsec-dx': random(-80, 80) + 'px',
            '--magsec-dy': random(-260, -140) + 'px',
            '--magsec-alpha': random(0.1, 0.22).toFixed(2)
        }, duration * 1000 + 100);
    }

    function onPointerDown(event) {
        if (event.button !== 0 || event.pointerType === 'touch' && event.isPrimary === false) {
            return;
        }
        var count = 3 + Math.floor(Math.random() * 3);
        for (var i = 0; i < count; i++) {
            var angle = random(-Math.PI * 0.95, -Math.PI * 0.05);
            var distance = random(22, 48);
            spawn('magsec-click-paw', {
                left: event.clientX + 'px',
                top: event.clientY + 'px',
                '--magsec-dx': (Math.cos(angle) * distance) + 'px',
                '--magsec-dy': (Math.sin(angle) * distance) + 'px',
                '--magsec-rot': random(-50, 50) + 'deg',
                background: i % 2 ? '#ffd166' : ''
            }, 950);
        }
    }

    /* --------------------------------------------------------------------
     * Effects on and off
     * ----------------------------------------------------------------- */
    function effectsWanted() {
        return load(window.localStorage, STORE_EFFECTS) !== 'off';
    }

    function startEffects() {
        if (config.starfield && !sky) {
            sky = new Starfield();
        }
        if (reducedMotion) {
            return;
        }
        if (config.shootingStars) {
            window.setTimeout(comet, 2500);
            every(9000, 20000, comet);
        }
        if (config.floatingPaws) {
            window.setTimeout(floatingPaw, 1200);
            every(3500, 7000, floatingPaw);
        }
        if (config.clickPaws) {
            document.addEventListener('pointerdown', onPointerDown, {passive: true});
        }
        root.classList.remove('magsec-calm');
    }

    function stopEffects() {
        if (sky) {
            sky.destroy();
            sky = null;
        }
        timers.forEach(function (handle) {
            window.clearTimeout(handle.id);
        });
        timers = [];
        document.removeEventListener('pointerdown', onPointerDown);
        document.querySelectorAll('.magsec-paw-float, .magsec-comet, .magsec-click-paw').forEach(function (el) {
            el.remove();
        });
        root.classList.add('magsec-calm');
    }

    /* --------------------------------------------------------------------
     * Nova the space fox
     * ----------------------------------------------------------------- */
    var NOVA_SVG =
        '<svg viewBox="-6 -14 136 136" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">' +
        '<defs>' +
        '<radialGradient id="magsecNovaFur" cx="40%" cy="30%" r="80%">' +
        '<stop offset="0" stop-color="#d9a3ff"/><stop offset="0.5" stop-color="#9b4dff"/><stop offset="1" stop-color="#4a159e"/>' +
        '</radialGradient>' +
        '<linearGradient id="magsecNovaTail" x1="0" y1="1" x2="1" y2="0">' +
        '<stop offset="0" stop-color="#6d2bd9"/><stop offset="0.7" stop-color="#c25cff"/><stop offset="1" stop-color="#ffe6fb"/>' +
        '</linearGradient>' +
        '<radialGradient id="magsecNovaGlass" cx="35%" cy="30%" r="75%">' +
        '<stop offset="0" stop-color="#ffffff" stop-opacity="0.28"/><stop offset="1" stop-color="#7df9ff" stop-opacity="0.06"/>' +
        '</radialGradient>' +
        '</defs>' +
        // Tail, behind everything.
        '<g class="magsec-nova-tail">' +
        '<path d="M84 106 C 104 104, 124 88, 122 62 C 121 50, 112 44, 106 50 C 112 62, 104 84, 80 96 Z" fill="url(#magsecNovaTail)"/>' +
        '<path d="M122 62 C 121 50, 112 44, 106 50 C 110 55, 112 60, 113 66 Z" fill="#fff4fd"/>' +
        '</g>' +
        // Body.
        '<ellipse cx="60" cy="104" rx="30" ry="15" fill="url(#magsecNovaFur)"/>' +
        '<ellipse cx="60" cy="106" rx="15" ry="9" fill="#ffeefa"/>' +
        // Ears.
        '<g class="magsec-nova-ear-l"><path d="M35 48 L28 12 L56 34 Z" fill="url(#magsecNovaFur)"/><path d="M37 42 L33 20 L50 34 Z" fill="#ffb8ec"/></g>' +
        '<g class="magsec-nova-ear-r"><path d="M85 48 L92 12 L64 34 Z" fill="url(#magsecNovaFur)"/><path d="M83 42 L87 20 L70 34 Z" fill="#ffb8ec"/></g>' +
        // Head.
        '<circle cx="60" cy="62" r="30" fill="url(#magsecNovaFur)"/>' +
        '<path d="M31 66 Q 24 74 34 78 Q 30 70 36 70 Z" fill="#c78bff"/>' +
        '<path d="M89 66 Q 96 74 86 78 Q 90 70 84 70 Z" fill="#c78bff"/>' +
        '<path d="M38 70 Q 60 54 82 70 Q 76 90 60 90 Q 44 90 38 70 Z" fill="#fff0fb"/>' +
        // Star freckles.
        '<path d="M60 40 l1.4 -3.6 l1.4 3.6 l3.6 1.4 l-3.6 1.4 l-1.4 3.6 l-1.4 -3.6 l-3.6 -1.4 z" fill="#ffd166" transform="translate(-1.4 0)"/>' +
        '<circle cx="50" cy="46" r="1.1" fill="#fff"/><circle cx="70" cy="47" r="0.9" fill="#fff"/>' +
        // Eyes.
        '<g class="magsec-nova-eye"><ellipse cx="48" cy="62" rx="5" ry="6.5" fill="#1d0b3d"/><circle cx="49.8" cy="59.6" r="2" fill="#7df9ff"/><circle cx="46.6" cy="64" r="0.9" fill="#fff"/></g>' +
        '<g class="magsec-nova-eye"><ellipse cx="72" cy="62" rx="5" ry="6.5" fill="#1d0b3d"/><circle cx="73.8" cy="59.6" r="2" fill="#7df9ff"/><circle cx="70.6" cy="64" r="0.9" fill="#fff"/></g>' +
        // Blush, nose and mouth.
        '<ellipse cx="40" cy="72" rx="4.5" ry="2.6" fill="#ff7fcf" opacity="0.55"/>' +
        '<ellipse cx="80" cy="72" rx="4.5" ry="2.6" fill="#ff7fcf" opacity="0.55"/>' +
        '<path d="M56.5 71 Q 60 68.5 63.5 71 Q 60 75 56.5 71 Z" fill="#2a0f52"/>' +
        '<path d="M54 77 Q 57 80.5 60 77.5 Q 63 80.5 66 77" fill="none" stroke="#2a0f52" stroke-width="1.6" stroke-linecap="round"/>' +
        // Helmet.
        '<circle cx="60" cy="60" r="47" fill="url(#magsecNovaGlass)" stroke="#d8f6ff" stroke-opacity="0.65" stroke-width="2"/>' +
        '<path d="M28 40 A 38 38 0 0 1 52 20" fill="none" stroke="#ffffff" stroke-opacity="0.75" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M26 50 A 38 38 0 0 1 27 46" fill="none" stroke="#ffffff" stroke-opacity="0.6" stroke-width="4" stroke-linecap="round"/>' +
        '<path d="M60 13 L60 0" stroke="#d8f6ff" stroke-width="2"/>' +
        '<path d="M60 -10 l2.2 5.6 l5.6 2.2 l-5.6 2.2 l-2.2 5.6 l-2.2 -5.6 l-5.6 -2.2 l5.6 -2.2 z" fill="#ffd166"/>' +
        // Paws on the helmet rim.
        '<ellipse cx="44" cy="104" rx="8" ry="5.5" fill="#ffeefa"/><ellipse cx="76" cy="104" rx="8" ry="5.5" fill="#ffeefa"/>' +
        '<path d="M41 102 v3 M44 101.5 v3.5 M47 102 v3 M73 102 v3 M76 101.5 v3.5 M79 102 v3" stroke="#d7a6e6" stroke-width="1" stroke-linecap="round"/>' +
        '</svg>';

    var LINES = [
        '<strong>Hi, I\'m Nova!</strong> I patrol this galaxy for open tickets. Mrrp!',
        'Press <strong>Ctrl+Alt+G</strong> to jump to any menu entry by typing its name.',
        'Press <strong>Ctrl+Alt+E</strong> to switch entity without leaving your page.',
        'Save a search with the <strong>star</strong> next to its criteria and it stays one click away.',
        'Your dashboards can be rearranged: grab a card and drag it to another orbit.',
        'A ticket with no update is a lonely star. Give it a follow-up!',
        'Fun fact: foxes use the Earth\'s magnetic field to pounce. I use it to find stale tickets.',
        'Every solved ticket makes a new star in the sky. Probably.',
        'Need a break? Even space foxes nap 12 hours a day. *tail swish*',
        'The little star button next to your name switches the space effects off for your browser.'
    ];

    function Nova() {
        var hidden = load(window.localStorage, STORE_NOVA) === 'hidden';
        var lineIndex = Math.floor(Math.random() * LINES.length);
        var hideTimer = null;

        var fox = document.createElement('div');
        fox.className = 'magsec-nova' + (hidden ? ' magsec-hidden' : '');
        fox.setAttribute('role', 'button');
        fox.setAttribute('tabindex', hidden ? '-1' : '0');
        fox.setAttribute('aria-label', t('Nova the space fox: show a tip'));
        fox.innerHTML = NOVA_SVG;

        var bubble = document.createElement('div');
        bubble.className = 'magsec-bubble';
        bubble.setAttribute('role', 'status');
        bubble.setAttribute('aria-live', 'polite');
        bubble.innerHTML =
            '<button type="button" class="magsec-bubble-close" aria-label="' + t('Close') + '">&times;</button>' +
            '<div class="magsec-bubble-text"></div>' +
            '<div class="magsec-bubble-actions">' +
            '<button type="button" class="magsec-bubble-next">' + t('Another tip') + '</button>' +
            '<button type="button" class="magsec-bubble-hide">' + t('Hide Nova') + '</button>' +
            '</div>';

        document.body.appendChild(bubble);
        document.body.appendChild(fox);

        var text = bubble.querySelector('.magsec-bubble-text');

        function say(html, autoHideMs) {
            text.innerHTML = html;
            bubble.classList.add('magsec-show');
            fox.classList.add('magsec-talking');
            window.clearTimeout(hideTimer);
            if (autoHideMs) {
                hideTimer = window.setTimeout(close, autoHideMs);
            }
        }

        function close() {
            bubble.classList.remove('magsec-show');
            fox.classList.remove('magsec-talking');
        }

        function nextLine() {
            lineIndex = (lineIndex + 1) % LINES.length;
            say(t(LINES[lineIndex]));
        }

        function setHidden(value) {
            hidden = value;
            fox.classList.toggle('magsec-hidden', value);
            fox.setAttribute('tabindex', value ? '-1' : '0');
            store(window.localStorage, STORE_NOVA, value ? 'hidden' : null);
            if (value) {
                close();
            }
        }

        fox.addEventListener('click', function () {
            if (bubble.classList.contains('magsec-show')) {
                nextLine();
            } else {
                say(t(LINES[lineIndex]));
            }
        });
        fox.addEventListener('keydown', function (event) {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                fox.click();
            }
        });
        bubble.querySelector('.magsec-bubble-close').addEventListener('click', close);
        bubble.querySelector('.magsec-bubble-next').addEventListener('click', nextLine);
        bubble.querySelector('.magsec-bubble-hide').addEventListener('click', function () {
            setHidden(true);
        });
        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape') {
                close();
            }
        });

        // Say hello once per browser session.
        if (!hidden && !load(window.sessionStorage, SESSION_GREETED)) {
            store(window.sessionStorage, SESSION_GREETED, '1');
            var greeting = document.body.classList.contains('welcome-anonymous')
                ? '<strong>' + t('Welcome back, space traveler!') + '</strong> ' + t('Log in and I\'ll keep watch over your tickets.')
                : t(LINES[0]);
            window.setTimeout(function () {
                say(greeting, 7000);
            }, 1200);
        }

        this.isHidden = function () {
            return hidden;
        };
        this.setHidden = setHidden;
    }

    /* --------------------------------------------------------------------
     * Per-browser switch
     * ----------------------------------------------------------------- */
    function Switch(nova) {
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'magsec-toggle';
        button.innerHTML = '&#10022;';

        var menu = document.createElement('div');
        menu.className = 'magsec-bubble magsec-toggle-menu';
        menu.innerHTML =
            '<button type="button" class="magsec-bubble-close" aria-label="' + t('Close') + '">&times;</button>' +
            '<div><strong>' + t('Galaxy theme') + '</strong></div>' +
            '<div class="magsec-bubble-actions">' +
            '<button type="button" data-magsec="effects"></button>' +
            (nova ? '<button type="button" data-magsec="nova"></button>' : '') +
            '</div>';

        document.body.appendChild(menu);

        // In the top bar, just before the user menu; in a corner elsewhere.
        var userMenu = document.querySelector('.page header.navbar .user-menu');
        if (userMenu && userMenu.offsetParent !== null) {
            userMenu.parentNode.insertBefore(button, userMenu);
        } else {
            button.classList.add('magsec-toggle-floating');
            menu.classList.add('magsec-floating');
            document.body.appendChild(button);
        }

        var effectsButton = menu.querySelector('[data-magsec="effects"]');
        var novaButton = menu.querySelector('[data-magsec="nova"]');

        function refresh() {
            var on = effectsWanted();
            button.setAttribute('data-magsec-on', on ? '1' : '0');
            button.setAttribute('aria-expanded', menu.classList.contains('magsec-show') ? 'true' : 'false');
            button.setAttribute('aria-label', t('Galaxy theme effects'));
            button.title = t('Galaxy theme effects');
            effectsButton.textContent = on ? t('Turn space effects off') : t('Turn space effects on');
            if (novaButton) {
                novaButton.textContent = nova.isHidden() ? t('Bring Nova back') : t('Hide Nova');
            }
        }

        button.addEventListener('click', function () {
            menu.classList.toggle('magsec-show');
            refresh();
        });
        menu.querySelector('.magsec-bubble-close').addEventListener('click', function () {
            menu.classList.remove('magsec-show');
        });
        effectsButton.addEventListener('click', function () {
            if (effectsWanted()) {
                store(window.localStorage, STORE_EFFECTS, 'off');
                stopEffects();
            } else {
                store(window.localStorage, STORE_EFFECTS, null);
                startEffects();
            }
            refresh();
        });
        if (novaButton) {
            novaButton.addEventListener('click', function () {
                nova.setHidden(!nova.isHidden());
                refresh();
            });
        }
        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape') {
                menu.classList.remove('magsec-show');
            }
        });
        refresh();
    }

    /* --------------------------------------------------------------------
     * Start
     * ----------------------------------------------------------------- */
    function init() {
        if (!setupPage()) {
            return;
        }
        if (effectsWanted()) {
            startEffects();
        } else {
            root.classList.add('magsec-calm');
        }
        var nova = config.mascot ? new Nova() : null;
        new Switch(nova);
    }

    if (document.body) {
        init();
    } else {
        document.addEventListener('DOMContentLoaded', init);
    }
})();
