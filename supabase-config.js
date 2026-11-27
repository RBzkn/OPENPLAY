const SUPABASE_URL = "https://jbwwttchraeoyquhyatw.supabase.co";
const SUPABASE_KEY = "sb_publishable_ya9-8y4UOHNCGiVvO55rRQ_RwyFiOUi";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);
console.log("Supabase conectado:", !!supabaseClient);