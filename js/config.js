// Dhoondo's online database for brand partners (Supabase). See PARTNERS.md for how to set it up.
// Both values are safe to publish: the key is Supabase's public "publishable" (or "anon") key,
// and the database rules in supabase/schema.sql decide what anyone can read or change.
// While these are empty, the app shows only its built-in example catalogue.
window.DHOONDO_CONFIG = {
  supabaseUrl: "",   // e.g. "https://abcdefghijkl.supabase.co"
  supabaseKey: "",   // the publishable key, starts with "sb_publishable_" (or the older "anon" key)
};
