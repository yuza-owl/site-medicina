const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const symbol = document.querySelector('.site-symbol');
const sections = Array.from(document.querySelectorAll('[data-symbol]'), (section) => ({
  section,
  position: section.dataset.symbol.split(' ').map(Number),
  anchor: section.querySelector('[data-symbol-anchor]'),
}));
const travelDuration = 1800;
symbol.style.setProperty('--symbol-travel-time', `${travelDuration}ms`);
let frame = 0;
let returnFrame = 0;
let activeSection;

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

function moveToAnchor(anchor, origin, blur, opacity) {
  const startedAt = performance.now();
  symbol.style.transition = 'filter var(--symbol-travel-time) var(--motion-in-out)';
  setGeometry(origin);
  symbol.style.setProperty('--symbol-blur', `${blur}px`);
  symbol.style.setProperty('--symbol-opacity', opacity);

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
  const reachedPageEnd = document.documentElement.scrollHeight - window.scrollY - viewportHeight <= 1;
  const current = reachedPageEnd
    ? sections[sections.length - 1]
    : sections.findLast(({ section }) => section.getBoundingClientRect().top <= viewportHeight / 2) ?? sections[0];

  if (current === activeSection) return;
  const previous = activeSection;
  const previousAnchor = returnFrame ? null : previous?.anchor;
  const origin = measure(previousAnchor ?? symbol);
  activeSection = current;
  cancelAnimationFrame(returnFrame);
  returnFrame = 0;

  if (current.anchor && !previous) {
    document.body.dataset.symbolDock = current.anchor.dataset.symbolAnchor;
    return;
  }

  delete document.body.dataset.symbolDock;

  const [x, y, scale = 1, blur = 0, opacity = 1] = current.position;
  if (current.anchor) {
    moveToAnchor(current.anchor, origin, blur, opacity);
    return;
  }
  if (previous) {
    symbol.style.transition = 'none';
    setGeometry(origin);
    symbol.getBoundingClientRect();
  }
  symbol.style.setProperty('--symbol-x', `${x}%`);
  symbol.style.setProperty('--symbol-y', `${y}%`);
  symbol.style.setProperty('--symbol-scale', scale);
  symbol.style.setProperty('--symbol-blur', `${blur}px`);
  symbol.style.setProperty('--symbol-opacity', opacity);
  symbol.style.setProperty('--symbol-left-inset', x === 0 ? '0px' : 'var(--symbol-inset)');
  symbol.style.setProperty('--symbol-right-inset', x === 100 ? 'calc(var(--symbol-width) * var(--symbol-scale) / 2)' : 'var(--symbol-inset)');
  clearGeometry();
}

function schedulePlacement() {
  if (!reducedMotion.matches && !frame) {
    frame = requestAnimationFrame(placeSymbol);
  }
}

function updateMotion() {
  document.body.classList.toggle('symbol-tracking', !reducedMotion.matches);
  if (reducedMotion.matches) {
    cancelAnimationFrame(frame);
    cancelAnimationFrame(returnFrame);
    frame = 0;
    returnFrame = 0;
    activeSection = undefined;
    delete document.body.dataset.symbolDock;
    clearGeometry();
  } else {
    placeSymbol();
  }
}

window.addEventListener('scroll', schedulePlacement, { passive: true });
window.addEventListener('resize', schedulePlacement);
window.addEventListener('load', schedulePlacement);
reducedMotion.addEventListener('change', updateMotion);
updateMotion();

if (!reducedMotion.matches && 'IntersectionObserver' in window) {
  const contentObserver = new IntersectionObserver((entries) => {
    let visibleCount = 0;
    let visibleMilestones = 0;

    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;

      const delayStep = target.matches('.history-timeline > li')
        ? visibleMilestones++
        : Math.min(visibleCount++, 4);
      target.style.setProperty('--content-entry-delay', `${delayStep * 90}ms`);
      target.classList.add('content-visible');
      contentObserver.unobserve(target);
    }
  }, { threshold: 0.1 });

  document.querySelectorAll([
    '.masthead > *',
    '.hero-copy > :is(h1, p, .button)',
    '.course-facts > li',
    'main section:not(.legacy) h2',
    'main .diamond-list > li',
    '.terms > li',
    '.history-timeline > li',
    '.faq details',
    'main .button',
    'footer .shell > a',
  ].join(', ')).forEach((element) => {
    contentObserver.observe(element);
  });

  function spellText(target) {
    const text = target.textContent;
    const letters = document.createDocumentFragment();
    let index = 0;

    for (const part of text.split(/(\s+)/u)) {
      if (!part || /^\s+$/u.test(part)) {
        letters.append(part);
        continue;
      }

      const word = document.createElement('span');
      word.className = 'spelling-word';
      word.setAttribute('aria-hidden', 'true');

      for (const character of part) {
        const letter = document.createElement('span');
        letter.className = 'spelling-letter';
        letter.style.setProperty('--letter-delay', `${index * 34}ms`);
        letter.textContent = character;
        word.append(letter);
        index += 1;
      }
      letters.append(word);
    }

    target.replaceChildren();
    const label = document.createElement('span');
    label.className = 'spelling-label';
    label.textContent = text;
    target.append(label);
    target.append(letters);
  }

  const spellingObserver = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;

      spellingObserver.unobserve(target);
      if (!reducedMotion.matches) spellText(target);
    }
  });

  document.querySelectorAll(
    'h2 em, .hero h1 em'
  ).forEach((element) => spellingObserver.observe(element));

  const statFormatter = new Intl.NumberFormat('pt-BR');
  const legacyObserver = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      legacyObserver.unobserve(target);
      if (reducedMotion.matches) continue;

      target.classList.add('legacy-reveal');
      const counters = Array.from(target.querySelectorAll('[data-count]'), (element) => ({
        element,
        finalText: element.textContent,
        value: Number(element.dataset.count),
        suffix: element.dataset.suffix,
      }));
      if (!counters.length) continue;

      let index = 0;
      let number;
      let start = performance.now();

      function countUp(now) {
        if (reducedMotion.matches) {
          for (const { element, finalText } of counters) {
            element.textContent = finalText;
          }
          target.classList.remove('legacy-reveal');
          return;
        }

        const { element, finalText, value, suffix } = counters[index];
        const item = element.closest('li');
        if (!item.classList.contains('stat-visible')) {
          number = document.createTextNode('');
          const ending = document.createElement('span');
          ending.textContent = suffix;
          element.replaceChildren(number, ending);
          item.classList.add('stat-visible');
        }
        const steps = Math.min(10, value);
        const progress = Math.min(1, (now - start) / (steps * 90));
        const currentStep = Math.floor(steps * (1 - (1 - progress) ** 2));
        number.data = currentStep === steps
          ? finalText.slice(0, finalText.length - suffix.length)
          : statFormatter.format(value - steps + currentStep);

        if (currentStep < steps) {
          requestAnimationFrame(countUp);
          return;
        }

        index += 1;
        if (index < counters.length) {
          start = now;
          countUp(now);
        }
      }
      countUp(start);
    }
  }, { threshold: 0.2 });

  document.querySelectorAll('.legacy-heading h2, .legacy .stats').forEach((element) => {
    legacyObserver.observe(element);
  });
}

const floodGallery = document.querySelector('.flood-response-gallery');
if (floodGallery) {
  const photos = [...floodGallery.querySelectorAll('img')];
  const controls = floodGallery.querySelector('.flood-response-gallery-controls');
  const status = controls.querySelector('[role="status"]');
  let currentPhoto = 0;

  for (const button of controls.querySelectorAll('[data-photo-step]')) {
    button.addEventListener('click', () => {
      photos[currentPhoto].hidden = true;
      currentPhoto = (currentPhoto + Number(button.dataset.photoStep) + photos.length) % photos.length;
      photos[currentPhoto].hidden = false;
      status.textContent = `${currentPhoto + 1} de ${photos.length}`;
    });
  }
  controls.hidden = false;
}
