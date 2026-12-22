<script lang="ts" setup>
const canvas = useTemplateRef("canvas");
useCodeBackground(canvas);
</script>

<template>
  <!-- No z-index on purpose: the code lies above the dark layer of the page, but the blue glows with a negative z-index have to stay below that layer. -->
  <div
    class="code-background inset-x-0 top-0 pointer-events-none fixed h-lvh overflow-hidden print:hidden"
    aria-hidden="true"
  >
    <canvas ref="canvas" class="top-0 left-0 text-muted absolute"></canvas>
  </div>
</template>
