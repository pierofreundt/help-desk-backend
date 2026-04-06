// server.js — Punto de entrada de la aplicación.
//
// Este archivo es el que Node.js ejecuta cuando corres "node src/server.js".
// Su única responsabilidad es iniciar el servidor HTTP en el puerto configurado.
//
// Separamos app.js de server.js porque:
//   1. Permite importar 'app' en tests sin levantar un servidor real
//   2. Hace más claro que app.js = configuración, server.js = ejecución

const app = require('./app');
const dotenv = require('dotenv');

dotenv.config();

// El puerto viene de la variable de entorno PORT.
// En Render (y otros servicios de hosting), ellos asignan el puerto automáticamente
// a través de la variable de entorno PORT. Nunca hardcodees el puerto.
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log('');
  console.log('='.repeat(50));
  console.log('  Help Desk API iniciada correctamente');
  console.log('='.repeat(50));
  console.log(`  Puerto:    ${PORT}`);
  console.log(`  Entorno:   ${process.env.NODE_ENV || 'development'}`);
  console.log(`  Health:    http://localhost:${PORT}/health`);
  console.log(`  Auth:      http://localhost:${PORT}/api/auth`);
  console.log(`  Tickets:   http://localhost:${PORT}/api/tickets`);
  console.log('='.repeat(50));
  console.log('');
});
