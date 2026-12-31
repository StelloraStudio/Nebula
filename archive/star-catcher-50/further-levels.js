"use strict";

function furtherChapter(id, name, art, defaults, levels) {
  return { id, name, art, stages: levels.map(level => ({ ...defaults, ...level })) };
}

const orderedStars = colors => colors.map(color => ({ color, count: 1 }));

const furtherChapters = [
  furtherChapter("puzzles", "星星拼图", ["moon-house.svg", "star.svg"], { speed: .36, spread: .26, interval: 1.95, capacity: 1 }, [
    { id: "puzzle-house", name: "第一张画", art: ["moon-house.svg"], puzzle: { art: "moon-house.svg", cols: 2, rows: 2 }, intro: "接一颗星，就自动贴上一块画片。", hint: "下一张画有金色和蓝色两个区域。" },
    { id: "puzzle-rover", name: "拼出双色月球车", art: ["moon-rover.svg"], puzzle: { art: "moon-rover.svg", cols: 3, rows: 2, palette: ["gold", "blue"], zones: "rows" }, intro: "金星补上排，蓝星补下排。不用动拼图，继续接星。", hint: "下一关会有不属于拼图的星星。" },
    { id: "puzzle-rocket", name: "认颜色拼火箭", art: ["moon-rocket.svg"], puzzle: { art: "moon-rocket.svg", cols: 3, rows: 2, palette: ["gold", "blue"], zones: "checker", visitor: "pink", visitorAfter: 2, shuffle: true }, intro: "看画片的颜色。金星和蓝星能补图，粉星可以放过。", hint: "下一关会出现第三种能拼图的颜色。" },
    { id: "puzzle-cloud", name: "三色云朵画", art: ["cloud-slide.svg"], puzzle: { art: "cloud-slide.svg", cols: 3, rows: 2, palette: ["gold", "blue", "pink"], zones: "columns", shuffle: true }, interval: 1.22, capacity: 2, intro: "三种颜色各补一列。两颗错开落，接到就自动拼上。", hint: "最后试试颜色交错的小兔明信片。" },
    { id: "puzzle-postcard", name: "小兔明信片", art: ["bunny.svg", "star.svg"], puzzle: { art: "bunny.svg", cols: 3, rows: 3, palette: ["gold", "blue", "pink"], zones: "checker", visitor: "mint", visitorAfter: 4, shuffle: true }, spread: .26, rain: [{ after: 0, capacity: 2, interval: 1.22 }, { after: 4, capacity: 3, interval: .82 }], intro: "接画片需要的颜色。半张画拼好后星星会变多，绿色访客可以放过。", celebration: "明信片拼好啦！", hint: "下一站试试会吸星星的小车。" },
  ]),
  furtherChapter("magnets", "磁铁小车", ["star-magnet.svg", "moon-rover.svg"], { speed: .36, spread: .25, interval: 1.9, capacity: 1, magnetFirst: true }, [
    { id: "magnet-first", name: "第一颗磁铁星", art: ["star-magnet.svg"], goal: 5, magnetEvery: 3, intro: "接住带波纹的磁铁星，小兔旁边的星星会被吸过来。", hint: "磁力消失后，普通星还是照样接。" },
    { id: "magnet-nearby", name: "更宽的磁力圈", art: ["star-magnet.svg", "star.svg"], goal: 6, magnetEvery: 3, magnetReach: .20, spread: .27, intro: "这关亮圈更宽。星星从圈边靠近时，会拖出一条光线。", hint: "下一关有时会来两颗星。" },
    { id: "magnet-pair", name: "磁力接力", art: ["moon-rover.svg", "star.svg"], goal: 7, magnetEvery: 3, interval: 1.17, capacity: 2, intro: "可以先接磁铁星，再让近处的星靠过来。", hint: "下一关磁铁星出现得少一点。" },
    { id: "magnet-choose", name: "留着磁力", art: ["star-magnet.svg", "planet.svg"], goal: 8, magnetEvery: 4, magnetUntilPull: true, interval: 1.17, capacity: 2, intro: "磁力不会自己消失，吸到一颗星才会用掉。", hint: "最后让小车接一场错峰星雨。" },
    { id: "magnet-rain", name: "磁铁小车巡游", art: ["moon-rover.svg", "star-magnet.svg"], goal: 9, magnetEvery: 4, interval: .84, capacity: 3, intro: "有三颗星时也可以先接最近的一颗。", celebration: "小车装满啦！", hint: "下一站帮彩色星星找同伴。" },
  ]),
  furtherChapter("pairs", "住在一起", ["star-friends.svg", "star.svg"], { speed: .36, spread: .24, interval: 1.95, capacity: 1 }, [
    { id: "pairs-first", name: "先找一对", art: ["star-friends.svg"], pairs: ["gold", "blue"], intro: "同一种颜色接两颗，就能住进同一间小屋。", hint: "下一关，两种颜色会轮流来。" },
    { id: "pairs-mix", name: "朋友换着来", art: ["star-friends.svg", "star.svg"], pairs: ["gold", "blue"], mixedPairs: true, intro: "可以先接金色，也可以先接蓝色。凑齐两对就好。", hint: "下一关再添一间小屋。" },
    { id: "pairs-three", name: "给朋友开门", art: ["moon-house.svg", "star-friends.svg"], pairs: ["gold", "blue", "pink"], mixedPairs: true, pairDoor: true, intro: "先凑齐任意一对，粉色朋友的小屋就会开门。", hint: "下一关会出现不需要的访客。" },
    { id: "pairs-visitors", name: "客人来串门", art: ["moon-house.svg", "star.svg"], pairs: ["gold", "blue", "pink"], mixedPairs: true, pairChallenge: { visitors: ["mint", "violet"], maxVisitors: 2 }, spread: .28, rain: [{ after: 0, capacity: 2, interval: 1.04 }, { after: 2, capacity: 3, interval: .72 }], intro: "只接还空着的小屋颜色。绿色和紫色是客人，可以让它们过去。", hint: "最后也给绿色留间小屋，看清哪一对已经凑齐。" },
    { id: "pairs-four", name: "星星全家福", art: ["star-friends.svg", "moon-house.svg"], pairs: ["gold", "blue", "pink", "mint"], mixedPairs: true, pairChallenge: { visitors: ["violet"], repeatCompleted: true, maxVisitors: 2 }, spread: .32, rain: [{ after: 0, capacity: 3, interval: .74 }, { after: 4, capacity: 4, interval: .57 }], visitorSlide: { reach: .18, after: 4 }, intro: "先看还空着的小屋。紫星和已经配齐的颜色不用接，有些访客还会拐弯。", celebration: "朋友们住在一起啦！", hint: "下一站跟着星星队伍依次接。" },
  ]),
  furtherChapter("patterns", "星星模仿秀", ["star-sequence.svg", "star.svg"], { speed: .35, spread: .24, pattern: true, interval: 1.85, capacity: 1 }, [
    { id: "pattern-alternate", name: "跟着队伍接", art: ["star-sequence.svg"], targets: orderedStars(["gold", "blue", "gold", "blue"]), palette: ["gold", "blue"], decoyChance: .22, maxDecoys: 1, intro: "从左往右看星星队伍，先接亮着边框的颜色。", hint: "下一关有时同一个颜色要接两遍。" },
    { id: "pattern-repeat", name: "一样的接两颗", art: ["star-sequence.svg", "star.svg"], targets: orderedStars(["blue", "blue", "gold", "gold", "blue"]), palette: ["gold", "blue"], decoyChance: .22, maxDecoys: 1, intro: "排在一起的两颗蓝星，都要接。", hint: "下一关队伍里再加一种颜色。" },
    { id: "pattern-three", name: "三色排队", art: ["star-sequence.svg", "star-friends.svg"], targets: orderedStars(["gold", "pink", "blue", "pink", "gold", "blue"]), palette: ["gold", "blue", "pink"], decoyChance: .25, maxDecoys: 1, intro: "队伍不会消失。接完一颗，再看下一颗。", hint: "下一关星星会错开落下来。" },
    { id: "pattern-flow", name: "同一组做两遍", art: ["clouds.svg", "star-sequence.svg"], targets: orderedStars(["pink", "gold", "blue", "pink", "gold", "blue"]), palette: ["gold", "blue", "pink"], patternGroup: 3, rain: [{ after: 0, capacity: 2, interval: 1.0 }], intro: "粉、金、蓝是一组。按同样的顺序再接一组。", hint: "最后会抽到一组新的颜色。" },
    { id: "pattern-show", name: "最后一场秀", art: ["star-sequence.svg", "planet.svg"], targets: orderedStars(["gold", "blue", "pink", "gold", "blue", "pink"]), palette: ["gold", "blue", "pink"], drawTargets: true, patternGroup: 3, repeatMotif: true, rain: [{ after: 0, capacity: 2, interval: 1.0 }, { after: 3, capacity: 3, interval: .72 }], intro: "抽一个三色顺序，接两遍。第二遍星星会变多，但只接队伍亮的那格。", celebration: "星星模仿秀完成啦！", hint: "月球巴士准备接乘客了。" },
  ]),
  furtherChapter("bus", "月球巴士", ["moon-bus.svg", "star.svg"], { speed: .36, spread: .25, interval: 1.85, capacity: 1 }, [
    { id: "bus-first", name: "第一班巴士", art: ["moon-bus.svg"], trips: [3], intro: "接到一颗星，就坐上一位乘客。坐满三位，巴士出发。", hint: "下一关我们跑两班车。" },
    { id: "bus-two", name: "去下一站", art: ["moon-bus.svg", "moon-house.svg"], trips: [3, 3], intro: "第一班坐满就自动出发，可以马上继续接乘客。", hint: "下一班巴士有的座位多一点。" },
    { id: "bus-seats", name: "看看空座", art: ["moon-bus.svg", "planet.svg"], trips: [3, 4], spread: .29, intro: "两班车的座位不一样。车坐满就自动出发。", hint: "下一关乘客会错开落下来。" },
    { id: "bus-busy", name: "乘客来啦", art: ["moon-bus.svg", "star-friends.svg"], trips: [4, 4], spread: .29, interval: 1.18, capacity: 2, intro: "有时同时看见两位乘客。第一班驶离时，可以继续接。", hint: "最后要看车的颜色接乘客。" },
    { id: "bus-tour", name: "彩色专线", art: ["moon-bus.svg", "moon-rocket.svg"], trips: [3, 3, 3], targets: [{ color: "gold", count: 3 }, { color: "blue", count: 3 }, { color: "pink", count: 3 }], palette: ["gold", "blue", "pink", "violet"], rain: [{ after: 0, capacity: 2, interval: 1.05 }, { after: 3, capacity: 3, interval: .73 }], spread: .28, intro: "只接和这班车一样颜色的乘客。发车后看新车颜色，继续接。", celebration: "月球巴士到站啦！", hint: "下一站，去星星游园会玩熟悉的项目。" },
  ]),
  furtherChapter("festival", "星星游园会", ["star-festival.svg", "planet.svg"], { speed: .35, lanes: [.26, .5, .74], randomLanes: true, interval: 1.19, capacity: 2 }, [
    { id: "festival-slide-lights", name: "滑梯点灯", art: ["cloud-slide.svg", "moon-house.svg"], lights: [{ station: "house", charge: 4 }, { station: "rocket", charge: 4 }], brightEvery: 3, slide: { reach: .22 }, intro: "先看滑梯出口，接星给小屋和火箭充能。", hint: "下一站用磁铁帮星星找同伴。" },
    { id: "festival-magnet-pairs", name: "磁铁找朋友", art: ["star-friends.svg", "star-magnet.svg"], pairs: ["gold", "blue", "pink"], mixedPairs: true, magnetEvery: 3, magnetFirst: true, intro: "磁铁会拉近需要的星星。给三种颜色找齐同伴。", hint: "下一站要沿滑梯接队伍里的颜色。" },
    { id: "festival-slide-pattern", name: "云端模仿秀", art: ["star-sequence.svg", "cloud-slide.svg"], targets: orderedStars(["blue", "gold", "pink", "gold", "blue", "pink"]), palette: ["gold", "blue", "pink"], pattern: true, rain: [{ after: 0, capacity: 2, interval: 1.0 }, { after: 3, capacity: 3, interval: .70 }], slide: { reach: .24 }, intro: "先看队伍亮起来的颜色，再看那颗星的滑梯出口。", hint: "下一站拼完游园会的图。" },
    { id: "festival-magnet-puzzle", name: "磁力拼画", art: ["star-festival.svg", "star-magnet.svg"], puzzle: { art: "star-festival.svg", cols: 4, rows: 2, palette: ["gold", "blue", "pink"], zones: "columns", visitor: "mint", visitorAfter: 3, shuffle: true }, rain: [{ after: 0, capacity: 2, interval: 1.09 }, { after: 4, capacity: 3, interval: .72 }], magnetEvery: 3, magnetFirst: true, intro: "磁铁只吸还能补图的星星。看拼图上的颜色，不用追绿色访客。", hint: "最后坐巴士去云朵终点站。" },
    { id: "festival-final-bus", name: "云朵终点站", art: ["moon-bus.svg", "cloud-slide.svg"], trips: [3, 3, 3], routes: [{ label: "云朵近路", art: "cloud-slide.svg", lanes: [.32, .5, .68] }, { label: "星空远路", art: "planet.svg", lanes: [.20, .5, .80] }], slide: { reach: .26, varied: true }, intro: "先选路线，再沿弯线接乘客。巴士坐满后会自己出发。", celebration: "星星游园会大成功！", hint: "喜欢哪一站？随时可以从选关回来玩。" },
  ]),
];
