import PhotoSwipeLightbox from "./photoswipe/photoswipe-lightbox.esm.min.js";

const across = (...items) => ({ across: true, items });
const stack = (...items) => ({ across: false, items });

const desktop = stack(
  across(stack("8686", across("0861", "0885")), stack("3552", "0840")),
  across(stack("0887", "0888"), "0860", stack("3555", "0876")),
  across(stack("0883", "0851"), "0873", "0882"),
  across("0854", "0855", "0856", "0880", "0853"),
  across(stack("8725", "0886"), "0864", stack("0874", "efac")),
  across("0859", "0862", "0838")
);
const phone = stack(
  "8686", across("3552", "0861"), across("0885", "0840"), "0887",
  across("0888", "0860"), across(stack("0876", "0883"), stack("3555", "0851")),
  across("0873", "0882"), across("0854", "0855", "0856"),
  across("0880", "0853"), across(stack("8725", "0886"), "0864"),
  across("0874", "efac"), across("0859", "0862"), "0838"
);

const layouts = {
  characters: { desktop, phone },
  fashion: {
    desktop: stack(
      across("3553", "3557"), across("1111", "3558"),
      across("0676", "0677"), across("0678", "0679"), across("0680", "0681"),
      across("0682", "0702", "0724"), across("0700", "0701")
    ),
    phone: stack(
      "3553", across("3557", "3558"), "1111",
      "0676", "0677", "0678", "0679", "0680", "0681",
      across("0682", "0724"), "0702", "0700", "0701"
    )
  }
};
const mobile = window.matchMedia("(max-width: 700px)");

// Each group obeys width = ratio * height + offset. Include the gutters
// when combining groups so all of the original illustration stays in view.
function measure(group, gap, images) {
  if (typeof group === "string") {
    const link = images.get(group);
    const ratio = Number(link.dataset.ratio) || Number(link.dataset.pswpWidth) / Number(link.dataset.pswpHeight);
    return { link, ratio, offset: 0 };
  }
  const parts = group.items.map(item => measure(item, gap, images));
  const spacing = (parts.length - 1) * gap;
  if (group.across) {
    const ratio = parts.reduce((sum, part) => sum + part.ratio, 0);
    const offset = parts.reduce((sum, part) => sum + part.offset, spacing);
    return { parts, ratio, offset, across: true };
  }
  const ratio = 1 / parts.reduce((sum, part) => sum + 1 / part.ratio, 0);
  const offset = ratio * parts.reduce((sum, part) => sum + part.offset / part.ratio, -spacing);
  return { parts, ratio, offset, across: false };
}

function arrange(gallery) {
  const layout = layouts[gallery.closest("section").id];
  if (!layout) return;
  const images = new Map(Array.from(gallery.children, a => [a.dataset.work, a]));
  const width = gallery.clientWidth;
  const compact = mobile.matches;
  const gap = compact ? Math.max(16, width * 0.05) : Math.min(48, width * 0.042);
  const positions = [];
  function place(group, x, y, w) {
    const height = (w - group.offset) / group.ratio;
    if (group.link) {
      positions.push({ link: group.link, x, y, w });
      return height;
    }
    for (const part of group.parts) {
      const childWidth = group.across ? part.ratio * height + part.offset : w;
      const childHeight = place(part, x, y, childWidth);
      if (group.across) x += childWidth + gap;
      else y += childHeight + gap;
    }
    return height;
  }
  const height = place(measure(compact ? layout.phone : layout.desktop, gap, images), 0, 0, width);
  // If more works are added, fall back to the CSS grid until they are placed.
  if (positions.length !== images.size) return;
  gallery.style.height = height + "px";
  gallery.classList.add("arranged");
  positions.sort((a, b) => Math.round(a.y) - Math.round(b.y) || a.x - b.x);
  for (const { link, x, y, w } of positions) {
    if (link.dataset.ratio) link.style.aspectRatio = link.dataset.ratio;
    Object.assign(link.style, { left: x + "px", top: y + "px", width: w + "px" });
  }
  // Keep tab navigation and the image viewer in visual order.
  if (positions.some((p, i) => gallery.children[i] !== p.link)) {
    gallery.append(...positions.map(p => p.link));
  }
}
const galleries = document.querySelectorAll(".sketchbook-gallery");
const observer = new ResizeObserver(entries => entries.forEach(entry => arrange(entry.target)));
galleries.forEach(gallery => {
  arrange(gallery);
  observer.observe(gallery);
});
mobile.addEventListener("change", () => galleries.forEach(arrange));

// The browser can restore the hash position using the shorter fallback grid.
const target = document.getElementById(location.hash.slice(1));
if (target?.matches(".sketchbook section") && performance.getEntriesByType("navigation")[0]?.type !== "back_forward") {
  window.addEventListener("pageshow", () => {
    requestAnimationFrame(() => {
      if (location.hash === "#" + target.id && target.getBoundingClientRect().top > 50) {
        target.scrollIntoView();
      }
    });
  }, { once: true });
}

const viewer = new PhotoSwipeLightbox({
  gallery: ".sketchbook-gallery",
  children: "a",
  pswpModule: () => import("./photoswipe/photoswipe.esm.min.js")
});
viewer.init();
