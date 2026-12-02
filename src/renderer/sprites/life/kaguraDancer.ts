import { drawCleanAnimeHair64, drawKawaiiHead64, SPRITE_PART, type HdPixelPainter } from '../../hdPixelEngine';
import type { RigPose, SpriteRigSpec } from '../../voxelSprites';
import { drawWrappedHand, HD_BASE } from './helpers';

type Point = [number, number];
interface DancePose {
  crown: Point;
  hip: Point;
  fan: Point;
  bells: Point;
  toe: Point;
  pivot: number;
  sweep: number;
}

const opening: DancePose = {
  crown:[31,23], hip:[32,43], fan:[11,36], bells:[49,17], toe:[16,54], pivot:36, sweep:-6,
};

// 手铃领拍，肩胯反向拧转。活动脚的脚尖沿弧线划过支撑脚。
const steps: DancePose[] = [
  { crown:[29,24], hip:[32,44], fan:[12,32], bells:[45,26], toe:[22,57], pivot:37, sweep:-4 },
  { crown:[33,21], hip:[30,40], fan:[13,24], bells:[53,22], toe:[44,53], pivot:31, sweep:6 },
  { crown:[35,24], hip:[32,43], fan:[17,27], bells:[53,31], toe:[45,61], pivot:29, sweep:9 },
  opening,
];
const phrases: DancePose[] = [
  { crown:[28,24], hip:[32,45], fan:[13,30], bells:[41,21], toe:[23,60], pivot:37, sweep:3 },
  { crown:[34,21], hip:[30,41], fan:[13,36], bells:[54,24], toe:[16,51], pivot:35, sweep:-9 },
  { crown:[35,23], hip:[32,43], fan:[16,25], bells:[54,34], toe:[20,54], pivot:38, sweep:-7 },
  opening,
];

function choreography(pose: RigPose): DancePose {
  if (pose.state === 'move') return steps[pose.frame];
  if (pose.state === 'attack') return phrases[pose.frame];
  if (pose.state === 'hit' && pose.frame === 0) return {
    crown:[27,25], hip:[30,44], fan:[12,40], bells:[43,26], toe:[20,60], pivot:34, sweep:3,
  };
  const beat = Math.round(pose.flutter * 2), lift = Math.round(pose.breathY);
  return { ...opening, crown:[31+lift,23+lift], hip:[32,43+lift], fan:[11,36+beat],
    bells:[49+lift,17-beat], toe:[16-beat,54+beat], sweep:-6-beat };
}

const silk = { shade:'#adb5d0', fold:'#d9e1f0', white:'#f5f9ff', red:'#dc2847', wine:'#931433' };
const gold = { deep:'#81511c', main:'#d9a438', light:'#ffe278' };

function drawFan(p: HdPixelPainter, [x,y]: Point) {
  p.setPart(SPRITE_PART.WEAPON);
  const ribs: Point[] = [[x-9,y-3],[x-9,y-7],[x-6,y-10],[x-2,y-12],[x+2,y-11],[x+5,y-8]];
  p.poly([[x,y],...ribs],gold.deep);
  p.poly([[x-1,y-2],...ribs],silk.red);
  p.poly([[x-1,y-2],[x-7,y-6],[x-5,y-9],[x-1,y-11],[x+2,y-10],[x+4,y-8]],'#fff2d6');
  for (const [rx,ry] of ribs.slice(1,-1)) {
    p.line(x,y,rx,ry,gold.main);
  }
  p.px(x-3,y-5,silk.red);
}

function drawSuzu(p: HdPixelPainter, [x,y]: Point, trail: number, released: boolean) {
  p.setPart(SPRITE_PART.WEAPON);
  const cx = x+2, cy = y-7;
  p.line(x-1,y+2,cx,cy,'#7c332c',3);
  p.line(x,y,cx,cy,gold.main);
  p.line(cx-3,cy+1,cx+4,cy-1,gold.deep);
  for (const [dx,dy] of [[0,-4],[-3,-1],[2,-1],[-4,3],[0,2],[4,2]]) {
    p.ellipse(cx+dx,cy+dy,1.7,1.8,gold.deep);
    p.hline(cx+dx-1,cy+dy-1,3,gold.light);
    p.px(cx+dx,cy+dy,'#ffbf3f');
  }
  p.bezierRibbon([x-1,y+2],[x+7,y+11],[x+3+trail,y+17],2.2,1.2,silk.red);
  p.bezierRibbon([x,y+3],[x+10,y+9],[x+5+trail,y+13],1.8,1,'#2ab0a0');
  if (released) {
    p.line(cx+6,cy-2,cx+8,cy-4,gold.light,1,true);
    p.px(cx+6,cy-6,'#fff8cb',true);
  }
  drawWrappedHand(p,x,y);
}

function drawSleeve(p: HdPixelPainter, shoulder: Point, wrist: Point, drift: number, rear: boolean) {
  const [sx,sy] = shoulder, [wx,wy] = wrist;
  const dir = rear ? -1 : 1, drop = rear ? 10 : 14;
  const outer: Point = [wx-dir*2+drift,wy+drop];
  const inner: Point = [sx+dir*4+drift,sy+11];
  p.setPart(rear ? SPRITE_PART.BACK_ARM : SPRITE_PART.FRONT_ARM);
  p.poly([[sx,sy-2],[wx,wy-2],[wx+dir,wy+2],outer,inner,[sx-dir*2,sy+4]],silk.shade);
  p.poly([[sx,sy-2],[wx-dir*2,wy-2],[wx-dir,wy+1],[outer[0],outer[1]-3],
    [inner[0],inner[1]-2],[sx,sy+4]],rear ? silk.fold : silk.white);
  p.line(sx,sy-1,wx-dir*2,wy-2,'#ffffff',2);
  p.line(inner[0],inner[1]-1,outer[0],outer[1]-1,silk.wine,2);
  p.line(inner[0],inner[1]-2,outer[0],outer[1]-2,silk.red);
  p.line(wx-dir*2,wy-2,wx-dir,wy+2,silk.red,2);
  p.px(outer[0],outer[1]-4,gold.main);
}

export const creatureKaguraDancerSpec: SpriteRigSpec = {
  ...HD_BASE,
  backdropTop:'#24162f', backdropBottom:'#472036', backdropGlow:'#ed7482',
  avatarCrop:{ x:14,y:3,size:40 },
  portraitCrop:{ x:0,y:1,w:64,h:67 },
  hdDraw(p,pose) {
    const {crown:[x,y],hip:[hx,hy],fan,bells,toe:[tx,ty],pivot,sweep} = choreography(pose);
    const flick = Math.round(pose.flutter*2);
    p.setPart(SPRITE_PART.BACK_ACC);
    p.bezierRibbon([hx-3,hy],[hx-17,hy+12],[hx-18+sweep/2,hy+1+flick],4,1.2,'#19756b');
    p.bezierRibbon([hx-3,hy],[hx-14,hy+9],[hx-17+sweep/2,hy+2+flick],1.7,0.6,'#79e0bc');
    p.setPart(SPRITE_PART.BACK_HAIR);
    p.bezierRibbon([x-5,y-4],[x-16,y+2],[x-11+sweep,y+18+flick],7,1.2,'#40254c');
    p.bezierRibbon([x-6,y-4],[x-14,y+3],[x-12+sweep,y+14+flick],3,1,'#774871');

    p.setPart(SPRITE_PART.LEGS);
    const kneeX = hx+(tx < hx ? -3 : 4);
    p.line(hx,hy+3,kneeX,hy+13,'#c5acc1',4);
    p.line(kneeX,hy+13,tx,ty,'#c4cee3',4);
    p.line(kneeX-1,hy+12,tx,ty-1,'#f5f9ff',2);
    p.line(tx-1,ty-2,tx-2,ty+2,silk.wine,3);
    p.px(tx-2,ty+2,gold.light);
    p.line(hx+2,hy+3,pivot-2,55,'#acc1dc',5);
    p.line(pivot-2,54,pivot,63,'#f5f9ff',4);
    p.line(pivot-2,62,pivot+2,63,silk.red,2);
    p.line(pivot,64,pivot+4,65,'#653746',2);
    p.px(pivot+3,64,gold.light);

    drawSleeve(p,[x-5,y+9],fan,sweep/3,true);
    drawFan(p,fan);
    drawWrappedHand(p,...fan);
    // 旋开的绯袴在迎风一侧翻出浅色内衬，长袖和抬脚之间留空。
    p.setPart(SPRITE_PART.SKIRT);
    const left = hx-12+sweep, right = hx+13+sweep;
    const ly = hy+8+sweep*0.35, ry = hy+9-sweep*0.35;
    p.poly([[hx-5,hy-2],[hx+4,hy-2],[right,ry-5],[right+2,ry-1],[right-3,ry+2],
      [hx+sweep,hy+14],[left+3,ly+5],[left-2,ly+1]],'#8e1b3a');
    p.poly([[left,ly],[left+5,ly+1],[hx+sweep,hy+11],[right+1,ry-2],[right,ry+1],
      [hx+sweep,hy+14],[left+3,ly+4]],'#f3dce0');
    p.poly([[hx-5,hy-2],[hx+4,hy-2],[right+1,ry-3],[right-4,ry+1],[hx+sweep,hy+11],[left+2,ly+1],[left-2,ly-1]],'#dc2847');
    p.poly([[hx-4,hy],[hx-1,hy],[left+7,ly+2],[left+2,ly]],'#fa4b60');
    p.poly([[hx+1,hy],[hx+3,hy],[hx+sweep+4,hy+9],[hx+sweep,hy+11]],'#ad1736');
    p.bezierRibbon([left,ly],[hx+sweep,hy+16],[right,ry-3],1.3,1,gold.light);

    p.setPart(SPRITE_PART.TORSO);
    p.poly([[x-6,y+7],[x+5,y+7],[x+7,y+11],[hx+5,hy],[hx-5,hy+1],[x-6,y+13]],silk.fold);
    p.poly([[x-5,y+7],[x+4,y+7],[x+4,y+11],[hx+2,hy],[hx-5,hy-1]],silk.white);
    p.line(x-4,y+8,x+1,y+13,silk.wine,2);
    p.line(x+4,y+8,hx-3,hy-3,silk.red,2);
    p.line(hx-5,hy-1,hx+5,hy-3,'#19756b',4);
    p.line(hx-5,hy-2,hx+4,hy-4,'#64d6b3');
    p.px(hx+2,hy-3,gold.light);
    drawKawaiiHead64(p,x,y,pose,{irisDark:'#14605d',irisMid:'#269987',irisGlow:'#a5efc7'});
    drawCleanAnimeHair64(p,x,y,{
      deep:'#37203f',dark:'#593453',mid:'#805079',light:'#aa7698',spec:'#e3b6c5',
      leftLockLen:10,rightLockLen:7,fluff:1,sway:flick,
    });
    p.setPart(SPRITE_PART.HEADWEAR);
    p.bezierRibbon([x-9,y-8],[x-2,y-12],[x+7,y-8],2,1.5,gold.main);
    // 花簪五瓣、朱结和两条短坠，保留头发的大块暗面。
    p.stamp(x-11,y-14,['..ww.','.rwwr','rrgrr','.wrr.','.ww..'],{w:'#fff5e4',r:'#ec4863',g:gold.light});
    p.line(x-9,y-9,x-11,y-2,gold.main);
    p.px(x-11,y-1,silk.red);
    drawSleeve(p,[x+5,y+9],bells,-sweep/4,false);
    drawSuzu(p,bells,flick,pose.state === 'attack' && pose.frame === 1);
  },
};
