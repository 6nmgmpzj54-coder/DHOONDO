// Every kind of product a person might search for, grouped by section.
// Each entry is "name|other name|other name": the other names (English, Urdu, spellings) find the same thing.
// The search uses this list for suggestions, spelling fixes and "search every brand's website" links,
// so a product type works even when Dhoondo has no example product of that type yet.
const PRODUCT_TYPES = {
  Women: [
    "lawn suit|lawn|lawn 3 piece|summer suit", "unstitched suit|unstitched|fabric|kapra|kapda", "stitched suit|ready to wear suit|pret suit",
    "3-piece suit|three piece|3 piece", "2-piece suit|two piece|2 piece", "kurta|kurti|kameez|qameez", "shalwar kameez|salwar kameez|shalwar suit",
    "kurta pajama", "formal suit|party wear|party dress", "bridal dress|bridal|wedding dress|dulhan dress", "lehenga|lehnga|lahnga", "sharara|gharara",
    "anarkali|anarkali frock", "maxi|maxi dress|long dress", "gown|ball gown|evening gown", "peshwas|pishwas", "angrakha", "saree|sari|sarhi",
    "abaya|burqa|burka", "hijab|scarf|headscarf", "niqab", "dupatta|dupata|chunri|chunni", "silk dupatta", "chiffon dupatta", "net dupatta", "organza dupatta", "printed dupatta", "shawl|chadar|chaddar|stole|wrap", "pashmina|pashmina shawl", "wool shawl", "embroidered shawl", "velvet shawl",
    "frock|dress", "tunic", "top|blouse", "t-shirt|tee|tshirt", "tank top|cami|camisole", "crop top", "shirt dress", "co-ord set|co ord|coord set|matching set",
    "jumpsuit|playsuit", "trousers|pants", "cigarette pants|cigarette trousers", "palazzo|plazo|palazzo pants", "culottes", "shalwar|salwar|shalwaar",
    "tights|leggings|jeggings", "churidar|churidar pajama", "capri|capris", "jeans|denim jeans", "skirt|long skirt|maxi skirt", "shorts",
    "sweater|jumper|pullover|knit", "turtleneck|turtle neck|polo neck|high neck", "cardigan|cardi", "sweatshirt", "hoodie|hoody", "jacket",
    "denim jacket", "leather jacket", "faux leather jacket|vegan leather jacket|pu leather jacket", "suede jacket", "biker jacket",
    "bomber jacket|bomber", "quilted jacket", "fleece jacket|fleece", "shacket|shirt jacket", "gilet|sleeveless jacket|body warmer", "windbreaker",
    "puffer jacket|puffer|puffer coat", "coat|long coat|overcoat", "trench coat", "blazer", "waistcoat|vest",
    "shrug|cape", "poncho", "kaftan|caftan", "nightwear|night suit|pajamas|pyjamas|sleepwear", "nightgown|nighty|nightie", "loungewear",
    "activewear|gym wear|sportswear", "sports bra", "yoga pants", "tracksuit|track suit", "swimsuit|swimwear|burkini", "lingerie|undergarments",
    "bra", "socks", "maternity wear|maternity dress", "velvet suit|velvet", "khaddar suit|khaddar|khadar", "karandi suit|karandi", "linen suit|linen",
    "chiffon suit|chiffon", "silk suit|silk", "cotton suit|cotton", "organza suit|organza", "jacquard suit|jacquard", "embroidered suit|embroidered|kadhai",
    "printed suit|printed", "chikankari|chikan", "mirror work|sheesha", "gota|gota kinari", "eid collection|eid dress",
  ],
  Men: [
    "men's kurta|kurta|kurta for men", "men's shalwar kameez|shalwar kameez|salwar kameez", "kurta pajama|kurta pyjama",
    "men's unstitched fabric|unstitched|latha|wash and wear|wash n wear|boski|cotton fabric", "sherwani|groom dress|dulha dress", "prince coat",
    "waistcoat|vest|ghaghra waistcoat|wasket", "jamawar", "achkan", "dress shirt|formal shirt|office shirt", "casual shirt", "polo shirt|polo",
    "t-shirt|tee|tshirt", "henley", "men's jeans|jeans", "chinos|chino pants", "trousers|pants|dress pants", "formal trousers",
    "cargo pants|cargos", "joggers|trackpants|track pants", "shorts", "men's sweater|sweater|jumper|pullover", "turtleneck|turtle neck|polo neck",
    "cardigan", "sweatshirt", "hoodie|hoody", "jacket", "bomber jacket|bomber", "leather jacket", "faux leather jacket|vegan leather jacket|pu leather jacket",
    "suede jacket", "biker jacket", "varsity jacket", "denim jacket", "quilted jacket", "fleece jacket|fleece", "gilet|sleeveless jacket|body warmer",
    "windbreaker", "shacket|shirt jacket", "denim shirt", "linen shirt", "flannel shirt", "puffer jacket|puffer", "suit|two piece suit|three piece suit",
    "blazer|sports coat", "coat|overcoat|long coat", "tuxedo", "tracksuit|track suit", "gym wear|activewear|sportswear", "undershirt|baniyan|banyan",
    "boxers|briefs|underwear", "nightwear|night suit|pajamas|pyjamas", "shawl|chadar|lohi", "socks", "tie|necktie", "bow tie",
    "cufflinks", "pocket square", "cap|baseball cap", "topi|prayer cap", "karakul cap|jinnah cap", "turban|pagri", "eid collection",
  ],
  Kids: [
    "girls' frock|frock|baby frock", "girls' dress|party dress", "girls' kurti|kurti", "girls' shalwar kameez", "girls' lehenga|lehenga",
    "girls' gharara|sharara", "boys' kurta shalwar|kurta shalwar|boys kurta", "boys' waistcoat|waistcoat", "boys' sherwani|sherwani",
    "kids t-shirt|tshirt|tee", "kids jeans|jeans", "kids shorts|shorts", "kids hoodie|hoodie", "kids jacket|jacket", "kids sweater|sweater",
    "kids tracksuit|tracksuit", "kids nightwear|night suit|pajamas", "school uniform|uniform", "baby romper|romper|onesie", "baby bodysuit|bodysuit",
    "baby sleepsuit|sleepsuit", "baby set|newborn set|baby clothes", "baby blanket|swaddle", "bib|baby bib", "baby shoes|booties",
    "kids shoes", "kids sneakers", "kids sandals", "school shoes", "school bag|backpack", "lunch box|lunchbox", "water bottle|sipper",
    "toys|toy", "dolls|doll", "soft toys|teddy|plushie", "kids watch",
  ],
  Footwear: [
    "shoes|footwear|joota|joote", "khussa|khusa|jutti|jooti|mojari", "kolhapuri|kolapuri", "chappal|slippers|chappals", "peshawari chappal|peshawari|charsadda chappal|kaptaan chappal",
    "sandals|sandal", "flats|flat shoes", "ballerinas|ballet flats", "heels|high heels", "block heels", "stilettos", "wedges",
    "kitten heels", "mules", "slides|flip flops|slippers", "sneakers|trainers|joggers|running shoes|sports shoes", "loafers", "moccasins",
    "oxfords|oxford shoes|formal shoes|dress shoes", "derby shoes", "brogues", "boots", "ankle boots", "long boots|knee high boots",
    "chelsea boots", "pumps", "court shoes", "platform shoes|platforms", "bridal shoes|wedding shoes|bridal khussa", "school shoes",
    "men's sandals|sandals", "men's chappal|chappal", "walking shoes", "canvas shoes", "leather shoes", "leather sandals", "leather boots",
    "suede shoes", "white sneakers", "slip-ons|slip ons", "football shoes|studs shoes", "hiking shoes",
  ],
  Bags: [
    "handbag|bag|purse", "tote bag|tote", "shoulder bag", "crossbody bag|cross body|sling bag", "clutch|evening clutch", "potli|potli bag",
    "backpack|rucksack", "laptop bag", "wallet|purse", "card holder", "travel bag|duffel bag|duffle", "luggage|suitcase|trolley bag",
    "leather bag|leather handbag", "faux leather bag", "makeup pouch|pouch|cosmetic bag", "bucket bag", "mini bag", "beach bag", "diaper bag|baby bag", "gym bag",
  ],
  Jewellery: [
    "necklace|haar|har|neckless|necklace set", "choker", "pendant|locket", "chain", "earrings|jhumka|jhumki|bali|baliyan|studs|hoops",
    "jhumka|jhumki", "studs|ear studs", "hoops|hoop earrings", "ear cuff", "bangles|churi|churiyan|kangan|kara", "bracelet", "ring|rings|anguthi|angoothi",
    "nose ring|nath|nose pin|koka|laung", "maang tikka|tikka|teeka", "matha patti", "jhoomar|passa", "anklet|payal|pazeb",
    "jewellery set|jewelry set|bridal set", "kundan|kundan set", "polki", "pearl jewellery|pearls|moti", "gold jewellery|gold|sona",
    "silver jewellery|silver|chandi", "oxidised jewellery|oxidised|oxidized", "artificial jewellery|fashion jewellery|imitation jewellery",
    "brooch|broach", "hair accessories|hair clip|hair pin|scrunchie|hairband|claw clip", "watch|watches|ghari", "men's watch",
    "men's bracelet", "men's ring", "cufflinks",
  ],
  Accessories: [
    "sunglasses|shades|chashma", "belt", "leather belt", "scarf|stole", "cap|hat", "gloves", "socks", "umbrella", "keychain|key ring",
    "phone cover|mobile cover|phone case", "hair band", "mask|face mask", "tie",
  ],
  Fragrance: [
    "perfume|scent|fragrance|khushbu|khushboo", "eau de parfum|edp|parfum", "eau de toilette|edt", "cologne", "attar|itr|ittar|oud|oudh",
    "body mist|mist|body spray|splash", "deodorant|deo", "perfume gift set|gift set", "men's perfume", "women's perfume", "bakhoor|bakhoor burner",
    "room spray|air freshener", "perfume oil",
  ],
  Beauty: [
    "lipstick|lip colour", "lip gloss", "lip liner", "lip balm", "foundation", "concealer", "compact|pressed powder|face powder", "blush|blusher",
    "bronzer", "highlighter", "primer", "setting spray", "bb cream|cc cream", "eyeliner|liner", "kajal|kohl|surma", "mascara", "eyeshadow|eye shadow|palette",
    "eyebrow pencil|brow pencil", "false lashes|lashes", "makeup brushes|brushes", "beauty blender|sponge", "nail polish|nail paint|nail colour",
    "nail polish remover", "makeup remover", "face wash|cleanser", "moisturiser|moisturizer|face cream", "night cream", "sunscreen|sunblock|spf",
    "serum|face serum", "toner", "face mask|sheet mask", "scrub|face scrub", "body lotion|lotion", "body wash|shower gel", "soap", "hand cream",
    "shampoo", "conditioner", "hair oil", "hair mask", "hair serum", "hair colour|hair dye", "mehndi|henna|mehendi", "wax|waxing",
    "razor", "beard oil", "shaving cream|shaving foam", "aftershave", "trimmer", "hair dryer|dryer", "straightener|hair straightener", "curler",
  ],
  Home: [
    "bedsheet|bed sheet|chadar|bed set", "duvet|comforter|razai|rajai|quilt", "duvet cover", "blanket|kambal", "pillow|takia",
    "pillow cover|pillowcase", "cushion", "cushion cover|cushion covers", "towel|towels|tolia", "bath towel", "bathrobe", "bath mat",
    "curtains|curtain|parda|pardey", "rug|carpet|qaleen|dari", "table runner", "table cloth|tablecloth|dastarkhwan", "placemats",
    "sofa cover", "mattress protector|mattress cover", "dinner set|dinnerware|crockery", "tea set|cups|mugs|mug", "glasses|glassware",
    "cutlery|spoons", "serving dish|platter", "cookware|pots|pans", "kitchen linen|apron|oven mitt", "candle|candles|scented candle",
    "vase|flower vase", "wall art|painting|frame", "mirror", "lamp|lamps", "clock|wall clock", "decor|home decor|showpiece", "storage basket|basket",
    "prayer mat|jai namaz|janamaz|musalla", "tasbeeh|tasbih", "quran cover|rehal", "sofa", "chair", "table|coffee table|side table", "bed", "wardrobe|almari",
  ],
};
// Which kind of brand sells each section (matches the brand "types" in data.js).
const TYPE_BRANDS = { Women: ["Women"], Men: ["Men"], Kids: ["Kids"], Footwear: ["Shoes"], Bags: ["Women", "Shoes"], Jewellery: ["Jewellery"], Accessories: ["Women", "Men", "Jewellery"], Fragrance: ["Beauty"], Beauty: ["Beauty"], Home: ["Home"] };

// Specific requirements people add to a search, like "leather", "slim fit" or "full sleeves".
// Shown as "Narrow it down" chips on search results, for the sections listed in "for".
const REQUIREMENTS = [
  { group: "Material", for: ["Women", "Men", "Kids", "Footwear", "Bags", "Accessories"], list: [
    "leather|genuine leather|real leather|chamra", "faux leather|vegan leather|pu leather|artificial leather|rexine", "suede", "denim", "cotton|pure cotton",
    "lawn", "cambric", "khaddar|khadar", "karandi", "linen", "wool|woollen|woolen", "merino", "cashmere", "fleece", "velvet|makhmal", "silk|resham",
    "chiffon", "organza", "net", "georgette", "jacquard", "satin", "jersey", "corduroy", "canvas"] },
  { group: "Fit", for: ["Women", "Men", "Kids"], list: ["slim fit|slim", "regular fit|regular", "relaxed fit|relaxed|loose", "oversized|baggy", "fitted|bodycon", "straight", "wide leg", "skinny", "cropped|crop"] },
  { group: "Sleeves", for: ["Women", "Men", "Kids"], list: ["sleeveless", "half sleeves|short sleeves|half sleeve|short sleeve", "full sleeves|long sleeves|full sleeve|long sleeve", "three quarter sleeves|3/4 sleeves"] },
  { group: "Details", for: ["Women", "Men", "Kids"], list: ["v-neck|v neck", "round neck|crew neck", "collar|collared", "hooded|with hood", "zip|zipper|zip up", "buttons|button down", "pockets", "lined|lining"] },
  { group: "Pattern", for: ["Women", "Men", "Kids", "Bags", "Home"], list: ["plain|solid", "printed|print", "embroidered|kadhai", "striped|stripes", "checked|checks|plaid", "floral", "block print", "graphic", "quilted", "ribbed", "cable knit", "sequins|sequin|sitara", "embellished"] },
  { group: "Shoe type", for: ["Footwear"], list: ["flat", "low heel", "high heel", "block heel", "lace up|laces", "slip on", "velcro", "waterproof", "comfortable|soft sole"] },
  { group: "Occasion", for: ["Women", "Men", "Kids", "Footwear", "Bags", "Jewellery"], list: ["casual|everyday|daily wear", "formal|office", "party|party wear", "wedding|shaadi", "eid", "festive", "sports|gym|running", "travel"] },
  { group: "Season", for: ["Women", "Men", "Kids", "Footwear"], list: ["winter|sardi|sardiyon", "summer|garmi|garmiyon", "mid-season|autumn|spring"] },
];
