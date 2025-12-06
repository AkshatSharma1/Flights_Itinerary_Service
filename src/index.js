const express = require('express');
const { PORT } = require('./config/server-config');
const { connectAndSubscribe } = require('./services/rabbitmq-service');
const bodyParser = require("body-parser");
const { parseQueryToJSON } = require("./services/ai-service");

const app = express();
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// === NEW ENDPOINT ===
app.post("/api/v1/ai/parse", async (req, res) => {
  try {
    const { query } = req.body;
    console.log("Received query: ", query)
    if (!query) return res.status(400).json({ message: "Query is required" });

    const structuredData = await parseQueryToJSON(query);

    return res.json({
      success: true,
      data: structuredData,
      message: "Query parsed successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "AI Parsing failed",
      error: error.message,
    });
  }
});

app.listen(PORT, async () => {
    console.log(`GenAI Service running on port ${PORT}`);
    await connectAndSubscribe();
});