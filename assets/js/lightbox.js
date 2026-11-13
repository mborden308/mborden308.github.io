// ======================
// Lightbox System
// ======================
// Gallery items are real links to the full image; clicks are intercepted here.
(function () {
    var lb = document.getElementById('lightbox');
    var grid = document.querySelector('.gallery-grid');
    if (!lb || !grid) return;

    var root = document.documentElement;
    var stage = document.getElementById('lbStage');
    var img = document.getElementById('lbImg');
    var caption = document.getElementById('lbCaption');
    var counter = document.getElementById('lbCounter');
    var closeBtn = document.getElementById('lbClose');
    var prevBtn = document.getElementById('lbPrev');
    var nextBtn = document.getElementById('lbNext');
    var inquire = document.getElementById('lbInquire');

    var items = [].slice.call(grid.querySelectorAll('.gallery-item'));
    var behind = [].slice.call(document.querySelectorAll('header, main, footer, .mobile-menu'));
    var focusOrder = [closeBtn, inquire, prevBtn, nextBtn];
    var index = 0;
    var opener = null;
    var shown = 0; // bumps on every show(); lets a slow full-size load detect it is stale

    function full(item) {
        var thumb = item.querySelector('img');
        return (thumb && thumb.dataset.full) || item.href;
    }

    function show() {
        var item = items[index];
        var thumb = item.querySelector('img');
        var src = full(item);

        // Interim: the grid thumbnail (already loaded) when the viewer is empty; swap in the full
        // file once it has loaded. The previous photo stays visible meanwhile, never a black stage.
        var token = ++shown;
        var interim = thumb && (thumb.currentSrc || thumb.src);
        if (!img.getAttribute('src') && interim && interim !== src) img.src = interim;
        var hi = new Image();
        hi.onload = hi.onerror = function () { if (token === shown) img.src = src; };
        hi.src = src;
        img.alt = thumb ? thumb.alt : '';
        caption.textContent = img.alt;
        counter.textContent = (index + 1) + ' / ' + items.length;
        // Subject is readable; the body carries the filename, which survives a Lightroom re-sort.
        inquire.href = 'mailto:' + grid.dataset.email +
            '?subject=' + encodeURIComponent('Print inquiry: ' + grid.dataset.gallery + ', photo ' + (index + 1)) +
            '&body=' + encodeURIComponent('Photo reference: ' + src.split('/').pop());

        if (typeof gtag === 'function') {
            gtag('event', 'lightbox_image_view', { image_file: src });
        }

        // Preload neighbours
        [1, items.length - 1].forEach(function (d) {
            new Image().src = full(items[(index + d) % items.length]);
        });
    }

    function open(i, from) {
        opener = from;
        index = i;
        if (typeof gtag === 'function') {
            gtag('event', 'lightbox_open', { image_index: i, gallery_slug: grid.dataset.slug });
        }
        behind.forEach(function (el) { el.inert = true; });
        show();
        lb.classList.add('is-open');
        root.classList.add('is-locked');
        closeBtn.focus();
    }

    function close() {
        shown++; // cancel any pending full-size swap
        lb.classList.remove('is-open');
        root.classList.remove('is-locked');
        img.removeAttribute('src');
        behind.forEach(function (el) { el.inert = false; });
        if (opener) opener.focus();
    }

    function step(d) {
        index = (index + d + items.length) % items.length;
        show();
    }

    items.forEach(function (a, i) {
        a.addEventListener('click', function (e) {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return; // let new-tab clicks through
            e.preventDefault();
            open(i, a);
        });
    });

    closeBtn.addEventListener('click', close);
    prevBtn.addEventListener('click', function () { step(-1); });
    nextBtn.addEventListener('click', function () { step(1); });
    // Tap on the backdrop closes; tap on the image does nothing
    lb.addEventListener('click', function (e) {
        if (e.target === lb || e.target === stage) close();
    });

    document.addEventListener('keydown', function (e) {
        if (!lb.classList.contains('is-open')) return;
        if (e.key === 'Escape') {
            close();
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            step(-1);
        } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            step(1);
        } else if (e.key === 'Tab') {
            // Focus trap: close -> inquire -> prev -> next -> close (and reverse)
            var pos = focusOrder.indexOf(document.activeElement);
            e.preventDefault();
            focusOrder[(pos + (e.shiftKey ? -1 : 1) + focusOrder.length) % focusOrder.length].focus();
        }
    });

    // Touch: swipe left/right to navigate, swipe down to close.
    // Multi-touch (pinch) and zoomed pages are ignored so pinch zoom keeps working.
    var sx = 0;
    var sy = 0;
    var multi = false;
    lb.addEventListener('touchstart', function (e) {
        multi = e.touches.length > 1;
        if (!multi) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }
    }, { passive: true });
    lb.addEventListener('touchend', function (e) {
        if (multi) { multi = e.touches.length > 0; return; }
        if (window.visualViewport && window.visualViewport.scale > 1.01) return;
        var t = e.changedTouches[0];
        var dx = t.clientX - sx;
        var dy = t.clientY - sy;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
        else if (dy > 80 && dy > Math.abs(dx)) close();
    }, { passive: true });
})();
