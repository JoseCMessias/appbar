/**
 * APPBAR // Store Reativo com Persistência em localStorage
 * Gerencia Barbeiros, Serviços, Assinaturas (Combos), Produtos, Perfis Gmail e Agenda Semana/Mês.
 */
(function (global) {
  "use strict";

  function toISODate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function addDays(baseDate, days) {
    const copy = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
    copy.setDate(copy.getDate() + days);
    return copy;
  }

  function nextOpenDayISO(startOffset) {
    const today = new Date();
    let d = addDays(today, startOffset);
    while (global.APP_CONFIG.studio.closedWeekdays.includes(d.getDay())) {
      d = addDays(d, 1);
    }
    return toISODate(d);
  }

  function createInitialState() {
    const d0 = nextOpenDayISO(0);
    const d1 = nextOpenDayISO(1);
    const d2 = nextOpenDayISO(2);
    const d4 = nextOpenDayISO(4);

    return {
      barbers: [
        {
          id: "barb-rafael",
          name: "Rafael Mendes",
          initials: "RM",
          roleTitle: "Master Barber & Fundador",
          experienceYears: 11,
          rating: 4.98,
          email: "rafael.mendes@gmail.com",
          bio: "Especialista em visagismo clássico, corte na tesoura e ritual de barba com toalha quente e navalha japonesa.",
          specialties: ["Visagismo", "Tesoura Clássica", "Barba Terapia"],
        },
        {
          id: "barb-eduardo",
          name: "Eduardo Vasconcelos",
          initials: "EV",
          roleTitle: "Senior Fade & Contour",
          experienceYears: 7,
          rating: 4.94,
          email: "eduardo.v@gmail.com",
          bio: "Precisão cirúrgica em degradês limpos, acabamentos geométricos e finalização matte editorial.",
          specialties: ["Skin Fade", "Navalhado", "Finalização"],
        },
        {
          id: "barb-caua",
          name: "Cauã Nogueira",
          initials: "CN",
          roleTitle: "Barber & Grooming Specialist",
          experienceYears: 5,
          rating: 4.91,
          email: "caua.nogueira@gmail.com",
          bio: "Foco em cabelos texturizados, tratamento capilar botânico e design de barba sob medida.",
          specialties: ["Texturização", "Hidratação", "Design de Barba"],
        },
      ],
      services: [
        {
          id: "srv-corte-atelier",
          name: "Corte Atelier (Tesoura & Máquina)",
          category: "Cortes",
          durationMin: 45,
          price: 85,
          barberId: "barb-rafael",
          description: "Consultoria de visagismo, lavagem relaxante, corte de precisão e finalização com pomada argila.",
        },
        {
          id: "srv-skin-fade",
          name: "Skin Fade Editorial",
          category: "Cortes",
          durationMin: 45,
          price: 75,
          barberId: "barb-eduardo",
          description: "Transição gradual limpa na zero/shaver com alinhamento frontal a navalha.",
        },
        {
          id: "srv-barba-terapia",
          name: "Barba Terapia & Toalha Quente",
          category: "Barba",
          durationMin: 35,
          price: 65,
          barberId: "barb-rafael",
          description: "Óleos essenciais, vaporizador com toalha quente, navalha descartável e balm calmante.",
        },
        {
          id: "srv-sobrancelha",
          name: "Design de Sobrancelha Masculina",
          category: "Barba",
          durationMin: 15,
          price: 30,
          barberId: "barb-caua",
          description: "Limpeza natural na pinça e navalha respeitando a simetria do rosto.",
        },
        {
          id: "srv-ritual-completo",
          name: "Ritual Completo (Corte + Barba + Ozônio)",
          category: "Combos & Rituais",
          durationMin: 75,
          price: 135,
          barberId: "barb-rafael",
          description: "Experiência completa APPBAR com esfoliação facial, massagem craniana e drink cortesia.",
        },
      ],
      subscriptions: [
        {
          id: "sub-essencial",
          name: "Clube Navalha Essencial",
          description: "Ideal para manter o alinhamento impecável durante todo o mês.",
          monthlyPrice: 149,
          featured: false,
          badge: "Mensal",
          comboItems: [
            { serviceId: "srv-corte-atelier", qty: 2 },
            { serviceId: "srv-sobrancelha", qty: 1 },
          ],
        },
        {
          id: "sub-black",
          name: "AppBar Reserve Ilimitado",
          description: "Nosso combo assinatura: frequência quinzenal ou semanal com ritual completo.",
          monthlyPrice: 269,
          featured: true,
          badge: "Mais Assinado",
          comboItems: [
            { serviceId: "srv-corte-atelier", qty: 4 },
            { serviceId: "srv-barba-terapia", qty: 4 },
            { serviceId: "srv-sobrancelha", qty: 2 },
          ],
        },
        {
          id: "sub-barba",
          name: "Plano Barba Impecável",
          description: "Cuidado contínuo com toalha quente, hidratação e contorno semanal.",
          monthlyPrice: 189,
          featured: false,
          badge: "Barba",
          comboItems: [{ serviceId: "srv-barba-terapia", qty: 4 }],
        },
      ],
      products: [
        {
          id: "prod-pomada-matte",
          name: "Pomada Argila Vulcânica Matte",
          subtitle: "Fixação média-alta · 85g",
          description: "Textura seca sem brilho artificial. Fórmula solúvel em água com argila bentonítica.",
          price: 78,
          subscriptionPrice: 64,
          badge: "Best-seller",
        },
        {
          id: "prod-oleo-cedro",
          name: "Óleo Botânico Cedro & Bergamota",
          subtitle: "Nutrição profunda · 30ml",
          description: "Blend prensado a frio de jojoba, argan e cedro atlas para maciez imediata da barba.",
          price: 89,
          subscriptionPrice: 74,
          badge: "Botânico",
        },
        {
          id: "prod-balm-pos",
          name: "Balm Pós-Barba Calmante",
          subtitle: "Alívio térmico · 100ml",
          description: "Pantenol, bisabolol e menta suave para fechar poros e evitar irritação pós-navalha.",
          price: 72,
          subscriptionPrice: 59,
          badge: "Uso Diário",
        },
        {
          id: "prod-kit-grooming",
          name: "Kit Pente Madeira + Escova Javali",
          subtitle: "Edição Atelier",
          description: "Ferramentas antiestáticas em madeira de nogueira para modelagem e alinhamento.",
          price: 139,
          subscriptionPrice: 115,
          badge: "Atelier",
        },
      ],
      users: {
        "lucas.silva@gmail.com": {
          name: "Lucas Silva",
          email: "lucas.silva@gmail.com",
          role: "client",
          initials: "LS",
          activePlanId: "sub-essencial",
          planStartedAt: d0,
          productOrders: [
            {
              id: "ord-demo-1",
              productId: "prod-pomada-matte",
              mode: "monthly",
              price: 64,
              status: "Ativa (30 dias)",
              createdAt: d0,
            },
          ],
        },
        "rafael.mendes@gmail.com": {
          name: "Rafael Mendes",
          email: "rafael.mendes@gmail.com",
          role: "barber",
          initials: "RM",
          barberId: "barb-rafael",
          activePlanId: null,
          planStartedAt: null,
          productOrders: [],
        },
      },
      appointments: [
        {
          id: "apt-1",
          dateISO: d0,
          time: "10:30",
          barberId: "barb-rafael",
          serviceId: "srv-corte-atelier",
          pricePaid: 0,
          coveredByPlan: true,
          clientEmail: "lucas.silva@gmail.com",
          clientName: "Lucas Silva",
          status: "confirmado",
        },
        {
          id: "apt-2",
          dateISO: d0,
          time: "14:15",
          barberId: "barb-rafael",
          serviceId: "srv-ritual-completo",
          pricePaid: 135,
          coveredByPlan: false,
          clientEmail: "andre.ferreira@gmail.com",
          clientName: "André Ferreira",
          status: "confirmado",
        },
        {
          id: "apt-3",
          dateISO: d1,
          time: "11:15",
          barberId: "barb-rafael",
          serviceId: "srv-barba-terapia",
          pricePaid: 65,
          coveredByPlan: false,
          clientEmail: "bruno.rocha@gmail.com",
          clientName: "Bruno Rocha",
          status: "confirmado",
        },
        {
          id: "apt-4",
          dateISO: d2,
          time: "16:30",
          barberId: "barb-eduardo",
          serviceId: "srv-skin-fade",
          pricePaid: 75,
          coveredByPlan: false,
          clientEmail: "lucas.silva@gmail.com",
          clientName: "Lucas Silva",
          status: "confirmado",
        },
        {
          id: "apt-5",
          dateISO: d4,
          time: "18:00",
          barberId: "barb-rafael",
          serviceId: "srv-corte-atelier",
          pricePaid: 85,
          coveredByPlan: false,
          clientEmail: "gabriel.lima@gmail.com",
          clientName: "Gabriel Lima",
          status: "confirmado",
        },
      ],
      blockedSlots: {},
      session: {
        currentUserEmail: "lucas.silva@gmail.com",
      },
    };
  }

  class AppStore {
    constructor(config) {
      this.cfg = config.studio;
      this.listeners = new Set();
      this.state = this._load();
    }

    _load() {
      try {
        const raw = global.localStorage.getItem(this.cfg.storageKey);
        if (!raw) return createInitialState();
        const parsed = JSON.parse(raw);
        if (!parsed || !Array.isArray(parsed.services) || !Array.isArray(parsed.barbers)) {
          return createInitialState();
        }
        return parsed;
      } catch (err) {
        return createInitialState();
      }
    }

    _save() {
      try {
        global.localStorage.setItem(this.cfg.storageKey, JSON.stringify(this.state));
      } catch (err) {
        // Ignora erro de quota caso navegador restrinja localStorage
      }
      this._notify();
    }

    subscribe(fn) {
      this.listeners.add(fn);
      return () => this.listeners.delete(fn);
    }

    _notify() {
      this.listeners.forEach((fn) => fn(this.state));
    }

    resetDemo() {
      this.state = createInitialState();
      this._save();
    }

    getCurrentUser() {
      const email = this.state.session.currentUserEmail;
      return email ? this.state.users[email] || null : null;
    }

    getPrimaryBarber() {
      const user = this.getCurrentUser();
      if (user && user.role === "barber" && user.barberId) {
        return this.state.barbers.find((b) => b.id === user.barberId) || this.state.barbers[0];
      }
      return this.state.barbers[0];
    }

    getServiceById(id) {
      return this.state.services.find((s) => s.id === id) || null;
    }

    getBarberById(id) {
      return this.state.barbers.find((b) => b.id === id) || null;
    }

    getSubscriptionById(id) {
      return this.state.subscriptions.find((s) => s.id === id) || null;
    }

    getProductById(id) {
      return this.state.products.find((p) => p.id === id) || null;
    }

    // ---------- Auth Google (Simulado) ----------
    loginWithGoogle({ name, email, role }) {
      const cleanEmail = String(email || "").trim().toLowerCase();
      if (!cleanEmail || !cleanEmail.includes("@")) {
        return { ok: false, error: "Informe um e-mail Gmail válido." };
      }

      const existing = this.state.users[cleanEmail];
      const cleanName =
        String(name || "").trim() ||
        cleanEmail
          .split("@")[0]
          .replace(/[._-]/g, " ")
          .replace(/\b\w/g, (c) => c.toUpperCase());

      const initials = cleanName
        .split(/\s+/)
        .slice(0, 2)
        .map((p) => p[0] || "")
        .join("")
        .toUpperCase() || "G";

      if (existing) {
        if (role && existing.role !== role) {
          existing.role = role;
          if (role === "barber" && !existing.barberId) {
            existing.barberId = this.state.barbers[0].id;
          }
        }
        this.state.session.currentUserEmail = cleanEmail;
      } else {
        this.state.users[cleanEmail] = {
          name: cleanName,
          email: cleanEmail,
          role: role === "barber" ? "barber" : "client",
          initials,
          barberId: role === "barber" ? this.state.barbers[0].id : undefined,
          activePlanId: null,
          planStartedAt: null,
          productOrders: [],
        };
        this.state.session.currentUserEmail = cleanEmail;
      }

      this._save();
      return { ok: true, user: this.getCurrentUser() };
    }

    logout() {
      this.state.session.currentUserEmail = null;
      this._save();
    }

    quickSwitchRole() {
      const current = this.getCurrentUser();
      if (current && current.role === "barber") {
        this.state.session.currentUserEmail = "lucas.silva@gmail.com";
      } else {
        this.state.session.currentUserEmail = "rafael.mendes@gmail.com";
      }
      this._save();
      return this.getCurrentUser();
    }

    // ---------- Agenda & Disponibilidade Semana / Mês ----------
    isDateClosed(dateISO) {
      const [y, m, d] = dateISO.split("-").map(Number);
      const dt = new Date(y, m - 1, d);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (dt < today) return true;
      return this.cfg.closedWeekdays.includes(dt.getDay());
    }

    getDaySlotsStatus(barberId, dateISO, viewerEmail) {
      if (this.isDateClosed(dateISO)) {
        return [];
      }

      return this.cfg.slots.map((time) => {
        const blockKey = `${barberId}|${dateISO}|${time}`;
        if (this.state.blockedSlots[blockKey]) {
          return { time, state: "blocked", appointment: null };
        }
        const apt = this.state.appointments.find(
          (a) =>
            a.status === "confirmado" &&
            a.barberId === barberId &&
            a.dateISO === dateISO &&
            a.time === time
        );
        if (apt) {
          const isMine = Boolean(viewerEmail && apt.clientEmail === viewerEmail);
          return {
            time,
            state: isMine ? "mine" : "busy",
            appointment: apt,
          };
        }
        return { time, state: "open", appointment: null };
      });
    }

    getAvailableSlotsCount(barberId, dateISO) {
      const statuses = this.getDaySlotsStatus(barberId, dateISO, null);
      if (!statuses.length) return { open: 0, total: 0, closed: true };
      const open = statuses.filter((s) => s.state === "open").length;
      return { open, total: statuses.length, closed: false };
    }

    doesPlanCoverService(user, serviceId) {
      if (!user || !user.activePlanId) return false;
      const plan = this.getSubscriptionById(user.activePlanId);
      if (!plan) return false;
      return plan.comboItems.some((item) => item.serviceId === serviceId && item.qty > 0);
    }

    bookAppointment({ barberId, serviceId, dateISO, time }) {
      const user = this.getCurrentUser();
      if (!user) {
        return { ok: false, requireAuth: true, error: "Entre com sua conta Google para agendar." };
      }
      const service = this.getServiceById(serviceId);
      const barber = this.getBarberById(barberId);
      if (!service || !barber) {
        return { ok: false, error: "Selecione um barbeiro e um serviço válidos." };
      }
      if (this.isDateClosed(dateISO)) {
        return { ok: false, error: "Esta data não possui atendimento disponível." };
      }

      const daySlots = this.getDaySlotsStatus(barberId, dateISO, user.email);
      const slotInfo = daySlots.find((s) => s.time === time);
      if (!slotInfo || slotInfo.state !== "open") {
        return { ok: false, error: "Horário indisponível. Escolha outro horário livre." };
      }

      const covered = this.doesPlanCoverService(user, serviceId);
      const newApt = {
        id: `apt-${Date.now()}`,
        dateISO,
        time,
        barberId,
        serviceId,
        pricePaid: covered ? 0 : Number(service.price),
        coveredByPlan: covered,
        clientEmail: user.email,
        clientName: user.name,
        status: "confirmado",
      };

      this.state.appointments.push(newApt);
      this._save();
      return { ok: true, appointment: newApt };
    }

    cancelAppointment(appointmentId) {
      const idx = this.state.appointments.findIndex((a) => a.id === appointmentId);
      if (idx === -1) return false;
      this.state.appointments.splice(idx, 1);
      this._save();
      return true;
    }

    toggleBlockSlot(barberId, dateISO, time) {
      const key = `${barberId}|${dateISO}|${time}`;
      if (this.state.blockedSlots[key]) {
        delete this.state.blockedSlots[key];
      } else {
        this.state.blockedSlots[key] = true;
      }
      this._save();
    }

    // ---------- Assinaturas & Produtos (Cliente Gmail) ----------
    subscribePlan(subId) {
      const user = this.getCurrentUser();
      if (!user) {
        return { ok: false, requireAuth: true };
      }
      const plan = this.getSubscriptionById(subId);
      if (!plan) return { ok: false, error: "Plano não encontrado." };

      user.activePlanId = plan.id;
      user.planStartedAt = toISODate(new Date());
      this._save();
      return { ok: true, plan };
    }

    cancelUserPlan() {
      const user = this.getCurrentUser();
      if (!user) return false;
      user.activePlanId = null;
      user.planStartedAt = null;
      this._save();
      return true;
    }

    buyOrSubscribeProduct(productId, mode) {
      const user = this.getCurrentUser();
      if (!user) {
        return { ok: false, requireAuth: true };
      }
      const product = this.getProductById(productId);
      if (!product) return { ok: false, error: "Produto não encontrado." };

      const isSub = mode === "monthly";
      const order = {
        id: `ord-${Date.now()}`,
        productId: product.id,
        mode: isSub ? "monthly" : "once",
        price: isSub ? product.subscriptionPrice : product.price,
        status: isSub ? "Ativa (30 dias)" : "Pedido confirmado",
        createdAt: toISODate(new Date()),
      };
      if (!Array.isArray(user.productOrders)) {
        user.productOrders = [];
      }
      user.productOrders.unshift(order);
      this._save();
      return { ok: true, order, product };
    }

    toggleProductOrderStatus(orderId) {
      const user = this.getCurrentUser();
      if (!user || !Array.isArray(user.productOrders)) return false;
      const ord = user.productOrders.find((o) => o.id === orderId);
      if (!ord || ord.mode !== "monthly") return false;
      ord.status = ord.status.startsWith("Ativa") ? "Pausada" : "Ativa (30 dias)";
      this._save();
      return true;
    }

    // ---------- Painel do Barbeiro ----------
    updateBarberProfile(barberId, patch) {
      const barber = this.getBarberById(barberId);
      if (!barber) return false;
      Object.assign(barber, patch);
      if (patch.name) {
        barber.initials = patch.name
          .split(/\s+/)
          .slice(0, 2)
          .map((p) => p[0] || "")
          .join("")
          .toUpperCase();
      }
      this._save();
      return true;
    }

    addService({ name, category, durationMin, price, description, barberId }) {
      const cleanName = String(name || "").trim();
      const numPrice = Number(price);
      const numDuration = Number(durationMin) || 40;
      if (!cleanName || Number.isNaN(numPrice) || numPrice <= 0) {
        return { ok: false, error: "Preencha nome e valor válido para o serviço." };
      }
      const service = {
        id: `srv-${Date.now()}`,
        name: cleanName,
        category: category || "Cortes",
        durationMin: numDuration,
        price: numPrice,
        barberId: barberId || this.state.barbers[0].id,
        description: String(description || "").trim() || "Serviço personalizado criado pelo barbeiro.",
      };
      this.state.services.unshift(service);
      this._save();
      return { ok: true, service };
    }

    updateServicePrice(serviceId, newPrice) {
      const srv = this.getServiceById(serviceId);
      const val = Number(newPrice);
      if (!srv || Number.isNaN(val) || val <= 0) return false;
      srv.price = val;
      this._save();
      return true;
    }

    deleteService(serviceId) {
      const idx = this.state.services.findIndex((s) => s.id === serviceId);
      if (idx === -1) return false;
      this.state.services.splice(idx, 1);
      // Remove também referências em combos de assinaturas
      this.state.subscriptions.forEach((sub) => {
        sub.comboItems = sub.comboItems.filter((item) => item.serviceId !== serviceId);
      });
      this._save();
      return true;
    }

    addSubscription({ name, description, monthlyPrice, featured, comboItems }) {
      const cleanName = String(name || "").trim();
      const price = Number(monthlyPrice);
      if (!cleanName || Number.isNaN(price) || price <= 0) {
        return { ok: false, error: "Informe o nome e o valor mensal da assinatura." };
      }
      if (!Array.isArray(comboItems) || comboItems.length === 0) {
        return { ok: false, error: "Selecione ao menos um serviço para compor o combo da assinatura." };
      }

      const sub = {
        id: `sub-${Date.now()}`,
        name: cleanName,
        description:
          String(description || "").trim() ||
          "Combo exclusivo configurado pelo barbeiro.",
        monthlyPrice: price,
        featured: Boolean(featured),
        badge: featured ? "Destaque" : "Novo Plano",
        comboItems,
      };
      this.state.subscriptions.unshift(sub);
      this._save();
      return { ok: true, subscription: sub };
    }

    deleteSubscription(subId) {
      const idx = this.state.subscriptions.findIndex((s) => s.id === subId);
      if (idx === -1) return false;
      this.state.subscriptions.splice(idx, 1);
      this._save();
      return true;
    }
  }

  global.AppStore = AppStore;
  global.AppDateUtils = { toISODate, addDays };
})(window);
