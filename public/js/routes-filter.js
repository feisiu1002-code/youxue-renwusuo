const grid = document.getElementById("route-grid");
const form = document.getElementById("route-filters");
if (grid && form) {
  const search = document.getElementById("route-search");
  const audience = document.getElementById("filter-audience");
  const place = document.getElementById("filter-place");
  const duration = document.getElementById("filter-duration");
  const reset = document.getElementById("filter-reset");
  const empty = document.getElementById("route-empty");
  const status = document.getElementById("route-filter-status");
  const cards = () => [...grid.querySelectorAll(".route-card")];

  function unique(values, sortFn) {
    const list = [...new Set(values.filter(Boolean))];
    return sortFn ? list.sort(sortFn) : list.sort((a, b) => a.localeCompare(b, "zh-Hant"));
  }

  function fillSelect(select, values, allLabel) {
    const current = select.value;
    select.innerHTML = "";
    const all = document.createElement("option");
    all.value = "";
    all.textContent = allLabel;
    select.append(all);
    for (const value of values) {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      select.append(option);
    }
    if (values.includes(current)) select.value = current;
  }

  function placeTokens(card) {
    const raw = card.getAttribute("data-place-tokens") || card.getAttribute("data-place") || "";
    return raw.split(/\s+/).map((token) => token.trim()).filter(Boolean);
  }

  function searchHaystack(card) {
    return [
      card.getAttribute("data-code"),
      card.getAttribute("data-code-label"),
      card.getAttribute("data-title"),
      card.getAttribute("data-place"),
      card.getAttribute("data-place-tokens"),
      card.getAttribute("data-audience"),
      card.getAttribute("data-duration"),
    ]
      .join(" ")
      .toLowerCase();
  }

  function apply() {
    const query = (search.value || "").trim().toLowerCase();
    const audienceValue = audience.value;
    const placeValue = place.value;
    const durationValue = duration.value;
    let shown = 0;
    for (const card of cards()) {
      const matchAudience = !audienceValue || card.getAttribute("data-audience") === audienceValue;
      const matchPlace = !placeValue || placeTokens(card).includes(placeValue);
      const matchDuration = !durationValue || card.getAttribute("data-duration") === durationValue;
      const matchQuery = !query || searchHaystack(card).includes(query);
      const visible = matchAudience && matchPlace && matchDuration && matchQuery;
      card.hidden = !visible;
      if (visible) shown += 1;
    }
    if (empty) empty.hidden = shown !== 0;
    if (status) {
      const total = cards().length;
      const filtering = query || audienceValue || placeValue || durationValue;
      status.textContent = filtering
        ? `顯示 ${shown} / ${total} 條線路`
        : `共 ${total} 條線路`;
    }
  }

  fillSelect(
    audience,
    unique(cards().map((card) => card.getAttribute("data-audience"))),
    "全部對象"
  );
  fillSelect(
    place,
    unique(cards().flatMap(placeTokens)),
    "全部地區"
  );
  fillSelect(
    duration,
    unique(cards().map((card) => card.getAttribute("data-duration")), (a, b) => parseInt(a, 10) - parseInt(b, 10)),
    "全部日數"
  );

  form.addEventListener("input", apply);
  form.addEventListener("change", apply);
  form.addEventListener("submit", (event) => event.preventDefault());
  if (reset) {
    reset.addEventListener("click", () => {
      form.reset();
      apply();
    });
  }
  apply();
}
