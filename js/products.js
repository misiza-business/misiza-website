/* Store contact and payment settings. */
const MISIZA_STORE = {
  whatsappNumber: "919540402117", // International digits only, including 91 for India.
  supportEmail: "misiza.business@gmail.com",
  upiId: "fk554606@oksbi",
  upiQrImage: "", // Example: "images/upi-qr.png"
  announcement: "Launch collection · Every style under ₹999",
  deliveryText: "Misiza delivers across India. Check delivery fees and estimated arrival with Misiza before paying.",
  returnsText: "Return terms will be added before launch. Confirm the terms with Misiza when placing your order."
};

const MISIZA_CATEGORIES = {
  "pants": { name: "Pants", intro: "Easy silhouettes for college, work, and weekends.", measurements: ["waist", "hip"] },
  "short-kurtas": { name: "Short Kurtas", intro: "Modern short kurtas to pair with your favourite bottoms.", measurements: ["bust", "waist"] },
  "co-ords": { name: "Co-ords", intro: "Matching tops and bottoms for an easy outfit.", measurements: ["bust", "waist", "hip"] },
  "woolen": { name: "Woolen", intro: "Soft knit layers for cooler days.", measurements: ["bust", "waist"] }
};

/* Sample body measurements in inches. Replace these with your actual chart. */
const MISIZA_SIZE_GUIDE = {
  sample: true,
  rows: [
    { size: "S", bust: "34", waist: "28", hip: "36" },
    { size: "M", bust: "36", waist: "30", hip: "38" },
    { size: "L", bust: "38", waist: "32", hip: "40" },
    { size: "XL", bust: "40", waist: "34", hip: "42" },
    { size: "2XL", bust: "43", waist: "37", hip: "45" },
    { size: "3XL", bust: "46", waist: "40", hip: "48" }
  ]
};

/* The first photo is used on shop cards and opens first in the product gallery. */
function everydayPantsColour(name, slug, swatch, coverSize, portraitHeight = 1200, detailHeight = portraitHeight) {
  const coverPath = `images/everyday-pants/${slug}-cover`;
  const cover = {
    image: `${coverPath}.jpg`,
    thumbnail: `${coverPath}-thumb.jpg`,
    alt: `Studio photo of ${name} Everyday Pants from waist to ankle`,
    ...coverSize
  };
  const views = {
    front: `Front view of ${name} Everyday Pants`,
    side: `Side view of ${name} Everyday Pants`,
    back: `Back view of ${name} Everyday Pants`,
    detail: `Close-ups of the waistband, pocket, and ankle hem on ${name} Everyday Pants`
  };
  const photos = Object.entries(views).map(([view, alt]) => {
    const path = `images/everyday-pants/${slug}-${view}`;
    return {
      image: `${path}.jpg`, thumbnail: `${path}-thumb.jpg`, alt,
      width: 800, height: view === "detail" ? detailHeight : portraitHeight
    };
  });
  return { name, slug, swatch, photos: [cover, ...photos] };
}

/*
  Product catalogue. Keep each id unique and stable so saved carts still work.
  For one price, use price and sizes. For prices that differ by size, use
  sizeOptions with a price in rupees, a fit range, and either measurements
  or explicitly listed matching shop sizes.
  Use an images/ path and include the photo's original width, height, and alt.
  Replace sample details and photos, then set sample to false. Mark featured items
  with featured: true, or set a colour slug and photo for the homepage card.
  To publish genuine reviews, add a reviews array to that
  product with entries like { name: "First name", rating: 5, text: "Review text" }.
*/
const MISIZA_PRODUCTS = [
  {
    id: 25, name: "Everyday Pants", category: "pants",
    description: "Stretchable, comfortable ankle-length pants made from 240 GSM cotton hosiery, with a single pocket on the right side.",
    descriptionParagraphs: [
      "Everyday Pants are made for comfort from morning to night. Pair these ankle-length pants with a short kurti, wear them under a long kurti, or slip them on as nightwear.",
      "The 240 GSM cotton hosiery has plenty of stretch for sitting, bending, and moving around. Free Size stretches to fit M–XXL, and Big Size fits 3XL–5XL with the same easy stretch for plus-size comfort.",
      "The fabric is designed to resist pilling and hold its shape at the knees. The crotch area is made to hold up to regular wear and movement. A small slit at the ankle hem adds a neat finish, and a single pocket on the right keeps your essentials handy."
    ],
    sizeOptions: {
      "Free Size": {
        range: "M–XXL", price: 650,
        measurements: [
          { size: "M", waist: "28–30", hip: "38–40" },
          { size: "L", waist: "30–33", hip: "40–43" },
          { size: "XL", waist: "33–36", hip: "43–46", estimated: true },
          { size: "2XL", label: "XXL", waist: "36–39", hip: "46–49", estimated: true }
        ]
      },
      "Big Size": {
        range: "3XL–5XL", price: 750,
        measurements: [
          { size: "3XL", waist: "39–42", hip: "49–52", estimated: true },
          { size: "4XL", waist: "42–45", hip: "52–55", estimated: true },
          { size: "5XL", waist: "45–48", hip: "55–58", estimated: true }
        ]
      }
    },
    colours: [
      everydayPantsColour("Black", "black", "#272325", { width: 1086, height: 1448 }, 1000),
      everydayPantsColour("Brown", "brown", "#4c3029", { width: 1086, height: 1448 }, 1200, 731),
      everydayPantsColour("Beige", "beige", "#c9ad90", { width: 1086, height: 1448 }, 1000),
      everydayPantsColour("Cream", "cream", "#e6d7c0", { width: 1024, height: 1536 }),
      everydayPantsColour("Maroon", "maroon", "#6d1831", { width: 1024, height: 1536 }, 1200, 731),
      everydayPantsColour("Navy Blue", "navy-blue", "#233760", { width: 1024, height: 1536 }),
      everydayPantsColour("White", "white", "#faf9f6", { width: 1086, height: 1448 })
    ],
    featured: {
      colour: "navy-blue",
      photo: {
        image: "images/everyday-pants/navy-blue-featured.jpg",
        alt: "Navy Blue Everyday Pants styled with a white top and sneakers",
        width: 1024, height: 1536
      }
    }
  }
];
