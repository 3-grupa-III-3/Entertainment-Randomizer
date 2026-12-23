(() => {
const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

function el(tag, klasa, tekst) {
    const e = document.createElement(tag);
    if (klasa) e.className = klasa;
    if (tekst !== undefined) e.textContent = tekst;
    return e;
}

const ikone = {
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    lupa: '<circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/>',
    osoba: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6M19 7v6M16 10h6"/>',
    profil: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="10" r="3"/><path d="M6 19c1-3 3-4 6-4s5 1 6 4"/>',
    zvono: '<path d="M6 16V10a6 6 0 0 1 12 0v6l2 2H4zM10 21h4"/>',
    olovka: '<path d="M4 20h4L20 8l-4-4L4 16z"/>',
    kanta: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    zabrana: '<circle cx="12" cy="12" r="9"/><path d="m6 6 12 12"/>',
    spajalica: '<path d="m20 11-8 8a5 5 0 0 1-7-7l9-9a3.5 3.5 0 0 1 5 5l-9 9a2 2 0 0 1-3-3l8-8"/>',
    smajli: '<circle cx="12" cy="12" r="9"/><path d="M8 14c2 3 6 3 8 0M9 9h.01M15 9h.01"/>',
    posalji: '<path d="m21 3-8 18-2-8-8-2z"/>'
};

const svg = ime => `<svg class="ik" viewBox="0 0 24 24" aria-hidden="true">${ikone[ime]}</svg>`;

$$("[data-ikona]").forEach(e => e.innerHTML = svg(e.dataset.ikona));
$("#izmeniUsername").innerHTML = svg("olovka");

const cloud = window.KillDosadaCloud;
const sb = cloud?.sb;

if (!sb) {
    console.error("Nedostaje supabase-client.js");
    return;
}

let mojId = null;
let sagovornikId = null;
let tab = "predlozeni";

const state = {
    korisnici: [],
    zahtevi: [],
    prijateljstva: [],
    poruke: {}
};

const korisnik = id => state.korisnici.find(k => k.id === id);
const par = (a, b) => [a, b].sort().join("|");
const prijateljiSu = (a, b) => state.prijateljstva.some(p => p.join("|") === par(a, b));
const blokiran = (a, b) => {
    const ka = korisnik(a);
    const kb = korisnik(b);
    return !!ka?.blokirani?.includes(b) || !!kb?.blokirani?.includes(a);
};

function status(k) {
    const ts = k?.vidjen ? new Date(k.vidjen).getTime() : 0;
    const min = Math.floor((Date.now() - ts) / 60000);
    if (!ts || min < 2) return "Na mreži";
    if (min < 60) return `Aktivan pre ${min} min`;
    if (min < 1440) return `Aktivan pre ${Math.floor(min / 60)} h`;
    return `Aktivan pre ${Math.floor(min / 1440)} d`;
}

function postaviAvatar(element, k) {
    const url = k?.avatar_url || k?.slika || "";
    element.style.backgroundImage = url ? `url("${url}")` : "";
    element.textContent = url ? "" : (k?.username || "?").charAt(0).toUpperCase();
}

async function ucitajStanje() {
    const [profRes, zahRes, prijRes, porRes] = await Promise.all([
        sb.from("profiles").select("*"),
        sb.from("zahtevi").select("*"),
        sb.from("prijateljstva").select("*"),
        sb.from("poruke").select("*").order("created_at", { ascending: true })
    ]);

    state.korisnici = profRes.data || [];
    state.zahtevi = (zahRes.data || []).map(z => ({ od: z.od_id, za: z.za_id, t: new Date(z.created_at).getTime() }));
    state.prijateljstva = (prijRes.data || []).map(p => [p.user_a, p.user_b].sort());

    const mapaPoruka = {};
    (porRes.data || []).forEach(p => {
        const k = par(p.od_id, p.za_id);
        (mapaPoruka[k] ||= []).push({
            od: p.od_id,
            tekst: p.tekst,
            slika: p.slika_url || "",
            fajl: p.fajl_url || "",
            t: new Date(p.created_at).getTime()
        });
    });
    state.poruke = mapaPoruka;
}

async function azurirajMojProfil(patch) {
    const azuriran = await cloud.azurirajProfil(patch);
    const idx = state.korisnici.findIndex(k => k.id === mojId);
    if (idx >= 0) state.korisnici[idx] = azuriran;
    return azuriran;
}

// ============================================================
// PROFIL I NALOG
// ============================================================

function prikaziProfil() {
    const ja = korisnik(mojId);
    if (!ja) return;
    $("#username").textContent = ja.username;
    if ($("#navIme")) $("#navIme").textContent = ja.username;
    $("#email").textContent = ja.email;
    $("#nalogForma").ime.value = ja.ime || "";
    $$("[data-moj-avatar]").forEach(a => postaviAvatar(a, ja));
}

$("#izmeniUsername").addEventListener("click", async () => {
    const ja = korisnik(mojId);
    const novo = prompt("Novo korisničko ime (najmanje 3 karaktera):", ja?.username || "")?.trim();
    if (!novo) return;
    if (novo.length < 3) return alert("Korisničko ime mora imati najmanje 3 karaktera.");

    const zauzeto = state.korisnici.some(k => k.id !== mojId && k.username.toLowerCase() === novo.toLowerCase());
    if (zauzeto) return alert("Korisničko ime je zauzeto.");

    try {
        await azurirajMojProfil({ username: novo });
        prikaziProfil();
    } catch (e) {
        alert(e.message || "Greška pri promeni korisničkog imena.");
    }
});

$("#slikaProfila").addEventListener("change", async e => {
    const fajl = e.target.files[0];
    e.target.value = "";
    if (!fajl) return;
    try {
        const azuriran = await cloud.uploadAvatar(fajl);
        const idx = state.korisnici.findIndex(k => k.id === mojId);
        if (idx >= 0) state.korisnici[idx] = azuriran;
        prikaziProfil();
    } catch (greska) {
        alert(greska.message || "Greška pri uploadu slike.");
    }
});

$("#nalogForma").addEventListener("submit", async e => {
    e.preventDefault();
    const f = e.target;
    const poruka = $("#nalogPoruka");
    const javi = (tekst, jeGreska) => {
        poruka.textContent = tekst;
        poruka.classList.toggle("greska", jeGreska);
    };

    const ime = f.ime.value.trim();
    const nova = f.lozinka.value;

    if (!ime) return javi("Unesite ime i prezime.", true);

    try {
        if (nova || f.potvrda.value) {
            if (nova.length < 8) return javi("Lozinka mora imati najmanje 8 karaktera.", true);
            if (nova !== f.potvrda.value) return javi("Lozinke se ne poklapaju.", true);
            const { error } = await sb.auth.updateUser({ password: nova });
            if (error) return javi(error.message, true);
        }

        await azurirajMojProfil({ ime });
        f.stara.value = f.lozinka.value = f.potvrda.value = "";
        javi("Izmene su sačuvane.", false);
    } catch (err) {
        javi(err.message || "Greška pri čuvanju izmena.", true);
    }
});

// ============================================================
// PREFERENCE I ŽANROVI
// ============================================================

function podeliZanrove(vrednost) {
    if (Array.isArray(vrednost)) {
        return [...new Set(vrednost.map(z => String(z || "").trim()).filter(Boolean))];
    }
    return [...new Set(
        String(vrednost || "")
            .split(/[|;,/]+/)
            .map(z => z.trim())
            .filter(Boolean)
    )];
}

function renderujListuZanrova(kontejnerId, ime, lista) {
    const kontejner = $(kontejnerId);
    if (!kontejner) return;
    kontejner.replaceChildren(...lista.map(z => {
        const oznaka = el("label");
        const kvacica = el("input");
        kvacica.type = "checkbox";
        kvacica.name = ime;
        kvacica.value = z;
        oznaka.append(kvacica, el("span", "", z));
        return oznaka;
    }));
}

async function ucitajZanroveIzTabele() {
    const KES_KLJUC = "kd_zanrovi_cache_v1";
    let stavke = Array.isArray(window.rezervniNaslovi) ? window.rezervniNaslovi : [];

    try {
        const kes = JSON.parse(localStorage.getItem(KES_KLJUC) || "null");
        if (Array.isArray(kes) && kes.length) stavke = kes;
    } catch (_) {}

    const primeni = items => {
        const filmSerije = [...new Set(
            items
                .filter(n => ["filmovi", "serije"].includes(String(n.kat || "").toLowerCase()))
                .flatMap(n => podeliZanrove(n.zanr))
        )].sort((a, b) => a.localeCompare(b, "sr"));

        const igre = [...new Set(
            items
                .filter(n => String(n.kat || "").toLowerCase() === "igrice")
                .flatMap(n => podeliZanrove(n.zanr))
        )].sort((a, b) => a.localeCompare(b, "sr"));

        if (filmSerije.length) renderujListuZanrova("#zanroviFilm", "zanrFilm", filmSerije);
        if (igre.length) renderujListuZanrova("#zanroviIgre", "zanrIgra", igre);
        popuniPreference();
    };

    primeni(stavke);

    if (typeof APPS_SCRIPT_URL === "undefined" || !APPS_SCRIPT_URL.trim()) return;

    try {
        const sep = APPS_SCRIPT_URL.includes("?") ? "&" : "?";
        const res = await fetch(`${APPS_SCRIPT_URL}${sep}t=${Date.now()}`, {
            cache: "no-store",
            signal: AbortSignal.timeout(15000)
        });
        const podaci = await res.json();
        if (Array.isArray(podaci?.items) && podaci.items.length) {
            try { localStorage.setItem(KES_KLJUC, JSON.stringify(podaci.items)); } catch (_) {}
            primeni(podaci.items);
        }
    } catch (e) {
        console.warn("Nije uspelo učitavanje žanrova iz Sheets-a:", e);
    }
}

const prefForma = $("#prefForma");
const kljucPolja = p => p.name + (p.value !== "on" ? ":" + p.value : "");

function popuniPreference() {
    const sacuvanePref = korisnik(mojId)?.preference;
    if (!sacuvanePref) return;
    [...prefForma.elements].forEach(p => { p.checked = !!sacuvanePref[kljucPolja(p)]; });
}

async function sacuvajPref() {
    const pref = Object.fromEntries([...prefForma.elements].map(p => [kljucPolja(p), p.checked]));
    await azurirajMojProfil({ preference: pref });
    window.dispatchEvent(new Event("kd:auth-change"));
}

prefForma.addEventListener("change", sacuvajPref);
$("#resetuj").addEventListener("click", () => {
    [...prefForma.elements].forEach(p => {
        if (p.type === "checkbox") p.checked = false;
    });
    sacuvajPref();
});

// ============================================================
// PRIJATELJI I ZAHTEVI
// ============================================================

const naslovi = {
    predlozeni: "Predloženi prijatelji",
    poslati: "Poslati zahtevi",
    primljeni: "Primljeni zahtevi"
};

function red(k, opis) {
    const li = el("li");
    const ko = el("span", "ko");
    const avatar = el("span", "avatar-mini");
    postaviAvatar(avatar, k);
    ko.append(el("strong", "", k.username), el("small", "", opis));
    li.append(avatar, ko);
    return li;
}

function dugme(tekst, klasa, akcija) {
    const d = el("button", "malo-dugme " + klasa, tekst);
    d.type = "button";
    d.addEventListener("click", akcija);
    return d;
}

function mojePoruke(id) {
    const od = korisnik(mojId)?.obrisano?.[id] || 0;
    return (state.poruke[par(mojId, id)] || []).filter(p => p.t > od);
}

function prikaziPrijatelje() {
    const ja = korisnik(mojId);
    if (!ja) return;
    const trazi = $("#traziPrijatelje").value.trim().toLowerCase();
    const svi = state.korisnici.filter(k => k.id !== mojId && prijateljiSu(mojId, k.id));
    const lista = svi.filter(k => k.username.toLowerCase().includes(trazi));

    $("#listaPrijatelja").replaceChildren(...lista.map(k => {
        const li = red(k, status(k));
        const novih = mojePoruke(k.id).filter(p => p.od === k.id && p.t > (ja.procitano?.[k.id] || 0)).length;
        if (novih && !(ja.utisani || []).includes(k.id)) li.append(el("span", "neprocitano", novih));
        li.append(dugme("CHAT", "crveno", () => otvoriChat(k.id)));
        return li;
    }));

    if (!lista.length) {
        $("#listaPrijatelja").append(el("li", "",
            svi.length ? "Nema rezultata." : "Još nemate prijatelje. Dodajte ih preko dugmeta iznad."));
    }
}

async function posaljiZahtev(id) {
    if (prijateljiSu(mojId, id) || blokiran(mojId, id)) return;
    await sb.from("zahtevi").insert({ od_id: mojId, za_id: id });
    await ucitajStanje();
    osveziSve();
}

async function ukloniZahtev(od, za, prihvacen) {
    await sb.from("zahtevi").delete().eq("od_id", od).eq("za_id", za);
    if (prihvacen) {
        const [user_a, user_b] = [od, za].sort();
        await sb.from("prijateljstva").upsert({ user_a, user_b });
    }
    await ucitajStanje();
    osveziSve();
}

function prikaziZahteve() {
    const ja = korisnik(mojId);
    if (!ja) return;
    const trazi = $("#traziKorisnika").value.trim().toLowerCase();
    const primljeni = state.zahtevi.filter(z => z.za === mojId);
    let lista;

    if (tab === "predlozeni") {
        lista = state.korisnici.filter(k => k.id !== mojId &&
            !(k.blokirani || []).includes(mojId) &&
            !prijateljiSu(mojId, k.id) &&
            !state.zahtevi.some(z => par(z.od, z.za) === par(mojId, k.id)));
    } else if (tab === "poslati") {
        lista = state.zahtevi.filter(z => z.od === mojId).map(z => korisnik(z.za)).filter(Boolean);
    } else {
        lista = primljeni.map(z => korisnik(z.od)).filter(Boolean);
    }

    lista = lista.filter(k =>
        k.username.toLowerCase().includes(trazi) || (k.email || "").toLowerCase().includes(trazi));

    $("#naslovTaba").textContent = naslovi[tab];
    $("#brojPrimljenih").textContent = primljeni.length || "";
    $("#brojPrimljenih").hidden = !primljeni.length;

    $("#listaZahteva").replaceChildren(...lista.map(k => {
        const jeBlokiran = (ja.blokirani || []).includes(k.id);
        const li = red(k, jeBlokiran ? "Blokiran" : status(k));

        if (jeBlokiran) {
            li.append(dugme("Odblokiraj", "", async () => {
                await azurirajMojProfil({ blokirani: (ja.blokirani || []).filter(id => id !== k.id) });
                osveziSve();
            }));
        } else if (tab === "predlozeni") {
            li.append(dugme("Pošalji zahtev", "", () => posaljiZahtev(k.id)));
        } else if (tab === "poslati") {
            li.append(dugme("Otkaži", "", () => ukloniZahtev(mojId, k.id, false)));
        } else {
            li.append(
                dugme("Prihvati", "crveno", () => ukloniZahtev(k.id, mojId, true)),
                dugme("Odbij", "", () => ukloniZahtev(k.id, mojId, false))
            );
        }
        return li;
    }));

    if (!lista.length) $("#listaZahteva").append(el("li", "", "Nema korisnika za prikaz."));
}

$("#traziPrijatelje").addEventListener("input", prikaziPrijatelje);
$("#traziKorisnika").addEventListener("input", prikaziZahteve);

$("#otvoriDodaj").addEventListener("click", () => {
    prikaziZahteve();
    $("#dodajModal").showModal();
});

$$("[data-tab]").forEach(t => t.addEventListener("click", () => {
    tab = t.dataset.tab;
    $$("[data-tab]").forEach(d => d.classList.toggle("aktivan", d === t));
    prikaziZahteve();
}));

// ============================================================
// CHAT
// ============================================================

function sadrzajPoruke(p) {
    if (p.slika) {
        const img = el("img");
        img.src = p.slika;
        img.alt = p.tekst;
        return img;
    }
    const pasus = el("p", "", p.fajl ? "" : p.tekst);
    if (p.fajl) {
        const link = el("a", "", "📎 " + p.tekst);
        link.href = p.fajl;
        link.download = p.tekst;
        pasus.append(link);
    }
    return pasus;
}

async function prikaziChat() {
    const ja = korisnik(mojId);
    const on = korisnik(sagovornikId);
    if (!ja || !on || !prijateljiSu(mojId, sagovornikId)) return $("#chatModal").close();

    const nadimci = ja.nadimci || {};
    const njegovoIme = nadimci[on.id]?.tekst || on.username;
    const nadimakOdNjega = on.nadimci?.[mojId];
    const mojeIme = nadimakOdNjega?.vidi && nadimakOdNjega.tekst ? nadimakOdNjega.tekst : ja.username;

    $("#chatIme").textContent = njegovoIme;
    $("#chatStatus").textContent = status(on);
    postaviAvatar($("#chatAvatar"), on);
    $("#utisajTekst").textContent = (ja.utisani || []).includes(on.id) ? "Uključi obaveštenja" : "Isključi obaveštenja";
    $("#prikaziNjemu").checked = !!nadimci[on.id]?.vidi;

    const trazi = $("#traziPoruke").value.trim().toLowerCase();
    const poruke = mojePoruke(on.id);

    $("#poruke").replaceChildren(...poruke
        .filter(p => p.tekst.toLowerCase().includes(trazi))
        .map(p => {
            const moja = p.od === mojId;
            const d = el("div", "poruka" + (moja ? " moja" : ""));
            const vreme = new Date(p.t).toLocaleString("sr-Latn-RS",
                { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" });
            d.append(el("small", "", moja ? mojeIme : njegovoIme), sadrzajPoruke(p), el("small", "", vreme));
            return d;
        }));

    $("#poruke").scrollTop = $("#poruke").scrollHeight;

    const poslednja = poruke.at(-1)?.t || 0;
    const procitano = { ...(ja.procitano || {}) };
    if (poslednja > (procitano[on.id] || 0)) {
        procitano[on.id] = poslednja;
        await azurirajMojProfil({ procitano });
        prikaziPrijatelje();
    }
}

function zatvoriMeni() {
    $("#chatMeni").hidden = true;
    $("#chatMeniDugme").setAttribute("aria-expanded", "false");
}

function otvoriChat(id) {
    sagovornikId = id;
    zatvoriMeni();
    $("#emojiLista").hidden = true;
    $("#traziPoruke").hidden = true;
    $("#traziPoruke").value = "";
    $("#tekstPoruke").value = "";
    $("#chatInfo").textContent = "";
    $("#chatModal").showModal();
    prikaziChat();
}

async function posalji(poruka) {
    if (!prijateljiSu(mojId, sagovornikId)) return;
    const { error } = await sb.from("poruke").insert({
        od_id: mojId,
        za_id: sagovornikId,
        tekst: poruka.tekst || "",
        slika_url: poruka.slika || "",
        fajl_url: poruka.fajl || ""
    });
    if (error) {
        $("#chatInfo").textContent = error.message;
        return;
    }
    await ucitajStanje();
    prikaziChat();
}

$("#slanje").addEventListener("submit", e => {
    e.preventDefault();
    const tekst = $("#tekstPoruke").value.trim();
    if (!tekst) return;
    $("#tekstPoruke").value = "";
    posalji({ tekst });
});

$("#prilog").addEventListener("change", async e => {
    const fajl = e.target.files[0];
    e.target.value = "";
    if (!fajl) return;
    if (fajl.size > 500 * 1024) {
        $("#chatInfo").textContent = "Fajl je veći od 500 KB.";
        return;
    }
    const putanja = `${mojId}/${Date.now()}_${fajl.name}`;
    const { error } = await sb.storage.from("avatars").upload(putanja, fajl, { upsert: false });
    if (error) {
        $("#chatInfo").textContent = error.message;
        return;
    }
    const url = sb.storage.from("avatars").getPublicUrl(putanja).data.publicUrl;
    if (fajl.type.startsWith("image/")) {
        posalji({ tekst: fajl.name, slika: url });
    } else {
        posalji({ tekst: fajl.name, fajl: url });
    }
});

["😀", "😂", "😍", "😎", "👍", "🔥", "🎬", "🎮"].forEach(znak => {
    const d = el("button", "ikona-dugme", znak);
    d.type = "button";
    d.addEventListener("click", () => {
        $("#tekstPoruke").value += znak;
        $("#tekstPoruke").focus();
    });
    $("#emojiLista").append(d);
});

$("#emojiDugme").addEventListener("click", () => $("#emojiLista").hidden = !$("#emojiLista").hidden);
$("#traziPoruke").addEventListener("input", prikaziChat);

$("#prikaziNjemu").addEventListener("change", async e => {
    const ja = korisnik(mojId);
    const nadimci = { ...(ja.nadimci || {}) };
    nadimci[sagovornikId] = { tekst: "", ...nadimci[sagovornikId], vidi: e.target.checked };
    await azurirajMojProfil({ nadimci });
});

$("#chatMeniDugme").addEventListener("click", () => {
    const otvoren = $("#chatMeni").hidden;
    $("#chatMeni").hidden = !otvoren;
    $("#chatMeniDugme").setAttribute("aria-expanded", String(otvoren));
});

const akcije = {
    profil: () => {
        const on = korisnik(sagovornikId);
        if (on) $("#chatInfo").textContent = `${on.username} · ${on.ime} · ${status(on)}`;
    },
    utisaj: async () => {
        const ja = korisnik(mojId);
        const utisan = (ja.utisani || []).includes(sagovornikId);
        const utisani = utisan
            ? ja.utisani.filter(id => id !== sagovornikId)
            : [...(ja.utisani || []), sagovornikId];
        await azurirajMojProfil({ utisani });
        $("#chatInfo").textContent = utisan ? "Obaveštenja uključena." : "Obaveštenja isključena.";
        prikaziChat();
        prikaziPrijatelje();
    },
    pretraga: () => {
        $("#traziPoruke").hidden = false;
        $("#traziPoruke").focus();
    },
    nadimak: async () => {
        const ja = korisnik(mojId);
        const nadimak = prompt("Nadimak:", ja?.nadimci?.[sagovornikId]?.tekst || "");
        if (nadimak === null) return;
        const nadimci = { ...(ja.nadimci || {}) };
        nadimci[sagovornikId] = { vidi: false, ...nadimci[sagovornikId], tekst: nadimak.trim() };
        await azurirajMojProfil({ nadimci });
        prikaziChat();
    },
    obrisi: async () => {
        if (!confirm("Obrisati ceo razgovor?")) return;
        const ja = korisnik(mojId);
        const obrisano = { ...(ja.obrisano || {}), [sagovornikId]: Date.now() };
        await azurirajMojProfil({ obrisano });
        prikaziChat();
    },
    blokiraj: async () => {
        const on = korisnik(sagovornikId);
        const ja = korisnik(mojId);
        if (!on || !confirm(`Blokirati korisnika ${on.username}?`)) return;
        const blokirani = [...new Set([...(ja.blokirani || []), on.id])];
        await azurirajMojProfil({ blokirani });
        const [a, b] = [mojId, on.id].sort();
        await sb.from("prijateljstva").delete().eq("user_a", a).eq("user_b", b);
        await ucitajStanje();
        $("#chatModal").close();
        osveziSve();
    }
};

$$("[data-akcija]").forEach(d => d.addEventListener("click", () => {
    zatvoriMeni();
    akcije[d.dataset.akcija]?.();
}));

$$("dialog").forEach(d => d.addEventListener("click", e => {
    const van = () => {
        const r = d.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    if (e.target.closest("[data-zatvori]") || (e.target === d && van())) d.close();
}));

function osveziSve() {
    prikaziPrijatelje();
    prikaziZahteve();
    if ($("#chatModal").open) prikaziChat();
}

async function javiSe() {
    try {
        await azurirajMojProfil({ vidjen: new Date().toISOString() });
    } catch (_) {}
    osveziSve();
}

(async () => {
    const user = await cloud.korisnik();
    if (!user) {
        location.replace("./index.html?login=1");
        return;
    }
    mojId = user.id;

    await ucitajStanje();
    prikaziProfil();
    await ucitajZanroveIzTabele();
    await javiSe();

    sb.channel("profil-chat")
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "poruke" }, async () => {
            await ucitajStanje();
            osveziSve();
        })
        .subscribe();

    setInterval(javiSe, 30000);
})();
})();
