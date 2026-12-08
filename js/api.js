// Cliente del servicio de IA: una función por endpoint.
const Api = (() => {
  let base = (() => {
    try { return localStorage.getItem("api_url") || window.CONFIG.API_URL_POR_DEFECTO; }
    catch { return window.CONFIG.API_URL_POR_DEFECTO; }
  })();

  async function llamar(ruta, opciones = {}) {
    let r;
    try {
      r = await fetch(base.replace(/\/$/, "") + ruta, opciones);
    } catch {
      throw new Error(`No se pudo conectar con la API en ${base}. ¿Está encendida?`);
    }
    const texto = await r.text();
    let cuerpo = null;
    try { cuerpo = texto ? JSON.parse(texto) : null; } catch { cuerpo = { detail: texto }; }
    if (!r.ok) {
      const d = cuerpo && cuerpo.detail;
      const msg = Array.isArray(d) ? d.map(e => e.msg).join("; ") : (d || `Error ${r.status}`);
      const error = new Error(msg);
      error.status = r.status;
      throw error;
    }
    return cuerpo;
  }

  const json = (metodo, cuerpo) => ({
    method: metodo, headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo),
  });
  const archivo = (f) => { const fd = new FormData(); fd.append("archivo", f); return { method: "POST", body: fd }; };
  const consulta = (params) => {
    const p = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== "");
    return p.length ? "?" + new URLSearchParams(p).toString() : "";
  };

  return {
    get url() { return base; },
    set url(v) { base = v; try { localStorage.setItem("api_url", v); } catch { /* sin almacenamiento */ } },
    salud: () => llamar("/salud"),
    // Datos
    cargar: (f) => llamar("/datos/cargas", archivo(f)),
    cargas: () => llamar("/datos/cargas"),
    resumen: () => llamar("/datos/resumen"),
    // Predicciones e historial
    predecir: (flux, identificador) => llamar("/predicciones", json("POST", { flux, identificador })),
    predecirArchivo: (f) => llamar("/predicciones/archivo", archivo(f)),
    historial: ({ origen, estado, limite, desplazamiento }) =>
      llamar("/predicciones" + consulta({ origen, estado, limite, desplazamiento })),
    detalle: (id) => llamar(`/predicciones/${id}`),
    // Validación humana: 1 = con planeta, 0 = sin planeta, null = sin validar
    validar: (id, resultadoReal) => llamar(`/predicciones/${id}/resultado-real`, json("PUT", { resultado_real: resultadoReal })),
    // Entrenamiento y modelo
    entrenar: (activar) => llamar("/modelo/entrenar", json("POST", { activar })),
    metricas: () => llamar("/modelo/metricas"),
    versiones: () => llamar("/modelo/versiones"),
    version: (id) => llamar(`/modelo/versiones/${id}`),
    activar: (id) => llamar(`/modelo/versiones/${id}/activar`, { method: "PUT" }),
  };
})();
