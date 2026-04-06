const form = document.getElementById("search-form");
const input = document.getElementById("city-input");
const statusEl = document.getElementById("status");
const results = document.getElementById("results");
const sortControls = document.getElementById("sort-controls");
const sortSelect = document.getElementById("sort-select");
const locationTooltip = document.getElementById("location-tooltip");
const modal = document.getElementById("modal");
const modalBody = document.getElementById("modal-body");

let currentRestaurants = [];
let currentCity = "";

// On page load, use browser geolocation to show nearby restaurants
if (navigator.geolocation) {
  navigator.geolocation.getCurrentPosition(async (position) => {
    const { latitude, longitude } = position.coords;

    statusEl.textContent = "Finding restaurants near you...";

    try {
      const res = await fetch(
        `/api/restaurants?latitude=${latitude}&longitude=${longitude}`
      );
      const data = await res.json();

      if (!res.ok || data.restaurants.length === 0) return;

      // Derive city name from the first result's address
      const firstAddress = data.restaurants[0].address;
      const cityName = extractCity(firstAddress);

      currentRestaurants = data.restaurants;
      currentCity = cityName;
      input.value = cityName;

      locationTooltip.textContent = `Nearest restaurants from your location (${cityName})`;
      locationTooltip.hidden = false;
      sortControls.hidden = false;
      renderResults();
    } catch {
      // Silently fail — user can still search manually
    }
  });
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const city = input.value.trim();
  if (!city) return;

  statusEl.textContent = "Searching...";
  statusEl.className = "";
  results.innerHTML = "";
  sortControls.hidden = true;
  sortSelect.value = "default";
  locationTooltip.hidden = true;

  try {
    const res = await fetch(
      `/api/restaurants?city=${encodeURIComponent(city)}`
    );
    const data = await res.json();

    if (!res.ok) {
      statusEl.textContent = data.error || "Something went wrong";
      statusEl.className = "error";
      return;
    }

    if (data.restaurants.length === 0) {
      statusEl.textContent = "No restaurants found for that city.";
      return;
    }

    currentRestaurants = data.restaurants;
    currentCity = city;
    sortControls.hidden = false;
    renderResults();
  } catch (err) {
    statusEl.textContent = "Failed to fetch results. Is the server running?";
    statusEl.className = "error";
  }
});

sortSelect.addEventListener("change", renderResults);

function renderResults() {
  const sorted = [...currentRestaurants];
  const sortBy = sortSelect.value;

  if (sortBy === "rating-desc") sorted.sort((a, b) => b.rating - a.rating);
  else if (sortBy === "rating-asc") sorted.sort((a, b) => a.rating - b.rating);
  else if (sortBy === "distance-asc") sorted.sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
  else if (sortBy === "distance-desc") sorted.sort((a, b) => (b.distance ?? 0) - (a.distance ?? 0));

  statusEl.textContent = `Found ${sorted.length} restaurants in ${currentCity}`;
  results.innerHTML = "";

  sorted.forEach((r) => {
    const li = document.createElement("li");
    li.className = "restaurant-card";
    li.style.cursor = "pointer";
    li.innerHTML = `
      ${r.image ? `<img class="restaurant-img" src="${escapeHtml(r.image)}" alt="${escapeHtml(r.name)}" />` : `<div class="restaurant-img-placeholder">🍴</div>`}
      <div class="restaurant-info">
        <h2>${escapeHtml(r.name)}</h2>
        <div class="rating">${r.rating} ★</div>
        <div class="address">${escapeHtml(r.address)}</div>
        ${r.distance ? `<div class="distance">${(r.distance / 1609.34).toFixed(1)} mi away</div>` : ""}
        <div class="coordinates">${r.coordinates.latitude.toFixed(4)}, ${r.coordinates.longitude.toFixed(4)}</div>
      </div>
    `;
    li.addEventListener("click", () => openDetail(r.id, r.image));
    results.appendChild(li);
  });
}

// Modal
async function openDetail(id, fallbackImage) {
  modal.hidden = false;
  modalBody.innerHTML = `<p class="modal-loading">Loading...</p>`;

  try {
    const res = await fetch(`/api/restaurants/${id}`);
    const data = await res.json();

    if (!res.ok) {
      modalBody.innerHTML = `<p class="error">${escapeHtml(data.error)}</p>`;
      return;
    }

    const photos = data.photos.length ? data.photos : (fallbackImage ? [fallbackImage] : []);
    const heroImage = photos[0] || "";

    modalBody.innerHTML = `
      ${heroImage ? `<div class="modal-hero"><img src="${escapeHtml(heroImage)}" alt="${escapeHtml(data.name)}" /></div>` : ""}
      <div class="modal-details">
        <h2>${escapeHtml(data.name)}</h2>
        <div class="modal-meta">
          <span class="rating">${data.rating} ★</span>
          <span>${escapeHtml(data.categories.join(", "))}</span>
          ${data.hours !== null ? `<span class="${data.hours ? "open" : "closed"}">${data.hours ? "Open now" : "Closed"}</span>` : ""}
        </div>
        <div class="modal-address">${escapeHtml(data.address)}</div>
        ${data.phone ? `<div class="modal-phone">${escapeHtml(data.phone)}</div>` : ""}
        ${photos.length > 1 ? `<div class="modal-photos">${photos.slice(1).map((url) => `<img src="${escapeHtml(url)}" alt="Photo" />`).join("")}</div>` : ""}
        <a class="yelp-link" href="${escapeHtml(data.url)}" target="_blank" rel="noopener">View on Yelp</a>
      </div>
    `;
  } catch {
    modalBody.innerHTML = `<p class="error">Failed to load details.</p>`;
  }
}

function closeModal() {
  modal.hidden = true;
  modalBody.innerHTML = "";
}

modal.querySelector(".modal-overlay").addEventListener("click", closeModal);
modal.querySelector(".modal-close").addEventListener("click", closeModal);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !modal.hidden) closeModal();
});

function extractCity(address) {
  // Address format: "Street, City, State, Country" — grab the second-to-last part
  const parts = address.split(", ");
  return parts.length >= 3 ? parts[parts.length - 3] : parts[0];
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}
