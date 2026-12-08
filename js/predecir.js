// Pestaña "Predecir": clasifica estrellas nuevas con el modelo activo.
let archivoPrediccion = null;
zonaArchivo("#zona-prediccion", "#archivo-prediccion", "#nombre-prediccion", "#btn-predecir", (f) => { archivoPrediccion = f; });

async function clasificar(archivo) {
  const res = await Api.predecirArchivo(archivo);
  const filas = res.resultados.map(r => `
    <tr data-id="${r.id}" class="clicable">
      <td>${r.id}</td><td>${esc(r.identificador)}</td><td>${chip(r.resultado_ia)}</td><td>${barra(r.probabilidad)}</td>
      <td>${chip(r.resultado_real)}</td><td>${esc(r.modelo_version)}</td></tr>`).join("");
  const motivos = res.motivos_invalidas.length
    ? `<ul class="motivos">${res.motivos_invalidas.map(m => `<li>${esc(m)}</li>`).join("")}</ul>` : "";
  $("#resultado-prediccion").innerHTML = `
    <div class="tarjeta">
      <div class="resumen">
        <div><strong>${entero(res.total)}</strong><small>filas enviadas</small></div>
        <div class="caja-ok"><strong>${entero(res.predichas)}</strong><small>predichas</small></div>
        <div class="caja-error"><strong>${entero(res.invalidas)}</strong><small>inválidas (no se predijeron)</small></div>
        <div class="destacado"><strong>${entero(res.con_planeta)}</strong><small>con planeta según la IA</small></div>
        <div><strong>${num(res.resultados[0]?.umbral, 3)}</strong><small>umbral de decisión</small></div>
      </div>
      ${motivos}
      ${filas ? `<table><thead><tr><th>#</th><th>Estrella</th><th>Resultado IA</th><th>Probabilidad de planeta</th><th>Resultado real</th><th>Modelo</th></tr></thead>
      <tbody>${filas}</tbody></table>
      <p class="ayuda">El resultado real queda vacío hasta que una persona lo ingresa en la pestaña
        <a href="#" data-ir="validar">Validar</a>. Haz clic en una fila para ver su curva de luz.</p>` : ""}
      <div id="curva-prediccion"></div>
    </div>`;
  $$("#resultado-prediccion tr.clicable").forEach(tr =>
    tr.addEventListener("click", () => mostrarCurva(tr.dataset.id, "#curva-prediccion").catch(e => aviso(e.message, "error"))));
  if (res.resultados.length === 1) await mostrarCurva(res.resultados[0].id, "#curva-prediccion");
}

$("#btn-predecir").addEventListener("click", (e) => conCarga(e.target, () => clasificar(archivoPrediccion)));
$$(".ejemplo").forEach(b => b.addEventListener("click", () => conCarga(b, async () => {
  const r = await fetch(b.dataset.archivo);
  if (!r.ok) throw new Error("No se encontró el archivo de ejemplo.");
  const nombre = b.dataset.archivo.split("/").pop();
  await clasificar(new File([await r.blob()], nombre, { type: "text/csv" }));
})));

// Curva de luz de una fila de la tabla predicciones (cargada o predicha)
async function mostrarCurva(id, destino) {
  const d = await Api.detalle(id);
  const resultado = d.origen === "carga"
    ? `Fila cargada · valor real: ${d.resultado_real === 1 ? "con planeta" : "sin planeta"}`
    : `Predicción · probabilidad ${pct(d.probabilidad)} · modelo ${esc(d.modelo_version)} · valor real: ${
      d.resultado_real == null ? "sin validar" : (d.resultado_real === 1 ? "con planeta" : "sin planeta")}`;
  const tienePlaneta = (d.resultado_ia ?? d.resultado_real) === 1;
  $(destino).innerHTML = `
    <div class="curva">
      <div class="titulo-fila"><h3>${esc(d.identificador || "Fila " + d.id)}</h3>${chip(d.resultado_ia ?? d.resultado_real)}</div>
      ${Graficos.curvaDeLuz(d.flujo, tienePlaneta ? "var(--planeta)" : "var(--acento)")}
      <p class="ayuda">Fila #${d.id} · ${resultado} · ${fecha(d.creado_en)} · ${d.flujo.length} mediciones</p>
    </div>`;
}

async function cargarPestanaPredecir() {
  try {
    const r = await actualizarResumen();
    const sinModelo = !r.hay_modelo_activo;
    $("#aviso-sin-modelo").innerHTML = sinModelo
      ? '<div class="tarjeta aviso-fijo">Primero carga datos y entrena el modelo. ' +
        '<a href="#" data-ir="cargar">Cargar datos</a> · <a href="#" data-ir="entrenamiento">Entrenamiento</a></div>' : "";
    $$("#vista-predecir .ejemplo, #archivo-prediccion").forEach(b => { b.disabled = sinModelo; });
    $("#zona-prediccion").classList.toggle("deshabilitada", sinModelo);
    $("#btn-predecir").disabled = sinModelo || !archivoPrediccion;
  } catch (e) {
    $("#aviso-sin-modelo").innerHTML = `<div class="tarjeta aviso-fijo">${esc(e.message)}</div>`;
  }
}
cargadores.predecir = cargarPestanaPredecir;
