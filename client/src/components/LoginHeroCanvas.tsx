import { useEffect, useRef } from 'react';

interface LoginHeroCanvasProps {
  className?: string;
  /** Vertical centre of the route, 0 = bottom, 1 = top, so it can avoid overlapping text. */
  routeBaseline?: number;
  onUnavailable?: () => void;
}

const VERTEX_SHADER = `
attribute vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}`;

// Topographic contour lines from value noise, plus a self-drawing glowing route.
const FRAGMENT_SHADER = `
precision mediump float;
uniform vec2 u_resolution;
uniform float u_time;
uniform float u_progress;
uniform float u_baseline;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

float terrain(vec2 p) {
  float v = 0.0;
  float amp = 0.55;
  for (int i = 0; i < 4; i++) {
    v += amp * noise(p);
    p *= 2.03;
    amp *= 0.5;
  }
  return v;
}

float routeY(float x) {
  return u_baseline + 0.07 * sin(x * 5.2 + 0.6) + 0.025 * sin(x * 13.0 + 1.3);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  float aspect = u_resolution.x / u_resolution.y;
  vec2 p = vec2(uv.x * aspect, uv.y) * 2.6 + vec2(u_time * 0.015, u_time * 0.008);

  float h = terrain(p) * 11.0;
  float band = fract(h);
  float edge = min(band, 1.0 - band);
  float line = 1.0 - smoothstep(0.0, 0.06, edge);
  bool major = mod(floor(h + 0.5), 4.0) < 0.5;

  vec3 color = major ? vec3(1.0, 0.93, 0.86) : vec3(1.0, 0.62, 0.38);
  float alpha = line * (major ? 0.22 : 0.12);

  // Distance to the route curve, corrected for its slope and the canvas aspect.
  float dy = routeY(uv.x) - uv.y;
  float slope = (routeY(uv.x + 0.002) - routeY(uv.x - 0.002)) / 0.004;
  float dist = abs(dy) / sqrt(1.0 + slope * slope / (aspect * aspect));
  float drawn = step(uv.x, u_progress);
  float pulse = u_progress >= 1.0 ? 0.85 + 0.15 * sin(u_time * 2.0) : 1.0;
  float core = (1.0 - smoothstep(0.0025, 0.006, dist)) * drawn;
  float glow = exp(-dist * 70.0) * 0.55 * drawn * pulse;
  float head = exp(-length(vec2((uv.x - u_progress) * aspect, dy)) * 60.0) * (u_progress < 1.0 ? 1.0 : 0.0);

  vec3 routeColor = mix(vec3(1.0, 0.72, 0.45), vec3(1.0), core);
  float routeAlpha = clamp(core + glow + head, 0.0, 1.0);

  vec3 outColor = mix(color, routeColor, routeAlpha);
  float outAlpha = clamp(alpha + routeAlpha, 0.0, 1.0);
  gl_FragColor = vec4(outColor * outAlpha, outAlpha);
}`;

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

const ROUTE_DRAW_MS = 3000;

export default function LoginHeroCanvas({ className, routeBaseline = 0.2, onUnavailable }: LoginHeroCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    // A fresh canvas per effect run, so a context lost in cleanup (e.g. StrictMode remount) is never reused.
    const canvas = document.createElement('canvas');
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    host.appendChild(canvas);
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true });
    const vs = gl && compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = gl && compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    const program = gl?.createProgram() ?? null;
    if (!gl || !vs || !fs || !program) {
      canvas.remove();
      onUnavailable?.();
      return;
    }
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      canvas.remove();
      onUnavailable?.();
      return;
    }
    gl.useProgram(program);

    // One triangle that covers the whole canvas.
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const uResolution = gl.getUniformLocation(program, 'u_resolution');
    const uTime = gl.getUniformLocation(program, 'u_time');
    const uProgress = gl.getUniformLocation(program, 'u_progress');
    gl.uniform1f(gl.getUniformLocation(program, 'u_baseline'), routeBaseline);

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    let startedAt = performance.now();
    let elapsedBeforePause = 0;

    function draw(elapsedMs: number) {
      if (!gl) return;
      const t = reduced ? ROUTE_DRAW_MS : elapsedMs;
      const linear = Math.min(t / ROUTE_DRAW_MS, 1);
      const eased = 1 - Math.pow(1 - linear, 3);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uResolution, canvas.width, canvas.height);
      gl.uniform1f(uTime, t / 1000);
      gl.uniform1f(uProgress, linear >= 1 ? 1 : eased);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    function loop(now: number) {
      draw(elapsedBeforePause + now - startedAt);
      frame = requestAnimationFrame(loop);
    }

    function start() {
      if (reduced) {
        draw(0);
        return;
      }
      startedAt = performance.now();
      frame = requestAnimationFrame(loop);
    }

    function stop() {
      if (frame) {
        cancelAnimationFrame(frame);
        elapsedBeforePause += performance.now() - startedAt;
        frame = 0;
      }
    }

    const resize = new ResizeObserver(() => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (reduced || !frame) draw(elapsedBeforePause);
    });
    resize.observe(canvas);

    function onVisibility() {
      if (document.hidden) stop();
      else if (!frame) start();
    }
    document.addEventListener('visibilitychange', onVisibility);
    start();

    return () => {
      stop();
      resize.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      canvas.remove();
    };
  }, [onUnavailable, routeBaseline]);

  return <div ref={hostRef} className={className} aria-hidden="true" />;
}
