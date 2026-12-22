const fontSize = 14;
const fontFamily = 'ui-monospace, Menlo, Consolas, "DejaVu Sans Mono", monospace'; // no Cascadia Code: Chrome on Windows draws it bold on a canvas

// Brightness of the code, from 0 to 1:
const edgeBrightness = 0.14;
const middleBrightness = 0.0195;
const fillerBrightness = 0.55; // relative to the code around it

const fillerSymbols = "·····::://\\\\--==++**~~<>|";
const easterEggShare = 0.15;

/** Brightest in the corners, still visible along the sides, empty above and below the content. x and y go from -1 to 1. */
const fadeToMiddle = (x: number, y: number) =>
  (1 - Math.min(1, Math.hypot(1 - Math.abs(x), 0.1 * (1 - Math.abs(y))))) ** 9;

/** Fills the canvas with faint, static code. It is painted once, and again only when its size, resolution or color changes. */
export class CodeBackgroundVisual {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  easterEggs: string[];
  columns: number = 0;
  rows: number = 0;
  // Size of a character in device pixels:
  cellWidth: number = 1;
  cellHeight: number = 1;
  repaintLater: () => void;
  resizeObserver: ResizeObserver;
  listeners: AbortController;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d")!;
    // The places of the easter eggs never change, so a new order on each visit is what brings up different ones.
    this.easterEggs = easterEggs
      .map((text) => ({ text, sort: Math.random() }))
      .sort((a, b) => a.sort - b.sort)
      .map(({ text }) => text);
    // Only the first paint has to be immediate, a full repaint takes too long for every step of a resize:
    this.repaintLater = debounce(() => this.repaint(), 200, "codeBackgroundRepaint");
    this.resizeObserver = new ResizeObserver(() =>
      this.columns ? this.repaintLater() : this.repaint(),
    );
    this.listeners = new AbortController();
  }

  start() {
    this.resizeObserver.observe(this.canvas.parentElement!); // also reports the initial size
    this.watchPixelRatio();
    // The browser may drop canvas contents, for example after a graphics driver reset, and restores the canvas empty:
    this.canvas.addEventListener("contextrestored", () => this.repaint());
  }

  stop() {
    this.listeners.abort();
    this.resizeObserver.disconnect();
  }

  /** Moving the window to a screen with another pixel density doesn't always change its size. */
  watchPixelRatio() {
    const query = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    const update = () => {
      this.repaintLater();
      this.watchPixelRatio();
    };
    query.addEventListener("change", update, { once: true, signal: this.listeners.signal });
  }

  /** Paints everything anew, in the current size and text color. */
  repaint() {
    const { clientWidth, clientHeight } = this.canvas.parentElement!;
    if (!clientWidth || !clientHeight) return;

    // Setting the size also clears the canvas and resets its font:
    const pixelRatio = window.devicePixelRatio;
    this.canvas.width = Math.round(clientWidth * pixelRatio);
    this.canvas.height = Math.round(clientHeight * pixelRatio);
    this.canvas.style.width = `${this.canvas.width / pixelRatio}px`;
    this.canvas.style.height = `${this.canvas.height / pixelRatio}px`;

    const fontPixels = Math.round(fontSize * pixelRatio);
    this.context.font = `${fontPixels}px ${fontFamily}`;
    this.context.fillStyle = getComputedStyle(this.canvas).color;
    this.cellWidth = Math.max(1, Math.round(this.context.measureText("0").width));
    this.cellHeight = Math.round(fontPixels * 1.6);
    this.columns = Math.ceil(this.canvas.width / this.cellWidth);
    this.rows = Math.ceil(this.canvas.height / this.cellHeight);

    const baseline = Math.round(this.cellHeight / 2 + fontPixels * 0.34);
    for (let row = 0; row < this.rows; row++) {
      this.writeRow(row, row * this.cellHeight + baseline);
    }
  }

  writeRow(row: number, baseline: number) {
    const write = (text: string, start: number, relativeBrightness: number) => {
      for (let i = Math.max(0, -start); i < text.length && start + i < this.columns; i++) {
        const column = start + i;
        const x = (2 * column + 1) / this.columns - 1;
        const y = (2 * row + 1) / this.rows - 1;
        const brightness =
          middleBrightness + (edgeBrightness - middleBrightness) * fadeToMiddle(x, y);
        this.context.globalAlpha = brightness * relativeBrightness;
        this.context.fillText(text.charAt(i), column * this.cellWidth, baseline);
      }
    };

    let column = -Math.floor(seededRandom(row, 1) * 28); // rows start in the middle of something, so nothing lines up at the left edge
    for (let place = 0; column < this.columns; place++) {
      let text = getCodeSnippet(row, place);
      if (seededRandom(row, place, 2) < easterEggShare) {
        column = Math.max(0, column); // half an easter egg is none
        // These steps spread any number of easter eggs evenly (R2 sequence):
        const position = (row * 0.7549 + place * 0.5698) % 1;
        const easterEgg = this.easterEggs[Math.floor(position * this.easterEggs.length)]!;
        if (column + easterEgg.length <= this.columns) text = easterEgg;
      }
      write(text, column, 1);
      column += text.length + 1;

      const fillerLength = Math.round(2 + 21 * seededRandom(row, place, 4));
      const filler = Array.from({ length: fillerLength }, (_, i) =>
        fillerSymbols.charAt(Math.floor(seededRandom(row, place, 5 + i) * fillerSymbols.length)),
      ).join("");
      write(filler, column, fillerBrightness);
      column += fillerLength + 1;
    }
  }
}
