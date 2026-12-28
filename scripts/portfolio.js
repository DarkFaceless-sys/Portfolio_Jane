const motionAllowed = () => document.documentElement.hasAttribute('data-motion-enabled')
    || matchMedia('(prefers-reduced-motion: no-preference)').matches;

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

    const rotate = controls.querySelector('[data-rotate]');
    let paused = !motionAllowed();
    let visible = true;
    let timer;
    let progressAnimation;
    const progress = controls.querySelector('.slide-progress');
    const interval = 7000;

    function scheduleSlide() {
        clearTimeout(timer);
        progressAnimation?.cancel();
        rotate.textContent = paused ? '\u25B6' : '\u275A\u275A';
        rotate.setAttribute('aria-label', paused ? 'Play testimonials' : 'Pause testimonials');
        track.setAttribute('aria-live', paused ? 'polite' : 'off');
        if (!paused && visible && !document.hidden && !track.contains(document.activeElement)) {
            if (motionAllowed()) {
                progressAnimation = progress.animate([{scale: '0 1'}, {scale: '1 1'}], interval);
            }
            timer = setTimeout(() => showSlide(current + 1), interval);
        }
    }

    rotate.addEventListener('click', () => {
        paused = !paused;
        scheduleSlide();
    });
    window.addEventListener('portfolio-motion', () => {
        paused = !motionAllowed();
        scheduleSlide();
    });
    document.addEventListener('visibilitychange', scheduleSlide);
    track.addEventListener('focusin', scheduleSlide);
    track.addEventListener('focusout', () => queueMicrotask(scheduleSlide));
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            scheduleSlide();
        }).observe(track);
    }

    function showSlide(index) {
        scheduleSlide();
        current = (index + slides.length) % slides.length;
        slides.forEach((slide, position) => {
            slide.inert = position !== current;
            slide.setAttribute('aria-hidden', String(position !== current));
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

{
    const links = [...document.querySelectorAll('.site-nav a')];
    const sections = links.map((link) => document.getElementById(link.hash.slice(1)));
    function updateNavigation() {
        const marker = window.innerHeight * .35;
        const current = sections.find((section) => {
            const rect = section?.getBoundingClientRect();
            return rect && rect.top <= marker && rect.bottom > marker;
        });
        links.forEach((link, index) => {
            if (current && sections[index] === current) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
        });
    }
    observeNavigation();

    function observeNavigation() {
        let pending = false;
        function scheduleUpdate() {
            if (pending) return;
            pending = true;
            requestAnimationFrame(() => {
                pending = false;
                updateNavigation();
            });
        }
        window.addEventListener('scroll', scheduleUpdate, { passive: true });
        window.addEventListener('resize', scheduleUpdate);
        updateNavigation();
    }
}

if (window.gsap && window.ScrollTrigger) {
    gsap.registerPlugin(ScrollTrigger);
    let motion;
    function updateMotion() {
        motion?.revert();
        motion = motionAllowed() ? gsap.context(animatePortfolio) : null;
        ScrollTrigger.refresh();
    }
    window.addEventListener('portfolio-motion', updateMotion);
    updateMotion();

    function animatePortfolio() {
        gsap.timeline({ defaults: { ease: 'expo.out' } })
            .fromTo('.hero-lettering b, .hero-photos', { y: 42, opacity: .45 }, {
                y: 0, opacity: 1, duration: 1, stagger: (i) => i === 1 ? .09 : 0,
            }, 0)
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

        const entrances = [
            '.section-heading', '.project-label', '.services-intro', '.service-list details',
            '.about-portrait', '.about-copy', '.testimonials', '.contact h2', '.contact-lead',
        ];
        gsap.utils.toArray(entrances.join(', ')).forEach((element) => {
            gsap.from(element, {
                y: 26, opacity: 0.25, duration: 0.72, ease: 'power2.out',
                immediateRender: false,
                scrollTrigger: { trigger: element, start: 'top 92%', once: true },
            });
        });

        const cleanup = [...document.querySelectorAll('[data-result]')].map((counter) => {
            const final = counter.textContent;
            const [, prefix, number, places = '', suffix] = final.match(/^([+-]?)(\d+(?:\.(\d+))?)(.*)$/);
            const value = { current: 0 };
            const metric = counter.closest('.metric');
            const tween = gsap.fromTo(value, { current: 0 }, {
                current: Number(number),
                paused: true,
                immediateRender: false,
                duration: 1.12,
                ease: 'power2.out',
                onUpdate: () => { counter.textContent = `${prefix}${value.current.toFixed(places.length)}${suffix}`; },
                onComplete: () => { counter.textContent = final; },
            });

            ScrollTrigger.create({
                trigger: metric,
                start: 'top 84%',
                once: true,
                onEnter: () => tween.play(),
            });

            const replay = () => tween.restart();
            metric.addEventListener('pointerenter', replay);
            return () => {
                metric.removeEventListener('pointerenter', replay);
                counter.textContent = final;
            };
        });

        return () => cleanup.forEach((reset) => reset());
    }
}
