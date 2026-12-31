"use strict";

(() => {
  const menuButton = document.querySelector("[data-open-menu]");
  const menu = document.getElementById(menuButton.getAttribute("aria-controls"));
  const fullscreenButton = menu.querySelector("[data-fullscreen]");
  const menuStatus = menu.querySelector(".menu-status");

  menuButton.addEventListener("click", () => {
    if (menu.open) return;
    menuStatus.textContent = "";
    menu.dispatchEvent(new Event("game-menu-opening"));
    menu.showModal();
  });

  function updateFullscreenButton() {
    fullscreenButton.textContent = document.fullscreenElement ? "退出全屏" : "进入全屏";
  }

  if (document.fullscreenEnabled && document.documentElement.requestFullscreen) {
    fullscreenButton.hidden = false;
    document.addEventListener("fullscreenchange", updateFullscreenButton);
    fullscreenButton.addEventListener("click", async () => {
      menuStatus.textContent = "";
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {
        menuStatus.textContent = "当前浏览器无法切换全屏。";
      }
    });
  }
})();
