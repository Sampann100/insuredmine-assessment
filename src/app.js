const express = require('express');
const mongoose = require('mongoose');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

const app = express();
app.use(express.json());

app.get('/health', (req, res) => {
  const dbUp = mongoose.connection.readyState === 1;
  res.status(dbUp ? 200 : 503).json({ status: dbUp ? 'ok' : 'db down' });
});

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
