// Model photos: realistic example photos of models wearing each kind of product
// (lawn suit, formal, kurta, jewellery, bag, shoes...). They are AI-generated example
// photos in images/models/, not photos of the exact product, and are labelled as such.
"use strict";

const MODEL_PHOTOS = {
  "w-lawn": "Woman in a printed lawn suit with dupatta",
  "w-formal": "Woman in an embroidered formal suit",
  "w-winter": "Woman in a winter suit with a shawl",
  "w-western": "Woman in a sweater and jeans",
  "w-jewel": "Woman wearing gold jhumkas, necklace and tikka",
  "w-bag": "Woman carrying a leather tote bag",
  "w-shoes": "Embroidered khussa shoes being worn",
  "m-kurta": "Man in a white kurta shalwar",
  "m-waistcoat": "Man in a kurta with a waistcoat",
  "m-casual": "Man in a t-shirt and jeans",
  "m-winter": "Man in a puffer jacket and sweater",
  "g-frock": "Girl in a printed frock",
  "b-kurta": "Boy in a kurta shalwar",
};

// Which kind of model suits a product: "f", "m", "g" (girl), "b" (boy) or null.
function modelGender(p) {
  const type = artType(p.name, p.category);
  if (p.category === "Home" || type === "textile" || type === "bottle") return null;
  const words = (p.name + " " + (p.tags || "")).toLowerCase();
  if (p.category === "Kids") return type === "frock" || /\bgirls?\b/.test(words) ? "g" : "b";
  if (p.category === "Men" || /\b(men|mens|gents|male|him)\b/.test(words)) return "m";
  return "f";
}

// The model photo that best matches a product, or "" if none fits.
function modelPhotoKey(p) {
  const g = modelGender(p);
  if (!g) return "";
  if (g === "g") return "g-frock";
  const t = artType(p.name, p.category), n = (p.name + " " + (p.tags || "")).toLowerCase();
  if (g === "b") return ["kurta", "suit", "waistcoat"].includes(t) ? "b-kurta" : "";
  if (g === "m") {
    if (t === "waistcoat") return "m-waistcoat";
    if (["sweater", "jacket", "shawl"].includes(t)) return "m-winter";
    if (["tee", "hoodie", "trousers", "sneaker"].includes(t)) return "m-casual";
    return "m-kurta";
  }
  if (t === "anklet" || t === "sandal") return "w-shoes";
  if (["necklace", "earrings", "tikka", "rings", "bangles", "clips", "watch"].includes(t)) return "w-jewel";
  if (t === "bag") return "w-bag";
  if (["sweater", "tee", "hoodie", "jacket", "sneaker"].includes(t) || /jeans|denim/.test(n)) return "w-western";
  if (/shawl|winter|khaddar|velvet|karandi|wool/.test(n)) return "w-winter";
  if (/formal|chiffon|wedding|bridal|luxury|embroidered|organza|silk/.test(n)) return "w-formal";
  return "w-lawn";
}

const modelImg = key => key ? `<img class="model-photo" src="images/models/${key}.webp" alt="${MODEL_PHOTOS[key]} (example photo)" loading="lazy" width="560" height="700">` : "";

// A model photo for one product.
function modelArt(p) { return modelImg(modelPhotoKey(p)); }

// A model photo for a whole look, chosen from its main outfit piece.
function lookModelArt(look) {
  const order = ["suit", "kurta", "frock", "sweater", "tee", "hoodie", "jacket", "waistcoat", "shawl"];
  const rank = p => { const i = order.indexOf(artType(p.name, p.category)); return i < 0 ? 99 : i; };
  const worn = look.products.filter(p => modelGender(p));
  const men = worn.filter(p => modelGender(p) === "m");
  const main = (men.length ? men : worn).sort((a, b) => rank(a) - rank(b))[0];
  return main ? modelImg(modelPhotoKey(main)) : "";
}

function fragranceKey(p) {
  if (p.category !== "Fragrance") return "";
  const n = (p.name + " " + (p.tags || "")).toLowerCase(), men = /\bmen\b/.test(p.name.toLowerCase()) || (/\bmen\b/.test(n) && !/\bwomen\b/.test(n));
  if (/gift set/.test(n)) return "f-giftset";
  if (/oud|attar|\bitr\b/.test(n)) return "f-oud";
  if (/body mist|body spray|deodorant/.test(n)) return men ? "f-mist-blue" : "f-mist-pink";
  if (men) return /eau de parfum|blue|pepper/.test(n) ? "f-men-edp" : /fresh|aqua|sport|toilette|citrus|cedar/.test(n) ? "f-men-fresh" : "f-men-edp";
  if (/rose|peony|floral/.test(p.name.toLowerCase())) return "f-rose";
  if (/amber|vanilla|sandalwood|jasmine|musk/.test(n)) return "f-amber";
  return "f-rose";
}

// Studio product photos for accessories and home items (AI-generated, in images/products/).
function productPhotoKey(p) {
  const t = artType(p.name, p.category), n = p.name.toLowerCase();
  switch (t) {
    case "necklace":
      if (/pearl/.test(n)) return "j-pearl-choker";
      if (/choker|kundan|collar|statement/.test(n)) return "j-choker";
      if (/enamel/.test(n)) return "j-turtle-enamel";
      if (/turtle/.test(n)) return "j-turtle-gold";
      if (/layered|chain/.test(n)) return "j-layered";
      if (/butterfly/.test(n)) return "j-butterfly";
      if (/heart|locket/.test(n)) return "j-locket";
      return "j-necklace";
    case "earrings": return /jhumka/.test(n) ? "j-jhumka" : /turtle/.test(n) ? "j-turtle-studs" : /hoop/.test(n) ? "j-hoops" : "j-drops";
    case "bangles": return "j-bangles";
    case "rings": return "j-rings";
    case "tikka": return "j-tikka";
    case "anklet": return "j-anklet";
    case "watch": return "a-watch";
    case "clips": return "a-clips";
    case "bag": return /clutch|potli/.test(n) ? "b-clutch" : /crossbody|shoulder|mini/.test(n) ? "b-crossbody" : "b-tote";
    case "sandal": return /heel/.test(n) ? "s-heels" : /chappal|peshawari|kolhapuri/.test(n) ? "s-chappal" : "s-khussa";
    case "sneaker": return "s-sneakers";
    case "jacket": return p.category === "Kids" ? "k-denim" : "";
    case "textile": return /towel/.test(n) ? "h-towels" : /cushion/.test(n) ? "h-cushions" : /duvet|quilt|comforter/.test(n) ? "h-duvet" : "h-bedsheet";
  }
  return "";
}

// The main photo for a product: a fragrance bottle, a studio packshot, or (for clothes) the model photo.
function studioPhoto(p) {
  const f = fragranceKey(p);
  if (f) return `<img class="prod-photo" src="images/fragrance/${f}.webp" alt="${p.name.replace(/"/g, "")} (example photo)" loading="lazy" width="640" height="800">`;
  const k = productPhotoKey(p);
  if (k) return `<img class="prod-photo" src="images/products/${k}.webp" alt="${p.name.replace(/"/g, "")} (example photo)" loading="lazy" width="640" height="800">`;
  return modelArt(p);
}
// A second "worn" photo, shown on hover and as "On model", when it differs from the main photo.
const altModel = p => (fragranceKey(p) || productPhotoKey(p)) ? modelArt(p) : "";
