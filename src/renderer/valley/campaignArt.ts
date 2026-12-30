// 河谷军旗、物资和日轮都沿整数像素绘制，随控件一起缩放。
function pixel(width: number, height: number, paths: string) {
  return `<svg viewBox="0 0 ${width} ${height}" shape-rendering="crispEdges" aria-hidden="true">${paths}</svg>`;
}

export const autumnFlag = pixel(32, 48, `
  <path fill="#1d1725" d="M2 0h28v46h-3v-1h-3v-1h-3v-1h-3v-1h-4v1h-3v1H8v1H5v1H2z"/>
  <path fill="#d48945" d="M3 0h26v44l-13-4-13 4z"/>
  <path fill="#822439" d="M4 0h24v42l-12-4-12 4z"/>
  <path fill="#be3b35" d="M5 0h18v38l-7-2-11 3z"/>
  <path fill="#df5140" d="M6 5h2v31H6zm3 3h1v24H9z"/>
  <path fill="#ec9555" d="M5 4h22v1H5zm0 34 11-4 11 4v1l-11-3-11 3z"/>
  <path fill="#47162b" d="M0 1h32v4H0zm16 10 3 9 6-5-2 7 4-1-5 6 2 2-7-1v6h-2v-6l-7 1 2-2-5-6 5 1-2-7 5 5z"/>
  <path fill="#d58a40" d="M0 1h32v3H0z"/>
  <path fill="#ffcf72" d="M16 9l3 9 6-5-2 7 4-1-5 6 2 2-7-1v6h-2v-6l-7 1 2-2-5-6 5 1-2-7 5 5z"/>
  <path fill="#fff5c1" d="M1 1h30v1H1zM16 9v15l-3-6zm-7 6 6 9-5-4zm9 8 4-3 1-4z"/>
  <path fill="#9d552d" d="M3 0h1v4H3zm25 0h1v4h-1z"/>`);

export const scrollCap = pixel(10, 30, `
  <path fill="#1c1420" d="M2 0h6v2h1v7h1v12H9v7H8v2H2v-2H1v-7H0V9h1V2h1z"/>
  <path fill="#7f4236" d="M2 3h6v23H2z"/><path fill="#c64b38" d="M3 3h3v22H3z"/>
  <path fill="#e7ae53" d="M2 2h6v4H2zm0 22h6v3H2zM1 10h8v10H1zM3 1h4v27H3z"/>
  <path fill="#913e31" d="M2 6h6v3H2zm0 15h6v3H2zM2 15l3-4 3 4-3 4z"/>
  <path fill="#fff3a5" d="M2 2h5v1H2zM2 10h5v1H2zM2 24h5v1H2zM4 13h2v3H4z"/>
  <path fill="#ac6835" d="M7 3h1v3H7zM7 11h2v3H7zM7 16h2v4H7zM7 25h1v2H7z"/>`);

const materials: Record<string, string> = {
  金币: `<path fill="#74302a" d="M2 6h2V4h3V3h8v1h2v2h1v9h-2v2H4v-1H2z"/>
    <path fill="#c26a21" d="M3 7h14v8H3zM5 5h11v11H5z"/>
    <path fill="#ffb129" d="M3 6h2V4h2V3h7v1h2v2h1v3h-2v1H6V9H3zM3 12h2v1h10v-1h2v2h-2v1H5v-1H3z"/>
    <path fill="#ffdf58" d="M4 6h2V5h10v3H4zM6 4h8v5H6zM6 11h8v1H6z"/>
    <path fill="#b75c22" d="M8 5h5v3H8z"/><path fill="#fffab0" d="M5 4h5v1H5zM4 5h2v3H4zM6 9h4v1H6zM6 13h3v1H6z"/>`,
  粮食: `<path fill="#7a4327" d="M3 16 16 3v3L5 18H3zM6 14H2V8h4zm4-5H6V4h4zm0 2h6v3h-6z"/>
    <path fill="#afcf5b" d="M2 16h4l5-2 5 1-5 2H2zM4 14 1 8l4 3z"/>
    <path fill="#faad3b" d="M12 3h5v4h-5zM7 4h3v6H7zm4 5h6v3h-6zM4 8h3v6H4zm3 5h6v2H7z"/>
    <path fill="#ffe785" d="M13 2h4v2h-2v2h-3V4h1zM7 3h2v4H7zM4 7h2v4H4zm8 1h5v2h-5zm-4 4h5v1H8z"/>
    <path fill="#fffcc9" d="M15 2h2v1h-2zM7 3h1v2H7zM14 8h2v1h-2z"/>`,
  木材: `<path fill="#552628" d="M1 9h3V5h3V4h5V2h5v1h1v6h-2v6h-3v2H2v-1H1z"/>
    <path fill="#ad5732" d="M2 10h3V6h4V5h3v5h3v4H9v2H2zM10 4h6v4h-6z"/>
    <path fill="#ffb05b" d="M5 6h5v2H5zM2 10h6v2H2zM11 3h5v2h-5zM13 5h4v3h-4zm-3 6h5v3h-5zM6 12h4v4H6z"/>
    <path fill="#77342a" d="M2 14h3v1H2zM6 9h6v1H6zM7 13h2v2H7zm7-8h2v2h-2zM11 11h2v2h-2z"/>
    <path fill="#ffe19a" d="M6 11h3v1H6zm5-1h3v1h-3zm2-7h3v1h-3z"/>`,
  矿石: `<path fill="#332943" d="M1 11h2V6h3V4h5V2h3v4h3v3h2v7h-5v2H3v-2H1z"/>
    <path fill="#78718f" d="M2 11h2V6h5V5h3V3h2v4h2v3h2v5h-6v2H4v-2H2z"/>
    <path fill="#bccbdf" d="M2 11h2V7h2v2h2V6h2V5h2v5H8v2H6v2H2zM12 12h2V9h2v4h-4z"/>
    <path fill="#504660" d="M7 14h2v-2h4v3h-2v2H7zM14 6h2v3h-2zM4 8h2v2H4z"/>
    <path fill="#efffff" d="M4 6h2v2H4zM2 11h3v1H2zm6-5h3v1H8zm4-3h2v2h-2zM14 9h2v2h-2z"/>`,
  魔晶: `<path fill="#5948a1" d="M10 1 17 8 10 19 3 8z"/><path fill="#44ccec" d="M10 2 16 8 10 17 4 8z"/>
    <path fill="#626bea" d="M4 8h12l-6 9z"/><path fill="#86ffff" d="M4 8h4l2-6zM8 8h4l-2 9z"/>
    <path fill="#fff" d="M10 2 8 8h4zM16 2h1v4h-1zM15 3h3v1h-3zM2 13h1v3H2zm-1 1h3v1H1z"/>`,
};

export const resourceIcon = (name: string) => pixel(20, 20, materials[name] ?? '');

// 日轮内的远山、云海和鸟居随地图切换昼夜。山脚留一层反光的河面。
export const sundial = pixel(56, 56, `
  <path fill="#211526" d="M18 0h20v2h5v3h4v3h4v5h3v5h2v20h-2v5h-3v5h-4v3h-4v3h-5v2H18v-2h-5v-3H9v-3H5v-5H2v-5H0V18h2v-5h3V8h4V5h4V2h5z"/>
  <circle fill="#96603a" cx="28" cy="28" r="26"/>
  <path fill="#f9bf65" d="M2 28a26 26 0 0 1 52 0h-1v5H3v-5z"/>
  <circle fill="#372030" cx="28" cy="28" r="24"/>
  <circle fill="#e2a24e" cx="28" cy="28" r="22"/>
  <g class="dial-land">
    <circle fill="#935364" cx="28" cy="28" r="21"/>
    <path fill="#df7050" d="M19 9h18v2h4v2h3v3h2v3h2v5h1v7H7v-7h1v-5h2v-3h2v-3h3v-2h4z"/>
    <path fill="#ff9952" d="M12 17h32v2h2v3h2v14H8V22h2v-3h2z"/>
    <path fill="#ffcc6e" d="M8 25h40v10H8z"/>
    <circle class="day-sun" fill="#fff9bf" cx="32" cy="23" r="9"/>
    <path fill="#fff1a7" d="M16 14h10v1H16zm-6 5h8v1h5v1H10zm27 3h10v1H37zm-3 2h8v1h-8z"/>
    <path fill="#c0654a" d="M7 30h5v-2h5v-3h4v2h3v2h4v1h4v2h5v-3h4v-2h8v7H7z"/>
    <path fill="#793c46" d="M7 32h6v-2h6v2h6v2h6v1h4v-3h4v-1h4v-2h6v5h-2v4H9v-4H7z"/>
    <path fill="#fa9961" d="M10 36h31v2h-4v2h-4v4H19v-3h-6v-3h-3z"/>
    <path fill="#fff1a7" d="M27 36h9v1h-9zm-1 2h7v1h-7zm3 2h4v1h-4z"/>
  </g>
  <g class="night-sky" fill="#f4fbff">
    <path d="M34 11h-4v1h-3v2h-2v3h-1v5h2v2h2v2h6v-1h3v-2h2v-3h-2v1h-5v-1h-2v-2h-1v-3h2v-2h3z"/>
    <path d="M18 14h1v5h-1zm-2 2h5v1h-5zm22-2h1v1h-1zm3 3h1v3h-1zm-1 1h3v1h-3zM22 11h1v1h-1z"/>
  </g>
  <path fill="#2d1f35" d="M8 34h5v1h4v2h6v2h5v1h-5v1h-5v1h-5v-2h-2v-3H9zm39 0v4h-2v3h-2v2h-3v2h-4v2h-5v2H24v-1h-4v-2h-3v-2h-2v-2h12v1h6v-3h4v-2h4v-2h3v-2z"/>
  <path fill="#351d2c" d="M9 21h3v1h17v-1h3v2h-2v1h-2v1H12v-1h-2v-1H9zM11 27h19v2H11zm3-2h3v12h-3zm10 0h3v14h-3zm-4 0h1v3h-1z"/>
  <path fill="#bd4636" d="M14 25h1v2h-1zm0 4h1v6h-1zm10 0h1v8h-1zM12 27h16v1H12z"/>
  <path fill="#fff1a7" d="M19 2h18v1H19zM10 8h3v2h-3zM2 26h2v4H2zm50 0h2v4h-2zM25 52h6v1h-6z"/>
  <path fill="#e7a751" d="M28 48l4 4-4 4-4-4z"/><path fill="#ac3235" d="M28 50l2 2-2 2-2-2z"/>`);

export const instructionIcons = {
  march: pixel(16, 16, '<path fill="currentColor" d="M2 1h2v13h2v1H1v-1h1zM5 2h10l-3 4 3 3H5z"/>'),
  troop: pixel(16, 16, '<path fill="currentColor" d="M2 3h4V1h4v2h4v7l-6 5-6-5z"/><path fill="#43273a" d="M5 7h6v2H5zM7 5h2v6H7z"/>'),
  blocked: pixel(16, 16, '<path fill="currentColor" d="M2 4l2-2 4 4 4-4 2 2-4 4 4 4-2 2-4-4-4 4-2-2 4-4z"/>'),
};
