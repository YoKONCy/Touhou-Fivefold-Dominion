import type { Graphics } from 'pixi.js';
import { getUnitShield } from '@core/combat/shields';
import { resolveUnitSummonKind, type BattleUnit, type ComputedUnitStats } from '@core/types';
import type { UnitVisualNode } from './types';

/** 三列五行像素字，按行存储笔画。 */
const digits: Record<string, number[]> = {
  '0': [7, 5, 5, 5, 7], '1': [2, 6, 2, 2, 7], '2': [7, 1, 7, 4, 7],
  '3': [7, 1, 3, 1, 7], '4': [5, 5, 7, 1, 1], '5': [7, 4, 7, 1, 7],
  '6': [7, 4, 7, 5, 7], '7': [7, 1, 2, 2, 2], '8': [7, 5, 7, 5, 7],
  '9': [7, 5, 7, 1, 7],
};

function lettering(g: Graphics, label: string, left: number) {
  for (const char of label) {
    const rows = digits[char];
    if (!rows) continue;
    for (let y = 0; y < rows.length; y++) {
      for (let x = 0; x < 3; x++) {
        if (rows[y] & (4 >> x)) g.rect(left + x, y - 2, 1, 1);
      }
    }
    left += 4;
  }
  g.fill(0xfffae8);
}

/** 旗侧常显灵力，受伤或拥有护盾时在其上方增绘对应短槽。 */
export function drawUnitBadge(node: UnitVisualNode, unit: BattleUnit, stats: ComputedUnitStats, active: boolean) {
  const down = unit.status === 'knocked_out';
  node.badgeContainer.alpha = down ? 0.8 : 1;
  const kind = resolveUnitSummonKind(unit);
  const shield = getUnitShield(unit);
  const hero = unit.kind === 'hero';
  const value = String(hero ? unit.level ?? 1 : unit.count);
  // 只在兵力、槽值或旗色改变时重画。移动、悬停和普通回合切换不重建相同的数字笔画。
  const key = down ? '倒地' : [hero, value, active, unit.side, kind, unit.currentHp, stats.maxHp,
    unit.mana, stats.maxMana, shield.hp, shield.fraction].join('|');
  if (node.badgeKey === key) return;
  node.badgeKey = key;
  const g = node.badgeBg.clear();
  node.badgeText.visible = down;
  node.shieldText.visible = false;
  if (down) {
    g.rect(-10, -5, 20, 10).fill(0x211b2b).rect(-8, 4, 16, 1).fill(0x998489);
    return;
  }

  const width = value.length * 4 + 3 + (hero ? 6 : 0);
  const x = -Math.floor(width / 2);
  const red = unit.side === 'left';
  const trim = kind === 'illusion' ? 0x7af5ff : kind === 'summoned' ? 0xffbd5b
    : kind === 'raised' ? 0xe1a2ff : red ? 0xf78879 : 0x86caff;

  // 两端收角，旗边保留阵营和召唤类型的识别色。
  g.rect(x, -2, width, 5).rect(x + 1, -3, width - 2, 7).fill(red ? 0x842737 : 0x254674);
  g.rect(x + 1, -3, width - 2, 1).fill(active ? 0xffdf85 : trim);
  g.rect(x + 1, 3, width - 2, 1).fill(0x382333);
  if (hero) {
    g.rect(x + 2, 0, 5, 1).rect(x + 4, -2, 1, 5).rect(x + 3, -1, 3, 3).fill(0xffda7b);
  }
  lettering(g, value, x + (hero ? 8 : 2));

  const hp = unit.currentHp / Math.max(1, stats.maxHp);
  const hasMana = stats.maxMana > 0;
  if (hp >= 1 && !hasMana && shield.hp <= 0) return;

  const bar = x + width;
  const length = hasMana ? 12 : 11;
  const fill = (fraction: number) => fraction > 0 ? Math.min(length, Math.max(1, Math.round(length * fraction))) : 0;
  const upperHeight = (shield.hp > 0 ? 2 : 0) + (hp < 1 ? 2 : 0);
  const gap = hasMana && upperHeight > 0 ? 1 : 0;
  const height = upperHeight + gap + (hasMana ? 2 : 0);
  const top = -Math.floor(height / 2);
  let y = top;
  g.rect(bar, top - 1, length + 1, height + 2).fill({ color: 0x302132, alpha: 0.88 });
  if (shield.hp > 0) {
    g.rect(bar, y, fill(shield.fraction), 2).fill(0xffcf71);
    node.shieldText.text = String(shield.hp);
    node.shieldText.position.set(bar + length + 1, y + 1);
    node.shieldText.visible = true;
    y += 2;
  }
  if (hp < 1) {
    const n = fill(hp);
    if (n) {
      g.rect(bar, y, n, 2).fill(hp > 0.55 ? 0x5bdb9d : hp > 0.25 ? 0xffbe5d : 0xff7366);
      g.rect(bar, y, n, 1).fill({ color: 0xfffee5, alpha: 0.36 });
    }
    y += 2;
  }
  if (hasMana) {
    // 空槽保留靛蓝底色，未满时至少留一格暗部，避免少量消耗后仍像满蓝。
    y += gap;
    const mana = (unit.mana ?? 0) / stats.maxMana;
    const n = mana >= 1 ? length : Math.min(length - 1, fill(mana));
    g.rect(bar, y, length, 2).fill(0x193462);
    g.rect(bar, y, length, 1).fill(0x325487);
    if (n > 0) {
      g.rect(bar, y, n, 1).fill(0x83e6ff);
      g.rect(bar, y + 1, n, 1).fill(0x3186ff);
    }
  }
}
