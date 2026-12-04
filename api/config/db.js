const mongoose = require('mongoose');
const { logger } = require('./logger');

// Se llama UNA sola vez desde server.js al iniciar el servidor.
// Mongoose mantiene un pool de conexiones que reutiliza en todas las peticiones.
const connectDB = async () => {
  mongoose.connection.on('disconnected', () => logger.warn('MongoDB desconectado'));
  mongoose.connection.on('reconnected', () => logger.info('MongoDB reconectado'));

  // config/env.js ya comprobó que MONGODB_URI y DB_NAME existen
  await mongoose.connect(process.env.MONGODB_URI, {
    dbName: process.env.DB_NAME,
    maxPoolSize: Number(process.env.MAX_POOL_SIZE) || 10,
    serverSelectionTimeoutMS: 10000,
  });

  logger.info({ database: process.env.DB_NAME }, 'MongoDB conectado');
};

module.exports = connectDB;
