export function useCodeBackground(canvas: Ref<HTMLCanvasElement | null>) {
  const colorMode = useColorMode();
  let codeBackground: CodeBackgroundVisual | undefined;

  onMounted(() => {
    if (!canvas.value) {
      throw new Error("Canvas element is required");
    }
    codeBackground = new CodeBackgroundVisual(canvas.value);
    codeBackground.start();
  });

  // The text color differs between light and dark mode:
  watch(
    () => colorMode.value,
    () => codeBackground?.repaint(),
    { flush: "post" },
  );

  onUnmounted(() => {
    codeBackground?.stop();
  });
}
