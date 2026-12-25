(() => {
  const form = document.getElementById('consultationForm');
  if (!form) return;

  const step1 = document.getElementById('consultationStep1');
  const step2 = document.getElementById('consultationStep2');
  const progress = [...form.querySelectorAll('.consultation-progress > span')];
  const status = document.getElementById('consultationStatus');
  const submit = document.getElementById('consultationSubmit');
  const accessKey = document.getElementById('web3formsAccessKey');

  const revenue = form.elements.qualification_revenue;
  const profile = form.elements.qualification_type;
  const market = form.elements.target_market;
  const offer = form.elements.service_interest;
  const diagnostic = '21-Day China Brand Globalization Diagnostic';
  const overseas = 'Chinese brand expanding overseas';
  const bands = {
    RMB: ['Under ¥50M', '¥50M to under ¥100M', '¥100M to under ¥1B', '¥1B or more'],
    USD: ['Under $1M', '$1M to under $10M', '$10M to under $50M', '$50M or more']
  };
  function syncProfile() {
    const launch = ['Founder building first brand', 'Other'].includes(profile.value);
    const relevant = launch || profile.value === overseas;
    document.getElementById('consultationMarketLabel').textContent = launch
      ? 'Which region are you targeting for your first launch?' : 'First market on your list';
    document.getElementById('marketField').hidden = !relevant;
    market.disabled = !relevant;
    const currency = profile.value === overseas ? 'RMB' : profile.value === 'International brand entering China' ? 'USD' : '';
    revenue.disabled = !currency;
    document.getElementById('revenueField').hidden = !currency;
    if (currency !== revenue.dataset.currency) {
      revenue.dataset.currency = currency;
      revenue.replaceChildren(new Option('Select a range', ''));
      if (currency) {
        document.getElementById('revenueLabel').textContent = 'Annual revenue in ' + currency + ' (optional)';
        for (const band of bands[currency]) revenue.add(new Option(band, currency + ': ' + band));
        revenue.add(new Option('Prefer not to say'));
      }
    }
  }
  function selectDiagnosticProfile() {
    if (profile.value !== overseas) market.value = '';
    profile.value = overseas;
    syncProfile();
  }
  offer.addEventListener('change', () => {
    if (offer.value === diagnostic) selectDiagnosticProfile();
  });
  profile.addEventListener('change', () => { market.value = ''; syncProfile(); });
  if (new URLSearchParams(location.search).get('offer') === 'diagnostic') {
    offer.value = diagnostic;
    selectDiagnosticProfile();
  } else {
    syncProfile();
  }
  window.addEventListener('pageshow', syncProfile);

  function showStep(number) {
    step1.hidden = number !== 1;
    step2.hidden = number !== 2;
    progress.forEach((item, index) => {
      const current = index === number - 1;
      item.classList.toggle('is-current', current);
      if (current) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });
    status.hidden = true;
    const heading = (number === 1 ? step1 : step2).querySelector('h3');
    heading.setAttribute('tabindex', '-1');
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }

  function validateStep(step) {
    for (const field of step.querySelectorAll('input, select, textarea')) {
      if (!field.checkValidity()) {
        field.reportValidity();
        field.focus();
        return false;
      }
    }
    return true;
  }

  document.getElementById('consultationNext').addEventListener('click', () => {
    if (validateStep(step1)) showStep(2);
  });
  document.getElementById('consultationBack').addEventListener('click', () => showStep(1));

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    if (!validateStep(step1)) { showStep(1); validateStep(step1); return; }
    if (!validateStep(step2)) return;

    if (!accessKey.value.trim()) {
      status.textContent = 'The form is being connected. Please try again shortly.';
      status.hidden = false;
      return;
    }

    submit.disabled = true;
    submit.textContent = 'Sending…';
    status.hidden = true;
    try {
      const firstName = form.elements.full_name.value.trim().split(/\s+/)[0];
      const response = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      const result = await response.json();
      if (!response.ok || result.success !== true) throw new Error('Submission was not accepted');
      form.reset();
      step1.hidden = true;
      step2.hidden = true;
      form.querySelector('.consultation-progress').hidden = true;
      status.textContent = `Thank you, ${firstName}. We’ve received your request. Our team will review it and reply by email.`;
      status.classList.add('is-success');
      status.hidden = false;
      status.focus();
    } catch {
      status.textContent = 'We couldn’t send your request. Please try again or email contact@studiorauda.com.';
      status.hidden = false;
    } finally {
      submit.disabled = false;
      submit.textContent = 'Send request';
    }
  });
})();
