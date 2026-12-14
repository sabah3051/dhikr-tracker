import { useEffect, useRef } from "react";

const VERTEX_SHADER = `
  attribute vec2 a_position;
  varying vec2 v_uv;
  void main() {
    v_uv = a_position * 0.5 + 0.5;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;
  varying vec2 v_uv;
  uniform float u_time;
  uniform vec2 u_resolution;

  // Smooth 2D value noise
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.52;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.02 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 aspect = vec2(u_resolution.x / max(u_resolution.y, 1.0), 1.0);
    vec2 p = (v_uv - 0.5) * aspect * 2.1;

    float t = u_time * 0.16;

    // Two-stage domain warping for billowing plasma/swirl clouds like Pangram Pangram FSP
    vec2 q = vec2(
      fbm(p + vec2(t * 0.7, -t * 0.4)),
      fbm(p + vec2(-t * 0.5, t * 0.6) + vec2(5.2, 1.3))
    );

    vec2 r = vec2(
      fbm(p + 2.6 * q + vec2(1.7, 9.2) + vec2(t * 0.45, t * 0.3)),
      fbm(p + 2.6 * q + vec2(8.3, 2.8) + vec2(-t * 0.35, t * 0.5))
    );

    float f = fbm(p + 2.2 * r);

    // Lighter, airier Periwinkle Aura blue palette: luminous cobalt, airy periwinkle, pastel lilac, bright sky, and soft ice glow
    vec3 deepCobalt    = vec3(0.145, 0.245, 0.720); // #253FB8
    vec3 electricBlue  = vec3(0.245, 0.430, 0.975); // #3F6EF9
    vec3 periwinkle    = vec3(0.510, 0.565, 0.995); // #8290FE
    vec3 softLilac     = vec3(0.740, 0.755, 1.000); // #BDC1FF
    vec3 vividSky      = vec3(0.520, 0.855, 1.000); // #85DAFF
    vec3 iceGlow       = vec3(0.905, 0.970, 1.000); // #E7F7FF

    // Vertical & radial atmospheric gradient bias so light sky & periwinkle bloom generously
    float flow = clamp(f * 1.15 + (q.x - 0.5) * 0.40 + (1.0 - v_uv.y) * 0.14 + 0.08, 0.0, 1.0);

    vec3 col = mix(deepCobalt, electricBlue, smoothstep(0.05, 0.30, flow));
    col = mix(col, periwinkle, smoothstep(0.24, 0.50, flow));
    col = mix(col, vividSky, smoothstep(0.46, 0.74, flow));
    col = mix(col, iceGlow, smoothstep(0.70, 0.96, flow));

    // Soft lilac-periwinkle aura ribbons from the secondary warp layer
    float aura = smoothstep(0.35, 0.82, r.y * 0.95);
    col = mix(col, softLilac, aura * 0.34);

    // Luminous billowing crest highlights
    float crest = smoothstep(0.52, 0.90, length(r) * 0.78);
    col = mix(col, iceGlow, crest * 0.40);

    // Gentle cobalt contour veins for swirl depth without darkening the scene
    float vein = smoothstep(0.45, 0.75, abs(q.x - q.y) * 1.65);
    col = mix(col, deepCobalt, vein * 0.16);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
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

export function BluePlasmaBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      powerPreference: "low-power",
    });
    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const posLoc = gl.getAttribLocation(program, "a_position");
    const timeLoc = gl.getUniformLocation(program, "u_time");
    const resLoc = gl.getUniformLocation(program, "u_resolution");

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const resize = () => {
      // Render at half-res DPR for ultra-smooth soft plasma gradient + 60fps efficiency
      const scale = Math.min(window.devicePixelRatio || 1, 1.25) * 0.65;
      const w = Math.max(1, Math.floor(window.innerWidth * scale));
      const h = Math.max(1, Math.floor(window.innerHeight * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    };

    resize();
    window.addEventListener("resize", resize);

    let rafId = 0;
    const start = performance.now();

    const render = (now: number) => {
      const elapsed = reducedMotion ? 12.0 : (now - start) / 1000 + 8.0;
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1f(timeLoc, elapsed);
      gl.uniform2f(resLoc, canvas.width, canvas.height);
      gl.drawArrays(gl.TRIANGLES, 0, 6);

      if (!reducedMotion) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden blue-plasma-fallback"
      aria-hidden="true"
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
      />
    </div>
  );
}
