(() => {
  const comparison = document.querySelector(".compare");
  const slider = comparison.querySelector("input");
  function updateComparison() {
    comparison.style.setProperty("--split", slider.value + "%");
  }
  slider.addEventListener("input", updateComparison);
  window.addEventListener("pageshow", updateComparison);
  updateComparison();

  const language = document.getElementById("lang");
  const languageHome = language.getAttribute("href");
  const industryButtons = [...document.querySelectorAll(".tabs button")];
  const industryPanels = industryButtons.map(button =>
    document.getElementById(button.getAttribute("aria-controls"))
  );
  const aliases = {
    services: "applications", business: "applications", "industry-use": "applications",
    "services-title": "applications", solutions: "software", "data-flow": "optree",
    platform: "software"
  };
  const researchAliases = {
    about: "lab-title", "about-title": "lab-title", "ai-research": "publications"
  };

  function updateAddress(id) {
    history.replaceState(null, "", "#" + id);
    language.href = languageHome + "#" + id;
  }

  function selectIndustry(index) {
    industryButtons.forEach((button, i) => {
      button.setAttribute("aria-pressed", String(i === index));
      industryPanels[i].hidden = i !== index;
    });
  }

  function navigateToHash() {
    const hash = location.hash.slice(1);
    if (Object.hasOwn(researchAliases, hash)) {
      location.replace("research.html" + location.search + "#" + researchAliases[hash]);
      return;
    }

    language.href = languageHome + location.hash;
    const id = Object.hasOwn(aliases, hash) ? aliases[hash] : hash;
    const target = document.getElementById(id);
    if (!target || id === "inquiry-form") return;

    const industry = industryPanels.findIndex(panel => panel.contains(target));
    if (industry >= 0) selectIndustry(industry);
    if (["cases", "cases-title", "applications"].includes(id)) selectIndustry(0);

    let details = target.closest("details");
    while (details) {
      details.open = true;
      details = details.parentElement.closest("details");
    }
    target.scrollIntoView();
  }

  industryButtons.forEach((button, index) => {
    button.addEventListener("click", () => {
      selectIndustry(index);
      updateAddress(industryPanels[index].id);
    });
  });
  industryButtons[0].parentElement.hidden = false;
  selectIndustry(0);

  document.querySelectorAll(".ship-cases details").forEach(details => {
    details.addEventListener("toggle", () => {
      if (details.open && details.matches(":focus-within")) updateAddress(details.id);
    });
  });

  document.querySelectorAll(".media-details").forEach(details => {
    details.addEventListener("toggle", () => {
      if (!details.open) details.querySelectorAll("video").forEach(video => video.pause());
    });
  });

  navigateToHash();
  window.addEventListener("hashchange", navigateToHash);
  document.addEventListener("click", event => {
    const link = event.target.closest('a[href^="#"]');
    if (link && link.hash === location.hash && !["#point", "#explore", "#inquiry-form"].includes(link.hash)) {
      event.preventDefault();
      navigateToHash();
    }
  });
})();
