import { nib, palette, type Loom, type Ramp } from './ink';

// 每个人各保留一组正面、斜前两眼和侧面眼型。0、1 是睫毛，2 为瞳孔，3 至 5 为虹膜。
// 6 是同向的主反光，7 是眼白，8 是下缘碎光，9 是腮红。色阶沿用各自旧稿和头像。
interface Expression {
  tint: Ramp;
  near: string[];
  far: string[];
  front: string[];
  profile: string[];
  top: number;
  glintRow?: number;
  cheeks: 'round' | 'soft' | 'oval';
  mouth: 'smile' | 'laugh' | 'grin' | 'tooth' | 'mischief' | 'quiet' | 'aloof'
    | 'cheer' | 'parted' | 'sing' | 'glee' | 'pout';
}

const signature = {
  // 唤灵者的外眼角低一格，虹膜下缘有一弯金色，眉心始终舒展。
  caller: {
    tint: palette('382441 815063 422442 804418 df9134 ffe39c fffff4 fffbf3 fff3b2 ffa5a8'),
    top: -1, cheeks: 'soft', mouth: 'smile',
    near: ['...1001.', '11036221', '.7732237', '..744457', '...158..'],
    far: ['.1001.', '.03621', '.73230', '.74457', '..158.'],
    front: ['.10001.', '0322301', '7322371', '744457.', '.851...'],
    profile: ['..1001.', '1173620', '.773223', '..74457', '...158.'],
  },
  // 飞行帽下露出一对亮青眼，眼尾只用一粒跳色。
  doll: {
    tint: palette('421e36 984850 173352 10627b 13b8cb 64eff2 ffffff fffefa b5fff4 ffa99d'),
    top: -2, cheeks: 'soft', mouth: 'cheer',
    near: ['..1001..', '1003221.', '.7362237', '.7732377', '..74458.', '...11...'],
    far: ['..100.', '.03221', '.36230', '.73237', '.7458.', '..11..'],
    front: ['.10001.', '0322301', '732237.', '732437.', '74587..', '.11....'],
    profile: ['.10001.', '1073220', '.773623', '..73237', '..7458.', '...11..'],
  },
  // 蛛丝旁的暖金眼，内眼角比上睫线浅，留下略带笑意的弧度。
  spider: {
    tint: palette('471f38 955055 582440 934026 df7720 ffcb54 fffff1 fff5df fff49a f99e8c'),
    top: -1, cheeks: 'soft', mouth: 'mischief',
    near: ['..10001.', '10036220', '.7732237', '..74547.', '...158..'],
    far: ['.1001.', '.03621', '.73230', '.74547', '..18..'],
    front: ['.10001.', '1322300', '732237.', '74547..', '.181...'],
    profile: ['..1001.', '1073620', '.773227', '..74547', '...18..'],
  },
  vanguard: {
    tint: palette('401b34 91415b 482037 8c3d08 ff9d24 fff799 fffff4 fff9eb fff5bd ff9899'),
    top: -1, glintRow: 2, cheeks: 'soft', mouth: 'cheer',
    near: ['100001..', '.032221.', '.7736237', '..734457', '...151..'],
    far: ['..1001', '.03220', '.73627', '.73457', '..151.'],
    front: ['..10001', '.322300', '732237.', '743457.', '.151...'],
    profile: ['10001..', '.032221', '.773623', '..73457', '...151.'],
  },
  // 勇仪的上眼线略向外扬，保留亮蓝虹膜和爽朗的露齿笑。
  yuugi: {
    tint: palette('391934 894152 181d54 143d9d 236bea 7cd4ff ffffff fff9f7 d3f7ff ff9788'),
    top: -1, glintRow: 2, cheeks: 'oval', mouth: 'laugh',
    near: ['100001..', '.073221.', '.7736237', '..73457.', '...181..'],
    far: ['..1001', '.03220', '.73623', '.73457', '..181.'],
    front: ['..10001', '.322301', '732237.', '74457..', '.181...'],
    profile: ['10001..', '.073221', '.773623', '..73457', '...181.'],
  },
  ranger: {
    tint: palette('432439 844442 17343d 0e6b46 22c67f 81ffc1 fffff4 fff9e5 d4ffae ff9d8f'),
    top: -1, glintRow: 2, cheeks: 'soft', mouth: 'grin',
    near: ['100001..', '.0736201', '.7732237', '..744547', '...181..'],
    far: ['..1001', '.07620', '.77323', '..7454', '...18.'],
    front: ['..10001', '.322300', '732237.', '745437.', '.181...'],
    profile: ['100001.', '.077360', '.777323', '...7454', '....18.'],
  },
  iceDemon: {
    tint: palette('272152 634e86 1c2461 1246a6 2e8cf5 8aeaff ffffff f7fcff 99f7ff ffa5c6'),
    top: -2, cheeks: 'round', mouth: 'quiet',
    near: ['..10001.', '11032220', '.7362237', '.7732347', '..745487', '...181..'],
    far: ['..100.', '.03221', '.36230', '.73237', '.74587', '..181.'],
    front: ['.10001.', '0322301', '732237.', '732347.', '745487.', '.111...'],
    profile: ['..1001.', '1073220', '.773623', '.773237', '..74587', '...11..'],
  },
  // 隙间恶魔的眼尾细长，金红下缘只留一线，眉间留白。
  gapDevil: {
    tint: palette('391334 8c3b61 511334 9e102c f2304d ffb94b fff7ee fff2f4 ffe466 ffacc4'),
    top: 0, cheeks: 'oval', mouth: 'aloof',
    near: ['100001..', '.0736201', '.7732247', '...1451.'],
    far: ['..1001', '.03620', '.73247', '..151.'],
    front: ['..10001', '132230.', '732247.', '.151...'],
    profile: ['100001.', '.077360', '..77324', '....15.'],
  },
  // 猫瞳、红宝石眼和蔷薇色眼睛分别用不同的瞳孔与眼白比例。
  imp: {
    tint: palette('331746 7f3962 521a42 a64d00 ffa214 fff685 ffffff fff7fa fff695 ff95bd'),
    top: -2, cheeks: 'round', mouth: 'tooth',
    near: ['.10001..', '1003221.', '.7362237', '.7742437', '..754587', '...11...'],
    far: ['..100.', '.03221', '.36230', '.74247', '.75487', '..11..'],
    front: ['..1001.', '1322301', '732237.', '742447.', '75487..', '.11....'],
    profile: ['.1001..', '1073220', '.773623', '.774247', '..7548.', '...11..'],
  },
  vampire: {
    tint: palette('41132e 8d3557 5d0f35 9a1644 e61753 ff739c fffffb fff9f8 ffa6bc ff8aa8'),
    top: -1, cheeks: 'round', mouth: 'mischief',
    near: ['.100001.', '10736220', '.7732237', '..744587', '...11...'],
    far: ['.10001', '.73620', '.73237', '.74587', '..11..'],
    front: ['.100001', '032237.', '732247.', '74587..', '.11....'],
    profile: ['100001.', '.073620', '.773227', '..74587', '...11..'],
  },
  remilia: {
    tint: palette('381837 81355a 550e39 94113f d92357 ff7595 ffffff fffbff ffb7cf ff9ab6'),
    top: -2, glintRow: 2, cheeks: 'round', mouth: 'tooth',
    near: ['..1001..', '.032221.', '10736237', '.7732247', '..744587', '...151..'],
    far: ['..100.', '.03221', '.36230', '.73247', '.74487', '..151.'],
    front: ['..1001.', '1322301', '732237.', '732247.', '744587.', '.151...'],
    profile: ['..1001.', '.073220', '1073623', '.773247', '..74487', '...151.'],
  },
} as const satisfies Record<string, Expression>;

// 其他角色分别按头像配虹膜、睫线、脸型和嘴角。高光位置在两个眼睛里指向同一光源。
type Eyes = Pick<Expression, 'near' | 'far' | 'profile' | 'front' | 'top' | 'glintRow'>;
const tender: Eyes = {
  top: -1,
  near: ['..10001.', '11036220', '.7732237', '..744537', '...181..'],
  far: ['.1001.', '.03620', '.73227', '.74537', '..18..'],
  front: ['.10001.', '0322201', '732237.', '745437.', '.181...'],
  profile: ['..1001.', '1173620', '.773223', '..74547', '...18..'],
};
const bright: Eyes = {
  top: -2,
  near: ['..10001.', '10032210', '.7362237', '.7732347', '..74458.', '...111..'],
  far: ['..100.', '.03221', '.36230', '.73247', '.7458.', '..11..'],
  front: ['.10001.', '0322201', '732230.', '732347.', '745487.', '.111...'],
  profile: ['.10001.', '1073220', '.773623', '.773237', '..74587', '...11..'],
};
const petal: Eyes = {
  top: -2,
  near: ['..10001.', '11032220', '.7362230', '.7732337', '..74587.', '...11...'],
  far: ['..100.', '.03220', '.36230', '.73237', '.7458.', '..11..'],
  front: ['.10001.', '0322301', '732230.', '732437.', '74587..', '.11....'],
  profile: ['..1001.', '1173220', '.773623', '.773237', '..7458.', '...11..'],
};
const wing: Eyes = {
  top: -1,
  near: ['.100001.', '10736220', '.7732237', '..744587', '...111..'],
  far: ['.10001', '.03620', '.73237', '.74587', '..111.'],
  front: ['.100001', '032230.', '732237.', '745487.', '.111...'],
  profile: ['.10001.', '1073620', '.773227', '..74458', '...111.'],
};
const halfLid: Eyes = {
  top: 0,
  near: ['1000001.', '.0736221', '..732237', '...1458.'],
  far: ['.10001', '.03620', '.73237', '..1451'],
  front: ['1000001', '732230.', '732437.', '.1451..'],
  profile: ['100001.', '.073620', '..73223', '...1451'],
};
const feline: Eyes = {
  top: -1,
  near: ['100001..', '.0736201', '.7732237', '..74458.', '...111..'],
  far: ['..1001', '.73620', '.73237', '.74587', '..111.'],
  front: ['..10001', '132230.', '732237.', '744587.', '.111...'],
  profile: ['10001..', '.073620', '.773223', '..74587', '...111.'],
};
const dewy: Eyes = {
  top: -2, glintRow: 2,
  near: ['..10001.', '.0322220', '10736227', '.7732347', '..744587', '..1111..'],
  far: ['.1001.', '.03220', '.73620', '.73237', '.74587', '..111.'],
  front: ['.10001.', '0322301', '7322301', '732347.', '745487.', '.111...'],
  profile: ['.10001.', '1033220', '.773623', '.773237', '..74587', '...11..'],
};
const clear: Eyes = {
  top: -1,
  near: ['..10001.', '10036221', '.7732237', '..74547.', '...11...'],
  far: ['.1001.', '.03620', '.73237', '.75447', '..11..'],
  front: ['.10001.', '1322301', '732237.', '74547..', '.11....'],
  profile: ['..1001.', '1073620', '.773237', '..74547', '...11..'],
};
const sparks: Eyes = {
  top: -2,
  near: ['.10001..', '10332210', '.7362237', '.773247.', '..74457.', '...11...'],
  far: ['..100.', '.03221', '.36230', '.73237', '.7454.', '..11..'],
  front: ['..1001.', '.322300', '732237.', '732437.', '74547..', '.111...'],
  profile: ['.10001.', '1033220', '.773623', '.773237', '..7458.', '...11..'],
};
const inkRed = palette('451839 873857 5a0f38 9f1342 e81f5a ff7895 fffaff fff7f9 ffd2db ff9cac');
const cherry = palette('4b193d 983965 5b143a 9f204d db3f70 ff90b9 ffffff fff9f5 ffd1d1 ffa1b0');
const amber = palette('491f33 9a4b46 471938 833006 eb8317 ffd263 fffff6 fff9e7 ffffad ffa299');
const emerald = palette('341e3c 94574c 143745 0d6646 1ba878 56f3ac fffff7 fffbed d4ffc2 ff9c9a');
const violet = palette('321e50 815782 2a1557 553199 8561cf c4a0ff ffffff fcf8ff ffd3ff ffa5be');
const azure = palette('331e4c 875283 151c59 213a9b 2772e4 6bd8ff ffffff fcfaff c7ffff ffafba');
const sea = palette('302444 6e4e76 173651 046078 189eb2 49f3ea ffffff fffafa b5fff5 ff9ead');
const foam = palette('1b3260 4e5295 1e3371 174fbc 117ee3 67faff ffffff f3ffff ceffff 78d8ff');

function expression(eyes: Eyes, tint: Ramp, cheeks: Expression['cheeks'], mouth: Expression['mouth']): Expression {
  return { ...eyes, tint, cheeks, mouth };
}

const expressions = {
  ...signature,
  kasen: expression(tender, cherry, 'soft', 'smile'),
  sprite: expression(dewy, emerald, 'round', 'sing'),
  faerie: expression(tender, violet, 'soft', 'parted'),
  zashiki: expression(petal, amber, 'round', 'sing'),
  kappa: expression(bright, azure, 'round', 'glee'),
  tengu: expression(wing, inkRed, 'soft', 'glee'),
  tide: expression(tender, foam, 'soft', 'quiet'),
  airSpirit: expression(clear, sea, 'soft', 'smile'),
  eirin: expression(clear, cherry, 'oval', 'smile'),
  rabbit: expression(petal, inkRed, 'round', 'cheer'),
  slinger: expression(sparks, cherry, 'soft', 'grin'),
  lunarGuard: expression(wing, cherry, 'soft', 'smile'),
  tanuki: expression(feline, amber, 'round', 'glee'),
  lunarGenie: expression(petal, violet, 'soft', 'smile'),
  artificer: expression(bright, sea, 'round', 'sing'),
  machinist: expression(clear, amber, 'oval', 'smile'),
  marisa: expression(sparks, amber, 'soft', 'sing'),
  broomCaster: expression(bright, emerald, 'soft', 'sing'),
  houraiDoll: expression(dewy, azure, 'soft', 'smile'),
  arcaneHexer: expression(wing, amber, 'soft', 'smile'),
  puppetMaster: expression(tender, azure, 'oval', 'parted'),
  koakuma: expression(petal, inkRed, 'soft', 'glee'),
  hellRaven: expression(sparks, amber, 'soft', 'glee'),
  venom: expression(wing, emerald, 'soft', 'parted'),
  zombie: expression(dewy, inkRed, 'round', 'quiet'),
  yama: expression(halfLid, amber, 'oval', 'pout'),
  wraith: expression(petal, azure, 'soft', 'parted'),
  ferryman: expression(bright, inkRed, 'soft', 'cheer'),
  chainFighter: expression(feline, inkRed, 'oval', 'aloof'),
  berserker: expression(feline, amber, 'soft', 'glee'),
  javelineer: expression(clear, amber, 'soft', 'grin'),
  redPriest: expression(tender, inkRed, 'oval', 'parted'),
  drummer: expression(dewy, amber, 'round', 'sing'),
};

export type Portrait = keyof typeof expressions;

export const porcelain = palette('884462 c87787 f5b7b6 ffddd8 fff0eb fff8f6');
export const peach = palette('8e4859 d77376 f4a38d ffd3b7 ffebd9 fff5e9');
const lips = palette('943952 cf5766 ff8e94 ffe3d7 fffff7 772544');

// 下颌和眉先画，刘海会自然截掉被遮住的那一截眉。眼睛始终按头部的整数格取点。
export function portraitBase(p: Loom, id: Portrait, s: Ramp) {
  const { cheeks, top } = expressions[id], { axial, view } = p.motion;
  const round = cheeks === 'round', oval = cheeks === 'oval';
  const chin = round ? 3 : oval ? 1 : 2;
  const a = nib(p, 0, 0);
  if (view === 2) {
    a.b(s[0], s[2], -8, -7, 9, -9, 11, -4, 11, 1, 13, 3, 11, 4, 10, 7, 8, 10, 5 - chin, 10, -6, 6);
    a.f(s[3], -4, -5, 8, -6, 10, -2, 10, 1, 12, 3, 10, 4, 9, 7, 7, 9, 5 - chin, 9, -3, 5);
    a.f(s[4], 2, -3, 9, -3, 10, 1, 12, 3, 10, 4, 9, 7, 7, 9, 4, 8, 1, 3);
    a.l(s[1], 4, top - 2, 6, top - 3, 9, top - 2);
    return;
  }
  const x = axial ? 0 : 2;
  const w = round ? 11 : 10, j = round ? 8 : oval ? 5 : 7;
  a.b(s[0], s[2], -w, -6, -7, -11, 8, -10, w, -3, w, 3, j + x, 7,
    x + chin, 10, x - chin, 10, -j + x, 7, -w, 3);
  a.f(s[3], -w + 1, -5, -4, -7, 8, -6, w - 1, -2, w - 1, 3, j - 1 + x, 7,
    x + chin - 1, 9, x - chin, 9, -j + x + 1, 6, -w + 2, 3);
  a.f(s[4], -7, 0, -4, -2, x, -1, 7, -3, w - 2, 3, x + chin + 1, 8, x + 1, 9,
    x - chin, 8, x - j + 1, 6, -7, 4);
  // 唤灵者的内眉比眼尾略高，减少正中压向鼻梁的阴影。
  const inner = top - (id === 'caller' ? 3 : 2);
  for (const sign of [-1, 1]) {
    const b = nib(p, axial ? 0 : sign < 0 ? 2 : 1, 0, sign < 0);
    b.l(s[1], 2, inner, 5, top - 3, 7, top - 2);
  }
}

function smile(p: Loom, id: Portrait) {
  const m = p.motion, side = m.view === 2;
  const a = nib(p, side ? 9 : m.axial ? 0 : 2, 6);
  const { mouth } = expressions[id];
  if (m.hurt && m.frame < 3) {
    a.l(lips[0], -1, 0, 0, -1, 1, 0);
    return;
  }
  if (side) {
    if (mouth === 'pout' || mouth === 'quiet') a.l(lips[0], -1, 0, 0, 0);
    else a.l(lips[0], -2, -1, -1, 0, 1, 0);
    if (mouth === 'tooth' || id === 'vampire' || mouth === 'glee') a.d(lips[4], 0, 0);
    else if (mouth === 'laugh' || mouth === 'cheer' || mouth === 'sing') a.d(lips[1], -1, 1, 0, 1);
    return;
  }
  switch (mouth) {
    case 'smile':
      if (id === 'caller' && m.casting && m.frame < 4) a.t(-1, 0, lips, ['101', '.2.']);
      else a.t(-2, -1, lips, ['1...1', '.100.']);
      break;
    case 'laugh':
      a.t(-3, -1, lips, ['1000001', '.54445.', '.51215.', '..121..']);
      break;
    case 'grin':
      if (m.striking && m.frame <= 2) a.l(lips[0], -1, 0, 1, 0, 2, -1);
      else a.t(-2, -1, lips, ['.00001', '14440.', '.111..']);
      break;
    case 'tooth':
      if (id === 'imp') a.t(-3, -1, lips, ['1..0..1', '.04000.', '..1.1..']);
      else a.t(-2, -1, lips, ['1...1', '00400', '.111.']);
      break;
    case 'mischief':
      if (id === 'vampire') a.t(-2, -1, lips, ['1...10', '.0040.', '..11..']);
      else a.t(-2, -1, lips, ['1...1', '.000.', '..2..']);
      break;
    case 'quiet':
      a.t(-1, 0, lips, ['.01', '.2.']);
      break;
    case 'aloof':
      a.l(lips[0], -2, 0, 0, 0, 2, -1);
      break;
    case 'cheer':
      a.t(-2, -1, lips, ['10001', '.525.', '.121.']);
      break;
    case 'parted':
      a.t(-1, 0, lips, ['101', '.2.']);
      break;
    case 'sing':
      a.t(-2, -1, lips, ['10001', '15251', '.121.', '..2..']);
      break;
    case 'glee':
      a.t(-2, -1, lips, ['10001', '14551', '.121.']);
      break;
    case 'pout':
      a.t(-1, 0, lips, ['.00.', '1..1']);
      break;
  }
}

export function paintExpression(face: Loom, id: Portrait, s: Ramp) {
  const p = face.pin(0, 0), m = p.motion;
  const { tint: c, top: y, near, far, front, profile, cheeks, glintRow = 1 }: Expression = expressions[id];
  const shut = m.pose.blink || (id === 'caller' && m.casting && m.frame >= 1 && m.frame <= 3);
  const aim = id === 'ranger' && m.striking && m.frame <= 2;
  const happy = (cheeks === 'round' && id !== 'iceDemon' && id !== 'zombie') || id === 'doll' || id === 'spider';
  // 合眼、蓄力与受击的睫线不同，行走时沿用常态眼神。
  function lid(x: number, flip: boolean, small = false) {
    const a = nib(p, x, 0, flip), n = small ? 4 : 5;
    if (m.hurt) a.l(c[0], n, -1, 0, 1, n, 2);
    else if (happy) a.l(c[0], 0, 1, 2, 0, n - 1, 0, n, 1);
    else a.l(c[0], 0, 1, 2, 2, n - 1, 2, n, 1);
  }
  function cheek(x: number, flip: boolean) {
    const a = nib(p, x, 4, flip);
    if (cheeks === 'oval') a.d(s[2], 0, 0, 1, 0);
    else {
      a.d(c[9], -1, 0, 0, 0, 1, 0);
      if (cheeks === 'round') a.d(c[9], -2, 1, 0, 1);
      a.d(s[5] ?? s[4], 1, 1);
    }
  }
  if (m.view === 2) {
    if (shut) lid(9, true);
    else p.stamp(3, y, c, profile);
    cheek(5, true);
  } else if (m.axial) {
    for (const d of [-1, 1]) {
      if (shut || (d === 1 && aim)) lid(2 * d, d < 0);
      else {
        const a = nib(p, 0, 0, d < 0);
        a.t(2, y, c, front);
        a.d(c[6], d < 0 ? 5 : 3, y + glintRow);
      }
      cheek(6 * d, d < 0);
    }
  } else {
    if (shut) lid(-1, true);
    else p.stamp(-7, y, c, near);
    if (shut || aim) lid(4, false, true);
    else p.stamp(3, y, c, far);
    cheek(-5, true);
    cheek(7, false);
    p.dot(s[3], 2, 4);
  }
  smile(p, id);
}
