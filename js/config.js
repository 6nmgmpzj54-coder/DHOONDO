// Dhoondo's online database for brand partners (Supabase). See PARTNERS.md for how to set it up.
// Both values are safe to publish: the key is Supabase's public "publishable" (or "anon") key,
// and the database rules in supabase/schema.sql decide what anyone can read or change.
// While these are empty, the app shows only its built-in example catalogue.
window.DHOONDO_CONFIG = {
  liveCatalog: false,  // true = every shopper sees brands' real products from data/catalog.js (false = only a ?preview=1 device)
  supabaseUrl: "",   // e.g. "https://abcdefghijkl.supabase.co"
  supabaseKey: "",   // the publishable key, starts with "sb_publishable_" (or the older "anon" key)
};

// The business behind Dhoondo, shown on the Privacy, Terms, Returns and Contact pages.
// Anything left empty shows as "to be added" on those pages.
window.DHOONDO_BUSINESS = {
  name: "",       // business name, e.g. "Dhoondo" or the registered company name
  email: "",      // contact email
  whatsapp: "",   // support WhatsApp number (optional), e.g. "+92 300 1234567"
  city: "",       // e.g. "Lahore"
};
