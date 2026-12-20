(() => {
  const english = document.documentElement.lang === 'en';
  const inquiry = document.getElementById('inquiry-form');
  const form = inquiry.querySelector('form');
  const open = document.getElementById('contactLink');
  const copy = document.getElementById('copy');
  const recipient = form.dataset.mailto || form.getAttribute('action');
  const address = recipient.slice('mailto:'.length);

  function showInquiry() {
    inquiry.hidden = false;
    open.setAttribute('aria-expanded', 'true');
    inquiry.scrollIntoView();
    form.elements.namedItem('name').focus({preventScroll: true});
  }

  function closeInquiry() {
    inquiry.hidden = true;
    open.setAttribute('aria-expanded', 'false');
    if (location.hash === '#inquiry-form') history.replaceState(null, '', '#contact');
    open.focus();
  }

  open.href = '#inquiry-form';
  open.addEventListener('click', event => {
    event.preventDefault();
    if (inquiry.hidden) showInquiry();
    else closeInquiry();
  });
  document.getElementById('close-form').addEventListener('click', closeInquiry);
  inquiry.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeInquiry();
  });
  if (location.hash === '#inquiry-form') showInquiry();
  window.addEventListener('hashchange', () => {
    if (location.hash === '#inquiry-form') showInquiry();
  });

  copy.hidden = false;
  copy.textContent = address + ' ⧉';
  copy.setAttribute('aria-label', copy.getAttribute('aria-label') + ' ' + address);
  let feedback;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(address);
      copy.textContent = english ? 'Email copied' : '이메일 주소를 복사했습니다';
      clearTimeout(feedback);
      feedback = setTimeout(() => { copy.textContent = address + ' ⧉'; }, 2000);
    } catch {
      copy.textContent = address;
      getSelection().selectAllChildren(copy);
    }
  });

  // No network request or storage. Visitors review and send the draft in their mail app.
  form.addEventListener('submit', event => {
    event.preventDefault();
    const fields = new FormData(form);
    const value = key => fields.getAll(key).map(text => text.trim()).filter(Boolean).join(' / ');
    const subject = '[Optimize3D] ' + value('category') + ' — ' + value('company');
    const labels = english
      ? ['Inquiry', 'Organization', 'Name', 'Phone', 'Email', 'Available data', 'Challenges']
      : ['문의 분야', '소속', '이름', '연락처', '이메일', '보유 데이터', '해결 과제'];
    const keys = ['category', 'company', 'name', 'phone', 'email', 'owned-data', 'challenge'];
    const lines = keys.map((key, i) => value(key) ? labels[i] + ': ' + value(key) : '').filter(Boolean);
    lines.push('', value('details'));
    location.href = recipient + '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(lines.join('\r\n'));
  });
})();
