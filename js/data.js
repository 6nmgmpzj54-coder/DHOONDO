// Brand list and SAMPLE product catalogue.
// The brands are real Pakistani brands. The products, names, prices, sales and
// trending numbers below are illustrative examples only, not live stock. Replace them with real data from
// each brand (a feed, an API or your own spreadsheet) before relying on them.

// search: the brand website's own search page; the product name is added to the end.
const BRANDS = [
  { id: "khaadi", name: "Khaadi", domain: "khaadi.com", search: "https://www.khaadi.com/search?q=" },
  { id: "sapphire", name: "Sapphire", domain: "sapphireonline.pk", search: "https://pk.sapphireonline.pk/search?q=" },
  { id: "gulahmed", name: "Gul Ahmed", domain: "gulahmedshop.com", search: "https://www.gulahmedshop.com/search?q=" },
  { id: "jdot", name: "J.", domain: "junaidjamshed.com", search: "https://www.junaidjamshed.com/search?q=" },
  { id: "limelight", name: "Limelight", domain: "limelight.pk", search: "https://www.limelight.pk/search?q=" },
  { id: "outfitters", name: "Outfitters", domain: "outfitters.com.pk", search: "https://www.outfitters.com.pk/search?q=" },
  { id: "alkaram", name: "Alkaram Studio", domain: "alkaramstudio.com", search: "https://www.alkaramstudio.com/search?q=" },
  { id: "generation", name: "Generation", domain: "generation.com.pk", search: "https://www.generation.com.pk/search?q=" },
  { id: "nishat", name: "Nishat Linen", domain: "nishatlinen.com", search: "https://www.nishatlinen.com/search?q=" },
  { id: "sanasafinaz", name: "Sana Safinaz", domain: "sanasafinaz.com", search: "https://www.sanasafinaz.com/search?q=" },
  { id: "zeen", name: "Zeen", domain: "zeenwoman.com", search: "https://www.zeenwoman.com/search?q=" },
  { id: "bonanza", name: "Bonanza Satrangi", domain: "bonanzasatrangi.com", search: "https://www.bonanzasatrangi.com/search?q=" },
  { id: "mariab", name: "Maria B", domain: "mariab.pk", search: "https://www.mariab.pk/search?q=" },
  { id: "beechtree", name: "Beechtree", domain: "beechtree.pk", search: "https://www.beechtree.pk/search?q=" },
  { id: "breakout", name: "Breakout", domain: "breakout.com.pk", search: "https://www.breakout.com.pk/search?q=" },
  { id: "stylo", name: "Stylo", domain: "stylo.pk", search: "https://www.stylo.pk/search?q=" },
  { id: "ego", name: "Ego", domain: "wearego.com", search: "https://www.wearego.com/search?q=" },
];

// [brand id, product name, category, price in PKR, extra search tags, optional photo URL, optional product page URL]
// Add a photo URL as the 6th value to show a real picture instead of the drawing ("" to skip it).
// Add the product's own page on the brand's website as the 7th value to link straight to it.
// Without it, "View on <brand>" opens the brand website's own search for that product.
const PRODUCTS = [
  ["limelight", "Turtle Charm Necklace", "Jewellery", 1490, "turtle sea animal pendant chain gold"],
  ["sapphire", "Sea Turtle Pendant Necklace", "Jewellery", 2290, "turtle ocean pendant chain silver"],
  ["khaadi", "Enamel Turtle Necklace", "Jewellery", 1850, "turtle enamel colourful chain"],
  ["beechtree", "Pearl Turtle Choker", "Jewellery", 2650, "turtle pearl choker necklace"],
  ["stylo", "Turtle Stud Earrings", "Jewellery", 990, "turtle studs earring"],
  ["generation", "Turtle Print Scarf", "Accessories", 1950, "turtle print scarf dupatta"],
  ["limelight", "Kundan Choker Set", "Jewellery", 3990, "kundan choker necklace earrings bridal"],
  ["sapphire", "Layered Gold Chain Necklace", "Jewellery", 1990, "layered chain necklace gold minimal"],
  ["beechtree", "Butterfly Pendant Necklace", "Jewellery", 1450, "butterfly pendant necklace"],
  ["stylo", "Heart Locket Necklace", "Jewellery", 1290, "heart locket necklace"],
  ["mariab", "Polki Jhumka Earrings", "Jewellery", 2450, "jhumka jhumki earrings polki"],
  ["khaadi", "Oxidised Jhumka Earrings", "Jewellery", 1150, "jhumka jhumki earrings oxidised silver"],
  ["zeen", "Pearl Drop Earrings", "Jewellery", 1350, "pearl drop earrings"],
  ["limelight", "Glass Bangles Set (12)", "Jewellery", 790, "bangles churiyan glass"],
  ["sapphire", "Stackable Ring Set", "Jewellery", 1190, "rings ring set stackable"],
  ["beechtree", "Crystal Hoop Earrings", "Jewellery", 1590, "hoops hoop earrings crystal"],
  ["khaadi", "Printed Lawn Kurta", "Women", 3450, "lawn kurta kurti printed summer"],
  ["sapphire", "3-Piece Embroidered Lawn Suit", "Women", 8990, "lawn suit three piece unstitched embroidered"],
  ["gulahmed", "2-Piece Printed Lawn Suit", "Women", 4990, "lawn suit two piece unstitched printed"],
  ["mariab", "Embroidered Chiffon Formal", "Women", 18990, "chiffon formal wedding embroidered"],
  ["sanasafinaz", "Luxury Lawn 3-Piece", "Women", 12500, "lawn luxury suit three piece"],
  ["nishat", "Khaddar Shirt Winter", "Women", 3890, "khaddar winter shirt kurta"],
  ["alkaram", "Cotton Kurti", "Women", 2690, "kurti kurta cotton casual"],
  ["generation", "Block Print Kurta", "Women", 4250, "block print kurta"],
  ["limelight", "Velvet Shawl", "Women", 5990, "velvet shawl winter"],
  ["zeen", "Silk Dupatta", "Women", 2890, "silk dupatta scarf"],
  ["bonanza", "Wool Shawl", "Women", 4490, "wool shawl winter"],
  ["beechtree", "Embroidered Trousers", "Women", 2490, "trousers pants embroidered"],
  ["khaadi", "Cambric Shalwar Kameez", "Women", 5490, "shalwar kameez cambric"],
  ["jdot", "Men's Wash & Wear Kameez Shalwar", "Men", 4990, "kameez shalwar wash and wear men"],
  ["jdot", "Embroidered Waistcoat", "Men", 6990, "waistcoat vest men formal"],
  ["gulahmed", "Men's Cotton Kurta", "Men", 3490, "kurta men cotton"],
  ["alkaram", "Men's Unstitched Latha", "Men", 2990, "latha unstitched men white"],
  ["bonanza", "Men's Khaddar Kurta", "Men", 3990, "khaddar kurta men winter"],
  ["outfitters", "Men's Slim Fit Jeans", "Men", 4490, "jeans denim slim men"],
  ["outfitters", "Graphic Tee", "Men", 1990, "t-shirt tshirt tee graphic"],
  ["breakout", "Oversized Hoodie", "Men", 3990, "hoodie sweatshirt oversized winter"],
  ["breakout", "Chino Trousers", "Men", 3490, "chinos trousers pants"],
  ["ego", "Women's Crop Hoodie", "Women", 3290, "hoodie crop women"],
  ["outfitters", "Women's Mom Jeans", "Women", 4290, "jeans denim mom women"],
  ["outfitters", "Turtle Neck Sweater", "Men", 3990, "turtleneck turtle neck sweater jumper winter"],
  ["ego", "Ribbed Turtle Neck Top", "Women", 2490, "turtleneck turtle neck top ribbed"],
  ["breakout", "Puffer Jacket", "Men", 7990, "puffer jacket winter coat"],
  ["sapphire", "Leather Tote Bag", "Bags", 5490, "tote bag handbag leather"],
  ["khaadi", "Embroidered Clutch", "Bags", 2990, "clutch bag embroidered party"],
  ["stylo", "Crossbody Bag", "Bags", 3490, "crossbody sling bag"],
  ["limelight", "Mini Shoulder Bag", "Bags", 2790, "shoulder bag mini"],
  ["stylo", "Embellished Khussa", "Footwear", 2990, "khussa shoes flats embellished"],
  ["stylo", "Block Heel Sandals", "Footwear", 3990, "sandals heels block"],
  ["jdot", "Men's Peshawari Chappal", "Footwear", 4490, "peshawari chappal sandals men"],
  ["breakout", "Canvas Sneakers", "Footwear", 3990, "sneakers shoes canvas trainers"],
  ["beechtree", "Kolhapuri Flats", "Footwear", 2290, "kolhapuri flats sandals"],
  ["jdot", "Oud Perfume 100ml", "Fragrance", 4500, "perfume fragrance attar oud men"],
  ["jdot", "Women's Floral Perfume", "Fragrance", 3900, "perfume fragrance floral women"],
  ["sapphire", "Rose Body Mist", "Fragrance", 1690, "body mist spray rose perfume fragrance women"],
  ["gulahmed", "Bedsheet Set King", "Home", 6490, "bedsheet bed sheet king home"],
  ["nishat", "Cotton Towel Set", "Home", 2990, "towels towel set bath"],
  ["sapphire", "Cushion Covers (2)", "Home", 1990, "cushion covers home decor"],
  ["alkaram", "Printed Duvet Cover", "Home", 5490, "duvet cover quilt bedding"],
  ["khaadi", "Kids Printed Frock", "Kids", 2290, "frock dress kids girls"],
  ["outfitters", "Kids Denim Jacket", "Kids", 3490, "denim jacket kids"],
  ["gulahmed", "Boys Kurta Shalwar", "Kids", 2790, "kurta shalwar boys kids eid"],
  ["limelight", "Hair Claw Clips (3)", "Accessories", 590, "hair clips claw clip"],
  ["zeen", "Silver Wrist Watch", "Accessories", 4990, "watch wrist silver"],
  ["generation", "Embroidered Potli Bag", "Bags", 1890, "potli bag pouch embroidered wedding"],
  ["mariab", "Bridal Maang Tikka", "Jewellery", 2990, "maang tikka tika bridal head jewellery"],
  ["stylo", "Anklet Payal Pair", "Jewellery", 890, "anklet payal ankle"],
  ["sanasafinaz", "Statement Collar Necklace", "Jewellery", 3290, "collar necklace statement"],
  ["jdot", "Amber Musk Eau de Parfum", "Fragrance", 5200, "perfume fragrance musk amber eau de parfum unisex men women"],
  ["bonanza", "Jasmine Bloom Perfume", "Fragrance", 2490, "perfume fragrance jasmine floral women"],
  ["gulahmed", "Aqua Sport Perfume for Men", "Fragrance", 2990, "perfume fragrance fresh aqua sport cologne men"],
  ["sapphire", "Vanilla Blush Body Mist", "Fragrance", 1590, "body mist spray vanilla perfume fragrance women"],
  ["generation", "Rose & Oud Attar Oil", "Fragrance", 1850, "attar itr oil rose oud perfume fragrance unisex men women"],
  ["outfitters", "Night Drive Eau de Toilette", "Fragrance", 3490, "perfume fragrance cologne woody eau de toilette men"],
  ["breakout", "Citrus Rush Body Spray", "Fragrance", 990, "body spray perfume fragrance citrus deodorant men"],
  ["jdot", "Mini Perfume Gift Set (4)", "Fragrance", 3290, "perfume fragrance gift set travel unisex men women"],
  ["khaadi", "Sandalwood Bloom Perfume", "Fragrance", 2790, "perfume fragrance sandalwood floral eid women"],
];

// Common misspellings and Urdu/English alternatives -> the word used in the catalogue
const SYNONYMS = {
  neckless: "necklace", necklas: "necklace", neclace: "necklace", necklaces: "necklace", haar: "necklace", har: "necklace",
  jhumki: "jhumka", jhumkay: "jhumka", earing: "earrings", earings: "earrings", earring: "earrings", bali: "earrings", baliyan: "earrings",
  churi: "bangles", churiyan: "bangles", bangle: "bangles", kara: "bangles",
  kurti: "kurta", kurtis: "kurta", qameez: "kameez", shalwaar: "shalwar", salwar: "shalwar",
  shoes: "footwear", joota: "footwear", jooti: "khussa", chappal: "chappal",
  perfum: "perfume", parfume: "perfume", parfum: "perfume", perfumes: "perfume", scent: "perfume", scents: "perfume", cologne: "perfume", khushbu: "perfume", khushboo: "perfume", itr: "attar", ittar: "attar", fragrances: "fragrance", deo: "deodorant",
  mens: "men", gents: "men", male: "men", ladies: "women", womens: "women", female: "women", girls: "women",
  purse: "bag", handbag: "bag", bags: "bag",
  turtleneck: "turtleneck", tortoise: "turtle", kachua: "turtle", kachwa: "turtle",
  tshirt: "t-shirt", tee: "t-shirt", jean: "jeans", hoody: "hoodie",
  chadar: "shawl", shawal: "shawl", dupata: "dupatta", ring: "rings", payal: "anklet",
};

// SAMPLE sales. Followers of a brand get a notification when it has a sale.
// percent applies to every product of that brand (or only one category if set).
const SALES = [
  { brand: "khaadi", title: "Winter Sale", percent: 30, endsInDays: 5 },
  { brand: "limelight", title: "Jewellery Week", percent: 20, category: "Jewellery", endsInDays: 3 },
  { brand: "outfitters", title: "Black Friday", percent: 40, endsInDays: 2 },
  { brand: "sapphire", title: "Flat 25% Off", percent: 25, endsInDays: 7 },
  { brand: "stylo", title: "Shoe Fest", percent: 15, category: "Footwear", endsInDays: 4 },
  { brand: "breakout", title: "Season End", percent: 35, endsInDays: 6 },
];

// Clothing and footwear sizes shown on the product page
const SIZES = {
  Women: ["XS", "S", "M", "L", "XL"], Men: ["S", "M", "L", "XL", "XXL"], Kids: ["2-3Y", "4-5Y", "6-7Y", "8-9Y"],
  Footwear: ["36", "37", "38", "39", "40", "41", "42"],
};
