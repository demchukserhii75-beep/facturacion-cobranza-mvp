# Cobra MVP - facturacion y cobranza

Backend real (Node + Express + SQLite), login real (JWT + bcrypt), calculo de IVA en servidor,
integracion con la API de Facturama, link de pago funcional y webhook de confirmacion.

## Como correrlo

```
npm install
cp .env.example .env
npm start
```

Abrir http://localhost:3000

## Que es real ahora mismo

- Login y registro: contrasenas con hash, sesion con JWT, guardado en SQLite real (`data/app.db`).
- Crear factura: el IVA se calcula en el servidor (no confia en el navegador), se guarda en la base de datos.
- Facturama: `src/facturama.js` llama de verdad a `https://apisandbox.facturama.mx/3/cfdis` con Basic Auth
  cuando hay credenciales en `.env` (`FACTURAMA_USER` / `FACTURAMA_PASS`). Sin credenciales, genera un folio
  local y lo marca claramente como `no_conectado`, en vez de simular un exito falso.
- Link de pago: cada factura genera una pagina publica real en `/pay/:token` que el cliente puede abrir y
  pagar. Al pagar, dispara un webhook interno (`/api/webhooks/payment-confirmed`) que actualiza el estado
  en la base de datos. Esta es la misma forma que tomaria el webhook real de Klu.
- Klu: es una institucion financiera regulada, sus llaves de API solo se dan de alta con negocio real.
  `src/payments.js` ya tiene el punto exacto donde conectar esas llaves cuando existan.

## Para dejarlo 100% conectado a Facturama de verdad

1. Crear una cuenta gratis de sandbox en https://app.facturama.mx/api/registro (no pide empresa real,
   se puede usar el RFC de pruebas `EKU9003173C9`).
2. Poner el usuario y contrasena en `.env` (`FACTURAMA_USER`, `FACTURAMA_PASS`).
3. Reiniciar el servidor. Las facturas nuevas van a salir timbradas de verdad en el sandbox de Facturama,
   con UUID real y PDF/XML real.
