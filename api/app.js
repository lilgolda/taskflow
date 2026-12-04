const express = require('express');
const cors = require('cors');

const { parseOrigins } = require('./config/env');
const { createRequestLogger } = require('./config/logger');
const { getHealth } = require('./controllers/healthController');
const userRoutes = require('./routes/userRoutes');
const teamRoutes = require('./routes/teamRoutes');
const taskRoutes = require('./routes/taskRoutes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(createRequestLogger()); // un log JSON por petición
app.use(cors({ origin: parseOrigins(process.env.CORS_ORIGIN) })); // solo el dominio del frontend
app.use(express.json()); // lee el body en formato JSON

app.get('/health', getHealth);

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'TaskFlow API funcionando',
    endpoints: ['/api/users', '/api/teams', '/api/tasks'],
  });
});

app.use('/api/users', userRoutes);
app.use('/api/teams', teamRoutes);
app.use('/api/tasks', taskRoutes);

// Siempre al final: rutas inexistentes y manejo centralizado de errores
app.use(notFound);
app.use(errorHandler);

module.exports = app;
