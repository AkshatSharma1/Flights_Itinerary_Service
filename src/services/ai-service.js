const { GoogleGenAI } = require("@google/genai");
const { GEMINI_API_KEY } = require('../config/server-config');

const genAI = new GoogleGenAI({});

//Itinerray
async function generateItinerary(destination, days) {
    try {
        // const model = genAI.getGenerativeModel({ model: "gemini-3-pro-preview" });

        const prompt = `
            Act as a travel guide. Create a short, exciting ${days}-day trip itinerary for ${destination}.
            Format it nicely with bullet points.
            Day 1: ...
            Day 2: ...
            Day 3: ...
            Keep it concise (under 200 words).
        `;

        // const result = await model.generateContent(prompt);
        const result = await genAI.models.generateContent({model: "gemini-2.5-flash", contents: prompt});
        return result.text;
    } catch (error) {
        console.error("Gemini API Error:", error);
        throw error;
    }
}

async function parseQueryToJSON(userQuery){
    try {
        const prompt = `
            You are an API parameter extractor for a Flight Booking System.
            Extract the following parameters from the user's query:
            - departureAirportId (3-letter IATA code, e.g., DEL, BOM, JFK. Convert city names to code if needed).
            - arrivalAirportId (3-letter IATA code).
            - tripDate (YYYY-MM-DD format). If the user says "tomorrow" or "next friday", calculate the date assuming today is ${new Date().toISOString().split('T')[0]}.
            - travellers (integer). Default to 1 if not specified.

            User Query: "${userQuery}"

            Output STRICT JSON only. No markdown formatting. No explanation.
            Example Output: { "departureAirportId": "DEL", "arrivalAirportId": "BOM", "tripDate": "2024-12-25", "travellers": 2 }
        `;
        const result = await genAI.models.generateContent({model: "gemini-2.5-flash", contents: prompt});
        console.log("Gemini Raw Response:", result.text);
        const jsonString = result.text.replace(/```json|```/g, '').trim();
        return JSON.parse(jsonString);
    } catch (error) {
        console.error("Gemini Parsing Error:", error);
        throw error;
    }
}

module.exports = {
    generateItinerary,
    parseQueryToJSON
}