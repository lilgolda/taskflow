const mongoose = require('mongoose');
const { logger } = require('../config/logger');

const PING_TIMEOUT_MS = 3000;

// Hace un ping real a MongoDB. Si no contesta a tiempo, se considera caído.
const pingDatabase = async () => {
  if (mongoose.connection.readyState !== 1) {
    throw new Error('Sin conexión con MongoDB');
  }

  let timer;
  const timeout = new Promise((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error('MongoDB no respondió a tiempo')), PING_TIMEOUT_MS);
  });

  try {
    await Promise.race([mongoose.connection.db.admin().ping(), timeout]);
  } finally {
    clearTimeout(timer);
  }
};

// GET /health -> 200 si la API y MongoDB funcionan, 503 si MongoDB falla.
// El detalle del fallo va al log, no a la respuesta, porque esta ruta es pública.
const getHealth = async (_req, res) => {
  res.set('Cache-Control', 'no-store');
  const uptime = Math.round(process.uptime());

  try {
    await pingDatabase();
    res.json({ status: 'ok', database: 'up', uptime });
  } catch (err) {
    logger.error({ err }, 'Health check fallido');
    res.status(503).json({ status: 'error', database: 'down', uptime });
  }
};

module.exports = { getHealth };
