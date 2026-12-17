'use strict';

(() => {
  const navigation = document.querySelector('.navigation');
  const toggle = navigation?.querySelector('.menu-toggle');
  const links = navigation?.querySelector('.nav-links');
  if (!toggle || !links) return;
  const mobile = matchMedia('(max-width: 899px)');

  function closeMenu(returnFocus = false) {
    toggle.setAttribute('aria-expanded', 'false');
    links.classList.remove('is-open');
    if (returnFocus) toggle.focus();
  }

  toggle.hidden = false;
  navigation.classList.add('nav-ready');
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    links.classList.toggle('is-open', open);
  });
  links.addEventListener('click', event => {
    if (event.target.closest('a')) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      closeMenu(true);
    }
  });
  document.addEventListener('click', event => {
    if (!navigation.contains(event.target)) closeMenu();
  });
  navigation.addEventListener('focusout', event => {
    if (event.relatedTarget && !navigation.contains(event.relatedTarget)) closeMenu();
  });
  mobile.addEventListener('change', () => closeMenu());
})();
