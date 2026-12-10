/* Misiza's browser-side store. Classic scripts also work when opened from a folder. */
(() => {
  "use strict";

  const page = document.body.dataset.page;
  const products = MISIZA_PRODUCTS;
  const store = MISIZA_STORE;
  const categories = MISIZA_CATEGORIES;
  const sizeGuide = MISIZA_SIZE_GUIDE;
  const cartKey = "misiza-cart-v1";
  const profileKey = "misiza-profile-v1";
  const wishlistKey = "misiza-wishlist-v1";
  const orderKey = "misiza-latest-order-v1";
  const heartIcon = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 9.1c0 4.2-8.8 9.2-8.8 9.2s-8.8-5-8.8-9.2a4.5 4.5 0 0 1 8.8-1.3 4.5 4.5 0 0 1 8.8 1.3Z"/></svg>';
  const quantityLimit = 99;
  const productsById = new Map(products.map(product => [product.id, product]));
  const listings = products.flatMap(product =>
    (product.colours || [undefined]).map(colour => ({ product, colour }))
  );
  const listingsByKey = new Map(listings.map(listing => [listingKey(listing.product, listing.colour), listing]));
  const rupees = new Intl.NumberFormat("en-IN", {
    style: "currency", currency: "INR", maximumFractionDigits: 2, minimumFractionDigits: 0
  });
  const $ = selector => document.querySelector(selector);
  let cart = loadCart();
  let wishlist = loadWishlist();

  function escapeHtml(value) {
    const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return String(value).replace(/[&<>"']/g, character => entities[character]);
  }

  function readLocal(key) {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  }

  function saveLocal(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  function productSizes(product) {
    return product.sizeOptions ? Object.keys(product.sizeOptions) : product.sizes;
  }

  function filterSizes(product) {
    const fits = Object.values(product.sizeOptions || {}).flatMap(option =>
      option.measurements?.map(row => row.size) ?? option.fits ?? []
    );
    return [...fits, ...productSizes(product)];
  }

  function productPrice(product, size) {
    if (!product.sizeOptions) return product.price;
    if (size) return product.sizeOptions[size].price;
    return Math.min(...Object.values(product.sizeOptions).map(option => option.price));
  }

  function priceLabel(product) {
    const price = rupees.format(productPrice(product));
    return product.sizeOptions ? `From ${price}` : price;
  }

  function productPhoto(product, colour) {
    const selected = colour || product.colours?.[0];
    return selected ? selected.photos[0] : product;
  }

  function variantLabel(size, colour) {
    return colour ? `${colour} · ${size}` : `Size ${size}`;
  }

  /* Save selections and quantities. Prices are always read from the catalogue. */
  function loadCart() {
    const saved = readLocal(cartKey);
    if (!Array.isArray(saved)) return [];
    return saved.filter(item => {
      const product = productsById.get(item?.id);
      if (!product || !productSizes(product).includes(item.size)) return false;
      if (product.colours && !product.colours.some(option => option.name === item.colour)) return false;
      return Number.isInteger(item.quantity) && item.quantity > 0 && item.quantity <= quantityLimit;
    });
  }

  function loadWishlist() {
    const saved = readLocal(wishlistKey);
    const entries = new Set();
    if (!Array.isArray(saved)) return entries;
    for (const value of saved) {
      if (listingsByKey.has(value)) {
        entries.add(value);
      } else if (typeof value === "number") {
        // Older wishlists saved a product ID. Keep it under the default colour.
        const product = productsById.get(value);
        if (product) entries.add(listingKey(product, product.colours?.[0]));
      }
    }
    return entries;
  }

  function showCartCount() {
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    document.querySelectorAll("[data-cart-count]").forEach(badge => {
      badge.textContent = count > 99 ? "99+" : count;
      badge.hidden = count === 0;
      badge.parentElement.setAttribute("aria-label", count ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : "Cart");
    });
  }

  function saveCart() {
    const saved = saveLocal(cartKey, cart);
    showCartCount();
    return saved;
  }

  function cartLines() {
    return cart.map(item => {
      const product = productsById.get(item.id);
      const price = productPrice(product, item.size);
      return { ...item, product, price, total: item.quantity * price };
    });
  }

  function subtotal(lines) {
    return lines.reduce((sum, line) => sum + line.total, 0);
  }

  function categoryLink(category) {
    return `shop.html?category=${encodeURIComponent(category)}`;
  }

  function productLink(product, colour) {
    const url = `product.html?id=${encodeURIComponent(product.id)}`;
    return colour ? `${url}&colour=${encodeURIComponent(colour.slug)}` : url;
  }

  function listingKey(product, colour) {
    return colour ? `${product.id}:${colour.slug}` : String(product.id);
  }

  function listingName(product, colour) {
    return colour ? `${product.name} in ${colour.name}` : product.name;
  }

  function whatsappLink(message) {
    const number = store.whatsappNumber.replace(/[^\d]/g, "");
    if (!/^\d{8,15}$/.test(number)) return "";
    return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
  }

  function setupShared() {
    const menu = $(".menu-toggle");
    const nav = $(".primary-nav");
    const profileMenu = $(".profile-menu");
    const profileToggle = $(".profile-toggle");
    const profileLinks = $("#profile-links");
    const setMenu = open => {
      if (!menu || !nav) return;
      menu.setAttribute("aria-expanded", String(open));
      menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      nav.classList.toggle("is-open", open);
    };
    const setProfile = open => {
      profileToggle.setAttribute("aria-expanded", String(open));
      profileLinks.hidden = !open;
    };
    menu?.addEventListener("click", () => {
      setMenu(menu.getAttribute("aria-expanded") !== "true");
      setProfile(false);
    });
    profileToggle.addEventListener("click", () => {
      setProfile(profileLinks.hidden);
      setMenu(false);
    });
    document.addEventListener("keydown", event => {
      if (event.key !== "Escape") return;
      if (!profileLinks.hidden) {
        setProfile(false);
        profileToggle.focus();
      } else if (menu?.getAttribute("aria-expanded") === "true") {
        setMenu(false);
        menu.focus();
      }
    });
    nav?.addEventListener("click", event => {
      if (event.target.closest("a")) setMenu(false);
    });
    profileLinks.addEventListener("click", event => {
      if (event.target.closest("a")) setProfile(false);
    });
    profileMenu.addEventListener("focusout", event => {
      if (!profileMenu.contains(event.relatedTarget)) setProfile(false);
    });
    document.addEventListener("click", event => {
      if (menu && !menu.contains(event.target) && !nav?.contains(event.target)) setMenu(false);
      if (!profileMenu.contains(event.target)) setProfile(false);
    });

    $("[data-year]").textContent = new Date().getFullYear();
    $("[data-announcement]").textContent = store.announcement;
    const helpLink = whatsappLink("Hi Misiza! I’d like some help with the store.");
    if (helpLink) {
      document.querySelectorAll("[data-whatsapp]").forEach(link => {
        link.href = helpLink;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.hidden = false;
      });
    }
    const footerEmail = $("[data-footer-email]");
    const supportEmail = store.supportEmail.trim();
    if (footerEmail && supportEmail) footerEmail.href = `mailto:${supportEmail}`;
    showCartCount();
    setupWishlistButtons();
  }

  function syncWishlistButtons() {
    const link = $(".tool-wishlist");
    const count = wishlist.size;
    link.classList.toggle("has-saved", count > 0);
    link.setAttribute("aria-label", count ? `Wishlist, ${count} saved ${count === 1 ? "style" : "styles"}` : "Wishlist");
    document.querySelectorAll("[data-wishlist-key]").forEach(button => {
      button.setAttribute("aria-pressed", String(wishlist.has(button.dataset.wishlistKey)));
    });
  }

  function setupWishlistButtons() {
    const status = document.createElement("p");
    status.className = "visually-hidden";
    status.setAttribute("role", "status");
    $("#main").append(status);
    syncWishlistButtons();

    document.addEventListener("click", event => {
      const button = event.target.closest("[data-wishlist-key]");
      if (!button) return;
      const key = button.dataset.wishlistKey;
      const listing = listingsByKey.get(key);
      if (!listing) return;
      const updated = loadWishlist();
      const wasSaved = updated.has(key);
      if (wasSaved) updated.delete(key);
      else updated.add(key);
      if (!saveLocal(wishlistKey, [...updated])) {
        status.className = "wrap status";
        status.textContent = "Allow browser storage to save your wishlist on this device.";
        return;
      }
      wishlist = updated;
      if (page === "wishlist") {
        const previousIndex = [...$("#wishlist-products").querySelectorAll("[data-wishlist-key]")].indexOf(button);
        renderWishlist();
        const remaining = $("#wishlist-products").querySelectorAll("[data-wishlist-key]");
        const next = remaining[Math.min(previousIndex, remaining.length - 1)] || $("#wishlist-empty a");
        next.focus({ preventScroll: true });
      }
      syncWishlistButtons();
      status.className = "visually-hidden";
      status.textContent = `${listingName(listing.product, listing.colour)} ${wasSaved ? "removed from" : "saved to"} your wishlist.`;
    });
  }

  function wishlistButton(product, colour, classes = "") {
    const key = listingKey(product, colour);
    return `<button class="icon-button wishlist-toggle ${classes}" type="button"
      data-wishlist-key="${escapeHtml(key)}" aria-pressed="${wishlist.has(key)}"
      aria-label="Save ${escapeHtml(listingName(product, colour))} to wishlist" title="Wishlist">${heartIcon}</button>`;
  }

  function renderWishlist() {
    const saved = [...wishlist].map(key => listingsByKey.get(key));
    $("#wishlist-products").innerHTML = saved.map(productCard).join("");
    $("#wishlist-empty").hidden = saved.length > 0;
    $("[data-sample-note]").hidden = !saved.some(({ product }) => product.sample);
  }

  function productCard({ product, colour, photo = productPhoto(product, colour) }) {
    const name = escapeHtml(product.name);
    const label = colour?.name ?? product.colour;
    return `
      <article class="product-card">
        <a href="${escapeHtml(productLink(product, colour))}">
          <div class="card-photo">
            <img src="${escapeHtml(photo.image)}" alt="${escapeHtml(photo.alt)}" width="${photo.width}" height="${photo.height}" loading="lazy">
          </div>
          <div class="card-copy">
            <h3>${name}</h3>
            <p>${escapeHtml(label)}${product.sample ? " · Sample" : ""}</p>
            <strong>${priceLabel(product)}</strong>
          </div>
        </a>
        ${wishlistButton(product, colour, "card-wishlist")}
      </article>`;
  }

  function setupSlideshow() {
    const carousel = $("#hero-carousel");
    const track = $("#hero-slides");
    const slides = [...track.querySelectorAll(".hero-slide")];
    const toggle = $("#slideshow-toggle");
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    let active = 0;
    let playing = !reducedMotion.matches;
    let timer;
    let touchStart;

    function showSlide(index) {
      if (index === active) return;
      slides[active].hidden = true;
      slides[active].classList.remove("hero-slide-enter");
      active = index;
      slides[active].classList.add("hero-slide-enter");
      slides[active].hidden = false;
    }

    function schedule() {
      clearTimeout(timer);
      if (playing && !document.hidden) {
        timer = setTimeout(() => {
          showSlide((active + 1) % slides.length);
          schedule();
        }, 5000);
      }
    }

    function setPlaying(value) {
      playing = value;
      const label = playing ? "Pause slideshow" : "Play slideshow";
      toggle.setAttribute("aria-label", label);
      toggle.title = label;
      toggle.classList.toggle("is-paused", !playing);
      track.setAttribute("aria-live", playing ? "off" : "polite");
      schedule();
    }

    toggle.addEventListener("click", () => setPlaying(!playing));
    carousel.addEventListener("focusin", event => {
      if (event.target !== toggle && playing && event.target.matches(":focus-visible")) setPlaying(false);
    });
    track.addEventListener("touchstart", event => {
      touchStart = event.touches.length === 1 ? event.touches[0] : null;
    }, { passive: true });
    track.addEventListener("touchcancel", () => { touchStart = null; }, { passive: true });
    track.addEventListener("touchend", event => {
      if (!touchStart) return;
      const touch = event.changedTouches[0];
      const horizontal = touch.clientX - touchStart.clientX;
      const vertical = touch.clientY - touchStart.clientY;
      touchStart = null;
      if (Math.abs(horizontal) < 45 || Math.abs(horizontal) <= Math.abs(vertical)) return;
      const step = horizontal < 0 ? 1 : -1;
      showSlide((active + step + slides.length) % slides.length);
      schedule();
    }, { passive: true });
    document.addEventListener("visibilitychange", schedule);
    reducedMotion.addEventListener("change", event => {
      if (event.matches) setPlaying(false);
    });
    toggle.hidden = false;
    setPlaying(playing);
  }

  function setupBenefits() {
    const ticker = $(".benefits");
    const track = $("#benefits-track");
    const toggle = $(".benefits-toggle");
    // Repeat one list to make a continuous loop. Screen readers use the original.
    const repeat = track.firstElementChild.cloneNode(true);
    repeat.setAttribute("aria-hidden", "true");
    track.append(repeat);
    ticker.classList.add("is-scrolling");
    toggle.hidden = false;
    toggle.addEventListener("click", () => {
      const paused = ticker.classList.toggle("is-paused");
      const label = paused ? "Resume shopping information" : "Pause shopping information";
      toggle.setAttribute("aria-label", label);
      toggle.title = label;
    });
  }

  function setupHome() {
    setupSlideshow();
    setupBenefits();
    const featured = products.filter(product => product.featured).slice(0, 4);
    $("#featured-products").innerHTML = featured.map(product => {
      const colour = product.colours?.find(option => option.slug === product.featured.colour) || product.colours?.[0];
      return productCard({ product, colour, photo: product.featured.photo });
    }).join("");
    $("[data-sample-note]").hidden = !featured.some(product => product.sample);
  }

  function setCategoryNavigation(category) {
    document.querySelectorAll('.primary-nav a[href^="shop.html?category="]').forEach(link => {
      if (link.getAttribute("href") === categoryLink(category)) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
  }

  function setupShop() {
    const form = $("#shop-filters");
    const filterToggle = $("#shop-filter-toggle");
    const search = $("#shop-search");
    const size = $("#shop-size");
    const sort = $("#shop-sort");
    const selected = new URL(window.location.href).searchParams.get("category");
    const active = Object.hasOwn(categories, selected) ? selected : "";
    const comingSoon = Boolean(active) && !products.some(product => product.category === active);

    $("#shop-title").textContent = active ? categories[active].name : "Shop all styles";
    document.querySelectorAll(".shop-categories a").forEach(link => {
      if (link.dataset.category === active) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    if (comingSoon) {
      $("#shop-collection-intro").textContent = categories[active].intro;
      $("#shop-coming-soon").hidden = false;
      return;
    }

    const sizes = new Set(products.flatMap(filterSizes));
    const orderedSizes = [...new Set([...sizeGuide.rows.map(row => row.size), ...sizes])];
    orderedSizes.filter(label => sizes.has(label)).forEach(label => size.add(new Option(label, label)));

    function renderShop() {
      const terms = search.value.trim().toLowerCase().split(/\s+/);
      const results = listings.filter(({ product, colour }) => {
        const label = colour?.name ?? product.colour;
        const searchable = `${product.name} ${label} ${categories[product.category].name}`.toLowerCase();
        return (!active || product.category === active) &&
          (!size.value || filterSizes(product).includes(size.value)) &&
          terms.every(term => searchable.includes(term));
      });
      if (sort.value === "price-asc") results.sort((a, b) => productPrice(a.product) - productPrice(b.product));
      if (sort.value === "price-desc") results.sort((a, b) => productPrice(b.product) - productPrice(a.product));

      $("#shop-count").textContent = `${results.length} ${results.length === 1 ? "style" : "styles"}`;
      $("[data-sample-note]").hidden = !results.some(({ product }) => product.sample);
      $("#shop-products").innerHTML = results.map(productCard).join("");
      $("#shop-empty").hidden = results.length > 0;
    }

    function showFilters(open) {
      form.hidden = !open;
      filterToggle.setAttribute("aria-expanded", String(open));
    }

    $("#shop-toolbar").hidden = false;
    form.addEventListener("submit", event => event.preventDefault());
    filterToggle.addEventListener("click", () => showFilters(form.hidden));
    search.addEventListener("input", renderShop);
    size.addEventListener("change", renderShop);
    sort.addEventListener("change", renderShop);
    $("#reset-filters").addEventListener("click", () => {
      form.reset();
      renderShop();
      showFilters(true);
      search.focus();
    });
    renderShop();
  }

  function sizeTable(product) {
    if (product.sizeOptions) {
      const options = Object.entries(product.sizeOptions);
      const measurements = options.flatMap(([orderSize, option]) =>
        (option.measurements || []).map(row => ({ ...row, orderSize }))
      );
      if (measurements.length) {
        const hasEstimates = measurements.some(row => row.estimated);
        const prices = options.map(([size, option]) => `${escapeHtml(size)} · ${rupees.format(option.price)}`).join(" / ");
        return `
          <p>Body measurements in inches. Measure around your waist and the fullest part of your hips.</p>
          <table class="size-table"${hasEstimates ? ' aria-describedby="measurement-note"' : ""}>
            <caption class="visually-hidden">Body measurements and corresponding order size</caption>
            <thead><tr><th scope="col">Body size</th><th scope="col">Waist</th><th scope="col">Hip</th><th scope="col">Order size</th></tr></thead>
            <tbody>${measurements.map(row => `
              <tr>
                <th scope="row">${escapeHtml(row.label || row.size)}${row.estimated ? '<sup aria-hidden="true">*</sup><span class="visually-hidden"> (estimated)</span>' : ""}</th>
                <td>${escapeHtml(row.waist)}</td><td>${escapeHtml(row.hip)}</td>
                <td>${escapeHtml(row.orderSize)}</td>
              </tr>`).join("")}</tbody>
          </table>
          ${hasEstimates ? '<p class="catalog-note measurement-note" id="measurement-note">* Estimated from the M and L measurements. Confirm your fit with Misiza before ordering.</p>' : ""}
          <p class="measurement-note">${prices}</p>`;
      }
      return `
        <table class="size-table">
          <caption class="visually-hidden">Size coverage and price</caption>
          <thead><tr><th scope="col">Size</th><th scope="col">Fits</th><th scope="col">Price</th></tr></thead>
          <tbody>${options.map(([size, option]) => `
            <tr><th scope="row">${escapeHtml(size)}</th><td>${escapeHtml(option.range)}</td><td>${rupees.format(option.price)}</td></tr>`).join("")}</tbody>
        </table>`;
    }
    const measurements = categories[product.category].measurements;
    const rows = sizeGuide.rows.filter(row => product.sizes.includes(row.size));
    const cells = row => measurements.map(key => `<td>${escapeHtml(row[key])}</td>`).join("");
    const heads = measurements.map(key => `<th scope="col">${key[0].toUpperCase() + key.slice(1)}</th>`).join("");
    return `
      <p>${sizeGuide.sample ? "Sample body measurements in inches. Confirm your fit with Misiza before ordering." : "Body measurements in inches."}</p>
      <table class="size-table">
        <caption class="visually-hidden">Size chart in inches</caption>
        <thead><tr><th scope="col">Size</th>${heads}</tr></thead>
        <tbody>${rows.map(row => `<tr><th scope="row">${escapeHtml(row.size)}</th>${cells(row)}</tr>`).join("")}</tbody>
      </table>`;
  }

  function productReviews(reviews) {
    if (!reviews.length) return "<p>Reviews will appear here once they’re available.</p>";
    return `<ul>${reviews.map(review => {
      const rating = Math.max(1, Math.min(5, Math.round(Number(review.rating) || 1)));
      return `<li class="review">
        <strong>${escapeHtml(review.name)}</strong>
        <p class="review-stars"><span aria-hidden="true">${"★".repeat(rating)}${"☆".repeat(5 - rating)}</span><span class="visually-hidden">${rating} out of 5 stars</span></p>
        <p>${escapeHtml(review.text)}</p>
      </li>`;
    }).join("")}</ul>`;
  }

  function setProductMetadata(product, colour) {
    const title = `${listingName(product, colour)} | Misiza`;
    const description = `${product.description} ${priceLabel(product)} at Misiza.`;
    const photo = productPhoto(product, colour);
    const canonical = new URL(productLink(product), "https://misiza.com/").href;
    document.title = title;
    $('meta[name="description"]').content = description;
    $('meta[property="og:title"]').content = title;
    $('meta[property="og:description"]').content = description;
    $('meta[property="og:image"]').content = new URL(photo.image, "https://misiza.com/").href;
    $('meta[property="og:image:alt"]').content = photo.alt;
    $('meta[property="og:url"]').content = new URL(productLink(product, colour), "https://misiza.com/").href;
    $('link[rel="canonical"]').href = canonical;
  }

  function swatchColour(colour) {
    return /^#[0-9a-f]{6}$/i.test(colour.swatch) ? colour.swatch : "#e3d8cf";
  }

  function colourPicker(colours, selected) {
    return `
      <fieldset>
        <legend>Choose a colour</legend>
        <div class="colour-options">${colours.map(colour => {
          const photo = colour.photos[0];
          return `
          <label class="colour-option">
            <input type="radio" name="colour" value="${escapeHtml(colour.name)}"${colour === selected ? " checked" : ""} required>
            <span class="colour-choice">
              <span class="colour-photo"><img src="${escapeHtml(photo.thumbnail)}" alt="${escapeHtml(photo.alt)}"
                aria-hidden="true" width="128" height="${Math.round(128 * photo.height / photo.width)}"></span>
              <span class="colour-name">${escapeHtml(colour.name)}</span>
            </span>
          </label>`;
        }).join("")}</div>
      </fieldset>`;
  }

  function showProductPhoto(image, view) {
    image.width = view.width;
    image.height = view.height;
    image.alt = view.alt;
    image.src = view.image;
  }

  function setupProductZoom() {
    const frame = $(".product-photo-frame");
    frame.addEventListener("pointermove", event => {
      if (event.pointerType !== "mouse") return;
      const bounds = frame.getBoundingClientRect();
      frame.style.setProperty("--zoom-x", `${100 * (event.clientX - bounds.left) / bounds.width}%`);
      frame.style.setProperty("--zoom-y", `${100 * (event.clientY - bounds.top) / bounds.height}%`);
      frame.classList.add("is-zoomed");
    });
    frame.addEventListener("pointerleave", () => frame.classList.remove("is-zoomed"));
  }

  function setupProductGallery(initialColour) {
    const photo = $("#product-photo");
    const thumbnails = $("#product-thumbnails");
    let selected = initialColour;

    function showPhoto(index) {
      const view = selected.photos[index];
      if (!view) return;
      showProductPhoto(photo, view);
      thumbnails.querySelectorAll("button").forEach((button, position) => {
        button.setAttribute("aria-pressed", String(position === index));
      });
    }

    function showColour(colour) {
      selected = colour;
      thumbnails.innerHTML = colour.photos.map((view, index) => `
        <button class="gallery-thumbnail" type="button" data-photo="${index}" aria-label="${escapeHtml(view.alt)}">
          <img src="${escapeHtml(view.thumbnail)}" alt="${escapeHtml(view.alt)}" aria-hidden="true"
            width="128" height="${Math.round(128 * view.height / view.width)}">
        </button>`).join("");
      showPhoto(0);
    }

    thumbnails.addEventListener("click", event => {
      const button = event.target.closest("[data-photo]");
      if (button) showPhoto(Number(button.dataset.photo));
    });
    showColour(initialColour);
    return showColour;
  }

  function productDetails(product, colour, reviews) {
    const photo = colour?.photos.at(-1);
    const paragraphs = product.descriptionParagraphs || [product.description];
    return `
      <section class="product-details" aria-label="More product information">
        <div class="product-tabs" id="product-tabs" role="tablist" aria-label="Product information">
          <button class="product-tab" id="description-tab" type="button" role="tab" aria-controls="description-panel" aria-selected="true">Description</button>
          <button class="product-tab" id="size-guide-tab" type="button" role="tab" aria-controls="size-guide" aria-selected="false" tabindex="-1">Size &amp; fit</button>
          <button class="product-tab" id="delivery-tab" type="button" role="tab" aria-controls="delivery-panel" aria-selected="false" tabindex="-1">Delivery &amp; returns</button>
          <button class="product-tab" id="reviews-tab" type="button" role="tab" aria-controls="reviews-panel" aria-selected="false" tabindex="-1">Reviews (${reviews.length})</button>
        </div>
        <div class="product-tab-panel" id="description-panel" role="tabpanel" aria-labelledby="description-tab" tabindex="0">
          <div class="product-description-layout">
            <div>
              <h2>About this style</h2>
              ${paragraphs.map(paragraph => `<p class="product-description">${escapeHtml(paragraph)}</p>`).join("")}
            </div>
            ${photo ? `<img class="product-detail-image" id="product-detail-photo" src="${escapeHtml(photo.image)}"
              alt="${escapeHtml(photo.alt)}" width="${photo.width}" height="${photo.height}" loading="lazy">` : ""}
          </div>
        </div>
        <div class="product-tab-panel" id="size-guide" role="tabpanel" aria-labelledby="size-guide-tab" tabindex="0" hidden>
          <h2>Size &amp; fit</h2>${sizeTable(product)}
        </div>
        <div class="product-tab-panel" id="delivery-panel" role="tabpanel" aria-labelledby="delivery-tab" tabindex="0" hidden>
          <h2>Delivery &amp; returns</h2>
          <p>${escapeHtml(store.deliveryText)}</p><a class="text-link" href="contact.html#delivery">Delivery and returns information</a>
        </div>
        <div class="product-tab-panel" id="reviews-panel" role="tabpanel" aria-labelledby="reviews-tab" tabindex="0" hidden>
          <h2>Customer reviews</h2>${productReviews(reviews)}
        </div>
      </section>`;
  }

  function setupProductTabs() {
    const list = $("#product-tabs");
    const tabs = [...list.querySelectorAll('[role="tab"]')];

    function activate(tab) {
      for (const item of tabs) {
        const selected = item === tab;
        item.tabIndex = selected ? 0 : -1;
        item.setAttribute("aria-selected", String(selected));
        document.getElementById(item.getAttribute("aria-controls")).hidden = !selected;
      }
    }

    list.addEventListener("click", event => {
      const tab = event.target.closest('[role="tab"]');
      if (tab) activate(tab);
    });
    list.addEventListener("keydown", event => {
      const index = tabs.indexOf(event.target);
      const keys = {
        ArrowLeft: (index + tabs.length - 1) % tabs.length,
        ArrowRight: (index + 1) % tabs.length,
        Home: 0,
        End: tabs.length - 1
      };
      if (index < 0 || !Object.hasOwn(keys, event.key)) return;
      event.preventDefault();
      const next = tabs[keys[event.key]];
      activate(next);
      next.focus();
    });
    $("#open-size-guide").addEventListener("click", () => {
      const sizeTab = $("#size-guide-tab");
      activate(sizeTab);
      sizeTab.focus({ preventScroll: true });
      list.scrollIntoView({ block: "start" });
    });
  }

  function setupProduct() {
    const url = new URL(window.location.href);
    const id = url.searchParams.get("id");
    const product = productsById.get(Number(id));
    const section = $("#product-detail");
    if (!product) {
      document.title = "Style unavailable | Misiza";
      section.innerHTML = '<div class="empty-state"><h1>Style unavailable</h1><p>Explore the collection to find a style you like.</p><a class="button" href="shop.html">Shop all styles</a></div>';
      return;
    }

    const category = categories[product.category];
    const reviews = product.reviews || [];
    const requestedColour = url.searchParams.get("colour");
    const initialColour = product.colours?.find(option => option.slug === requestedColour) || product.colours?.[0];
    const photo = productPhoto(product, initialColour);
    setProductMetadata(product, initialColour);
    setCategoryNavigation(product.category);
    section.innerHTML = `
      <nav class="breadcrumbs" aria-label="Breadcrumb">
        <a href="shop.html">Shop</a><span aria-hidden="true">/</span><a href="${categoryLink(product.category)}">${category.name}</a>
        <span aria-hidden="true">/</span><span aria-current="page">${escapeHtml(product.name)}</span>
      </nav>
      <div class="product-layout">
        <div${product.colours ? ' class="product-gallery"' : ""}>
          ${product.colours ? '<div class="product-thumbnails" id="product-thumbnails" role="group" aria-label="Product photo views"></div>' : ""}
          <div class="product-photo-frame">
            <img class="product-image" id="product-photo" src="${escapeHtml(photo.image)}" alt="${escapeHtml(photo.alt)}"
              width="${photo.width}" height="${photo.height}" fetchpriority="high">
          </div>
        </div>
        <div class="product-info">
          <div class="purchase-heading">
            <p class="product-category">${category.name}${initialColour ? `<span id="product-colour-label"> · ${escapeHtml(initialColour.name)}</span>` : ""}</p>
            <h1>${escapeHtml(product.name)}</h1>
            <p class="product-price" id="product-price" aria-live="polite">${priceLabel(product)}</p>
          </div>
          ${product.sample ? '<p class="catalog-note">Preview style · Image and details are examples.</p>' : ""}
          ${product.colours ? "" : `<p class="swatch-line"><span class="swatch" aria-hidden="true" style="background:${swatchColour(product)}"></span><span>${escapeHtml(product.colour)}</span></p>`}
          <form class="product-form" id="product-form">
            ${initialColour ? colourPicker(product.colours, initialColour) : ""}
            <fieldset>
              <legend>Choose your size</legend>
              <div class="size-options">${productSizes(product).map(size => {
                const option = product.sizeOptions?.[size];
                return `<label class="size-option">
                  <input type="radio" name="size" value="${escapeHtml(size)}" required>
                  <span>${escapeHtml(size)}${option ? `<small>${escapeHtml(option.range)} · ${rupees.format(option.price)}</small>` : ""}</span>
                </label>`;
              }).join("")}
              </div>
            </fieldset>
            <button class="text-link" id="open-size-guide" type="button" aria-controls="size-guide">View size chart</button>
            <div class="product-actions"><button class="button button-wide" type="submit">Add to cart</button>${wishlistButton(product, initialColour)}</div>
            <p class="status" id="add-status" role="status"></p>
            <a class="text-link" id="added-cart-link" href="cart.html" hidden>View cart</a>
          </form>
        </div>
      </div>
      ${productDetails(product, initialColour, reviews)}`;

    setupProductTabs();
    setupProductZoom();
    const form = $("#product-form");
    if (initialColour) {
      const showColour = setupProductGallery(initialColour);
      const wishlistToggle = form.querySelector("[data-wishlist-key]");
      form.addEventListener("change", event => {
        if (event.target.name !== "colour") return;
        const colour = product.colours.find(option => option.name === event.target.value);
        if (!colour) return;
        showColour(colour);
        showProductPhoto($("#product-detail-photo"), colour.photos.at(-1));
        $("#product-colour-label").textContent = ` · ${colour.name}`;
        wishlistToggle.dataset.wishlistKey = listingKey(product, colour);
        wishlistToggle.setAttribute("aria-label", `Save ${listingName(product, colour)} to wishlist`);
        syncWishlistButtons();
        setProductMetadata(product, colour);
        url.searchParams.set("colour", colour.slug);
        try {
          history.replaceState(history.state, "", url.href);
        } catch {
          // The selection still works if a browser restricts changes to local-file URLs.
        }
      });
    }
    if (product.sizeOptions) {
      form.addEventListener("change", event => {
        if (event.target.name === "size") {
          $("#product-price").textContent = rupees.format(productPrice(product, event.target.value));
        }
      });
    }
    form.addEventListener("submit", event => {
      event.preventDefault();
      const fields = new FormData(form);
      const size = fields.get("size");
      const colour = fields.get("colour") || undefined;
      const existing = cart.find(item => item.id === product.id && item.size === size && item.colour === colour);
      const status = $("#add-status");
      if (existing?.quantity >= quantityLimit) {
        status.textContent = "That selection has reached the cart quantity limit.";
        return;
      }
      if (existing) existing.quantity += 1;
      else cart.push({ id: product.id, size, colour, quantity: 1 });
      const saved = saveCart();
      $("#added-cart-link").hidden = !saved;
      status.textContent = saved ? `Added ${product.name} (${variantLabel(size, colour)}) to your cart.` :
        "Your browser blocked cart storage. Allow site storage to keep your cart between pages.";
    });
  }

  function renderCart() {
    const lines = cartLines();
    $("#cart-empty").hidden = lines.length > 0;
    $("#cart-layout").hidden = lines.length === 0;
    $("#cart-total").textContent = rupees.format(subtotal(lines));
    $("#cart-items").innerHTML = lines.map(({ product, size, colour, quantity, price, total }, index) => {
      const option = product.colours?.find(entry => entry.name === colour);
      const photo = productPhoto(product, option);
      const href = escapeHtml(productLink(product, option));
      const variant = escapeHtml(variantLabel(size, colour));
      return `
      <li class="cart-item">
        <a class="cart-thumb" href="${href}"><img src="${escapeHtml(photo.image)}" alt="${escapeHtml(photo.alt)}" width="${photo.width}" height="${photo.height}"></a>
        <div><h3><a href="${href}">${escapeHtml(product.name)}</a></h3><p>${variant} · ${rupees.format(price)} each</p></div>
        <strong class="line-price">${rupees.format(total)}</strong>
        <div class="cart-controls">
          <div class="quantity-stepper" aria-label="Quantity for ${escapeHtml(product.name)}, ${variant}">
            <button type="button" data-index="${index}" data-action="decrease" aria-label="Decrease quantity for ${escapeHtml(product.name)}"${quantity === 1 ? " disabled" : ""}>−</button>
            <output>${quantity}</output>
            <button type="button" data-index="${index}" data-action="increase" aria-label="Increase quantity for ${escapeHtml(product.name)}"${quantity === quantityLimit ? " disabled" : ""}>+</button>
          </div>
          <button type="button" class="text-link" data-index="${index}" data-action="remove" aria-label="Remove ${escapeHtml(product.name)}, ${variant}">Remove</button>
        </div>
      </li>`;
    }).join("");
  }

  function setupCart() {
    renderCart();
    $("#cart-items").addEventListener("click", event => {
      const button = event.target.closest("button[data-action]");
      if (!button) return;
      const index = Number(button.dataset.index);
      const item = cart[index];
      const action = button.dataset.action;
      if (action === "remove") cart.splice(index, 1);
      else item.quantity += action === "increase" ? 1 : -1;
      const saved = saveCart();
      renderCart();
      const nextIndex = Math.min(index, cart.length - 1);
      const nextFocus = $(`[data-index="${nextIndex}"][data-action="${action}"]:not(:disabled)`) ||
        $(`[data-index="${nextIndex}"][data-action="remove"]`) || $("#cart-empty a");
      nextFocus.focus({ preventScroll: true });
      $("#cart-status").textContent = saved ? `Cart updated. Subtotal ${rupees.format(subtotal(cartLines()))}.` :
        "Your browser blocked cart storage.";
    });
  }

  function renderCheckout() {
    const lines = cartLines();
    $("#checkout-empty").hidden = lines.length > 0;
    $("#checkout-layout").hidden = lines.length === 0;
    $("#checkout-items").innerHTML = lines.map(({ product, size, colour, quantity, total }) => `
      <li><span>${escapeHtml(product.name)}<small>${escapeHtml(variantLabel(size, colour))} · Qty ${quantity}</small></span><strong>${rupees.format(total)}</strong></li>`).join("");
    $("#checkout-total").textContent = rupees.format(subtotal(lines));
    $("#order-preview").hidden = true;
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Some browsers restrict clipboard access when you open a local HTML file.
      const field = document.createElement("textarea");
      const previousFocus = document.activeElement;
      field.value = text;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.append(field);
      field.select();
      let copied = false;
      try {
        copied = document.execCommand("copy");
      } catch {
        // The caller leaves the text available for manual copying.
      } finally {
        field.remove();
        previousFocus?.focus({ preventScroll: true });
      }
      return copied;
    }
  }

  function setupCheckout() {
    renderCheckout();
    const form = $("#checkout-form");
    const messageField = $("#order-message");
    const orderLink = $("#order-whatsapp");
    const hasWhatsApp = Boolean(whatsappLink(""));
    if (!hasWhatsApp) $("#checkout-submit-label").textContent = "Preview WhatsApp order";
    $("#order-name").value = readLocal(profileKey)?.name || "";

    if (store.upiId.trim()) {
      $("#upi-id").textContent = store.upiId.trim();
      $("#upi-label").textContent = "Misiza UPI ID";
      $("#qr-placeholder").hidden = true;
      $("#copy-upi").hidden = false;
      $("#copy-upi").addEventListener("click", async () => {
        const copied = await copyText(store.upiId.trim());
        $("#copy-upi-status").textContent = copied ? "UPI ID copied." : "Select and copy the UPI ID above.";
      });
    }
    if (store.upiQrImage.trim()) {
      const qr = $("#upi-qr");
      qr.addEventListener("load", () => {
        $("#qr-placeholder").hidden = true;
        qr.hidden = false;
      });
      qr.src = store.upiQrImage;
    }

    [$("#order-name"), $("#order-phone"), $("#order-address")].forEach(field => {
      field.addEventListener("input", () => {
        field.setCustomValidity("");
        $("#order-preview").hidden = true;
      });
    });

    form.addEventListener("submit", event => {
      event.preventDefault();
      const lines = cartLines();
      if (!lines.length) return;
      const fields = new FormData(form);
      const name = fields.get("name").trim();
      const phone = fields.get("phone").trim();
      const address = fields.get("address").trim();
      $("#order-name").setCustomValidity(name ? "" : "Enter your full name.");
      $("#order-phone").setCustomValidity(/^\+?[\d ()-]+$/.test(phone) && /^\d{10,15}$/.test(phone.replace(/\D/g, "")) ? "" : "Enter a phone number with 10 to 15 digits.");
      $("#order-address").setCustomValidity(address ? "" : "Enter your delivery address.");
      if (!form.reportValidity()) return;

      // The final total needs delivery charges, which Misiza confirms on WhatsApp.
      const message = [
        "Hi Misiza! I’d like to place an order.",
        ...(lines.some(line => line.product.sample) ? ["This order includes sample products from the preview."] : []),
        "",
        ...lines.map(({ product, quantity, size, colour, total }) =>
          `• ${product.name} (${variantLabel(size, colour)}) × ${quantity} — ${rupees.format(total)}`),
        "",
        `Items subtotal: ${rupees.format(subtotal(lines))}`,
        "Payment method: UPI",
        "",
        `Name: ${name}`,
        `Phone: ${phone}`,
        `Delivery address: ${address}`,
        "",
        "Please confirm delivery charges and my total."
      ].join("\n");
      const link = whatsappLink(message);
      // Save only the order summary. Delivery details stay in the WhatsApp message.
      saveLocal(orderKey, {
        preparedAt: Date.now(),
        items: lines.map(({ product, size, colour, quantity, total }) => ({ name: product.name, size, colour, quantity, total })),
        subtotal: subtotal(lines)
      });
      messageField.value = message;
      orderLink.hidden = !link;
      $("#copy-order-status").textContent = "";
      $("#order-status").textContent = link ? "Review the order and send it in WhatsApp." :
        "The store’s WhatsApp number is pending. You can review and copy the order message.";
      $("#order-preview").hidden = false;
      if (link) {
        orderLink.href = link;
        window.open(link, "_blank", "noopener,noreferrer");
      }
      messageField.focus();
    });
    $("#copy-order").addEventListener("click", async () => {
      const copied = await copyText(messageField.value);
      $("#copy-order-status").textContent = copied ? "Order message copied." : "Select and copy the message above.";
    });
  }

  function setupContact() {
    $("[data-delivery]").textContent = store.deliveryText;
    $("[data-returns]").textContent = store.returnsText;
    const revealOrdering = () => {
      if (location.hash === "#ordering") $("#ordering").open = true;
    };
    revealOrdering();
    window.addEventListener("hashchange", revealOrdering);
    if (whatsappLink("")) $("#contact-wa-status").textContent = "Message us about sizing, delivery, or an order.";
    if (store.supportEmail.trim()) {
      const link = $("#contact-email");
      const email = store.supportEmail.trim();
      $("#contact-email-status").textContent = email;
      link.href = `mailto:${email}`;
      link.hidden = false;
    }
  }

  function renderLatestOrder() {
    const latest = readLocal(orderKey);
    const summary = $("#order-history");
    const date = new Date(latest?.preparedAt);
    const hasOrder = Boolean(Array.isArray(latest?.items) && latest.items.length && Number.isFinite(date.getTime()));
    $("#order-history-empty").hidden = hasOrder;
    summary.hidden = !hasOrder;
    if (!hasOrder) {
      summary.innerHTML = "";
      return;
    }
    summary.innerHTML = `
      <p>Latest order summary prepared on this device. Misiza confirms orders through WhatsApp.</p>
      <p class="muted"><time datetime="${date.toISOString()}">${date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</time></p>
      <ul class="checkout-items">${latest.items.map(item => `
        <li><span>${escapeHtml(item.name)}<small>${escapeHtml(variantLabel(item.size, item.colour))} · Qty ${escapeHtml(item.quantity)}</small></span><strong>${rupees.format(item.total)}</strong></li>`).join("")}</ul>
      <div class="summary-total"><span>Items subtotal</span><strong>${rupees.format(latest.subtotal)}</strong></div>`;
  }

  function setupAccount() {
    renderLatestOrder();
    const input = $("#profile-name");
    const clear = $("#profile-clear");
    const status = $("#profile-status");
    const profile = readLocal(profileKey);
    input.value = profile?.name || "";
    clear.hidden = !input.value;
    input.addEventListener("input", () => input.setCustomValidity(""));
    $("#profile-form").addEventListener("submit", event => {
      event.preventDefault();
      const name = input.value.trim();
      input.setCustomValidity(name ? "" : "Enter your name.");
      if (!input.reportValidity()) return;
      if (saveLocal(profileKey, { name })) {
        input.value = name;
        clear.hidden = false;
        status.textContent = "Your profile is saved on this device.";
      } else {
        status.textContent = "Your browser blocked profile storage.";
      }
    });
    clear.addEventListener("click", () => {
      if (saveLocal(profileKey, null)) {
        input.value = "";
        input.setCustomValidity("");
        clear.hidden = true;
        status.textContent = "Your profile was cleared.";
        input.focus();
      } else {
        status.textContent = "Your browser blocked profile storage.";
      }
    });
  }

  function refreshCart() {
    cart = loadCart();
    showCartCount();
    if (page === "cart") renderCart();
    if (page === "checkout") renderCheckout();
  }

  function refreshWishlist() {
    wishlist = loadWishlist();
    if (page === "wishlist") renderWishlist();
    syncWishlistButtons();
  }

  const setup = {
    index: setupHome, shop: setupShop, product: setupProduct, cart: setupCart,
    checkout: setupCheckout, contact: setupContact, account: setupAccount, wishlist: renderWishlist
  };
  setupShared();
  setup[page]?.();
  window.addEventListener("storage", event => {
    if (event.key === cartKey || event.key === null) refreshCart();
    if (event.key === wishlistKey || event.key === null) refreshWishlist();
    if (page === "account" && (event.key === orderKey || event.key === null)) renderLatestOrder();
  });
  window.addEventListener("pageshow", event => {
    if (!event.persisted) return;
    refreshCart();
    refreshWishlist();
    if (page === "account") renderLatestOrder();
  });
})();
