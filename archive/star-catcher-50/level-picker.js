"use strict";

function createLevelPicker({ readView, selectStage, returnToMenu }) {
  const dialog = document.querySelector("#game-menu");
  const title = document.querySelector("#menu-title");
  const panel = document.querySelector("#level-panel");
  const note = document.querySelector("#level-note");
  const chapterGrid = document.querySelector("#chapter-grid");
  const stageGrid = document.querySelector("#level-list");
  const back = document.querySelector("#leave-levels");
  let activeChapter = null;

  function makeArt(assets) {
    const art = document.createElement("span");
    art.className = "picker-art";
    art.setAttribute("aria-hidden", "true");
    for (const [index, asset] of assets.entries()) {
      const image = document.createElement("img");
      image.src = `art/${asset}`;
      image.alt = "";
      image.className = index === 0 ? "picker-illustration" : "picker-decoration";
      art.append(image);
    }
    return art;
  }

  function makeBadge(state) {
    const badge = document.createElement("span");
    badge.className = `picker-badge badge-${state}`;
    badge.textContent = { done: "✓", open: "▶", test: "✦", locked: "🔒" }[state];
    badge.setAttribute("aria-hidden", "true");
    return badge;
  }

  function showChapters(preferred = null) {
    const view = readView();
    const cards = chapters.map(chapter => {
      const entries = chapter.stages.map(stage => view.states[stages.indexOf(stage)]);
      const count = entries.filter(state => state === "done").length;
      const locked = entries.every(state => state === "locked");
      const complete = count === entries.length;
      const recommended = !complete && chapter.stages.includes(stages[view.recommended]);
      const button = document.createElement("button");
      const label = document.createElement("strong");
      const marks = document.createElement("span");
      button.className = "chapter-card";
      button.type = "button";
      button.dataset.chapter = chapter.id;
      button.disabled = locked;
      button.toggleAttribute("data-recommended", recommended);
      button.setAttribute("aria-label", `${chapter.name}，已通关 ${count} / ${entries.length} 关${locked ? "，未解锁" : ""}`);
      label.textContent = chapter.name;
      marks.className = "chapter-progress";
      marks.setAttribute("aria-hidden", "true");
      for (const state of entries) {
        const dot = document.createElement("span");
        dot.className = state === "done" ? "is-complete" : "";
        marks.append(dot);
      }
      button.append(makeArt(chapter.art), makeBadge(locked ? "locked" : complete ? "done" : "open"), label, marks);
      button.addEventListener("click", () => showStages(chapter));
      return button;
    });

    activeChapter = null;
    dialog.classList.add("is-level-picker");
    title.textContent = "选择主题";
    note.textContent = "点一幅图，看看里面的关卡。";
    back.textContent = "← 返回菜单";
    chapterGrid.replaceChildren(...cards);
    chapterGrid.hidden = false;
    stageGrid.hidden = true;
    panel.hidden = false;
    dialog.scrollTop = 0;
    const focusCard = cards.find(card => card.dataset.chapter === preferred && !card.disabled)
      ?? cards.find(card => card.hasAttribute("data-recommended")) ?? cards.find(card => !card.disabled);
    focusCard?.focus();
  }

  function showStages(chapter) {
    const view = readView();
    const cards = chapter.stages.map(stage => {
      const index = stages.indexOf(stage);
      const state = view.states[index];
      const status = { done: "已通关", open: "可挑战", test: "测试可选", locked: "未解锁" }[state];
      const button = document.createElement("button");
      const number = document.createElement("span");
      const label = document.createElement("strong");
      button.className = "level-card";
      button.type = "button";
      button.dataset.stage = stage.id;
      button.dataset.chapter = chapter.id;
      button.disabled = state === "locked";
      button.toggleAttribute("data-recommended", index === view.recommended && state !== "done");
      button.setAttribute("aria-label", `第 ${index + 1} 关 ${stage.name}，${status}`);
      number.className = "level-number";
      number.textContent = String(index + 1);
      label.textContent = stage.name;
      button.append(makeArt(stage.art), number, makeBadge(state), label);
      button.addEventListener("click", () => selectStage(index));
      return button;
    });

    activeChapter = chapter;
    title.textContent = chapter.name;
    note.textContent = "点一张可以玩的卡片。";
    back.textContent = "← 返回主题";
    stageGrid.replaceChildren(...cards);
    chapterGrid.hidden = true;
    stageGrid.hidden = false;
    dialog.scrollTop = 0;
    const focusCard = cards.find(card => card.hasAttribute("data-recommended")) ?? cards.find(card => !card.disabled);
    focusCard?.focus();
  }

  back.addEventListener("click", () => {
    if (activeChapter) showChapters(activeChapter.id);
    else returnToMenu();
  });

  return {
    show: showChapters,
    hide() {
      panel.hidden = true;
      dialog.classList.remove("is-level-picker");
    },
  };
}
