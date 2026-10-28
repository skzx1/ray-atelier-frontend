'use client';

import { useEffect, useRef, useState } from 'react';
import { FRAG, VERT } from './water-ripple-shaders';

export type WaterRippleImageProps = {
  src?: string;
  alt?: string;
  blueish?: number;
  scale?: number;
  illumination?: number;
  surfaceDistortion?: number;
  waterDistortion?: number;
  paused?: boolean;
  /** Keep automatic playback still for reduced-motion users unless they opt in. */
  respectReducedMotion?: boolean;
  onAnimationChange?: (animating: boolean) => void;
  interactive?: boolean;
  onInteract?: () => void;
  showStatus?: boolean;
  className?: string;
};

type RenderStatus = 'loading' | 'ready' | 'static' | 'error';
type Renderer = { sync: () => void; load: (src: string) => void };
const DEFAULT_IMAGE = '/theme/ocean-scene.svg';
const clamp = (value: number, min: number, max: number) => Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min;

function compileShader(gl: WebGLRenderingContext, source: string, type: number) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Cannot create shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    throw new Error('Cannot compile shader');
  }
  return shader;
}

function createProgram(gl: WebGLRenderingContext) {
  const shaders: WebGLShader[] = [];
  let program: WebGLProgram | null = null;
  try {
    shaders.push(compileShader(gl, VERT, gl.VERTEX_SHADER));
    shaders.push(compileShader(gl, FRAG, gl.FRAGMENT_SHADER));
    program = gl.createProgram();
    if (!program) throw new Error('Cannot create program');
    for (const shader of shaders) gl.attachShader(program, shader);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Cannot link program');
    return program;
  } catch (error) {
    if (program) gl.deleteProgram(program);
    throw error;
  } finally {
    for (const shader of shaders) gl.deleteShader(shader);
  }
}

/** A container-sized water surface; controls and image selection belong to the caller. */
export function WaterRippleImage({
  src = DEFAULT_IMAGE, alt = 'ภาพปลากระเบนผ่านผิวน้ำ', blueish = .4, scale = 7,
  illumination = .15, surfaceDistortion = .03, waterDistortion = .02,
  paused = false, respectReducedMotion = true, onAnimationChange,
  interactive = true, onInteract, showStatus = true, className = '',
}: WaterRippleImageProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<Renderer | null>(null);
  const paramsRef = useRef({ blueish, scale, illumination, surfaceDistortion, waterDistortion, paused, respectReducedMotion, interactive, onInteract });
  const sourceRef = useRef(src);
  const [status, setStatus] = useState<RenderStatus>('loading');
  const [animating, setAnimating] = useState(false);
  const [pauseReason, setPauseReason] = useState<'system' | 'website' | null>(null);
  const [contextRevision, setContextRevision] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrapper = wrapperRef.current;
    if (!canvas || !wrapper) return;
    let gl: WebGLRenderingContext | null;
    try { gl = canvas.getContext('webgl', { alpha: true, antialias: false }); }
    catch { gl = null; }
    if (!gl) { setStatus('static'); return; }
    const context = gl;
    let program: WebGLProgram;
    let buffer: WebGLBuffer | null = null;
    let texture: WebGLTexture | null = null;
    try {
      program = createProgram(context);
      context.useProgram(program);
      buffer = context.createBuffer();
      if (!buffer) throw new Error('Cannot create vertex buffer');
      context.bindBuffer(context.ARRAY_BUFFER, buffer);
      context.bufferData(context.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), context.STATIC_DRAW);
      const position = context.getAttribLocation(program, 'a_position');
      context.enableVertexAttribArray(position);
      context.vertexAttribPointer(position, 2, context.FLOAT, false, 0, 0);
    } catch {
      if (buffer) context.deleteBuffer(buffer);
      if (program!) context.deleteProgram(program);
      setStatus('static');
      return;
    }
    const uniform = (name: string) => context.getUniformLocation(program, name);
    const uniforms = Object.fromEntries(['u_time', 'u_ratio', 'u_img_ratio', 'u_blueish', 'u_scale', 'u_illumination', 'u_surface_distortion', 'u_water_distortion', 'u_image_texture', 'u_ripples[0]'].map(name => [name, uniform(name)]));
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let disposed = false, lost = false, ready = false, visible = true;
    let frame = 0, time = 0, lastTime = 0, request = 0;
    let pendingImage: HTMLImageElement | null = null;
    const ripples = Array.from({ length: 6 }, () => ({ x: 0, y: 0, born: 0, strength: 0 }));
    const rippleUniforms = new Float32Array(24);
    let nextRipple = 0, lastPointerTime = -Infinity, lastPointerX = -1, lastPointerY = -1;

    const shouldAnimate = () => ready && !disposed && !lost && visible && !document.hidden && !(reduced.matches && paramsRef.current.respectReducedMotion) && !paramsRef.current.paused && !document.documentElement.classList.contains('motion-paused');
    function draw() {
      if (!ready || disposed || lost) return;
      const p = paramsRef.current;
      context.useProgram(program);
      context.uniform1f(uniforms.u_blueish, clamp(p.blueish, 0, 1));
      context.uniform1f(uniforms.u_scale, clamp(p.scale, 1, 15));
      context.uniform1f(uniforms.u_illumination, clamp(p.illumination, 0, .5));
      context.uniform1f(uniforms.u_surface_distortion, clamp(p.surfaceDistortion, 0, .15));
      context.uniform1f(uniforms.u_water_distortion, clamp(p.waterDistortion, 0, .1));
      context.uniform1f(uniforms.u_time, time / 1000);
      for (let i = 0; i < ripples.length; i++) {
        const ripple = ripples[i], age = (time - ripple.born) / 1000;
        rippleUniforms.set([ripple.x, ripple.y, Math.min(age, 2.2), age < 2.2 ? ripple.strength : 0], i * 4);
      }
      context.uniform4fv(uniforms['u_ripples[0]'], rippleUniforms);
      context.drawArrays(context.TRIANGLE_STRIP, 0, 4);
    }
    function tick(now: number) {
      frame = 0;
      if (!shouldAnimate()) return;
      if (lastTime) time += Math.min(now - lastTime, 64);
      lastTime = now;
      draw();
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame); frame = 0; lastTime = 0;
      const active = shouldAnimate();
      setAnimating(active);
      setPauseReason(document.documentElement.classList.contains('motion-paused') ? 'website' : reduced.matches && paramsRef.current.respectReducedMotion ? 'system' : null);
      draw();
      if (active) frame = requestAnimationFrame(tick);
    }
    function resize() {
      if (disposed || lost) return;
      const size = wrapper!.getBoundingClientRect();
      // A pixel budget keeps the full-width landing interactive on integrated GPUs.
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1_500_000 / Math.max(1, size.width * size.height)), 4096 / Math.max(1, size.width, size.height));
      canvas!.width = Math.max(1, Math.min(4096, Math.round(size.width * dpr)));
      canvas!.height = Math.max(1, Math.min(4096, Math.round(size.height * dpr)));
      context.viewport(0, 0, canvas!.width, canvas!.height);
      context.uniform1f(uniforms.u_ratio, canvas!.width / canvas!.height);
      draw();
    }
    function load(source: string) {
      const token = ++request;
      ready = false; setStatus('loading'); sync();
      if (pendingImage) { pendingImage.onload = null; pendingImage.onerror = null; }
      const image = new Image(); pendingImage = image;
      image.crossOrigin = 'anonymous';
      image.onload = () => {
        if (disposed || lost || token !== request) return;
        const next = context.createTexture();
        if (!next) { setStatus('static'); return; }
        try {
          // Rasterize SVGs as well: some browsers accept them in texImage2D but
          // produce an empty texture when the SVG only declares a viewBox.
          const maxSize = Math.min(4096, context.getParameter(context.MAX_TEXTURE_SIZE) as number);
          const bitmap = document.createElement('canvas');
          const largestSide = Math.max(image.naturalWidth, image.naturalHeight);
          const vector = /\.svg(?:[?#]|$)|^data:image\/svg\+xml/i.test(source);
          const ratio = vector ? Math.min(maxSize, 2048) / largestSide : Math.min(1, maxSize / largestSide);
          bitmap.width = Math.max(1, Math.round(image.naturalWidth * ratio));
          bitmap.height = Math.max(1, Math.round(image.naturalHeight * ratio));
          const drawing = bitmap.getContext('2d');
          if (!drawing) throw new Error('Cannot prepare image');
          drawing.drawImage(image, 0, 0, bitmap.width, bitmap.height);
          context.activeTexture(context.TEXTURE0);
          context.bindTexture(context.TEXTURE_2D, next);
          context.texParameteri(context.TEXTURE_2D, context.TEXTURE_MIN_FILTER, context.LINEAR);
          context.texParameteri(context.TEXTURE_2D, context.TEXTURE_MAG_FILTER, context.LINEAR);
          context.texParameteri(context.TEXTURE_2D, context.TEXTURE_WRAP_S, context.CLAMP_TO_EDGE);
          context.texParameteri(context.TEXTURE_2D, context.TEXTURE_WRAP_T, context.CLAMP_TO_EDGE);
          context.texImage2D(context.TEXTURE_2D, 0, context.RGBA, context.RGBA, context.UNSIGNED_BYTE, bitmap);
          if (context.getError() !== context.NO_ERROR) throw new Error('Cannot upload texture');
          context.uniform1i(uniforms.u_image_texture, 0);
          context.uniform1f(uniforms.u_img_ratio, image.naturalWidth / image.naturalHeight);
          if (texture) context.deleteTexture(texture);
          texture = next; ready = true; resize(); setStatus('ready'); sync();
        } catch {
          context.deleteTexture(next); setStatus('error');
        }
      };
      image.onerror = () => { if (!disposed && token === request) setStatus('error'); };
      image.src = source;
    }
    function onLost(event: Event) {
      event.preventDefault(); lost = true; ready = false;
      cancelAnimationFrame(frame); frame = 0;
      setAnimating(false); setStatus('static');
    }
    function disturb(event: PointerEvent) {
      const p = paramsRef.current;
      if (!p.interactive || !ready || p.paused || document.documentElement.classList.contains('motion-paused')) return;
      const pressed = event.type === 'pointerdown';
      if (pressed) p.onInteract?.();
      if (!pressed && (event.pointerType !== 'mouse' || !shouldAnimate())) return;
      const bounds = wrapper!.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const x = clamp((event.clientX - bounds.left) / bounds.width, 0, 1);
      const y = clamp((event.clientY - bounds.top) / bounds.height, 0, 1);
      if (!pressed && (event.timeStamp - lastPointerTime < 65 || Math.hypot(x - lastPointerX, y - lastPointerY) < .012)) return;
      ripples[nextRipple] = { x, y, born: time, strength: pressed ? 1 : .45 };
      nextRipple = (nextRipple + 1) % ripples.length;
      lastPointerTime = event.timeStamp; lastPointerX = x; lastPointerY = y;
      draw();
    }
    const onRestored = () => setContextRevision(value => value + 1);
    const sizeObserver = new ResizeObserver(resize); sizeObserver.observe(wrapper);
    const visibility = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }); visibility.observe(wrapper);
    const preference = new MutationObserver(sync); preference.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', sync);
    window.addEventListener('resize', resize);
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', onRestored);
    wrapper.addEventListener('pointermove', disturb, { passive: true });
    wrapper.addEventListener('pointerdown', disturb, { passive: true });
    rendererRef.current = { sync, load };
    resize(); load(sourceRef.current);
    return () => {
      disposed = true; ++request;
      rendererRef.current = null;
      cancelAnimationFrame(frame);
      if (pendingImage) { pendingImage.onload = null; pendingImage.onerror = null; }
      sizeObserver.disconnect(); visibility.disconnect(); preference.disconnect();
      document.removeEventListener('visibilitychange', sync);
      reduced.removeEventListener('change', sync); window.removeEventListener('resize', resize);
      canvas.removeEventListener('webglcontextlost', onLost); canvas.removeEventListener('webglcontextrestored', onRestored);
      wrapper.removeEventListener('pointermove', disturb); wrapper.removeEventListener('pointerdown', disturb);
      // Context loss already releases its resources; deleting the old handles
      // after restoration would leave INVALID_OPERATION errors in the new context.
      if (!lost) {
        if (texture) context.deleteTexture(texture);
        context.deleteBuffer(buffer); context.useProgram(null); context.deleteProgram(program);
      }
    };
  }, [contextRevision]);

  useEffect(() => {
    paramsRef.current = { blueish, scale, illumination, surfaceDistortion, waterDistortion, paused, respectReducedMotion, interactive, onInteract };
    rendererRef.current?.sync();
  }, [blueish, scale, illumination, surfaceDistortion, waterDistortion, paused, respectReducedMotion, interactive, onInteract]);
  useEffect(() => { onAnimationChange?.(animating); }, [animating, onAnimationChange]);
  useEffect(() => {
    if (sourceRef.current === src) return;
    sourceRef.current = src;
    rendererRef.current?.load(src);
  }, [src]);

  return <div ref={wrapperRef} className={`relative isolate h-full w-full overflow-hidden bg-[#101934] ${interactive ? 'cursor-crosshair touch-pan-y' : ''} ${className}`} data-renderer={status === 'ready' ? 'webgl' : status} data-animation={animating ? 'running' : 'paused'}>
    <div className="absolute inset-0" role="img" aria-label={alt}>
      <img src={status === 'error' ? DEFAULT_IMAGE : src} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />
      <canvas ref={canvasRef} aria-hidden="true" className={`absolute inset-0 block h-full w-full ${status === 'ready' ? 'opacity-100' : 'opacity-0'}`} />
    </div>
    <span className={showStatus ? 'absolute bottom-4 left-4 max-w-[calc(100%-2rem)] rounded-full bg-[#101934]/80 px-3 py-1.5 text-xs text-white' : 'sr-only'} role="status">
      {status === 'loading' ? 'กำลังเตรียมภาพ…' : status === 'error' ? 'อ่านภาพนี้ไม่ได้ กรุณาเลือกภาพอื่น' : status === 'static' ? 'อุปกรณ์นี้แสดงภาพนิ่ง' : animating ? 'ระลอกน้ำกำลังเคลื่อนไหว' : pauseReason === 'website' ? 'พักเอฟเฟกต์ทั้งเว็บไซต์อยู่' : pauseReason === 'system' ? 'เครื่องตั้งค่าให้ลดการเคลื่อนไหว · กดเล่นเอฟเฟกต์เพื่อเริ่ม' : 'หยุดภาพแล้ว'}
    </span>
  </div>;
}

export default WaterRippleImage;
