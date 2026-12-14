(() => {
  const compare = document.querySelector('.compare');
  const slider = compare.querySelector('input');
  function setSplit() {
    compare.style.setProperty('--split', slider.value + '%');
  }
  slider.addEventListener('input', setSplit);
  window.addEventListener('pageshow', setSplit);

  const tabs = document.querySelector('.tabs');
  const buttons = [...tabs.querySelectorAll('button')];
  const panels = buttons.map(button => document.getElementById(button.getAttribute('aria-controls')));
  const language = document.querySelector('#lang');
  const alternate = language.getAttribute('href');

  function selectIndustry(panel) {
    panels.forEach((item, i) => {
      item.hidden = item !== panel;
      buttons[i].setAttribute('aria-pressed', String(item === panel));
    });
  }

  // Keep links from earlier versions of the site useful.
  const aliases = new Map([
    ['services', 'applications'], ['business', 'applications'], ['industry-use', 'applications'],
    ['services-title', 'applications'], ['solutions', 'software'], ['data-flow', 'optree'],
    ['platform', 'software'], ['optree-title', 'optree']
  ]);
  const research = new Map([
    ['about', 'lab-title'], ['about-title', 'lab-title'], ['ai-research', 'publications']
  ]);

  function openSection() {
    const hash = location.hash.slice(1);
    if (research.has(hash)) {
      location.replace('research.html' + location.search + '#' + research.get(hash));
      return;
    }
    const target = document.getElementById(aliases.get(hash) || hash);
    if (!target) {
      language.href = alternate;
      return;
    }
    language.href = alternate + '#' + target.id;
    const panel = panels.find(item => item.contains(target));
    if (panel) selectIndustry(panel);
    if (['cases', 'cases-title', 'applications'].includes(target.id)) selectIndustry(panels[0]);
    if (target.tagName === 'DETAILS') target.open = true;
    if (target.id !== 'inquiry-form') target.scrollIntoView();
  }

  buttons.forEach((button, index) => button.addEventListener('click', () => {
    const panel = panels[index];
    selectIndustry(panel);
    history.replaceState(null, '', '#' + panel.id);
    language.href = alternate + '#' + panel.id;
  }));
  tabs.hidden = false;
  selectIndustry(panels[0]);
  openSection();
  window.addEventListener('hashchange', openSection);

  // Reopen the engine explanation even if the address already ends in #optree.
  document.querySelector('a[href="#optree"]').addEventListener('click', () => {
    document.getElementById('optree').open = true;
  });
})();
