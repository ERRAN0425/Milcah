import PhotoSwipe from "./photoswipe/photoswipe.esm.min.js";
import PhotoSwipeLightbox from "./photoswipe/photoswipe-lightbox.esm.min.js";

const masonryInstances = new WeakMap();

function getSortDate(item) {
  const raw = item.dataset.sortDate;
  if (!raw) return null;

  const timestamp = Date.parse(raw);
  return Number.isNaN(timestamp) ? null : timestamp;
}

function sortItems(group, order) {
  const list = group.querySelector("[data-sort-list]");
  if (!list) return;

  const items = Array.from(list.querySelectorAll("[data-sort-item]"));
  if (items.length < 2) return;

  const useDates = items.some((item) => getSortDate(item) !== null);
  const direction = order === "desc" ? -1 : 1;
  const ranked = items.map((item, index) => ({
    item,
    index,
    date: getSortDate(item),
    weight: Number.parseFloat(item.dataset.sortWeight) || 0
  }));

  ranked.sort((a, b) => {
    if (useDates) {
      // Keep works without a date after dated works, in their original order.
      if (a.date === null && b.date !== null) return 1;
      if (a.date !== null && b.date === null) return -1;
      if (a.date !== null && b.date !== null && a.date !== b.date) {
        return (a.date - b.date) * direction;
      }
    } else if (a.weight !== b.weight) {
      // No dates are available for this group: fall back to its display weight.
      return (a.weight - b.weight) * direction;
    }

    return a.index - b.index;
  });

  ranked.forEach(({ item }) => list.appendChild(item));
}

function loadTimeSort({ onSort } = {}) {
  document.querySelectorAll("[data-sortable]").forEach((group) => {
    const buttons = Array.from(group.querySelectorAll("[data-sort-order]"));
    if (!buttons.length) return;

    const active = buttons.find((button) => button.getAttribute("aria-pressed") === "true") ?? buttons[0];
    sortItems(group, active.dataset.sortOrder);

    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        buttons.forEach((other) => {
          const isActive = other === button;
          other.setAttribute("aria-pressed", String(isActive));
          other.classList.toggle("button--primary", isActive);
        });
        sortItems(group, button.dataset.sortOrder);
        if (onSort) onSort(group.querySelector("[data-sort-list]"));
      });
    });
  });
}

function loadMasonry() {
  document.querySelectorAll(".stack--standalone").forEach((stack) => {
    const masonry = new Masonry(stack, {
      itemSelector: ".item--standalone",
      columnWidth: ".grid-sizer",
      gutter: ".gutter-sizer"
    });

    masonryInstances.set(stack, masonry);

    // layout after each image loads
    masonry.on("layoutComplete", () => {
      stack.style.opacity = 1;
    });

    masonry.layout();
  });
}

function relayoutMasonry(list) {
  const masonry = masonryInstances.get(list);
  if (!masonry) return;

  masonry.reloadItems();
  masonry.layout();
}

function loadPhotoSwipe() {
  const icClose = '<svg aria-hidden="true" class="pswp__icn" width="32" height="32" viewBox="0 0 32 32"><path d="M22.7042 6.7041C23.4202 5.98814 24.5801 5.98814 25.296 6.7041C26.0119 7.42007 26.0119 8.57997 25.296 9.2959L18.5919 16L25.296 22.7041C26.0119 23.4201 26.0119 24.58 25.296 25.2959C24.5801 26.0118 23.4202 26.0118 22.7042 25.2959L16.0001 18.5918L9.29602 25.2959C8.58009 26.0118 7.42019 26.0118 6.70422 25.2959C5.98826 24.5799 5.98826 23.4201 6.70422 22.7041L13.4083 16L6.70422 9.2959C5.98826 8.57994 5.98826 7.42006 6.70422 6.7041C7.42018 5.98814 8.58006 5.98814 9.29602 6.7041L16.0001 13.4082L22.7042 6.7041Z" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const icLeft = '<svg aria-hidden="true" class="pswp__icn" width="60" height="60" viewBox="0 0 60 60"><path d="M18.7042 20.7041C19.4202 19.9881 20.5801 19.9881 21.296 20.7041C22.0119 21.4201 22.0119 22.58 21.296 23.2959L14.5919 30L21.296 36.7041C22.0119 37.4201 22.0119 38.58 21.296 39.2959C20.5801 40.0118 19.4202 40.0118 18.7042 39.2959L10.7042 31.2959C9.98826 30.5799 9.98826 29.4201 10.7042 28.7041L18.7042 20.7041Z" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  const lightbox = new PhotoSwipeLightbox({
    gallery: ".stack--standalone, .article--project",
    children: ".item--standalone, .figure__link",
    pswpModule: PhotoSwipe,
    loop: false,
    zoom: false,
    closeSVG: icClose,
    arrowPrevSVG: icLeft,
    arrowNextSVG: icLeft
  });

  lightbox.init();
}

function loadLanguageSwitcher() {
  const languageSelect = document.querySelector("[data-language-switcher]");

  if (languageSelect) {
    languageSelect.addEventListener("change", (event) => {
      window.location.href = event.currentTarget.value;
    });
  }
}

function loadPlaceholderDialog() {
  const dialog = document.querySelector("[data-placeholder-dialog]");
  const triggers = document.querySelectorAll("[data-placeholder-modal]");

  if (!dialog || !triggers.length) return;

  triggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      if (typeof dialog.showModal === "function") {
        dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
    });
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
}

loadLanguageSwitcher();
loadPlaceholderDialog();
loadTimeSort({ onSort: relayoutMasonry });

window.onload = () => {
  loadMasonry();
  loadPhotoSwipe();
};
