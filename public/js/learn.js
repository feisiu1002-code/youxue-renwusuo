function activateAltTab(group, tab) {
  const tabs = [...group.querySelectorAll("[data-alt-tab]")];
  const panels = [...group.querySelectorAll(".learn-alt-panel")];
  tabs.forEach((button) => {
    const selected = button === tab;
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-selected", selected ? "true" : "false");
    const state = button.querySelector(".learn-alt-tab-state");
    if (state) state.textContent = selected ? "目前查看" : "備選";
  });
  panels.forEach((panel) => {
    const selected = panel.id && tab.getAttribute("aria-controls") === panel.id;
    panel.classList.toggle("is-active", selected);
    panel.hidden = !selected;
    const label = panel.querySelector(".task-option-label");
    if (label) {
      const base = label.textContent.replace(/\s*·\s*(目前查看|備選)\s*$/, "");
      label.textContent = `${base} · ${selected ? "目前查看" : "備選"}`;
    }
  });
}

document.querySelectorAll("[data-alt-group]").forEach((group) => {
  const tabs = [...group.querySelectorAll("[data-alt-tab]")];
  group.addEventListener("click", (event) => {
    const tab = event.target.closest("[data-alt-tab]");
    if (!tab || !group.contains(tab)) return;
    activateAltTab(group, tab);
  });
  group.addEventListener("keydown", (event) => {
    const current = event.target.closest("[data-alt-tab]");
    if (!current) return;
    const index = tabs.indexOf(current);
    if (index < 0) return;
    let next = -1;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % tabs.length;
    if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + tabs.length) % tabs.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = tabs.length - 1;
    if (next < 0) return;
    event.preventDefault();
    tabs[next].focus();
    activateAltTab(group, tabs[next]);
  });
});
