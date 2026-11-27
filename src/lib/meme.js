import { AttachmentBuilder, EmbedBuilder } from 'discord.js';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { font } from './fonts.js';

/**
 * the image memes.
 *
 * every one of them is the same three moves — take an avatar, push its pixels
 * around, put a word on top — so the moves live here and each command is a
 * sentence. no asset files: the canvas is built at call time, which keeps the
 * repo free of binaries and the output the same on every host.
 */

export const SIZE = 512;

/** an avatar as a square canvas, already at output size. */
export async function avatar(user, size = SIZE) {
  const image = await loadImage(user.displayAvatarURL({ size: 512, extension: 'png' }));
  const canvas = createCanvas(size, size);
  const context = canvas.getContext('2d');

  context.imageSmoothingQuality = 'high';
  context.drawImage(image, 0, 0, size, size);

  return canvas;
}

const pixelsOf = (canvas) => canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);

const put = (canvas, image) => canvas.getContext('2d').putImageData(image, 0, 0);

/** pull the colour out. `amount` 1 is fully grey. */
export function shade(canvas, amount = 1) {
  const image = pixelsOf(canvas);
  const data = image.data;

  for (let i = 0; i < data.length; i += 4) {
    const grey = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;

    data[i] += (grey - data[i]) * amount;
    data[i + 1] += (grey - data[i + 1]) * amount;
    data[i + 2] += (grey - data[i + 2]) * amount;
  }

  put(canvas, image);
}

/** the old photograph look. */
export function sepia(canvas) {
  const image = pixelsOf(canvas);
  const data = image.data;

  for (let i = 0; i < data.length; i += 4) {
    const red = data[i];
    const green = data[i + 1];
    const blue = data[i + 2];

    data[i] = Math.min(255, red * 0.393 + green * 0.769 + blue * 0.189);
    data[i + 1] = Math.min(255, green * 0.686 + blue * 0.168);
    data[i + 2] = Math.min(255, red * 0.131 + green * 0.534 + blue * 0.272);
  }

  put(canvas, image);
}

/** wash a colour over the picture, keeping its shape. */
export function tint(canvas, [red, green, blue], amount = 0.55) {
  const context = canvas.getContext('2d');
  context.save();
  context.globalCompositeOperation = 'overlay';
  context.globalAlpha = amount;
  context.fillStyle = `rgb(${red}, ${green}, ${blue})`;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.restore();
}

/** mosaic. one block per `block` pixels. */
export function pixelate(canvas, block = 12) {
  const { width, height } = canvas;
  const small = createCanvas(Math.max(1, Math.round(width / block)), Math.max(1, Math.round(height / block)));
  small.getContext('2d').drawImage(canvas, 0, 0, small.width, small.height);

  const context = canvas.getContext('2d');
  context.imageSmoothingEnabled = false;
  context.clearRect(0, 0, width, height);
  context.drawImage(small, 0, 0, width, height);
  context.imageSmoothingEnabled = true;
}

/** a cheap blur: shrink with smoothing, blow it back up. */
export function soften(canvas, steps = 4) {
  const { width, height } = canvas;

  for (let step = 0; step < steps; step += 1) {
    const small = createCanvas(Math.max(2, Math.round(width / 4)), Math.max(2, Math.round(height / 4)));
    const smallContext = small.getContext('2d');
    smallContext.imageSmoothingQuality = 'high';
    smallContext.drawImage(canvas, 0, 0, small.width, small.height);

    const context = canvas.getContext('2d');
    context.imageSmoothingQuality = 'high';
    context.drawImage(small, 0, 0, width, height);
  }
}

/** a solid border, mostly to make a stamp look stamped. */
export function frame(canvas, colour = '#ffffff', width = 10) {
  const context = canvas.getContext('2d');
  context.strokeStyle = colour;
  context.lineWidth = width;
  context.strokeRect(width / 2, width / 2, canvas.width - width, canvas.height - width);
}

/**
 * one line of type. the stroke keeps a white word legible on a white avatar,
 * which happens more often than you would think.
 */
export function text(canvas, value, {
  x = canvas.width / 2,
  y = canvas.height / 2,
  size = 64,
  colour = '#ffffff',
  stroke = '#000000',
  weight = 'bold',
  align = 'center',
  baseline = 'middle',
  rotate = 0,
} = {}) {
  const context = canvas.getContext('2d');

  context.save();
  context.translate(x, y);
  if (rotate) context.rotate(rotate);

  context.font = font(size, weight === 'bold', weight === 'bold' ? null : weight);
  context.textAlign = align;
  context.textBaseline = baseline;
  context.lineJoin = 'round';

  if (stroke) {
    context.lineWidth = Math.max(2, size / 7);
    context.strokeStyle = stroke;
    context.strokeText(value, 0, 0);
  }

  context.fillStyle = colour;
  context.fillText(value, 0, 0);
  context.restore();
}

/** the png, wrapped the way discord wants it. */
export const attachment = (canvas, name) => new AttachmentBuilder(canvas.toBuffer('image/png'), { name });

/** the little card under the picture: who it is of, and nothing else. */
export const caption = (user) => new EmbedBuilder().setColor(0x2b2d31).setImage('attachment://image.png').setDescription(user.username);
