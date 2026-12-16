<template>
  <!-- 页头和右栏共用的小景，按容器高度等比绘制。 -->
  <svg aria-hidden="true" class="horizon" width="158" height="48" viewBox="0 0 158 48" shape-rendering="crispEdges">
    <circle cx="115" cy="21" r="14" fill="currentColor" opacity=".16" />
    <circle cx="115" cy="21" r="10" fill="currentColor" />
    <path d="M73 18h9v-2h12v1h10v2H73zm32 6h18v-2h10v2h7v1h-35zM26 30h30v-2h21v3H26z" fill="currentColor" opacity=".55" />
    <path d="M15 45h27v-5h7v-2h4v-3h7v-1h6v-3h5v-2h4v-3h4v-3h3v-2h3v-3h4v-3h6v3h3v3h3v3h4v2h4v3h5v2h9v-3h4v-3h5v-3h9v3h9v2h8v21H15Z" fill="#62485d" />
    <path d="M78 25h3v-3h4v-3h3v-3h6v3h3v3h3v3h4v2h-6v-2h-4v-3h-2v6h-2v-3h-2v-3h-3v2h-3v2h-4z" fill="#efd3ba" />
    <path d="M0 48h158V33h-12v-4h-14v2h-7v3h-6v2h-6v3h-12v-2h-9v-2H81v-3H68v2H56v3h-8v3H37v2H20v3H0Z" fill="#362d45" />
    <path d="M38 42h29v-1h4v-3h15v1h11v2H80v2H38z" fill="currentColor" opacity=".27" />
    <path d="M109 46h49V32h-12v2h-9v4h-12v3h-9v2h-7zM116 28h3v12h-3zm17 0h3v12h-3zM112 30h28v2h-28zM110 24h4v1h24v-1h4v2h-2v2h-28v-2h-2z" fill="#231d30" />
    <path d="M114 28h24v1h-24zm11 1h2v4h-2z" fill="#ed8059" />
    <path d="M158 0h-8v3h-6v2h-10v2h-4v2h-6v2h9V9h6v3h4V9h8V7h7z" fill="#412538" />
    <path d="M125 7h4v2h2v3h-5v-1h-3V8h2zm11-5h8v4h-3v2h-6V4h1zm9 8h6v3h-5v2h-3v-4h2zm10-6h3v6h-5V6h2zM101 4h4v2h-4zm23 11h3v2h-3z" fill="#f19891" />
    <path d="M123 8h4v2h-4zm12-4h5v2h-5zm9 7h3v2h-3zm-36 1h2v2h-2zM96 9h3v2h-3z" fill="#ffdfc2" />
  </svg>
</template>

<style scoped>
.horizon {
  position: absolute;
  right: 0;
  bottom: 0;
  width: auto;
  height: 100%;
  max-height: 82px;
  color: #ffdc91;
  pointer-events: none;
}
</style>
