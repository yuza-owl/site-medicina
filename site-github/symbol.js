const symbol = document.querySelector('.site-symbol');
const sections = Array.from(document.querySelectorAll('[data-symbol]'), (section) => ({
  section,
  position: section.dataset.symbol.split(' ').map(Number),
  anchor: section.querySelector('[data-symbol-anchor]'),
}));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const travelDuration = 1600;
let frame = 0;
let returnFrame = 0;
let activeSection;
let activeAnchor;

function measure(element) {
  const { left, top, width, height } = element.getBoundingClientRect();
  return [left + width / 2, top + height / 2, width];
}

function setGeometry([x, y, width]) {
  symbol.style.left = `${x}px`;
  symbol.style.top = `${y}px`;
  symbol.style.width = `${width}px`;
}

function clearGeometry() {
  for (const property of ['transition', 'left', 'top', 'width']) {
    symbol.style.removeProperty(property);
  }
}

function moveToAnchor(anchor) {
  const origin = measure(symbol);
  const startedAt = performance.now();
  symbol.style.transition = 'filter 1.6s ease-in-out';
  setGeometry(origin);
  symbol.style.setProperty('--symbol-blur', '0px');

  function animate(now) {
    const progress = Math.min(1, (now - startedAt) / travelDuration);
    const eased = progress * progress * (3 - 2 * progress);
    const target = measure(anchor);
    setGeometry(origin.map((value, index) => value + (target[index] - value) * eased));

    if (progress < 1) {
      returnFrame = requestAnimationFrame(animate);
      return;
    }

    returnFrame = 0;
    document.body.dataset.symbolDock = anchor.dataset.symbolAnchor;
    clearGeometry();
  }

  returnFrame = requestAnimationFrame(animate);
}

function placeSymbol() {
  frame = 0;
  const viewportHeight = window.innerHeight;
  const scrollRemaining = document.documentElement.scrollHeight - window.scrollY - viewportHeight;
  const lastSection = sections[sections.length - 1];
  const reachedPageEnd = scrollRemaining <= 1;
  const current = reachedPageEnd
    ? lastSection
    : sections.findLast(({ section }) => section.getBoundingClientRect().top <= viewportHeight / 2) ?? sections[0];

  const anchor = current.anchor;

  if (current === activeSection && anchor === activeAnchor) return;
  const previousAnchor = activeAnchor;
  const hadActiveSection = Boolean(activeSection);
  activeSection = current;
  activeAnchor = anchor;

  if (previousAnchor?.getClientRects().length || returnFrame) {
    const origin = measure(returnFrame ? symbol : previousAnchor);
    if (returnFrame) {
      cancelAnimationFrame(returnFrame);
      returnFrame = 0;
    }
    symbol.style.transition = 'none';
    setGeometry(origin);
    // Resolve the departure position before restoring the transition.
    symbol.getBoundingClientRect();
  }

  if (anchor) {
    if (hadActiveSection) {
      delete document.body.dataset.symbolDock;
      moveToAnchor(anchor);
    } else {
      document.body.dataset.symbolDock = anchor.dataset.symbolAnchor;
    }
    return;
  }

  delete document.body.dataset.symbolDock;
  const [x, y, scale = 1, blur = 0] = current.position;
  symbol.style.setProperty('--symbol-x', `${x}%`);
  symbol.style.setProperty('--symbol-y', `${y}%`);
  symbol.style.setProperty('--symbol-scale', scale);
  symbol.style.setProperty('--symbol-blur', `${blur}px`);
  symbol.style.setProperty('--symbol-left-inset', x === 0 ? '0px' : 'var(--symbol-inset)');
  symbol.style.setProperty('--symbol-right-inset', x === 100 ? 'calc(var(--symbol-width) * var(--symbol-scale) / 2)' : 'var(--symbol-inset)');

  if (previousAnchor) clearGeometry();
}

function schedulePlacement() {
  if (!reducedMotion.matches && !frame) {
    frame = requestAnimationFrame(placeSymbol);
  }
}

function updateMotion() {
  if (reducedMotion.matches) {
    cancelAnimationFrame(frame);
    cancelAnimationFrame(returnFrame);
    frame = 0;
    returnFrame = 0;
    activeSection = undefined;
    activeAnchor = undefined;
    clearGeometry();
  } else {
    placeSymbol();
  }
  document.body.classList.toggle('symbol-tracking', !reducedMotion.matches);
}

window.addEventListener('scroll', schedulePlacement, { passive: true });
window.addEventListener('resize', schedulePlacement);
window.addEventListener('load', schedulePlacement);
reducedMotion.addEventListener('change', updateMotion);
updateMotion();
