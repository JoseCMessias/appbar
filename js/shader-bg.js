/**
 * APPBAR // WebGL Procedural Silk & Brass Shader (1 Draw Call)
 * Gradientes orgânicos em tempo real com iluminação especular tipo Fresnel
 * e degradação graciosa para Canvas 2D caso WebGL não esteja disponível.
 */
(function (global) {
  "use strict";

  const VERT_SRC = `
    attribute vec2 a_pos;
    varying vec2 v_uv;
    void main() {
      v_uv = a_pos * 0.5 + 0.5;
      gl_Position = vec4(a_pos, 0.0, 1.0);
    }
  `;

  const FRAG_SRC = `
    precision mediump float;

    varying vec2 v_uv;

    uniform float u_time;
    uniform vec2 u_resolution;
    uniform vec2 u_pointer;
    uniform float u_pointerSpeed;
    uniform float u_scroll;
    uniform float u_noiseScale;
    uniform float u_distortion;
    uniform float u_fresnelPower;
    uniform float u_pointerInfluence;

    // Simplex 2D leve (2 oitavas para rodar a 60fps folgado inclusive em mobile)
    vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
    vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
    vec3 permute(vec3 x) { return mod289(((x * 34.0) + 1.0) * x); }

    float snoise(vec2 v) {
      const vec4 C = vec4(
        0.211324865405187,
        0.366025403784439,
       -0.577350269189626,
        0.024390243902439
      );
      vec2 i = floor(v + dot(v, C.yy));
      vec2 x0 = v - i + dot(i, C.xx);
      vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
      vec4 x12 = x0.xyxy + C.xxzz;
      x12.xy -= i1;
      i = mod289(i);
      vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
      vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
      m = m * m;
      m = m * m;
      vec3 x = 2.0 * fract(p * C.www) - 1.0;
      vec3 h = abs(x) - 0.5;
      vec3 ox = floor(x + 0.5);
      vec3 a0 = x - ox;
      m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
      vec3 g;
      g.x = a0.x * x0.x + h.x * x0.y;
      g.yz = a0.yz * x12.xz + h.yz * x12.yw;
      return 130.0 * dot(m, g);
    }

    float heightField(vec2 p) {
      vec2 pointerDelta = p - (u_pointer * 0.45);
      float pointerDist = length(pointerDelta);
      float ripple = exp(-pointerDist * 2.2) * (0.18 + u_pointerSpeed * 0.25) * u_pointerInfluence;

      float n1 = snoise(p * u_noiseScale + vec2(u_time * 0.65, -u_time * 0.42 + u_scroll));
      float n2 = snoise(p * (u_noiseScale * 1.85) - vec2(u_time * 0.35, u_time * 0.55) + n1 * u_distortion);
      return (n1 * 0.62 + n2 * 0.38) + ripple;
    }

    void main() {
      vec2 aspect = vec2(u_resolution.x / max(1.0, u_resolution.y), 1.0);
      vec2 uv = (v_uv - 0.5) * aspect;

      float h = heightField(uv);
      float eps = 0.02;
      float hx = heightField(uv + vec2(eps, 0.0));
      float hy = heightField(uv + vec2(0.0, eps));

      vec3 normal = normalize(vec3((h - hx) * 2.4, (h - hy) * 2.4, 1.0));
      vec3 viewDir = normalize(vec3(uv * 0.35 - u_pointer * 0.15, 1.0));

      float fresnel = pow(1.0 - clamp(dot(normal, viewDir), 0.0, 1.0), u_fresnelPower);
      float ridge = smoothstep(0.08, 0.68, h * 0.5 + 0.5);

      vec3 obsidian = vec3(0.043, 0.039, 0.035);
      vec3 charcoal = vec3(0.095, 0.084, 0.075);
      vec3 brass = vec3(0.788, 0.643, 0.420);
      vec3 champagne = vec3(0.920, 0.815, 0.630);

      vec3 col = mix(obsidian, charcoal, ridge);
      col += brass * fresnel * 0.26;
      col += champagne * pow(fresnel, 3.0) * 0.14;

      // Vinheta orgânica sutil
      float distCenter = length(v_uv - 0.5);
      col *= smoothstep(1.08, 0.25, distCenter);

      gl_FragColor = vec4(col, 1.0);
    }
  `;

  function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  class ShaderBackground {
    constructor(canvas, config, motionEngine) {
      this.canvas = canvas;
      this.cfg = config.shader;
      this.motion = motionEngine;

      this.gl = null;
      this.ctx2d = null;
      this.program = null;
      this.buffer = null;
      this.uniforms = {};
      this.width = 1;
      this.height = 1;
      this.isVisible = true;
      this.unsubscribe = null;
      this.observer = null;

      this._onResize = this.resize.bind(this);
    }

    init() {
      if (!this.canvas) return;

      const gl =
        this.canvas.getContext("webgl", {
          alpha: false,
          antialias: false,
          depth: false,
          stencil: false,
          powerPreference: "high-performance",
        }) || this.canvas.getContext("experimental-webgl");

      if (gl && this._setupWebGL(gl)) {
        this.gl = gl;
      } else {
        this.ctx2d = this.canvas.getContext("2d");
      }

      this.resize();
      global.addEventListener("resize", this._onResize, { passive: true });

      if ("IntersectionObserver" in global) {
        this.observer = new IntersectionObserver(
          (entries) => {
            this.isVisible = entries[0] ? entries[0].isIntersecting : true;
          },
          { threshold: 0.01 }
        );
        this.observer.observe(this.canvas);
      }

      this.unsubscribe = this.motion.subscribe((state) => this.render(state));
    }

    _setupWebGL(gl) {
      const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
      if (!vs || !fs) return false;

      const program = gl.createProgram();
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);

      gl.deleteShader(vs);
      gl.deleteShader(fs);

      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        gl.deleteProgram(program);
        return false;
      }

      const vertices = new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]);
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

      const posLoc = gl.getAttribLocation(program, "a_pos");
      gl.enableVertexAttribArray(posLoc);
      gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

      this.program = program;
      this.buffer = buffer;
      this.uniforms = {
        time: gl.getUniformLocation(program, "u_time"),
        resolution: gl.getUniformLocation(program, "u_resolution"),
        pointer: gl.getUniformLocation(program, "u_pointer"),
        pointerSpeed: gl.getUniformLocation(program, "u_pointerSpeed"),
        scroll: gl.getUniformLocation(program, "u_scroll"),
        noiseScale: gl.getUniformLocation(program, "u_noiseScale"),
        distortion: gl.getUniformLocation(program, "u_distortion"),
        fresnelPower: gl.getUniformLocation(program, "u_fresnelPower"),
        pointerInfluence: gl.getUniformLocation(program, "u_pointerInfluence"),
      };

      return true;
    }

    resize() {
      if (!this.canvas) return;
      const isMobile = global.innerWidth <= 768;
      const cap = isMobile ? this.cfg.mobileDprCap : this.cfg.maxDpr;
      const dpr = Math.min(global.devicePixelRatio || 1, cap);

      const w = Math.max(1, Math.floor(global.innerWidth * dpr));
      const h = Math.max(1, Math.floor(global.innerHeight * dpr));

      if (this.canvas.width !== w || this.canvas.height !== h) {
        this.canvas.width = w;
        this.canvas.height = h;
      }
      this.width = w;
      this.height = h;

      if (this.gl) {
        this.gl.viewport(0, 0, w, h);
      }
    }

    render(state) {
      if (!this.isVisible) return;

      if (this.gl && this.program) {
        const gl = this.gl;
        gl.useProgram(this.program);
        gl.uniform1f(this.uniforms.time, state.elapsed * this.cfg.shaderSpeed);
        gl.uniform2f(this.uniforms.resolution, this.width, this.height);
        gl.uniform2f(this.uniforms.pointer, state.pointer.x, state.pointer.y);
        gl.uniform1f(this.uniforms.pointerSpeed, Math.min(1.5, state.pointer.speed));
        gl.uniform1f(
          this.uniforms.scroll,
          state.scroll.progress * 2.0 + state.scroll.vel * this.cfg.scrollInfluence * 0.05
        );
        gl.uniform1f(this.uniforms.noiseScale, this.cfg.noiseScale);
        gl.uniform1f(this.uniforms.distortion, this.cfg.distortionStrength);
        gl.uniform1f(this.uniforms.fresnelPower, this.cfg.fresnelPower);
        gl.uniform1f(this.uniforms.pointerInfluence, this.cfg.pointerInfluence);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      } else if (this.ctx2d) {
        // Fallback gracioso em Canvas 2D
        const ctx = this.ctx2d;
        const grad = ctx.createRadialGradient(
          this.width * (0.5 + state.pointer.x * 0.15),
          this.height * (0.35 - state.pointer.y * 0.15),
          20,
          this.width * 0.5,
          this.height * 0.5,
          Math.max(this.width, this.height) * 0.75
        );
        grad.addColorStop(0, "#241d15");
        grad.addColorStop(0.55, "#110f0d");
        grad.addColorStop(1, "#0b0a09");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, this.width, this.height);
      }
    }

    dispose() {
      if (this.unsubscribe) this.unsubscribe();
      if (this.observer) this.observer.disconnect();
      global.removeEventListener("resize", this._onResize);

      if (this.gl) {
        if (this.buffer) this.gl.deleteBuffer(this.buffer);
        if (this.program) this.gl.deleteProgram(this.program);
      }
    }
  }

  global.ShaderBackground = ShaderBackground;
})(window);
