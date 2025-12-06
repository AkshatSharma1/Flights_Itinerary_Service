# File: flights_itinerary_service/Dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files first for better caching
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy the rest of the application code
COPY . .

# Expose port (matches your config, usually 3000 or 4000)
EXPOSE 3000

# Start the command
CMD ["npm", "start"]