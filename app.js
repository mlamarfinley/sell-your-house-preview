if (document.querySelector('.door')) {
  // The door: scrolling opens it and walks you through to the form.
  const hero = document.querySelector('.hero'), scene = document.querySelector('.scene'), ask = document.querySelector('#ask');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const size = () => {
    const door = document.querySelector('.inside');
    // Enough zoom for the doorway to be wider and taller than the screen.
    scene.style.setProperty('--zoom', 1.25 * Math.max(innerWidth / door.offsetWidth, innerHeight / door.offsetHeight * 1.15) - 1);
    move();
  };
  const move = () => {
    const p = still.matches ? 0 : Math.min(1, Math.max(0, scrollY / (innerHeight * .56)));
    hero.style.setProperty('--p', p.toFixed(4));
    hero.classList.toggle('moved', scrollY > innerHeight * .04);
    hero.style.setProperty('--leaves', p > .03 ? 'visible' : 'hidden');
  };
  addEventListener('scroll', move, { passive: true });
  addEventListener('resize', size);
  size();
  setTimeout(() => document.body.classList.add('ready'), 500);

  // Until someone scrolls, the door swings a little three times to show it opens.
  for (const wait of [3000, 7000, 11000]) setTimeout(() => {
    if (still.matches || scrollY > 5) return;
    hero.classList.add('nudge'); setTimeout(() => hero.classList.remove('nudge'), 750);
  }, wait);

  const enter = e => {
    e.preventDefault();
    const from = scrollY, to = ask.getBoundingClientRect().top + scrollY, t0 = performance.now(), ms = still.matches ? 0 : 1500;
    let stop = false; const halt = () => { stop = true; };
    for (const n of ['wheel', 'touchstart', 'keydown']) addEventListener(n, halt, { once: true, passive: true });
    const step = t => {
      if (stop) return;
      const k = ms ? Math.min(1, (t - t0) / ms) : 1;
      scrollTo({ top: from + (to - from) * (k < .5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2), behavior: 'instant' });
      if (k < 1) requestAnimationFrame(step); else document.querySelector('#address')?.focus({ preventScroll: true });
    };
    requestAnimationFrame(step);
  };
  document.querySelector('.go').addEventListener('click', enter);
  document.querySelector('.hint').addEventListener('click', enter);
  document.querySelector('.door').addEventListener('click', enter);
}

const letter = document.querySelector('.letter');
if (letter) {
  // The letter opens as you read the steps, and shows the address typed in the form.
  const steps = [...document.querySelectorAll('.steps li')], still = matchMedia('(prefers-reduced-motion: reduce)');
  const fold = () => {
    const open = li => {
      const r = li.getBoundingClientRect(), k = (innerHeight * .95 - (r.top + r.height * .4)) / (innerHeight * .3);
      return still.matches ? 1 : Math.min(1, Math.max(0, k));
    };
    letter.style.setProperty('--a', open(steps[1]).toFixed(3));
    letter.style.setProperty('--b', open(steps[2]).toFixed(3));
  };
  addEventListener('scroll', fold, { passive: true });
  addEventListener('resize', fold);
  fold();
  const address = document.querySelector('#address'), there = document.querySelector('#there');
  const write = () => { there.textContent = address.value.trim() || 'Your address'; };
  address.addEventListener('input', write); address.addEventListener('change', write); write();
}

const phone = document.querySelector('#phone'), ok = document.querySelector('.ok');
phone?.addEventListener('input', () => {
  ok.hidden = !phone.value.trim();
  if (ok.hidden) ok.querySelector('input').checked = false;
});

const wrong = {
  address: 'Enter the house address.', name: 'Enter your name.',
  email: 'Enter an email address, like name@example.com.', contact: 'Enter the email or phone number we used.',
};
const done = {
  house: 'Got it. We’ll email you back.',
  buyer: 'You’re on the list.',
  stop: 'Done. We won’t contact you there again.',
};

for (const form of document.querySelectorAll('form')) {
  const msg = form.querySelector('.msg'), button = form.querySelector('button');
  form.addEventListener('input', e => e.target.removeAttribute('aria-invalid'));
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const inputs = [...form.querySelectorAll('input:not([type=checkbox], [type=radio])')];
    inputs.forEach(i => { i.value = i.value.trim(); i.toggleAttribute('aria-invalid', false); });
    const bad = inputs.filter(i => !i.checkValidity());
    if (bad.length) {
      bad.forEach(i => i.setAttribute('aria-invalid', 'true'));
      msg.textContent = wrong[bad[0].name];
      return bad[0].focus();
    }
    if (location.hostname.endsWith('.github.io')) { msg.textContent = 'This is only a preview, so nothing was sent.'; return; }
    msg.textContent = ''; button.disabled = true;
    const data = Object.fromEntries(new FormData(form));
    data.may_call = 'may_call' in data;
    data.areas = new FormData(form).getAll('areas').join(', ');
    const about = new FormData(form).getAll('about').join(', ');
    if (about) data.notes = data.notes ? about + '. ' + data.notes : about;
    try {
      const r = await fetch('/send/' + form.dataset.kind, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
      });
      if (!r.ok) throw new Error(r.status);
      const p = Object.assign(document.createElement('p'), { className: 'done', tabIndex: -1, textContent: done[form.dataset.kind] });
      form.replaceChildren(p); p.focus();
    } catch {
      msg.textContent = 'That didn’t send. Check your connection and try again.';
      button.disabled = false;
    }
  });
}
