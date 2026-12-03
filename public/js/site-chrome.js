"use strict";

function closeMobileNavs(except) {
  document.querySelectorAll("details.mobile-nav[open]").forEach((nav) => {
    if (nav !== except) nav.removeAttribute("open");
  });
}

document.addEventListener("click", (event) => {
  const nav = event.target.closest("details.mobile-nav");
  if (!nav) closeMobileNavs();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeMobileNavs();
});
