import { wash } from '../../core/terrainNoise';
import { lakeBasin, northRoadGrade, reedPool, smooth } from '../../strategy/regions';
import { approachHeight } from './approaches';

// 东塘北端在林地边缘收口，只在原水域内伸出浅滩。芦苇、反光与坡脚取同一条水线。
function inlet(x: number, v: number) {
  return 808 + 4 * (1 + Math.sin((x - 1543) / 17)) + 3 * wash(x / 9, v / 4);
}

export function surfaceBank(x: number, v: number, bank: number) {
  if (x < 1410 || x > 1740 || v < 721 || v > 896) return bank;
  const north = (inlet(x, v) - v) * 1.16;
  if (v > 807) return Math.max(bank, north);
  return Math.min(bank, Math.max(north, (reedPool(x, v) - 1) * 70));
}

// 行军地形按区域判定水位和悬崖。绘制时在交界两侧放坡，坡面、地物和军团使用同一高程。
export function surfaceHeight(x: number, v: number, road: number, height: number, bank: number) {
  if (bank <= 0) return height;
  if (v < 190 || v > 750 || x > 1420 && v < 500) height = approachHeight(x, v, road, height);
  if (v < 302 && x > 984 && v > 145 && road < 49) {
    // 从湖畔沿两条山路下山，离岸后不再沿用湖面的最低水位。
    const away = smooth(7, 43, (lakeBasin(x, v) - 1) * 136);
    const blend = away * smooth(984, 1025, x) * smooth(145, 209, v) * smooth(302, 270, v);
    return height + (northRoadGrade(x, v) - height) * smooth(49, 27, road) * blend;
  }
  if (v < 605 || v > 910) return height;
  // 从林地爬向高地的那一侧要留足进深，避免前坡翻卷过来遮住山道。
  const highRoad = (x > 1280 || x < 0) && v < 800 && road < 23;
  const fen = x > 910 && v > 723;
  if (!highRoad && !fen) return height;
  const hill = wash(x / 79, v / 48) - 0.5;
  const ridge = wash(x / 32, v / 21) - 0.5;
  const rise = smooth(605, 779, v);
  const plateau = 68 + 47 * rise + hill * (6 + rise * 9) + ridge * 2;
  if (highRoad) {
    const blend = smooth(605, 670, v) * smooth(800, 759, v) * smooth(23, 12, road)
      * (x < 0 ? smooth(0, -84, x) : smooth(1280, 1380, x));
    height += (plateau - height) * blend;
  }
  if (fen) {
    // 芦隐泽的两条下坡道分别经过农田与针叶林。沿山脊逐渐收低，池岸才下切到水面。
    const blend = smooth(910, 974, x) * smooth(723, 792, v) * smooth(910, 853, v);
    const crest = plateau - 16 * smooth(1160, 1050, x);
    const hollow = 34 + 22 * hill + 5 * ridge;
    const wet = smooth(738, 881, v + 11 * Math.sin(x / 61) + hill * 9) * smooth(858, 1130, x);
    let grade = crest + (hollow - crest) * wet;
    const shore = Math.max((reedPool(x, v) - 1) * 70, (inlet(x, v) - v) * 0.87);
    grade += (28 + 6 * hill - grade) * smooth(44, 4, shore);
    height += (grade - height) * blend;
    if (x > 1400 && bank < 10) height = 24 + (height - 24) * smooth(0, 10, bank);
  }
  return height;
}
