import PhotoSwipe from './photoswipe/photoswipe.esm.min.js';
import PhotoSwipeLightbox from './photoswipe/photoswipe-lightbox.esm.min.js';

// Keep the sketch out of the two finished boards' gallery.
const sketch = new PhotoSwipeLightbox({
  gallery: '.draft-panel',
  children: '.draft-paper',
  pswpModule: PhotoSwipe,
  secondaryZoomLevel: ({ fit }) => Math.max(1, fit * 2),
  maxZoomLevel: 4,
  showAnimationDuration: 0,
  counter: false,
  loop: false
});
sketch.init();
