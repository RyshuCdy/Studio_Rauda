(() => {
  const form = document.getElementById('consultationForm');
  if (!form) return;

  const step1 = document.getElementById('consultationStep1');
  const step2 = document.getElementById('consultationStep2');
  const progress = [...form.querySelectorAll('.consultation-progress > span')];
  const status = document.getElementById('consultationStatus');
  const submit = document.getElementById('consultationSubmit');
  const accessKey = document.getElementById('web3formsAccessKey');

  function showStep(number) {
    step1.hidden = number !== 1;
    step2.hidden = number !== 2;
    progress.forEach((item, index) => item.classList.toggle('is-current', index === number - 1));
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
      const response = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error('Submission was not accepted');
      form.reset();
      step1.hidden = true;
      step2.hidden = true;
      form.querySelector('.consultation-progress').hidden = true;
      status.textContent = 'Thank you. Your request has been sent. We’ll be in touch soon.';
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
