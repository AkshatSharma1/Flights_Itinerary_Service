const { GoogleGenAI } = require("@google/genai");
const { GEMINI_API_KEY } = require('../config/server-config');

const genAI = new GoogleGenAI({});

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

module.exports = {
    generateItinerary
}