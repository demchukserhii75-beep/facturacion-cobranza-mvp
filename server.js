const app = require("./src/app");
const facturama = require("./src/facturama");

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor real corriendo en http://localhost:${PORT}`);
  console.log(`Facturama conectado: ${facturama.isConfigured() ? "si" : "no (usando folios locales)"}`);
});
