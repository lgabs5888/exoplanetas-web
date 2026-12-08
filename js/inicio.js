// Arranque: URL de la API, conexión y primera pestaña.
$("#api-url").value = Api.url;
$("#btn-conectar").addEventListener("click", () => {
  Api.url = $("#api-url").value.trim();
  comprobarConexion();
  abrirPestana($(".pestana.activa").dataset.vista);
});
comprobarConexion();
abrirPestana("cargar");
