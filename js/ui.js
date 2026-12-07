/**
 * APPBAR // Camada de Interface & Renderização Modular
 * Renderiza Explorar, Calendário Semana/Mês, Assinaturas, Produtos, Perfil Gmail e Painel Barbeiro.
 */
(function (global) {
  "use strict";

  const MONTH_NAMES = [
    "Janeiro",
    "Fevereiro",
    "Março",
    "Abril",
    "Maio",
    "Junho",
    "Julho",
    "Agosto",
    "Setembro",
    "Outubro",
    "Novembro",
    "Dezembro",
  ];
  const WEEKDAY_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatBRL(value) {
    return Number(value || 0).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  }

  function formatDateBR(dateISO) {
    if (!dateISO) return "";
    const [y, m, d] = dateISO.split("-");
    return `${d}/${m}/${y}`;
  }

  function parseISODate(dateISO) {
    const [y, m, d] = dateISO.split("-").map(Number);
    return new Date(y, m - 1, d);
  }

  function getMondayOfWeek(date) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const day = d.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    d.setDate(d.getDate() + diff);
    return d;
  }

  function googleIconSvg() {
    return `<svg class="google-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.24 1.26-.96 2.33-2.04 3.04l3.3 2.56c1.92-1.77 3.04-4.38 3.04-7.48 0-.72-.06-1.41-.19-2.02H12z"/>
      <path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.62-2.44l-3.3-2.56c-.92.62-2.09.99-3.32.99-2.55 0-4.71-1.72-5.48-4.04H3.11v2.64A9.99 9.99 0 0 0 12 22z"/>
      <path fill="#4A90E2" d="M6.52 13.95A5.98 5.98 0 0 1 6.2 12c0-.68.12-1.34.32-1.95V7.41H3.11A9.99 9.99 0 0 0 2 12c0 1.61.39 3.13 1.11 4.59l3.41-2.64z"/>
      <path fill="#FBBC05" d="M12 6.01c1.47 0 2.79.51 3.83 1.5l2.87-2.87C16.95 2.99 14.7 2 12 2A9.99 9.99 0 0 0 3.11 7.41l3.41 2.64C7.29 7.73 9.45 6.01 12 6.01z"/>
    </svg>`;
  }

  class AppUI {
    constructor(store, motionEngine) {
      this.store = store;
      this.motion = motionEngine;

      const today = new Date();
      let initialDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      if (global.APP_CONFIG.studio.closedWeekdays.includes(initialDate.getDay())) {
        initialDate = global.AppDateUtils.addDays(initialDate, 1);
      }

      this.viewState = {
        activeView: "explorar",
        exploreCategory: "Todos",
        calendarMode: "week", // 'week' | 'month'
        selectedBarberId: store.state.barbers[0].id,
        selectedServiceId: store.state.services[0].id,
        selectedDateISO: global.AppDateUtils.toISODate(initialDate),
        selectedTime: null,
        weekAnchorDate: getMondayOfWeek(initialDate),
        monthCursor: new Date(initialDate.getFullYear(), initialDate.getMonth(), 1),
        profileTab: "appointments", // 'appointments' | 'plan' | 'products'
        barberTab: "services", // 'services' | 'subscriptions' | 'profile' | 'schedule'
        barberScheduleDateISO: global.AppDateUtils.toISODate(initialDate),
        pendingActionAfterAuth: null,
      };
    }

    toast(message) {
      const stack = document.getElementById("toastStack");
      if (!stack) return;
      const el = document.createElement("div");
      el.className = "toast";
      el.textContent = message;
      stack.appendChild(el);
      global.setTimeout(() => {
        el.remove();
      }, 3600);
    }

    setActiveView(viewName) {
      this.viewState.activeView = viewName;
      document.querySelectorAll(".view-section").forEach((sec) => {
        sec.classList.toggle("is-active", sec.dataset.view === viewName);
      });
      document.querySelectorAll("[data-nav]").forEach((btn) => {
        if (btn.classList.contains("nav-link") || btn.classList.contains("dock-item")) {
          btn.classList.toggle("is-active", btn.dataset.nav === viewName);
        }
      });

      this.renderAll();
      global.scrollTo({ top: 0, behavior: "smooth" });
    }

    renderAll() {
      this._ensureValidSelections();
      this.renderHeaderAuth();
      this.renderExplore();
      this.renderBookingWorkspace();
      this.renderSubscriptions();
      this.renderProducts();
      this.renderUserProfile();
      this.renderBarberPanel();

      if (this.motion) {
        this.motion.refreshMagneticTargets();
        this.motion.observeReveals();
      }
    }

    _ensureValidSelections() {
      const { barbers, services } = this.store.state;
      if (!barbers.some((b) => b.id === this.viewState.selectedBarberId) && barbers[0]) {
        this.viewState.selectedBarberId = barbers[0].id;
      }
      if (!services.some((s) => s.id === this.viewState.selectedServiceId) && services[0]) {
        this.viewState.selectedServiceId = services[0].id;
      }
    }

    // ---------- Header ----------
    renderHeaderAuth() {
      const slot = document.getElementById("authHeaderSlot");
      const roleLabel = document.getElementById("roleSwitchLabel");
      const mobileDockProfile = document.getElementById("mobileProfileDockBtn");
      const user = this.store.getCurrentUser();

      if (roleLabel) {
        roleLabel.textContent =
          user && user.role === "barber" ? "Modo: Barbeiro" : "Modo: Cliente";
      }

      if (mobileDockProfile) {
        mobileDockProfile.dataset.nav = user && user.role === "barber" ? "barbeiro" : "perfil";
        const span = mobileDockProfile.querySelector("span");
        if (span) span.textContent = user && user.role === "barber" ? "Barbeiro" : "Perfil";
      }

      if (!slot) return;
      if (!user) {
        slot.innerHTML = `
          <button type="button" class="google-btn" data-action="open-google-auth">
            ${googleIconSvg()}
            <span>Entrar com Google</span>
          </button>
        `;
        return;
      }

      const targetView = user.role === "barber" ? "barbeiro" : "perfil";
      slot.innerHTML = `
        <button type="button" class="user-chip" data-nav="${targetView}" title="${escapeHtml(user.email)}">
          <span class="avatar-badge">${escapeHtml(user.initials)}</span>
          <span class="user-chip-meta">
            <strong>${escapeHtml(user.name)}</strong>
            <small>${user.role === "barber" ? "BARBEIRO" : "GMAIL CLIENTE"}</small>
          </span>
        </button>
      `;
    }

    // ---------- Explorar ----------
    renderExplore() {
      const metricsEl = document.getElementById("heroMetrics");
      const spotlightEl = document.getElementById("heroBarberSpotlight");
      const barbersEl = document.getElementById("barbersShowcaseGrid");
      const filtersEl = document.getElementById("exploreServiceFilters");
      const servicesEl = document.getElementById("exploreServicesGrid");

      const { barbers, services, subscriptions } = this.store.state;
      const primaryBarber = barbers[0];

      if (metricsEl) {
        metricsEl.innerHTML = `
          <div><dt>${services.length}</dt><dd>Serviços autorais no catálogo</dd></div>
          <div><dt>${subscriptions.length}</dt><dd>Planos de assinatura ativos</dd></div>
          <div><dt>${barbers.length}</dt><dd>Mestres barbeiros disponíveis</dd></div>
        `;
      }

      if (spotlightEl && primaryBarber) {
        const nextOpenSlots = this.store.getDaySlotsStatus(
          primaryBarber.id,
          this.viewState.selectedDateISO,
          null
        );
        const openTimes = nextOpenSlots.filter((s) => s.state === "open").slice(0, 4);

        spotlightEl.innerHTML = `
          <span class="mono" style="color: var(--accent-brass);">BARBEIRO EM DESTAQUE</span>
          <div class="spotlight-header" style="margin-top: 0.9rem;">
            <div class="barber-monogram">${escapeHtml(primaryBarber.initials)}</div>
            <div>
              <h3 style="margin:0; font-family: var(--font-display); font-size: 1.7rem;">${escapeHtml(primaryBarber.name)}</h3>
              <p style="margin:0.15rem 0 0; color: var(--text-secondary); font-size: 0.85rem;">${escapeHtml(primaryBarber.roleTitle)} · ★ ${primaryBarber.rating}</p>
            </div>
          </div>
          <p style="margin:0; color: var(--text-secondary); font-size: 0.9rem;">${escapeHtml(primaryBarber.bio)}</p>
          <div class="tag-row">
            ${primaryBarber.specialties.map((sp) => `<span class="tag tag-brass">${escapeHtml(sp)}</span>`).join("")}
            <span class="tag">${primaryBarber.experienceYears} anos exp.</span>
          </div>
          <div style="margin-top: 1.1rem; padding-top: 1rem; border-top: 1px solid var(--border-subtle);">
            <span class="mono" style="color: var(--text-secondary); display:block; margin-bottom: 0.6rem;">PRÓXIMOS HORÁRIOS (${formatDateBR(this.viewState.selectedDateISO)})</span>
            <div style="display:flex; flex-wrap:wrap; gap: 0.45rem; margin-bottom: 1rem;">
              ${
                openTimes.length
                  ? openTimes
                      .map(
                        (s) =>
                          `<button type="button" class="filter-pill" data-action="quick-pick-slot" data-barber="${escapeHtml(primaryBarber.id)}" data-time="${s.time}">${s.time}</button>`
                      )
                      .join("")
                  : `<span style="color: var(--text-muted); font-size: 0.84rem;">Consulte outros dias na agenda</span>`
              }
            </div>
            <button type="button" class="btn btn-primary btn-sm" style="width:100%" data-action="book-with-barber" data-barber="${escapeHtml(primaryBarber.id)}">
              Ver Semana &amp; Mês de ${escapeHtml(primaryBarber.name.split(" ")[0])}
            </button>
          </div>
        `;
      }

      if (barbersEl) {
        barbersEl.innerHTML = barbers
          .map((b) => {
            const avail = this.store.getAvailableSlotsCount(b.id, this.viewState.selectedDateISO);
            return `
              <article class="card barber-card">
                <div>
                  <div class="spotlight-header">
                    <div class="barber-monogram">${escapeHtml(b.initials)}</div>
                    <div>
                      <h3 style="margin:0; font-family: var(--font-display); font-size: 1.5rem;">${escapeHtml(b.name)}</h3>
                      <p style="margin:0.15rem 0 0; color: var(--text-secondary); font-size: 0.82rem;">${escapeHtml(b.roleTitle)}</p>
                    </div>
                  </div>
                  <p style="margin:0; color: var(--text-secondary); font-size: 0.88rem;">${escapeHtml(b.bio)}</p>
                  <div class="tag-row">
                    ${b.specialties.map((s) => `<span class="tag">${escapeHtml(s)}</span>`).join("")}
                  </div>
                </div>
                <div style="display:flex; align-items:center; justify-content:space-between; gap:0.75rem; padding-top:0.75rem; border-top:1px solid var(--border-subtle);">
                  <span class="tag ${avail.open > 0 ? "tag-open" : "tag-busy"}">
                    ${avail.closed ? "Fechado hoje" : `${avail.open} horários livres`}
                  </span>
                  <button type="button" class="btn btn-ghost btn-sm" data-action="book-with-barber" data-barber="${escapeHtml(b.id)}">
                    Agendar →
                  </button>
                </div>
              </article>
            `;
          })
          .join("");
      }

      const categories = ["Todos", ...new Set(services.map((s) => s.category))];
      if (filtersEl) {
        filtersEl.innerHTML = categories
          .map(
            (cat) => `
            <button type="button" class="filter-pill ${this.viewState.exploreCategory === cat ? "is-active" : ""}" data-action="filter-category" data-category="${escapeHtml(cat)}">
              ${escapeHtml(cat)}
            </button>
          `
          )
          .join("");
      }

      if (servicesEl) {
        const filtered =
          this.viewState.exploreCategory === "Todos"
            ? services
            : services.filter((s) => s.category === this.viewState.exploreCategory);

        servicesEl.innerHTML = filtered
          .map((srv) => {
            const barber = this.store.getBarberById(srv.barberId);
            return `
              <article class="card service-card">
                <div>
                  <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.6rem;">
                    <span class="tag tag-brass">${escapeHtml(srv.category)}</span>
                    <span class="mono" style="color: var(--text-secondary);">${srv.durationMin} min</span>
                  </div>
                  <h3 style="margin:0 0 0.45rem; font-family: var(--font-display); font-size: 1.55rem;">${escapeHtml(srv.name)}</h3>
                  <p style="margin:0; color: var(--text-secondary); font-size: 0.87rem;">${escapeHtml(srv.description)}</p>
                </div>
                <div style="padding-top: 0.85rem; border-top: 1px solid var(--border-subtle); display:flex; align-items:flex-end; justify-content:space-between; gap:0.75rem;">
                  <div>
                    <div class="price-value">${formatBRL(srv.price)}</div>
                    <small style="color: var(--text-muted); font-size:0.75rem;">Com ${escapeHtml(barber ? barber.name : "Equipe")}</small>
                  </div>
                  <button type="button" class="btn btn-primary btn-sm" data-magnetic data-action="select-service-to-book" data-service="${escapeHtml(srv.id)}">
                    Agendar
                  </button>
                </div>
              </article>
            `;
          })
          .join("");
      }
    }

    // ---------- Agenda Semana & Mês ----------
    renderBookingWorkspace() {
      const container = document.getElementById("bookingWorkspace");
      if (!container) return;

      const user = this.store.getCurrentUser();
      const { barbers, services } = this.store.state;
      const barberId = this.viewState.selectedBarberId;
      const serviceId = this.viewState.selectedServiceId;
      const selectedService = this.store.getServiceById(serviceId);
      const selectedBarber = this.store.getBarberById(barberId);
      const selectedDateISO = this.viewState.selectedDateISO;

      const slots = this.store.getDaySlotsStatus(
        barberId,
        selectedDateISO,
        user ? user.email : null
      );

      // Valida se o horário selecionado ainda está aberto
      if (
        this.viewState.selectedTime &&
        !slots.some((s) => s.time === this.viewState.selectedTime && s.state === "open")
      ) {
        this.viewState.selectedTime = null;
      }

      const covered = user && selectedService
        ? this.store.doesPlanCoverService(user, selectedService.id)
        : false;

      const calendarBodyHtml =
        this.viewState.calendarMode === "week"
          ? this._renderWeekCalendarHtml(barberId, selectedDateISO)
          : this._renderMonthCalendarHtml(barberId, selectedDateISO);

      const navLabel =
        this.viewState.calendarMode === "week"
          ? this._getWeekRangeLabel(this.viewState.weekAnchorDate)
          : `${MONTH_NAMES[this.viewState.monthCursor.getMonth()]} ${this.viewState.monthCursor.getFullYear()}`;

      container.innerHTML = `
        <div class="card">
          <div class="form-row-2" style="margin-bottom: 1.25rem;">
            <div class="field">
              <label for="bookingBarberSelect">Barbeiro</label>
              <select id="bookingBarberSelect" class="select" data-action="change-booking-barber">
                ${barbers
                  .map(
                    (b) =>
                      `<option value="${escapeHtml(b.id)}" ${b.id === barberId ? "selected" : ""}>${escapeHtml(b.name)} — ${escapeHtml(b.roleTitle)}</option>`
                  )
                  .join("")}
              </select>
            </div>
            <div class="field">
              <label for="bookingServiceSelect">Serviço</label>
              <select id="bookingServiceSelect" class="select" data-action="change-booking-service">
                ${services
                  .map(
                    (s) =>
                      `<option value="${escapeHtml(s.id)}" ${s.id === serviceId ? "selected" : ""}>${escapeHtml(s.name)} (${formatBRL(s.price)} · ${s.durationMin}m)</option>`
                  )
                  .join("")}
              </select>
            </div>
          </div>

          <div class="calendar-toolbar">
            <div class="segmented-control" role="tablist" aria-label="Visualização da agenda">
              <button type="button" class="${this.viewState.calendarMode === "week" ? "is-active" : ""}" data-action="set-cal-mode" data-mode="week">Semana</button>
              <button type="button" class="${this.viewState.calendarMode === "month" ? "is-active" : ""}" data-action="set-cal-mode" data-mode="month">Mês</button>
            </div>

            <div class="cal-nav-group">
              <button type="button" class="icon-btn" data-action="cal-prev" aria-label="Período anterior">‹</button>
              <strong class="mono" style="min-width: 150px; text-align:center;">${escapeHtml(navLabel)}</strong>
              <button type="button" class="icon-btn" data-action="cal-next" aria-label="Próximo período">›</button>
            </div>
          </div>

          ${calendarBodyHtml}

          <div>
            <div style="display:flex; align-items:center; justify-content:space-between; gap:0.75rem; margin-bottom:0.75rem; flex-wrap:wrap;">
              <span class="mono" style="color: var(--accent-brass);">HORÁRIOS PARA ${formatDateBR(selectedDateISO)}</span>
              <div style="display:flex; gap:0.5rem; font-size:0.72rem; color: var(--text-secondary);">
                <span>● Livre</span>
                <span style="color:#f0a198;">● Ocupado</span>
                <span style="color:#9ae3b6;">● Seu horário</span>
              </div>
            </div>

            ${
              slots.length
                ? `<div class="slots-grid">
                    ${slots
                      .map((slot) => {
                        const isSelected = this.viewState.selectedTime === slot.time;
                        const cls = [
                          "slot-btn",
                          slot.state === "busy" ? "is-busy" : "",
                          slot.state === "blocked" ? "is-blocked" : "",
                          slot.state === "mine" ? "is-mine" : "",
                          isSelected ? "is-selected" : "",
                        ]
                          .filter(Boolean)
                          .join(" ");
                        const stateLabel =
                          slot.state === "open"
                            ? "Livre"
                            : slot.state === "mine"
                            ? "Seu"
                            : slot.state === "blocked"
                            ? "Bloqueado"
                            : "Ocupado";
                        return `
                          <button type="button" class="${cls}" data-action="pick-time-slot" data-time="${slot.time}" ${slot.state !== "open" ? "disabled" : ""}>
                            <span>${slot.time}</span>
                            <span class="slot-state-label">${stateLabel}</span>
                          </button>
                        `;
                      })
                      .join("")}
                  </div>`
                : `<p style="color: var(--text-secondary); padding: 1rem 0;">Barbearia fechada ou data passada. Selecione outro dia disponível no calendário acima.</p>`
            }
          </div>
        </div>

        <aside class="card" style="border-color: var(--border-brass); position: sticky; top: 92px;">
          <span class="mono" style="color: var(--accent-brass);">RESUMO DO AGENDAMENTO</span>
          <h3 style="margin: 0.5rem 0 1rem; font-family: var(--font-display); font-size: 1.8rem;">Confirmar Corte</h3>

          <div class="list-stack" style="margin-bottom: 1.2rem;">
            <div class="list-row">
              <span style="color: var(--text-secondary); font-size:0.84rem;">Barbeiro</span>
              <strong>${escapeHtml(selectedBarber ? selectedBarber.name : "-")}</strong>
            </div>
            <div class="list-row">
              <span style="color: var(--text-secondary); font-size:0.84rem;">Serviço</span>
              <strong>${escapeHtml(selectedService ? selectedService.name : "-")}</strong>
            </div>
            <div class="list-row">
              <span style="color: var(--text-secondary); font-size:0.84rem;">Data &amp; Hora</span>
              <strong class="mono" style="font-size:0.84rem;">${formatDateBR(selectedDateISO)} ${this.viewState.selectedTime ? `· ${this.viewState.selectedTime}` : "· Escolha horário"}</strong>
            </div>
            <div class="list-row">
              <span style="color: var(--text-secondary); font-size:0.84rem;">Valor</span>
              ${
                covered
                  ? `<span class="tag tag-open">Incluso na Assinatura (R$ 0,00)</span>`
                  : `<strong class="price-value" style="font-size: 1.45rem;">${formatBRL(selectedService ? selectedService.price : 0)}</strong>`
              }
            </div>
          </div>

          ${
            user
              ? `<div style="display:flex; align-items:center; gap:0.65rem; padding:0.75rem; border-radius:var(--radius-sm); background:rgba(255,255,255,0.03); margin-bottom:1rem;">
                  <span class="avatar-badge">${escapeHtml(user.initials)}</span>
                  <div style="font-size:0.82rem; line-height:1.25;">
                    <strong>${escapeHtml(user.name)}</strong><br/>
                    <span style="color: var(--text-secondary);">${escapeHtml(user.email)}</span>
                  </div>
                </div>`
              : `<div style="padding:0.85rem; border-radius:var(--radius-sm); border:1px dashed var(--border-brass); margin-bottom:1rem; font-size:0.84rem; color: var(--text-secondary);">
                  Ao confirmar, você fará login rápido com sua conta Google (Gmail).
                </div>`
          }

          <button type="button" class="btn btn-primary" style="width:100%;" data-magnetic data-action="confirm-booking" ${!this.viewState.selectedTime ? "disabled" : ""}>
            ${this.viewState.selectedTime ? "Confirmar Agendamento" : "Selecione um horário livre"}
          </button>
        </aside>
      `;
    }

    _getWeekRangeLabel(mondayDate) {
      const end = global.AppDateUtils.addDays(mondayDate, 6);
      const m1 = MONTH_NAMES[mondayDate.getMonth()].slice(0, 3);
      const m2 = MONTH_NAMES[end.getMonth()].slice(0, 3);
      return `${mondayDate.getDate()} ${m1} – ${end.getDate()} ${m2}`;
    }

    _renderWeekCalendarHtml(barberId, selectedDateISO) {
      const days = [];
      for (let i = 0; i < 7; i += 1) {
        const d = global.AppDateUtils.addDays(this.viewState.weekAnchorDate, i);
        const iso = global.AppDateUtils.toISODate(d);
        const info = this.store.getAvailableSlotsCount(barberId, iso);
        const isSelected = iso === selectedDateISO;
        days.push(`
          <button type="button" class="day-cell ${isSelected ? "is-selected" : ""} ${info.closed ? "is-closed" : ""}" data-action="select-cal-date" data-date="${iso}" ${info.closed ? "disabled" : ""}>
            <span class="day-name">${WEEKDAY_SHORT[d.getDay()]}</span>
            <span class="day-num">${d.getDate()}</span>
            <span class="day-slots-count ${info.open === 0 ? "is-full" : ""}">
              ${info.closed ? "Fechado" : `${info.open} vagas`}
            </span>
          </button>
        `);
      }
      return `<div class="week-strip">${days.join("")}</div>`;
    }

    _renderMonthCalendarHtml(barberId, selectedDateISO) {
      const year = this.viewState.monthCursor.getFullYear();
      const month = this.viewState.monthCursor.getMonth();
      const firstDay = new Date(year, month, 1);
      const lastDay = new Date(year, month + 1, 0);

      // Semana começando na Segunda (0=Seg .. 6=Dom)
      const startPad = (firstDay.getDay() + 6) % 7;
      const totalCells = Math.ceil((startPad + lastDay.getDate()) / 7) * 7;

      const cells = [];
      for (let idx = 0; idx < totalCells; idx += 1) {
        const dayNumber = idx - startPad + 1;
        if (dayNumber < 1 || dayNumber > lastDay.getDate()) {
          cells.push(`<div class="month-day is-outside"></div>`);
          continue;
        }
        const dt = new Date(year, month, dayNumber);
        const iso = global.AppDateUtils.toISODate(dt);
        const info = this.store.getAvailableSlotsCount(barberId, iso);
        const pct = info.total ? Math.round((info.open / info.total) * 100) : 0;
        const isSelected = iso === selectedDateISO;

        cells.push(`
          <button type="button" class="month-day ${isSelected ? "is-selected" : ""}" data-action="select-cal-date" data-date="${iso}" ${info.closed ? "disabled" : ""}>
            <div style="display:flex; width:100%; justify-content:space-between; align-items:center;">
              <strong style="font-size:0.86rem;">${dayNumber}</strong>
              <span style="font-size:0.64rem; color:${info.closed ? "var(--text-muted)" : "var(--state-open)"};">
                ${info.closed ? "—" : `${info.open}v`}
              </span>
            </div>
            <div class="avail-bar">
              <div class="avail-bar-fill" style="width:${info.closed ? 0 : pct}%;"></div>
            </div>
          </button>
        `);
      }

      return `
        <div class="month-weekdays">
          <span>Seg</span><span>Ter</span><span>Qua</span><span>Qui</span><span>Sex</span><span>Sáb</span><span>Dom</span>
        </div>
        <div class="month-grid">${cells.join("")}</div>
      `;
    }

    // ---------- Assinaturas (Combos) ----------
    renderSubscriptions() {
      const grid = document.getElementById("subscriptionsGrid");
      if (!grid) return;

      const user = this.store.getCurrentUser();
      const { subscriptions } = this.store.state;

      grid.innerHTML = subscriptions
        .map((sub) => {
          const isSubscribed = user && user.activePlanId === sub.id;
          let standaloneSum = 0;
          const comboRows = sub.comboItems
            .map((item) => {
              const srv = this.store.getServiceById(item.serviceId);
              if (!srv) return "";
              standaloneSum += srv.price * item.qty;
              return `
                <li>
                  <span>${escapeHtml(srv.name)}</span>
                  <span class="combo-qty">${item.qty}x / mês</span>
                </li>
              `;
            })
            .filter(Boolean)
            .join("");

          const savings = Math.max(0, standaloneSum - sub.monthlyPrice);

          return `
            <article class="card sub-card ${sub.featured ? "is-featured" : ""}">
              <div>
                <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem; margin-bottom:0.8rem;">
                  <span class="tag ${sub.featured ? "tag-brass" : ""}">${escapeHtml(sub.badge || "Assinatura")}</span>
                  ${savings > 0 ? `<span class="tag tag-open">Economize ${formatBRL(savings)}</span>` : ""}
                </div>
                <h3 style="margin:0 0 0.35rem; font-family: var(--font-display); font-size: 1.75rem;">${escapeHtml(sub.name)}</h3>
                <p style="margin:0 0 1rem; color: var(--text-secondary); font-size: 0.87rem;">${escapeHtml(sub.description)}</p>

                <div class="price-line" style="margin-bottom: 1rem;">
                  <span class="price-value">${formatBRL(sub.monthlyPrice)}</span>
                  <span class="price-period">/ mês · valor avulso ${formatBRL(standaloneSum)}</span>
                </div>

                <span class="mono" style="display:block; color: var(--text-secondary); margin-bottom:0.5rem;">COMBO DE SERVIÇOS INCLUSO</span>
                <ul class="combo-list">${comboRows}</ul>
              </div>

              <div style="padding-top: 0.85rem; border-top: 1px solid var(--border-subtle);">
                ${
                  isSubscribed
                    ? `<button type="button" class="btn btn-ghost" style="width:100%;" data-nav="perfil">✓ Assinatura Ativa · Gerenciar</button>`
                    : `<button type="button" class="btn btn-primary" style="width:100%;" data-magnetic data-action="subscribe-plan" data-sub="${escapeHtml(sub.id)}">Assinar com Gmail</button>`
                }
              </div>
            </article>
          `;
        })
        .join("");
    }

    // ---------- Produtos ----------
    renderProducts() {
      const grid = document.getElementById("productsGrid");
      if (!grid) return;

      grid.innerHTML = this.store.state.products
        .map(
          (prod) => `
          <article class="card product-card">
            <div>
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.65rem;">
                <span class="tag tag-brass">${escapeHtml(prod.badge)}</span>
                <span class="mono" style="color: var(--state-open);">Assinatura -18%</span>
              </div>
              <h3 style="margin:0 0 0.25rem; font-family: var(--font-display); font-size: 1.55rem;">${escapeHtml(prod.name)}</h3>
              <p style="margin:0 0 0.7rem; color: var(--accent-brass); font-size: 0.78rem;">${escapeHtml(prod.subtitle)}</p>
              <p style="margin:0; color: var(--text-secondary); font-size: 0.86rem;">${escapeHtml(prod.description)}</p>
            </div>
            <div style="padding-top: 0.9rem; border-top: 1px solid var(--border-subtle); display:flex; flex-direction:column; gap:0.55rem;">
              <div class="price-line">
                <span style="font-size:0.8rem; color: var(--text-secondary);">Avulso: <strong>${formatBRL(prod.price)}</strong></span>
                <span style="font-size:0.84rem; color: var(--accent-brass-bright);">Mensal: <strong>${formatBRL(prod.subscriptionPrice)}</strong></span>
              </div>
              <div style="display:grid; grid-template-columns:1fr 1fr; gap:0.5rem;">
                <button type="button" class="btn btn-ghost btn-sm" data-action="buy-product" data-mode="once" data-product="${escapeHtml(prod.id)}">Comprar</button>
                <button type="button" class="btn btn-primary btn-sm" data-action="buy-product" data-mode="monthly" data-product="${escapeHtml(prod.id)}">Assinar Mês</button>
              </div>
            </div>
          </article>
        `
        )
        .join("");
    }

    // ---------- Perfil do Usuário (Gmail) ----------
    renderUserProfile() {
      const container = document.getElementById("userProfileWorkspace");
      if (!container) return;

      const user = this.store.getCurrentUser();
      if (!user) {
        container.innerHTML = `
          <div class="card" style="max-width: 560px; margin: 2rem auto; text-align:center; padding: 2.5rem 1.75rem;">
            <span class="mono" style="color: var(--accent-brass);">PERFIL GMAIL</span>
            <h2 id="profileHeading" style="font-family: var(--font-display); font-size: 2.4rem; margin: 0.5rem 0 0.75rem;">Conecte sua conta Google</h2>
            <p style="color: var(--text-secondary); margin: 0 0 1.5rem;">Entre com seu Gmail para agendar cortes, consultar seus horários da semana/mês, gerenciar sua assinatura do clube e assinar produtos.</p>
            <button type="button" class="google-btn google-btn-full" data-action="open-google-auth">
              ${googleIconSvg()}
              <span>Continuar com Google</span>
            </button>
          </div>
        `;
        return;
      }

      const myAppointments = this.store.state.appointments
        .filter((a) => a.clientEmail === user.email)
        .sort((a, b) => (a.dateISO + a.time).localeCompare(b.dateISO + b.time));

      const activePlan = user.activePlanId
        ? this.store.getSubscriptionById(user.activePlanId)
        : null;

      const productOrders = Array.isArray(user.productOrders) ? user.productOrders : [];

      let tabBody = "";
      if (this.viewState.profileTab === "appointments") {
        tabBody = myAppointments.length
          ? `<div class="list-stack">
              ${myAppointments
                .map((apt) => {
                  const srv = this.store.getServiceById(apt.serviceId);
                  const barb = this.store.getBarberById(apt.barberId);
                  return `
                    <div class="list-row">
                      <div>
                        <strong style="font-size: 1rem;">${escapeHtml(srv ? srv.name : "Serviço")}</strong>
                        <div style="color: var(--text-secondary); font-size: 0.84rem; margin-top: 0.2rem;">
                          Com ${escapeHtml(barb ? barb.name : "Barbeiro")} · <span class="mono">${formatDateBR(apt.dateISO)} às ${apt.time}</span>
                        </div>
                      </div>
                      <div style="display:flex; align-items:center; gap:0.75rem;">
                        ${
                          apt.coveredByPlan
                            ? `<span class="tag tag-open">Coberto pelo Clube</span>`
                            : `<strong>${formatBRL(apt.pricePaid)}</strong>`
                        }
                        <button type="button" class="btn btn-danger btn-sm" data-action="cancel-appointment" data-id="${escapeHtml(apt.id)}">Cancelar</button>
                      </div>
                    </div>
                  `;
                })
                .join("")}
            </div>`
          : `<div class="card"><p style="margin:0; color: var(--text-secondary);">Você ainda não tem horários agendados. <button type="button" class="text-btn" data-nav="agenda">Abrir agenda semana/mês</button></p></div>`;
      } else if (this.viewState.profileTab === "plan") {
        tabBody = activePlan
          ? `<div class="card" style="border-color: var(--border-brass);">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:1rem; flex-wrap:wrap;">
                <div>
                  <span class="tag tag-open">Assinatura Ativa</span>
                  <h3 style="margin: 0.6rem 0 0.25rem; font-family: var(--font-display); font-size: 1.9rem;">${escapeHtml(activePlan.name)}</h3>
                  <p style="margin:0; color: var(--text-secondary); font-size:0.88rem;">Ativa desde ${formatDateBR(user.planStartedAt)} · ${formatBRL(activePlan.monthlyPrice)}/mês</p>
                </div>
                <button type="button" class="btn btn-danger btn-sm" data-action="cancel-user-plan">Cancelar Assinatura</button>
              </div>
              <div style="margin-top: 1.25rem;">
                <span class="mono" style="color: var(--accent-brass); display:block; margin-bottom:0.55rem;">SERVIÇOS DO COMBO</span>
                <ul class="combo-list">
                  ${activePlan.comboItems
                    .map((item) => {
                      const s = this.store.getServiceById(item.serviceId);
                      return s ? `<li><span>${escapeHtml(s.name)}</span><span class="combo-qty">${item.qty}x / mês</span></li>` : "";
                    })
                    .join("")}
                </ul>
              </div>
            </div>`
          : `<div class="card"><p style="margin:0; color: var(--text-secondary);">Nenhuma assinatura do clube ativa nesta conta Gmail. <button type="button" class="text-btn" data-nav="assinaturas">Explorar planos</button></p></div>`;
      } else {
        tabBody = productOrders.length
          ? `<div class="list-stack">
              ${productOrders
                .map((ord) => {
                  const prod = this.store.getProductById(ord.productId);
                  return `
                    <div class="list-row">
                      <div>
                        <strong>${escapeHtml(prod ? prod.name : "Produto")}</strong>
                        <div style="font-size:0.82rem; color: var(--text-secondary); margin-top:0.15rem;">
                          ${ord.mode === "monthly" ? "Assinatura Mensal" : "Compra Avulsa"} · ${formatDateBR(ord.createdAt)} · <strong>${formatBRL(ord.price)}</strong>
                        </div>
                      </div>
                      <div style="display:flex; align-items:center; gap:0.65rem;">
                        <span class="tag ${ord.status.startsWith("Ativa") ? "tag-open" : ""}">${escapeHtml(ord.status)}</span>
                        ${
                          ord.mode === "monthly"
                            ? `<button type="button" class="btn btn-ghost btn-sm" data-action="toggle-product-order" data-id="${escapeHtml(ord.id)}">${ord.status.startsWith("Ativa") ? "Pausar" : "Retomar"}</button>`
                            : ""
                        }
                      </div>
                    </div>
                  `;
                })
                .join("")}
            </div>`
          : `<div class="card"><p style="margin:0; color: var(--text-secondary);">Nenhum pedido ou assinatura de produto ainda. <button type="button" class="text-btn" data-nav="produtos">Visitar loja</button></p></div>`;
      }

      container.innerHTML = `
        <div class="card" style="margin-bottom: 1.5rem; border-color: var(--border-brass); display:flex; align-items:center; justify-content:space-between; gap:1rem; flex-wrap:wrap;">
          <div style="display:flex; align-items:center; gap:1rem;">
            <span class="avatar-badge avatar-lg">${escapeHtml(user.initials)}</span>
            <div>
              <span class="mono" style="color: var(--accent-brass);">CONTA GOOGLE VERIFICADA</span>
              <h2 id="profileHeading" style="margin:0.15rem 0; font-family: var(--font-display); font-size: 2rem;">${escapeHtml(user.name)}</h2>
              <p style="margin:0; color: var(--text-secondary); font-size:0.88rem;">${escapeHtml(user.email)} ${activePlan ? `· <strong style="color: var(--state-open);">${escapeHtml(activePlan.name)}</strong>` : ""}</p>
            </div>
          </div>
          <div style="display:flex; gap:0.6rem; flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" data-nav="agenda">+ Novo Agendamento</button>
            <button type="button" class="btn btn-ghost btn-sm" data-action="open-google-auth">Trocar Conta</button>
            <button type="button" class="btn btn-danger btn-sm" data-action="logout">Sair</button>
          </div>
        </div>

        <div class="tabs-bar" role="tablist">
          <button type="button" class="tab-btn ${this.viewState.profileTab === "appointments" ? "is-active" : ""}" data-action="set-profile-tab" data-tab="appointments">Meus Agendamentos (${myAppointments.length})</button>
          <button type="button" class="tab-btn ${this.viewState.profileTab === "plan" ? "is-active" : ""}" data-action="set-profile-tab" data-tab="plan">Minha Assinatura</button>
          <button type="button" class="tab-btn ${this.viewState.profileTab === "products" ? "is-active" : ""}" data-action="set-profile-tab" data-tab="products">Produtos &amp; Reposição (${productOrders.length})</button>
        </div>

        ${tabBody}
      `;
    }

    // ---------- Painel & Perfil do Barbeiro ----------
    renderBarberPanel() {
      const container = document.getElementById("barberPanelWorkspace");
      if (!container) return;

      const barber = this.store.getPrimaryBarber();
      const { services, subscriptions, appointments, barbers } = this.store.state;

      let tabHtml = "";

      if (this.viewState.barberTab === "services") {
        tabHtml = `
          <div class="panel-grid">
            <div class="card col-span-5">
              <span class="mono" style="color: var(--accent-brass);">NOVO SERVIÇO</span>
              <h3 style="margin: 0.4rem 0 1rem; font-family: var(--font-display); font-size: 1.65rem;">Adicionar Serviço ao Catálogo</h3>
              <form id="barberAddServiceForm" class="form-stack">
                <div class="field">
                  <label for="srvNameInput">Nome do Serviço</label>
                  <input class="input" id="srvNameInput" name="name" placeholder="Ex: Corte Degradê + Hidratação" required />
                </div>
                <div class="form-row-2">
                  <div class="field">
                    <label for="srvCatInput">Categoria</label>
                    <select class="select" id="srvCatInput" name="category">
                      <option value="Cortes">Cortes</option>
                      <option value="Barba">Barba</option>
                      <option value="Combos & Rituais">Combos &amp; Rituais</option>
                    </select>
                  </div>
                  <div class="field">
                    <label for="srvBarberInput">Barbeiro Responsável</label>
                    <select class="select" id="srvBarberInput" name="barberId">
                      ${barbers.map((b) => `<option value="${escapeHtml(b.id)}">${escapeHtml(b.name)}</option>`).join("")}
                    </select>
                  </div>
                </div>
                <div class="form-row-2">
                  <div class="field">
                    <label for="srvPriceInput">Valor (R$)</label>
                    <input class="input" id="srvPriceInput" name="price" type="number" min="1" step="1" value="90" required />
                  </div>
                  <div class="field">
                    <label for="srvDurInput">Duração (min)</label>
                    <input class="input" id="srvDurInput" name="durationMin" type="number" min="10" step="5" value="45" required />
                  </div>
                </div>
                <div class="field">
                  <label for="srvDescInput">Descrição</label>
                  <textarea class="textarea" id="srvDescInput" name="description" rows="2" placeholder="Descreva os detalhes e o ritual do serviço..."></textarea>
                </div>
                <button type="submit" class="btn btn-primary" data-magnetic>Adicionar Serviço</button>
              </form>
            </div>

            <div class="card col-span-7">
              <span class="mono" style="color: var(--accent-brass);">GERENCIAR VALORES &amp; SERVIÇOS</span>
              <h3 style="margin: 0.4rem 0 1rem; font-family: var(--font-display); font-size: 1.65rem;">Catálogo Atual (${services.length})</h3>
              <div class="list-stack">
                ${services
                  .map(
                    (s) => `
                    <div class="list-row">
                      <div style="flex: 1 1 220px;">
                        <strong>${escapeHtml(s.name)}</strong>
                        <div style="font-size:0.78rem; color: var(--text-secondary);">${escapeHtml(s.category)} · ${s.durationMin} min</div>
                      </div>
                      <div class="inline-price-edit">
                        <span style="font-size:0.82rem; color: var(--text-secondary);">R$</span>
                        <input type="number" min="1" step="1" class="input" value="${s.price}" data-price-input="${escapeHtml(s.id)}" aria-label="Valor de ${escapeHtml(s.name)}" />
                        <button type="button" class="btn btn-ghost btn-sm" data-action="save-service-price" data-id="${escapeHtml(s.id)}">Salvar</button>
                        <button type="button" class="btn btn-danger btn-sm" data-action="delete-service" data-id="${escapeHtml(s.id)}" title="Remover serviço">×</button>
                      </div>
                    </div>
                  `
                  )
                  .join("")}
              </div>
            </div>
          </div>
        `;
      } else if (this.viewState.barberTab === "subscriptions") {
        tabHtml = `
          <div class="panel-grid">
            <div class="card col-span-6">
              <span class="mono" style="color: var(--accent-brass);">CRIAR ASSINATURA + COMBO</span>
              <h3 style="margin: 0.4rem 0 1rem; font-family: var(--font-display); font-size: 1.65rem;">Montar Novo Plano de Assinatura</h3>
              <form id="barberAddSubForm" class="form-stack">
                <div class="field">
                  <label for="subNameInput">Nome da Assinatura</label>
                  <input class="input" id="subNameInput" name="name" placeholder="Ex: Clube VIP Corte & Barba" required />
                </div>
                <div class="form-row-2">
                  <div class="field">
                    <label for="subPriceInput">Valor Mensal (R$)</label>
                    <input class="input" id="subPriceInput" name="monthlyPrice" type="number" min="1" step="1" value="219" required />
                  </div>
                  <div class="field" style="justify-content: flex-end;">
                    <label style="display:flex; align-items:center; gap:0.5rem; cursor:pointer; padding-bottom: 0.65rem;">
                      <input type="checkbox" name="featured" />
                      <span>Destacar como Mais Assinado</span>
                    </label>
                  </div>
                </div>
                <div class="field">
                  <label for="subDescInput">Descrição do Plano</label>
                  <input class="input" id="subDescInput" name="description" placeholder="Benefícios e frequência do combo..." />
                </div>

                <div class="field">
                  <label>Selecione os serviços e quantidades mensais do combo:</label>
                  <div class="combo-builder-list">
                    ${services
                      .map(
                        (s) => `
                        <div class="combo-builder-item">
                          <label>
                            <input type="checkbox" name="comboService" value="${escapeHtml(s.id)}" />
                            <span>${escapeHtml(s.name)} <small style="color:var(--text-muted);">(${formatBRL(s.price)})</small></span>
                          </label>
                          <div style="display:flex; align-items:center; gap:0.35rem;">
                            <input type="number" class="input qty-input" min="1" max="30" value="2" data-combo-qty="${escapeHtml(s.id)}" aria-label="Quantidade mensal de ${escapeHtml(s.name)}" />
                            <span style="font-size:0.75rem; color:var(--text-secondary);">x/mês</span>
                          </div>
                        </div>
                      `
                      )
                      .join("")}
                  </div>
                </div>

                <button type="submit" class="btn btn-primary" data-magnetic>Publicar Assinatura com Combo</button>
              </form>
            </div>

            <div class="card col-span-6">
              <span class="mono" style="color: var(--accent-brass);">ASSINATURAS ATIVAS</span>
              <h3 style="margin: 0.4rem 0 1rem; font-family: var(--font-display); font-size: 1.65rem;">Planos Publicados (${subscriptions.length})</h3>
              <div class="list-stack">
                ${subscriptions
                  .map(
                    (sub) => `
                    <div class="list-row" style="align-items:flex-start;">
                      <div style="flex:1;">
                        <div style="display:flex; align-items:center; gap:0.5rem;">
                          <strong>${escapeHtml(sub.name)}</strong>
                          <span class="tag tag-brass">${formatBRL(sub.monthlyPrice)}/mês</span>
                        </div>
                        <p style="margin:0.3rem 0 0.5rem; font-size:0.82rem; color: var(--text-secondary);">${escapeHtml(sub.description)}</p>
                        <div style="display:flex; flex-wrap:wrap; gap:0.35rem;">
                          ${sub.comboItems
                            .map((c) => {
                              const srv = this.store.getServiceById(c.serviceId);
                              return srv
                                ? `<span class="tag">${c.qty}x ${escapeHtml(srv.name)}</span>`
                                : "";
                            })
                            .join("")}
                        </div>
                      </div>
                      <button type="button" class="btn btn-danger btn-sm" data-action="delete-sub" data-id="${escapeHtml(sub.id)}">Excluir</button>
                    </div>
                  `
                  )
                  .join("")}
              </div>
            </div>
          </div>
        `;
      } else if (this.viewState.barberTab === "profile") {
        tabHtml = `
          <div class="card" style="max-width: 720px;">
            <span class="mono" style="color: var(--accent-brass);">PERFIL PÚBLICO DO BARBEIRO</span>
            <h3 style="margin: 0.4rem 0 1.1rem; font-family: var(--font-display); font-size: 1.75rem;">Editar Apresentação &amp; Especialidades</h3>
            <form id="barberProfileForm" class="form-stack">
              <input type="hidden" name="barberId" value="${escapeHtml(barber.id)}" />
              <div class="form-row-2">
                <div class="field">
                  <label for="bpName">Nome Profissional</label>
                  <input class="input" id="bpName" name="name" value="${escapeHtml(barber.name)}" required />
                </div>
                <div class="field">
                  <label for="bpTitle">Título / Cargo</label>
                  <input class="input" id="bpTitle" name="roleTitle" value="${escapeHtml(barber.roleTitle)}" required />
                </div>
              </div>
              <div class="form-row-2">
                <div class="field">
                  <label for="bpExp">Anos de Experiência</label>
                  <input class="input" id="bpExp" name="experienceYears" type="number" min="1" value="${barber.experienceYears}" />
                </div>
                <div class="field">
                  <label for="bpSpec">Especialidades (separadas por vírgula)</label>
                  <input class="input" id="bpSpec" name="specialties" value="${escapeHtml(barber.specialties.join(", "))}" />
                </div>
              </div>
              <div class="field">
                <label for="bpBio">Biografia Editorial</label>
                <textarea class="textarea" id="bpBio" name="bio" rows="3">${escapeHtml(barber.bio)}</textarea>
              </div>
              <button type="submit" class="btn btn-primary" data-magnetic>Atualizar Perfil do Barbeiro</button>
            </form>
          </div>
        `;
      } else {
        const sortedApts = [...appointments].sort((a, b) =>
          (a.dateISO + a.time).localeCompare(b.dateISO + b.time)
        );
        const daySlots = this.store.getDaySlotsStatus(
          barber.id,
          this.viewState.barberScheduleDateISO,
          null
        );

        tabHtml = `
          <div class="panel-grid">
            <div class="card col-span-7">
              <span class="mono" style="color: var(--accent-brass);">CLIENTES AGENDADOS</span>
              <h3 style="margin: 0.4rem 0 1rem; font-family: var(--font-display); font-size: 1.65rem;">Agenda Recebida (${sortedApts.length})</h3>
              <div class="list-stack">
                ${
                  sortedApts.length
                    ? sortedApts
                        .map((apt) => {
                          const srv = this.store.getServiceById(apt.serviceId);
                          const barb = this.store.getBarberById(apt.barberId);
                          return `
                            <div class="list-row">
                              <div>
                                <strong>${escapeHtml(apt.clientName)}</strong> <span style="font-size:0.78rem; color: var(--accent-brass);">(${escapeHtml(apt.clientEmail)})</span>
                                <div style="font-size:0.82rem; color: var(--text-secondary); margin-top:0.2rem;">
                                  ${escapeHtml(srv ? srv.name : "Serviço")} · com ${escapeHtml(barb ? barb.name : "")} · <span class="mono">${formatDateBR(apt.dateISO)} ${apt.time}</span>
                                </div>
                              </div>
                              <div style="display:flex; align-items:center; gap:0.65rem;">
                                <span class="tag ${apt.coveredByPlan ? "tag-open" : "tag-brass"}">${apt.coveredByPlan ? "Clube" : formatBRL(apt.pricePaid)}</span>
                                <button type="button" class="btn btn-danger btn-sm" data-action="cancel-appointment" data-id="${escapeHtml(apt.id)}">Cancelar</button>
                              </div>
                            </div>
                          `;
                        })
                        .join("")
                    : `<p style="color: var(--text-secondary);">Nenhum agendamento ativo no momento.</p>`
                }
              </div>
            </div>

            <div class="card col-span-5">
              <span class="mono" style="color: var(--accent-brass);">BLOQUEIO RÁPIDO DE HORÁRIOS</span>
              <h3 style="margin: 0.4rem 0 0.9rem; font-family: var(--font-display); font-size: 1.65rem;">Disponibilidade de ${escapeHtml(barber.name.split(" ")[0])}</h3>
              <div class="field" style="margin-bottom: 1rem;">
                <label for="barberBlockDateInput">Escolha a data para bloquear/liberar horários</label>
                <input type="date" id="barberBlockDateInput" class="input" value="${this.viewState.barberScheduleDateISO}" data-action="change-barber-block-date" />
              </div>
              <div class="slots-grid">
                ${
                  daySlots.length
                    ? daySlots
                        .map(
                          (slot) => `
                          <button type="button" class="slot-btn ${slot.state === "blocked" ? "is-blocked" : ""} ${slot.state === "busy" || slot.state === "mine" ? "is-busy" : ""}" data-action="toggle-block-slot" data-barber="${escapeHtml(barber.id)}" data-date="${this.viewState.barberScheduleDateISO}" data-time="${slot.time}" ${slot.state === "busy" || slot.state === "mine" ? "disabled" : ""}>
                            <span>${slot.time}</span>
                            <span class="slot-state-label">${slot.state === "blocked" ? "Bloq." : slot.state === "open" ? "Livre" : "Cliente"}</span>
                          </button>
                        `
                        )
                        .join("")
                    : `<p style="color: var(--text-secondary); grid-column: 1 / -1;">Data fechada (domingo ou passada).</p>`
                }
              </div>
            </div>
          </div>
        `;
      }

      container.innerHTML = `
        <div class="card" style="margin-bottom: 1.5rem; border-color: var(--border-brass); display:flex; align-items:center; justify-content:space-between; gap:1rem; flex-wrap:wrap;">
          <div style="display:flex; align-items:center; gap:1rem;">
            <div class="barber-monogram">${escapeHtml(barber.initials)}</div>
            <div>
              <span class="mono" style="color: var(--accent-brass);">PERFIL &amp; GESTÃO DO BARBEIRO</span>
              <h2 id="barberPanelHeading" style="margin:0.15rem 0; font-family: var(--font-display); font-size: 2rem;">${escapeHtml(barber.name)}</h2>
              <p style="margin:0; color: var(--text-secondary); font-size:0.86rem;">${escapeHtml(barber.roleTitle)} · ${escapeHtml(barber.email)}</p>
            </div>
          </div>
          <div style="display:flex; gap:0.55rem; flex-wrap:wrap;">
            <span class="tag tag-brass">${services.length} Serviços</span>
            <span class="tag tag-open">${appointments.length} Agendamentos</span>
          </div>
        </div>

        <div class="tabs-bar" role="tablist">
          <button type="button" class="tab-btn ${this.viewState.barberTab === "services" ? "is-active" : ""}" data-action="set-barber-tab" data-tab="services">Serviços &amp; Valores</button>
          <button type="button" class="tab-btn ${this.viewState.barberTab === "subscriptions" ? "is-active" : ""}" data-action="set-barber-tab" data-tab="subscriptions">Assinaturas &amp; Combos</button>
          <button type="button" class="tab-btn ${this.viewState.barberTab === "profile" ? "is-active" : ""}" data-action="set-barber-tab" data-tab="profile">Perfil do Barbeiro</button>
          <button type="button" class="tab-btn ${this.viewState.barberTab === "schedule" ? "is-active" : ""}" data-action="set-barber-tab" data-tab="schedule">Agenda &amp; Bloqueios</button>
        </div>

        ${tabHtml}
      `;
    }

    // ---------- Modal Google Auth ----------
    openGoogleAuthModal(pendingAction) {
      this.viewState.pendingActionAfterAuth = pendingAction || null;
      const backdrop = document.getElementById("modalBackdrop");
      const content = document.getElementById("modalContent");
      if (!backdrop || !content) return;

      content.innerHTML = `
        <div style="display:flex; align-items:center; gap:0.6rem; margin-bottom:0.6rem;">
          ${googleIconSvg()}
          <span class="mono" style="color: var(--accent-brass);">LOGIN COM GOOGLE</span>
        </div>
        <h3 id="modalTitle" style="margin:0 0 0.4rem; font-family: var(--font-display); font-size: 1.9rem;">Escolha uma conta Gmail</h3>
        <p style="margin:0 0 1.15rem; color: var(--text-secondary); font-size: 0.87rem;">Simulação interativa de autenticação OAuth Google para testar os fluxos de Cliente e Barbeiro.</p>

        <div class="list-stack" style="margin-bottom: 1.25rem;">
          <button type="button" class="google-account-option" data-action="demo-google-login" data-email="lucas.silva@gmail.com" data-name="Lucas Silva" data-role="client">
            <div style="display:flex; align-items:center; gap:0.75rem;">
              <span class="avatar-badge">LS</span>
              <div>
                <strong style="display:block; font-size:0.9rem;">Lucas Silva</strong>
                <span style="font-size:0.78rem; color: var(--text-secondary);">lucas.silva@gmail.com</span>
              </div>
            </div>
            <span class="tag tag-open">Cliente Gmail</span>
          </button>

          <button type="button" class="google-account-option" data-action="demo-google-login" data-email="rafael.mendes@gmail.com" data-name="Rafael Mendes" data-role="barber">
            <div style="display:flex; align-items:center; gap:0.75rem;">
              <span class="avatar-badge">RM</span>
              <div>
                <strong style="display:block; font-size:0.9rem;">Rafael Mendes</strong>
                <span style="font-size:0.78rem; color: var(--text-secondary);">rafael.mendes@gmail.com</span>
              </div>
            </div>
            <span class="tag tag-brass">Barbeiro Mestre</span>
          </button>
        </div>

        <form id="customGoogleLoginForm" class="form-stack" style="padding-top:1rem; border-top:1px solid var(--border-subtle);">
          <span class="mono" style="color: var(--text-secondary);">OU ENTRE COM OUTRO GMAIL</span>
          <div class="field">
            <label for="gName">Seu Nome</label>
            <input class="input" id="gName" name="name" placeholder="Ex: João Pedro" required />
          </div>
          <div class="field">
            <label for="gEmail">E-mail Google (@gmail.com)</label>
            <input class="input" id="gEmail" name="email" type="email" placeholder="seu.nome@gmail.com" required />
          </div>
          <div class="field">
            <label for="gRole">Tipo de Perfil</label>
            <select class="select" id="gRole" name="role">
              <option value="client">Cliente (Agendar &amp; Assinar)</option>
              <option value="barber">Barbeiro (Gerenciar Serviços &amp; Agenda)</option>
            </select>
          </div>
          <button type="submit" class="google-btn google-btn-full">
            ${googleIconSvg()}
            <span>Entrar com esta conta Google</span>
          </button>
        </form>
      `;

      backdrop.hidden = false;
    }

    closeModal() {
      const backdrop = document.getElementById("modalBackdrop");
      if (backdrop) backdrop.hidden = true;
    }
  }

  global.AppUI = AppUI;
  global.AppDateHelpers = { getMondayOfWeek, parseISODate };
})(window);
