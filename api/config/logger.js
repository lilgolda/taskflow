const pino = require('pino');
const pinoHttp = require('pino-http');

// Oculta usuario y contraseña si una cadena de conexión aparece dentro de un texto.
const hideCredentials = (text) =>
  typeof text === 'string' ? text.replace(/(mongodb(?:\+srv)?:\/\/)[^\s"']+/g, '$1[OCULTO]') : text;

// De un error solo se registra lo útil para depurar, ya sin credenciales.
const serializeError = (err) => ({
  type: err.name || err.type,
  message: hideCredentials(err.message),
  code: err.code,
  stack: hideCredentials(err.stack),
});

// Cada línea de log es un objeto JSON en la salida estándar (Docker y Render la recogen de ahí).
const createLogger = (destination) =>
  pino(
    {
      level: process.env.LOG_LEVEL || (process.env.NODE_ENV === 'test' ? 'silent' : 'info'),
      base: { service: 'taskflow-api' },
      timestamp: pino.stdTimeFunctions.isoTime,
      formatters: { level: (label) => ({ level: label }) },
      serializers: { err: serializeError },
    },
    destination
  );

const logger = createLogger();

// Registra cada petición. No guarda cabeceras, body ni parámetros de la URL:
// ahí es donde suelen viajar tokens y datos personales.
const createRequestLogger = (baseLogger = logger) =>
  pinoHttp({
    logger: baseLogger,
    serializers: {
      req: (req) => ({ id: req.id, method: req.method, url: req.url.split('?')[0] }),
      res: (res) => ({ statusCode: res.statusCode }),
      err: serializeError,
    },
    customLogLevel: (req, res, err) => {
      if (err || res.statusCode >= 500) return 'error';
      if (res.statusCode >= 400) return 'warn';
      // Render y el monitor llaman a /health sin parar: si va bien, no se registra.
      if (req.originalUrl === '/health') return 'silent';
      return 'info';
    },
  });

module.exports = { logger, createLogger, createRequestLogger };
