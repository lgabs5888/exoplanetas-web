# Exoplanetas IA — Aplicación web

Interfaz gráfica del servicio de IA [exoplanetas-api](https://github.com/lgabs5888/exoplanetas-api). El sistema empieza con la base de datos vacía: desde esta página cargo los datos, entreno el modelo, reviso sus métricas, predigo estrellas nuevas y valido a mano el resultado real de cada predicción.

Proyecto final de **Taller de Sistemas Inteligentes**:

| Repositorio | Contenido |
|---|---|
| [exoplanetas-ia](https://github.com/lgabs5888/exoplanetas-ia) | Notebooks de investigación (CRISP-ML(Q)) y script que genera los archivos de carga |
| [exoplanetas-api](https://github.com/lgabs5888/exoplanetas-api) | Servicio de IA con API REST y base de datos |
| **exoplanetas-web** (este) | Aplicación web cliente |

## Flujo de uso

Las pestañas siguen el orden del flujo:

```
Base vacía → 1. Cargar datos → 2. Entrenamiento → 3. Métricas → 4. Predecir → 5. Validar → cargar más → reentrenar
```

No se trabaja con archivos: el CSV que se carga no se guarda; sus filas y el modelo entrenado quedan en la base de datos del servicio.

| Pestaña | Qué hace | Endpoints |
|---|---|---|
| **1. Cargar datos** | Envía un CSV con `LABEL`. Mientras se carga y valida muestra "Cargando y validando…"; al terminar muestra el mensaje con las filas cargadas (verde), duplicadas (amarillo) e inválidas (rojo) y los motivos de las inválidas. Debajo, las cargas anteriores y el resumen de la base. Si la base está vacía, lo avisa | `POST /datos/cargas`, `GET /datos/cargas`, `GET /datos/resumen` |
| **2. Entrenamiento** | Indica con cuántas filas se entrenará (de cargas y validadas por una persona), entrena o reentrena, consulta el estado cada 3 segundos y avisa al terminar. Tabla de versiones con filas usadas, AP, recall, precisión, F1, estado y botón para activar | `POST /modelo/entrenar`, `GET /modelo/versiones`, `GET /modelo/versiones/{id}`, `PUT /modelo/versiones/{id}/activar` |
| **3. Métricas del modelo** | Métricas de validación cruzada y matriz de confusión del modelo activo, gráfico de líneas "Evolución por versión" (AP, recall, precisión y F1) con su tabla, y monitoreo de la IA frente al valor real en las predicciones validadas | `GET /modelo/metricas` |
| **4. Predecir** | Clasifica un CSV (o un ejemplo) e indica cuántas filas se predijeron y cuántas eran inválidas. Se deshabilita si todavía no hay modelo | `POST /predicciones/archivo`, `GET /predicciones/{id}` |
| **5. Validar** | Contador de validadas y pendientes, y tabla con filtro "Pendientes / Validadas / Todas" para elegir el resultado real ("Sin validar", "Con planeta", "Sin planeta") y guardarlo fila por fila | `GET /predicciones`, `PUT /predicciones/{id}/resultado-real` |
| **6. Historial** | Todas las filas de la tabla `predicciones` con filtro por origen (cargas o predicciones), Resultado IA, Resultado real, versión del modelo y paginación. Al hacer clic se ve la curva de luz | `GET /predicciones`, `GET /predicciones/{id}` |
| Cabecera | Estado de la conexión y versión activa | `GET /salud` |

El endpoint `POST /predicciones` (JSON) también está en el cliente de la API (`js/api.js`), para integraciones.

## Demostración con los archivos de carga

Los archivos se generan con `scripts/dividir_datos.py` del repositorio [exoplanetas-ia](https://github.com/lgabs5888/exoplanetas-ia#archivos-de-carga-para-el-sistema) y no se suben a Git:

1. Con la base vacía, cargo `carga_1_inicial_60.csv`: 3394 filas cargadas, 0 duplicadas y 0 inválidas.
2. Entreno la versión `v1` (3394 filas, 25 con planeta).
3. Predigo `predecir_lote_20.csv` (20 estrellas) y valido cada una con `respuestas_lote_20.csv`.
4. Cargo `carga_2_nuevos_30.csv`: 1697 cargadas, 30 duplicadas y 50 inválidas.
5. Reentreno: `v2` usa 5111 filas (5091 de cargas y 20 validadas) y en **Métricas** comparo la evolución de `v1` a `v2`.

## Tecnología

HTML, CSS y JavaScript sin frameworks ni dependencias:
- `index.html`: estructura y pestañas.
- `js/api.js`: una función por endpoint de la API.
- `js/app.js`: funciones comunes (pestañas, conexión, resumen de la base, paginación).
- `js/cargar.js`, `js/entrenamiento.js`, `js/metricas.js`, `js/predecir.js`, `js/validar.js`, `js/historial.js`: una pestaña cada uno.
- `js/graficos.js`: curva de luz, matriz de confusión y gráfico de evolución en SVG.
- `js/inicio.js`: arranque de la página.
- `ejemplos/`: estrellas reales de Kepler para probar la predicción.

## Ejecución

1. Levanta la API (ver [exoplanetas-api](https://github.com/lgabs5888/exoplanetas-api)) en `http://localhost:8000`.
2. Sirve esta carpeta con cualquier servidor estático:

```bash
git clone https://github.com/lgabs5888/exoplanetas-web.git
cd exoplanetas-web
python -m http.server 5500
```

3. Abre `http://localhost:5500`. La URL de la API se puede cambiar en la cabecera de la página y se recuerda en el navegador.

> No abras `index.html` con doble clic (`file://`): el navegador bloquea la carga de los archivos de ejemplo. Usa el servidor del paso 2.

## Archivos de ejemplo para predecir

| Archivo | Contenido |
|---|---|
| `ejemplos/estrella_con_planeta.csv` | 1 estrella con exoplaneta confirmado |
| `ejemplos/estrella_sin_planeta.csv` | 1 estrella sin exoplaneta |
| `ejemplos/lote_10_estrellas.csv` | 10 estrellas: 3 con planeta y 7 sin planeta. Trae `LABEL`, pero al predecir se ignora: el valor real se ingresa en la pestaña **Validar** |
