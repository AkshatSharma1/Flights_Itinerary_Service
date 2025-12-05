const amqplib = require('amqplib');
const axios = require('axios');
const { 
    MESSAGE_BROKER_URL, EXCHANGE_NAME, REMINDER_BINDING_KEY, 
    AI_QUEUE, FLIGHT_SERVICE_URL 
} = require('../config/server-config');
const { generateItinerary } = require('./ai-service');

async function connectAndSubscribe() {
    try {
        const connection = await amqplib.connect(MESSAGE_BROKER_URL);
        const channel = await connection.createChannel();

        await channel.assertExchange(EXCHANGE_NAME, 'direct', { durable: false });
        
        // Create a specific queue for AI Service so it gets its own copy of messages
        // Note: In 'direct' exchange, multiple queues bound to same key get copy if we want
        // But here we are binding a NEW queue to the SAME key.
        const q = await channel.assertQueue(AI_QUEUE);
        channel.bindQueue(q.queue, EXCHANGE_NAME, REMINDER_BINDING_KEY);

        console.log(`🤖 GenAI Service waiting for messages in ${q.queue}`);

        channel.consume(q.queue, async (msg) => {
            if (msg.content) {
                const payload = JSON.parse(msg.content.toString());
                console.log("Received Booking:", payload);

                // 1. Check if we have flightId
                if(!payload.flightId) {
                    channel.ack(msg);
                    return;
                }

                try {
                    // 2. Fetch Flight Details to find DESTINATION
                    // URL: http://localhost:3000/api/v1/flights/12
                    const flightUrl = `${FLIGHT_SERVICE_URL}/api/v1/flights/${payload.flightId}`;
                    const flightResponse = await axios.get(flightUrl);
                    
                    // Assuming structure: data -> arrivalAirport -> City -> name
                    // You might need to adjust based on your exact API response structure
                    // Let's assume response.data.data.arrivalAirport.City.name
                    const flightData = flightResponse.data.data;
                    console.log(flightData)
                    const destination = flightData.arrivalAirport.City.name; 

                    // Extract duration from payload
                    const days = payload.tripDuration || 3; 

                    console.log(`✈️  Destination: ${destination}, Duration: ${days} days`);
                    
                    // console.log(`✈️  Destination found: ${destination}. Generating Itinerary...`);

                    // 3. Call Gemini AI
                    const itinerary = await generateItinerary(destination, days);
                    console.log("✨ Itinerary Generated:\n", itinerary);

                    // 4. Send Email with Itinerary
                    // We publish a NEW message back to the exchange so Notification Service picks it up
                    // OR we can just call Email Service directly.
                    // For now, let's just log it or publish a new "ITINERARY_READY" event.
                    
                    const emailPayload = {
                        subject: `Your Trip to ${destination} - AI Itinerary`,
                        content: itinerary,
                        recepientEmail: payload.recepientEmail,
                        notificationTime: new Date()
                    };

                    channel.publish(EXCHANGE_NAME, REMINDER_BINDING_KEY, Buffer.from(JSON.stringify(emailPayload)));
                    console.log("📨 Itinerary sent to Notification Queue");

                    channel.ack(msg);

                } catch (error) {
                    console.error("Processing Error:", error.message);
                    // channel.nack(msg); // Optional: retry
                    channel.ack(msg); // Ack to prevent loops for now
                }
            }
        });

    } catch (error) {
        console.log("RabbitMQ Error:", error);
    }
}

module.exports = {
    connectAndSubscribe
}