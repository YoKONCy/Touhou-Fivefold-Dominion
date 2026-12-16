<script setup lang="ts">
const props = defineProps<{
  glyph: 'melee' | 'ranged' | 'aim' | 'spell' | 'guard' | 'wait' | 'potion' | 'finish' | 'online';
}>();

// 铜胎的暗部与釉色按指令分组，亮边统一朝左上。
const enamel = {
  melee: '#72353d', ranged: '#28545f', aim: '#844031', spell: '#893646',
  guard: '#304c74', wait: '#744d33', potion: '#286356', finish: '#315347', online: '#245858',
};
</script>

<template>
  <svg class="command-seal" viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true">
    <!-- 八角铜座、双层切边与四个铆钉 -->
    <path fill="#150f1c" d="M9 0h14v2h3v2h2v2h2v3h2v14h-2v3h-2v2h-2v2h-3v2H9v-2H6v-2H4v-2H2v-3H0V9h2V6h2V4h2V2h3z"/>
    <path fill="#80533c" d="M9 1h14v2h3v2h2v2h1v3h2v12h-2v3h-2v2h-2v2h-3v2H10v-2H7v-2H5v-2H3v-3H1V10h2V7h2V5h2V3h2z"/>
    <path fill="#d9a660" d="M9 1h14v2h3v2H8v3H5v16H3v-2H1V10h2V7h2V5h2V3h2zM25 25h2v2h-2v2h-4v-2h4z"/>
    <path fill="#ffdfa0" d="M10 1h9v1h-9zM5 5h3v1H6v2H5zM1 11h1v6H1zM13 30h6v1h-6z"/>
    <path fill="#271b28" d="M10 3h12v2h3v2h2v3h2v12h-2v3h-2v2h-3v2H10v-2H7v-2H5v-3H3V10h2V7h2V5h3z"/>
    <path :fill="enamel[props.glyph]" d="M10 4h12v2h3v2h1v3h2v10h-2v3h-2v2h-3v2H11v-2H8v-2H6v-3H4V11h2V8h2V6h2z"/>
    <path fill="#120f22" opacity=".38" d="M4 15h2v4h2v2h3v2h10v-1h3v-2h2v-4h2v5h-2v3h-2v2h-3v2H11v-2H8v-2H6v-3H4z"/>
    <path fill="#fff6c9" opacity=".23" d="M11 5h10v1H11zM9 7h5v1H9zM7 9h3v1H7zM6 11h1v3H6z"/>
    <path fill="#ffdc95" d="M15 2h2v2h-2zM2 15h2v2H2zM28 15h2v2h-2zM15 28h2v2h-2z"/>

    <g v-if="glyph === 'guard'">
      <path fill="#171832" d="M7 10h4V8h3V7h4v1h3v2h4v8h-2v3h-2v2h-2v2h-2v1h-2v-1h-2v-2h-2v-2H9v-3H7z"/>
      <path fill="#f0c377" d="M8 10h4V9h3V8h2v1h3v1h4v7h-2v3h-2v2h-2v2h-4v-2h-2v-2h-2v-3H8z"/>
      <path fill="#559cd6" d="M10 12h3v-1h2v-1h2v1h2v1h3v5h-2v2h-2v2h-4v-2h-2v-2h-2z"/>
      <path fill="#324780" d="M16 10h1v1h2v1h3v5h-2v2h-2v2h-2z"/>
      <path fill="#fff6cd" d="M8 10h4v1H9v4H8zM15 11h2v3h2v2h-2v3h-2v-3h-2v-2h2z"/>
    </g>
    <g v-else-if="glyph === 'wait'">
      <path fill="#2b1925" d="M9 7h14v4h-2v3h-2v4h2v3h2v5H9v-5h2v-3h2v-4h-2v-3H9z"/>
      <path fill="#b6e1e2" d="M12 10h8v3h-2v2h-1v2h1v2h2v3h-8v-3h2v-2h1v-2h-1v-2h-2z"/>
      <path fill="#805139" d="M14 12h5v1h-2v2h-2v-2h-1zM13 21h1v-1h1v-2h2v2h2v2h-6z"/>
      <path fill="#ffce66" d="M10 7h12v2H10zM10 22h12v2H10zM14 12h4v1h-4zM15 19h2v2h-2z"/>
      <path fill="#ffffd6" d="M10 7h8v1h-8zM10 22h6v1h-6zM12 10h1v3h-1zM16 16h1v1h-1z"/>
    </g>
    <g v-else-if="glyph === 'spell'">
      <path fill="#321728" d="M6 10h8v1h4v-1h8v13h-8v2h-4v-2H6z"/>
      <path fill="#fa9a58" d="M6 11h20v10h-8v2h-4v-2H6z"/>
      <path fill="#ffedc0" d="M8 9h5v1h2v1h2v-1h2V9h5v10h-6v1h-4v-1H8z"/>
      <path fill="#ba7255" d="M15 11h2v9h-2zM9 12h4v1H9zM9 15h3v1H9zM20 12h3v1h-3zM19 15h4v1h-4z"/>
      <path fill="#d34459" d="M18 17h3v7h-1v-1h-1v1h-1z"/>
      <path fill="#fffba8" d="M15 5h2v2h2v1h-2v2h-2V8h-2V7h2z"/>
    </g>
    <g v-else-if="glyph === 'potion'">
      <path fill="#162536" d="M12 7h8v6h2v2h2v7h-2v2H10v-2H8v-7h2v-2h2z"/>
      <path fill="#ccfff0" d="M14 10h4v4h3v2h1v5h-2v2h-8v-2h-2v-5h1v-2h3z"/>
      <path fill="#148376" d="M11 16h4v1h3v-1h3v5h-2v1h-6v-1h-2z"/>
      <path fill="#6ff4a3" d="M11 16h4v1h4v1h-4v2h-4z"/>
      <path fill="#ffca80" d="M13 7h6v3h-6zM12 11h8v1h-8z"/>
      <path fill="#fff" d="M12 15h2v3h-2zM19 19h1v1h-1z"/>
    </g>
    <g v-else-if="glyph === 'ranged'">
      <path fill="none" stroke="#eedec7" d="M8 9 10 22 23 24"/>
      <path fill="none" stroke="#edb85b" stroke-width="2" d="M7 8h5l4 2 6 6 2 4v5"/>
      <path stroke="#fff1c6" stroke-width="2" d="M8 24 23 9"/>
      <path fill="#ceecff" d="M18 8h6v6h-2v-2h-2v-2h-2z"/>
      <path fill="#e47865" d="M8 20h2v2h2v2H8z"/>
    </g>
    <g v-else-if="glyph === 'melee'">
      <path fill="#90cbeb" d="M10 18 20 8l5-1-1 5-10 10z"/>
      <path fill="#fff" d="M10 18 20 8l5-1-13 13z"/>
      <path stroke="#b75537" stroke-width="3" d="M8 24l5-5"/>
      <path stroke="#ffe480" stroke-width="2" d="M8 15l9 9M7 22l3 3"/>
    </g>
    <g v-else-if="glyph === 'online'">
      <path fill="#172237" d="M9 8h6v8h-1v1h4v-1h-1V8h6v8h2v7H7v-7h2z"/>
      <path fill="#ffe4ac" d="M10 9h4v5h-4zM8 17h2v-2h4v2h1v5H8z"/>
      <path fill="#fa726a" d="M8 19h2v-2h2v2h3v3H8z"/>
      <path fill="#bcffff" d="M18 9h4v5h-4zM17 17h1v-2h4v2h2v5h-7z"/>
      <path fill="#60b9ef" d="M17 19h3v-2h2v2h2v3h-7z"/>
      <path fill="#fffeda" d="M15 6h2v2h-2zm-2 1h6v1h-6z"/>
    </g>
    <g v-else-if="glyph === 'aim'">
      <circle cx="16" cy="16" r="7" fill="none" stroke="#ffe29a" stroke-width="2"/>
      <path fill="#fff7db" d="M15 5h2v7h-2zM15 20h2v7h-2zM5 15h7v2H5zM20 15h7v2h-7zM15 15h2v2h-2z"/>
    </g>
    <path v-else fill="none" stroke="#d9ffb5" stroke-width="3" d="m8 16 6 6 10-12"/>
  </svg>
</template>
