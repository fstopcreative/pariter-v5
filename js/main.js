document.addEventListener('DOMContentLoaded', () => {
    initDropdowns();
    initMobileMenu();
    initLottieLogo();
});

// Swaps the static SVG logo for the Lottie animation. The SVG stays in the
// markup as the fallback, so the logo still shows if the CDN is blocked,
// the JSON fails to load, or JavaScript is off.
//
// The animation draws the mark on with trimmed strokes and then erases it
// again, so its first and last frames are both empty. Two consequences:
//   - a reduced-motion user must NOT be parked on the last frame, or they
//     get an empty box; they keep the static SVG instead.
//   - the static SVG stays on screen until the animation has drawn something,
//     so the logo never blinks out while the JSON is loading.
function initLottieLogo() {
    const hosts = document.querySelectorAll('[data-lottie-logo]');
    if (!hosts.length) return;

    // Reduced motion, or no Lottie at all: leave the static SVG in place.
    if (typeof lottie === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    hosts.forEach(host => {
        const path = host.getAttribute('data-lottie-src');
        if (!path) return;

        const fallback = host.firstElementChild;
        const stage = document.createElement('span');
        stage.style.display = 'none';
        stage.style.width = '100%';
        stage.style.height = '100%';
        host.appendChild(stage);

        let animation;
        try {
            animation = lottie.loadAnimation({
                container: stage,
                renderer: 'svg',
                loop: true,
                autoplay: true,
                path: path,
                rendererSettings: { progressiveLoad: true }
            });
        } catch (error) {
            stage.remove();
            return;
        }

        // Hand over once the mark is actually being drawn, not at frame 0.
        const FIRST_DRAWN_FRAME = 20;
        let swapped = false;
        const swap = () => {
            if (swapped || animation.currentFrame < FIRST_DRAWN_FRAME) return;
            swapped = true;
            stage.style.display = 'block';
            if (fallback) fallback.style.display = 'none';
            animation.removeEventListener('enterFrame', swap);
        };
        animation.addEventListener('enterFrame', swap);

        animation.addEventListener('data_failed', () => {
            animation.destroy();
            stage.remove();
        });
    });
}

function initDropdowns() {
    const toggles = document.querySelectorAll('[data-dropdown-toggle]');

    toggles.forEach(toggle => {
        const targetId = toggle.getAttribute('data-dropdown-toggle');
        const menu = document.getElementById(targetId);
        if (!menu) return;

        toggle.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            const isOpen = menu.classList.toggle('is-open');
            toggle.classList.toggle('is-active', isOpen);
            toggle.setAttribute('aria-expanded', String(isOpen));
        });

        document.addEventListener('click', (event) => {
            if (!menu.contains(event.target) && !toggle.contains(event.target)) {
                menu.classList.remove('is-open');
                toggle.classList.remove('is-active');
                toggle.setAttribute('aria-expanded', 'false');
            }
        });

        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') {
                menu.classList.remove('is-open');
                toggle.classList.remove('is-active');
                toggle.setAttribute('aria-expanded', 'false');
            }
        });
    });
}

function initMobileMenu() {
    const trigger = document.querySelector('[data-mobile-menu-toggle]');
    const panel = document.querySelector('[data-mobile-menu]');
    if (!trigger || !panel) return;

    const icon = trigger.querySelector('.material-symbols-outlined');

    const setOpen = (open) => {
        panel.classList.toggle('hidden', !open);
        trigger.setAttribute('aria-expanded', String(open));
        if (icon) icon.textContent = open ? 'close' : 'menu';
    };

    trigger.addEventListener('click', () => {
        setOpen(panel.classList.contains('hidden'));
    });

    panel.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => setOpen(false));
    });
}
