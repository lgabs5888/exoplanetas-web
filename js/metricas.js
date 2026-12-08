// Pestaña "Métricas del modelo": versión activa, monitoreo y evolución por versión.
function bloqueMetricas(titulo, m, nota) {
  return `<div class="tarjeta">
    <h2>${titulo}</h2><p class="ayuda">${nota}</p>
    <div class="kpis">
      ${m.ap !== undefined ? `<div><strong>${num(m.ap, 3)}</strong><small>AP (área bajo precisión-recall)</small></div>` : ""}
      <div><strong>${pct(m.recall)}</strong><small>Recall: planetas encontrados</small></div>
      <div><strong>${pct(m.precision)}</strong><small>Precisión: aciertos al decir "planeta"</small></div>
      <div><strong>${num(m.f1, 3)}</strong><small>F1</small></div>
    </div>
    ${Graficos.matriz(m.matriz_confusion, m.titulo_matriz || "Matriz de confusión")}
  </div>`;
}

// Diferencia con la versión anterior (▲ sube, ▼ baja)
function cambio(actual, anterior) {
  if (actual == null || anterior == null) return "";
  const d = actual - anterior;
  if (Math.abs(d) < 0.0005) return '<small class="cambio">=</small>';
  return `<small class="cambio ${d > 0 ? "sube" : "baja"}">${d > 0 ? "▲" : "▼"} ${Math.abs(d).toFixed(3)}</small>`;
}

function bloqueEvolucion(ev) {
  const filas = ev.map((v, i) => {
    const a = ev[i - 1] || {};
    return `<tr><td>${esc(v.version)} ${v.activo ? '<span class="chip activo">Activa</span>' : ""}</td>
      <td>${entero(v.filas_entrenamiento)}</td><td>${entero(v.filas_carga)}</td><td>${entero(v.filas_validadas)}</td><td>${entero(v.positivos)}</td>
      <td>${num(v.ap, 3)} ${cambio(v.ap, a.ap)}</td><td>${num(v.recall, 3)} ${cambio(v.recall, a.recall)}</td>
      <td>${num(v.precision, 3)} ${cambio(v.precision, a.precision)}</td><td>${num(v.f1, 3)} ${cambio(v.f1, a.f1)}</td>
      <td>${num(v.umbral, 3)}</td></tr>`;
  }).join("");
  return `<div class="tarjeta">
    <h2>Evolución por versión</h2>
    <p class="ayuda">Métricas de validación cruzada de cada versión entrenada, en orden. Pasa el mouse sobre una versión para ver sus valores.</p>
    ${Graficos.lineas(ev)}
    <table><thead><tr><th>Versión</th><th>Filas usadas</th><th>De cargas</th><th>Validadas</th><th>Con planeta</th>
      <th>AP</th><th>Recall</th><th>Precisión</th><th>F1</th><th>Umbral</th></tr></thead><tbody>${filas}</tbody></table>
  </div>`;
}

function bloqueMonitoreo(mo, version) {
  if (!mo) return `<div class="tarjeta"><h2>Monitoreo: IA frente al valor real</h2>
    <p class="vacio">Todavía no hay predicciones de ${esc(version)} validadas por una persona.
      Valídalas en la pestaña <a href="#" data-ir="validar">Validar</a>.</p></div>`;
  const f1 = (2 * mo.vp) / ((2 * mo.vp + mo.fp + mo.fn) || 1);
  return bloqueMetricas("Monitoreo: IA frente al valor real", {
    recall: mo.recall, precision: mo.precision, f1: mo.vp + mo.fp + mo.fn ? f1 : null,
    matriz_confusion: mo, titulo_matriz: "Resultado IA frente a resultado real",
  }, `Compara lo que predijo ${esc(version)} con el valor real que ingresó una persona en ${entero(mo.predicciones_validadas)}
      predicciones (${entero(mo.aciertos)} aciertos).`);
}

async function cargarPestanaMetricas() {
  try {
    const m = await Api.metricas();
    const cv = m.metricas?.validacion_cruzada;
    $("#contenido-metricas").innerHTML = `
      <div class="tarjeta">
        <h2>Modelo activo: ${esc(m.version)}</h2>
        <div class="kpis">
          <div><strong>${esc(m.algoritmo)}</strong><small>algoritmo</small></div>
          <div><strong>${num(m.umbral, 3)}</strong><small>umbral de decisión (máximo F1)</small></div>
          <div><strong>${entero(m.filas_entrenamiento)}</strong><small>filas de entrenamiento: ${entero(m.filas_carga)} de cargas + ${entero(m.filas_validadas)} validadas</small></div>
          <div><strong>${entero(m.positivos)}</strong><small>con planeta</small></div>
        </div>
        <details><summary>Hiperparámetros</summary><pre>${esc(JSON.stringify(m.hiperparametros, null, 2))}</pre></details>
      </div>
      ${cv ? bloqueMetricas("Validación cruzada (5 pliegues)", cv,
        "Cada estrella de entrenamiento se predijo con un modelo que no la había visto.") : ""}
      ${bloqueEvolucion(m.evolucion)}
      ${bloqueMonitoreo(m.monitoreo, m.version)}`;
  } catch (e) {
    $("#contenido-metricas").innerHTML = `<div class="tarjeta"><p class="vacio">${e.status === 503
      ? 'Todavía no hay un modelo entrenado. Carga datos y entrénalo en la pestaña <a href="#" data-ir="entrenamiento">Entrenamiento</a>.'
      : esc(e.message)}</p></div>`;
  }
}
cargadores.metricas = cargarPestanaMetricas;
