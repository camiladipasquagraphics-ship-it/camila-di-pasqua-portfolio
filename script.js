// ================= SISTEMA DE GALERÍAS INDIVIDUALES =================

// Definir las galerías de cada trabajo
const galleries = {
    'fotografia-1': [
        'imagenes/imagenes-fotografia/foto-producto-final.webp',
        'imagenes/imagenes-fotografia/foto-producto-antes.webp',
    ],
    'fotografia-2': [
        'imagenes/imagenes-fotografia/fotomontaje-crema-final.webp',
        'imagenes/imagenes-fotografia/fotomontaje-crema-1.webp',
    ],
    'fotografia-3': [
        'imagenes/imagenes-fotografia/fotomontaje-sirena-final.webp',
        'imagenes/imagenes-fotografia/fotomontaje-sirena-2.webp',
    ],
    'poster-1': [
        'imagenes/posters/poster-guess-mockup-2.webp',
        'imagenes/posters/poster-guess-1.webp',
    ],
    'poster-2': [
       'imagenes/posters/moon1.webp',
        'imagenes/posters/moon2.webp',
        'imagenes/posters/moon3.webp',
        'imagenes/posters/moon4.webp',
        'imagenes/posters/moon5.webp',
        'imagenes/posters/moon6.webp',
    ],
    'poster-3': [
        'imagenes/posters/poster-francia-mockup.webp',
        'imagenes/posters/poster-francia-1.webp',
    ],
    'editorial-1': [
        'imagenes/diseño-editorial/folleto-mockup1.webp',
        'imagenes/diseño-editorial/folleto-mockup2.webp',
        'imagenes/diseño-editorial/folleto1.webp',
        'imagenes/diseño-editorial/folleto2.webp',
    ],
    'editorial-2': [
        'imagenes/diseño-editorial/revista-mockup1.webp',
        'imagenes/diseño-editorial/revista-mockup2.webp',
        'imagenes/diseño-editorial/revista-mockup3.webp',
        'imagenes/diseño-editorial/revista-mockup4.webp',
        'imagenes/diseño-editorial/revista-mockup5.webp',
        'imagenes/diseño-editorial/revista-mockup6.webp',
        'imagenes/diseño-editorial/revista-mockup7.webp',
        'imagenes/diseño-editorial/revista-mockup8.webp',
        'imagenes/diseño-editorial/revista-mockup9.webp',
        'imagenes/diseño-editorial/revista-mockup10.webp',
        'imagenes/diseño-editorial/revista1.webp',
        'imagenes/diseño-editorial/revista3.webp',
        'imagenes/diseño-editorial/revista4.webp',
        'imagenes/diseño-editorial/revista5.webp',
        'imagenes/diseño-editorial/revista6.webp',
        'imagenes/diseño-editorial/revista8.webp',
    ],
    'editorial-3': [
        'imagenes/diseño-editorial/menu-mockup1.webp',
        'imagenes/diseño-editorial/menu-mockup2.webp',
        'imagenes/diseño-editorial/menu-mockup3.webp',
        'imagenes/diseño-editorial/menu1.webp',
        'imagenes/diseño-editorial/menu2.webp',
    ],
    'video-1': [
        { type: 'video', src: 'imagenes/videos/video-presentacion.mp4' },
    ],
    'video-2': [
        { type: 'video', src: 'imagenes/videos/miniflame.mp4' },
    ],
    'video-3': [
       { type: 'video', src: 'imagenes/videos/sunflower.mp4' },
    ],
    'ilustracion-1': [
        'imagenes/ilustraciones/ilustracion-celular.webp',
    ],
    'ilustracion-2': [
       'imagenes/ilustraciones/ilustracion-amor.webp',
    ],
    'ilustracion-3': [
        'imagenes/ilustraciones/ilustracion-girasol.webp',
    ]
};

// ================= SISTEMA DE PRECARGA ULTRA-SELECTIVO =================
// ESTRATEGIA: Carga JIT (Just-In-Time) - Solo lo que se ve, cuando se ve

const imageCache = new Map(); // Cache simple sin precarga agresiva
let activeGalleryId = null; // Rastrear galería activa

// OPTIMIZACIÓN 1: Precarga instantánea SOLO de la imagen actual + las 2 siguientes
function loadImageOnDemand(src) {
    // Si ya está en cache, retornar inmediatamente
    if (imageCache.has(src)) {
        return Promise.resolve(imageCache.get(src));
    }
    
    return new Promise((resolve, reject) => {
        const img = new Image();
        
        // CRÍTICO: Sin async decoding - queremos la imagen YA
        img.decoding = 'sync';
        
        img.onload = () => {
            imageCache.set(src, img);
            resolve(img);
        };
        
        img.onerror = () => {
            console.error('Error cargando:', src);
            reject(new Error(`Failed to load ${src}`));
        };
        
        // OPTIMIZACIÓN: Cargar con máxima prioridad
        img.fetchPriority = 'high';
        img.src = src;
    });
}

// OPTIMIZACIÓN 2: Precarga inteligente SOLO de imágenes adyacentes (máximo 2)
function preloadAdjacent(galleryId, currentIndex) {
    const gallery = galleries[galleryId];
    if (!gallery || gallery.length <= 1) return;
    
    // ESTRATEGIA: Solo precargar la SIGUIENTE imagen (no la anterior, el usuario navega hacia adelante)
    const nextIndex = (currentIndex + 1) % gallery.length;
    const nextItem = gallery[nextIndex];
    
    if (typeof nextItem === 'string') {
        // Usar requestIdleCallback para no bloquear el hilo principal
        if ('requestIdleCallback' in window) {
            requestIdleCallback(() => {
                loadImageOnDemand(nextItem).catch(() => {});
            }, { timeout: 2000 });
        } else {
            setTimeout(() => {
                loadImageOnDemand(nextItem).catch(() => {});
            }, 100);
        }
    } else if (nextItem && !nextItem.type) {
        if ('requestIdleCallback' in window) {
            requestIdleCallback(() => {
                loadImageOnDemand(nextItem.src).catch(() => {});
            }, { timeout: 2000 });
        } else {
            setTimeout(() => {
                loadImageOnDemand(nextItem.src).catch(() => {});
            }, 100);
        }
    }
}

// ================= MODAL Y GALERÍA =================
const modal = document.getElementById('gallery-modal');

if (modal) {
    const modalImg = modal.querySelector('.gallery-image');
    const closeBtn = modal.querySelector('.gallery-close');
    const prevBtn = modal.querySelector('.gallery-prev');
    const nextBtn = modal.querySelector('.gallery-next');

    let currentGallery = [];
    let currentIndex = 0;
    let isTransitioning = false; // Evitar clics múltiples

    function openGallery(galleryId) {
        currentGallery = galleries[galleryId] || [];
        
        if (currentGallery.length === 0) {
            console.warn('No hay imágenes en esta galería');
            return;
        }
        
        activeGalleryId = galleryId;
        currentIndex = 0;
        
        // OPTIMIZACIÓN 3: Mostrar modal inmediatamente (sin esperar precarga)
        modal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
        
        // Cargar primera imagen de inmediato
        showImage(currentIndex);
    }

    function showImage(index) {
        if (currentGallery.length === 0 || isTransitioning) return;
        
        const item = currentGallery[index];
        
        // Limpiar video previo si existe
        const existingVideo = modal.querySelector('video');
        if (existingVideo) {
            existingVideo.pause();
            existingVideo.currentTime = 0;
            existingVideo.remove();
        }
        
        if (typeof item === 'object' && item.type === 'video') {
            // VIDEOS: Cargar bajo demanda (sin precarga)
            modalImg.style.display = 'none';
            
            const video = document.createElement('video');
            video.src = item.src;
            video.controls = true;
            video.autoplay = true;
            video.preload = 'metadata'; // Solo metadata, no todo el video
            video.className = 'gallery-image';
            
            // OPTIMIZACIÓN 4: Mostrar video apenas tenga metadata
            video.addEventListener('loadedmetadata', () => {
                isTransitioning = false;
            }, { once: true });
            
            modal.querySelector('.gallery-close').insertAdjacentElement('afterend', video);
        } else {
            // IMÁGENES: Estrategia de carga optimizada
            const src = typeof item === 'string' ? item : item.src;
            
            // OPTIMIZACIÓN 5: Si ya está en cache, mostrar instantáneamente
            if (imageCache.has(src)) {
                modalImg.src = src;
                modalImg.style.display = 'block';
                isTransitioning = false;
                
                // Precargar siguiente imagen en background
                preloadAdjacent(activeGalleryId, index);
            } else {
                // OPTIMIZACIÓN 6: Mostrar loading state mínimo
                isTransitioning = true;
                
                loadImageOnDemand(src).then(() => {
                    modalImg.src = src;
                    modalImg.style.display = 'block';
                    isTransitioning = false;
                    
                    // Precargar siguiente imagen
                    preloadAdjacent(activeGalleryId, index);
                }).catch(() => {
                    console.error('Error mostrando imagen:', src);
                    isTransitioning = false;
                });
            }
        }
        
        // Actualizar contador
        const counter = modal.querySelector('.gallery-counter');
        if (counter) {
            counter.textContent = `${index + 1} / ${currentGallery.length}`;
        }
    }

    function closeModal() {
        const video = modal.querySelector('video');
        if (video) {
            video.pause();
            video.currentTime = 0;
        }
        modal.classList.add('hidden');
        document.body.style.overflow = '';
        activeGalleryId = null;
        
        // OPTIMIZACIÓN 7: Limpiar cache de imágenes no vistas (mantener solo últimas 5)
        if (imageCache.size > 5) {
            const keysToDelete = Array.from(imageCache.keys()).slice(0, imageCache.size - 5);
            keysToDelete.forEach(key => imageCache.delete(key));
        }
    }

    closeBtn.addEventListener('click', closeModal);
    
    prevBtn.addEventListener('click', () => {
        if (isTransitioning) return; // OPTIMIZACIÓN 8: Prevenir spam de clics
        currentIndex = (currentIndex - 1 + currentGallery.length) % currentGallery.length;
        showImage(currentIndex);
    });

    nextBtn.addEventListener('click', () => {
        if (isTransitioning) return; // OPTIMIZACIÓN 8: Prevenir spam de clics
        currentIndex = (currentIndex + 1) % currentGallery.length;
        showImage(currentIndex);
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !modal.classList.contains('hidden')) {
            closeModal();
        }
    });

    document.addEventListener('keydown', (e) => {
        if (!modal.classList.contains('hidden') && !isTransitioning) {
            if (e.key === 'ArrowLeft') {
                currentIndex = (currentIndex - 1 + currentGallery.length) % currentGallery.length;
                showImage(currentIndex);
            } else if (e.key === 'ArrowRight') {
                currentIndex = (currentIndex + 1) % currentGallery.length;
                showImage(currentIndex);
            }
        }
    });

    modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
    });
}

// ================= EVENTOS PARA MINIATURAS =================
document.addEventListener('DOMContentLoaded', () => {
    const trabajosImages = document.querySelectorAll('.trabajos-grid img');
    
    // OPTIMIZACIÓN 9: NO PRECARGAR NADA hasta que el usuario haga clic
    // Esto es CLAVE: eliminamos completamente el IntersectionObserver innecesario
    
    trabajosImages.forEach(img => {
        // OPTIMIZACIÓN 10: Event listener ligero sin precarga
        img.addEventListener('click', () => {
            const galleryId = img.getAttribute('data-gallery');
            if (galleryId) {
                openGallery(galleryId);
            }
        }, { passive: true });
        
        // OPTIMIZACIÓN 11: Hover prefetch opcional (solo para desktop)
        if (window.matchMedia('(hover: hover)').matches) {
            img.addEventListener('mouseenter', () => {
                const galleryId = img.getAttribute('data-gallery');
                if (galleryId && galleries[galleryId]) {
                    const firstItem = galleries[galleryId][0];
                    if (typeof firstItem === 'string') {
                        // Prefetch solo al hacer hover (anticipación)
                        if ('requestIdleCallback' in window) {
                            requestIdleCallback(() => {
                                loadImageOnDemand(firstItem).catch(() => {});
                            }, { timeout: 1000 });
                        }
                    }
                }
            }, { passive: true, once: true }); // Once: solo la primera vez
        }
    });
});

// OPTIMIZACIÓN 12: Pausar videos cuando la página no es visible
document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        const videos = document.querySelectorAll('video');
        videos.forEach(v => v.pause());
    }
});