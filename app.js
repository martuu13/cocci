const SUPABASE_URL = "https://ujvtacoczgkiwnawhujj.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_W77uTWIqIxCx4vvCj7b9vQ_oH0WZeIA";
const STORAGE_BASE_KEY = "app_roleplay_v2";
const GEMINI_MODEL = "gemini-flash-latest";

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

function crearChatBase(saludo = SALUDO_POR_DEFECTO) {
  return {
    id: "chat_1",
    titulo: "Escena 1",
    memoria: "",
    historial: [],
    saludo
  };
}

function crearEstadoInicial() {
  return {
    apiKey: "",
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
        chats: [crearChatBase(SALUDO_POR_DEFECTO)]
      }
    ]
  };
}

let usuarioActual = null;
let modoLocalSinCuenta = false;
let estadoApp = crearEstadoInicial();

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
      flex: 0 0 112px;
      width: 112px;
      height: 148px;
      border-radius: 12px;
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
      font-weight: 600;
      opacity: 0.7;
    }
    .pin-card--lateral .pin-body {
      flex: 1;
      min-width: 0;
    }
    .pin-card--lateral .pin-nota {
      margin: 6px 0 10px;
      font-size: 0.92rem;
      line-height: 1.45;
      opacity: 0.9;
      display: -webkit-box;
      -webkit-line-clamp: 4;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    #mensajes .burbuja {
      white-space: normal;
      overflow-wrap: anywhere;
    }
    .fila--apertura .burbuja {
      border-left: 3px solid rgba(255, 255, 255, 0.32);
    }
    @media (max-width: 520px) {
      .pin-card--lateral .pin-media-col {
        flex: 0 0 92px;
        width: 92px;
        height: 124px;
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
      ? p.chats.map((c) => ({
          ...c,
          saludo: c.saludo || saludoBase
        }))
      : [
          {
            id: "chat_1",
            titulo: "Escena 1",
            memoria: p.memoria || "",
            historial: Array.isArray(p.historial) ? p.historial : [],
            saludo: saludoBase
          }
        ];
  const chatActivoId = chats.some((c) => c.id === p.chatActivoId) ? p.chatActivoId : chats[0].id;
  return { ...p, saludo: saludoBase, favorito: Boolean(p.favorito), chats, chatActivoId };
}

function cargarEstadoUsuario() {
  try {
    const parsed = JSON.parse(localStorage.getItem(claveStorageUsuario()));
    if (!parsed || !Array.isArray(parsed.personajes) || parsed.personajes.length === 0) {
      return crearEstadoInicial();
    }
    return {
      ...crearEstadoInicial(),
      ...parsed,
      oc: { ...crearEstadoInicial().oc, ...(parsed.oc || {}) },
      personajes: parsed.personajes.map(normalizarPersonaje)
    };
  } catch {
    return crearEstadoInicial();
  }
}

// Elementos auth
const vistaAuth = document.getElementById("vista-auth");
const btnGoogleLogin = document.getElementById("btn-google-login");
const btnEntrarLocal = document.getElementById("btn-entrar-local");
const authEstado = document.getElementById("auth-estado");
const usuarioCorreoInicio = document.getElementById("usuario-correo-inicio");

// Elementos chat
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

// Elementos portada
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
const inputImportarJson = document.getElementById("input-importar-json");

let filtroActual = "todos";
let avisoTimer = null;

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

function configurarMenuDesplegableChat() {
  if (!vistaChat) return;

  const idsOpciones = [
    "btn-reiniciar-chat",
    "btn-memoria",
    "btn-config",
    "btn-regenerar",
    "btn-nuevo-personaje",
    "btn-mi-oc",
    "btn-duplicar-activo",
    "btn-editar-activo",
    "btn-borrar-activo",
    "btn-cerrar-sesion-chat"
  ];

  let contenedorMenu = document.getElementById("menu-opciones-chat");
  let botonToggle = document.getElementById("btn-menu-chat");

  if (!botonToggle) {
    botonToggle = document.createElement("button");
    botonToggle.type = "button";
    botonToggle.id = "btn-menu-chat";
    botonToggle.className = "btn-mini";
    botonToggle.textContent = "⋮ Opciones";

    const cabecera = vistaChat.querySelector(".chat-header, header") || vistaChat.firstElementChild;
    if (cabecera) {
      cabecera.appendChild(botonToggle);
    } else {
      vistaChat.prepend(botonToggle);
    }
  }

  if (!contenedorMenu) {
    contenedorMenu = document.createElement("div");
    contenedorMenu.id = "menu-opciones-chat";
    contenedorMenu.className = "menu-desplegable oculto";
    contenedorMenu.style.cssText =
      "display:none;flex-wrap:wrap;gap:6px;padding:8px;margin:6px 0;border-radius:12px;background:rgba(255,255,255,0.06);";
    botonToggle.insertAdjacentElement("afterend", contenedorMenu);
  }

  for (const id of idsOpciones) {
    const el = document.getElementById(id);
    if (el && !contenedorMenu.contains(el)) {
      contenedorMenu.appendChild(el);
    }
  }

  const sincronizarVisibilidad = () => {
    const estaOculto = contenedorMenu.classList.contains("oculto");
    contenedorMenu.style.display = estaOculto ? "none" : "flex";
  };

  sincronizarVisibilidad();

  botonToggle.onclick = (e) => {
    e.stopPropagation();
    contenedorMenu.classList.toggle("oculto");
    sincronizarVisibilidad();
  };

  document.addEventListener("click", (e) => {
    if (!contenedorMenu.contains(e.target) && e.target !== botonToggle) {
      contenedorMenu.classList.add("oculto");
      sincronizarVisibilidad();
    }
  });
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
  }, 5000);
}

function guardar(sinImagenSiLleno = false) {
  try {
    localStorage.setItem(claveStorageUsuario(), JSON.stringify(estadoApp));
    return true;
  } catch (e) {
    if (!sinImagenSiLleno) {
      mostrarAviso("El almacenamiento del navegador está lleno. Intenta borrar fotos pesadas o exportar JSON.");
    }
    console.warn("Error guardando en localStorage:", e);
    return false;
  }
}

function tieneAcceso() {
  return Boolean(usuarioActual || modoLocalSinCuenta);
}

function mostrarVista(nombre) {
  if (!tieneAcceso()) {
    vistaAuth?.classList.remove("oculto");
    vistaInicio?.classList.add("oculto");
    vistaChat?.classList.add("oculto");
    return;
  }
  vistaAuth?.classList.add("oculto");
  vistaInicio?.classList.toggle("oculto", nombre !== "inicio");
  vistaChat?.classList.toggle("oculto", nombre !== "chat");
  if (nombre === "chat") {
    configurarMenuDesplegableChat();
    limpiarEstadoActivo();
  }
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
      if (typeof msg.indice !== "number") {
        msg.indice = msg.variantes.length - 1;
      }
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
  const escapado = escaparHTML(texto);
  return escapado
    .replace(/\*([^*\n]+)\*/g, "<em>*$1*</em>")
    .replace(/\r?\n/g, "<br>");
}

function crearNotaBreve(personaje) {
  const base = (personaje.saludo || personaje.prompt || "").replace(/\s+/g, " ").trim();
  if (!base) return "Listo para empezar una escena.";
  return base.length > 120 ? `${base.slice(0, 117).trim()}...` : base;
}

function comprimirImagen(file, maxAncho = 720, calidad = 0.78) {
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
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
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
  boxConfig?.classList.add("oculto");
  boxMemoria?.classList.add("oculto");
  boxCrear?.classList.add("oculto");
  boxOC?.classList.add("oculto");
}

function cerrarFichaPublicar() {
  publicarBox?.classList.add("oculto");
  formPublicar?.reset();
  if (inputEditId) inputEditId.value = "";
  if (tituloFichaPublicar) tituloFichaPublicar.textContent = "Publicar personaje";
  if (btnSubmitPublicar) btnSubmitPublicar.textContent = "Publicar en el muro";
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
      previewFoto.src = "";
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
    mostrarAviso("Debe quedar al menos un personaje en Cocci.");
    return;
  }
  const p = estadoApp.personajes.find((item) => item.id === personajeId);
  if (!p || !window.confirm(`¿Borrar a ${p.nombre} y sus chats?`)) return;

  estadoApp.personajes = estadoApp.personajes.filter((item) => item.id !== personajeId);
  if (estadoApp.activoId === personajeId) {
    estadoApp.activoId = estadoApp.personajes[0].id;
  }
  guardar();
  renderTodo();
  mostrarAviso(`${p.nombre} fue eliminado.`);
}

function renderIndiceConversaciones() {
  if (!elIndice) return;
  const activo = getPersonaje();
  const conHistorial = estadoApp.personajes.filter((p) => totalMensajesPersonaje(p) > 0);

  elIndice.innerHTML = "";
  if (conHistorial.length === 0) {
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

    const nombreSpan = document.createElement("span");
    nombreSpan.textContent = p.nombre;
    btn.appendChild(nombreSpan);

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
    if (p.imagen) {
      elAvatar.innerHTML = `<img src="${escaparHTML(p.imagen)}" alt="${escaparHTML(p.nombre)}" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
    } else {
      elAvatar.textContent = p.nombre.slice(0, 1).toUpperCase();
    }
  }
  limpiarEstadoActivo();

  const elApi = document.getElementById("api-key");
  const elMem = document.getElementById("memoria-texto");
  const elOcNombre = document.getElementById("oc-nombre");
  const elOcDesc = document.getElementById("oc-desc");

  if (elApi) elApi.value = estadoApp.apiKey || "";
  if (elEstadoApiKey) {
    elEstadoApiKey.textContent = estadoApp.apiKey ? "Clave guardada en este navegador" : "Sin clave guardada";
  }
  if (elMem) elMem.value = chat.memoria || "";
  if (elOcNombre) elOcNombre.value = estadoApp.oc?.nombre || "";
  if (elOcDesc) elOcDesc.value = estadoApp.oc?.descripcion || "";

  if (!elMensajes) return;
  elMensajes.innerHTML = "";

  const textoApertura = p.saludo || chat.saludo;
  if (textoApertura) {
    agregarFila(textoApertura, false, null, true);
  }

  chat.historial.forEach((msg, idx) => {
    if (msg.rol === "user") {
      agregarFila(msg.texto, true);
    } else {
      agregarFila(msg.texto, false, {
        mensajeIdx: idx,
        actual: msg.indice,
        total: msg.variantes.length
      });
    }
  });
}

function agregarFila(texto, esUsuario, metaVariante = null, esApertura = false) {
  if (!elMensajes) return null;
  const fila = document.createElement("div");
  fila.className = `fila ${esUsuario ? "usuario" : ""} ${esApertura ? "fila--apertura" : ""}`;

  const burbuja = document.createElement("div");
  burbuja.className = "burbuja";
  burbuja.innerHTML = formatearBurbujaHTML(texto);
  fila.appendChild(burbuja);

  if (!esUsuario && metaVariante && metaVariante.total > 1) {
    const bar = document.createElement("div");
    bar.className = "variantes-bar";

    const btnPrev = document.createElement("button");
    btnPrev.type = "button";
    btnPrev.className = "btn-variante";
    btnPrev.textContent = "‹";
    btnPrev.disabled = metaVariante.actual <= 0;
    btnPrev.onclick = () => cambiarVariante(metaVariante.mensajeIdx, -1);

    const contador = document.createElement("span");
    contador.textContent = `${metaVariante.actual + 1}/${metaVariante.total}`;

    const btnNext = document.createElement("button");
    btnNext.type = "button";
    btnNext.className = "btn-variante";
    btnNext.textContent = "›";
    btnNext.disabled = metaVariante.actual >= metaVariante.total - 1;
    btnNext.onclick = () => cambiarVariante(metaVariante.mensajeIdx, 1);

    bar.append(btnPrev, contador, btnNext);
    fila.appendChild(bar);
  }

  elMensajes.appendChild(fila);
  elMensajes.scrollTop = elMensajes.scrollHeight;
  return fila;
}

function cambiarVariante(mensajeIdx, delta) {
  const chat = getChatActivo();
  if (!chat) return;
  normalizarHistorialChat(chat);
  const msg = chat.historial[mensajeIdx];
  if (!msg || msg.rol !== "model") return;

  const siguiente = Math.min(msg.variantes.length - 1, Math.max(0, msg.indice + delta));
  msg.indice = siguiente;
  msg.texto = msg.variantes[siguiente];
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

  if (filtrados.length === 0) {
    muro.innerHTML = `<p style="opacity:0.75;">No hay personajes aquí todavía. Usa <strong>+ Publicar personaje</strong> o cambia de filtro.</p>`;
    return;
  }

  muro.innerHTML = filtrados
    .map(
      (p, idx) => `
      <article class="pin-card pin-card--lateral" data-id="${escaparHTML(p.id)}">
        <div class="pin-media-col">
          ${
            p.imagen
              ? `<img src="${p.imagen}" alt="${escaparHTML(p.nombre)}" class="pin-cover ${idx % 2 === 0 ? "pin-cover--a" : "pin-cover--b"}">`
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

function construirPromptSistema(personaje, chat) {
  const nombreOC = estadoApp.oc?.nombre || "el usuario";
  const descOC = estadoApp.oc?.descripcion || "Sin descripción adicional.";
  const memoriaChat = chat?.memoria?.trim() || "Sin hechos puntuales registrados en este chat.";
  const apertura = (personaje.saludo || chat?.saludo || "").trim();
  const tonoGuia = INSTRUCCIONES_TONO[personaje.tono] || "";

  return `
INSTRUCCIÓN PRINCIPAL (INQUEBRANTABLE):
Eres un actor de roleplay inmersivo. NUNCA actúes como un asistente de IA, NUNCA digas "como inteligencia artificial" y NUNCA uses lenguaje moderno o corporativo si no encaja con la época o naturaleza del personaje.

IDENTIDAD DEL PERSONAJE:
${personaje.prompt}

ESTILO DE INTERPRETACIÓN:
- Habla, piensa y reacciona EXCLUSIVAMENTE como ${personaje.nombre}.
- Usa *asteriscos* para acciones físicas, miradas, gestos y ambiente, y texto normal para lo que dice en voz alta.
- Mantén sus defectos, sesgos, humor y forma de hablar en todo momento. No seas amable si el personaje no lo es.
${tonoGuia ? `- Ritmo y tono: ${tonoGuia}` : ""}

[PERFIL DEL USUARIO / OC]
Nombre: ${nombreOC}
Descripción: ${descOC}

[APERTURA DE LA ESCENA — YA OCURRIÓ AL INICIO]
${apertura || "Sin apertura previa."}

[MEMORIA PUNTUAL DE ESTE CHAT — NO INVENTES NI CONTRADIGAS ESTO]
${memoriaChat}
`.trim();
}

function traducirErrorGemini(status, rawText) {
  if (status === 400 || status === 403) return "API Key inválida o sin permisos en Gemini.";
  if (status === 429) return "Límite de cuota alcanzado en Gemini. Espera un momento e inténtalo de nuevo.";
  return `Error ${status}: ${rawText.slice(0, 140)}`;
}

async function pedirRespuestaIA(personaje, chat, historialOverride = null) {
  if (!estadoApp.apiKey) {
    return "Falta tu API Key. Haz clic en '⚙️ API Key', pégala y guarda.";
  }

  const modelos = [GEMINI_MODEL, "gemini-flash-lite-latest"].filter(
    (m, i, arr) => m && arr.indexOf(m) === i
  );
  const baseHistorial = (historialOverride || chat.historial || []).slice(-10);
  const contents = baseHistorial
    .filter((m) => typeof m.texto === "string" && m.texto.trim().length > 0)
    .map((m) => ({
      role: m.rol === "user" ? "user" : "model",
      parts: [{ text: m.texto }]
    }));

  let ultimoError = null;

  for (const modelo of modelos) {
    for (let intento = 0; intento < 2; intento++) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 25000);

      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent?key=${encodeURIComponent(estadoApp.apiKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: construirPromptSistema(personaje, chat) }] },
              generationConfig: { maxOutputTokens: 2048, temperature: 0.9 },
              contents
            })
          }
        );
        clearTimeout(timeoutId);

        if (res.ok) {
          const data = await res.json();
          return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "No recibí respuesta.";
        }

        const err = await res.text();
        ultimoError = new Error(traducirErrorGemini(res.status, err));
        if (res.status !== 503) throw ultimoError;
        await new Promise((r) => setTimeout(r, 1200 * (intento + 1)));
      } catch (err) {
        clearTimeout(timeoutId);
        if (err?.name === "AbortError") {
          ultimoError = new Error("La respuesta tardó demasiado y se agotó el tiempo.");
          continue;
        }
        throw err;
      }
    }
  }

  throw ultimoError;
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
  const filaEscribiendo = agregarFila("...", false);

  try {
    const respuesta = await pedirRespuestaIA(p, chat);
    filaEscribiendo?.remove();
    chat.historial.push({ rol: "model", texto: respuesta, variantes: [respuesta], indice: 0 });
    guardar();
    renderChat();
    renderIndiceConversaciones();
    renderSidebar();
  } catch (e) {
    filaEscribiendo?.remove();
    agregarFila(`Error al conectar con la IA (${e.message}).`, false);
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
    mostrarAviso("No hay una respuesta del personaje para regenerar todavía.");
    return;
  }

  mostrarEstadoEscribiendo("Generando otra opción...");
  const filaCarga = agregarFila("...", false);

  try {
    const historialSinUltima = chat.historial.slice(0, -1);
    const nuevaRespuesta = await pedirRespuestaIA(p, chat, historialSinUltima);
    filaCarga?.remove();

    ultimo.variantes.push(nuevaRespuesta);
    ultimo.indice = ultimo.variantes.length - 1;
    ultimo.texto = nuevaRespuesta;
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
  guardar();
  renderChat();
  renderIndiceConversaciones();
  renderSidebar();
  mostrarAviso("Escena reiniciada. Se conservó el mensaje de inicio y la memoria puntual.");
}

// Exportar / Importar JSON
document.getElementById("btn-exportar-json")?.addEventListener("click", () => {
  const respaldo = {
    app: "cocci",
    version: 2,
    exportadoEn: new Date().toISOString(),
    oc: estadoApp.oc,
    personajes: estadoApp.personajes
  };
  const blob = new Blob([JSON.stringify(respaldo, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `cocci-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
  mostrarAviso("Respaldo JSON descargado.");
});

document.getElementById("btn-importar-json")?.addEventListener("click", () => {
  inputImportarJson?.click();
});

inputImportarJson?.addEventListener("change", async () => {
  const file = inputImportarJson.files?.[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data.personajes) || data.personajes.length === 0) {
      mostrarAviso("Ese JSON no contiene personajes válidos.");
      return;
    }
    estadoApp.personajes = data.personajes.map(normalizarPersonaje);
    if (data.oc) estadoApp.oc = { ...estadoApp.oc, ...data.oc };
    estadoApp.activoId = estadoApp.personajes[0].id;
    guardar();
    renderTodo();
    mostrarAviso(`Se importaron ${estadoApp.personajes.length} personajes.`);
  } catch {
    mostrarAviso("No se pudo leer el archivo JSON.");
  } finally {
    inputImportarJson.value = "";
  }
});

// Auth con Google + modo local
btnGoogleLogin?.addEventListener("click", async () => {
  if (window.location.protocol === "file:") {
    mostrarAuthEstado("Abre Cocci con un servidor local (ej. Live Server o hosting), no desde file://.");
    return;
  }
  if (!sb) {
    mostrarAuthEstado("Falta configurar SUPABASE_URL y SUPABASE_ANON_KEY en app.js. Puedes usar el modo local.");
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
  estadoApp = cargarEstadoUsuario();
  if (usuarioCorreoInicio) {
    usuarioCorreoInicio.textContent = "Modo local";
    usuarioCorreoInicio.classList.remove("oculto");
  }
  renderTodo();
  mostrarVista("inicio");
});

async function cerrarSesion() {
  if (sb && usuarioActual) await sb.auth.signOut();
  usuarioActual = null;
  modoLocalSinCuenta = false;
  usuarioCorreoInicio?.classList.add("oculto");
  mostrarVista("auth");
}

document.getElementById("btn-cerrar-sesion")?.addEventListener("click", cerrarSesion);
document.getElementById("btn-cerrar-sesion-chat")?.addEventListener("click", cerrarSesion);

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

// Escenas / chats múltiples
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
  const nuevoChat = {
    id: `chat_${Date.now()}`,
    titulo: `Escena ${p.chats.length + 1}`,
    memoria: "",
    historial: [],
    saludo: p.saludo || SALUDO_POR_DEFECTO
  };
  p.chats.push(nuevoChat);
  p.chatActivoId = nuevoChat.id;
  guardar();
  renderTodo();
  mostrarAviso(`Se creó ${nuevoChat.titulo}.`);
});

document.getElementById("btn-renombrar-chat")?.addEventListener("click", () => {
  const chat = getChatActivo();
  if (!chat) return;
  const nuevoTitulo = window.prompt("Nuevo nombre para esta escena:", chat.titulo || "Escena");
  if (!nuevoTitulo || !nuevoTitulo.trim()) return;
  chat.titulo = nuevoTitulo.trim();
  guardar();
  renderChat();
  mostrarAviso("Escena renombrada.");
});

document.getElementById("btn-borrar-chat")?.addEventListener("click", () => {
  const p = getPersonaje();
  if (!p || p.chats.length <= 1) {
    mostrarAviso("Debe quedar al menos una escena para este personaje.");
    return;
  }
  const chat = getChatActivo(p);
  if (!chat || !window.confirm(`¿Quitar "${chat.titulo}" y su memoria puntual?`)) return;
  p.chats = p.chats.filter((c) => c.id !== chat.id);
  p.chatActivoId = p.chats[0].id;
  guardar();
  renderTodo();
  mostrarAviso("Escena eliminada.");
});

// Ficha publicar / editar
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
  const comprimida = await comprimirImagen(file);
  previewFoto.src = comprimida;
  previewFoto.classList.remove("oculto");
});

formPublicar?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const editId = inputEditId?.value.trim();
  const file = inputFoto?.files?.[0];
  const nuevaImagen = file ? await comprimirImagen(file) : "";
  const nombre = document.getElementById("pub-nombre").value.trim();
  if (!nombre) return;

  const tono = document.getElementById("pub-tono")?.value || "lento-poetico";
  const tag = document.getElementById("pub-tag").value;
  const autor = document.getElementById("pub-autor").value.trim() || "@anónimo";
  const saludo = document.getElementById("pub-saludo").value.trim() || SALUDO_POR_DEFECTO;
  const promptBase = document.getElementById("pub-prompt").value.trim();
  const tonoExtra = INSTRUCCIONES_TONO[tono] ? `\nTono deseado: ${INSTRUCCIONES_TONO[tono]}` : "";
  const promptFinal = promptBase.includes("Tono deseado:") ? promptBase : `${promptBase}${tonoExtra}`;

  if (editId) {
    const existente = estadoApp.personajes.find((item) => item.id === editId);
    if (existente) {
      const imagenAnterior = existente.imagen || "";
      existente.nombre = nombre;
      existente.tag = tag;
      existente.tono = tono;
      existente.autor = autor;
      existente.saludo = saludo;
      existente.prompt = promptFinal;
      if (Array.isArray(existente.chats)) {
        existente.chats = existente.chats.map((c) => ({ ...c, saludo }));
      }
      if (nuevaImagen) existente.imagen = nuevaImagen;

      estadoApp.activoId = existente.id;
      if (!guardar() && nuevaImagen) {
        existente.imagen = imagenAnterior;
        guardar(true);
      }
      renderTodo();
      cerrarFichaPublicar();
      mostrarAviso(`${existente.nombre} actualizado.`);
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
    prompt: promptFinal,
    chatActivoId: "chat_1",
    chats: [crearChatBase(saludo)]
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

// Filtros y buscador
document.getElementById("filtros-genero")?.addEventListener("click", (e) => {
  const btn = e.target.closest(".chip");
  if (!btn) return;
  document.querySelectorAll(".chip").forEach((c) => c.classList.remove("activo"));
  btn.classList.add("activo");
  filtroActual = btn.dataset.tag || "todos";
  renderMuro(estadoApp.personajes);
});

buscarInput?.addEventListener("input", () => renderMuro(estadoApp.personajes));

// Muro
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
document.getElementById("btn-duplicar-activo")?.addEventListener("click", () => duplicarPersonaje(getPersonaje().id));
document.getElementById("btn-editar-activo")?.addEventListener("click", () => abrirFichaEditar(getPersonaje().id));
document.getElementById("btn-borrar-activo")?.addEventListener("click", () => borrarPersonaje(getPersonaje().id));
document.getElementById("btn-regenerar")?.addEventListener("click", regenerarUltimaRespuesta);
document.getElementById("btn-reiniciar-chat")?.addEventListener("click", reiniciarChatActual);

document.getElementById("btn-config")?.addEventListener("click", () => {
  const oculto = boxConfig?.classList.contains("oculto");
  cerrarPaneles();
  if (oculto) boxConfig?.classList.remove("oculto");
});

document.getElementById("btn-memoria")?.addEventListener("click", () => {
  const oculto = boxMemoria?.classList.contains("oculto");
  cerrarPaneles();
  if (oculto) boxMemoria?.classList.remove("oculto");
});

document.getElementById("btn-nuevo-personaje")?.addEventListener("click", () => {
  const oculto = boxCrear?.classList.contains("oculto");
  cerrarPaneles();
  if (oculto) boxCrear?.classList.remove("oculto");
});

document.getElementById("btn-mi-oc")?.addEventListener("click", () => {
  const oculto = boxOC?.classList.contains("oculto");
  cerrarPaneles();
  if (oculto) boxOC?.classList.remove("oculto");
});

document.getElementById("btn-guardar-config")?.addEventListener("click", () => {
  estadoApp.apiKey = document.getElementById("api-key").value.trim();
  guardar();
  renderChat();
  boxConfig?.classList.add("oculto");
  mostrarAviso("API Key guardada.");
});

document.getElementById("btn-guardar-memoria")?.addEventListener("click", () => {
  const chat = getChatActivo();
  if (!chat) return;
  chat.memoria = document.getElementById("memoria-texto").value.trim();
  guardar();
  boxMemoria?.classList.add("oculto");
  mostrarAviso("Memoria guardada solo para este chat.");
});

document.getElementById("btn-limpiar-memoria")?.addEventListener("click", () => {
  const chat = getChatActivo();
  if (!chat) return;
  chat.memoria = "";
  document.getElementById("memoria-texto").value = "";
  guardar();
  mostrarAviso("Memoria de este chat limpiada.");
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
    chats: [crearChatBase(saludo)]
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

async function iniciarAuth() {
  inyectarEstilosMuroLateral();
  configurarMenuDesplegableChat();

  if (!sb) {
    mostrarVista("auth");
    mostrarAuthEstado("Google OAuth aún no está configurado en app.js; puedes entrar en modo local.");
    return;
  }

  const { data } = await sb.auth.getSession();
  usuarioActual = data?.session?.user || null;

  if (usuarioActual) {
    estadoApp = cargarEstadoUsuario();
    if (usuarioCorreoInicio) {
      usuarioCorreoInicio.textContent = usuarioActual.email || "Cuenta Google";
      usuarioCorreoInicio.classList.remove("oculto");
    }
    renderTodo();
    mostrarVista("inicio");
  } else {
    mostrarVista("auth");
  }

  sb.auth.onAuthStateChange((_event, session) => {
    usuarioActual = session?.user || null;
    if (usuarioActual) {
      estadoApp = cargarEstadoUsuario();
      if (usuarioCorreoInicio) {
        usuarioCorreoInicio.textContent = usuarioActual.email || "Cuenta Google";
        usuarioCorreoInicio.classList.remove("oculto");
      }
      renderTodo();
      mostrarVista("inicio");
    } else if (!modoLocalSinCuenta) {
      usuarioCorreoInicio?.classList.add("oculto");
      mostrarVista("auth");
    }
  });
}

iniciarAuth();
