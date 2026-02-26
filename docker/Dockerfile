FROM oven/bun:latest
WORKDIR /app

# Copy package files and install dependencies
COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile

# Copy the entire application code
COPY . .

# Railway sets PORT dynamically; default to 3000
ENV PORT=3000

# Expose the port
EXPOSE ${PORT}

# Start the app
CMD ["bun", "run", "start"]
