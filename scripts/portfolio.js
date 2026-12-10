const clientStrip = document.querySelector('[data-client-strip]');
const clientPause = clientStrip.querySelector('[data-client-pause]');

clientPause.addEventListener('click', () => {
    const paused = clientStrip.toggleAttribute('data-paused');
    clientPause.setAttribute('aria-label', paused ? 'Resume client animation' : 'Pause client animation');
});

if ('IntersectionObserver' in window) {
    const clientObserver = new IntersectionObserver(([entry]) => {
        clientStrip.toggleAttribute('data-visible', entry.isIntersecting && !document.hidden);
    });
    clientObserver.observe(clientStrip);
    document.addEventListener('visibilitychange', () => {
        const bounds = clientStrip.getBoundingClientRect();
        clientStrip.toggleAttribute('data-visible', !document.hidden && bounds.bottom > 0 && bounds.top < window.innerHeight);
    });
} else {
    clientStrip.dataset.visible = '';
}

clientStrip.dataset.ready = '';
clientPause.hidden = false;

const testimonials = document.querySelector('[data-testimonials]');

if (testimonials) {
    const slides = [...testimonials.querySelectorAll('[data-slide]')];
    const controls = testimonials.querySelector('.carousel-controls');
    const count = testimonials.querySelector('[data-count]');
    const track = testimonials.querySelector('.testimonial-track');
    let current = 0;
    let touchStart;

    function showSlide(index) {
        current = (index + slides.length) % slides.length;
        slides.forEach((slide, position) => {
            slide.hidden = position !== current;
        });
        count.textContent = `${current + 1} / ${slides.length}`;
    }

    testimonials.querySelector('[data-previous]').addEventListener('click', () => showSlide(current - 1));
    testimonials.querySelector('[data-next]').addEventListener('click', () => showSlide(current + 1));
    controls.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            showSlide(current + (event.key === 'ArrowLeft' ? -1 : 1));
        }
    });
    track.addEventListener('touchstart', (event) => {
        touchStart = event.touches.length === 1 ? event.touches[0] : undefined;
    }, { passive: true });
    track.addEventListener('touchend', (event) => {
        if (!touchStart) return;

        const end = event.changedTouches[0];
        const x = end.clientX - touchStart.clientX;
        const y = end.clientY - touchStart.clientY;
        touchStart = undefined;

        if (Math.abs(x) > 45 && Math.abs(x) > Math.abs(y) * 1.4) {
            showSlide(current + (x < 0 ? 1 : -1));
        }
    }, { passive: true });
    track.addEventListener('touchcancel', () => { touchStart = undefined; }, { passive: true });
    showSlide(current);
    track.dataset.ready = '';
    controls.hidden = false;
}

if ('IntersectionObserver' in window) {
    const links = [...document.querySelectorAll('.site-nav a')];
    const sections = links.map((link) => document.getElementById(link.hash.slice(1)));
    const visible = new Set();
    const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            if (entry.isIntersecting) visible.add(entry.target);
            else visible.delete(entry.target);
        }

        const current = sections.find((section) => visible.has(section));
        links.forEach((link, index) => {
            if (current && sections[index] === current) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
        });
    }, { rootMargin: '-30% 0px -55% 0px' });

    sections.filter(Boolean).forEach((section) => observer.observe(section));
}

if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    const motion = gsap.matchMedia();

    motion.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.timeline({ defaults: { ease: 'expo.out' } })
            .fromTo('.hero-lettering span', { clipPath: 'inset(40% 0 0)', opacity: .52 }, {
                clipPath: 'inset(0% 0 0)', opacity: 1, duration: .82,
            }, 0)
            .fromTo('.hero-image picture', { y: 54, opacity: .72 }, { y: 0, opacity: 1, duration: .9 }, .12)
            .fromTo('.hero-content', { y: 21, opacity: .7 }, { y: 0, opacity: 1, duration: .68 }, .26)
            .fromTo('.hero-portrait figcaption', { y: 13, opacity: .55 }, { y: 0, opacity: 1, duration: .6 }, .35);

        gsap.timeline({
            defaults: { ease: 'none' },
            scrollTrigger: { trigger: '.hero', start: 'top 70px', end: 'bottom top', scrub: .3 },
        })
            .to('.hero-lettering span', { yPercent: -38 }, 0)
            .to('.hero-image', { yPercent: 9 }, 0);

        gsap.to('.scroll-progress', {
            scaleX: 1,
            ease: 'none',
            scrollTrigger: { start: 0, end: 'max', scrub: .2 },
        });

        gsap.utils.toArray('.project-art').forEach((art) => {
            gsap.fromTo(art, { clipPath: 'inset(0 0 9%)' }, {
                clipPath: 'inset(0% 0 0)',
                ease: 'none',
                scrollTrigger: { trigger: art, start: 'top 96%', end: 'top 67%', scrub: true },
            });
        });

        const cleanup = [...document.querySelectorAll('[data-result]')].map((counter) => {
            const final = counter.textContent;
            const [, prefix, number, places = '', suffix] = final.match(/^([+-]?)(\d+(?:\.(\d+))?)(.*)$/);
            const value = { current: 0 };
            const metric = counter.closest('.metric');
            const link = counter.closest('a');
            const tween = gsap.fromTo(value, { current: 0 }, {
                current: Number(number),
                paused: true,
                immediateRender: false,
                duration: 1.12,
                ease: 'power2.out',
                onUpdate: () => { counter.textContent = `${prefix}${value.current.toFixed(places.length)}${suffix}`; },
                onComplete: () => { counter.textContent = final; },
            });

            function replay() {
                tween.restart();
            }

            ScrollTrigger.create({
                trigger: metric,
                start: 'top 84%',
                once: true,
                onEnter: () => { if (!tween.isActive()) replay(); },
            });
            metric.addEventListener('pointerenter', replay);
            link.addEventListener('focus', replay);

            return () => {
                metric.removeEventListener('pointerenter', replay);
                link.removeEventListener('focus', replay);
                counter.textContent = final;
            };
        });

        return () => cleanup.forEach((reset) => reset());
    });

    motion.add('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)', () => {
        const portrait = document.querySelector('.hero-portrait');
        gsap.set(['.hero-lettering', '.hero-image'], { force3D: false });
        const moveName = gsap.quickTo('.hero-lettering', 'x', { duration: .58, ease: 'power3.out' });
        const movePortraitX = gsap.quickTo('.hero-image', 'x', { duration: .58, ease: 'power3.out' });
        const movePortraitY = gsap.quickTo('.hero-image', 'y', { duration: .58, ease: 'power3.out' });

        function followPointer(event) {
            const bounds = portrait.getBoundingClientRect();
            const x = (event.clientX - bounds.left) / bounds.width - .5;
            const y = (event.clientY - bounds.top) / bounds.height - .5;
            moveName(x * -33);
            movePortraitX(x * 39);
            movePortraitY(y * 19);
        }

        function resetPointer() {
            moveName(0);
            movePortraitX(0);
            movePortraitY(0);
        }

        portrait.addEventListener('pointermove', followPointer);
        portrait.addEventListener('pointerleave', resetPointer);

        return () => {
            portrait.removeEventListener('pointermove', followPointer);
            portrait.removeEventListener('pointerleave', resetPointer);
        };
    });
}
