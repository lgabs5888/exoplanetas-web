// Pestaña "Entrenamiento": entrena una versión con las filas cargadas y las predicciones validadas.
const Entrenamiento = { siguiendo: false };

function textoEntrenamiento(r) {
  if (!r.filas_para_entrenar) return "Todavía no hay datos para entrenar: primero carga un archivo en la pestaña Cargar datos.";
  return `Se entrenará con ${entero(r.filas_para_entrenar)} filas: ${entero(r.filas_para_entrenar_de_carga)} de cargas y ` +
    `${entero(r.filas_para_entrenar_validadas)} validadas por una persona (${entero(r.positivos_para_entrenar)} con planeta).`;
}

// Consulta el estado cada 3 segundos hasta que la versión termina
async function seguirEntrenamiento(modeloId, version) {
  if (Entrenamiento.siguiendo) return;
  Entrenamiento.siguiendo = true;
  $("#btn-entrenar").disabled = true;
  const detener = progreso("#estado-entrenamiento", `Entrenando ${version}… (tarda unos 5 minutos)`);
  try {
    let v;
    do {
      await new Promise(ok => setTimeout(ok, 3000));
      v = await Api.version(modeloId);
    } while (v.estado === "entrenando");
    detener();
    if (v.estado === "error") {
      $("#estado-entrenamiento").innerHTML = `<p class="txt-error">El entrenamiento de ${esc(v.version)} falló: ${esc(v.mensaje_error)}</p>`;
      aviso("El entrenamiento falló.", "error");
    } else {
      const m = v.metricas.validacion_cruzada;
      $("#estado-entrenamiento").innerHTML = `<p class="exito">Versión ${esc(v.version)} lista${v.activo ? " y activa" : ""}:
        AP ${num(m.ap, 3)} · recall ${pct(m.recall)} · precisión ${pct(m.precision)} · F1 ${num(m.f1, 3)}.
        <a href="#" data-ir="metricas">Ver métricas</a></p>`;
      aviso(`Entrenamiento terminado: ${v.version} lista.`, "ok");
    }
  } catch (e) {
    detener();
    aviso(e.message, "error");
  } finally {
    Entrenamiento.siguiendo = false;
    comprobarConexion();
    cargarPestanaEntrenamiento();
  }
}

$("#btn-entrenar").addEventListener("click", (e) => conCarga(e.target, async () => {
  const r = await Api.entrenar($("#chk-activar").checked);
  seguirEntrenamiento(r.modelo_id, r.version);
}).then(() => { if (Entrenamiento.siguiendo) $("#btn-entrenar").disabled = true; }));

function tablaVersiones(vs) {
  if (!vs.length) return '<p class="vacio">Todavía no hay versiones del modelo.</p>';
  return `<table><thead><tr><th>Versión</th><th>Estado</th><th>Filas usadas</th><th>Con planeta</th>
    <th>AP</th><th>Recall</th><th>Precisión</th><th>F1</th><th>Umbral</th><th>Creada</th><th></th></tr></thead>
    <tbody>${vs.map(v => {
      const cv = v.metricas?.validacion_cruzada;
      return `<tr>
        <td>${esc(v.version)} ${v.activo ? '<span class="chip activo">Activa</span>' : ""}</td>
        <td><span class="chip ${v.estado}">${v.estado}</span>${v.mensaje_error ? `<small class="error-txt">${esc(v.mensaje_error)}</small>` : ""}</td>
        <td>${entero(v.filas_entrenamiento)}<small class="detalle">${entero(v.filas_carga)} de cargas + ${entero(v.filas_validadas)} validadas</small></td>
        <td>${entero(v.positivos)}</td>
        <td>${num(cv?.ap, 3)}</td><td>${pct(cv?.recall)}</td><td>${pct(cv?.precision)}</td><td>${num(cv?.f1, 3)}</td>
        <td>${num(v.umbral, 3)}</td><td>${fecha(v.creado_en)}</td>
        <td>${!v.activo && v.estado === "listo" ? `<button class="btn secundario chico" data-activar="${v.id}">Activar</button>` : ""}</td>
      </tr>`;
    }).join("")}</tbody></table>`;
}

async function cargarPestanaEntrenamiento() {
  try {
    const [r, vs] = await Promise.all([actualizarResumen(), Api.versiones()]);
    $("#texto-entrenamiento").textContent = textoEntrenamiento(r);
    $("#btn-entrenar").textContent = vs.length ? "Reentrenar" : "Entrenar modelo";
    $("#btn-entrenar").disabled = Entrenamiento.siguiendo || !r.filas_para_entrenar;
    $("#tabla-versiones").innerHTML = tablaVersiones(vs);
    $$("[data-activar]").forEach(b => b.addEventListener("click", () => conCarga(b, async () => {
      const v = await Api.activar(b.dataset.activar);
      aviso(`Versión ${v.version} activada.`, "ok");
      comprobarConexion(); cargarPestanaEntrenamiento();
    })));
    // Si hay un entrenamiento en curso (por ejemplo, al recargar la página), seguirlo
    const enCurso = vs.find(v => v.estado === "entrenando");
    if (enCurso && !Entrenamiento.siguiendo) seguirEntrenamiento(enCurso.id, enCurso.version);
  } catch (e) {
    $("#tabla-versiones").innerHTML = `<p class="vacio">${esc(e.message)}</p>`;
  }
}
cargadores.entrenamiento = cargarPestanaEntrenamiento;
$("#btn-actualizar-versiones").addEventListener("click", cargarPestanaEntrenamiento);
