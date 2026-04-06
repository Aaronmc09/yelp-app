const express = require("express");
const path = require("path");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;
const YELP_API_KEY = process.env.YELP_API_KEY;

app.use(express.static(path.join(__dirname, "public")));

app.get("/api/restaurants", async (req, res) => {
  const { city, latitude, longitude } = req.query;

  if (!city && (!latitude || !longitude)) {
    return res.status(400).json({ error: "City or coordinates are required" });
  }

  const params = new URLSearchParams({
    term: "restaurants",
    radius: "8047", // ~5 miles in meters
    limit: "20",
  });

  if (city) {
    params.set("location", city);
  } else {
    params.set("latitude", latitude);
    params.set("longitude", longitude);
  }

  const url = `https://api.yelp.com/v3/businesses/search?${params}`;
  console.log("Yelp request:", url);

  try {
    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${YELP_API_KEY}` },
    });

    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      console.error("Yelp API error:", response.status, body);
      return res
        .status(response.status)
        .json({ error: body.error?.description || "Yelp API error" });
    }

    const data = await response.json();

    const restaurants = data.businesses.map((b) => ({
      id: b.id,
      name: b.name,
      rating: b.rating,
      address: b.location.display_address.join(", "),
      image: b.image_url || "",
      distance: b.distance || null,
      coordinates: {
        latitude: b.coordinates.latitude,
        longitude: b.coordinates.longitude,
      },
    }));

    const region = data.region;
    res.json({ restaurants, region });
  } catch (err) {
    console.error("Yelp API request failed:", err.message);
    res.status(500).json({ error: "Failed to fetch restaurants" });
  }
});

app.get("/api/restaurants/:id", async (req, res) => {
  const { id } = req.params;
  const headers = { Authorization: `Bearer ${YELP_API_KEY}` };

  try {
    const detailsRes = await fetch(
      `https://api.yelp.com/v3/businesses/${id}`,
      { headers }
    );

    if (!detailsRes.ok) {
      const body = await detailsRes.json().catch(() => ({}));
      return res
        .status(detailsRes.status)
        .json({ error: body.error?.description || "Yelp API error" });
    }

    const details = await detailsRes.json();

    res.json({
      name: details.name,
      rating: details.rating,
      phone: details.display_phone || "",
      photos: details.photos?.length ? details.photos : (details.image_url ? [details.image_url] : []),
      address: details.location.display_address.join(", "),
      categories: details.categories.map((c) => c.title),
      hours: details.hours?.[0]?.is_open_now ?? null,
      url: details.url,
    });
  } catch (err) {
    console.error("Yelp detail request failed:", err.message);
    res.status(500).json({ error: "Failed to fetch restaurant details" });
  }
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
