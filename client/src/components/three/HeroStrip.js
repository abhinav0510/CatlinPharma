"use client";

import { useEffect, useRef, useState } from 'react';
import Render from './Render';

const FRAMES = 40;
const frameUrl = (i) => `/3d/hero/${String(i).padStart(2, '0')}.webp`;

/* Each frame holds three grey pictures: fixed light (top left), its transparency (top right), light of the brand colour (bottom left). */
const VERTEX = 'attribute vec2 p; varying vec2 uv; void main() { uv = vec2(p.x + 1.0, 1.0 - p.y) / 2.0; gl_Position = vec4(p, 0.0, 1.0); }';
const FRAGMENT = `precision mediump float; varying vec2 uv; uniform sampler2D frame; uniform vec3 brand;
void main() {
  vec2 q = clamp(uv, 0.002, 0.998) * 0.5;
  float light = texture2D(frame, q).r, under = texture2D(frame, q + vec2(0.5, 0.0)).r, k = texture2D(frame, q + vec2(0.0, 0.5)).r;
  gl_FragColor = vec4(brand * k + vec3(light * under) * (1.0 - k), 1.0 - (1.0 - under) * (1.0 - k));
}`;

const painter = (canvas) => {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, 'p');
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'p'), 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [key, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
  // The browser turns any CSS colour, also color-mix(), into numbers
  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  probe.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--color-brand').trim() || '#2563eb';
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  gl.uniform3f(gl.getUniformLocation(program, 'brand'), r / 255, g / 255, b / 255);
  return (image) => {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
};

const LAYERS = [
  { name: 'Clear film', text: 'One formed cavity for every tablet', style: { top: '2%', right: '0%' } },
  { name: 'Tablet', text: 'One dose, with a break line', style: { top: '34%', left: '-2%' } },
  { name: 'Aluminium foil', text: 'Keeps light and moisture out', style: { bottom: '8%', right: '4%' } },
];

/** The opening picture: a strip taken apart. It closes while the visitor scrolls past `track`. Phones and slow connections keep the still picture. */
export default function HeroStrip({ track }) {
  const canvasRef = useRef(null);
  const labelsRef = useRef(null);
  const [live, setLive] = useState(false);

  useEffect(() => {
    if (!window.matchMedia('(min-width: 1024px) and (prefers-reduced-motion: no-preference)').matches || navigator.connection?.saveData) return undefined;
    const draw = painter(canvasRef.current);
    if (!draw) return undefined;
    const frames = [];
    let shown = -1, request = 0, active = true;
    const update = () => {
      request = 0;
      const box = track.current?.getBoundingClientRect();
      if (!box) return;
      const progress = Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - window.innerHeight)));
      const wanted = Math.round(progress * (FRAMES - 1));
      if (labelsRef.current) labelsRef.current.style.opacity = Math.max(0, 1 - progress * 5);
      if (wanted !== shown && frames[wanted]) { draw(frames[wanted]); shown = wanted; }
    };
    const onScroll = () => { request ||= requestAnimationFrame(update); };
    const load = async () => {
      const images = await Promise.all(Array.from({ length: FRAMES }, (_, i) => fetch(frameUrl(i)).then((r) => r.blob()).then(createImageBitmap)));
      if (!active) return;
      frames.push(...images);
      update();
      setLive(true);
      window.addEventListener('scroll', onScroll, { passive: true });
    };
    // After the page itself, so that the 1 MB of frames delays nothing
    const start = window.setTimeout(() => load().catch(() => {}), 400);
    return () => {
      active = false;
      clearTimeout(start);
      cancelAnimationFrame(request);
      window.removeEventListener('scroll', onScroll);
      frames.forEach((f) => f.close());
    };
  }, [track]);

  return (
    <div className="relative w-full aspect-square">
      <Render name="hero" priority alt="A medicine strip taken apart: clear film, ten tablets and aluminium foil" className={`absolute inset-0 ${live ? 'invisible' : ''}`} />
      <canvas ref={canvasRef} width={860} height={860} aria-hidden="true" className={`absolute inset-0 w-full h-full ${live ? '' : 'invisible'}`} />
      <dl ref={labelsRef} className="max-md:hidden absolute inset-0">
        {LAYERS.map((l) => (
          <div key={l.name} className="absolute max-w-52 border-l-2 border-ink pl-3" style={l.style}>
            <dt className="print text-base font-semibold text-ink leading-tight">{l.name}</dt>
            <dd className="print text-sm text-muted leading-snug">{l.text}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
