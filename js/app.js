// Funciones comunes de la interfaz: utilidades, pestañas, conexión y estado de la base.
const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pct = (v) => v == null ? "—" : (v * 100).toFixed(1) + " %";
const num = (v, d = 3) => v == null ? "—" : Number(v).toFixed(d);
const entero = (v) => v == null ? "—" : Number(v).toLocaleString("es-BO");
const fecha = (t) => t ? new Date(t.replace(" ", "T") + "Z").toLocaleString("es-BO") : "—";

function aviso(msg, tipo = "info") {
  const a = $("#aviso");
  a.textContent = msg; a.className = `aviso visible ${tipo}`;
  clearTimeout(aviso.t); aviso.t = setTimeout(() => a.classList.remove("visible"), 5000);
}

async function conCarga(boton, fn) {
  const texto = boton.textContent;
  boton.disabled = true; boton.classList.add("cargando");
  try { return await fn(); }
  catch (e) { aviso(e.message, "error"); }
  finally { boton.disabled = false; boton.classList.remove("cargando"); boton.textContent = texto; }
}

// Resultado de la IA o valor real: 1 = con planeta, 0 = sin planeta, null = vacío
const chip = (v) => v == null ? "—"
  : (v === 1 ? '<span class="chip planeta">Con planeta</span>' : '<span class="chip">Sin planeta</span>');
const barra = (p) => p == null ? "—"
  : `<div class="barra"><span style="width:${(p * 100).toFixed(1)}%"></span></div><small>${pct(p)}</small>`;

// Zona para elegir o arrastrar un archivo CSV
function zonaArchivo(zona, input, nombre, boton, alElegir) {
  const elegir = (f) => {
    alElegir(f || null);
    $(nombre).textContent = f ? `${f.name} (${(f.size / 1e6).toFixed(1)} MB)` : "";
    $(boton).disabled = !f;
  };
  $(input).addEventListener("change", (ev) => elegir(ev.target.files[0]));
  const z = $(zona);
  z.addEventListener("dragover", (e) => { e.preventDefault(); z.classList.add("arrastrando"); });
  z.addEventListener("dragleave", () => z.classList.remove("arrastrando"));
  z.addEventListener("drop", (e) => {
    e.preventDefault(); z.classList.remove("arrastrando");
    if (!z.classList.contains("deshabilitada")) elegir(e.dataTransfer.files[0]);
  });
}

// Progreso con contador de segundos. Devuelve una función para detenerlo.
function progreso(destino, texto) {
  const inicio = Date.now();
  $(destino).innerHTML = `<p class="progreso"><span class="giro"></span><span class="txt">${esc(texto)}</span></p>`;
  const t = setInterval(() => {
    const el = $(destino + " .txt");
    if (el) el.textContent = `${texto} ${Math.round((Date.now() - inicio) / 1000)} s`;
  }, 1000);
  return () => clearInterval(t);
}

// Paginación reutilizable
function paginar(estado, info, anterior, siguiente) {
  const hasta = Math.min(estado.desplazamiento + estado.limite, estado.total);
  $(info).textContent = estado.total ? `${entero(estado.desplazamiento + 1)}–${entero(hasta)} de ${entero(estado.total)}` : "";
  $(anterior).disabled = estado.desplazamiento === 0;
  $(siguiente).disabled = hasta >= estado.total;
}

// ------------------------------------------------------------ estado de la base
// Resumen de la base (GET /datos/resumen). Lo usan varias pestañas.
const Sistema = { resumen: null };
async function actualizarResumen() {
  Sistema.resumen = await Api.resumen();
  return Sistema.resumen;
}

async function comprobarConexion() {
  const e = $("#estado-api");
  try {
    const s = await Api.salud();
    e.textContent = s.modelo_activo ? `Conectado · modelo ${s.modelo_activo}` : "Conectado · sin modelo";
    e.className = "estado ok";
  } catch {
    e.textContent = "Sin conexión"; e.className = "estado error";
  }
}

// ------------------------------------------------------------ pestañas
// Cada pestaña registra en `cargadores` la función que la actualiza al abrirla.
const cargadores = {};
function abrirPestana(nombre) {
  $$(".pestana").forEach(x => x.classList.toggle("activa", x.dataset.vista === nombre));
  $$(".vista").forEach(v => v.classList.toggle("activa", v.id === "vista-" + nombre));
  cargadores[nombre]?.();
}
$$(".pestana").forEach(b => b.addEventListener("click", () => abrirPestana(b.dataset.vista)));
// Enlaces a otra pestaña (también los que se agregan después con innerHTML)
document.addEventListener("click", (e) => {
  const a = e.target.closest("[data-ir]");
  if (a) { e.preventDefault(); abrirPestana(a.dataset.ir); }
});
