// CORS, /health y logs. Se simula MongoDB: aquí no hay base de datos.
const { Writable } = require('stream');

process.env.CORS_ORIGIN = 'https://taskflow.vercel.app';

const mongoose = require('mongoose');
const express = require('express');
const request = require('supertest');
const app = require('../app');
const { createLogger, createRequestLogger } = require('../config/logger');

const mockDatabase = (ping) => {
  jest
    .spyOn(mongoose, 'connection', 'get')
    .mockReturnValue({ readyState: 1, db: { admin: () => ({ ping }) } });
};

afterEach(() => jest.restoreAllMocks());

describe('GET /health', () => {
  test('responde 503 si no hay conexión con MongoDB', async () => {
    const res = await request(app).get('/health');

    expect(res.status).toBe(503);
    expect(res.body).toMatchObject({ status: 'error', database: 'down' });
  });

  test('responde 200 si MongoDB contesta al ping', async () => {
    mockDatabase(async () => ({ ok: 1 }));
    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok', database: 'up' });
  });

  test('responde 503 sin dar detalles si el ping falla', async () => {
    mockDatabase(async () => {
      throw new Error('detalle interno');
    });
    const res = await request(app).get('/health');

    expect(res.status).toBe(503);
    expect(JSON.stringify(res.body)).not.toContain('detalle interno');
  });
});

describe('CORS', () => {
  test('permite el dominio del frontend', async () => {
    const res = await request(app).get('/').set('Origin', 'https://taskflow.vercel.app');
    expect(res.headers['access-control-allow-origin']).toBe('https://taskflow.vercel.app');
  });

  test('no permite otros dominios', async () => {
    const res = await request(app).get('/').set('Origin', 'https://otro-sitio.com');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});

describe('logs', () => {
  test('son JSON y no contienen tokens ni cadenas de conexión', async () => {
    const previousLevel = process.env.LOG_LEVEL;
    process.env.LOG_LEVEL = 'info';
    let output = '';
    const logger = createLogger(
      new Writable({
        write(chunk, _encoding, done) {
          output += chunk;
          done();
        },
      })
    );
    if (previousLevel === undefined) delete process.env.LOG_LEVEL;
    else process.env.LOG_LEVEL = previousLevel;

    const testApp = express();
    testApp.use(createRequestLogger(logger));
    testApp.get('/fallo', (req, res) => {
      req.log.error({ err: new Error('mongodb+srv://ana:clave123@cluster.net/ no responde') }, 'Fallo');
      res.status(500).end();
    });
    await request(testApp).get('/fallo?token=abc999').set('Authorization', 'Bearer xyz888');

    const lines = output.trim().split('\n').map((line) => JSON.parse(line));
    expect(lines).toHaveLength(2);
    expect(lines[0]).toMatchObject({ level: 'error', service: 'taskflow-api', msg: 'Fallo' });
    expect(lines[1].req).toMatchObject({ method: 'GET', url: '/fallo' });
    expect(output).not.toMatch(/clave123|abc999|xyz888/);
  });
});
