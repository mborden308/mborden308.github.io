// ======================
// Scroll Reveal
// ======================
(function () {
    var prefersReducedMotion = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
        return;
    }

    document.body.classList.add('reveal-ready');

    var targets = document.querySelectorAll('.preview-card, .gallery-item, .section-title');

    var observer = new IntersectionObserver(function (entries, obs) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                obs.unobserve(entry.target);
            }
        });
    }, { threshold: 0.15 });

    targets.forEach(function (target) {
        observer.observe(target);
    });
})();
