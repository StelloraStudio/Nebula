"use strict";

const singleStarTargets = count => Array.from({ length: count }, () => ({ count: 1 }));

const chapters = [
  {
    id: "stars", name: "小兔接星星", art: ["bunny.svg", "star.svg"],
    stages: [
      { id: "star-warmup", name: "热身", art: ["bunny.svg"], goal: 3, speed: .38, lanes: [.31, .69], interval: 2.15, capacity: 1, hint: "接下来，星星会落得远一点。" },
      { id: "star-sides", name: "左右接", art: ["star.svg", "bunny.svg"], goal: 5, speed: .38, lanes: [.28, .72], landingPreview: true, interval: 2.15, capacity: 1, intro: "地上的光圈告诉你，星星会落到哪里。", hint: "下一关试着不看光圈，接住更远的星星。" },
      { id: "star-rain", name: "远远的星星", art: ["clouds.svg", "star.svg"], goal: 6, speed: .38, lanes: [.18, .82], interval: 2.15, capacity: 1, hint: "下一关有两颗错开落，先接快到盆口的！" },
      { id: "star-relay", name: "小星接力", art: ["planet.svg", "star.svg"], goal: 7, speed: .38, lanes: [.22, .78], interval: 1.17, rhythm: [.98, 1.48], capacity: 2, intro: "两颗一组、错开落下。先接快到盆口的那颗。", hint: "下一关，星星不再每次左右轮流落。" },
      { id: "star-party", name: "双星舞会", art: ["star.svg", "star.svg"], goal: 8, speed: .38, lanes: [.22, .5, .78], randomLanes: true, interval: 1.17, capacity: 2, celebration: "星星舞会开始啦！", hint: "小兔和星星为你鼓掌！下一站：彩虹星空。" },
    ],
  },
  {
    id: "rainbow", name: "彩虹星空", art: ["planet.svg", "star.svg"],
    stages: [
      {
        id: "mail-heart", name: "寻找金色", art: ["star.svg"],
        targets: [{ color: "gold", count: 5 }], palette: ["gold", "blue"], colorLesson: true, spread: .24, speed: .30,
        rain: [{ after: 0, capacity: 1, interval: 1.9 }, { after: 1, capacity: 2, interval: .82 }],
        intro: "找跟篮子一样的星星。蓝色星星可以放过去。", hint: "下一关还是找金色，记得看篮沿。",
      },
      {
        id: "mail-sort", name: "慢慢找金星", art: ["star.svg", "star.svg"],
        targets: [{ color: "gold", count: 6 }], palette: ["gold", "blue"], spread: .22, speed: .34,
        rain: [{ after: 0, capacity: 1, interval: 1.55 }, { after: 2, capacity: 2, interval: 1.10 }],
        intro: "接 6 颗金色星星。先看颜色，不用两颗都接。", hint: "下一关会抽一张颜色卡。",
      },
      {
        id: "mail-draw", name: "抽颜色卡", art: ["planet.svg", "star.svg"],
        targets: [{ color: "gold", count: 7 }], palette: ["gold", "blue"], drawTargets: true, cardSeconds: 2.7, spread: .22, speed: .34,
        rain: [{ after: 0, capacity: 2, interval: 1.10 }],
        intro: "记住抽到的颜色，接 7 颗一样的星星。忘了可以重看。", hint: "下一关接完一批，就会换一种颜色。",
      },
      {
        id: "mail-colors", name: "接一颗，换一色", art: ["star.svg", "star.svg"],
        targets: singleStarTargets(6), palette: ["gold", "blue", "pink"], drawTargets: true, spread: .24, speed: .35,
        rain: [{ after: 0, capacity: 2, interval: 1.08 }],
        intro: "接对一颗就换颜色。颜色卡会一直亮着。", hint: "最后一关有更多颜色，颜色卡会短暂收起。",
      },
      {
        id: "mail-switch", name: "彩虹星雨", art: ["clouds.svg", "star.svg"],
        targets: singleStarTargets(8), palette: ["gold", "blue", "pink", "mint", "violet"], drawTargets: true, cardSeconds: 2.7, spread: .29, speed: .38,
        rain: [{ after: 0, capacity: 2, interval: 1.0 }, { after: 4, capacity: 3, interval: .72 }],
        intro: "每接对一颗就换颜色。看见边框亮起，记住新的颜色。", celebration: "彩虹派对开始啦！", hint: "彩虹都接齐了！下一站，去点亮星球。",
      },
    ],
  },
  {
    id: "lights", name: "点亮星球", art: ["moon-house.svg", "star.svg"],
    stages: [
      { id: "lights-house", name: "第一盏灯", art: ["moon-house.svg"], lights: [{ station: "house", charge: 4 }], lanes: [.29, .71], speed: .37, interval: 1.92, capacity: 1, intro: "接到一颗星，就充亮一格。把小屋点亮！", hint: "下一关会遇到更亮的发光星。" },
      { id: "lights-glow", name: "发光星", art: ["moon-rover.svg", "star.svg"], lights: [{ station: "rover", charge: 6 }], brightEvery: 3, spread: .24, speed: .37, interval: 1.92, capacity: 1, intro: "普通星充一格，带光圈的发光星充两格。", hint: "下一关可以让两处地标先后亮起来。" },
      { id: "lights-pair", name: "两种颜色，两处灯", art: ["moon-house.svg", "moon-rover.svg"], lights: [{ station: "house", color: "gold", charge: 3 }, { station: "rover", color: "blue", charge: 3 }], spread: .24, speed: .37, interval: 1.92, capacity: 1, intro: "金星给小屋充能，蓝星给月球车充能。两边可以交替点亮。", hint: "下一关能看见两种星同时在空中。" },
      { id: "lights-choice", name: "两色一起落", art: ["moon-house.svg", "moon-rover.svg"], lights: [{ station: "house", color: "gold", charge: 4 }, { station: "rover", color: "blue", charge: 4 }], spread: .26, speed: .37, interval: 1.17, capacity: 2, intro: "两种颜色错开落。先接哪颗都行，能量会飞向同颜色的地方。", hint: "最后多一种粉星，给火箭也点上灯。" },
      { id: "lights-party", name: "星球亮起来", art: ["moon-rocket.svg", "moon-house.svg"], lights: [{ station: "house", color: "gold", charge: 3 }, { station: "rover", color: "blue", charge: 3 }, { station: "rocket", color: "pink", charge: 4 }], brightEvery: 4, spread: .28, speed: .37, interval: .82, capacity: 3, intro: "三色各有自己的地方。优先接容易接的，发光星可以充两格。", celebration: "星球亮起来啦！", hint: "火箭升空啦！下一站去云朵滑梯。" },
    ],
  },
  {
    id: "slides", name: "云朵滑梯", art: ["cloud-slide.svg", "star.svg"],
    stages: [
      { id: "slides-first", name: "第一条滑梯", art: ["cloud-slide.svg"], goal: 4, lanes: [.34, .66], slide: { reach: .17, leftOnly: true }, speed: .35, interval: 2.05, capacity: 1, intro: "星星会沿弯线滑下。看滑梯的出口，在那里等它。", hint: "下一关，滑梯也会从右边开始。" },
      { id: "slides-sides", name: "左右滑梯", art: ["cloud-slide.svg", "clouds.svg"], goal: 5, lanes: [.30, .70], slide: { reach: .21 }, speed: .35, interval: 2.05, capacity: 1, intro: "有时往左滑，有时往右滑。先找弯线的末端。", hint: "下一关的滑梯会通向不同位置。" },
      { id: "slides-branches", name: "找出口", art: ["planet.svg", "cloud-slide.svg"], goal: 6, lanes: [.24, .5, .76], randomLanes: true, slide: { reach: .24 }, speed: .35, interval: 2.05, capacity: 1, intro: "滑梯可能通向左边、中间或右边。看看这条去哪里。", hint: "下一关有时能同时看到两条滑梯。" },
      { id: "slides-pair", name: "两条滑道", art: ["cloud-slide.svg", "star.svg"], goal: 7, lanes: [.24, .5, .76], randomLanes: true, slide: { reach: .24 }, speed: .35, interval: 1.23, capacity: 2, intro: "两颗星错开落。先接快到出口的那颗。", hint: "最后会有长短不同的弯道，速度不变。" },
      { id: "slides-finale", name: "回旋滑梯", art: ["cloud-slide.svg", "cloud-slide.svg"], goal: 8, lanes: [.22, .5, .78], randomLanes: true, slide: { reach: .27, returning: true }, speed: .35, interval: 1.23, capacity: 2, intro: "星星先转出去，再拐回来。看最后的圆环出口。", celebration: "滑梯派对完成啦！", hint: "下一站，接星星拼出一张画。" },
    ],
  },
  ...furtherChapters,
];

const stages = chapters.flatMap(chapter => chapter.stages);
