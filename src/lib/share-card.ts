/**
 * Renders a 1080x1350 share card to a PNG download, client side.
 *
 * The garden arrives as a live <svg> element, which is serialised and drawn
 * through an Image. That is why the caller must render it with literal
 * colours: an SVG loaded as an image has no access to the document's CSS
 * variables, so `var(--moss)` would come out transparent.
 */

const WIDTH = 1080;
const HEIGHT = 1350;

const PAPER = "#F6F1E7";
const INK = "#2B2A26";
const STONE = "#7A7365";
const MOSS = "#55663F";
const LINE = "#E4DCCB";

export type ShareCardInput = {
  svg: SVGSVGElement;
  title: string;
  habitNames: string[];
  /** Font stacks read off the live DOM so the card matches the app. */
  displayFont: string;
  bodyFont: string;
};

function svgToImage(svg: SVGSVGElement): Promise<HTMLImageElement> {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", "960");
  clone.setAttribute("height", "600");

  const markup = new XMLSerializer().serializeToString(clone);
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;

  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Could not draw the garden"));
    image.src = url;
  });
}

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export async function renderShareCard({
  svg,
  title,
  habitNames,
  displayFont,
  bodyFont,
}: ShareCardInput): Promise<Blob> {
  // Without this the first paint can fall back to a system face.
  if (document.fonts?.ready) await document.fonts.ready;

  const image = await svgToImage(svg);

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is unavailable");

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Garden, clipped into a rounded panel.
  ctx.save();
  roundedRect(ctx, 60, 150, 960, 600, 28);
  ctx.clip();
  ctx.drawImage(image, 60, 150, 960, 600);
  ctx.restore();

  ctx.strokeStyle = LINE;
  ctx.lineWidth = 2;
  roundedRect(ctx, 60, 150, 960, 600, 28);
  ctx.stroke();

  // Title
  ctx.fillStyle = INK;
  ctx.font = `600 64px ${displayFont}`;
  ctx.textBaseline = "alphabetic";
  ctx.fillText(title, 60, 110);

  // Habits
  ctx.font = `400 36px ${bodyFont}`;
  let y = 836;

  for (const name of habitNames.slice(0, 9)) {
    ctx.fillStyle = MOSS;
    ctx.beginPath();
    ctx.arc(78, y - 12, 7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = INK;
    ctx.fillText(truncate(ctx, name, 900), 108, y);
    y += 58;
  }

  // Footer
  ctx.fillStyle = STONE;
  ctx.font = `400 28px ${bodyFont}`;
  ctx.fillText("Steady", 60, HEIGHT - 60);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("Could not build the image")),
      "image/png",
    );
  });
}

function truncate(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;

  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) {
    cut = cut.slice(0, -1);
  }
  return `${cut}…`;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/** Reads the real font stacks off the page so the card matches the app. */
export function fontStacks(element: HTMLElement | null) {
  const fallbackBody = "system-ui, sans-serif";
  const fallbackDisplay = "Georgia, serif";

  if (!element) return { bodyFont: fallbackBody, displayFont: fallbackDisplay };

  const body = getComputedStyle(element).fontFamily || fallbackBody;
  const display =
    getComputedStyle(element).getPropertyValue("--font-display").trim() ||
    fallbackDisplay;

  return { bodyFont: body, displayFont: display || fallbackDisplay };
}
