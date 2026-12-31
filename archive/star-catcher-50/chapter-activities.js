"use strict";

function chapterActivityGoal(stage) {
  if (stage.puzzle) return stage.puzzle.cols * stage.puzzle.rows;
  if (stage.pairs) return stage.pairs.length * 2;
  if (stage.trips) return stage.trips.reduce((total, size) => total + size, 0);
  return null;
}

function createChapterActivities(playfield, starArt) {
  const board = document.querySelector("#activity-board");
  const magnetStatus = document.querySelector("#magnet-status");
  const revealed = new Set();
  const pairs = new Map();
  let stage;
  let magnetTime = 0;
  let magnetTarget = null;
  let shownTrip = -1;
  let busSlot = null;
  let departureLayer = null;
  const magnetDepth = .26;

  function puzzleColor(index) {
    const { cols, palette, zones } = stage.puzzle;
    if (!palette) return null;
    const row = Math.floor(index / cols);
    const column = index % cols;
    const zone = zones === "rows" ? row : zones === "columns" ? column : row + column;
    return palette[zone % palette.length];
  }

  function puzzlePositions(items, color = null) {
    return Array.from({ length: chapterActivityGoal(stage) }, (_, index) => index)
      .filter(index => (!color || puzzleColor(index) === color) && !revealed.has(index) && !items.some(item => item.piece === index));
  }

  function availableColors(items) {
    return stage.pairs.filter(color => houseIsOpen(color) && pairs.get(color) + items.filter(item => item.color === color).length < 2);
  }

  function houseIsOpen(color) {
    return !stage.pairDoor || color !== stage.pairs.at(-1) || Array.from(pairs.values()).some(count => count === 2);
  }

  function buildPuzzle() {
    const { cols, rows, art } = stage.puzzle;
    board.style.setProperty("--puzzle-cols", String(cols));
    board.style.setProperty("--puzzle-rows", String(rows));
    for (let index = 0; index < cols * rows; index += 1) {
      const tile = document.createElement("span");
      const picture = document.createElement("span");
      const color = puzzleColor(index);
      tile.className = "puzzle-tile";
      if (color) {
        tile.dataset.color = color;
        tile.style.setProperty("--tile-color", starArt(color).style.getPropertyValue("--star-fill"));
      }
      picture.className = "puzzle-picture";
      picture.style.backgroundImage = `url("art/${art}")`;
      picture.style.backgroundPosition = `${(index % cols) * 100 / (cols - 1)}% ${Math.floor(index / cols) * 100 / (rows - 1)}%`;
      tile.append(picture);
      board.append(tile);
    }
  }

  function buildPairs() {
    for (const color of stage.pairs) {
      const house = document.createElement("span");
      house.className = "pair-house";
      pairs.set(color, 0);
      house.append(starArt(color), starArt(color));
      board.append(house);
    }
  }

  function tripAt(score) {
    let occupied = score;
    for (const [index, size] of stage.trips.entries()) {
      if (occupied < size || index === stage.trips.length - 1) return { index, size, occupied: Math.min(size, occupied) };
      occupied -= size;
    }
    return null;
  }

  function renderBus(score) {
    if (score >= chapterActivityGoal(stage)) {
      busSlot.replaceChildren();
      return;
    }
    const trip = tripAt(score);
    if (shownTrip !== trip.index) {
      const vehicle = document.createElement("div");
      const image = document.createElement("img");
      const seats = document.createElement("span");
      vehicle.className = "bus-vehicle";
      image.src = "art/moon-bus.svg";
      image.alt = "";
      seats.className = "bus-seats";
      const color = stage.targets?.[trip.index]?.color ?? "gold";
      for (let index = 0; index < trip.size; index += 1) seats.append(starArt(color));
      vehicle.append(image, seats);
      busSlot.replaceChildren(vehicle);
      shownTrip = trip.index;
    }
    for (const [slot, star] of Array.from(busSlot.firstElementChild.lastElementChild.children).entries()) {
      star.classList.toggle("is-filled", slot < trip.occupied);
    }
  }

  function departBus() {
    const vehicle = busSlot.firstElementChild.cloneNode(true);
    vehicle.classList.add("is-departing");
    for (const seat of vehicle.lastElementChild.children) seat.classList.add("is-filled");
    departureLayer.append(vehicle);
    window.setTimeout(() => vehicle.remove(), 850);
  }

  function setMagnet(active, width = 0, catchRange = 0) {
    playfield.classList.toggle("magnetized", active);
    magnetStatus.hidden = !active;
    if (active) {
      playfield.style.setProperty("--magnet-width", `${2 * pullRange(width, catchRange)}px`);
      playfield.style.setProperty("--magnet-height", `${playfield.clientHeight * magnetDepth * 160 / 108}px`);
      magnetStatus.style.setProperty("--magnet-fill", `${Math.min(1, magnetTime / 4.2) * 100}%`);
    }
  }

  function pullRange(width, catchRange) {
    return catchRange + Math.min(width * (stage.magnetReach ?? .14), 132);
  }

  function canAccept(item) {
    if (stage.puzzle) return Number.isInteger(item.piece) && !revealed.has(item.piece);
    if (stage.pairs) return pairs.has(item.color) && houseIsOpen(item.color) && pairs.get(item.color) < 2;
    return true;
  }

  return {
    reset(nextStage) {
      stage = nextStage;
      revealed.clear();
      pairs.clear();
      magnetTime = 0;
      magnetTarget = null;
      shownTrip = -1;
      busSlot = null;
      departureLayer = null;
      setMagnet(false);
      board.replaceChildren();
      const mode = stage.puzzle ? "puzzle" : stage.pairs ? "pairs" : stage.trips ? "bus" : "";
      board.dataset.mode = mode;
      board.hidden = !mode;
      if (stage.puzzle) buildPuzzle();
      if (stage.pairs) buildPairs();
      if (stage.trips) {
        busSlot = document.createElement("div");
        departureLayer = document.createElement("div");
        busSlot.className = "bus-slot";
        departureLayer.className = "bus-departure-layer";
        board.append(busSlot, departureLayer);
        renderBus(0);
      }
    },
    canAccept,
    neededColors() {
      if (stage.pairs) return availableColors([]);
      if (!stage.puzzle?.palette) return [];
      return stage.puzzle.palette.filter(color => puzzlePositions([], color).length > 0);
    },
    canSpawn(items) {
      if (stage.puzzle) return puzzlePositions(items).length > 0;
      if (stage.pairs) return availableColors(items).length > 0;
      return true;
    },
    pairColor(items, consecutiveDecoys, mayLeadWithVisitor) {
      const choices = availableColors(items);
      const challenge = stage.pairChallenge;
      if (challenge && consecutiveDecoys < challenge.maxVisitors && (items.some(canAccept) || mayLeadWithVisitor())) {
        const completedColors = challenge.repeatCompleted ? stage.pairs.filter(color => pairs.get(color) === 2) : [];
        const visitors = [...challenge.visitors, ...completedColors];
        return visitors[Math.floor(Math.random() * visitors.length)];
      }
      return stage.mixedPairs ? choices[Math.floor(Math.random() * choices.length)] : choices[0];
    },
    puzzleSpawnColor(items, ordinal) {
      const { visitor, visitorAfter = 0, shuffle } = stage.puzzle;
      if (visitor && revealed.size >= visitorAfter && ordinal % 4 === 3) return visitor;
      const choices = puzzlePositions(items);
      const index = shuffle ? Math.floor(Math.random() * choices.length) : 0;
      return puzzleColor(choices[index]);
    },
    decorate(item, items, ordinal) {
      if (stage.puzzle) {
        const choices = puzzlePositions(items, stage.puzzle.palette ? item.color : null);
        item.piece = stage.puzzle.shuffle ? choices[Math.floor(Math.random() * choices.length)] : choices[0];
        if (Number.isInteger(item.piece)) board.children[item.piece].classList.add("is-in-flight");
      }
      item.magnet = Boolean(stage.magnetEvery && ((ordinal === 0 && stage.magnetFirst) || (ordinal + 1) % stage.magnetEvery === 0) && canAccept(item));
      item.node.classList.toggle("is-magnet-star", item.magnet);
      if (item.magnet) {
        const waves = document.createElement("span");
        waves.className = "magnet-star-waves";
        item.node.append(waves);
      }
    },
    release(item) {
      if (stage.puzzle && Number.isInteger(item.piece)) board.children[item.piece].classList.remove("is-in-flight");
    },
    collect(item, score) {
      let message = "";
      if (stage.magnetUntilPull && item === magnetTarget) {
        magnetTime = 0;
        magnetTarget = null;
        setMagnet(false);
        message = "磁力帮你吸到啦！";
      }
      if (item.magnet) {
        magnetTime = stage.magnetUntilPull ? Infinity : 4.2;
        magnetTarget = null;
        message = "磁铁开始吸星啦！";
      }
      if (stage.puzzle) {
        revealed.add(item.piece);
        message = "拼好一块啦！";
      }
      if (stage.pairs) {
        const count = pairs.get(item.color) + 1;
        pairs.set(item.color, count);
        if (count === 2) message = "两颗星住在一起啦！";
      }
      if (stage.trips) {
        const previous = tripAt(score - 1);
        if (previous.occupied + 1 === previous.size) {
          departBus();
          message = "巴士出发啦，继续接下一班的乘客！";
        }
      }
      return message;
    },
    render(score) {
      if (stage.puzzle) {
        for (const [index, tile] of Array.from(board.children).entries()) {
          tile.classList.toggle("is-revealed", revealed.has(index));
        }
      }
      if (stage.pairs) {
        for (const [index, house] of Array.from(board.children).entries()) {
          const count = pairs.get(stage.pairs[index]);
          house.classList.toggle("is-paired", count === 2);
          house.classList.toggle("is-closed", !houseIsOpen(stage.pairs[index]));
          for (const [slot, star] of Array.from(house.children).entries()) star.classList.toggle("is-filled", slot < count);
        }
      }
      if (stage.trips) renderBus(score);
    },
    tick(step, width, catchRange) {
      if (magnetTime > 0) {
        magnetTime = Math.max(0, magnetTime - step);
        setMagnet(magnetTime > 0, width, catchRange);
      }
    },
    pull(item, step, center, width, catchLine, catchRange, target) {
      item.node.classList.remove("is-pulled");
      if (magnetTime <= 0 || item.slide || item.down < catchLine - magnetDepth || item.down >= catchLine) return;
      if (!canAccept(item) || (target && item.color !== target)) return;
      const gap = center - item.across;
      if (Math.abs(gap) * width > pullRange(width, catchRange) || Math.abs(gap) < .002) return;
      if (stage.magnetUntilPull) {
        if (!magnetTarget?.node.isConnected) magnetTarget = item;
        if (magnetTarget !== item) return;
      }
      item.node.classList.add("is-pulled");
      item.node.style.setProperty("--pull-direction", gap < 0 ? "-1" : "1");
      item.across += Math.sign(gap) * Math.min(Math.abs(gap), step * .72);
    },
  };
}
