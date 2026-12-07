/**
 * APPBAR // Orquestrador Principal
 * Inicializa MotionEngine, ShaderBackground, AppStore e delegação de eventos.
 */
(function (global) {
  "use strict";

  document.addEventListener("DOMContentLoaded", () => {
    const config = global.APP_CONFIG;
    const motion = new global.MotionEngine(config);
    const canvas = document.getElementById("shaderCanvas");
    const shader = new global.ShaderBackground(canvas, config, motion);
    const store = new global.AppStore(config);
    const ui = new global.AppUI(store, motion);

    motion.init();
    shader.init();

    // Sempre re-renderiza quando o estado muda
    store.subscribe(() => {
      ui.renderAll();
    });

    ui.renderAll();

    function runPendingAuthAction() {
      const fn = ui.viewState.pendingActionAfterAuth;
      ui.viewState.pendingActionAfterAuth = null;
      if (typeof fn === "function") {
        fn();
      }
    }

    function executeBooking() {
      const res = store.bookAppointment({
        barberId: ui.viewState.selectedBarberId,
        serviceId: ui.viewState.selectedServiceId,
        dateISO: ui.viewState.selectedDateISO,
        time: ui.viewState.selectedTime,
      });

      if (res.requireAuth) {
        ui.openGoogleAuthModal(() => executeBooking());
        return;
      }
      if (!res.ok) {
        ui.toast(res.error);
        return;
      }
      ui.viewState.selectedTime = null;
      ui.toast("Horário confirmado! Veja os detalhes no seu perfil Gmail.");
    }

    function executePlanSubscription(subId) {
      const res = store.subscribePlan(subId);
      if (res.requireAuth) {
        ui.openGoogleAuthModal(() => executePlanSubscription(subId));
        return;
      }
      if (!res.ok) {
        ui.toast(res.error || "Não foi possível assinar.");
        return;
      }
      ui.toast(`Assinatura "${res.plan.name}" ativada na sua conta Gmail!`);
    }

    function executeProductAction(productId, mode) {
      const res = store.buyOrSubscribeProduct(productId, mode);
      if (res.requireAuth) {
        ui.openGoogleAuthModal(() => executeProductAction(productId, mode));
        return;
      }
      if (!res.ok) {
        ui.toast(res.error || "Erro ao processar produto.");
        return;
      }
      const msg =
        mode === "monthly"
          ? `Assinatura mensal de "${res.product.name}" ativada!`
          : `Compra de "${res.product.name}" registrada no seu perfil!`;
      ui.toast(msg);
    }

    // ---------- Delegação de Cliques ----------
    document.addEventListener("click", (event) => {
      const navTrigger = event.target.closest("[data-nav]");
      if (navTrigger && !event.target.closest("[data-action]")) {
        ui.setActiveView(navTrigger.dataset.nav);
        return;
      }

      if (event.target.id === "roleQuickSwitch" || event.target.closest("#roleQuickSwitch")) {
        const user = store.quickSwitchRole();
        ui.toast(
          user.role === "barber"
            ? `Alternado para Barbeiro (${user.name})`
            : `Alternado para Cliente Gmail (${user.email})`
        );
        if (user.role === "barber") {
          ui.setActiveView("barbeiro");
        } else if (ui.viewState.activeView === "barbeiro") {
          ui.setActiveView("perfil");
        }
        return;
      }

      if (event.target.id === "resetDemoBtn") {
        store.resetDemo();
        ui.toast("Dados iniciais restaurados.");
        return;
      }

      if (event.target.id === "modalCloseBtn" || event.target.id === "modalBackdrop") {
        ui.closeModal();
        return;
      }

      const actionEl = event.target.closest("[data-action]");
      if (!actionEl) return;

      const action = actionEl.dataset.action;

      switch (action) {
        case "open-google-auth":
          ui.openGoogleAuthModal(null);
          break;

        case "demo-google-login": {
          const res = store.loginWithGoogle({
            email: actionEl.dataset.email,
            name: actionEl.dataset.name,
            role: actionEl.dataset.role,
          });
          if (res.ok) {
            ui.closeModal();
            ui.toast(`Conectado como ${res.user.email}`);
            runPendingAuthAction();
          }
          break;
        }

        case "logout":
          store.logout();
          ui.toast("Sessão encerrada.");
          break;

        case "filter-category":
          ui.viewState.exploreCategory = actionEl.dataset.category;
          ui.renderExplore();
          motion.refreshMagneticTargets();
          break;

        case "quick-pick-slot":
          ui.viewState.selectedBarberId = actionEl.dataset.barber;
          ui.viewState.selectedTime = actionEl.dataset.time;
          ui.setActiveView("agenda");
          break;

        case "book-with-barber":
          ui.viewState.selectedBarberId = actionEl.dataset.barber;
          ui.viewState.selectedTime = null;
          ui.setActiveView("agenda");
          break;

        case "select-service-to-book": {
          const srv = store.getServiceById(actionEl.dataset.service);
          if (srv) {
            ui.viewState.selectedServiceId = srv.id;
            if (srv.barberId) ui.viewState.selectedBarberId = srv.barberId;
          }
          ui.viewState.selectedTime = null;
          ui.setActiveView("agenda");
          break;
        }

        case "set-cal-mode":
          ui.viewState.calendarMode = actionEl.dataset.mode;
          ui.renderBookingWorkspace();
          break;

        case "cal-prev":
          if (ui.viewState.calendarMode === "week") {
            ui.viewState.weekAnchorDate = global.AppDateUtils.addDays(
              ui.viewState.weekAnchorDate,
              -7
            );
          } else {
            const cur = ui.viewState.monthCursor;
            ui.viewState.monthCursor = new Date(cur.getFullYear(), cur.getMonth() - 1, 1);
          }
          ui.renderBookingWorkspace();
          break;

        case "cal-next":
          if (ui.viewState.calendarMode === "week") {
            ui.viewState.weekAnchorDate = global.AppDateUtils.addDays(
              ui.viewState.weekAnchorDate,
              7
            );
          } else {
            const cur = ui.viewState.monthCursor;
            ui.viewState.monthCursor = new Date(cur.getFullYear(), cur.getMonth() + 1, 1);
          }
          ui.renderBookingWorkspace();
          break;

        case "select-cal-date":
          ui.viewState.selectedDateISO = actionEl.dataset.date;
          ui.viewState.selectedTime = null;
          ui.renderBookingWorkspace();
          break;

        case "pick-time-slot":
          ui.viewState.selectedTime = actionEl.dataset.time;
          ui.renderBookingWorkspace();
          motion.refreshMagneticTargets();
          break;

        case "confirm-booking":
          executeBooking();
          break;

        case "subscribe-plan":
          executePlanSubscription(actionEl.dataset.sub);
          break;

        case "buy-product":
          executeProductAction(actionEl.dataset.product, actionEl.dataset.mode);
          break;

        case "set-profile-tab":
          ui.viewState.profileTab = actionEl.dataset.tab;
          ui.renderUserProfile();
          break;

        case "cancel-appointment":
          if (store.cancelAppointment(actionEl.dataset.id)) {
            ui.toast("Agendamento cancelado e horário liberado na agenda.");
          }
          break;

        case "cancel-user-plan":
          if (store.cancelUserPlan()) {
            ui.toast("Assinatura do clube cancelada.");
          }
          break;

        case "toggle-product-order":
          if (store.toggleProductOrderStatus(actionEl.dataset.id)) {
            ui.toast("Status da assinatura do produto atualizado.");
          }
          break;

        case "set-barber-tab":
          ui.viewState.barberTab = actionEl.dataset.tab;
          ui.renderBarberPanel();
          motion.refreshMagneticTargets();
          break;

        case "save-service-price": {
          const id = actionEl.dataset.id;
          const input = document.querySelector(`[data-price-input="${id}"]`);
          if (input && store.updateServicePrice(id, input.value)) {
            ui.toast("Valor do serviço atualizado em todo o app!");
          } else {
            ui.toast("Informe um valor válido maior que zero.");
          }
          break;
        }

        case "delete-service":
          if (store.deleteService(actionEl.dataset.id)) {
            ui.toast("Serviço removido do catálogo.");
          }
          break;

        case "delete-sub":
          if (store.deleteSubscription(actionEl.dataset.id)) {
            ui.toast("Plano de assinatura removido.");
          }
          break;

        case "toggle-block-slot":
          store.toggleBlockSlot(
            actionEl.dataset.barber,
            actionEl.dataset.date,
            actionEl.dataset.time
          );
          ui.toast("Disponibilidade do horário atualizada.");
          break;

        default:
          break;
      }
    });

    // ---------- Delegação de Change (Selects & Date) ----------
    document.addEventListener("change", (event) => {
      const el = event.target;
      if (!el || !el.dataset.action) return;

      switch (el.dataset.action) {
        case "change-booking-barber":
          ui.viewState.selectedBarberId = el.value;
          ui.viewState.selectedTime = null;
          ui.renderBookingWorkspace();
          break;

        case "change-booking-service":
          ui.viewState.selectedServiceId = el.value;
          ui.renderBookingWorkspace();
          break;

        case "change-barber-block-date":
          if (el.value) {
            ui.viewState.barberScheduleDateISO = el.value;
            ui.renderBarberPanel();
          }
          break;

        default:
          break;
      }
    });

    // ---------- Delegação de Formulários ----------
    document.addEventListener("submit", (event) => {
      const form = event.target;
      if (!form || !form.id) return;
      event.preventDefault();

      if (form.id === "customGoogleLoginForm") {
        const fd = new FormData(form);
        const res = store.loginWithGoogle({
          name: fd.get("name"),
          email: fd.get("email"),
          role: fd.get("role"),
        });
        if (!res.ok) {
          ui.toast(res.error);
          return;
        }
        ui.closeModal();
        ui.toast(`Bem-vindo, ${res.user.name} (${res.user.email})`);
        runPendingAuthAction();
        return;
      }

      if (form.id === "barberAddServiceForm") {
        const fd = new FormData(form);
        const res = store.addService({
          name: fd.get("name"),
          category: fd.get("category"),
          barberId: fd.get("barberId"),
          price: fd.get("price"),
          durationMin: fd.get("durationMin"),
          description: fd.get("description"),
        });
        if (!res.ok) {
          ui.toast(res.error);
          return;
        }
        ui.toast(`Serviço "${res.service.name}" adicionado ao catálogo!`);
        return;
      }

      if (form.id === "barberAddSubForm") {
        const fd = new FormData(form);
        const checkedServices = Array.from(
          form.querySelectorAll('input[name="comboService"]:checked')
        );
        const comboItems = checkedServices.map((cb) => {
          const qtyInput = form.querySelector(`[data-combo-qty="${cb.value}"]`);
          const qty = Math.max(1, Number(qtyInput ? qtyInput.value : 1) || 1);
          return { serviceId: cb.value, qty };
        });

        const res = store.addSubscription({
          name: fd.get("name"),
          monthlyPrice: fd.get("monthlyPrice"),
          description: fd.get("description"),
          featured: fd.get("featured") === "on",
          comboItems,
        });
        if (!res.ok) {
          ui.toast(res.error);
          return;
        }
        ui.toast(`Assinatura "${res.subscription.name}" criada com combo!`);
        return;
      }

      if (form.id === "barberProfileForm") {
        const fd = new FormData(form);
        const specs = String(fd.get("specialties") || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

        store.updateBarberProfile(fd.get("barberId"), {
          name: String(fd.get("name") || "").trim(),
          roleTitle: String(fd.get("roleTitle") || "").trim(),
          experienceYears: Number(fd.get("experienceYears")) || 5,
          specialties: specs,
          bio: String(fd.get("bio") || "").trim(),
        });
        ui.toast("Perfil do barbeiro atualizado!");
      }
    });

    // Fecha modal com Escape
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        ui.closeModal();
      }
    });

    // Limpeza explícita ao descarregar página
    global.addEventListener("beforeunload", () => {
      shader.dispose();
      motion.dispose();
    });
  });
})(window);
