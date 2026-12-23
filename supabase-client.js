(() => {
    const SUPABASE_URL = "https://uqksehxyasxgzdyostvl.supabase.co";
    const SUPABASE_ANON_KEY = "sb_publishable_lGOpf3p0Uw9tqS3oCDssng_764xabt2";

    if (!window.supabase || !window.supabase.createClient) {
        console.error("Supabase SDK nije učitan pre supabase-client.js");
        return;
    }

    const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true
        }
    });

    window.KillDosadaCloud = {
        sb,

        async sesija() {
            const { data, error } = await sb.auth.getSession();
            if (error) return null;
            return data.session;
        },

        async korisnik() {
            const ses = await this.sesija();
            return ses ? ses.user : null;
        },

        async mojProfil() {
            const user = await this.korisnik();
            if (!user) return null;

            const { data, error } = await sb
                .from("profiles")
                .select("*")
                .eq("id", user.id)
                .single();

            if (error) {
                console.error("Greška pri učitavanju profila:", error);
                return null;
            }
            return data;
        },

        async azurirajProfil(patch) {
            const user = await this.korisnik();
            if (!user) throw new Error("Nisi prijavljen.");

            const { data, error } = await sb
                .from("profiles")
                .update(patch)
                .eq("id", user.id)
                .select("*")
                .single();

            if (error) throw error;
            return data;
        },

        async uploadAvatar(fajl) {
            const user = await this.korisnik();
            if (!user) throw new Error("Nisi prijavljen.");

            const ext = (fajl.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
            const putanja = `${user.id}/avatar.${ext}`;

            const { error: upErr } = await sb.storage
                .from("avatars")
                .upload(putanja, fajl, { upsert: true });

            if (upErr) throw upErr;

            const { data } = sb.storage.from("avatars").getPublicUrl(putanja);
            const url = `${data.publicUrl}?t=${Date.now()}`;

            return this.azurirajProfil({ avatar_url: url });
        },

        async dodajKomentar({ autor, ocena, tekst }) {
            const user = await this.korisnik();
            if (!user) throw new Error("Prijavi se da bi ostavio komentar sa naloga.");

            const { data, error } = await sb
                .from("feedback_komentari")
                .insert({
                    user_id: user.id,
                    autor,
                    ocena,
                    tekst
                })
                .select("*")
                .single();

            if (error) throw error;
            return data;
        },

        async ucitajKomentare(limit = 50) {
            const { data, error } = await sb
                .from("feedback_komentari")
                .select("id, autor, ocena, tekst, created_at")
                .order("created_at", { ascending: false })
                .limit(limit);

            if (error) throw error;
            return data || [];
        }
    };
})();
