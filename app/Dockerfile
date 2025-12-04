FROM node:18-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm install --only=production

# Copy app source
COPY . .

EXPOSE 3000

# Start the app with OpenTelemetry preloaded
CMD ["npm", "start"]
