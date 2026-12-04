// Valida la configuración al arrancar: es mejor que la API no levante
// a que levante mal configurada y falle después con los usuarios dentro.
const REQUIRED = ['MONGODB_URI', 'DB_NAME', 'CORS_ORIGIN'];

// "https://a.com, https://b.com" -> ['https://a.com', 'https://b.com']
const parseOrigins = (value = '') =>
  value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

// Un origen es protocolo + dominio + puerto, sin barra final ni ruta.
const isValidOrigin = (value) => {
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && url.origin === value;
  } catch {
    return false;
  }
};

// Devuelve la configuración o lanza un error con TODOS los problemas encontrados.
// Los mensajes nombran la variable, pero nunca muestran el valor de MONGODB_URI.
const loadEnv = (source = process.env) => {
  const problems = REQUIRED.filter((name) => !source[name]?.trim()).map((name) => `falta ${name}`);

  if (source.MONGODB_URI?.trim() && !/^mongodb(\+srv)?:\/\//.test(source.MONGODB_URI)) {
    problems.push('MONGODB_URI debe empezar por mongodb:// o mongodb+srv://');
  }

  const corsOrigins = parseOrigins(source.CORS_ORIGIN);
  corsOrigins
    .filter((origin) => !isValidOrigin(origin))
    .forEach((origin) => {
      problems.push(`CORS_ORIGIN: '${origin}' no es un origen válido (ejemplo: https://mi-app.vercel.app)`);
    });

  const port = Number(source.PORT || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    problems.push('PORT debe ser un número entre 1 y 65535');
  }

  if (problems.length > 0) {
    throw new Error(`Configuración no válida: ${problems.join('; ')}`);
  }

  return { port, corsOrigins };
};

module.exports = { loadEnv, parseOrigins };
