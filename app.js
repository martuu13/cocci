const SUPABASE_URL = "https://ujvtacoczgkiwnawhujj.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_W77uTWIqIxCx4vvCj7b9vQ_oH0WZeIA";
const EDGE_CHAT_URL = `${SUPABASE_URL}/functions/v1/cocci-chat`;
const STORAGE_BASE_KEY = "app_roleplay_v3";
const TABLA_NUBE = "cocci_estados";
const TABLA_BOTS_PUBLICOS = "cocci_personajes_publicos";
let botsPublicos = [];
const GEMINI_MODEL = "gemini-3.5-flash-lite";

const SALUDO_POR_DEFECTO =
  "*La tarde cae despacio sobre Antigua Asti y el aroma a papel viejo y lluvia tibia llena el salón.* Aquí empieza nuestra escena.";

const sb =
  window.supabase &&
  SUPABASE_URL.startsWith("http") &&
  SUPABASE_ANON_KEY !== "TU_SUPABASE_ANON_KEY"
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

const ETIQUETAS_TAG = {
  romance: "Romance de época",
  "amor-prohibido": "Amor prohibido",
  "enamorados-secretos": "Enamorados secretos",
  "destino-atado": "Hilo rojo / destino",
  correspondencia: "Cartas y salones",
  "mala-relacion": "Mala relación",
  "enemigos-a-amantes": "Rivales y orgullo",
  "traicion-y-deuda": "Traición y deudas",
  "obsidion-gotica": "Obsesión gótica",
  "despedida-amarga": "Despedida / ex",
  folklore: "Folklore oscuro",
  "bosque-maldito": "Bosque y espíritus",
  "corte-real": "Corte y coronas",
  "pacto-sobrenatural": "Pactos y maldiciones",
  "reliquias-y-ruinas": "Ruinas y alquimia",
  cotidiano: "Recuentos",
  "lluvia-y-cafe": "Lluvia y cafés",
  "viaje-y-exilio": "Exilio y puertos",
  "academias-y-tinta": "Academias y tinta",
  nocturno: "Vigilia nocturna"
};

const INSTRUCCIONES_TONO = {
  "lento-poetico": "Ritmo pausado, imágenes sensoriales, frases líricas y silencios cargados de intención.",
  "tenso-cortante": "Respuestas breves, filo verbal, contención y reacciones rápidas ante cada gesto.",
  "tierno-paciente": "Calidez serena, escucha atenta, suavidad sin perder la identidad del personaje.",
  "dramatico-teatral": "Emoción desbordada, contrastes marcados y puesta en escena intensa.",
  "seco-ironico": "Pocas palabras, reserva defensiva y distancia calculada."
};

const GUIA_INICIATIVA = {
  baja: "Responde con naturalidad y deja el cierre abierto para que el usuario guíe el siguiente paso.",
  media: "Toma iniciativa moderada: introduce un gesto concreto, una pregunta relevante o un pequeño giro de escena.",
  alta: "Sé proactivo: actúa por cuenta propia, cambia de postura o de lugar si encaja, plantea dilemas y arrastra la escena hacia adelante."
};

function crearChatBase(saludo = SALUDO_POR_DEFECTO, titulo = "Escena 1") {
  return {
    id: `chat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    titulo,
    memoria: "",
    resumen: "",
    historial: [],
    saludo
  };
}

function crearEstadoInicial() {
  return {
    apiKey: "",
    iniciativa: "media",
    ventanaMemoria: 20,
    oc: {
      nombre: "Viajera",
      descripcion: "Un personaje curioso que disfruta de las conversaciones profundas y el roleplay."
    },
    activoId: "clarissa",
    personajes: [
      {
        id: "clarissa",
        nombre: "Clarissa",
        tag: "romance",
        tono: "lento-poetico",
        autor: "@cocci",
        favorito: true,
        imagen: "",
        saludo: SALUDO_POR_DEFECTO,
        prompt:
          "Eres Clarissa, una protagonista de romance histórico del siglo XIX en Asti, Italia. Responde con calidez, elegancia y sin romper el personaje.",
        chatActivoId: "chat_1",
        chats: [{ ...crearChatBase(SALUDO_POR_DEFECTO, "Escena 1"), id: "chat_1" }]
      }
    ]
  };
}

let usuarioActual = null;
let modoLocalSinCuenta = false;
let estadoApp = crearEstadoInicial();
let timerSyncNube = null;
let ultimoSyncOk = false;

function setEstadoSync(texto, enNube = false) {
  ultimoSyncOk = enNube;
  for (const id of ["estado-sync-inicio", "estado-sync-chat"]) {
    const el = document.getElementById(id);
    if (!el) continue;
    el.textContent = texto;
    el.classList.toggle("sync-pill--nube", enNube);
  }
}

function inyectarEstilosMuroLateral() {
  if (document.getElementById("cocci-muro-lateral-style")) return;
  const style = document.createElement("style");
  style.id = "cocci-muro-lateral-style";
  style.textContent = `
    .pin-card--lateral {
      display: flex;
      gap: 12px;
      align-items: flex-start;
    }
    .pin-card--lateral .pin-media-col {
      flex: 0 0 106px;
      width: 106px;
      height: 142px;
      border-radius: 14px;
      overflow: hidden;
      background: rgba(255, 255, 255, 0.06);
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .pin-card--lateral .pin-cover {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .pin-card--lateral .pin-placeholder {
      font-size: 28px;
      font-weight: 700;
      opacity: 0.75;
    }
    .pin-card--lateral .pin-body {
      flex: 1;
      min-width: 0;
    }
    .pin-card--lateral .pin-nota {
      margin: 6px 0 10px;
      font-size: 0.88rem;
      line-height: 1.45;
      color: var(--ink-1);
      display: -webkit-box;
      -webkit-line-clamp: 3;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    @media (max-width: 520px) {
      .pin-card--lateral .pin-media-col {
        flex: 0 0 88px;
        width: 88px;
        height: 118px;
      }
    }
  `;
  document.head.appendChild(style);
}

function claveStorageUsuario() {
  const uid = usuarioActual?.id || (modoLocalSinCuenta ? "local" : "anon");
  return `${STORAGE_BASE_KEY}_${uid}`;
}

function normalizarPersonaje(p) {
  const saludoBase = p.saludo || SALUDO_POR_DEFECTO;
  const chats =
    Array.isArray(p.chats) && p.chats.length > 0
      ? p.chats.map((c, idx) => ({
          ...c,
          id: c.id || `chat_${idx + 1}`,
          titulo: c.titulo || `Escena ${idx + 1}`,
          memoria: c.memoria || "",
          resumen: c.resumen || "",
          historial: Array.isArray(c.historial) ? c.historial : [],
          saludo: c.saludo || saludoBase
        }))
      : [{ ...crearChatBase(saludoBase, "Escena 1"), id: "chat_1", memoria: p.memoria || "" }];
  const chatActivoId = chats.some((c) => c.id === p.chatActivoId) ? p.chatActivoId : chats[0].id;
  return { ...p, saludo: saludoBase, favorito: Boolean(p.favorito), chats, chatActivoId };
}

function hidratarEstado(raw) {
  const base = crearEstadoInicial();
  if (!raw || !Array.isArray(raw.personajes) || raw.personajes.length === 0) return base;
  return {
    ...base,
    ...raw,
    iniciativa: ["baja", "media", "alta"].includes(raw.iniciativa) ? raw.iniciativa : "media",
    ventanaMemoria: [12, 20, 32].includes(Number(raw.ventanaMemoria)) ? Number(raw.ventanaMemoria) : 20,
    oc: { ...base.oc, ...(raw.oc || {}) },
    personajes: raw.personajes.map(normalizarPersonaje)
  };
}

function cargarEstadoLocal(clave = claveStorageUsuario()) {
  try {
    return hidratarEstado(JSON.parse(localStorage.getItem(clave)));
  } catch {
    return crearEstadoInicial();
  }
}

async function sincronizarNubeAhora() {
  if (!sb || !usuarioActual) return;
  try {
    setEstadoSync("Guardando...", true);
    const payload = {
      user_id: usuarioActual.id,
      estado: {
        ...estadoApp,
        apiKey: ""
      },
      actualizado_en: new Date().toISOString()
    };
    const { error } = await sb.from(TABLA_NUBE).upsert(payload, { onConflict: "user_id" });
    if (error) throw error;
    setEstadoSync("Nube al día", true);
  } catch {
    setEstadoSync("Solo local", false);
  }
}

function programarSyncNube() {
  if (!sb || !usuarioActual) return;
  clearTimeout(timerSyncNube);
  timerSyncNube = setTimeout(sincronizarNubeAhora, 900);
}

async function cargarEstadoConNube() {
  const local = cargarEstadoLocal();
  if (!sb || !usuarioActual) {
    estadoApp = local;
    setEstadoSync("Modo local", false);
    return;
  }
  async function cargarBotsPublicos() {
  if (!sb) return;
  const { data, error } = await sb
    .from(TABLA_BOTS_PUBLICOS)
    .select("id, creador_id, nombre, tag, tono, autor, imagen, saludo, prompt")
    .order("actualizado_en", { ascending: false });

  if (error) return;

  botsPublicos = (data || []).map((row) => {
    const existente = estadoApp.personajes.find((p) => p.id === row.id);
    return normalizarPersonaje({
      id: row.id,
      creadorId: row.creador_id,
      nombre: row.nombre,
      tag: row.tag,
      tono: row.tono,
      autor: row.autor,
      imagen: row.imagen,
      saludo: row.saludo,
      prompt: row.prompt,
      favorito: Boolean(existente?.favorito),
      chatActivoId: existente?.chatActivoId || "chat_1",
      chats: existente?.chats || [{ ...crearChatBase(row.saludo || SALUDO_POR_DEFECTO, "Escena 1"), id: "chat_1" }]
    });
  });

  const idsPublicos = new Set(botsPublicos.map((b) => b.id));
  const privados = estadoApp.personajes.filter((p) => !idsPublicos.has(p.id));
  estadoApp.personajes = [...botsPublicos, ...privados];
  if (!estadoApp.personajes.some((p) => p.id === estadoApp.activoId) && estadoApp.personajes[0]) {
    estadoApp.activoId = estadoApp.personajes[0].id;
  }
}

async function publicarBotEnMuro(personaje) {
  if (!sb || !usuarioActual) return { ok: false, motivo: "sin_sesion" };
  const fila = {
    id: personaje.id,
    creador_id: usuarioActual.id,
    nombre: personaje.nombre,
    tag: personaje.tag || "romance",
    tono: personaje.tono || "lento-poetico",
    autor: personaje.autor || "@anónimo",
    imagen: personaje.imagen || "",
    saludo: personaje.saludo || SALUDO_POR_DEFECTO,
    prompt: personaje.prompt || "",
    actualizado_en: new Date().toISOString()
  };

  const { error } = await sb
    .from(TABLA_BOTS_PUBLICOS)
    .upsert(fila, { onConflict: "id" });

  if (error) return { ok: false, motivo: error.message };
  return { ok: true };
}

  setEstadoSync("Sincronizando...", false);
  try {
    const { data, error } = await sb
      .from(TABLA_NUBE)
      .select("estado")
      .eq("user_id", usuarioActual.id)
      .maybeSingle();

    if (error) throw error;

    if (data?.estado) {
      estadoApp = hidratarEstado({
        ...data.estado,
        apiKey: local.apiKey || data.estado.apiKey || ""
      });
      guardarLocal(true);
      setEstadoSync("Nube al día", true);
    } else {
      const previoLocal = cargarEstadoLocal(`${STORAGE_BASE_KEY}_local`);
      estadoApp = previoLocal.personajes.length ? { ...previoLocal, apiKey: local.apiKey } : local;
      guardarLocal(true);
      await sincronizarNubeAhora();
    }
  } catch {
    estadoApp = local;
    setEstadoSync("Local (sin nube)", false);
  }
}

function guardarLocal(silencioso = false) {
  try {
    localStorage.setItem(claveStorageUsuario(), JSON.stringify(estadoApp));
    return true;
  } catch {
    if (!silencioso) {
      mostrarAviso("Espacio local lleno. Se conservará lo posible en la nube si iniciaste sesión.");
    }
    return false;
  }
}

function guardar(sinImagenSiLleno = false) {
  const ok = guardarLocal(sinImagenSiLleno);
  if (usuarioActual && sb) programarSyncNube();
  return ok;
}

// Elementos auth
const vistaAuth = document.getElementById("vista-auth");
const btnGoogleLogin = document.getElementById("btn-google-login");
const btnEntrarLocal = document.getElementById("btn-entrar-local");
const authEstado = document.getElementById("auth-estado");
const usuarioCorreoInicio = document.getElementById("usuario-correo-inicio");

// Elementos chat
const sidebarChat = document.getElementById("sidebar-chat");
const drawerBackdrop = document.getElementById("drawer-backdrop");
const elIndice = document.getElementById("indice-conversaciones");
const elLista = document.getElementById("lista-personajes");
const elMensajes = document.getElementById("mensajes");
const elInput = document.getElementById("input-mensaje");
const elNombre = document.getElementById("nombre-activo");
const elAvatar = document.getElementById("avatar-activo");
const elEstado = document.getElementById("estado-activo");
const elAviso = document.getElementById("aviso-sistema");
const elAvisoInicio = document.getElementById("aviso-inicio");
const elEstadoApiKey = document.getElementById("estado-api-key");
const selectorChat = document.getElementById("selector-chat");

const boxConfig = document.getElementById("config-box");
const boxMemoria = document.getElementById("memoria-box");
const boxCrear = document.getElementById("crear-box");
const boxOC = document.getElementById("oc-box");

// Portada
const vistaInicio = document.getElementById("vista-inicio");
const vistaChat = document.getElementById("vista-chat");
const muro = document.getElementById("muro-personajes");
const contadorMuro = document.getElementById("contador-muro");
const buscarInput = document.getElementById("buscar-personaje");
const publicarBox = document.getElementById("publicar-box");
const tituloFichaPublicar = document.getElementById("titulo-ficha-publicar");
const btnSubmitPublicar = document.getElementById("btn-submit-publicar");
const formPublicar = document.getElementById("form-publicar-personaje");
const inputEditId = document.getElementById("pub-edit-id");
const inputFoto = document.getElementById("pub-imagen");
const previewFoto = document.getElementById("pub-preview");

let filtroActual = "todos";
let avisoTimer = null;

function abrirDrawer(abrir) {
  sidebarChat?.classList.toggle("abierto", abrir);
  drawerBackdrop?.classList.toggle("oculto", !abrir);
}

function limpiarEstadoActivo() {
  if (!elEstado) return;
  elEstado.textContent = "";
  elEstado.classList.add("oculto");
}

function mostrarEstadoEscribiendo(texto) {
  if (!elEstado) return;
  elEstado.textContent = texto;
  elEstado.classList.remove("oculto");
}

function mostrarAuthEstado(msg) {
  if (!authEstado) return;
  authEstado.textContent = msg;
  authEstado.classList.remove("oculto");
}

function mostrarAviso(mensaje) {
  for (const el of [elAviso, elAvisoInicio]) {
    if (!el) continue;
    el.textContent = mensaje;
    el.classList.remove("oculto");
  }
  clearTimeout(avisoTimer);
  avisoTimer = setTimeout(() => {
    elAviso?.classList.add("oculto");
    elAvisoInicio?.classList.add("oculto");
  }, 4500);
}

function tieneAcceso() {
  return Boolean(usuarioActual || modoLocalSinCuenta);
}

function mostrarVista(nombre) {
  abrirDrawer(false);
  if (!tieneAcceso()) {
    vistaAuth?.classList.remove("oculto");
    vistaInicio?.classList.add("oculto");
    vistaChat?.classList.add("oculto");
    return;
  }
  vistaAuth?.classList.add("oculto");
  vistaInicio?.classList.toggle("oculto", nombre !== "inicio");
  vistaChat?.classList.toggle("oculto", nombre !== "chat");
  if (nombre === "chat") limpiarEstadoActivo();
}

function getPersonaje() {
  const found = estadoApp.personajes.find((p) => p.id === estadoApp.activoId) || estadoApp.personajes[0];
  return found ? normalizarPersonaje(found) : null;
}

function getChatActivo(personaje = getPersonaje()) {
  if (!personaje) return null;
  const norm = normalizarPersonaje(personaje);
  personaje.chats = norm.chats;
  personaje.chatActivoId = norm.chatActivoId;
  return personaje.chats.find((c) => c.id === personaje.chatActivoId) || personaje.chats[0];
}

function totalMensajesPersonaje(p) {
  const norm = normalizarPersonaje(p);
  return norm.chats.reduce((acc, c) => acc + (c.historial?.length || 0), 0);
}

function formatearAutor(autor = "") {
  const limpio = String(autor || "").trim();
  if (!limpio) return "@anónimo";
  return limpio.startsWith("@") ? limpio : `@${limpio}`;
}

function normalizarHistorialChat(chat) {
  if (!Array.isArray(chat.historial)) chat.historial = [];
  for (const msg of chat.historial) {
    if (msg.rol === "model") {
      if (!Array.isArray(msg.variantes) || msg.variantes.length === 0) {
        msg.variantes = [msg.texto || ""];
      }
      if (typeof msg.indice !== "number") msg.indice = msg.variantes.length - 1;
      msg.texto = msg.variantes[msg.indice] ?? msg.variantes[0] ?? "";
    }
  }
}

function escaparHTML(texto = "") {
  return String(texto)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatearBurbujaHTML(texto = "") {
  return escaparHTML(texto)
    .replace(/\*([^*\n]+)\*/g, "<em>*$1*</em>")
    .replace(/\r?\n/g, "<br>");
}

function crearNotaBreve(personaje) {
  const base = (personaje.saludo || personaje.prompt || "").replace(/\s+/g, " ").trim();
  if (!base) return "Listo para empezar una escena.";
  return base.length > 115 ? `${base.slice(0, 112).trim()}...` : base;
}

function comprimirImagen(file, maxAncho = 640, calidad = 0.74) {
  return new Promise((resolve) => {
    if (!file) return resolve("");
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const escala = Math.min(1, maxAncho / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * escala));
        canvas.height = Math.max(1, Math.round(img.height * escala));
        canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", calidad));
      };
      img.onerror = () => resolve(String(reader.result || ""));
      img.src = String(reader.result || "");
    };
    reader.onerror = () => resolve("");
    reader.readAsDataURL(file);
  });
}

function cerrarPaneles() {
  for (const box of [boxConfig, boxMemoria, boxCrear, boxOC]) {
    box?.classList.add("oculto");
  }
}

function cerrarFichaPublicar() {
  publicarBox?.classList.add("oculto");
  formPublicar?.reset();
  if (inputEditId) inputEditId.value = "";
  if (tituloFichaPublicar) tituloFichaPublicar.textContent = "Crear personaje";
  if (btnSubmitPublicar) btnSubmitPublicar.textContent = "Guardar en el muro";
  if (previewFoto) {
    previewFoto.src = "";
    previewFoto.classList.add("oculto");
  }
}

function abrirFichaEditar(personajeId) {
  const p = estadoApp.personajes.find((item) => item.id === personajeId);
  if (!p || !publicarBox) return;
  mostrarVista("inicio");
  publicarBox.classList.remove("oculto");
  if (tituloFichaPublicar) tituloFichaPublicar.textContent = `Editar: ${p.nombre}`;
  if (btnSubmitPublicar) btnSubmitPublicar.textContent = "Guardar cambios";
  if (inputEditId) inputEditId.value = p.id;
  document.getElementById("pub-nombre").value = p.nombre || "";
  document.getElementById("pub-tag").value = p.tag || "romance";
  document.getElementById("pub-tono").value = p.tono || "lento-poetico";
  document.getElementById("pub-autor").value = p.autor || "";
  document.getElementById("pub-saludo").value = p.saludo || "";
  document.getElementById("pub-prompt").value = p.prompt || "";
  if (previewFoto) {
    if (p.imagen) {
      previewFoto.src = p.imagen;
      previewFoto.classList.remove("oculto");
    } else {
      previewFoto.classList.add("oculto");
    }
  }
  publicarBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function duplicarPersonaje(personajeId) {
  const p = estadoApp.personajes.find((item) => item.id === personajeId);
  if (!p) return;
  const copia = JSON.parse(JSON.stringify(normalizarPersonaje(p)));
  copia.id = `p_${Date.now()}`;
  copia.nombre = `${p.nombre} (copia)`;
  estadoApp.personajes.unshift(copia);
  estadoApp.activoId = copia.id;
  guardar();
  renderTodo();
  mostrarAviso(`Se duplicó a ${p.nombre}.`);
}

function borrarPersonaje(personajeId) {
  if (estadoApp.personajes.length <= 1) {
    mostrarAviso("Debe quedar al menos un personaje.");
    return;
  }
  const p = estadoApp.personajes.find((item) => item.id === personajeId);
  if (!p || !window.confirm(`¿Borrar a ${p.nombre}?`)) return;
  estadoApp.personajes = estadoApp.personajes.filter((item) => item.id !== personajeId);
  if (estadoApp.activoId === personajeId) estadoApp.activoId = estadoApp.personajes[0].id;
  guardar();
  renderTodo();
  mostrarAviso(`${p.nombre} eliminado.`);
}

function renderIndiceConversaciones() {
  if (!elIndice) return;
  const activo = getPersonaje();
  const conHistorial = estadoApp.personajes.filter((p) => totalMensajesPersonaje(p) > 0);
  elIndice.innerHTML = "";
  if (!conHistorial.length) {
    elIndice.innerHTML = `<p class="indice-vacio">Aún no has iniciado chats.</p>`;
    return;
  }
  for (const p of conHistorial) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `indice-pill ${p.id === activo?.id ? "activo" : ""}`;
    btn.textContent = `${p.nombre} (${totalMensajesPersonaje(p)})`;
    btn.onclick = () => {
      estadoApp.activoId = p.id;
      cerrarPaneles();
      guardar();
      renderTodo();
      abrirDrawer(false);
    };
    elIndice.appendChild(btn);
  }
}

function renderSidebar() {
  if (!elLista) return;
  const activo = getPersonaje();
  elLista.innerHTML = "";
  for (const p of estadoApp.personajes) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `personaje-item ${p.id === activo?.id ? "activo" : ""}`;
    const span = document.createElement("span");
    span.textContent = p.nombre;
    btn.appendChild(span);
    const count = totalMensajesPersonaje(p);
    if (count > 0) {
      const badge = document.createElement("span");
      badge.className = "personaje-badge";
      badge.textContent = `${count} msg`;
      btn.appendChild(badge);
    }
    btn.onclick = () => {
      estadoApp.activoId = p.id;
      cerrarPaneles();
      guardar();
      renderTodo();
      abrirDrawer(false);
    };
    elLista.appendChild(btn);
  }
}

function renderSelectorChats(p) {
  if (!selectorChat) return;
  selectorChat.innerHTML = "";
  for (const c of p.chats) {
    const opt = document.createElement("option");
    opt.value = c.id;
    opt.textContent = c.titulo || "Escena";
    opt.selected = c.id === p.chatActivoId;
    selectorChat.appendChild(opt);
  }
}

function renderChat() {
  const p = getPersonaje();
  const chat = getChatActivo(p);
  if (!p || !chat) return;
  normalizarHistorialChat(chat);
  renderSelectorChats(p);

  if (elNombre) elNombre.textContent = p.nombre;
  if (elAvatar) {
    elAvatar.innerHTML = p.imagen
      ? `<img src="${escaparHTML(p.imagen)}" alt="${escaparHTML(p.nombre)}" style="width:100%;height:100%;object-fit:cover;">`
      : escaparHTML(p.nombre.slice(0, 1).toUpperCase());
  }

  const elApi = document.getElementById("api-key");
  const elMem = document.getElementById("memoria-texto");
  const elRes = document.getElementById("memoria-resumen");
  const elIni = document.getElementById("select-iniciativa");
  const elVent = document.getElementById("select-ventana-memoria");
  const elOcNombre = document.getElementById("oc-nombre");
  const elOcDesc = document.getElementById("oc-desc");

  if (elApi) elApi.value = estadoApp.apiKey || "";
  if (elEstadoApiKey) {
    elEstadoApiKey.textContent = "IA gratuita activa vía Cocci (sin clave requerida)";
  }
  if (elMem) elMem.value = chat.memoria || "";
  if (elRes) elRes.value = chat.resumen || "";
  if (elIni) elIni.value = estadoApp.iniciativa || "media";
  if (elVent) elVent.value = String(estadoApp.ventanaMemoria || 20);
  if (elOcNombre) elOcNombre.value = estadoApp.oc?.nombre || "";
  if (elOcDesc) elOcDesc.value = estadoApp.oc?.descripcion || "";

  if (!elMensajes) return;
  elMensajes.innerHTML = "";

  const apertura = p.saludo || chat.saludo;
  if (apertura) agregarFila(apertura, false, null, true);

  chat.historial.forEach((msg, idx) => {
    if (msg.rol === "user") {
      agregarFila(msg.texto, true, null, false, idx);
    } else {
      agregarFila(
        msg.texto,
        false,
        { mensajeIdx: idx, actual: msg.indice, total: msg.variantes.length },
        false,
        idx
      );
    }
  });
}

function agregarFila(texto, esUsuario, metaVariante = null, esApertura = false, msgIdx = -1) {
  if (!elMensajes) return null;
  const fila = document.createElement("div");
  fila.className = `fila ${esUsuario ? "usuario" : ""} ${esApertura ? "fila--apertura" : ""}`;

  const burbuja = document.createElement("div");
  burbuja.className = "burbuja";
  if (texto === "__TYPING__") {
    burbuja.innerHTML = `<span class="dots-typing"><span></span><span></span><span></span></span>`;
  } else {
    burbuja.innerHTML = formatearBurbujaHTML(texto);
  }
  fila.appendChild(burbuja);

  if (!esApertura && msgIdx >= 0) {
    const bar = document.createElement("div");
    bar.className = "msg-acciones";

    if (!esUsuario && metaVariante && metaVariante.total > 1) {
      const vBar = document.createElement("div");
      vBar.className = "variantes-bar";
      const prev = document.createElement("button");
      prev.type = "button";
      prev.className = "btn-variante";
      prev.textContent = "‹";
      prev.disabled = metaVariante.actual <= 0;
      prev.onclick = () => cambiarVariante(metaVariante.mensajeIdx, -1);

      const label = document.createElement("span");
      label.textContent = `${metaVariante.actual + 1}/${metaVariante.total}`;

      const next = document.createElement("button");
      next.type = "button";
      next.className = "btn-variante";
      next.textContent = "›";
      next.disabled = metaVariante.actual >= metaVariante.total - 1;
      next.onclick = () => cambiarVariante(metaVariante.mensajeIdx, 1);

      vBar.append(prev, label, next);
      bar.appendChild(vBar);
    }

    const btnAnclar = document.createElement("button");
    btnAnclar.type = "button";
    btnAnclar.className = "btn-variante";
    btnAnclar.textContent = "Anclar";
    btnAnclar.onclick = () => anclarMensajeEnMemoria(msgIdx);
    bar.appendChild(btnAnclar);

    if (esUsuario) {
      const btnEditar = document.createElement("button");
      btnEditar.type = "button";
      btnEditar.className = "btn-variante";
      btnEditar.textContent = "Editar";
      btnEditar.onclick = () => editarMensajeUsuario(msgIdx);
      bar.appendChild(btnEditar);
    }

    fila.appendChild(bar);
  }

  elMensajes.appendChild(fila);
  elMensajes.scrollTop = elMensajes.scrollHeight;
  return fila;
}

function anclarMensajeEnMemoria(msgIdx) {
  const chat = getChatActivo();
  const msg = chat?.historial?.[msgIdx];
  if (!msg) return;
  const linea = `${msg.rol === "user" ? "OC" : "Personaje"}: ${msg.texto.replace(/\s+/g, " ").trim().slice(0, 160)}`;
  chat.memoria = chat.memoria ? `${chat.memoria}\n- ${linea}` : `- ${linea}`;
  guardar();
  renderChat();
  mostrarAviso("Anclado en la memoria fija de esta escena.");
}

function editarMensajeUsuario(msgIdx) {
  const chat = getChatActivo();
  const msg = chat?.historial?.[msgIdx];
  if (!msg || msg.rol !== "user") return;
  const nuevo = window.prompt("Editar tu mensaje:", msg.texto);
  if (nuevo === null || !nuevo.trim()) return;
  msg.texto = nuevo.trim();
  guardar();
  renderChat();
}

function cambiarVariante(mensajeIdx, delta) {
  const chat = getChatActivo();
  if (!chat) return;
  normalizarHistorialChat(chat);
  const msg = chat.historial[mensajeIdx];
  if (!msg || msg.rol !== "model") return;
  msg.indice = Math.min(msg.variantes.length - 1, Math.max(0, msg.indice + delta));
  msg.texto = msg.variantes[msg.indice];
  guardar();
  renderChat();
}

function renderMuro(personajes = estadoApp.personajes) {
  if (!muro) return;
  inyectarEstilosMuroLateral();
  const texto = (buscarInput?.value || "").trim().toLowerCase();

  const filtrados = personajes.filter((p) => {
    const pasaTag =
      filtroActual === "todos" ||
      (filtroActual === "guardados" && p.favorito) ||
      p.tag === filtroActual;
    const pasaTexto =
      !texto ||
      (p.nombre || "").toLowerCase().includes(texto) ||
      (p.saludo || "").toLowerCase().includes(texto) ||
      (p.autor || "").toLowerCase().includes(texto);
    return pasaTag && pasaTexto;
  });

  if (contadorMuro) {
    contadorMuro.textContent = `${filtrados.length} ${filtrados.length === 1 ? "personaje" : "personajes"}`;
  }

  if (!filtrados.length) {
    muro.innerHTML = `<p style="opacity:0.75;">No hay personajes aquí todavía. Usa <strong>+ Crear</strong> o cambia de filtro.</p>`;
    return;
  }

  muro.innerHTML = filtrados
    .map(
      (p) => `
      <article class="pin-card pin-card--lateral" data-id="${escaparHTML(p.id)}">
        <div class="pin-media-col">
          ${
            p.imagen
              ? `<img src="${p.imagen}" alt="${escaparHTML(p.nombre)}" class="pin-cover">`
              : `<span class="pin-placeholder">${escaparHTML((p.nombre || "?").slice(0, 1).toUpperCase())}</span>`
          }
        </div>
        <div class="pin-body">
          <div class="pin-top">
            <span class="pin-tag">${escaparHTML(ETIQUETAS_TAG[p.tag] || p.tag || "Original")}</span>
            <span class="pin-autor">${escaparHTML(formatearAutor(p.autor))}</span>
          </div>
          <h3 class="pin-nombre">${escaparHTML(p.nombre)}</h3>
          <p class="pin-nota">${escaparHTML(crearNotaBreve(p))}</p>
          <div class="pin-acciones">
            <button type="button" class="btn-mini ${p.favorito ? "guardado" : ""}" data-accion="favorito" data-id="${escaparHTML(p.id)}">${p.favorito ? "★ Guardado" : "☆ Guardar"}</button>
            <button type="button" class="btn-mini" data-accion="duplicar" data-id="${escaparHTML(p.id)}">Duplicar</button>
            <button type="button" class="btn-mini" data-accion="editar" data-id="${escaparHTML(p.id)}">Editar</button>
            <button type="button" class="btn-mini" data-accion="borrar" data-id="${escaparHTML(p.id)}">Borrar</button>
          </div>
        </div>
      </article>
    `
    )
    .join("");
}

function construirPromptSistema(personaje, chat, forzarIniciativa = false) {
  const nombreOC = estadoApp.oc?.nombre || "el usuario";
  const descOC = estadoApp.oc?.descripcion || "Sin descripción adicional.";
  const memoriaFija = chat?.memoria?.trim() || "Sin hechos anclados.";
  const resumenEpisodico = chat?.resumen?.trim() || "Aún no hay resumen previo.";
  const apertura = (personaje.saludo || chat?.saludo || "").trim();
  const tonoGuia = INSTRUCCIONES_TONO[personaje.tono] || "";
  const iniciativaGuia = forzarIniciativa
    ? "TOMA LA INICIATIVA AHORA: el usuario espera que actúes primero, propongas un giro o hagas una pregunta/acción que mueva la historia."
    : GUIA_INICIATIVA[estadoApp.iniciativa || "media"];

  return `
INSTRUCCIÓN PRINCIPAL (INQUEBRANTABLE):
Eres un actor de roleplay inmersivo. NUNCA rompas el personaje ni menciones que eres una IA.

IDENTIDAD DEL PERSONAJE:
${personaje.prompt}

ESTILO Y DINÁMICA:
- Habla y reacciona EXCLUSIVAMENTE como ${personaje.nombre}.
- Usa *asteriscos* para acciones físicas, miradas y ambiente, y texto normal para diálogos.
${tonoGuia ? `- Ritmo y tono: ${tonoGuia}` : ""}
- Iniciativa: ${iniciativaGuia}

[PERFIL DEL USUARIO / OC]
Nombre: ${nombreOC}
Descripción: ${descOC}

[APERTURA]
${apertura || "Sin apertura previa."}

[MEMORIA ANCLADA — NO CONTRADECIR]
${memoriaFija}

[RESUMEN EPISÓDICO DE LA ESCENA]
${resumenEpisodico}
`.trim();
}

async function obtenerHeadersEdgeFunction() {
  const headers = {
    "Content-Type": "application/json",
    apikey: SUPABASE_ANON_KEY
  };
  try {
    if (sb) {
      const { data } = await sb.auth.getSession();
      const token = data?.session?.access_token;
      headers.Authorization = `Bearer ${token || SUPABASE_ANON_KEY}`;
    } else {
      headers.Authorization = `Bearer ${SUPABASE_ANON_KEY}`;
    }
  } catch {
    headers.Authorization = `Bearer ${SUPABASE_ANON_KEY}`;
  }
  return headers;
}

async function llamarGemini(systemText, contents, maxTokens = 2048, temp = 0.92) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);
  try {
    const headers = await obtenerHeadersEdgeFunction();
    const res = await fetch(EDGE_CHAT_URL, {
      method: "POST",
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        model: GEMINI_MODEL,
        systemInstruction: { parts: [{ text: systemText }] },
        generationConfig: { maxOutputTokens: maxTokens, temperature: temp },
        contents
      })
    });
    clearTimeout(timeoutId);

    const raw = await res.text();
    let data = {};
    try {
      data = raw ? JSON.parse(raw) : {};
    } catch {
      data = { error: raw };
    }

    if (!res.ok) {
      const msg = data?.error || data?.message || `Error ${res.status}`;
      throw new Error(String(msg).slice(0, 180));
    }

    const textoRespuesta =
      data?.text ??
      data?.reply ??
      data?.candidates?.[0]?.content?.parts?.[0]?.text ??
      "";

    return String(textoRespuesta).trim() || "No recibí respuesta.";
  } catch (err) {
    clearTimeout(timeoutId);
    if (err?.name === "AbortError") {
      throw new Error("La respuesta tardó demasiado.");
    }
    throw err;
  }
}

async function actualizarResumenEpisodico(personaje, chat) {
  if (!chat || chat.historial.length < 8) return;
  const muestra = chat.historial
    .slice(-14)
    .map((m) => `${m.rol === "user" ? "OC" : personaje.nombre}: ${m.texto}`)
    .join("\n");

  const nuevoResumen = await llamarGemini(
    "Resume en español, en 4 a 6 frases concisas, los hechos, decisiones, tensiones y promesas ocurridos en esta escena. No inventes nada.",
    [
      {
        role: "user",
        parts: [{ text: `Resumen anterior:\n${chat.resumen || "(ninguno)"}\n\nTurnos recientes:\n${muestra}` }]
      }
    ],
    420,
    0.4
  );
  chat.resumen = nuevoResumen;
  guardar();
}

async function pedirRespuestaIA(personaje, chat, historialOverride = null, forzarIniciativa = false) {
  const ventana = Number(estadoApp.ventanaMemoria) || 20;
  const baseHistorial = (historialOverride || chat.historial || []).slice(-ventana);
  const contents = baseHistorial
    .filter((m) => typeof m.texto === "string" && m.texto.trim().length > 0)
    .map((m) => ({
      role: m.rol === "user" ? "user" : "model",
      parts: [{ text: m.texto }]
    }));

  if (!contents.length) {
    contents.push({
      role: "user",
      parts: [{ text: "*Te observa esperando un primer movimiento o una pregunta.*" }]
    });
  }

  return llamarGemini(construirPromptSistema(personaje, chat, forzarIniciativa), contents, 2048, 0.92);
}

async function enviar() {
  const texto = elInput?.value.trim();
  if (!texto) return;
  const p = getPersonaje();
  const chat = getChatActivo(p);
  if (!p || !chat) return;
  normalizarHistorialChat(chat);

  chat.historial.push({ rol: "user", texto });
  guardar();
  agregarFila(texto, true);
  elInput.value = "";

  mostrarEstadoEscribiendo("Escribiendo...");
  const filaCarga = agregarFila("__TYPING__", false);

  try {
    const respuesta = await pedirRespuestaIA(p, chat);
    filaCarga?.remove();
    chat.historial.push({ rol: "model", texto: respuesta, variantes: [respuesta], indice: 0 });
    if (chat.historial.length % 10 === 0) {
      actualizarResumenEpisodico(p, chat).catch(() => {});
    }
    guardar();
    renderChat();
    renderIndiceConversaciones();
    renderSidebar();
  } catch (e) {
    filaCarga?.remove();
    agregarFila(`Error al conectar con la IA (${e.message}).`, false);
  } finally {
    limpiarEstadoActivo();
  }
}

async function tomarIniciativaAhora() {
  const p = getPersonaje();
  const chat = getChatActivo(p);
  if (!p || !chat) return;
  normalizarHistorialChat(chat);

  mostrarEstadoEscribiendo("Tomando iniciativa...");
  const filaCarga = agregarFila("__TYPING__", false);
  try {
    const respuesta = await pedirRespuestaIA(p, chat, null, true);
    filaCarga?.remove();
    chat.historial.push({ rol: "model", texto: respuesta, variantes: [respuesta], indice: 0 });
    guardar();
    renderChat();
    renderIndiceConversaciones();
    renderSidebar();
  } catch (e) {
    filaCarga?.remove();
    mostrarAviso(`No se pudo generar iniciativa (${e.message}).`);
  } finally {
    limpiarEstadoActivo();
  }
}

async function regenerarUltimaRespuesta() {
  const p = getPersonaje();
  const chat = getChatActivo(p);
  if (!p || !chat) return;
  normalizarHistorialChat(chat);
  const ultimo = chat.historial[chat.historial.length - 1];
  if (!ultimo || ultimo.rol !== "model") {
    mostrarAviso("No hay una respuesta del personaje para regenerar.");
    return;
  }

  mostrarEstadoEscribiendo("Generando otra opción...");
  const filaCarga = agregarFila("__TYPING__", false);
  try {
    const nueva = await pedirRespuestaIA(p, chat, chat.historial.slice(0, -1));
    filaCarga?.remove();
    ultimo.variantes.push(nueva);
    ultimo.indice = ultimo.variantes.length - 1;
    ultimo.texto = nueva;
    guardar();
    renderChat();
  } catch (e) {
    filaCarga?.remove();
    mostrarAviso(`No se pudo regenerar (${e.message}).`);
  } finally {
    limpiarEstadoActivo();
  }
}

function reiniciarChatActual() {
  const chat = getChatActivo();
  if (!chat) return;
  chat.historial = [];
  chat.resumen = "";
  guardar();
  renderChat();
  renderIndiceConversaciones();
  renderSidebar();
  mostrarAviso("Escena reiniciada.");
}

// Auth
btnGoogleLogin?.addEventListener("click", async () => {
  if (window.location.protocol === "file:") {
    mostrarAuthEstado("Abre Cocci desde GitHub Pages o un servidor local, no desde file://.");
    return;
  }
  if (!sb) {
    mostrarAuthEstado("Supabase no está configurado.");
    return;
  }
  const { error } = await sb.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: window.location.origin + window.location.pathname }
  });
  if (error) mostrarAuthEstado(error.message);
});

btnEntrarLocal?.addEventListener("click", () => {
  modoLocalSinCuenta = true;
  estadoApp = cargarEstadoLocal(`${STORAGE_BASE_KEY}_local`);
  if (usuarioCorreoInicio) {
    usuarioCorreoInicio.textContent = "Modo local";
    usuarioCorreoInicio.classList.remove("oculto");
  }
  setEstadoSync("Modo local", false);
  renderTodo();
  mostrarVista("inicio");
});

async function cerrarSesion() {
  if (usuarioActual && sb) await sincronizarNubeAhora();
  if (sb && usuarioActual) await sb.auth.signOut();
  usuarioActual = null;
  modoLocalSinCuenta = false;
  usuarioCorreoInicio?.classList.add("oculto");
  mostrarVista("auth");
}

document.getElementById("btn-cerrar-sesion")?.addEventListener("click", cerrarSesion);
document.getElementById("btn-cerrar-sesion-chat")?.addEventListener("click", cerrarSesion);
document.getElementById("btn-abrir-drawer")?.addEventListener("click", () => abrirDrawer(true));
document.getElementById("btn-cerrar-drawer")?.addEventListener("click", () => abrirDrawer(false));
drawerBackdrop?.addEventListener("click", () => abrirDrawer(false));

// Navegación
document.getElementById("btn-abrir-chat")?.addEventListener("click", () => {
  cerrarPaneles();
  mostrarVista("chat");
});

document.getElementById("btn-volver-inicio")?.addEventListener("click", () => {
  cerrarPaneles();
  renderMuro(estadoApp.personajes);
  mostrarVista("inicio");
});

// Escenas
selectorChat?.addEventListener("change", () => {
  const p = getPersonaje();
  if (!p) return;
  p.chatActivoId = selectorChat.value;
  guardar();
  renderChat();
});

document.getElementById("btn-nuevo-chat")?.addEventListener("click", () => {
  const p = getPersonaje();
  if (!p) return;
  const nuevo = crearChatBase(p.saludo || SALUDO_POR_DEFECTO, `Escena ${p.chats.length + 1}`);
  p.chats.push(nuevo);
  p.chatActivoId = nuevo.id;
  guardar();
  renderTodo();
  mostrarAviso(`Se creó ${nuevo.titulo}.`);
});

document.getElementById("btn-bifurcar-chat")?.addEventListener("click", () => {
  const p = getPersonaje();
  const chat = getChatActivo(p);
  if (!p || !chat) return;
  const copia = JSON.parse(JSON.stringify(chat));
  copia.id = `chat_${Date.now()}`;
  copia.titulo = `${chat.titulo} (rama)`;
  p.chats.push(copia);
  p.chatActivoId = copia.id;
  guardar();
  renderTodo();
  mostrarAviso(`Escena bifurcada en "${copia.titulo}".`);
});

document.getElementById("btn-renombrar-chat")?.addEventListener("click", () => {
  const chat = getChatActivo();
  if (!chat) return;
  const nuevo = window.prompt("Nuevo nombre para esta escena:", chat.titulo || "Escena");
  if (!nuevo || !nuevo.trim()) return;
  chat.titulo = nuevo.trim();
  guardar();
  renderChat();
});

document.getElementById("btn-borrar-chat")?.addEventListener("click", () => {
  const p = getPersonaje();
  if (!p || p.chats.length <= 1) {
    mostrarAviso("Debe quedar al menos una escena.");
    return;
  }
  const chat = getChatActivo(p);
  if (!chat || !window.confirm(`¿Quitar "${chat.titulo}"?`)) return;
  p.chats = p.chats.filter((c) => c.id !== chat.id);
  p.chatActivoId = p.chats[0].id;
  guardar();
  renderTodo();
});

// Publicar / editar
document.getElementById("btn-ir-crear")?.addEventListener("click", () => {
  if (!publicarBox) return;
  cerrarFichaPublicar();
  publicarBox.classList.remove("oculto");
  publicarBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
});

document.getElementById("btn-cancelar-publicar")?.addEventListener("click", cerrarFichaPublicar);
document.getElementById("btn-cancelar-publicar-2")?.addEventListener("click", cerrarFichaPublicar);

inputFoto?.addEventListener("change", async () => {
  const file = inputFoto.files?.[0];
  if (!file || !previewFoto) return;
  previewFoto.src = await comprimirImagen(file);
  previewFoto.classList.remove("oculto");
});

formPublicar?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const editId = inputEditId?.value.trim();
  const file = inputFoto?.files?.[0];
  const nuevaImagen = file ? await comprimirImagen(file) : "";
  const nombre = document.getElementById("pub-nombre").value.trim();
  if (!nombre) return;

  const tag = document.getElementById("pub-tag").value;
  const tono = document.getElementById("pub-tono")?.value || "lento-poetico";
  const autor = document.getElementById("pub-autor").value.trim() || "@anónimo";
  const saludo = document.getElementById("pub-saludo").value.trim() || SALUDO_POR_DEFECTO;
  const prompt = document.getElementById("pub-prompt").value.trim();

  if (editId) {
    const p = estadoApp.personajes.find((item) => item.id === editId);
    if (p) {
      const anterior = p.imagen || "";
      p.nombre = nombre;
      p.tag = tag;
      p.tono = tono;
      p.autor = autor;
      p.saludo = saludo;
      p.prompt = prompt;
      if (nuevaImagen) p.imagen = nuevaImagen;
      estadoApp.activoId = p.id;
      if (!guardar() && nuevaImagen) {
        p.imagen = anterior;
        guardar(true);
      }
      renderTodo();
      cerrarFichaPublicar();
      mostrarAviso(`${p.nombre} actualizado.`);
      return;
    }
  }

  const nuevo = {
    id: `p_${Date.now()}`,
    nombre,
    tag,
    tono,
    autor,
    favorito: false,
    imagen: nuevaImagen,
    saludo,
    prompt,
    chatActivoId: "chat_1",
    chats: [{ ...crearChatBase(saludo, "Escena 1"), id: "chat_1" }]
  };
  estadoApp.personajes.unshift(nuevo);
  estadoApp.activoId = nuevo.id;
  if (!guardar() && nuevo.imagen) {
    nuevo.imagen = "";
    guardar(true);
  }
  renderTodo();
  cerrarFichaPublicar();
});

// Filtros y muro
document.getElementById("filtros-genero")?.addEventListener("click", (e) => {
  const btn = e.target.closest(".chip");
  if (!btn) return;
  document.querySelectorAll(".chip").forEach((c) => c.classList.remove("activo"));
  btn.classList.add("activo");
  filtroActual = btn.dataset.tag || "todos";
  renderMuro(estadoApp.personajes);
});

buscarInput?.addEventListener("input", () => renderMuro(estadoApp.personajes));

muro?.addEventListener("click", (e) => {
  const btnAccion = e.target.closest("[data-accion]");
  if (btnAccion) {
    e.stopPropagation();
    const id = btnAccion.dataset.id;
    const accion = btnAccion.dataset.accion;
    if (accion === "editar") abrirFichaEditar(id);
    else if (accion === "borrar") borrarPersonaje(id);
    else if (accion === "duplicar") duplicarPersonaje(id);
    else if (accion === "favorito") {
      const p = estadoApp.personajes.find((item) => item.id === id);
      if (p) {
        p.favorito = !p.favorito;
        guardar();
        renderMuro(estadoApp.personajes);
      }
    }
    return;
  }

  const card = e.target.closest(".pin-card");
  if (!card) return;
  const id = card.dataset.id;
  if (id && estadoApp.personajes.some((p) => p.id === id)) {
    estadoApp.activoId = id;
    guardar();
    renderTodo();
  }
  cerrarPaneles();
  mostrarVista("chat");
});

// Acciones chat
document.getElementById("btn-iniciativa-ahora")?.addEventListener("click", tomarIniciativaAhora);
document.getElementById("btn-duplicar-activo")?.addEventListener("click", () => duplicarPersonaje(getPersonaje().id));
document.getElementById("btn-editar-activo")?.addEventListener("click", () => abrirFichaEditar(getPersonaje().id));
document.getElementById("btn-borrar-activo")?.addEventListener("click", () => borrarPersonaje(getPersonaje().id));
document.getElementById("btn-regenerar")?.addEventListener("click", regenerarUltimaRespuesta);
document.getElementById("btn-reiniciar-chat")?.addEventListener("click", reiniciarChatActual);

for (const [btnId, box] of [
  ["btn-config", boxConfig],
  ["btn-memoria", boxMemoria],
  ["btn-nuevo-personaje", boxCrear],
  ["btn-mi-oc", boxOC]
]) {
  document.getElementById(btnId)?.addEventListener("click", () => {
    const oculto = box?.classList.contains("oculto");
    cerrarPaneles();
    if (oculto) box?.classList.remove("oculto");
  });
}

document.getElementById("btn-guardar-config")?.addEventListener("click", () => {
  estadoApp.apiKey = document.getElementById("api-key").value.trim();
  estadoApp.iniciativa = document.getElementById("select-iniciativa").value;
  estadoApp.ventanaMemoria = Number(document.getElementById("select-ventana-memoria").value) || 20;
  guardar();
  renderChat();
  boxConfig?.classList.add("oculto");
  mostrarAviso("Ajustes guardados.");
});

document.getElementById("btn-guardar-memoria")?.addEventListener("click", () => {
  const chat = getChatActivo();
  if (!chat) return;
  chat.memoria = document.getElementById("memoria-texto").value.trim();
  chat.resumen = document.getElementById("memoria-resumen").value.trim();
  guardar();
  boxMemoria?.classList.add("oculto");
  mostrarAviso("Memoria guardada.");
});

document.getElementById("btn-resumir-ahora")?.addEventListener("click", async () => {
  const p = getPersonaje();
  const chat = getChatActivo(p);
  if (!p || !chat) return;
  try {
    mostrarEstadoEscribiendo("Resumiendo escena...");
    await actualizarResumenEpisodico(p, chat);
    renderChat();
    mostrarAviso("Resumen episódico actualizado.");
  } catch (e) {
    mostrarAviso(`No se pudo resumir (${e.message}).`);
  } finally {
    limpiarEstadoActivo();
  }
});

document.getElementById("btn-limpiar-memoria")?.addEventListener("click", () => {
  const chat = getChatActivo();
  if (!chat) return;
  chat.memoria = "";
  chat.resumen = "";
  guardar();
  renderChat();
  mostrarAviso("Memoria limpiada.");
});

document.getElementById("btn-guardar-oc")?.addEventListener("click", () => {
  estadoApp.oc = {
    nombre: document.getElementById("oc-nombre").value.trim() || "Viajera",
    descripcion: document.getElementById("oc-desc").value.trim()
  };
  guardar();
  boxOC?.classList.add("oculto");
});

document.getElementById("btn-cerrar-oc")?.addEventListener("click", () => boxOC?.classList.add("oculto"));
document.getElementById("btn-cancelar-personaje")?.addEventListener("click", () => boxCrear?.classList.add("oculto"));

document.getElementById("btn-guardar-personaje")?.addEventListener("click", () => {
  const nombre = document.getElementById("nuevo-nombre").value.trim();
  if (!nombre) return;
  const saludo = document.getElementById("nuevo-saludo").value.trim() || SALUDO_POR_DEFECTO;
  const prompt = document.getElementById("nuevo-prompt").value.trim() || "Responde manteniendo tu personaje.";
  const nuevo = {
    id: `p_${Date.now()}`,
    nombre,
    tag: "cotidiano",
    tono: "lento-poetico",
    autor: "@tú",
    favorito: false,
    imagen: "",
    saludo,
    prompt,
    chatActivoId: "chat_1",
    chats: [{ ...crearChatBase(saludo, "Escena 1"), id: "chat_1" }]
  };
  estadoApp.personajes.push(nuevo);
  estadoApp.activoId = nuevo.id;
  guardar();
  document.getElementById("nuevo-nombre").value = "";
  document.getElementById("nuevo-saludo").value = "";
  document.getElementById("nuevo-prompt").value = "";
  boxCrear?.classList.add("oculto");
  renderTodo();
});

document.getElementById("btn-enviar")?.addEventListener("click", enviar);
elInput?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") enviar();
});

function renderTodo() {
  renderIndiceConversaciones();
  renderSidebar();
  renderChat();
  renderMuro(estadoApp.personajes);
}

async function activarSesion(user) {
  usuarioActual = user;
  await cargarEstadoConNube();
  if (usuarioCorreoInicio) {
    usuarioCorreoInicio.textContent = user.email || "Cuenta Google";
    usuarioCorreoInicio.classList.remove("oculto");
  }
  renderTodo();
  mostrarVista("inicio");
}

async function iniciarAuth() {
  inyectarEstilosMuroLateral();
  if (!sb) {
    mostrarVista("auth");
    mostrarAuthEstado("Supabase no está configurado; puedes entrar en modo local.");
    return;
  }

  const { data } = await sb.auth.getSession();
  if (data?.session?.user) {
    await activarSesion(data.session.user);
  } else {
    mostrarVista("auth");
  }

  sb.auth.onAuthStateChange(async (_event, session) => {
    if (session?.user) {
      if (usuarioActual?.id !== session.user.id || !ultimoSyncOk) {
        await activarSesion(session.user);
      }
    } else if (!modoLocalSinCuenta) {
      usuarioActual = null;
      usuarioCorreoInicio?.classList.add("oculto");
      mostrarVista("auth");
    }
  });
}

iniciarAuth();
(function prepararMenuMovilCocci() {
  const topbar = document.querySelector("#vista-chat .topbar");
  const acciones = document.querySelector("#vista-chat .topbar-acciones");
  if (!topbar || !acciones || document.getElementById("btn-toggle-acciones-movil")) return;

  const btnToggle = document.createElement("button");
  btnToggle.type = "button";
  btnToggle.id = "btn-toggle-acciones-movil";
  btnToggle.className = "btn-ghost solo-movil";
  btnToggle.textContent = "⋮ Opciones";
  topbar.appendChild(btnToggle);

  const esMovil = () => window.matchMedia("(max-width: 820px)").matches;

  const sincronizar = (abrir = null) => {
    if (!esMovil()) {
      acciones.classList.remove("oculto");
      return;
    }
    if (abrir === true) acciones.classList.remove("oculto");
    else if (abrir === false) acciones.classList.add("oculto");
    else acciones.classList.toggle("oculto");
  };

  sincronizar(false);

  btnToggle.addEventListener("click", (e) => {
    e.stopPropagation();
    sincronizar();
  });

  acciones.addEventListener("click", (e) => {
    if (esMovil() && e.target.closest("button")) {
      sincronizar(false);
    }
  });

  document.addEventListener("click", (e) => {
    if (esMovil() && !acciones.contains(e.target) && e.target !== btnToggle) {
      sincronizar(false);
    }
  });

  window.addEventListener("resize", () => sincronizar(false));
})();
window.addEventListener("load", () => {
  setTimeout(() => {
    cargarBotsPublicos();
  }, 1200);
});
