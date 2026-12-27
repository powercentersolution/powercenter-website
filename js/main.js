document.addEventListener('DOMContentLoaded', () => {
    const prefersReducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
    ).matches;

    // Mobile Menu Toggle + Escape & Outside Click
    const menuToggle = document.getElementById('menuToggle');
    const mainNav = document.getElementById('mainNav');

    const closeMenu = () => {
        if (!menuToggle || !mainNav) return;

        mainNav.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
        menuToggle.textContent = '☰';
    };

    if (menuToggle && mainNav) {
        menuToggle.addEventListener('click', (e) => {
            e.stopPropagation();

            const isOpen = mainNav.classList.toggle('open');

            menuToggle.setAttribute('aria-expanded', String(isOpen));
            menuToggle.textContent = isOpen ? '✕' : '☰';
        });

        // Close menu when clicking a navigation link
        mainNav.querySelectorAll('a').forEach((link) => {
            link.addEventListener('click', closeMenu);
        });

        // Close menu when clicking outside
        document.addEventListener('click', (e) => {
            if (
                mainNav.classList.contains('open') &&
                !mainNav.contains(e.target) &&
                !menuToggle.contains(e.target)
            ) {
                closeMenu();
            }
        });

        // Close menu using Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && mainNav.classList.contains('open')) {
                closeMenu();
                menuToggle.focus();
            }
        });
    }

    // Active Navigation Link Fallback ("./", "index.html" and extension-less URLs)
    const toFileName = (path) => {
        const file = (path.split('/').pop() || '').toLowerCase();
        if (!file || file === '.') return 'index.html';
        return file.endsWith('.html') ? file : `${file}.html`;
    };
    const currentFile = toFileName(window.location.pathname);

    document.querySelectorAll('.nav-links a').forEach((link) => {
        const href = toFileName(link.getAttribute('href') || '');
        const isCurrent = href === currentFile;

        link.classList.toggle('active', isCurrent);

        if (isCurrent) {
            link.setAttribute('aria-current', 'page');
        } else {
            link.removeAttribute('aria-current');
        }
    });

    // Page Navigation
    // Native View Transitions are handled by CSS:
    // @view-transition {
    //   navigation: auto;
    // }
    // Keep default browser navigation for maximum compatibility.

    // Dynamic Copyright Year
    const yearEl = document.getElementById('currentYear');

    if (yearEl) {
        yearEl.textContent = new Date().getFullYear();
    }

    // Scroll Reveal (One-time trigger)
    const revealElements = document.querySelectorAll('.reveal');

    if (
        prefersReducedMotion ||
        !('IntersectionObserver' in window)
    ) {
        revealElements.forEach((el) => {
            el.classList.add('visible');
        });
    } else if (revealElements.length > 0) {
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('visible');
                        observer.unobserve(entry.target);
                    }
                });
            },
            {
                threshold: 0.12,
                rootMargin: '0px 0px -24px 0px'
            }
        );

        revealElements.forEach((el) => {
            observer.observe(el);
        });
    }
});