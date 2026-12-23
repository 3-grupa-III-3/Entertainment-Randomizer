let poljeZaPretragu = document.getElementById("searchInput");

// Kartice: tabovi, žanr, sortiranje i pretraga
let kartice = document.getElementById("kartice");
let zanr = document.getElementById("zanr");
let sortiranje = document.getElementById("sortiranje");
let kategorija = "filmovi";

// ============================================================
// POMOĆNE FUNKCIJE (ŽANROVI, SLIKE, OCENE, YOUTUBE)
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

function formatZanrove(vrednost, separator = ", ") {
    return podeliZanrove(vrednost).join(separator);
}

function urlSlike(slika) {
    const s = String(slika || "").trim();
    if (!s || s === "#") return "";
    if (/^(https?:\/\/|data:|blob:|\.\/|\/)/i.test(s)) return s;
    return `./img/cover/${s}`;
}

function uYouTubeEmbed(url) {
    if (!url) return "";
    if (url.includes("/embed/")) return url;

    const match = String(url).match(
        /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?.*v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})/
    );

    return match
        ? `https://www.youtube-nocookie.com/embed/${match[1]}?rel=0`
        : "";
}

const steamIkona = `
<svg class="steam-ikona" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="11" fill="#1b2838"/>
    <path fill="#fff" d="M16.55 5.15a4.4 4.4 0 0 0-4.39 4.39v.2l-2.93 4.2a2.9 2.9 0 0 0-1.62-.49l-3.23-1.3v2.55l2.48 1a2.9 2.9 0 1 0 5.43 1.44l4.07-2.9h.19a4.4 4.4 0 0 0 0-8.79Zm0 1.55a2.85 2.85 0 1 1 0 5.7 2.85 2.85 0 0 1 0-5.7ZM9.6 17.8a1.45 1.45 0 0 1-2.72.7l1.25.52a1.17 1.17 0 0 0 .9-2.16l-1.28-.53a1.45 1.45 0 0 1 1.85 1.47Z"/>
</svg>`;

function napraviOcenuHTML(n) {
    const ocenaNum = Number(n.ocena) || 0;

    if (n.kat === "igrice") {
        const tekst = String(n.ocenaTekst || "")
            .replace(/^Steam:\s*/i, "")
            .trim();

        const procenatIzTeksta = tekst.match(/(\d{1,3})\s*%/);

        const procenat = procenatIzTeksta
            ? Number(procenatIzTeksta[1])
            : ocenaNum > 0
                ? Math.round(ocenaNum * 10)
                : null;

        const nazivOcene = tekst
            .replace(/\d{1,3}\s*%/g, "")
            .replace(/[·•()]/g, "")
            .trim();

        const prikaz = nazivOcene || "Steam ocena";

        return `
    <span class="ocena-bedz steam">
        <img
            src="./img/steam.png"
            alt="Steam"
            class="steam-logo"
        >
        <span class="steam-tekst">
            <strong>Steam:</strong>
            ${prikaz}${procenat !== null ? ` (${procenat}%)` : ""}
        </span>
    </span>
`;
    }

    const tekst = n.ocenaTekst || `${ocenaNum.toFixed(1)} / 10`;

    return `<span class="ocena-tekst imdb">${tekst}</span>`;
}

function kratakOpis(n) {
    if (String(n.opisKratak || "").trim()) {
        return String(n.opisKratak).trim();
    }

    const opis = String(n.opis || "").trim();
    const prvaRecenica = opis.match(/^.*?[.!?](?=\s|$)/);

    return prvaRecenica ? prvaRecenica[0] : opis;
}

function napraviKarticuHTML(n, saAlt = false) {
    const src = urlSlike(n.slika);
    const alt = saAlt ? n.naziv : "";

    const bioskopZnacka = n.kat === "filmovi" && n.uBioskopu
        ? `<span class="znacka bioskop">BIOSKOP</span>`
        : "";

    const opisKartica = kratakOpis(n);
    const zanroviPrikaz = formatZanrove(n.zanrovi || n.zanr, " · ");

    const ocenaKartica = n.kat === "igrice"
        ? napraviOcenuHTML(n)
        : `<span class="ocena-tag-kartica imdb">
            ${(Number(n.ocena) || 0).toFixed(1)} ★ IMDb
           </span>`;

    return `<article class="kartica">
        <div class="poster">
            ${src ? `<img src="${src}" alt="${alt}" onerror="this.remove()">` : ""}
        </div>

        <div class="znacke">
            <span class="znacka">${n.kat.toUpperCase()}</span>
            ${bioskopZnacka}
        </div>

        <h3 title="${n.naziv}">${n.naziv}</h3>

        <small>${n.godina}${zanroviPrikaz ? ` · ${zanroviPrikaz}` : ""}</small>

        <p>${opisKartica}</p>

        <div class="ocena">
            ${ocenaKartica}
        </div>
    </article>`;
}

// ============================================================
// PREFERENCE SA PROFILA
// ============================================================

function aktivnePreference() {
    const pref = Auth.trenutni?.()?.preference;
    if (!pref || typeof pref !== "object") return null;

    const dozvoljeneKat = new Set();
    if (pref.filmovi !== false && pref.filmoviUkljuceno !== false) dozvoljeneKat.add("filmovi");
    if (pref.serije !== false && pref.serijeUkljuceno !== false) dozvoljeneKat.add("serije");
    if (pref.igrice !== false && pref.igriceUkljuceno !== false) dozvoljeneKat.add("igrice");

    const zanroviFilm = Object.entries(pref)
        .filter(([k, v]) => v && k.startsWith("zanrFilm:"))
        .map(([k]) => k.split(":")[1]);

    const zanroviIgra = Object.entries(pref)
        .filter(([k, v]) => v && k.startsWith("zanrIgra:"))
        .map(([k]) => k.split(":")[1]);

    return {
        dozvoljeneKat,
        visokaOcena: Boolean(pref.visokaOcena),
        zanroviFilm: new Set(zanroviFilm),
        zanroviIgra: new Set(zanroviIgra)
    };
}

// ============================================================
// PRIKAZ KARTICA
// ============================================================

function prikaziKartice() {
    const tekst = poljeZaPretragu.value.trim().toLowerCase();
    const pref = aktivnePreference();

    let lista = naslovi.filter(function(n) {
        if (tekst) return n.naziv.toLowerCase().includes(tekst);

        if (n.kat !== kategorija) return false;

        const listaZanrova = n.zanrovi || podeliZanrove(n.zanr);
        if (zanr.value && !listaZanrova.includes(zanr.value)) return false;

        if (pref?.visokaOcena && (Number(n.ocena) || 0) < 8) return false;

        return true;
    });

    lista.sort(function(a, b) {
        if (pref && !tekst && !zanr.value) {
            const setA = a.kat === "igrice" ? pref.zanroviIgra : pref.zanroviFilm;
            const setB = b.kat === "igrice" ? pref.zanroviIgra : pref.zanroviFilm;
            const matchA = (a.zanrovi || podeliZanrove(a.zanr)).some(z => setA.has(z)) ? 1 : 0;
            const matchB = (b.zanrovi || podeliZanrove(b.zanr)).some(z => setB.has(z)) ? 1 : 0;
            if (matchA !== matchB) return matchB - matchA;
        }

        if (sortiranje.value === "naziv") {
            return a.naziv.localeCompare(b.naziv, "sr");
        }

        return (Number(b[sortiranje.value]) || 0) - (Number(a[sortiranje.value]) || 0);
    });

    kartice.innerHTML = lista.map(n => napraviKarticuHTML(n, false)).join("") || "<p>Nema rezultata.</p>";
    kartice.scrollLeft = 0;
}

function popuniZanrove() {
    const zanrovi = new Set(
        naslovi
            .filter(n => n.kat === kategorija)
            .flatMap(n => n.zanrovi || podeliZanrove(n.zanr))
    );

    zanr.innerHTML = '<option value="">Žanrovi</option>';

    [...zanrovi]
        .sort((a, b) => a.localeCompare(b, "sr"))
        .forEach(z => zanr.add(new Option(z, z)));
}

// Tabovi kategorija
document.querySelectorAll("[data-kat]").forEach(function(tab) {
    tab.addEventListener("click", function() {
        kategorija = tab.dataset.kat;

        document.querySelectorAll("[data-kat]").forEach(function(t) {
            t.classList.toggle("aktivan", t === tab);
        });

        poljeZaPretragu.value = "";
        popuniZanrove();
        prikaziKartice();
    });
});

zanr.addEventListener("change", function() {
    poljeZaPretragu.value = "";
    prikaziKartice();
});

sortiranje.addEventListener("change", prikaziKartice);
poljeZaPretragu.addEventListener("input", prikaziKartice);

poljeZaPretragu.addEventListener("keydown", function(dogadjaj) {
    if (dogadjaj.key === "Enter") {
        document.getElementById("preporuke")?.scrollIntoView({ behavior: "smooth" });
    }
});

popuniZanrove();

// Pretraga poslata sa profil stranice (?q=...)
const parametri = new URLSearchParams(location.search);
poljeZaPretragu.value = parametri.get("q") || "";
prikaziKartice();

// ============================================================
// KARTICE U DONJIM REDOVIMA
// ============================================================

function napraviKarticuReda(n) {
    return napraviKarticuHTML(n, true);
}

function prikaziRedove() {
    const pref = aktivnePreference();

    const sortirajPoPreferencama = (arr, isGame) => [...arr].sort((a, b) => {
        if (pref) {
            const setA = isGame ? pref.zanroviIgra : pref.zanroviFilm;
            const setB = isGame ? pref.zanroviIgra : pref.zanroviFilm;
            const mA = (a.zanrovi || podeliZanrove(a.zanr)).some(z => setA.has(z)) ? 1 : 0;
            const mB = (b.zanrovi || podeliZanrove(b.zanr)).some(z => setB.has(z)) ? 1 : 0;
            if (mA !== mB) return mB - mA;
        }
        return b.ocena - a.ocena;
    });

    const serije = sortirajPoPreferencama(naslovi.filter(n => n.kat === "serije"), false);
    const igrice = sortirajPoPreferencama(naslovi.filter(n => n.kat === "igrice"), true);
    const najnovije = [...naslovi].sort((a, b) => b.godina - a.godina);

    const redSerije = document.getElementById("redSerije");
    const redIgrice = document.getElementById("redIgrice");
    const redNajnovije = document.getElementById("redNajnovije");

    if (redSerije) redSerije.innerHTML = serije.map(napraviKarticuReda).join("");
    if (redIgrice) redIgrice.innerHTML = igrice.map(napraviKarticuReda).join("");
    if (redNajnovije) redNajnovije.innerHTML = najnovije.map(napraviKarticuReda).join("");
}

prikaziRedove();

window.addEventListener("kd:auth-change", () => {
    prikaziKartice();
    prikaziRedove();
    osveziDugmeSacuvano();
});

// Skok na kategoriju
document.querySelectorAll("[data-skok-kat]").forEach(btn => {
    btn.addEventListener("click", () => {
        const tab = document.querySelector(`[data-kat="${btn.dataset.skokKat}"]`);
        if (tab) tab.click();
        document.getElementById("preporuke")?.scrollIntoView({ behavior: "smooth" });
    });
});

// Sortiranje po najnovijem
document.querySelector("[data-sort-najnovije]")?.addEventListener("click", () => {
    sortiranje.value = "godina";
    prikaziKartice();
    document.getElementById("preporuke")?.scrollIntoView({ behavior: "smooth" });
});

// Strelice za horizontalne redove
document.querySelectorAll(".strelica").forEach(dugme => {
    dugme.addEventListener("click", e => {
        e.preventDefault();
        const targetId = dugme.dataset.target || "kartice";
        const red = document.getElementById(targetId);
        if (!red) return;
        red.scrollBy({
            left: Number(dugme.dataset.smer) * red.clientWidth,
            behavior: "smooth"
        });
    });
});

// ============================================================
// POPUPOVI
// ============================================================

let dijalozi = document.querySelectorAll("dialog");

document.querySelectorAll("[data-open]").forEach(el => {
    el.addEventListener("click", dogadjaj => {
        dogadjaj.preventDefault();
        dijalozi.forEach(d => d.close());
        document.getElementById(el.dataset.open)?.showModal();
    });
});

dijalozi.forEach(d => {
    d.addEventListener("click", dogadjaj => {
        if (dogadjaj.target === d || dogadjaj.target.hasAttribute("data-close")) {
            d.close();
        }
    });

    d.addEventListener("close", () => {
        let forma = d.querySelector("form");
        if (forma) {
            const poljeGreske = forma.querySelector(".greska-forme");
            if (poljeGreske) poljeGreske.textContent = "";
            forma.reset();
            if (forma.lozinka) forma.lozinka.type = "password";
        }
    });
});

document.querySelectorAll(".prikazi").forEach(kvacica => {
    kvacica.addEventListener("change", () => {
        if (kvacica.form?.lozinka) {
            kvacica.form.lozinka.type = kvacica.checked ? "text" : "password";
        }
    });
});

// ============================================================
// RANDOMIZER SAMO ZA PRIJAVLJENE
// ============================================================

let posePrijave = new URLSearchParams(location.search).get("dalje") === "randomizer.html"
    ? "./randomizer.html"
    : "";

document.querySelectorAll('a[href$="randomizer.html"]').forEach(link => {
    link.addEventListener("click", dogadjaj => {
        if (Auth.trenutni?.()) return;
        dogadjaj.preventDefault();
        posePrijave = "./randomizer.html";
        document.getElementById("loginModal")?.showModal();
    });
});

document.querySelector("a.login")?.addEventListener("click", () => posePrijave = "");

// ============================================================
// PRIJAVA I ODJAVA
// ============================================================

document.querySelectorAll("form").forEach(forma => {
    forma.addEventListener("submit", async dogadjaj => {
        dogadjaj.preventDefault();
        if (forma.id !== "loginForma" && forma.id !== "signupForma") return;

        const poljeGreske = forma.querySelector(".greska-forme");
        let greska;
        try {
            greska = forma.id === "loginForma"
                ? await Auth.prijavi(forma.email.value, forma.lozinka.value)
                : await Auth.registruj({
                    username: forma.ime.value,
                    ime: forma.punoIme.value,
                    email: forma.email.value,
                    lozinka: forma.lozinka.value
                });
        } catch (e) {
            console.error(e);
            greska = "Prijava trenutno ne radi u ovom pregledaču.";
        }

        poljeGreske.textContent = greska;
        if (greska) return;
        forma.closest("dialog")?.close();
        window.kdOsveziNavbar?.();
        if (posePrijave) location.href = posePrijave;
    });
});

(async () => {
    if (window.Auth?.spreman) await window.Auth.spreman;
    if (parametri.has("login") && !Auth.trenutni?.()) {
        document.getElementById("loginModal")?.showModal();
    }
    prikaziKartice();
    prikaziRedove();
    osveziDugmeSacuvano();
})();

// ============================================================
// NEWSLETTER
// ============================================================

document.getElementById("newsletterForma")?.addEventListener("submit", e => {
    e.preventDefault();
    document.getElementById("newsletterPoruka").textContent = "Prijavljeni ste na newsletter.";
    e.target.reset();
});

// ============================================================
// RECENZIJE
// ============================================================

const recenzije = [
    { tekst: "Najbolji sajt za preporuke filmova", autor: "Marko R." },
    { tekst: "Sve preporuke za KILL DOSADU!", autor: "Ana K." },
    { tekst: "Brzo nađem igricu kad nemam ideju", autor: "Luka P." }
];
let recenzijaIdx = 0;

function prikaziRecenziju() {
    const el = document.getElementById("zajednicaPrikaz");
    if (!el) return;
    const r = recenzije[recenzijaIdx];
    el.innerHTML = `<p>★★★★★</p><p>"${r.tekst}"</p><small>${r.autor}</small>`;
}

document.getElementById("zajednicaPrev")?.addEventListener("click", () => {
    recenzijaIdx = (recenzijaIdx - 1 + recenzije.length) % recenzije.length;
    prikaziRecenziju();
});

document.getElementById("zajednicaNext")?.addEventListener("click", () => {
    recenzijaIdx = (recenzijaIdx + 1) % recenzije.length;
    prikaziRecenziju();
});

prikaziRecenziju();

// ============================================================
// DETALJNI PRIKAZ
// ============================================================

const detaljiModal = document.getElementById("detaljiModal");
const detaljiMedia = document.getElementById("detaljiMedia");
const detaljiSacuvaj = document.getElementById("detaljiSacuvaj");
let aktuelniDetaljiNaziv = "";

function osveziDugmeSacuvano() {
    if (!aktuelniDetaljiNaziv || !detaljiSacuvaj) return;
    const sacuvano = Auth.sacuvani ? Auth.sacuvani().includes(aktuelniDetaljiNaziv) : false;
    detaljiSacuvaj.classList.toggle("aktivan", sacuvano);
}

function napraviMediaHTML(item) {
    const embed = uYouTubeEmbed(item.trejler);
    if (embed) {
        return `<iframe src="${embed}" title="${item.naziv} trejler" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
    }

    const poster = urlSlike(item.slika);
    if (item.trejler) {
        return `<video src="${item.trejler}" controls autoplay playsinline ${poster ? `poster="${poster}"` : ""}></video>`;
    }

    return poster ? `<img src="${poster}" alt="${item.naziv}" onerror="this.remove()">` : "";
}

function otvoriDetaljniPrikaz(naziv) {
    const item = naslovi.find(n => n.naziv === naziv);
    if (!item || !detaljiModal) return;

    aktuelniDetaljiNaziv = item.naziv;
    detaljiMedia.innerHTML = napraviMediaHTML(item);

    document.getElementById("detaljiNaslov").innerHTML = `${item.naziv} <span>(${item.godina})</span>`;

    const trajanje = item.trajanje || (
        item.kat === "filmovi" ? "2h 15m" :
        item.kat === "serije" ? "45–60m po epizodi" :
        "40–80h gameplay"
    );
    document.getElementById("detaljiTrajanje").textContent = trajanje;
    document.getElementById("detaljiTrajanjeRed").style.display = trajanje ? "" : "none";

    const platformeRaw = item.platforma || (
        item.kat === "igrice" ? "PC | PS5 | Xbox Series X/S" : "Streaming"
    );
    const platforme = item.kat === "filmovi" && item.uBioskopu
        ? `Bioskop • ${platformeRaw}`
        : platformeRaw;
    document.getElementById("detaljiPlatforma").textContent = platforme;

    const listaZanrova = item.zanrovi || podeliZanrove(item.zanr);
    document.getElementById("detaljiZanr").textContent = listaZanrova.join(", ") || item.zanr;

    document.getElementById("detaljiOcena").innerHTML = napraviOcenuHTML(item);
    document.getElementById("detaljiOpis").textContent = item.opis;

    const ocenaNum = Number(item.ocena) || 0;
    const ocenaTagHTML = item.kat === "igrice"
        ? `Steam: ${Math.round(ocenaNum * 10)}% ★`
        : `${ocenaNum.toFixed(1)} ★ IMDb`;

    const zanrTagovi = listaZanrova.length ? listaZanrova : [item.zanr].filter(Boolean);
    const tagovi = [
        ...zanrTagovi,
        item.preporuka ? "Preporučeno" : (item.kat === "igrice" ? "Action / RPG" : "Katalog"),
        ocenaTagHTML
    ];

    document.getElementById("detaljiTagovi").innerHTML = tagovi
        .map((t, i) => `<span class="detalji-tag ${i === tagovi.length - 1 ? "ocena-tag" : ""}">${t}</span>`)
        .join("");

    const krediti = [];
    if (item.studio) krediti.push(`Studio: ${item.studio}`);
    if (item.izdavac) krediti.push(`Izdavač: ${item.izdavac}`);
    document.getElementById("detaljiKrediti").innerHTML = krediti.join("<br>");

    osveziDugmeSacuvano();
    detaljiModal.showModal();
}

detaljiSacuvaj?.addEventListener("click", async () => {
    if (!aktuelniDetaljiNaziv) return;
    if (!Auth.trenutni?.()) {
        document.getElementById("loginModal")?.showModal();
        return;
    }

    detaljiSacuvaj.disabled = true;
    try {
        const ok = await Auth.prebaciSacuvan(aktuelniDetaljiNaziv);
        if (!ok) return;
        osveziDugmeSacuvano();
        document.dispatchEvent(new Event("kd:sacuvano"));
    } finally {
        detaljiSacuvaj.disabled = false;
    }
});

document.addEventListener("kd:sacuvano", osveziDugmeSacuvano);

document.addEventListener("click", e => {
    const kartica = e.target.closest(".kartica");
    if (!kartica) return;
    const naziv = kartica.querySelector("h3")?.textContent?.trim();
    if (naziv) otvoriDetaljniPrikaz(naziv);
});

detaljiModal?.addEventListener("close", () => {
    detaljiMedia.innerHTML = "";
    aktuelniDetaljiNaziv = "";
});

// ============================================================
// GOOGLE SHEETS — DINAMIČKO UČITAVANJE PODATAKA
// ============================================================

function pretvoriUBroj(vrednost) {
    if (typeof vrednost === "number") return Number.isFinite(vrednost) ? vrednost : 0;
    const broj = Number(String(vrednost ?? "").trim().replace(",", "."));
    return Number.isFinite(broj) ? broj : 0;
}

function normalizujNaslov(item) {
    const kat = String(item.kat || "").trim().toLowerCase();
    const naziv = String(item.naziv || "").trim();
    if (!naziv || !["filmovi", "serije", "igrice"].includes(kat)) return null;

    const zanrovi = podeliZanrove(item.zanr);

    return {
        kat,
        naziv,
        godina: pretvoriUBroj(item.godina),
        zanr: zanrovi.join(", ") || String(item.zanr || "").trim(),
        zanrovi,
        ocena: pretvoriUBroj(item.ocena),
        ocenaTekst: String(item.ocenaTekst || "").trim(),
        slika: String(item.slika || "").trim(),
        trajanje: String(item.trajanje || "").trim(),
        platforma: String(item.platforma || "").trim(),
        trejler: String(item.trejler || "").trim(),
        opis: String(item.opis || "").trim(),
        opisKratak: String(item.opisKratak || "").trim(),
        studio: String(item.studio || "").trim(),
        izdavac: String(item.izdavac || "").trim(),
        uBioskopu: String(item.uBioskopu || "").toUpperCase() === "DA",
        preporuka: String(item.preporuka || "").toUpperCase() === "DA"
    };
}

async function ucitajNasloveIzGoogleSheets() {
    if (typeof APPS_SCRIPT_URL === "undefined" || !APPS_SCRIPT_URL.trim()) {
        console.error("Google Sheets URL nije definisan u podaci.js");
        return;
    }

    const kontroler = new AbortController();
    const timeout = window.setTimeout(() => kontroler.abort(), 15000);

    try {
        const separator = APPS_SCRIPT_URL.includes("?") ? "&" : "?";
        const odgovor = await fetch(`${APPS_SCRIPT_URL}${separator}t=${Date.now()}`, {
            method: "GET",
            cache: "no-store",
            signal: kontroler.signal
        });

        if (!odgovor.ok) throw new Error(`HTTP greška: ${odgovor.status}`);
        const podaci = await odgovor.json();
        if (podaci.error) throw new Error(podaci.error);
        if (!podaci || !Array.isArray(podaci.items)) {
            throw new Error("Google Apps Script nije vratio ispravnu listu naslova.");
        }

        const ucitaniNaslovi = podaci.items.map(normalizujNaslov).filter(Boolean);
        if (podaci.items.length > 0 && ucitaniNaslovi.length === 0) {
            throw new Error("API je vratio podatke, ali nijedan naslov nije ispravan.");
        }

        naslovi = ucitaniNaslovi;
        console.info(`USPEŠNO! Učitano ${naslovi.length} naslova iz Google Sheets-a.`);
    } catch (greska) {
        console.error("Google Sheets nije dostupan. Koristim rezervne podatke:", greska);
    } finally {
        window.clearTimeout(timeout);
    }

    popuniZanrove();
    prikaziKartice();
    prikaziRedove();

    const trazeni = parametri.get("naslov");
    if (trazeni) otvoriDetaljniPrikaz(trazeni);
}

window.kdOtvoriNaslov = otvoriDetaljniPrikaz;
ucitajNasloveIzGoogleSheets();

// FEEDBACK DEO
document.addEventListener("DOMContentLoaded", function () {
    var forma = document.getElementById("anketaForma");
    var poruka = document.getElementById("anketaPoruka");
    var resetBtn = document.getElementById("resetAnketa");
    var preporukaInput = document.getElementById("preporukaVrednost");
    var preporukaDugmad = document.querySelectorAll(".fb-izbor");
    var kvalitetRange = document.getElementById("kvalitetRange");
    var kvalitetTekst = document.getElementById("kvalitetTekst");
    var cipovi = document.querySelectorAll(".fb-cip");
    var grupeZvezdica = document.querySelectorAll(".fb-ocena-red .zvezdice");
    var brojeviSkale = document.querySelectorAll(".fb-brojevi span");

    function postaviZvezdice(grupa, vrednost) {
        var ocena = Math.max(1, Math.min(5, parseInt(vrednost, 10) || 1));
        grupa.dataset.vrednost = ocena;
        var dugmad = grupa.querySelectorAll("button");
        dugmad.forEach(function (btn, idx) {
            btn.classList.toggle("aktivna", idx < ocena);
        });
    }

    function inicijalizujZvezdice(grupa) {
        if (!grupa) return;
        grupa.innerHTML = "";
        var pocetna = parseInt(grupa.dataset.vrednost, 10) || 4;

        for (var i = 1; i <= 5; i++) {
            (function (ocena) {
                var btn = document.createElement("button");
                btn.type = "button";
                btn.textContent = "★";
                btn.setAttribute("aria-label", ocena + " od 5");
                btn.addEventListener("click", function () {
                    postaviZvezdice(grupa, ocena);
                });
                grupa.appendChild(btn);
            })(i);
        }
        postaviZvezdice(grupa, pocetna);
    }

    grupeZvezdica.forEach(inicijalizujZvezdice);

    preporukaDugmad.forEach(function (dugme) {
        dugme.addEventListener("click", function () {
            preporukaDugmad.forEach(function (d) {
                d.classList.remove("aktivan");
            });
            dugme.classList.add("aktivan");
            if (preporukaInput) {
                preporukaInput.value = dugme.dataset.preporuka || "";
            }
        });
    });

    cipovi.forEach(function (cip) {
        cip.addEventListener("click", function () {
            var bioAktivan = cip.classList.contains("aktivan");
            var cistTekst = cip.textContent.replace(/^✓\s*/u, "").trim();

            if (bioAktivan) {
                cip.classList.remove("aktivan");
                cip.textContent = cistTekst;
            } else {
                cip.classList.add("aktivan");
                cip.textContent = "✓ " + cistTekst;
            }
        });
    });

    function osveziSkalu() {
        if (!kvalitetRange) return;
        var val = parseInt(kvalitetRange.value, 10);
        var min = parseInt(kvalitetRange.min, 10) || 1;
        var max = parseInt(kvalitetRange.max, 10) || 10;
        var procenat = ((val - min) / (max - min)) * 100;

        kvalitetRange.style.setProperty("--procenat", procenat + "%");
        if (kvalitetTekst) {
            kvalitetTekst.textContent = val + "/10";
        }
        brojeviSkale.forEach(function (span, index) {
            span.classList.toggle("aktivan", index + 1 === val);
        });
    }

    if (kvalitetRange) {
        kvalitetRange.addEventListener("input", osveziSkalu);
        kvalitetRange.addEventListener("change", osveziSkalu);
        osveziSkalu();
    }

    if (resetBtn && forma) {
        forma.addEventListener("reset", function () {
            setTimeout(function () {
                if (kvalitetRange) {
                    kvalitetRange.value = "9";
                    osveziSkalu();
                }

                preporukaDugmad.forEach(function (d) {
                    d.classList.toggle("aktivan", d.dataset.preporuka === "da");
                });
                if (preporukaInput) preporukaInput.value = "da";

                var pocetneOcene = {
                    dizajn: 5,
                    brzina: 4,
                    preciznost: 5,
                    personalizacija: 4,
                    lista: 4,
                    mobilna: 4
                };
                grupeZvezdica.forEach(function (grupa) {
                    var red = grupa.closest(".fb-ocena-red");
                    var kljuc = red ? red.dataset.kriterijum : "";
                    inicijalizujZvezdice(grupa);
                    postaviZvezdice(grupa, pocetneOcene[kljuc] || 4);
                });

                cipovi.forEach(function (cip, idx) {
                    var cistTekst = cip.textContent.replace(/^✓\s*/u, "").trim();
                    if (idx < 3) {
                        cip.classList.add("aktivan");
                        cip.textContent = "✓ " + cistTekst;
                    } else {
                        cip.classList.remove("aktivan");
                        cip.textContent = cistTekst;
                    }
                });

                if (poruka) {
                    poruka.textContent = "";
                    poruka.classList.remove("greska");
                }
            }, 0);
        });
    }

    var komentarZvezdice = document.getElementById("komentarZvezdice");
    if (komentarZvezdice) {
        inicijalizujZvezdice(komentarZvezdice);
    }
});
