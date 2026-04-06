# Restaurant Finder

A simple web app that uses the Yelp API to search for restaurants by city.

## Features

- **Auto-detect location** — on page load, uses browser geolocation to show nearby restaurants automatically
- **City search** — enter any city name to find restaurants within a 5-mile radius
- **Sort results** — sort by rating (high/low) or distance (nearest/farthest)
- **Restaurant details** — click any card to view a detail modal with photos, categories, hours, and contact info
- **Responsive cards** — each result displays photo, name, rating, address, distance, and coordinates

## Setup

1. **Install dependencies**

   ```
   npm install
   ```

2. **Copy the environment file**

   ```
   cp .env.sample .env
   ```

3. **Update the values in `.env`**

   Open the `.env` file and replace `your_api_key_here` with your actual Yelp API key:

   ```
   YELP_API_KEY=your_actual_api_key
   ```

   You can create a free key at [Yelp Fusion](https://fusion.yelp.com/).

4. **Start the server**

   ```
   npm start
   ```

   For development with auto-reload:

   ```
   npm run dev
   ```

5. **Open the app**

   Go to [http://localhost:3000](http://localhost:3000) in your browser.

## Usage

When you first open the app, it will ask for location permission. If granted, it automatically loads nearby restaurants with a tooltip showing your detected city.

You can also enter a city name (e.g. "New York") and click Search. Results show up to 20 restaurants within a 5-mile radius. Use the sort dropdown to reorder by rating or distance. Click any restaurant card to open a detail modal with photos and a link to view more on Yelp.

## Project Structure

```
server.js        - Express server with Yelp API proxy endpoints
public/
  index.html     - Search form, sort controls, results list, and detail modal
  style.css      - Styling
  app.js         - Client-side logic, geolocation, sorting, and modal rendering
.env.sample      - Template for environment variables
DECISIONS.md     - Architecture decisions
```

## API Endpoints

- `GET /api/restaurants?city=<city>` — search by city name
- `GET /api/restaurants?latitude=<lat>&longitude=<lng>` — search by coordinates
- `GET /api/restaurants/:id` — get restaurant details (photos, categories, hours)
