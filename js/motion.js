/**
 * APPBAR // Motor Único de Movimento & Física Exponencial
 * Loop único de RAF independente de taxa de quadros (60Hz / 120Hz / 240Hz).
 */
(function (global) {
  "use strict";

  function expDamp(current, target, lambda, dt) {
    const factor = 1 - Math.exp(-lambda * dt);
    return current + (target - current) * factor;
  }

  class MotionEngine {
    constructor(config) {
      this.cfg = config.motion;
      this.subscribers = new Set();
      this.magneticItems = [];
      this.rectsDirty = true;

      this.prefersReduced =
        this.cfg.respectReducedMotion &&
        global.matchMedia &&
        global.matchMedia("(prefers-reduced-motion: reduce)").matches;

      this.isFinePointer =
        global.matchMedia && global.matchMedia("(pointer: fine)").matches;

      this.pointer = {
        rawX: global.innerWidth * 0.5,
        rawY: global.innerHeight * 0.5,
        targetX: 0,
        targetY: 0,
        x: 0,
        y: 0,
        velX: 0,
        velY: 0,
        speed: 0,
        active: false,
      };

      this.cursor = {
        x: -100,
        y: -100,
        el: document.getElementById("cursorFollower"),
      };

      this.scroll = {
        lastY: global.scrollY || 0,
        targetVel: 0,
        vel: 0,
        progress: 0,
      };

      this.rafId = null;
      this.lastTime = 0;
      this.elapsed = 0;
      this.isDisposed = false;

      this._onPointerMove = this._handlePointerMove.bind(this);
      this._onPointerLeave = this._handlePointerLeave.bind(this);
      this._onScroll = this._handleScroll.bind(this);
      this._onResize = this._markRectsDirty.bind(this);
      this._onVisibility = this._handleVisibility.bind(this);
      this._tick = this._loop.bind(this);

      this.revealObserver = null;
      this.resizeObserver = null;
    }

    init() {
      global.addEventListener("pointermove", this._onPointerMove, { passive: true });
      global.addEventListener("pointerleave", this._onPointerLeave, { passive: true });
      global.addEventListener("scroll", this._onScroll, { passive: true });
      global.addEventListener("resize", this._onResize, { passive: true });
      document.addEventListener("visibilitychange", this._onVisibility);

      if ("ResizeObserver" in global) {
        this.resizeObserver = new ResizeObserver(() => {
          this.rectsDirty = true;
        });
        this.resizeObserver.observe(document.body);
      }

      this.refreshMagneticTargets();
      this.observeReveals();

      if (!this.prefersReduced && !document.hidden) {
        this.start();
      } else {
        // Renderiza pelo menos um frame estático para estado inicial limpo
        this._notifySubscribers(0.016);
      }
    }

    subscribe(fn) {
      this.subscribers.add(fn);
      return () => this.subscribers.delete(fn);
    }

    refreshMagneticTargets() {
      const nodes = Array.from(document.querySelectorAll("[data-magnetic]"));
      this.magneticItems = nodes.map((el) => ({
        el,
        rect: null,
        tx: 0,
        ty: 0,
        curX: 0,
        curY: 0,
      }));
      this.rectsDirty = true;

      if (this.cursor.el && this.isFinePointer && !this.prefersReduced) {
        nodes.forEach((el) => {
          if (el.dataset.cursorBound) return;
          el.dataset.cursorBound = "1";
          el.addEventListener("mouseenter", () => {
            this.cursor.el.classList.add("is-hovering");
          });
          el.addEventListener("mouseleave", () => {
            this.cursor.el.classList.remove("is-hovering");
          });
        });
      }
    }

    observeReveals() {
      const items = document.querySelectorAll(".reveal-item:not(.is-revealed)");
      if (!items.length) return;

      if (this.prefersReduced || !("IntersectionObserver" in global)) {
        items.forEach((el) => el.classList.add("is-revealed"));
        return;
      }

      if (!this.revealObserver) {
        this.revealObserver = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                entry.target.classList.add("is-revealed");
                this.revealObserver.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.08 }
        );
      }

      items.forEach((el) => this.revealObserver.observe(el));
    }

    _markRectsDirty() {
      this.rectsDirty = true;
    }

    _updateRectsIfNeeded() {
      if (!this.rectsDirty) return;
      for (let i = 0; i < this.magneticItems.length; i += 1) {
        const item = this.magneticItems[i];
        item.rect = item.el.getBoundingClientRect();
      }
      this.rectsDirty = false;
    }

    _handlePointerMove(e) {
      const w = global.innerWidth || 1;
      const h = global.innerHeight || 1;
      const nx = (e.clientX / w) * 2 - 1;
      const ny = -((e.clientY / h) * 2 - 1);

      const dx = nx - this.pointer.targetX;
      const dy = ny - this.pointer.targetY;
      this.pointer.velX = Math.max(-1.5, Math.min(1.5, this.pointer.velX + dx * 2.5));
      this.pointer.velY = Math.max(-1.5, Math.min(1.5, this.pointer.velY + dy * 2.5));

      this.pointer.rawX = e.clientX;
      this.pointer.rawY = e.clientY;
      this.pointer.targetX = nx;
      this.pointer.targetY = ny;
      this.pointer.active = true;

      if (this.cursor.el && this.isFinePointer && !this.prefersReduced) {
        this.cursor.el.classList.add("is-visible");
      }
    }

    _handlePointerLeave() {
      this.pointer.active = false;
      this.pointer.targetX = 0;
      this.pointer.targetY = 0;
      if (this.cursor.el) {
        this.cursor.el.classList.remove("is-visible");
      }
    }

    _handleScroll() {
      this.rectsDirty = true;
      const currentY = global.scrollY || 0;
      const delta = currentY - this.scroll.lastY;
      this.scroll.lastY = currentY;
      this.scroll.targetVel = Math.max(-60, Math.min(60, delta));

      const docMax = Math.max(
        1,
        document.documentElement.scrollHeight - global.innerHeight
      );
      this.scroll.progress = Math.min(1, Math.max(0, currentY / docMax));
    }

    _handleVisibility() {
      if (document.hidden) {
        this.stop();
      } else if (!this.prefersReduced && !this.isDisposed) {
        this.lastTime = 0;
        this.start();
      }
    }

    start() {
      if (this.rafId !== null || this.isDisposed) return;
      this.lastTime = performance.now();
      this.rafId = global.requestAnimationFrame(this._tick);
    }

    stop() {
      if (this.rafId !== null) {
        global.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    _loop(now) {
      if (this.isDisposed) return;
      const rawDt = (now - (this.lastTime || now)) / 1000;
      this.lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), this.cfg.maxDeltaTime);
      this.elapsed += dt;

      // Amortecimento exponencial independente de FPS
      this.pointer.x = expDamp(
        this.pointer.x,
        this.pointer.targetX,
        this.cfg.dampingPointer,
        dt
      );
      this.pointer.y = expDamp(
        this.pointer.y,
        this.pointer.targetY,
        this.cfg.dampingPointer,
        dt
      );

      this.pointer.velX = expDamp(this.pointer.velX, 0, this.cfg.dampingVelocity, dt);
      this.pointer.velY = expDamp(this.pointer.velY, 0, this.cfg.dampingVelocity, dt);
      this.pointer.speed = Math.hypot(this.pointer.velX, this.pointer.velY);

      this.scroll.vel = expDamp(this.scroll.vel, 0, this.cfg.dampingScroll, dt);
      this.scroll.targetVel = 0;

      // Atualiza medidas somente quando marcado como sujo (evita layout thrashing)
      if (this.isFinePointer && this.pointer.active) {
        this._updateRectsIfNeeded();
      }

      this._updateMagneticButtons(dt);
      this._updateCursor(dt);
      this._notifySubscribers(dt);

      this.rafId = global.requestAnimationFrame(this._tick);
    }

    _updateMagneticButtons(dt) {
      if (!this.isFinePointer || this.prefersReduced) return;
      const maxPull = this.cfg.magneticPullPx;
      const px = this.pointer.rawX;
      const py = this.pointer.rawY;

      for (let i = 0; i < this.magneticItems.length; i += 1) {
        const item = this.magneticItems[i];
        const r = item.rect;
        let targetX = 0;
        let targetY = 0;

        if (this.pointer.active && r && r.width > 0 && r.height > 0) {
          const cx = r.left + r.width * 0.5;
          const cy = r.top + r.height * 0.5;
          const dx = px - cx;
          const dy = py - cy;
          const dist = Math.hypot(dx, dy);
          const radius = Math.max(r.width, r.height) * 0.85;

          if (dist < radius) {
            const strength = 1 - dist / radius;
            targetX = (dx / radius) * maxPull * strength;
            targetY = (dy / radius) * maxPull * strength;
          }
        }

        item.curX = expDamp(item.curX, targetX, this.cfg.dampingMagnetic, dt);
        item.curY = expDamp(item.curY, targetY, this.cfg.dampingMagnetic, dt);

        if (Math.abs(item.curX) > 0.04 || Math.abs(item.curY) > 0.04) {
          item.el.style.transform = `translate3d(${item.curX.toFixed(2)}px, ${item.curY.toFixed(2)}px, 0)`;
        } else if (item.el.style.transform) {
          item.el.style.transform = "";
        }
      }
    }

    _updateCursor(dt) {
      if (!this.cursor.el || !this.isFinePointer || this.prefersReduced) return;
      this.cursor.x = expDamp(
        this.cursor.x,
        this.pointer.rawX - 17,
        this.cfg.dampingCursor,
        dt
      );
      this.cursor.y = expDamp(
        this.cursor.y,
        this.pointer.rawY - 17,
        this.cfg.dampingCursor,
        dt
      );
      this.cursor.el.style.transform = `translate3d(${this.cursor.x.toFixed(1)}px, ${this.cursor.y.toFixed(1)}px, 0)`;
    }

    _notifySubscribers(dt) {
      const state = {
        dt,
        elapsed: this.elapsed,
        pointer: this.pointer,
        scroll: this.scroll,
        prefersReduced: this.prefersReduced,
      };
      this.subscribers.forEach((fn) => fn(state));
    }

    dispose() {
      this.isDisposed = true;
      this.stop();
      global.removeEventListener("pointermove", this._onPointerMove);
      global.removeEventListener("pointerleave", this._onPointerLeave);
      global.removeEventListener("scroll", this._onScroll);
      global.removeEventListener("resize", this._onResize);
      document.removeEventListener("visibilitychange", this._onVisibility);
      if (this.revealObserver) this.revealObserver.disconnect();
      if (this.resizeObserver) this.resizeObserver.disconnect();
      this.subscribers.clear();
    }
  }

  global.MotionEngine = MotionEngine;
})(window);
