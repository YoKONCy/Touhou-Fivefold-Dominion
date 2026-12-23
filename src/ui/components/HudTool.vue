<script setup lang="ts">
const marks = {
  focus: 'M1 1h5v2H3v3H1zM10 1h5v5h-2V3h-3zM1 10h2v3h3v2H1zM13 10h2v5h-5v-2h3zM7 4h2v2h2v1h1v2h-1v1H9v2H7v-2H5V9H4V7h1V6h2z',
  play: 'M4 2h2v1h2v2h2v1h2v1h2v2h-2v1h-2v1H8v2H6v1H4z',
  pause: 'M3 2h4v12H3zM9 2h4v12H9z',
  swap: 'M1 4h9V1h1v1h1v1h1v1h2v2h-2v1h-1v1h-2V6H1zM15 12H6v3H5v-1H4v-1H3v-1H1v-2h2V9h1V8h2v2h9z',
  dice: 'M3 1h10v2h2v10h-2v2H3v-2H1V3h2zm1 3v2h2V4zm6 0v2h2V4zM7 7v2h2V7zm-3 3v2h2v-2zm6 0v2h2v-2z',
  home: 'M7 1h2v1h2v2h2v1h2v2H1V5h2V4h2V2h2zM3 8h10v6h-3v-4H6v4H3z',
  online: 'M3 2h3v4H3zM10 2h3v4h-3zM1 7h6v4H5v2H1zM9 7h6v6h-4v-2H9zM6 12h4v2H6z',
  next: 'M2 3h2v1h2v2h2v1h2v2H8v1H6v2H4v1H2zM11 3h2v10h-2z',
  sound: 'M1 6h3V5h2V3h2v10H6v-2H4v-1H1zM10 6h1v4h-1zM12 4h1v2h1v4h-1v2h-1z',
  mute: 'M1 6h3V5h2V3h2v10H6v-2H4v-1H1zM10 5h1v1h1v1h1V6h1V5h1v2h-1v2h1v2h-1v-1h-1V9h-1v1h-1v1h-1V9h1V7h-1z',
  settings: 'M6 1h4v2h2V2h1v1h1v1h-1v2h2v4h-2v2h1v1h-1v1h-1v-1h-2v2H6v-2H4v1H3v-1H2v-1h1v-2H1V6h2V4H2V3h1V2h1v1h2zM6 6v4h4V6z',
  surrender: 'M2 2h2v13H2zM5 3h5v1h4v6h-4V9H5z',
  restart: 'M2 2h2v2h2V3h5v1h2v2h1v5h-2v2h-2v1H5v-2h5v-1h2V6h-2V5H6v1h2v2H2z',
};
defineProps<{ name: keyof typeof marks }>();
</script>

<template>
  <svg width="16" height="16" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">
    <path :d="marks[name]" fill="currentColor" fill-rule="evenodd" />
  </svg>
</template>
