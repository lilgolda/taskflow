require('dotenv').config({ quiet: true });

const mongoose = require('mongoose');
const { loadEnv } = require('./config/env');
const { logger } = require('./config/logger');
const app = require('./app');
const connectDB = require('./config/db');

// Al desplegar o detener el contenedor se recibe SIGTERM: se terminan las
// peticiones en curso y se cierra MongoDB antes de salir.
const shutdownOn = (server) => (signal) => {
  logger.info({ signal }, 'Cerrando el servidor');
  setTimeout(() => process.exit(1), 10000).unref();
  server.close(async () => {
    await mongoose.disconnect();
    process.exit(0);
  });
};

const startServer = async () => {
  try {
    // 1. Validar la configuración (termina con error si falta algo)
    const { port } = loadEnv();

    // 2. Conectar a MongoDB (una sola vez)
    await connectDB();

    // 3. Levantar el servidor HTTP
    const server = app.listen(port, () => {
      logger.info({ port }, 'TaskFlow API escuchando');
    });

    const shutdown = shutdownOn(server);
    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);
  } catch (err) {
    logger.fatal({ err }, 'No se pudo iniciar el servidor');
    process.exit(1);
  }
};

startServer();
