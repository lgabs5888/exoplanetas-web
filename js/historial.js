// Pestaña "Historial": todas las filas de la tabla predicciones (cargadas y predichas).
const pag = { limite: 20, desplazamiento: 0, total: 0 };
const ORIGEN = { carga: "Carga", prediccion: "Predicción" };

async function cargarHistorial() {
  try {
    const h = await Api.historial({
      origen: $("#filtro-origen").value || undefined, limite: pag.limite, desplazamiento: pag.desplazamiento,
    });
    pag.total = h.total;
    $("#tabla-historial").innerHTML = h.items.length ? `
      <table><thead><tr><th>#</th><th>Fecha</th><th>Estrella</th><th>Origen</th><th>Probabilidad</th>
        <th>Resultado IA</th><th>Resultado real</th><th>Modelo</th></tr></thead>
      <tbody>${h.items.map(p => `<tr data-id="${p.id}" class="clicable">
        <td>${p.id}</td><td>${fecha(p.creado_en)}</td><td>${esc(p.identificador || "—")}</td>
        <td><span class="chip origen-${p.origen}">${ORIGEN[p.origen]}</span></td><td>${barra(p.probabilidad)}</td>
        <td>${chip(p.resultado_ia)}</td><td>${chip(p.resultado_real)}</td><td>${esc(p.modelo_version || "—")}</td></tr>`).join("")}
      </tbody></table>` : '<p class="vacio">Todavía no hay filas en la base de datos.</p>';
    paginar(pag, "#pag-info", "#pag-anterior", "#pag-siguiente");
    $$("#tabla-historial tr.clicable").forEach(tr => tr.addEventListener("click", async () => {
      $("#detalle-historial").innerHTML = '<div class="tarjeta" id="curva-historial"></div>';
      await mostrarCurva(tr.dataset.id, "#curva-historial").catch(e => aviso(e.message, "error"));
      $("#detalle-historial").scrollIntoView({ behavior: "smooth" });
    }));
  } catch (e) { $("#tabla-historial").innerHTML = `<p class="vacio">${esc(e.message)}</p>`; }
}
cargadores.historial = () => { pag.desplazamiento = 0; cargarHistorial(); };
$("#btn-actualizar-historial").addEventListener("click", cargarHistorial);
$("#filtro-origen").addEventListener("change", cargadores.historial);
$("#pag-anterior").addEventListener("click", () => { pag.desplazamiento = Math.max(0, pag.desplazamiento - pag.limite); cargarHistorial(); });
$("#pag-siguiente").addEventListener("click", () => { pag.desplazamiento += pag.limite; cargarHistorial(); });
