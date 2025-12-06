const amqplib = require('amqplib');
const axios = require('axios');
const { 
    MESSAGE_BROKER_URL, EXCHANGE_NAME, REMINDER_BINDING_KEY, 
    AI_QUEUE, FLIGHT_SERVICE_URL 
} = require('../config/server-config');
const { generateItinerary } = require('./ai-service');

async function connectAndSubscribe() {
    let retries = 0;
    const MAX_RETRIES = 15; // Try for ~75 seconds

    while (retries < MAX_RETRIES) {
        try {
            console.log(`⏳ [Attempt ${retries + 1}] Itinerary Service connecting to RabbitMQ...`);
            
            // 1. Attempt Connection
            const connection = await amqplib.connect(MESSAGE_BROKER_URL);
            const channel = await connection.createChannel();

            await channel.assertExchange(EXCHANGE_NAME, 'direct', { durable: true });
            
            // 2. Setup Queue
            const q = await channel.assertQueue(AI_QUEUE);
            channel.bindQueue(q.queue, EXCHANGE_NAME, REMINDER_BINDING_KEY);

            console.log(`✅ GenAI Service Connected & Waiting in ${q.queue}`);

            // 3. Consume Messages
            channel.consume(q.queue, async (msg) => {
                if (msg.content) {
                    const payload = JSON.parse(msg.content.toString());
                    console.log("Received Booking:", payload);

                    if(!payload.flightId) {
                        channel.ack(msg);
                        return;
                    }

                    try {
                        const flightUrl = `${FLIGHT_SERVICE_URL}/api/v1/flights/${payload.flightId}`;
                        const flightResponse = await axios.get(flightUrl);
                        const flightData = flightResponse.data.data;
                        const destination = flightData.arrivalAirport.City.name; 
                        const days = payload.tripDuration || 3; 

                        console.log(`✈️  Destination: ${destination}, Duration: ${days} days`);
                        
                        // Call Gemini AI
                        const itinerary = await generateItinerary(destination, days);
                        console.log("✨ Itinerary Generated:\n", itinerary);
                        
                        // Publish Result (Optional: Send to Email Service)
                        // channel.publish(...) 

                        channel.ack(msg);

                    } catch (error) {
                        console.error("Processing Error:", error.message);
                        channel.ack(msg); // Ack to prevent infinite loops on bad logic
                    }
                }
            });

            // If we get here, connection was successful
            return; 

        } catch (error) {
            console.error("❌ Connection failed (RabbitMQ might be booting).");
            retries++;
            // Wait 5 seconds
            await new Promise(resolve => setTimeout(resolve, 5000));
        }
    }

    console.error("🚨 Failed to connect to RabbitMQ after multiple attempts.");
    process.exit(1); // Exit container so Docker restarts it
}

module.exports = {
    connectAndSubscribe
}