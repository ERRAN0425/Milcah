import PhotoSwipe from './photoswipe/photoswipe.esm.min.js';
import PhotoSwipeLightbox from './photoswipe/photoswipe-lightbox.esm.min.js';

// Each piece has its own sequence, separate from the series and process images.
const views = new PhotoSwipeLightbox({
  gallery: '.angle-grid, .study-grid',
  children: 'a',
  pswpModule: PhotoSwipe,
  showHideAnimationType: 'fade',
  padding: {top: 50, bottom: 52, left: 0, right: 0},
  closeTitle: '关闭', zoomTitle: '缩放', prevTitle: '上一张', nextTitle: '下一张'
});
views.on('uiRegister', () => {
  const gallery = views.pswp;
  gallery.ui.registerElement({
    name: 'angle-caption', className: 'circus-photo-caption', appendTo: 'root', isButton: false,
    onInit(el) {
      const update = () => {
        el.textContent = gallery.currSlide.data.element.querySelector('figcaption').textContent;
      };
      gallery.on('change', update);
    }
  });
});
views.init();
