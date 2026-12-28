/* Preserve the full-size image link when dialogs are unavailable. */
const images = [...document.querySelectorAll('.gallery-image, .testimonial-image, .testimonial a[href$=".webp"]')];
if (images.length && window.HTMLDialogElement) {
    const viewer = document.createElement('dialog');
    viewer.className = 'viewer';
    viewer.setAttribute('aria-label', 'Image preview');
    viewer.innerHTML = '<form method="dialog"><button class="circle-button" aria-label="Close preview">×</button></form><img alt=""><p aria-live="polite"></p>';
    document.body.append(viewer);
    const photo = viewer.querySelector('img');
    const caption = viewer.querySelector('p');
    images.forEach((link) => {
        link.addEventListener('click', (event) => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            event.preventDefault();
            photo.src = link.href;
            photo.alt = link.querySelector('img')?.alt || link.getAttribute('aria-label') || 'Client message';
            caption.textContent = link.closest('.gallery-item')?.querySelector('figcaption')?.textContent || photo.alt;
            viewer.showModal();
        });
    });
    viewer.addEventListener('click', (event) => {
        if (event.target === viewer) viewer.close();
    });
}
