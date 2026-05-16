window.LUVTALE_SUPABASE = {
  url: "https://ijdphsaucwskdlzqhzzn.supabase.co",
  anonKey: "sb_publishable_-g6YX6SGlQ_RLG_PYRrp3A_2_xwyesf",
};

window.createLuvtaleSupabase = function createLuvtaleSupabase() {
  if (!window.supabase || !window.LUVTALE_SUPABASE?.url || !window.LUVTALE_SUPABASE?.anonKey) {
    return null;
  }

  return window.supabase.createClient(window.LUVTALE_SUPABASE.url, window.LUVTALE_SUPABASE.anonKey);
};
