const { loadEnv, parseOrigins } = require('../config/env');

const valid = {
  MONGODB_URI: 'mongodb://usuario:clave@mongo:27017',
  DB_NAME: 'taskflow',
  CORS_ORIGIN: 'https://taskflow.vercel.app',
};

describe('loadEnv', () => {
  test('acepta una configuración completa', () => {
    expect(loadEnv({ ...valid, PORT: '10000' })).toEqual({
      port: 10000,
      corsOrigins: ['https://taskflow.vercel.app'],
    });
  });

  test.each(['MONGODB_URI', 'DB_NAME', 'CORS_ORIGIN'])('falla si falta %s', (name) => {
    expect(() => loadEnv({ ...valid, [name]: '' })).toThrow(`falta ${name}`);
  });

  test('no muestra el valor de MONGODB_URI cuando es incorrecto', () => {
    expect.assertions(2);
    try {
      loadEnv({ ...valid, MONGODB_URI: 'usuario:clave-secreta@host' });
    } catch (err) {
      expect(err.message).toContain('MONGODB_URI debe empezar por');
      expect(err.message).not.toContain('clave-secreta');
    }
  });

  test.each(['*', 'taskflow.vercel.app', 'https://taskflow.vercel.app/'])(
    'rechaza %s como origen de CORS',
    (origin) => {
      expect(() => loadEnv({ ...valid, CORS_ORIGIN: origin })).toThrow('no es un origen válido');
    }
  );

  test('rechaza un puerto que no es un número', () => {
    expect(() => loadEnv({ ...valid, PORT: 'abc' })).toThrow('PORT');
  });
});

test('parseOrigins separa varios orígenes por comas', () => {
  expect(parseOrigins('https://a.com, https://b.com')).toEqual(['https://a.com', 'https://b.com']);
});
