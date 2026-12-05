type Slide = { src: string; page: string; credit: string; title: string; detail: string; alt: string; crop: [number, number, number, number]; tone: "edges" | "light" };
type Glyph = { x: number; y: number; char: string; shade: number };

const host = document.querySelector<HTMLElement>("[data-ascii-slideshow]");

if (host) {
  const slides = JSON.parse(host.dataset.slides || "[]") as Slide[];
  const canvas = host.querySelector("canvas")!;
  const screen = host.querySelector<HTMLElement>(".kg-ascii-screen")!;
  const context = canvas.getContext("2d", { alpha: false });
  const loading = host.querySelector<HTMLElement>("[data-ascii-loading]")!;
  const title = host.querySelector<HTMLElement>("[data-ascii-title]")!;
  const detail = host.querySelector<HTMLElement>("[data-ascii-detail]")!;
  const credit = host.querySelector<HTMLAnchorElement>("[data-ascii-credit]")!;
  const count = host.querySelector<HTMLElement>("[data-ascii-count]")!;
  const toggle = host.querySelector<HTMLButtonElement>("[data-ascii-toggle]")!;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const images: Array<HTMLImageElement | null> = Array(slides.length).fill(null);
  let frames: Glyph[][] = [];
  let current = 0;
  let playing = !reduceMotion.matches;
  let timer = 0;
  let animation = 0;
  let visible = true;
  let fontSize = 12;
  let columns = 0;
  let rows = 0;
  let cellWidth = 0;
  let cellHeight = 0;
  const ramp = " .:-=+*#%@";

  const load = (slide: Slide, index: number) => new Promise<void>((resolve) => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => { images[index] = image; resolve(); };
    image.onerror = () => resolve();
    image.src = slide.src;
  });

  function makeFrame(image: HTMLImageElement | null, index: number): Glyph[] {
    const offscreen = document.createElement("canvas");
    offscreen.width = columns;
    offscreen.height = rows;
    const ctx = offscreen.getContext("2d", { willReadFrequently: true });
    if (!ctx) return [];
    if (image) {
      const [sx, sy, sw, sh] = slides[index].crop;
      const gridRatio = (sw / sh) * (cellHeight / cellWidth);
      const availableColumns = columns - 8;
      const availableRows = rows - 4;
      const width = Math.min(availableColumns, availableRows * gridRatio);
      const height = width / gridRatio;
      const drawX = (columns - width) / 2;
      const drawY = (rows - height) / 2;
      try {
        ctx.fillStyle = slides[index].tone === "light" ? "#000" : "#fff";
        ctx.fillRect(0, 0, columns, rows);
        ctx.drawImage(image, sx, sy, sw, sh, drawX, drawY, width, height);
        const pixels = ctx.getImageData(0, 0, columns, rows).data;
        const glyphs: Glyph[] = [];
        for (let y = 0; y < rows; y++) for (let x = 0; x < columns; x++) {
          const u = (x - drawX) / width;
          const v = (y - drawY) / height;
          if (u < 0 || u > 1 || v < 0 || v > 1) continue;
          if (index === 0) {
            const face = Math.hypot((u - .5) / .46, (v - .39) / .43) < 1;
            const shoulders = v > .68 && Math.abs(u - .5) < .43;
            if (!face && !shoulders) continue;
          }
          const offset = (y * columns + x) * 4;
          const light = (pixels[offset] * .2126 + pixels[offset + 1] * .7152 + pixels[offset + 2] * .0722) / 255;
          const shade = slides[index].tone === "light"
            ? Math.max(0, Math.min(1, (light - .18) * 1.25))
            : Math.max(0, Math.min(1, (.9 - light) * 1.35));
          const char = ramp[Math.min(ramp.length - 1, Math.floor(shade * ramp.length))];
          if (char !== " " && shade > .12) glyphs.push({ x, y, char, shade });
        }
        return glyphs;
      } catch { /* A remote image without canvas access uses the drawn ASCII fallback below. */ }
    }
    const glyphs: Glyph[] = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < columns; x++) {
      const nx = (x - columns / 2) / columns;
      const ny = (y - rows / 2) / rows;
      const shape = index === 1
        ? Math.abs(Math.hypot(nx * 1.4, ny) - .32) < .025 || (Math.abs(nx) < .025 && Math.abs(ny) < .34)
        : index === 2
          ? Math.abs(Math.hypot(nx, ny * 1.6) - .3) < .025 || (Math.abs(nx) < .1 && ny > .25)
          : Math.abs(Math.hypot(nx, ny) - .28) < .025 || (Math.abs(nx) < .18 && Math.abs(ny) < .08);
      if (shape) glyphs.push({ x, y, char: index === 1 ? "#" : "@", shade: .8 });
    }
    return glyphs;
  }

  function resize() {
    if (!context) return;
    const { width, height } = screen.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    fontSize = width < 500 ? 8 : 9;
    cellWidth = fontSize * .64;
    cellHeight = fontSize * 1.16;
    columns = Math.min(105, Math.floor(width / cellWidth));
    rows = Math.min(65, Math.floor(height / cellHeight));
    frames = images.map(makeFrame);
    render(frames[current]);
  }

  function render(glyphs: Glyph[]) {
    if (!context) return;
    const { width, height } = screen.getBoundingClientRect();
    context.fillStyle = "#e9e6dc";
    context.fillRect(0, 0, width, height);
    context.font = `${fontSize}px "DM Mono", monospace`;
    context.textBaseline = "top";
    const offsetX = (width - columns * cellWidth) / 2;
    const offsetY = (height - rows * cellHeight) / 2;
    for (const glyph of glyphs) {
      const value = Math.round(205 - glyph.shade * 180);
      context.fillStyle = `rgb(${value}, ${value}, ${Math.round(value * .93)})`;
      context.fillText(glyph.char, offsetX + glyph.x * cellWidth, offsetY + glyph.y * cellHeight);
    }
  }

  function updateCaption() {
    const slide = slides[current];
    title.textContent = slide.title;
    detail.textContent = slide.detail;
    credit.textContent = `${slide.tone === "light" ? "อ้างอิง" : "ภาพ"}: ${slide.credit} ↗`;
    credit.href = slide.page;
    count.textContent = `${String(current + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")}`;
    canvas.setAttribute("aria-label", slide.alt);
  }

  function schedule() {
    window.clearTimeout(timer);
    if (playing && visible && !document.hidden) timer = window.setTimeout(() => change(1), 5600);
  }

  function change(direction: number) {
    if (!context || !frames.length) return;
    cancelAnimationFrame(animation);
    const from = frames[current];
    current = (current + direction + slides.length) % slides.length;
    const to = frames[current];
    updateCaption();
    if (reduceMotion.matches) { render(to); schedule(); return; }
    const started = performance.now();
    const duration = 1500;
    const step = (now: number) => {
      const progress = Math.min(1, (now - started) / duration);
      const eased = progress * progress * (3 - 2 * progress);
      const moving: Glyph[] = [];
      const amount = Math.max(from.length, to.length);
      for (let i = 0; i < amount; i++) {
        const a = from[i % from.length];
        const b = to[(i * 37) % to.length];
        if (!a || !b) continue;
        moving.push({
          x: a.x + (b.x - a.x) * eased,
          y: a.y + (b.y - a.y) * eased,
          char: progress < .5 ? a.char : b.char,
          shade: a.shade + (b.shade - a.shade) * eased,
        });
      }
      render(moving);
      if (progress < 1 && visible && !document.hidden) animation = requestAnimationFrame(step);
      else { render(to); schedule(); }
    };
    animation = requestAnimationFrame(step);
  }

  host.querySelector("[data-ascii-prev]")?.addEventListener("click", () => change(-1));
  host.querySelector("[data-ascii-next]")?.addEventListener("click", () => change(1));
  toggle.addEventListener("click", () => {
    playing = !playing;
    toggle.textContent = playing ? "Ⅱ" : "▶";
    toggle.setAttribute("aria-label", playing ? "หยุดสไลด์โชว์" : "เล่นสไลด์โชว์");
    schedule();
  });
  document.addEventListener("visibilitychange", schedule);
  reduceMotion.addEventListener("change", () => { if (reduceMotion.matches) { playing = false; toggle.textContent = "▶"; toggle.setAttribute("aria-label", "เล่นสไลด์โชว์"); } schedule(); });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }).observe(host);
  new ResizeObserver(resize).observe(screen);
  Promise.all(slides.map(load)).then(() => { resize(); loading.hidden = true; schedule(); });
}
