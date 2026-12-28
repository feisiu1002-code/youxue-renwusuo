(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function markTap(el) {
    if (!el || reduce) return;
    el.classList.remove("is-tapped");
    void el.offsetWidth;
    el.classList.add("is-tapped");
  }

  document.addEventListener("pointerdown", function (event) {
    var card = event.target.closest(".series-card, .route-card");
    if (card) markTap(card);
  });

  if (!reduce && "IntersectionObserver" in window) {
    var nodes = document.querySelectorAll(".learn-task, .game-level, .kit-item, .step, .role-panel, .ar-stop-list li, .closing, .series-card, .route-card");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.remove("reveal-wait");
        entry.target.classList.add("reveal-in");
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12 });
    nodes.forEach(function (node) {
      var rect = node.getBoundingClientRect();
      if (rect.top > window.innerHeight * 0.92) {
        node.classList.add("reveal-wait");
        io.observe(node);
      }
    });
  }

  var trail = document.getElementById("clear-trail");
  if (trail && "MutationObserver" in window) {
    var prev = {};
    trail.querySelectorAll(".clear-stop").forEach(function (stop) {
      prev[stop.getAttribute("data-stop")] = stop.classList.contains("is-locked");
    });
    var mo = new MutationObserver(function () {
      trail.querySelectorAll(".clear-stop").forEach(function (stop) {
        var id = stop.getAttribute("data-stop");
        var locked = stop.classList.contains("is-locked");
        if (prev[id] && !locked && !reduce) {
          stop.classList.remove("is-unlocking");
          void stop.offsetWidth;
          stop.classList.add("is-unlocking");
        }
        prev[id] = locked;
      });
    });
    mo.observe(trail, { attributes: true, subtree: true, attributeFilter: ["class"] });
  }
})();
