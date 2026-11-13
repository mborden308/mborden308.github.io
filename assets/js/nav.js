// ======================
// Navigation: mobile menu, desktop Portfolio disclosure, Home header
// ======================
(function () {
    var root = document.documentElement;

    // ---- Full-screen mobile menu: focus trap, Esc, scroll lock ----
    var toggle = document.getElementById('navToggle');
    var menu = document.getElementById('mobileMenu');
    if (toggle && menu) {
        var setMenu = function (open, keepFocus) {
            menu.classList.toggle('is-open', open);
            root.classList.toggle('is-locked', open);
            root.classList.toggle('menu-open', open);
            toggle.setAttribute('aria-expanded', String(open));
            toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
            if (open) menu.querySelector('a').focus();
            else if (!keepFocus) toggle.focus();
        };
        var trapItems = function () {
            return [toggle].concat([].slice.call(menu.querySelectorAll('a')));
        };

        toggle.addEventListener('click', function () {
            setMenu(!menu.classList.contains('is-open'));
        });
        menu.addEventListener('click', function (e) {
            if (e.target.closest('a')) setMenu(false, true);
        });
        document.addEventListener('keydown', function (e) {
            if (!menu.classList.contains('is-open')) return;
            if (e.key === 'Escape') { setMenu(false); return; }
            if (e.key !== 'Tab') return;
            var list = trapItems();
            var pos = list.indexOf(document.activeElement);
            e.preventDefault();
            list[(pos + (e.shiftKey ? -1 : 1) + list.length) % list.length].focus();
        });
        var wide = window.matchMedia('(min-width: 1024px)');
        var onWide = function (m) {
            if (m.matches && menu.classList.contains('is-open')) setMenu(false, true);
        };
        // Older Safari (<= 13) only has addListener
        if (wide.addEventListener) wide.addEventListener('change', onWide);
        else if (wide.addListener) wide.addListener(onWide);
    }

    // ---- Desktop Portfolio dropdown (plain disclosure) ----
    var btn = document.getElementById('galleryToggle');
    if (btn) {
        var wrap = btn.parentNode;
        var setDrop = function (open) {
            wrap.classList.toggle('is-open', open);
            btn.setAttribute('aria-expanded', String(open));
        };
        btn.addEventListener('click', function () {
            setDrop(!wrap.classList.contains('is-open'));
        });
        document.addEventListener('click', function (e) {
            if (!wrap.contains(e.target)) setDrop(false);
        });
        wrap.addEventListener('focusout', function (e) {
            if (e.relatedTarget && !wrap.contains(e.relatedTarget)) setDrop(false);
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && wrap.classList.contains('is-open')) {
                setDrop(false);
                btn.focus();
            }
        });
    }

    // ---- Home: header turns solid once the hero wordmark scrolls out of view ----
    var header = document.querySelector('.site-header--home');
    var mark = document.getElementById('heroTitle');
    if (header && mark) {
        if (!('IntersectionObserver' in window)) {
            header.classList.add('is-solid');
        } else {
            // Solid once the wordmark has scrolled up under the header bar. Compare against the
            // header height (not 0): at 768-1023px the one-line title is shorter than the bar.
            var observer = null;
            var watch = function () {
                var h = header.offsetHeight;
                if (observer) observer.disconnect();
                observer = new IntersectionObserver(function (entries) {
                    var e = entries[entries.length - 1];
                    header.classList.toggle('is-solid', !e.isIntersecting && e.boundingClientRect.bottom <= h);
                }, { rootMargin: '-' + h + 'px 0px 0px 0px' });
                observer.observe(mark);
            };
            watch();
            // The bar is 56px tall on mobile and 70px from 1024px: re-arm when that changes
            var lastH = header.offsetHeight;
            window.addEventListener('resize', function () {
                if (header.offsetHeight !== lastH) { lastH = header.offsetHeight; watch(); }
            });
        }
    }
})();
