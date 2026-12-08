// Gráficos en SVG sin dependencias externas.
const Graficos = (() => {
  const NS = "http://www.w3.org/2000/svg";

  // Curva de luz: brillo en el tiempo. Las caídas son los posibles tránsitos.
  function curvaDeLuz(datos, color = "var(--acento)") {
    const W = 900, H = 240, m = { i: 56, d: 12, s: 12, b: 32 };
    const min = Math.min(...datos), max = Math.max(...datos), rango = max - min || 1;
    const x = i => m.i + (i / (datos.length - 1)) * (W - m.i - m.d);
    const y = v => m.s + (1 - (v - min) / rango) * (H - m.s - m.b);
    // reducir puntos para dibujar rápido
    const paso = Math.max(1, Math.floor(datos.length / 1200));
    let d = "";
    for (let i = 0; i < datos.length; i += paso) d += (i ? "L" : "M") + x(i).toFixed(1) + " " + y(datos[i]).toFixed(1);
    const fmt = v => Math.abs(v) >= 1000 ? v.toExponential(1) : v.toFixed(0);
    return `<svg viewBox="0 0 ${W} ${H}" class="grafico" role="img" aria-label="Curva de luz">
      <line x1="${m.i}" x2="${W - m.d}" y1="${H - m.b}" y2="${H - m.b}" class="eje"/>
      <line x1="${m.i}" x2="${m.i}" y1="${m.s}" y2="${H - m.b}" class="eje"/>
      <text x="${m.i - 6}" y="${m.s + 4}" class="etiqueta" text-anchor="end">${fmt(max)}</text>
      <text x="${m.i - 6}" y="${H - m.b}" class="etiqueta" text-anchor="end">${fmt(min)}</text>
      <text x="${m.i}" y="${H - 10}" class="etiqueta">1</text>
      <text x="${W - m.d}" y="${H - 10}" class="etiqueta" text-anchor="end">${datos.length}</text>
      <text x="${(W + m.i) / 2}" y="${H - 10}" class="etiqueta" text-anchor="middle">Medición (tiempo)</text>
      <path d="${d}" fill="none" stroke="${color}" stroke-width="1"/>
    </svg>`;
  }

  // Matriz de confusión 2x2
  function matriz(mc, titulo) {
    const celda = (v, cls, txt) => `<div class="celda ${cls}"><strong>${v}</strong><small>${txt}</small></div>`;
    return `<div class="matriz">
      <div class="matriz-titulo">${titulo}</div>
      <div class="matriz-cab"></div><div class="matriz-cab">Predice sin planeta</div><div class="matriz-cab">Predice con planeta</div>
      <div class="matriz-lado">Sin planeta</div>${celda(mc.vn, "ok", "verdaderos negativos")}${celda(mc.fp, "mal", "falsas alarmas")}
      <div class="matriz-lado">Con planeta</div>${celda(mc.fn, "mal", "planetas perdidos")}${celda(mc.vp, "ok", "planetas encontrados")}
    </div>`;
  }

  // Evolución de las métricas por versión: una línea por métrica, eje Y de 0 a 1.
  // Cada serie tiene color y trazo propios y su nombre al final de la línea (no depende solo del color).
  const SERIES = [
    { clave: "ap", nombre: "AP", color: "#3159c9", trazo: "" },
    { clave: "recall", nombre: "Recall", color: "#2a8a57", trazo: "7 4" },
    { clave: "precision", nombre: "Precisión", color: "#d9822b", trazo: "2 4" },
    { clave: "f1", nombre: "F1", color: "#c0392b", trazo: "10 4 2 4" },
  ];

  function leyenda() {
    return `<div class="leyenda">${SERIES.map(s => `<span><svg width="28" height="10" aria-hidden="true">
      <line x1="1" x2="27" y1="5" y2="5" stroke="${s.color}" stroke-width="2" stroke-dasharray="${s.trazo}"/></svg>${s.nombre}</span>`).join("")}</div>`;
  }

  function lineas(evolucion) {
    const W = 900, H = 300, m = { i: 48, d: 130, s: 16, b: 36 };
    const n = evolucion.length;
    const x = i => n === 1 ? (m.i + W - m.d) / 2 : m.i + 20 + (i / (n - 1)) * (W - m.i - m.d - 40);
    const y = v => m.s + (1 - v) * (H - m.s - m.b);
    const fmt = v => v == null ? "—" : v.toFixed(2);

    const rejilla = [0, 0.25, 0.5, 0.75, 1].map(v => `
      <line x1="${m.i}" x2="${W - m.d}" y1="${y(v)}" y2="${y(v)}" class="${v === 0 ? "eje" : "rejilla"}"/>
      <text x="${m.i - 8}" y="${y(v) + 4}" class="etiqueta" text-anchor="end">${v.toFixed(2)}</text>`).join("");
    const ejeX = evolucion.map((e, i) =>
      `<text x="${x(i)}" y="${H - m.b + 18}" class="etiqueta" text-anchor="middle">${e.version}</text>`).join("");

    const trazos = SERIES.map(s => {
      const pts = evolucion.map((e, i) => e[s.clave] == null ? null : [x(i), y(e[s.clave])]).filter(Boolean);
      const d = pts.map((p, k) => (k ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1)).join("");
      return `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2" stroke-dasharray="${s.trazo}"/>` +
        pts.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="4.5" fill="${s.color}" stroke="#fff" stroke-width="2"/>`).join("");
    }).join("");

    // Nombre y valor al final de cada línea, separados para que no se encimen
    const ultimo = evolucion[n - 1];
    const etiquetas = SERIES.filter(s => ultimo[s.clave] != null)
      .map(s => ({ ...s, v: ultimo[s.clave], py: y(ultimo[s.clave]) })).sort((a, b) => a.py - b.py);
    for (let k = 1; k < etiquetas.length; k++) etiquetas[k].py = Math.max(etiquetas[k].py, etiquetas[k - 1].py + 15);
    const finales = etiquetas.map(s => `
      <line x1="${x(n - 1) + 8}" x2="${x(n - 1) + 22}" y1="${s.py}" y2="${s.py}" stroke="${s.color}" stroke-width="2" stroke-dasharray="${s.trazo}"/>
      <text x="${x(n - 1) + 26}" y="${s.py + 4}" class="etiqueta-serie">${s.nombre} ${fmt(s.v)}</text>`).join("");

    // Zonas para el tooltip: al pasar el mouse por una versión se ven sus cuatro métricas
    const ancho = n === 1 ? 120 : (x(1) - x(0));
    const zonas = evolucion.map((e, i) => `<g class="zona-hover">
      <rect x="${x(i) - ancho / 2}" y="${m.s}" width="${ancho}" height="${H - m.s - m.b}"/>
      <title>${e.version} · ${e.filas_entrenamiento} filas\n${SERIES.map(s => `${s.nombre}: ${fmt(e[s.clave])}`).join("\n")}</title></g>`).join("");

    return `${leyenda()}<svg viewBox="0 0 ${W} ${H}" class="grafico" role="img" aria-label="Evolución de AP, recall, precisión y F1 por versión">
      ${rejilla}${ejeX}${zonas}${trazos}${finales}
    </svg>`;
  }

  return { curvaDeLuz, matriz, lineas };
})();
