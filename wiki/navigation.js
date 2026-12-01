const menu = document.querySelector('.menu-button');
const nav = document.getElementById('series-nav');
const mobile = window.matchMedia('(max-width: 800px)');
const part = document.body.dataset.part;

function closeMenu() {
  menu.setAttribute('aria-expanded', 'false');
}

function syncLayout() {
  menu.hidden = !mobile.matches;
  closeMenu();
}
syncLayout();
mobile.addEventListener('change', syncLayout);
menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'));
});
nav.addEventListener('click', event => {
  if (event.target.closest('a')) closeMenu();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menu.focus({ preventScroll: true });
  }
});

// Before the series had a contents page, Part 1 lived at index.html.
if (!part && location.hash) {
  const oldLink = Array.from(document.querySelectorAll('.contents-part:first-of-type a'))
    .find(link => link.hash && link.hash === location.hash);
  if (oldLink) location.replace(oldLink.href);
}

if (part) {
  const links = Array.from(nav.querySelectorAll('[data-section]'));
  const sections = links.map(link => document.getElementById(link.dataset.section));
  const locationLabel = document.querySelector('.mobile-location');
  let scheduled = false;
  function updateLocation() {
    scheduled = false;
    const offset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) + 2;
    let active = 0;
    for (let i = 1; i < sections.length; i++) {
      if (sections[i].getBoundingClientRect().top > offset) break;
      active = i;
    }
    for (let i = 0; i < links.length; i++) {
      if (i === active) links[i].setAttribute('aria-current', 'location');
      else links[i].removeAttribute('aria-current');
    }
    locationLabel.textContent = 'Part ' + part + ' · ' + links[active].textContent;
  }
  function scheduleUpdate() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(updateLocation);
  }
  for (const event of ['scroll', 'resize', 'hashchange', 'pageshow', 'load']) {
    window.addEventListener(event, scheduleUpdate, { passive: true });
  }
  updateLocation();
}
