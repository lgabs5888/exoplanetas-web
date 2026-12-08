// Pestaña "Cargar datos": envía un CSV etiquetado y muestra el resultado de la validación fila por fila.
let archivoCarga = null;
zonaArchivo("#zona-carga", "#archivo-carga", "#nombre-carga", "#btn-cargar", (f) => { archivoCarga = f; });

function tarjetaCarga(c) {
  const motivos = c.motivos_invalidas.length ? `
    <h3>Motivos de las filas inválidas</h3>
    <ul class="motivos">${c.motivos_invalidas.map(m => `<li>${esc(m)}</li>`).join("")}</ul>
    ${c.filas_invalidas > c.motivos_invalidas.length
      ? `<p class="ayuda">Se muestran los primeros ${c.motivos_invalidas.length} de ${entero(c.filas_invalidas)} motivos.</p>` : ""}` : "";
  return `<div class="tarjeta">
    <h2>Resultado de la carga: ${esc(c.nombre_archivo)}</h2>
    <p class="mensaje-carga">Se enviaron <strong>${entero(c.filas_enviadas)}</strong> filas para carga:
      <span class="txt-ok">se cargaron exitosamente ${entero(c.filas_cargadas)} filas</span>;
      <span class="txt-alerta">${entero(c.filas_duplicadas)} filas no fueron cargadas por duplicidad</span>;
      <span class="txt-error">${entero(c.filas_invalidas)} filas eran inválidas</span>.</p>
    <div class="resumen">
      <div><strong>${entero(c.filas_enviadas)}</strong><small>filas enviadas</small></div>
      <div class="caja-ok"><strong>${entero(c.filas_cargadas)}</strong><small>cargadas</small></div>
      <div class="caja-alerta"><strong>${entero(c.filas_duplicadas)}</strong><small>duplicadas (no cargadas)</small></div>
      <div class="caja-error"><strong>${entero(c.filas_invalidas)}</strong><small>inválidas (no cargadas)</small></div>
    </div>
    ${motivos}
  </div>`;
}

$("#btn-cargar").addEventListener("click", (e) => conCarga(e.target, async () => {
  const detener = progreso("#estado-carga", "Cargando y validando…");
  try {
    const c = await Api.cargar(archivoCarga);
    $("#resultado-carga").innerHTML = tarjetaCarga(c);
    aviso(`Carga terminada: ${c.filas_cargadas} filas nuevas.`, "ok");
  } finally {
    detener();
    $("#estado-carga").innerHTML = "";
  }
  await cargarPestanaDatos();
}));

async function cargarPestanaDatos() {
  try {
    const [r, cargas] = await Promise.all([actualizarResumen(), Api.cargas()]);
    $("#aviso-vacia").innerHTML = r.filas_carga === 0 && r.predicciones === 0
      ? '<div class="tarjeta aviso-fijo">La base de datos está vacía. Carga un archivo para empezar.</div>' : "";
    $("#tabla-cargas").innerHTML = cargas.length ? `
      <table><thead><tr><th>#</th><th>Archivo</th><th>Fecha</th><th>Enviadas</th><th>Cargadas</th><th>Duplicadas</th><th>Inválidas</th></tr></thead>
      <tbody>${cargas.map(c => `<tr><td>${c.id}</td><td>${esc(c.nombre_archivo)}</td><td>${fecha(c.cargado_en)}</td>
        <td>${entero(c.filas_enviadas)}</td><td class="txt-ok">${entero(c.filas_cargadas)}</td>
        <td class="txt-alerta">${entero(c.filas_duplicadas)}</td><td class="txt-error">${entero(c.filas_invalidas)}</td></tr>`).join("")}
      </tbody></table>` : '<p class="vacio">Todavía no se cargó ningún archivo.</p>';
    $("#resumen-base").innerHTML = `<div class="kpis">
      <div><strong>${entero(r.filas_carga)}</strong><small>filas cargadas desde archivos</small></div>
      <div><strong>${entero(r.predicciones)}</strong><small>predicciones de la IA</small></div>
      <div><strong>${entero(r.predicciones_validadas)}</strong><small>predicciones validadas por una persona</small></div>
      <div><strong>${entero(r.filas_para_entrenar)}</strong><small>filas para entrenar (${entero(r.positivos_para_entrenar)} con planeta)</small></div>
      <div><strong>${r.modelo_activo ? esc(r.modelo_activo) : "—"}</strong><small>modelo activo</small></div>
    </div>`;
  } catch (e) {
    $("#tabla-cargas").innerHTML = `<p class="vacio">${esc(e.message)}</p>`;
  }
}
cargadores.cargar = cargarPestanaDatos;
$("#btn-actualizar-cargas").addEventListener("click", cargarPestanaDatos);
