const dotenv = require('dotenv');

dotenv.config();

module.exports = {
    PORT: process.env.PORT || 3006,
    GEMINI_API_KEY: process.env.GEMINI_API_KEY,
    MESSAGE_BROKER_URL: process.env.MESSAGE_BROKER_URL || 'amqp://localhost',
    EXCHANGE_NAME: 'AIRLINE_BOOKING', // Same exchange as Booking Service
    REMINDER_BINDING_KEY: 'booking_reminder', // Listening to this
    AI_QUEUE: 'airline_ai_service_queue', // Specific queue for this service
    FLIGHT_SERVICE_URL: process.env.FLIGHT_SERVICE_URL || 'http://localhost:3000'
}