const express = require('express');
const { PORT } = require('./config/server-config');
const { connectAndSubscribe } = require('./services/rabbitmq-service');

const app = express();

app.listen(PORT, async () => {
    console.log(`GenAI Service running on port ${PORT}`);
    await connectAndSubscribe();
});