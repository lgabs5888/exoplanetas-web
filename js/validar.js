// Pestaña "Validar": una persona ingresa a mano el valor real de cada predicción (no es obligatorio).
const pagValidar = { limite: 20, desplazamiento: 0, total: 0 };

function selectorReal(p) {
  const op = (valor, texto) => `<option value="${valor}" ${String(p.resultado_real ?? "") === valor ? "selected" : ""}>${texto}</option>`;
  return `<select class="sel-real" data-id="${p.id}" aria-label="Resultado real de la predicción ${p.id}">
    ${op("", "Sin validar")}${op("1", "Con planeta")}${op("0", "Sin planeta")}</select>`;
}

async function contadoresValidacion() {
  const r = await actualizarResumen();
  $("#contadores-validar").innerHTML = `<div class="resumen">
    <div><strong>${entero(r.predicciones)}</strong><small>predicciones de la IA</small></div>
    <div class="caja-ok"><strong>${entero(r.predicciones_validadas)}</strong><small>validadas por una persona</small></div>
    <div class="caja-alerta"><strong>${entero(r.predicciones_pendientes)}</strong><small>pendientes de validar</small></div>
  </div>`;
}

async function cargarValidar() {
  try {
    const filtro = $("#filtro-validar").value;   // pendiente, validada o todas
    const h = await Api.historial({
      origen: "prediccion", estado: filtro === "todas" ? undefined : filtro,
      limite: pagValidar.limite, desplazamiento: pagValidar.desplazamiento,
    });
    pagValidar.total = h.total;
    $("#tabla-validar").innerHTML = h.items.length ? `
      <table><thead><tr><th>#</th><th>Estrella</th><th>Fecha</th><th>Probabilidad</th><th>Resultado IA</th><th>Resultado real</th><th></th></tr></thead>
      <tbody>${h.items.map(p => `<tr>
        <td>${p.id}</td><td>${esc(p.identificador || "—")}</td><td>${fecha(p.creado_en)}</td><td>${barra(p.probabilidad)}</td>
        <td>${chip(p.resultado_ia)}</td><td>${selectorReal(p)}${p.validado_en ? `<small class="detalle">validado ${fecha(p.validado_en)}</small>` : ""}</td>
        <td><button class="btn chico" data-guardar="${p.id}">Guardar</button></td></tr>`).join("")}
      </tbody></table>` : `<p class="vacio">${filtro === "pendiente"
        ? "No hay predicciones pendientes de validar." : "No hay predicciones para mostrar."}
        Las predicciones se hacen en la pestaña <a href="#" data-ir="predecir">Predecir</a>.</p>`;
    paginar(pagValidar, "#pag-info-validar", "#pag-anterior-validar", "#pag-siguiente-validar");
    $$("[data-guardar]").forEach(b => b.addEventListener("click", () => conCarga(b, async () => {
      const valor = $(`.sel-real[data-id="${b.dataset.guardar}"]`).value;
      const p = await Api.validar(b.dataset.guardar, valor === "" ? null : Number(valor));
      aviso(p.resultado_real == null ? `Se quitó la validación de la predicción ${p.id}.`
        : `Predicción ${p.id} validada: ${p.resultado_real === 1 ? "con planeta" : "sin planeta"}.`, "ok");
      await contadoresValidacion();
      if ($("#filtro-validar").value !== "todas") {
        // La fila ya no corresponde al filtro: si era la última de la página, volver una página
        if (pagValidar.desplazamiento && pagValidar.desplazamiento >= pagValidar.total - 1) {
          pagValidar.desplazamiento = Math.max(0, pagValidar.desplazamiento - pagValidar.limite);
        }
        await cargarValidar();
      }
    })));
  } catch (e) { $("#tabla-validar").innerHTML = `<p class="vacio">${esc(e.message)}</p>`; }
}

cargadores.validar = () => { pagValidar.desplazamiento = 0; contadoresValidacion().catch(e => aviso(e.message, "error")); cargarValidar(); };
$("#filtro-validar").addEventListener("change", () => { pagValidar.desplazamiento = 0; cargarValidar(); });
$("#btn-actualizar-validar").addEventListener("click", cargadores.validar);
$("#pag-anterior-validar").addEventListener("click", () => { pagValidar.desplazamiento = Math.max(0, pagValidar.desplazamiento - pagValidar.limite); cargarValidar(); });
$("#pag-siguiente-validar").addEventListener("click", () => { pagValidar.desplazamiento += pagValidar.limite; cargarValidar(); });
