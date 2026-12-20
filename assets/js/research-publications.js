// Keep the selected study when switching languages.
(() => {
  const link = document.getElementById('lang');
  if (!link) return;
  const address = link.getAttribute('href');
  const sync = () => { link.href = address + location.hash; };
  sync();
  window.addEventListener('hashchange', sync);
})();

// Filter the illustrated publications while keeping DOI links and direct links to a paper.
(() => {
  const filters = document.querySelector(".paper-filters");
  const papers = [...document.querySelectorAll("#recent-papers .paper-row")];
  if (!filters || !papers.length) return;
  const choices = [...filters.querySelectorAll("button[data-year]")];
  const result = filters.querySelector("output");
  const english = document.documentElement.lang === "en";

  function filter(year) {
    let matches = 0;
    for (const paper of papers) {
      const date = paper.querySelector("time").dateTime;
      paper.hidden = year !== "all" && !date.startsWith(year);
      if (!paper.hidden) matches += 1;
    }
    for (const button of choices) {
      button.setAttribute("aria-pressed", String(button.dataset.year === year));
    }
    result.textContent = english ? `${matches} papers` : `${matches}편`;
  }

  for (const button of choices) {
    button.addEventListener("click", () => filter(button.dataset.year));
  }

  window.addEventListener("hashchange", () => {
    const paper = document.getElementById(location.hash.slice(1));
    if (papers.includes(paper) && paper.hidden) {
      filter("all");
      paper.scrollIntoView();
    }
  });

  filters.hidden = false;
  filter("all");
})();
