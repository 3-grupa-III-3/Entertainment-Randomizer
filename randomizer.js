(() => {
// ============================================================
// POMOĆNE FUNKCIJE
// ============================================================

const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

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

const kljucZanra = z => String(z || "")
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

function el(tag, klasa, tekst) {
    const e = document.createElement(tag);
    if (klasa) e.className = klasa;
    if (tekst !== undefined) e.textContent = tekst;
    return e;
}

function dugme(tekst, klasa, akcija) {
    const d = el("button", klasa, tekst);
    d.type = "button";
    d.addEventListener("click", akcija);
    return d;
}

function postaviAvatar(element, ime, slika) {
    element.style.backgroundImage = slika ? `url("${slika}")` : "";
    element.textContent = slika ? "" : ime.charAt(0).toUpperCase();
}

function urlSlike(slika) {
    const s = String(slika || "").trim();
    if (!s || s === "#") return "";
    return /^(https?:\/\/|data:|blob:|\.\/|\/)/i.test(s) ? s : `./img/cover/${s}`;
}

function slikaNaslova(n) {
    const okvir = el("span", "slika", n.naziv);
    const src = urlSlike(n.slika);
    if (src) {
        const img = el("img");
        img.alt = n.naziv;
        img.onload = () => okvir.replaceChildren(img);
        img.src = src;
    }
    return okvir;
}

const ocenaTekst = n => n.kat === "igrice"
    ? `${Math.round(n.ocena * 10)}% Steam`
    : `${n.ocena.toFixed(1)} ★`;

// ============================================================
// PODACI (rezervni iz podaci.js, pa Google Sheets)
// ============================================================

let katalog = [...rezervniNaslovi].map(n => ({
    ...n,
    zanrovi: podeliZanrove(n.zanr)
}));

function normalizuj(item) {
    const tekst = v => String(v ?? "").trim();
    const broj = v => Number(tekst(v).replace(",", ".")) || 0;
    const kat = tekst(item.kat).toLowerCase();
    if (!tekst(item.naziv) || !["filmovi", "serije", "igrice"].includes(kat)) return null;

    const n = {};
    Object.keys(item).forEach(k => n[k] = tekst(item[k]));
    const zanrovi = podeliZanrove(item.zanr);
    return {
        ...n,
        kat,
        naziv: tekst(item.naziv),
        zanr: zanrovi.join(", ") || tekst(item.zanr),
        zanrovi,
        godina: broj(item.godina),
        ocena: broj(item.ocena),
        uBioskopu: tekst(item.uBioskopu).toUpperCase() === "DA"
    };
}

function mapaZanrovaKataloga(stavke = katalog) {
    const mapa = new Map();
    stavke.forEach(n => {
        (n.zanrovi || podeliZanrove(n.zanr)).forEach(z => {
            const k = kljucZanra(z);
            if (k && !mapa.has(k)) mapa.set(k, z);
        });
    });
    return mapa;
}

async function ucitajKatalog() {
    try {
        const odgovor = await fetch(`${APPS_SCRIPT_URL}?t=${Date.now()}`,
            { cache: "no-store", signal: AbortSignal.timeout(15000) });
        const podaci = await odgovor.json();
        const lista = podaci.items.map(normalizuj).filter(Boolean);
        if (!lista.length) return;
        katalog = lista;

        const ulogovan = Auth.trenutni?.();
        if (ulogovan) {
            ja.preference = ulogovan.preference;
            if (!ekipa[0].spreman) {
                ekipa[0].filteri = izProfila(ja);
            }
        }
        prikaziSve();
    } catch (greska) {
        console.warn("Google Sheets nije dostupan. Koristim rezervne podatke:", greska);
    }
}

// ============================================================
// EKIPA
// ============================================================

const ja = Auth.trenutni() || { id: "", username: "", slika: "", preference: null };

const MAKS_CLANOVA = 6;
const praznFilteri = () => ({ zanr: [], period: [], ocena: [], trajanje: [], platforma: [] });

// Žanrovi i ocena sa profila unapred su izabrani
function izProfila(korisnik) {
    const f = praznFilteri();
    const pref = korisnik.preference || {};
    const mapa = mapaZanrovaKataloga();

    const zanrovi = Object.entries(pref)
        .filter(([kljuc, ukljucen]) => ukljucen && /^zanr(Film|Igra):/.test(kljuc))
        .flatMap(([kljuc]) => podeliZanrove(kljuc.split(":")[1]))
        .map(z => mapa.get(kljucZanra(z)) || z);

    f.zanr = [...new Set(zanrovi)];
    if (pref.visokaOcena) f.ocena = ["8+"];
    return f;
}

const clanOdKorisnika = k => ({
    id: k.id,
    ime: k.username,
    slika: k.avatar_url || k.slika || "",
    filteri: izProfila(k),
    spreman: false
});

const ekipa = [clanOdKorisnika(ja)];
let aktivni = 0;
let kategorija = "filmovi";

function prikaziEkipu() {
    const clanovi = ekipa.map((c, i) => {
        const omot = el("div", "clan" + (i === aktivni ? " aktivan" : ""));
        const izaberi = () => {
            aktivni = i;
            otvorenFilter = null;
            prikaziSve();
        };
        const krug = dugme("", "krug", izaberi);
        postaviAvatar(krug, c.ime, c.slika);
        krug.setAttribute("aria-label", `Filteri za: ${c.ime}`);
        omot.append(krug, dugme(c.ime, "ime", izaberi), el("small", "", c.spreman ? "✓ Spreman" : ""));

        if (i > 0) {
            const x = dugme("×", "ukloni", () => {
                ekipa.splice(i, 1);
                if (aktivni >= i) aktivni--;
                prikaziSve();
            });
            x.setAttribute("aria-label", `Ukloni: ${c.ime}`);
            omot.append(x);
        }
        return omot;
    });

    if (ekipa.length < MAKS_CLANOVA) {
        const omot = el("div", "clan");
        const plus = dugme("+", "krug plus", otvoriPoziv);
        plus.setAttribute("aria-label", "Pozovi");
        omot.append(plus, dugme("Invite", "ime", otvoriPoziv), el("small"));
        clanovi.push(omot);
    }

    $("#ekipa").replaceChildren(...clanovi);
}

function dodajClana(clan) {
    if (ekipa.length >= MAKS_CLANOVA) return;
    ekipa.push(clan);
    aktivni = ekipa.length - 1;
    $("#pozivModal").close();
    prikaziSve();
}

async function otvoriPoziv() {
    const lista = $("#listaPoziv");
    lista.replaceChildren();

    const sb = window.KillDosadaCloud?.sb;
    if (!sb) {
        lista.append(el("li", "", "Supabase nije dostupan."));
        $("#pozivModal").showModal();
        return;
    }

    const { data: veze } = await sb
        .from("prijateljstva")
        .select("user_a, user_b")
        .or(`user_a.eq.${ja.id},user_b.eq.${ja.id}`);

    const ids = [...new Set((veze || []).map(v => v.user_a === ja.id ? v.user_b : v.user_a))]
        .filter(id => id && id !== ja.id && !ekipa.some(c => c.id === id));

    let prijatelji = [];
    if (ids.length) {
        const { data: profs } = await sb
            .from("profiles")
            .select("id, username, avatar_url, preference")
            .in("id", ids);
        prijatelji = profs || [];
    }

    prijatelji.forEach(k => {
        const li = el("li", "", k.username);
        li.append(dugme("Pozovi", "tamno", () => dodajClana(clanOdKorisnika(k))));
        lista.append(li);
    });
    if (!prijatelji.length) lista.append(el("li", "", "Nema prijatelja za poziv."));

    $("#pozivModal").showModal();
}

$("#gostForma").addEventListener("submit", e => {
    e.preventDefault();
    const ime = e.target.gost.value.trim();
    if (!ime) return;
    e.target.reset();
    dodajClana({ id: "gost" + Date.now(), ime, slika: "", filteri: praznFilteri(), spreman: false });
});

// ============================================================
// FILTERI
// ============================================================

const nazivFiltera = {
    zanr: "Žanr", period: "Godina", ocena: "Ocena", trajanje: "Trajanje", platforma: "Platforma"
};

let otvorenFilter = null;

const uKategoriji = () => katalog.filter(n => kategorija === "sve" || n.kat === kategorija);

const oblikPlatforme = new Map();

function imePlatforme(tekst) {
    const cisto = tekst.normalize("NFKC")
        .replace(/\p{Cf}/gu, "")
        .replace(/\s+/g, " ")
        .replace(/^[\s.:\-–—]+|[\s.:\-–—]+$/g, "");
    if (/netflix/i.test(cisto)) return "Netflix";

    const kljuc = cisto.toLowerCase();
    if (!oblikPlatforme.has(kljuc)) oblikPlatforme.set(kljuc, cisto);
    return oblikPlatforme.get(kljuc);
}

function platforme(n) {
    const lista = String(n.platforma || "")
        .split(/[,;|•·&\n]|(?<!\bX)\/|\/(?!S\b)|\s\+\s|\s(?:i|ili|and)\s/)
        .map(imePlatforme)
        .filter(Boolean);
    if (n.uBioskopu) lista.push(imePlatforme("Bioskop"));
    return [...new Set(lista)];
}

const periodNaslova = g => g >= 2020 ? "2020+" : g >= 2010 ? "2010–2019" : g >= 2000 ? "2000–2009" : "Pre 2000";

function duzina(n) {
    const t = String(n.trajanje || "");
    let brojevi = (t.match(/\d+/g) || []).map(Number);
    if (!brojevi.length) return "";

    if (n.kat === "filmovi") {
        const h = t.match(/(\d+)\s*h/);
        const m = t.match(/(\d+)\s*m/);
        brojevi = [(h ? h[1] * 60 : 0) + (m ? Number(m[1]) : 0)];
    }
    const prosek = brojevi.reduce((a, b) => a + b, 0) / brojevi.length;
    const [kratko, dugo] = { filmovi: [120, 150], serije: [45, 55], igrice: [40, 80] }[n.kat];
    return prosek < kratko ? "Kratko" : prosek > dugo ? "Dugo" : "Srednje";
}

function opcije(kljuc) {
    if (kljuc === "period") return ["2020+", "2010–2019", "2000–2009", "Pre 2000"];
    if (kljuc === "ocena") return ["8+", "8.5+", "9+", "9.5+"];
    if (kljuc === "trajanje") return ["Kratko", "Srednje", "Dugo"];

    const mapa = mapaZanrovaKataloga(uKategoriji());
    const vrednosti = uKategoriji().flatMap(n =>
        kljuc === "zanr" ? (n.zanrovi || podeliZanrove(n.zanr)) : platforme(n)
    );

    const izabrani = kljuc === "zanr"
        ? ekipa[aktivni].filteri.zanr.filter(z => mapa.has(kljucZanra(z)))
        : ekipa[aktivni].filteri[kljuc];

    const spojeno = new Map();
    [...vrednosti, ...izabrani].filter(Boolean).forEach(v => {
        const k = kljuc === "zanr" ? kljucZanra(v) : v.toLowerCase();
        if (!spojeno.has(k)) spojeno.set(k, kljuc === "zanr" ? (mapa.get(k) || v) : v);
    });

    return [...spojeno.values()].sort((a, b) => a.localeCompare(b, "sr"));
}

function prikaziFiltere() {
    const clan = ekipa[aktivni];
    $("#koBira").textContent = ekipa.length > 1
        ? `Bira: ${clan.ime}`
        : "Izaberi šta voliš (ili ostavi prazno za potpuno nasumično).";

    $("#filteri").replaceChildren(...Object.keys(nazivFiltera).map(kljuc => {
        const omot = el("div", "filter");
        const izabrane = clan.filteri[kljuc];
        const naslov = nazivFiltera[kljuc] + (izabrane.length ? ` (${izabrane.length})` : "") + " ▾";

        const glava = dugme(naslov, izabrane.length ? "ima" : "", () => {
            otvorenFilter = otvorenFilter === kljuc ? null : kljuc;
            prikaziFiltere();
        });
        glava.setAttribute("aria-expanded", String(otvorenFilter === kljuc));
        omot.append(glava);

        if (otvorenFilter === kljuc) {
            const panel = el("div", "opcije");
            opcije(kljuc).forEach(o => {
                const oznaka = el("label");
                const polje = el("input");
                polje.type = "checkbox";
                polje.checked = izabrane.some(x =>
                    kljuc === "zanr" ? kljucZanra(x) === kljucZanra(o) : x === o
                );
                polje.addEventListener("change", () => {
                    if (kljuc === "ocena") {
                        clan.filteri.ocena = polje.checked ? [o] : [];
                    } else if (polje.checked) {
                        if (!izabrane.some(x => kljuc === "zanr" ? kljucZanra(x) === kljucZanra(o) : x === o)) {
                            izabrane.push(o);
                        }
                    } else {
                        const idx = izabrane.findIndex(x =>
                            kljuc === "zanr" ? kljucZanra(x) === kljucZanra(o) : x === o
                        );
                        if (idx >= 0) izabrane.splice(idx, 1);
                    }
                    clan.spreman = false;
                    prikaziSve();
                });
                oznaka.append(polje, o);
                panel.append(oznaka);
            });
            omot.append(panel);
        }
        return omot;
    }));

    $("#izabrano").replaceChildren(...Object.values(clan.filteri).flat().map(v => el("span", "", v)));
}

function prikaziSve() {
    prikaziEkipu();
    prikaziFiltere();
    const cekaju = ekipa.filter(c => !c.spreman).length;
    $("#potvrdi").hidden = ekipa.length === 1;
    $("#generisi").disabled = ekipa.length > 1 && cekaju > 0;
    $("#poruka").textContent = $("#generisi").disabled ? `Čeka se potvrda izbora: ${cekaju}` : "";
}

document.addEventListener("click", e => {
    if (otvorenFilter && e.target.isConnected && !e.target.closest(".filter")) {
        otvorenFilter = null;
        prikaziFiltere();
    }
});

$$("[data-rkat]").forEach(b => b.addEventListener("click", () => {
    kategorija = b.dataset.rkat;
    $$("[data-rkat]").forEach(x => x.classList.toggle("aktivan", x === b));
    ekipa.forEach(c => c.spreman = false);
    otvorenFilter = null;
    prikaziSve();
}));

$("#ocisti").addEventListener("click", () => {
    ekipa[aktivni].filteri = praznFilteri();
    ekipa[aktivni].spreman = false;
    prikaziSve();
});

$("#potvrdi").addEventListener("click", () => {
    ekipa[aktivni].spreman = true;
    const sledeci = ekipa.findIndex(c => !c.spreman);
    if (sledeci >= 0) aktivni = sledeci;
    otvorenFilter = null;
    prikaziSve();
});

// ============================================================
// BIRANJE TOP 3
// ============================================================

const opcijeZanra = () => new Set(
    uKategoriji().flatMap(n => (n.zanrovi || podeliZanrove(n.zanr)).map(kljucZanra))
);

function poklapanje(n, filteri) {
    const zanrovi = opcijeZanra();
    const provere = [];
    const zanr = filteri.zanr.map(kljucZanra).filter(z => zanrovi.has(z));
    const listaZanrova = (n.zanrovi || podeliZanrove(n.zanr)).map(kljucZanra);
    if (zanr.length) provere.push(listaZanrova.some(z => zanr.includes(z)));
    if (filteri.period.length) provere.push(filteri.period.includes(periodNaslova(n.godina)));
    if (filteri.ocena.length) provere.push(n.ocena >= parseFloat(filteri.ocena[0]));
    if (filteri.trajanje.length) provere.push(filteri.trajanje.includes(duzina(n)));
    if (filteri.platforma.length) provere.push(platforme(n).some(p => filteri.platforma.includes(p)));
    return provere.length ? provere.filter(Boolean).length / provere.length : 1;
}

let top3 = [];
let prethodni = [];

function izaberiTop3() {
    return uKategoriji()
        .map(n => {
            const slaganje = ekipa.reduce((zbir, c) => zbir + poklapanje(n, c.filteri), 0) / ekipa.length;
            const poeni = slaganje * 20 + Math.random() * 2 - (prethodni.includes(n.naziv) ? 2.5 : 0);
            return { ...n, slaganje, poeni };
        })
        .sort((a, b) => b.poeni - a.poeni)
        .slice(0, 3);
}

function prikaziRezultat() {
    top3 = izaberiTop3();
    if (!top3.length) {
        $("#poruka").textContent = "Nema naslova u ovoj kategoriji.";
        return;
    }
    prethodni = top3.map(n => n.naziv);

    const sta = {
        filmovi: "Najbolji filmovi za gledanje", serije: "Najbolje serije za gledanje",
        igrice: "Najbolje igrice za igranje", sve: "Najbolji predlozi iz svih kategorija"
    }[kategorija];
    $("#rezultatOpis").textContent = top3.every(n => n.slaganje === 1)
        ? `${sta} upravo sada`
        : "Nema dovoljno naslova za sve uslove, pa su prikazani i najbliži.";

    const redosled = [1, 0, 2].filter(i => top3[i]);
    $("#podijum").replaceChildren(...redosled.map(i => {
        const n = top3[i];
        const zanrovi = (n.zanrovi || podeliZanrove(n.zanr)).join(", ");
        const kartica = dugme("", "mesto" + (i === 0 ? " pobednik" : i === 2 ? " treci" : ""), () => otvoriDetalje(n));
        kartica.append(
            el("span", "plocica", i === 0 ? "♛ WINNER • 1. MESTO" : `${i + 1}. MESTO`),
            slikaNaslova(n),
            el("strong", "", n.naziv),
            el("span", "ocena-broj", ocenaTekst(n)),
            el("small", "", `${zanrovi} • ${n.godina}`)
        );
        return kartica;
    }));

    $("#sacuvajIzbor").textContent = Auth.sacuvani().includes(top3[0].naziv) ? "✓ SAČUVANO" : "SAČUVAJ IZBOR";
    $("#postavka").hidden = true;
    $("#rezultat").hidden = false;
    window.scrollTo({ top: 0 });
}

$("#generisi").addEventListener("click", prikaziRezultat);
$("#ponovo").addEventListener("click", prikaziRezultat);
$("#nazad").addEventListener("click", () => {
    $("#rezultat").hidden = true;
    $("#postavka").hidden = false;
});
$("#saznajVise").addEventListener("click", () => otvoriDetalje(top3[0]));

// ============================================================
// SAČUVAJ IZBOR I DETALJI
// ============================================================

$("#sacuvajIzbor").addEventListener("click", async () => {
    if (!Auth.sacuvani().includes(top3[0].naziv)) await Auth.prebaciSacuvan(top3[0].naziv);
    $("#sacuvajIzbor").textContent = "✓ SAČUVANO";
});

document.addEventListener("kd:sacuvano", () => {
    if (top3[0] && !Auth.sacuvani().includes(top3[0].naziv)) {
        $("#sacuvajIzbor").textContent = "SAČUVAJ IZBOR";
    }
});

window.kdOtvoriNaslov = naziv => {
    const n = katalog.find(x => x.naziv === naziv);
    if (n) otvoriDetalje(n);
};

function otvoriDetalje(n) {
    const zanrovi = (n.zanrovi || podeliZanrove(n.zanr)).join(", ");
    $("#dNaslov").textContent = `${n.naziv} (${n.godina})`;
    $("#dInfo").textContent = [ocenaTekst(n), zanrovi, n.trajanje, platforme(n).join(", ")]
        .filter(Boolean).join(" • ");
    $("#dOpis").textContent = n.opis;
    $("#dKrediti").textContent = [n.studio && `Studio: ${n.studio}`, n.izdavac && `Izdavač: ${n.izdavac}`]
        .filter(Boolean).join(" • ");

    const yt = String(n.trejler || "").match(/(?:youtu\.be\/|[?&]v=|embed\/|shorts\/)([\w-]{11})/);
    let media;
    if (yt) {
        media = el("iframe");
        media.src = `https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0`;
        media.title = `${n.naziv} trejler`;
        media.allow = "encrypted-media; picture-in-picture";
        media.allowFullscreen = true;
        media.referrerPolicy = "strict-origin-when-cross-origin";
    } else if (urlSlike(n.slika)) {
        media = el("img");
        media.src = urlSlike(n.slika);
        media.alt = n.naziv;
    }
    $("#dMedia").replaceChildren(...(media ? [media] : []));
    $("#dMedia").hidden = !media;
    $("#detaljiModal").showModal();
}

$("#detaljiModal").addEventListener("close", () => $("#dMedia").replaceChildren());

$$("dialog").forEach(d => d.addEventListener("click", e => {
    if (e.target.closest("[data-close]")) d.close();
}));

window.addEventListener("kd:auth-change", () => {
    const ulogovan = Auth.trenutni?.();
    if (!ulogovan) return;

    ja.id = ulogovan.id;
    ja.username = ulogovan.username;
    ja.slika = ulogovan.avatar_url || ulogovan.slika || "";
    ja.preference = ulogovan.preference;

    const osvezeni = clanOdKorisnika(ja);
    ekipa[0].ime = osvezeni.ime;
    ekipa[0].slika = osvezeni.slika;
    if (!ekipa[0].spreman) {
        ekipa[0].filteri = osvezeni.filteri;
    }
    prikaziSve();
});

(async () => {
    if (window.Auth?.spreman) await window.Auth.spreman;
    const ulogovan = Auth.trenutni();
    if (!ulogovan) return;

    ja.id = ulogovan.id;
    ja.username = ulogovan.username;
    ja.slika = ulogovan.avatar_url || ulogovan.slika || "";
    ja.preference = ulogovan.preference;
    ekipa[0] = clanOdKorisnika(ja);

    prikaziSve();
    await ucitajKatalog();
})();
})();
