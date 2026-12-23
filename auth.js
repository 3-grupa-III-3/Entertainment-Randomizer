(() => {
    const getSb = () => window.KillDosadaCloud?.sb || null;

    let cacheUser = null;
    let cacheProfile = null;

    function trenutni() {
        if (!cacheUser) return null;
        const avatarUrl = cacheProfile?.avatar_url || "";
        return {
            id: cacheUser.id,
            email: cacheUser.email || "",
            username: cacheProfile?.username || (cacheUser.email || "").split("@")[0] || "Korisnik",
            ime: cacheProfile?.ime || "",
            avatar_url: avatarUrl,
            slika: avatarUrl,
            preference: cacheProfile?.preference || null,
            sacuvano: Array.isArray(cacheProfile?.sacuvano) ? cacheProfile.sacuvano : []
        };
    }

    async function osvezi() {
        const sb = getSb();
        if (!sb) return null;

        const { data, error } = await sb.auth.getSession();
        if (error) {
            console.warn("Greška pri čitanju sesije:", error);
        }
        cacheUser = data?.session?.user || null;

        if (!cacheUser) {
            cacheProfile = null;
            window.dispatchEvent(new CustomEvent("kd:auth-change", { detail: null }));
            return null;
        }

        const { data: prof, error: profErr } = await sb
            .from("profiles")
            .select("*")
            .eq("id", cacheUser.id)
            .maybeSingle();

        if (profErr) {
            console.warn("Greška pri čitanju profila:", profErr);
        }
        cacheProfile = prof || null;

        window.dispatchEvent(new CustomEvent("kd:auth-change", { detail: trenutni() }));
        return trenutni();
    }

    async function registruj({ username, ime, email, lozinka }) {
        const sb = getSb();
        if (!sb) return "Supabase klijent nije učitan.";

        username = (username || "").trim();
        ime = (ime || "").trim();
        email = (email || "").trim();

        if (username.length < 3) return "Korisničko ime mora imati najmanje 3 karaktera.";
        if (!ime) return "Unesite ime i prezime.";
        if ((lozinka || "").length < 8) return "Lozinka mora imati najmanje 8 karaktera.";

        const { data, error } = await sb.auth.signUp({
            email,
            password: lozinka,
            options: { data: { username, ime } }
        });

        if (error) return error.message;

        if (data?.user?.id) {
            await sb.from("profiles").update({ username, ime, email }).eq("id", data.user.id);
        }

        await osvezi();
        return "";
    }

    async function prijavi(email, lozinka) {
        const sb = getSb();
        if (!sb) return "Supabase klijent nije učitan.";

        const { error } = await sb.auth.signInWithPassword({
            email: (email || "").trim(),
            password: lozinka
        });
        if (error) return "Pogrešan email ili lozinka.";
        await osvezi();
        return "";
    }

    async function odjavi() {
        const sb = getSb();
        if (sb) {
            await sb.auth.signOut();
        }
        cacheUser = null;
        cacheProfile = null;
        window.dispatchEvent(new CustomEvent("kd:auth-change", { detail: null }));
    }

    const sacuvani = () => trenutni()?.sacuvano || [];

    async function prebaciSacuvan(naziv) {
        const sb = getSb();
        const ja = trenutni();
        if (!ja || !sb) return false;

        const lista = ja.sacuvano || [];
        const novaLista = lista.includes(naziv)
            ? lista.filter(x => x !== naziv)
            : [...lista, naziv];

        const { data, error } = await sb
            .from("profiles")
            .update({ sacuvano: novaLista })
            .eq("id", ja.id)
            .select("*")
            .maybeSingle();

        if (error) return false;
        cacheProfile = data || { ...cacheProfile, sacuvano: novaLista };
        window.dispatchEvent(new CustomEvent("kd:auth-change", { detail: trenutni() }));
        return true;
    }

    const spreman = osvezi();

    const sbInit = getSb();
    sbInit?.auth.onAuthStateChange(() => {
        osvezi();
    });

    window.Auth = {
        SESIJA: "supabase-session",
        trenutni,
        osvezi,
        spreman,
        registruj,
        prijavi,
        odjavi,
        sacuvani,
        prebaciSacuvan
    };
})();
