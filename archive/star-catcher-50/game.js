"use strict";

const starColors = {
  gold: { label: "金色星星", edge: "#ea991b", fill: "#ffd83f" },
  blue: { label: "蓝色星星", edge: "#2488db", fill: "#54c5ff" },
  pink: { label: "粉色星星", edge: "#de408e", fill: "#ff83bf" },
  mint: { label: "绿色星星", edge: "#249c6a", fill: "#75eba1" },
  violet: { label: "紫色星星", edge: "#8058d7", fill: "#be9aff" },
};
const freeStarColors = ["gold", "pink", "blue"];
const landingWindow = .66;
const sparkColors = ["#fff1a8", "#ffb9dc", "#c2ffeb", "#fff9e8"];
const basinRimHeight = 105 / 158;
const basinHalfOpening = 79 / 180;
const progressKey = "pocket-stars.star-catcher.progress.v2";
const knownStageIds = new Set(stages.map(stage => stage.id));
const localPreview = location.protocol === "file:" || ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
const playfield = document.querySelector("#playfield");
const basket = document.querySelector("#basket");
const motionTrails = document.querySelector("#motion-trails");
const pieces = document.querySelector("#pieces");
const bursts = document.querySelector("#bursts");
const reactions = document.querySelector("#reactions");
const colorTransitions = document.querySelector("#color-transitions");
const guide = document.querySelector("#guide");
const stageLabel = document.querySelector("#stage-label");
const goalStars = document.querySelector("#goal-stars");
const colorBoard = document.querySelector("#color-board");
const cardHint = document.querySelector("#card-hint");
const basketColors = document.querySelector("#basket-colors");
const targetStar = document.querySelector("#target-star");
const targetLabel = document.querySelector("#target-label");
const roundFeedback = document.querySelector("#round-feedback");
const starTemplate = document.querySelector("#star-template");
const landmarkField = document.querySelector("#landmark-field");
const energyEffects = document.querySelector("#energy-effects");
const slideGuides = document.querySelector("#slide-guides");
const heroSticker = document.querySelector("#hero-sticker");
const overlay = document.querySelector("#overlay");
const overlayKicker = document.querySelector("#overlay-kicker");
const overlayTitle = document.querySelector("#overlay-title");
const overlayCopy = document.querySelector("#overlay-copy");
const actionButton = document.querySelector("#action");
const roundResults = document.querySelector("#round-results");
const roundResultValues = document.querySelector("#round-result-values");
const replayRound = document.querySelector("#replay-round");
const saveResult = document.querySelector("#save-result");
const resultTools = document.querySelector("#result-tools");
const routeChoices = document.querySelector("#route-choices");
const overlayLevels = document.querySelector("#overlay-levels");
const menuButton = document.querySelector("[data-open-menu]");
const gameMenu = document.querySelector("#game-menu");
const menuTitle = document.querySelector("#menu-title");
const menuHome = document.querySelector("#menu-home");
const menuLevels = document.querySelector("#menu-levels");
const testLevels = document.querySelector("#test-levels");
const announcement = document.querySelector("#announcement");

const heldKeys = new Set();
const fallingItems = [];
const activities = createChapterActivities(playfield, makeStarArt);
const recentDropPositions = [];
let lastTargetPosition = null;
let phase = "ready";
const progress = readProgress();
let stageIndex = continueStageIndex();
let score = 0;
let basketPosition = .5;
let previousBasketPosition = .5;
let basketLean = 0;
let trailCooldown = 0;
let nextStarIn = 0;
let itemNumber = 0;
let colorPlan = null;
let cardTimeLeft = 0;
let batchStart = 0;
let firstChoiceDrop = -1;
let nextTargetCue = null;
let consecutiveDecoys = 0;
let feedbackLeft = 0;
let lastFrameTime = null;
let frameId = null;
let activePointer = null;
let resumeAfterMenu = false;
let testLevelSelection = false;
let practiceStage = false;
let roundStats;
let activeRoute = null;
let sequentialReplay = false;
const replayProgressKey = `${progressKey}.replay`;

function readReplayStage() {
  try {
    const saved = localStorage.getItem(replayProgressKey);
    return stages.findIndex(stage => stage.id === saved);
  } catch {
    return -1;
  }
}

function saveReplayStage(index) {
  try {
    if (stages[index]) localStorage.setItem(replayProgressKey, stages[index].id);
    else localStorage.removeItem(replayProgressKey);
  } catch {
    return;
  }
}

function startReplayFromBeginning() {
  stageIndex = 0;
  sequentialReplay = !testLevelSelection;
  if (sequentialReplay) saveReplayStage(stageIndex);
  startStage();
}

function readProgress() {
  const completed = new Set();
  const state = { completed, lastCleared: null };
  try {
    const saved = JSON.parse(localStorage.getItem(progressKey));
    if (Array.isArray(saved?.completed)) {
      for (const id of saved.completed) {
        if (knownStageIds.has(id)) completed.add(id);
      }
    }
    if (completed.has(saved?.lastCleared)) state.lastCleared = saved.lastCleared;
  } catch {
    return state;
  }
  return state;
}

function refreshProgress() {
  const saved = readProgress();
  for (const id of saved.completed) progress.completed.add(id);
  progress.lastCleared ??= saved.lastCleared;
}

function isStageUnlocked(index) {
  const stage = stages[index];
  if (!stage) return false;
  return index === 0 || progress.completed.has(stage.id) || progress.completed.has(stages[index - 1].id);
}

function continueStageIndex() {
  const canContinue = index => isStageUnlocked(index) && !progress.completed.has(stages[index].id);
  const last = stages.findIndex(stage => stage.id === progress.lastCleared);
  if (last >= 0 && canContinue(last + 1)) return last + 1;
  const next = stages.findIndex((stage, index) => canContinue(index));
  return next >= 0 ? next : stages.length - 1;
}

function saveCompletedStage() {
  if (practiceStage) return;
  refreshProgress();
  const { id } = stages[stageIndex];
  if (progress.completed.has(id)) return;
  progress.completed.add(id);
  progress.lastCleared = id;
  try {
    localStorage.setItem(progressKey, JSON.stringify({ completed: [...progress.completed], lastCleared: id }));
  } catch {
    return;
  }
}

function currentStageName() {
  return `第 ${stageIndex + 1} 关 · ${stages[stageIndex].name}`;
}

function stageGoal(stage) {
  if (stage.lights) return stage.lights.reduce((total, stop) => total + stop.charge, 0);
  return stage.targets ? stage.targets.reduce((total, batch) => total + batch.count, 0) : chapterActivityGoal(stage) ?? stage.goal;
}

const lightLandmarks = {
  house: { name: "月亮小屋", art: "moon-house.svg" },
  rover: { name: "月球车", art: "moon-rover.svg" },
  rocket: { name: "星星火箭", art: "moon-rocket.svg" },
};
const landmarkCharge = new Map();

function hasColoredLandmarks(stage) {
  return Boolean(stage.lights?.[0]?.color);
}

function availableLandmarks(stage) {
  return stage.lights.filter(stop => (landmarkCharge.get(stop.station) ?? 0) < stop.charge
    && !fallingItems.some(item => item.color === stop.color));
}

function showLandmarks(stage) {
  const stops = stage.lights ?? [];
  landmarkField.hidden = stops.length === 0;
  landmarkCharge.clear();
  const buildings = stops.map(stop => {
    const building = document.createElement("div");
    const image = document.createElement("img");
    const label = document.createElement("strong");
    const meter = document.createElement("span");
    building.className = "landmark";
    building.dataset.station = stop.station;
    image.src = `art/${lightLandmarks[stop.station].art}`;
    image.alt = "";
    if (stop.color) {
      building.style.setProperty("--landmark-color", starColors[stop.color].fill);
      label.append(makeStarArt(stop.color));
    }
    label.append(lightLandmarks[stop.station].name);
    meter.className = "landmark-meter";
    for (let index = 0; index < stop.charge; index += 1) {
      const cell = document.createElement("span");
      meter.append(cell);
    }
    building.append(image, label, meter);
    return building;
  });
  landmarkField.replaceChildren(...buildings);
  updateLandmarks(stage);
}

function showProgressTravel(destination, amount, catchLine, color, label = "") {
  const field = playfield.getBoundingClientRect();
  const meter = destination.getBoundingClientRect();
  const pointX = meter.left - field.left + meter.width / 2;
  const pointY = meter.top - field.top + meter.height / 2;
  const startX = basketPosition * field.width;
  const startY = catchLine * field.height;
  for (let index = 0; index < amount; index += 1) {
    const flight = document.createElement("span");
    flight.className = "charge-flight";
    flight.style.setProperty("--energy-x", `${startX + index * 10}px`);
    flight.style.setProperty("--energy-y", `${startY}px`);
    flight.style.setProperty("--energy-dx", `${pointX - startX - index * 10}px`);
    flight.style.setProperty("--energy-dy", `${pointY - startY}px`);
    flight.style.animationDelay = `${index * 65}ms`;
    flight.append(makeStarArt(color));
    energyEffects.append(flight);
    window.setTimeout(() => flight.remove(), 720);
  }
  if (!label) return;
  const impact = document.createElement("span");
  impact.className = "charge-impact";
  impact.textContent = label;
  impact.style.setProperty("--energy-x", `${pointX}px`);
  impact.style.setProperty("--energy-y", `${pointY}px`);
  energyEffects.append(impact);
  window.setTimeout(() => impact.remove(), 1020);
}

function updateLandmarks(stage, before = score, catchLine = 0, matched = null) {
  if (!stage.lights) return "";
  let used = 0;
  const newlyLit = [];
  for (const [index, stop] of stage.lights.entries()) {
    const building = landmarkField.children[index];
    const remaining = stop.color ? landmarkCharge.get(stop.station) ?? 0 : Math.max(0, score - used);
    const lit = remaining >= stop.charge;
    if (lit && !building.classList.contains("is-lit")) newlyLit.push(lightLandmarks[stop.station].name);
    building.classList.toggle("is-lit", lit);
    building.classList.toggle("is-current", !lit && Boolean(stop.color || score >= used));
    for (const [slot, dot] of Array.from(building.lastElementChild.children).entries()) {
      dot.classList.toggle("is-powered", slot < remaining);
    }
    const delta = stop.color ? (matched === stop ? score - before : 0) : Math.min(score, used + stop.charge) - Math.max(before, used);
    if (delta > 0) showProgressTravel(building.lastElementChild, delta, catchLine, stop.color ?? "gold", `+${delta}`);
    used += stop.charge;
  }
  return newlyLit.length ? `${newlyLit.join("和")}亮啦！` : "";
}

function drawColorPlan(stage) {
  if (!stage.drawTargets) return stage.targets ?? null;
  let palette = [...stage.palette];
  let previous = null;
  const pattern = stage.repeatMotif ? stage.targets.slice(0, stage.patternGroup) : stage.targets;
  const drawn = pattern.map(batch => {
    if (!palette.length) palette = [...stage.palette];
    const choices = palette.filter(color => color !== previous);
    const next = choices[Math.floor(Math.random() * choices.length)];
    const index = palette.indexOf(next);
    const [color] = palette.splice(index, 1);
    previous = color;
    return { ...batch, color };
  });
  return stage.repeatMotif ? stage.targets.map((batch, index) => ({ ...batch, color: drawn[index % drawn.length].color })) : drawn;
}

function currentTargetColor() {
  if (!colorPlan) return null;
  let remaining = score;
  for (const batch of colorPlan) {
    if (remaining < batch.count) return batch.color;
    remaining -= batch.count;
  }
  return null;
}

function makeStarArt(color = "gold") {
  const star = starTemplate.content.firstElementChild.cloneNode(true);
  star.style.setProperty("--star-edge", starColors[color].edge);
  star.style.setProperty("--star-fill", starColors[color].fill);
  return star;
}

function showColorCard(stage) {
  const color = currentTargetColor();
  colorBoard.hidden = !color || Boolean(stage.cardSeconds && cardTimeLeft <= 0);
  if (color && colorBoard.dataset.color !== color) {
    colorBoard.dataset.color = color;
    targetStar.replaceChildren(makeStarArt(color));
    targetLabel.textContent = starColors[color].label;
  }
  updateBasketColors(stage);
}

function updateBasketColors(stage) {
  const color = currentTargetColor();
  let colors = [];
  if (color) {
    if (!colorBoard.hidden) colors = [color];
  } else if (!stage.targets && hasColoredLandmarks(stage)) {
    colors = stage.lights.filter(stop => (landmarkCharge.get(stop.station) ?? 0) < stop.charge).map(stop => stop.color);
  } else {
    colors = activities.neededColors();
  }
  const layout = colors.join(" ");
  if (basketColors.dataset.colors === layout) return;
  basketColors.dataset.colors = layout;
  basketColors.hidden = !colors.length;
  basketColors.replaceChildren(...colors.map(key => {
    const segment = document.createElement("span");
    segment.style.backgroundColor = starColors[key].fill;
    return segment;
  }));
}

function remindBasketColor() {
  if (basketColors.hidden) return;
  basketColors.classList.remove("is-reminder");
  void basketColors.offsetWidth;
  basketColors.classList.add("is-reminder");
}

function revealColorCard(stage) {
  cardTimeLeft = stage.cardSeconds ?? 0;
  showColorCard(stage);
}

function showStageArt(stage) {
  playfield.classList.toggle("rainbow-stage", Boolean(stage.targets));
  playfield.classList.toggle("lights-stage", Boolean(stage.lights));
  playfield.classList.toggle("slides-stage", Boolean(stage.slide));
  showLandmarks(stage);
  activities.reset(stage);
  heroSticker.replaceChildren(makeStarArt(colorPlan?.[0].color));
}

function showGoal() {
  const stage = stages[stageIndex];
  const goal = stageGoal(stage);
  const order = colorPlan?.map(batch => batch.color).join("-") ?? "stars";
  const layout = `${stageIndex}:${order}`;
  goalStars.toggleAttribute("data-brief", Boolean(stage.cardSeconds));
  goalStars.toggleAttribute("data-pattern", Boolean(stage.pattern));
  if (goalStars.dataset.layout !== layout) {
    const colors = colorPlan?.flatMap(batch => Array(batch.count).fill(batch.color)) ?? Array(goal).fill("gold");
    const slots = colors.map(color => {
      const slot = document.createElement("span");
      slot.append(makeStarArt(color));
      return slot;
    });
    goalStars.replaceChildren(...slots);
    goalStars.dataset.layout = layout;
  }
  goalStars.setAttribute("aria-label", `${stage.lights ? "充能" : "收集"}进度：${score} / ${goal}`);
  for (const [index, star] of Array.from(goalStars.children).entries()) {
    star.classList.toggle("is-collected", index < score);
    star.classList.toggle("is-next", Boolean(stage.pattern && index === score));
    star.classList.toggle("ends-motif", Boolean(stage.patternGroup && (index + 1) % stage.patternGroup === 0 && index + 1 < goal));
  }
  activities.render(score);
  stageLabel.textContent = `${practiceStage ? "测试 · " : ""}第 ${stageIndex + 1} 关`;
  showColorCard(stage);
}

function moveBasket(position, margin) {
  basketPosition = Math.max(margin, Math.min(1 - margin, position));
  playfield.style.setProperty("--basket-x", `${basketPosition * 100}%`);
}

function updateBasketArt(step, width, basketWidth) {
  const travel = (basketPosition - previousBasketPosition) * width;
  previousBasketPosition = basketPosition;
  const targetLean = Math.max(-14, Math.min(14, travel * .7));
  basketLean += (targetLean - basketLean) * (1 - Math.exp(-step * (targetLean ? 40 : 12)));
  if (Math.abs(basketLean) < .1) basketLean = 0;
  basket.style.setProperty("--basket-lean", `${basketLean}deg`);
  trailCooldown -= step;
  if (Math.abs(travel) < 3 || trailCooldown > 0) return;

  const direction = Math.sign(travel);
  const trail = document.createElement("span");
  trail.className = "motion-spark";
  trail.style.setProperty("--trail-x", `${basketPosition * width - direction * basketWidth * .46}px`);
  trail.style.setProperty("--trail-drift", `${-direction * 22}px`);
  motionTrails.append(trail);
  trailCooldown = .055;
  window.setTimeout(() => trail.remove(), 340);
}

function spawnAcross(stage) {
  if (itemNumber === 0) return .5;
  const lanes = activeRoute?.lanes ?? stage.lanes;
  if (lanes) {
    const index = stage.randomLanes ? Math.floor(Math.random() * lanes.length) : (itemNumber - 1) % lanes.length;
    return lanes[index];
  }
  const spread = stage.spread ?? stage.reach;
  return .5 + (Math.random() * 2 - 1) * spread;
}

function spawnStarColor(stage, target) {
  if (stage.pairs) return activities.pairColor(activeFallingItems(), consecutiveDecoys, () => canLeadWithDecoy(getDropPace(stage).capacity));
  if (stage.puzzle?.palette) return activities.puzzleSpawnColor(activeFallingItems(), itemNumber);
  if (hasColoredLandmarks(stage)) {
    const available = availableLandmarks(stage);
    return available[itemNumber % available.length].color;
  }
  if (!target) return freeStarColors[itemNumber % freeStarColors.length];
  if (stage.colorLesson) {
    if (score === 0 || itemNumber === firstChoiceDrop + 1) return target;
    if (itemNumber === firstChoiceDrop) return stage.palette.find(color => color !== target);
  }
  const isDecoy = stage.rain
    ? fallingItems.some(item => !item.retired && item.color === target) || canLeadWithDecoy(getDropPace(stage).capacity)
    : stage.decoyChance && itemNumber !== batchStart
      && consecutiveDecoys < stage.maxDecoys && Math.random() < stage.decoyChance;
  if (!isDecoy) return target;
  const alternatives = stage.palette.filter(color => color !== target);
  return alternatives[Math.floor(Math.random() * alternatives.length)];
}

function canLeadWithDecoy(capacity) {
  const maxBeforeTarget = Math.min(2, capacity - 1);
  return consecutiveDecoys < maxBeforeTarget && Math.random() < (capacity > 2 ? .58 : .42);
}

function getDropPace(stage) {
  if (!stage.rain) return stage;
  let current = stage.rain[0];
  for (const phase of stage.rain) {
    if (score < phase.after) break;
    current = phase;
  }
  return current;
}

function usefulColor(stage, color, target) {
  if (target) return color === target;
  if (stage.pairs) return activities.canAccept({ color });
  if (stage.puzzle?.palette) return stage.puzzle.palette.includes(color);
  return true;
}

function hasClearLanding(stage, color, target, across, down, width, catchRange, catchLine) {
  if (!stage.rain) return true;
  const eta = (catchLine - down) / stage.speed;
  const useful = usefulColor(stage, color, target);
  return fallingItems.every(item => {
    if (item.retired || item.down >= catchLine || usefulColor(stage, item.color, target) === useful) return true;
    const otherEta = (catchLine - item.down) / item.speed;
    const sameWindow = Math.abs(eta - otherEta) < landingWindow;
    return !sameWindow || Math.abs(across - item.across) * width > catchRange * 2;
  });
}

function sampleDropRange(left, right) {
  return Array.from({ length: 9 }, (_, index) => left + (right - left) * index / 8);
}

function dropAlternatives(stage) {
  const lanes = activeRoute?.lanes ?? stage.lanes;
  if (lanes) return lanes;
  const spread = stage.spread ?? stage.reach;
  return sampleDropRange(.5 - spread, .5 + spread);
}

function findDropPosition(stage, color, target, down, width, catchRange, catchLine) {
  const firstChoice = stage.colorLesson && itemNumber === firstChoiceDrop;
  const secondChoice = stage.colorLesson && itemNumber === firstChoiceDrop + 1 && score > 0;
  const preferred = firstChoice ? (basketPosition < .5 ? .75 : .25)
    : secondChoice ? (recentDropPositions.at(-1) < .5 ? .75 : .25) : spawnAcross(stage);
  if (itemNumber === 0) return preferred;

  const byPreference = (first, second) => Math.abs(first - preferred) - Math.abs(second - preferred);
  const typical = [preferred, ...[...dropAlternatives(stage)].sort(byPreference)];
  const candidates = [...typical, ...sampleDropRange(.08, .92).sort(byPreference)];
  const away = candidates.filter(across => Math.abs(across - basketPosition) * width > catchRange + 3);
  const clear = away.filter(across => hasClearLanding(stage, color, target, across, down, width, catchRange, catchLine));
  if (secondChoice) {
    const otherSide = across => (across < .5) !== (recentDropPositions.at(-1) < .5) && Math.abs(across - recentDropPositions.at(-1)) * width > 2 * catchRange;
    const opposite = clear.find(otherSide);
    if (opposite !== undefined) return opposite;
  }

  const last = recentDropPositions.at(-1) ?? null;
  const paired = usefulColor(stage, color, target) ? lastTargetPosition : null;
  const recent = stage.lanes ? [last, paired] : [...recentDropPositions, paired];
  const visible = fallingItems.filter(item => !item.retired && item.down < catchLine).map(item => item.across);
  const spacing = Math.max(.055, Math.min(.10, catchRange * .60 / width));
  const avoids = (across, positions) => positions.every(position => position === null || Math.abs(across - position) >= spacing);
  return clear.find(across => avoids(across, [...recent, ...visible]))
    ?? clear.find(across => avoids(across, [last, paired]))
    ?? away.find(across => avoids(across, [last]))
    ?? away.find(across => last === null || Math.abs(across - last) > .01)
    ?? candidates.reduce((furthest, across) => Math.abs(across - basketPosition) > Math.abs(furthest - basketPosition) ? across : furthest);
}

function makeSlide(layout, across, catchLine, color) {
  const reach = layout.reach * (layout.varied && itemNumber % 3 === 1 ? .60 : 1);
  const direction = layout.leftOnly || itemNumber % 2 === 0 ? -1 : 1;
  const pickStart = side => Math.max(.08, Math.min(.92, across + reach * side));
  const planned = pickStart(direction);
  const start = Math.abs(planned - across) >= reach * .58 ? planned : pickStart(-direction);
  const entry = Math.min(.25, catchLine - .28);
  const exit = Math.min(.67, catchLine - .14);
  const points = [{ across: start, down: entry }];
  if (layout.returning) points.push({ across: pickStart(-direction), down: (entry + exit) / 2 });
  points.push({ across, down: exit });
  const namespace = "http://www.w3.org/2000/svg";
  const guide = document.createElementNS(namespace, "g");
  const path = document.createElementNS(namespace, "path");
  const exitMark = document.createElementNS(namespace, "circle");
  guide.setAttribute("class", "slide-path");
  guide.style.setProperty("--slide-color", starColors[color].fill);
  const segments = points.slice(1).map((end, index) => ({ start: points[index], end }));
  const curves = segments.map(({ start, end }) => {
    const span = end.down - start.down;
    return `C ${start.across * 100} ${(start.down + span / 3) * 100}, ${end.across * 100} ${(start.down + span * 2 / 3) * 100}, ${end.across * 100} ${end.down * 100}`;
  });
  path.setAttribute("class", "slide-route");
  path.setAttribute("d", `M ${start * 100} ${entry * 100} ${curves.join(" ")}`);
  exitMark.setAttribute("class", "slide-exit");
  exitMark.setAttribute("cx", String(across * 100));
  exitMark.setAttribute("cy", String(exit * 100));
  exitMark.setAttribute("r", "1.1");
  guide.append(path, exitMark);
  slideGuides.append(guide);
  return { segments, exit, guide };
}

function addFallingItem(stage, width, height, catchRange, catchLine) {
  const target = currentTargetColor();
  const charged = stage.brightEvery && (itemNumber + 1) % stage.brightEvery === 0;
  const energy = charged ? 2 : 1;
  const color = energy === 2 && !hasColoredLandmarks(stage) ? "gold" : spawnStarColor(stage, target);
  const down = target ? .24 : .15;
  const across = findDropPosition(stage, color, target, down, width, catchRange, catchLine);
  const node = document.createElement("span");
  node.className = "falling-star";
  node.classList.toggle("is-charged", energy === 2);
  if (color === nextTargetCue && color === target) {
    node.classList.add("is-cued-target");
    node.style.setProperty("--cue-tint", starColors[color].fill);
    nextTargetCue = null;
  }
  node.dataset.color = color;
  node.append(makeStarArt(color));
  if (charged) {
    node.style.setProperty("--charge-tint", starColors[color].fill);
    const sparkles = document.createElement("span");
    sparkles.className = "charged-sparkles";
    node.append(sparkles);
  }
  const decoySlide = stage.visitorSlide && score >= stage.visitorSlide.after && !usefulColor(stage, color, target) ? stage.visitorSlide : null;
  const slideLayout = stage.slide ?? decoySlide;
  const slide = slideLayout ? makeSlide(slideLayout, across, catchLine, color) : null;
  let beacon = null;
  if (stage.landingPreview) {
    beacon = document.createElement("span");
    beacon.className = "drop-beacon";
    beacon.style.setProperty("--beacon-x", `${across * 100}%`);
    beacon.style.setProperty("--beacon-y", `${catchLine * 100}%`);
    pieces.append(beacon);
  }
  const item = { node, across, color, down, speed: stage.speed, energy, slide, beacon };
  activities.decorate(item, activeFallingItems(), itemNumber);
  positionItem(item, width, height);
  pieces.append(node);
  fallingItems.push(item);
  recentDropPositions.push(across);
  if (recentDropPositions.length > 2) recentDropPositions.shift();
  if (usefulColor(stage, color, target)) {
    lastTargetPosition = across;
  }
  consecutiveDecoys = usefulColor(stage, color, target) ? 0 : consecutiveDecoys + 1;
  itemNumber += 1;
}

function positionItem(item, width, height) {
  let lane = item.across;
  if (item.slide) {
    const { segments, exit, guide } = item.slide;
    const segment = segments.find(entry => item.down <= entry.end.down) ?? segments.at(-1);
    const point = Math.max(0, Math.min(1, (item.down - segment.start.down) / (segment.end.down - segment.start.down)));
    const ease = point * point * (3 - 2 * point);
    lane = segment.start.across + (segment.end.across - segment.start.across) * ease;
    guide.classList.toggle("is-ended", item.down >= exit);
  }
  item.node.style.setProperty("--star-x", `${lane * width}px`);
  item.node.style.setProperty("--star-y", `${item.down * height}px`);
}

function showBurst(across, down, count, colors = sparkColors) {
  const group = document.createElement("span");
  for (let index = 0; index < count; index += 1) {
    const spark = document.createElement("span");
    const angle = Math.PI * index / (count - 1);
    const distance = 43 + (index % 3) * 21;
    const side = Math.cos(angle) * distance;
    const height = Math.sin(angle) * distance;
    spark.className = "burst-piece";
    spark.textContent = index % 2 ? "✦" : "●";
    spark.style.setProperty("--spark-color", colors[index % colors.length]);
    spark.style.setProperty("--burst-x", `calc(${across * 100}% + ${side * .18}px)`);
    spark.style.setProperty("--burst-y", `calc(${down * 100}% - ${height * .18}px)`);
    spark.style.setProperty("--burst-dx", `${side}px`);
    spark.style.setProperty("--burst-dy", `${-height - 12}px`);
    group.append(spark);
  }
  bursts.append(group);
  window.setTimeout(() => group.remove(), 680);
}

function showRoundFeedback(message) {
  roundFeedback.textContent = message;
  roundFeedback.hidden = false;
  feedbackLeft = 1.35;
}

function showPickupRing(item, catchLine) {
  const ring = document.createElement("span");
  ring.className = item.magnet ? "pickup-ring pickup-magnet" : "pickup-ring pickup-light";
  ring.style.setProperty("--pickup-x", `${basketPosition * 100}%`);
  ring.style.setProperty("--pickup-y", `${catchLine * 100}%`);
  ring.style.setProperty("--pickup-tint", item.magnet ? "#b1fff3" : starColors[item.color].fill);
  bursts.append(ring);
  window.setTimeout(() => ring.remove(), 690);
}

function signalColorChange(color, previous) {
  const signal = document.createElement("div");
  const rim = document.createElement("span");
  const card = document.createElement("span");
  const stars = document.createElement("span");
  const label = document.createElement("strong");
  signal.className = "color-signal";
  signal.style.setProperty("--signal-color", starColors[color].fill);
  rim.className = "color-signal-rim";
  card.className = "color-signal-card";
  label.textContent = `换${starColors[color].label}`;
  stars.className = "color-signal-stars";
  if (previous && previous !== color) {
    const old = makeStarArt(previous);
    const arrow = document.createElement("span");
    old.classList.add("old-color-star");
    arrow.textContent = "→";
    stars.append(old, arrow);
  }
  stars.append(makeStarArt(color));
  card.append(stars, label);
  signal.append(rim, card);
  colorTransitions.replaceChildren(signal);
  window.setTimeout(() => signal.remove(), 1080);
}

function showCatchReaction(item, catchLine, target, accepted) {
  const reaction = document.createElement("div");
  const card = document.createElement("div");
  const label = document.createElement("strong");
  const mark = document.createElement("span");
  reaction.className = `catch-reaction ${accepted ? "catch-success" : "catch-redirect"}`;
  reaction.style.setProperty("--catch-x", `${basketPosition * 100}%`);
  reaction.style.setProperty("--catch-y", `${catchLine * 100}%`);
  card.className = "catch-card";
  mark.className = "catch-mark";
  mark.textContent = accepted ? "✓" : "↪";
  label.textContent = accepted ? (item.energy === 2 ? "发光星 +2" : item.magnet ? "吸星啦！" : "接到啦！") : target ? `找${starColors[target].label}` : "这颗可以放过";
  card.append(mark, makeStarArt(accepted ? item.color : target ?? item.color), label);
  reaction.append(card);
  if (!accepted) {
    const returned = document.createElement("span");
    returned.className = "returning-star";
    returned.append(makeStarArt(item.color));
    returned.style.setProperty("--return-x", basketPosition > .5 ? "-78px" : "78px");
    reaction.append(returned);
  }
  reactions.replaceChildren(reaction);
  window.setTimeout(() => reaction.remove(), accepted ? 900 : 1150);
}

function showRoundResults(stage) {
  const total = Math.floor(roundStats.seconds);
  const minutes = Math.floor(total / 60);
  const duration = minutes ? `${minutes} 分 ${total % 60} 秒` : `${total} 秒`;
  const values = [["游戏用时", duration], ["接对", `${roundStats.caught} 颗`], ["漏接目标", `${roundStats.missed} 颗`], ["接错颜色", `${roundStats.wrong} 颗`]];
  if (stage.lights) values.push(["发光星", `${roundStats.bright} 颗`]);
  if (stage.magnetEvery) values.push(["磁铁星", `${roundStats.magnets} 颗`]);
  const entries = values.map(([title, value]) => {
    const group = document.createElement("div");
    const term = document.createElement("dt");
    const detail = document.createElement("dd");
    term.textContent = title;
    detail.textContent = value;
    group.append(term, detail);
    return group;
  });
  roundResultValues.replaceChildren(...entries);
  roundResults.hidden = false;
  replayRound.hidden = false;
  saveResult.href = "#";
  saveResult.hidden = false;
  resultTools.hidden = false;
}

function catchItem(item, catchLine) {
  const stage = stages[stageIndex];
  const target = currentTargetColor();
  const matched = hasColoredLandmarks(stage) ? stage.lights.find(stop => stop.color === item.color) : null;
  if (hasColoredLandmarks(stage) && !matched) return;
  if ((target && item.color !== target) || !activities.canAccept(item)) {
    roundStats.wrong += 1;
    const visibleTarget = colorBoard.hidden ? null : target;
    showCatchReaction(item, catchLine, visibleTarget, false);
    remindBasketColor();
    catchSound.play("redirect");
    announcement.textContent = visibleTarget ? `没关系，这次接${starColors[visibleTarget].label}。` : "没关系，这颗可以放过。";
    return;
  }
  roundStats.caught += 1;
  if (item.energy === 2) roundStats.bright += 1;
  if (item.magnet) roundStats.magnets += 1;
  const before = score;
  const goal = stageGoal(stage);
  let gained = item.energy;
  if (matched) {
    const stored = landmarkCharge.get(matched.station) ?? 0;
    gained = Math.min(gained, matched.charge - stored);
    landmarkCharge.set(matched.station, stored + gained);
  }
  score = Math.min(goal, score + gained);
  if (stage.colorLesson && before === 0 && score > 0) firstChoiceDrop = itemNumber;
  const activityMessage = activities.collect(item, score);
  const nextColor = currentTargetColor();
  const changedColor = nextColor && nextColor !== target;
  if (changedColor) changeColorTarget(stage, target, nextColor);
  showGoal();
  const litMessage = updateLandmarks(stage, before, catchLine, matched);
  if (stage.puzzle && Number.isInteger(item.piece)) {
    showProgressTravel(document.querySelector("#activity-board").children[item.piece], 1, catchLine, item.color);
  }
  basket.classList.add("is-happy");
  const completed = score === stageGoal(stage);
  const specialColors = item.magnet ? ["#8af5e8", "#e3fff8", "#62d9ff"] : item.energy === 2 ? ["#fff5c6", starColors[item.color].fill, "#ffd67a"] : sparkColors;
  showBurst(item.across, catchLine, completed ? 12 : item.magnet || item.energy === 2 ? 10 : 7, specialColors);
  if (item.magnet || item.energy === 2) showPickupRing(item, catchLine);
  if (!completed && score !== before) showCatchReaction(item, catchLine, target, true);
  const sound = item.magnet ? "magnet" : item.energy === 2 ? "glow" : changedColor ? "switch" : "catch";
  catchSound.play(sound, completed);
  if (completed) {
    if (stage.lights) {
      const completedRound = roundStats;
      saveCompletedStage();
      phase = "lighting";
      stopMotion();
      window.setTimeout(() => {
        if (phase === "lighting" && roundStats === completedRound) finishStage();
      }, 670);
    } else {
      finishStage();
    }
  } else if (changedColor) {
    announcement.textContent = `现在接${starColors[nextColor].label}！`;
  } else if (activityMessage || litMessage) {
    const message = activityMessage || litMessage;
    showRoundFeedback(message);
    announcement.textContent = message;
  } else if (stage.lights) {
    announcement.textContent = matched ? `${lightLandmarks[matched.station].name}充了 ${gained} 格。` : `充了 ${gained} 格。已充 ${score} 格。`;
  } else {
    announcement.textContent = `接住了！已经收集 ${score} 颗星星。`;
  }
}

function activeFallingItems() {
  return fallingItems.filter(item => !item.retired);
}

function changeColorTarget(stage, previous, color) {
  for (const item of activeFallingItems()) {
    item.retired = true;
    item.node.classList.add("is-retired");
    item.slide?.guide.classList.add("is-retired");
    item.beacon?.remove();
  }
  batchStart = itemNumber;
  consecutiveDecoys = 0;
  revealColorCard(stage);
  signalColorChange(color, previous);
  nextTargetCue = color;
}

function updateFallingItems(step, width, height, catchRange, catchLine) {
  const withinBasket = item => Math.abs(item.across - basketPosition) * width <= catchRange;
  const target = currentTargetColor();
  const eligible = item => !item.retired && (!target || item.color === target) && activities.canAccept(item);
  for (const item of activeFallingItems()) activities.pull(item, step, basketPosition, width, catchLine, catchRange, target);
  const stage = stages[stageIndex];
  const correctArrival = (target || stage.pairs || stage.puzzle?.palette) && fallingItems.some(item => eligible(item)
    && item.down < catchLine && item.down + item.speed * step >= catchLine && withinBasket(item));
  for (let index = fallingItems.length - 1; index >= 0; index -= 1) {
    const item = fallingItems[index];
    const previous = item.down;
    item.down += item.speed * step;
    const crossedBasket = previous < catchLine && item.down >= catchLine;
    const caught = crossedBasket && !item.retired && withinBasket(item);
    if (crossedBasket && !caught && eligible(item)) {
      roundStats.missed += 1;
    }

    if (caught || item.down > 1.07) {
      item.node.remove();
      item.slide?.guide.remove();
      item.beacon?.remove();
      fallingItems.splice(index, 1);
      activities.release(item);
      if (!stage.targets && !stage.trips && fallingItems.length === 0) nextStarIn = Math.max(nextStarIn, .33);
    } else {
      positionItem(item, width, height);
    }
    if (caught && (!correctArrival || eligible(item))) {
      catchItem(item, catchLine);
      if (phase !== "playing") return;
    }
  }
}

function animate(now) {
  const elapsed = lastFrameTime === null ? 0 : (now - lastFrameTime) / 1000;
  const step = Math.min(elapsed, .05);
  roundStats.seconds += elapsed;
  lastFrameTime = now;
  const width = playfield.clientWidth;
  const height = playfield.clientHeight;
  const basketWidth = basket.offsetWidth;
  const catchLine = (basket.offsetTop + basket.offsetHeight * basinRimHeight) / height;
  const catchRange = basketWidth * basinHalfOpening + 9;
  activities.tick(step, width, catchRange);
  const direction = Number(heldKeys.has("ArrowRight")) - Number(heldKeys.has("ArrowLeft"));
  moveBasket(basketPosition + direction * step * .78, basketWidth / (2 * width));
  updateBasketArt(step, width, basketWidth);
  nextStarIn -= step;
  const stage = stages[stageIndex];
  if (cardTimeLeft > 0) {
    cardTimeLeft -= step;
    if (cardTimeLeft <= 0) showColorCard(stage);
  }
  const pace = getDropPace(stage);
  const active = activeFallingItems();
  const hasLightTarget = !hasColoredLandmarks(stage) || availableLandmarks(stage).length > 0;
  if (nextStarIn <= 0 && active.length < pace.capacity && hasLightTarget && activities.canSpawn(active)) {
    addFallingItem(stage, width, height, catchRange, catchLine);
    nextStarIn = (stage.rhythm?.[(itemNumber - 1) % stage.rhythm.length] ?? pace.interval) * (stage.rain ? .94 + Math.random() * .12 : 1);
  }
  if (feedbackLeft > 0) {
    feedbackLeft -= step;
    if (feedbackLeft <= 0) roundFeedback.hidden = true;
  }
  updateFallingItems(step, width, height, catchRange, catchLine);
  if (phase === "playing") frameId = requestAnimationFrame(animate);
}

function showOverlay(kicker, title, copy, label, focus = true) {
  routeChoices.hidden = true;
  actionButton.hidden = false;
  overlayKicker.textContent = kicker;
  overlayTitle.textContent = title;
  overlayCopy.textContent = copy;
  actionButton.textContent = label;
  overlay.hidden = false;
  if (focus) actionButton.focus({ preventScroll: true });
}

function showReady() {
  const count = progress.completed.size;
  const replayIndex = count === stages.length ? readReplayStage() : -1;
  if (replayIndex >= 0) {
    stageIndex = replayIndex;
    sequentialReplay = true;
  }
  const stage = stages[stageIndex];
  colorPlan = stage.targets ?? null;
  showStageArt(stage);
  showGoal();
  if (count === stages.length && !sequentialReplay) {
    showOverlay("全部通关", "星星派对", "从第 1 关顺序再玩，已解锁的关卡会保留。", "从头再玩", false);
    return;
  }
  const label = sequentialReplay ? "继续这一轮" : count > 0 ? "继续玩" : "开始玩";
  const chapter = chapters.find(group => group.stages.includes(stage));
  showOverlay(currentStageName(), chapter.name, stage.intro ?? `帮小兔接住 ${stage.goal} 颗星星！`, label, false);
}

function showMenuHome(focus = false) {
  levelPicker.hide();
  menuHome.hidden = false;
  menuTitle.textContent = "游戏菜单";
  if (focus) menuLevels.focus();
}

function showLevelPanel() {
  menuHome.hidden = true;
  levelPicker.show();
}

function releaseDrag() {
  const pointerId = activePointer;
  activePointer = null;
  if (pointerId !== null && playfield.hasPointerCapture(pointerId)) {
    playfield.releasePointerCapture(pointerId);
  }
}

function stopMotion() {
  catchSound.setPlaying(false);
  cancelAnimationFrame(frameId);
  frameId = null;
  lastFrameTime = null;
  heldKeys.clear();
  releaseDrag();
  basketLean = 0;
  trailCooldown = 0;
  previousBasketPosition = basketPosition;
  basket.style.setProperty("--basket-lean", "0deg");
  motionTrails.replaceChildren();
  cardHint.hidden = true;
  playfield.classList.remove("is-playing");
}

function resumeStage() {
  catchSound.prepare();
  catchSound.setPlaying(true);
  phase = "playing";
  overlay.hidden = true;
  cardHint.hidden = !stages[stageIndex].cardSeconds;
  playfield.classList.add("is-playing");
  playfield.focus({ preventScroll: true });
  frameId = requestAnimationFrame(animate);
}

function hideRoundResults() {
  roundResults.hidden = true;
  replayRound.hidden = true;
  saveResult.hidden = true;
  resultTools.hidden = true;
  saveResult.removeAttribute("href");
}

function showRouteChoices(stage, practice) {
  phase = "route";
  showOverlay(currentStageName(), "选一条路线", "近路轻松些，远路要多移动一点。", "", false);
  actionButton.hidden = true;
  routeChoices.hidden = false;
  const buttons = stage.routes.map(route => {
    const button = document.createElement("button");
    const image = document.createElement("img");
    button.className = "level-trigger";
    button.type = "button";
    image.src = `art/${route.art}`;
    image.alt = "";
    button.append(image, route.label);
    button.addEventListener("click", () => startStage(practice, route));
    return button;
  });
  routeChoices.replaceChildren(...buttons);
  buttons[0].focus({ preventScroll: true });
}

function startStage(practice = testLevelSelection, route = null) {
  catchSound.silenceEffects();
  if (!practice && !isStageUnlocked(stageIndex)) stageIndex = continueStageIndex();
  practiceStage = practice;
  const stage = stages[stageIndex];
  hideRoundResults();
  if (stage.routes && !route) {
    showRouteChoices(stage, practice);
    return;
  }
  activeRoute = route;
  fallingItems.length = 0;
  pieces.replaceChildren();
  slideGuides.replaceChildren();
  bursts.replaceChildren();
  energyEffects.replaceChildren();
  reactions.replaceChildren();
  colorTransitions.replaceChildren();
  roundFeedback.hidden = true;
  roundStats = { seconds: 0, caught: 0, missed: 0, wrong: 0, bright: 0, magnets: 0 };
  feedbackLeft = 0;
  score = 0;
  itemNumber = 0;
  recentDropPositions.length = 0;
  lastTargetPosition = null;
  colorPlan = drawColorPlan(stage);
  cardTimeLeft = 0;
  batchStart = 0;
  firstChoiceDrop = -1;
  basketColors.classList.remove("is-reminder");
  nextTargetCue = null;
  consecutiveDecoys = 0;
  nextStarIn = stage.cardSeconds ? .95 : .25;
  guide.hidden = stageIndex !== 0;
  moveBasket(.5, 0);
  previousBasketPosition = basketPosition;
  showStageArt(stage);
  showGoal();
  if (stage.cardSeconds) revealColorCard(stage);
  const target = currentTargetColor();
  const instruction = target ? `先接${starColors[target].label}。` : stage.intro ?? `左右移动小兔，接住 ${stage.goal} 颗星星。`;
  announcement.textContent = `${currentStageName()}。${instruction}`;
  resumeStage();
}

function pauseStage(focus = true) {
  if (phase !== "playing") return;
  phase = "paused";
  catchSound.silenceEffects();
  stopMotion();
  showOverlay(currentStageName(), "休息一下", "准备好就继续接星星。", "继续游戏", focus);
  announcement.textContent = "游戏已暂停。";
}

function finishStage() {
  saveCompletedStage();
  if (sequentialReplay && !practiceStage) saveReplayStage(stageIndex + 1);
  const stage = stages[stageIndex];
  const lastStage = stageIndex === stages.length - 1;
  phase = lastStage ? "finished" : "cleared";
  stopMotion();
  pieces.replaceChildren();
  slideGuides.replaceChildren();
  fallingItems.length = 0;
  showBurst(.22, .48, 8);
  showBurst(.78, .48, 8);
  const title = stage.celebration ?? "星星集齐啦！";
  const clearedAll = !practiceStage && progress.completed.size === stages.length;
  const copy = clearedAll && lastStage ? "可以从第 1 关再玩一轮，原来的通关记录会保留。" : stage.hint;
  const kicker = practiceStage ? `测试 · 第 ${stageIndex + 1} 关完成` : `第 ${stageIndex + 1} 关完成`;
  const hasUnplayed = !practiceStage && progress.completed.size < stages.length;
  const buttonLabel = lastStage ? (hasUnplayed ? "玩新关卡" : "从头再玩") : "下一关";
  showRoundResults(stage);
  showOverlay(kicker, title, copy, buttonLabel);
  announcement.textContent = `${title}${copy}`;
}

function followPointer(event) {
  const bounds = playfield.getBoundingClientRect();
  moveBasket((event.clientX - bounds.left) / bounds.width, basket.offsetWidth / (2 * bounds.width));
}

const levelPicker = createLevelPicker({
  readView() {
    refreshProgress();
    const states = stages.map((stage, index) => {
      if (progress.completed.has(stage.id)) return "done";
      if (isStageUnlocked(index)) return "open";
      return testLevelSelection ? "test" : "locked";
    });
    return { states, recommended: continueStageIndex() };
  },
  selectStage(index) {
    if (!testLevelSelection && !isStageUnlocked(index)) return;
    resumeAfterMenu = false;
    gameMenu.close();
    sequentialReplay = false;
    stageIndex = index;
    startStage();
  },
  returnToMenu: () => showMenuHome(true),
});

actionButton.addEventListener("click", () => {
  if (phase === "paused") {
    resumeStage();
    return;
  }
  if (phase === "playing") return;
  if (progress.completed.size === stages.length && ((phase === "ready" && !sequentialReplay) || (phase === "finished" && !practiceStage))) {
    startReplayFromBeginning();
    return;
  }
  if (phase === "cleared") stageIndex += 1;
  else if (phase === "finished") stageIndex = practiceStage || progress.completed.size === stages.length ? 0 : continueStageIndex();
  startStage();
});
replayRound.addEventListener("click", () => {
  if (phase !== "cleared" && phase !== "finished") return;
  startStage(practiceStage || testLevelSelection, activeRoute);
});
saveResult.addEventListener("click", event => {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 840;
    canvas.height = 660;
    const context = canvas.getContext("2d");
    const gradient = context.createLinearGradient(0, 0, 840, 660);
    gradient.addColorStop(0, "#39266e");
    gradient.addColorStop(1, "#8f56a7");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 840, 660);
    context.textAlign = "center";
    context.fillStyle = "#ffd979";
    context.font = 'bold 24px system-ui, "Microsoft YaHei", sans-serif';
    context.fillText("✦  口袋星星 · 小兔接星星  ✦", 420, 68);
    context.fillStyle = "#fff6e6";
    context.font = 'bold 42px system-ui, "Microsoft YaHei", sans-serif';
    context.fillText(overlayTitle.textContent, 420, 132, 740);
    context.font = 'bold 27px system-ui, "Microsoft YaHei", sans-serif';
    context.fillText(currentStageName(), 420, 184, 740);
    for (const [index, metric] of Array.from(roundResultValues.children).entries()) {
      const left = 58 + index % 2 * 370;
      const top = 224 + Math.floor(index / 2) * 122;
      context.beginPath();
      if (context.roundRect) context.roundRect(left, top, 354, 106, 19);
      else context.rect(left, top, 354, 106);
      context.fillStyle = "#fff1dc";
      context.fill();
      context.fillStyle = "#60437b";
      context.font = 'bold 22px system-ui, "Microsoft YaHei", sans-serif';
      context.fillText(metric.firstElementChild.textContent, left + 177, top + 38);
      context.fillStyle = "#3e265e";
      context.font = 'bold 32px system-ui, "Microsoft YaHei", sans-serif';
      context.fillText(metric.lastElementChild.textContent, left + 177, top + 81, 320);
    }
    saveResult.href = canvas.toDataURL("image/png");
    saveResult.download = `pocket-stars-level-${stageIndex + 1}.png`;
  } catch {
    event.preventDefault();
    announcement.textContent = "此浏览器没能生成图片，可以截屏保存本局成绩。";
  }
});
overlayLevels.addEventListener("click", () => {
  menuButton.click();
  showLevelPanel();
});
cardHint.addEventListener("click", () => {
  const stage = stages[stageIndex];
  if (phase !== "playing" || !stage.cardSeconds) return;
  revealColorCard(stage);
  announcement.textContent = `这次接${starColors[currentTargetColor()].label}。`;
  playfield.focus({ preventScroll: true });
});
menuLevels.addEventListener("click", showLevelPanel);
if (localPreview) {
  testLevels.hidden = false;
  testLevels.addEventListener("click", () => {
    testLevelSelection = !testLevelSelection;
    testLevels.textContent = testLevelSelection ? "测试选关：开（不存档）" : "测试选关：关";
    testLevels.setAttribute("aria-pressed", String(testLevelSelection));
    if (testLevelSelection && phase === "paused") {
      practiceStage = true;
      showGoal();
    }
  });
}
gameMenu.addEventListener("game-menu-opening", () => {
  showMenuHome();
  resumeAfterMenu = phase === "playing";
  if (resumeAfterMenu) pauseStage(false);
});
gameMenu.addEventListener("close", () => {
  levelPicker.hide();
  if (resumeAfterMenu && !document.hidden) resumeStage();
  resumeAfterMenu = false;
});
basket.addEventListener("animationend", () => basket.classList.remove("is-happy"));
playfield.addEventListener("pointerdown", (event) => {
  if (phase !== "playing" || !event.isPrimary || event.button !== 0 || event.target.closest("button")) return;
  event.preventDefault();
  guide.hidden = true;
  playfield.focus({ preventScroll: true });
  activePointer = event.pointerId;
  playfield.setPointerCapture(activePointer);
  followPointer(event);
});
window.addEventListener("pointermove", (event) => {
  if (phase !== "playing" || event.pointerId !== activePointer) return;
  if (event.buttons & 1) followPointer(event);
  else releaseDrag();
});
for (const eventType of ["pointerup", "pointercancel"]) {
  window.addEventListener(eventType, (event) => {
    if (event.pointerId === activePointer) releaseDrag();
  });
}
window.addEventListener("blur", releaseDrag);
playfield.addEventListener("dragstart", (event) => event.preventDefault());
playfield.addEventListener("keydown", (event) => {
  if (phase !== "playing" || event.target !== playfield) return;
  if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
    event.preventDefault();
    guide.hidden = true;
    if (!heldKeys.has(event.key)) {
      const direction = event.key === "ArrowRight" ? 1 : -1;
      moveBasket(basketPosition + direction * .025, basket.offsetWidth / (2 * playfield.clientWidth));
    }
    heldKeys.add(event.key);
  } else if (event.key === "Escape") {
    event.preventDefault();
    menuButton.click();
  } else if (event.key === " ") {
    event.preventDefault();
    pauseStage();
  }
});
window.addEventListener("keyup", (event) => heldKeys.delete(event.key));
playfield.addEventListener("blur", () => heldKeys.clear());
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pauseStage(false);
});
showReady();
