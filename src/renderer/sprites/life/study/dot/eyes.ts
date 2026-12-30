import { type Loom, palette, skin } from '../../../dot/loom';
import { closedEyes, nib } from '../../../dot/brush';

// 0、1 为睫线和眼尾，2 为瞳孔，3 至 5 为虹膜，6 为反光，7 为眼白。
// 远眼单独收窄，两眼的反光始终落在同一侧。
const amber = palette('361b38 794147 401f34 91412c e68b26 ffd96a fffff2 fff9ec');
const garnet = palette('401e39 873744 43162e 8f233e dd3949 ff996f fffff9 fff9ef');
const berry = palette('492035 8e3e50 561631 a6264b ec4864 ff9b87 fffffa fff9ef');
const jade = palette('361f40 763454 162e42 15545b 139784 71edc3 fffff3 fff9f3');
const azure = palette('24214a 54457a 202245 304699 3774dc 6ce5fc ffffff fffbfb');
const iris = palette('392952 78517f 2b2353 4c46a0 597ee0 8adfff ffffff fffaff');

// 转面后沿用各自虹膜的明暗与眼尾颜色。
export const eyeTones = {
  samurai: amber, archer: garnet, child: berry, dancer: jade, rider: azure,
  seraph: iris, blade: azure, keeper: garnet, maiden: jade, kedama: iris,
};

// 刘海落笔后再画眼神。将耳廓末端收进肤色，避免与上睫线相连。
function underFringe(p: Loom, x: number, y: number) {
  const a = nib(p, x, y);
  a.d(skin[3], -6, 1);
  return a;
}

export function samuraiEyes(p: Loom, x: number, y: number) {
  if (closedEyes(p, x, y, amber[0])) return;
  const a = underFringe(p, x, y);
  // 眉峰、眼尾分两层画，保留虹膜下缘的琥珀色。
  a.l('#ab595e', -4, -3, -3, -3, -2, -2, -1, -2);
  a.l('#b87166', 4, -2, 5, -2, 6, -3);
  a.t(-6, -1, amber, ['1001...', '.000001', '.773620', '.773223', '...1541']);
  a.t(3, -1, amber, ['...001', '.10001', '.73620', '.73227', '..451.']);
  a.d('#ffac90', -5, 4, -4, 4, 7, 4);
  a.d(skin[3], 3, 4);
  a.l('#a75457', 1, 6, 2, 6);
  a.d('#ee987d', 3, 6);
}

export function archerEyes(p: Loom, x: number, y: number) {
  if (closedEyes(p, x, y, garnet[0])) return;
  const a = underFringe(p, x, y);
  a.l(skin[3], 3, -2, 5, -2);
  a.d('#d99376', -2, -3, -1, -3);
  // 视线跟随箭尖，近眼外侧多留一格眼白。
  a.t(-6, -1, garnet, ['100001.', '.073620', '.773223', '.774347', '...151.']);
  a.t(3, -1, garnet, ['..1001', '.73620', '.73227', '.74347', '..151.']);
  a.d('#fa9d83', -5, 4, -4, 4, 7, 4);
  a.l('#ad4951', 2, 6, 3, 6);
}

export function childEyes(p: Loom, x: number, y: number) {
  if (closedEyes(p, x, y, berry[0])) return;
  const a = underFringe(p, x, y);
  a.l(skin[3], -4, -3, 0, -3);
  a.l(skin[3], 3, -2, 5, -2);
  a.l(skin[3], 4, -3, 6, -3);
  a.t(-6, -2, berry, ['..1001.', '1003220', '.736231', '.732237', '.743457', '...11..']);
  a.t(3, -2, berry, ['..100.', '.03221', '.36230', '.32237', '.43547', '..11..']);
  a.l('#ff9481', -5, 4, -3, 4);
  a.d('#ff9481', 6, 4, 7, 4);
  a.t(0, 5, ['#b54356', '#f67670', '#ffae87'], ['1..1', '0000', '.12.']);
}

export function dancerEyes(p: Loom, x: number, y: number) {
  if (closedEyes(p, x, y, jade[0])) return;
  const a = underFringe(p, x, y);
  a.l(skin[3], 3, -2, 5, -2);
  a.t(-6, -1, jade, ['..1001.', '0036220', '.732237', '.743457', '...11..']);
  a.t(3, -1, jade, ['.1001.', '.03620', '.32237', '.43547', '..11..']);
  a.l('#f69888', -5, 4, -3, 4);
  a.d('#f69888', 6, 4, 7, 4);
  a.t(0, 5, ['#b64959', '#e07770'], ['1..1', '.00.']);
}

export function riderEyes(p: Loom, x: number, y: number) {
  if (closedEyes(p, x, y, azure[0], true)) return;
  const a = nib(p, x, y);
  a.d(skin[4], 3, -4);
  a.t(-5, -2, azure, ['10001.', '.73620', '.73227', '.7454.', '...1..']);
  a.t(2, -2, azure, ['.0001', '.3620', '.3227', '.454.', '..1..']);
  a.d('#ffab8d', -3, 3, -2, 3, 5, 3);
  a.l('#b35765', 1, 5, 2, 5);
}

export function seraphEyes(p: Loom, x: number, y: number) {
  if (closedEyes(p, x, y, iris[0])) return;
  const a = underFringe(p, x, y);
  a.l(skin[3], 4, -2, 5, -2);
  a.t(-6, -1, iris, ['..10001', '1036221', '.732237', '..43547', '...11..']);
  a.t(3, -1, iris, ['.0001.', '.03621', '.32230', '.43547', '..11..']);
  a.d('#ffa697', -5, 4, -4, 4, 7, 4);
  a.t(0, 5, ['#be6270', '#e18579'], ['....1', '.100.']);
}
