// ============================================================
// NAVBAR DESNO (isti na svim stranicama)
// Korisnički meni, bookmark i sačuvani naslovi
// Treba: podaci.js i auth.js pre ovog fajla
// ============================================================

(() => {
const mesto = document.getElementById("navDesno");
if (!mesto) return;

mesto.innerHTML = `
    <details class="korisnik-meni" data-user>
        <summary><span class="avatar-mini" data-moj-avatar></span> <span id="navIme"></span> <span aria-hidden="true">⌄</span></summary>
        <div class="korisnik-padajuci">
            <a href="./profil.html">Moj profil</a>
            <a href="./index.html" id="odjava">Odjavi se</a>
        </div>
    </details>
    <button type="button" class="nav-bookmark" data-user aria-label="Sačuvani naslovi" title="Sačuvani naslovi">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg>
    </button>
    <a href="./index.html?login=1" class="login" data-guest>Log in</a>`;

if (document.getElementById("loginForma")) mesto.querySelector(".login").dataset.open = "loginModal";

const prozor = document.createElement("dialog");
prozor.className = "sacuvani-prozor";
prozor.setAttribute("aria-labelledby", "sacuvaniNaslov");
prozor.innerHTML = `
    <div class="sacuvani-vrh">
        <h2 id="sacuvaniNaslov">Sačuvani naslovi</h2>
        <button type="button" class="sacuvani-zatvori" data-close aria-label="Zatvori">&times;</button>
    </div>
    <div class="sacuvani-filter" role="group" aria-label="Kategorija">
        <button type="button" data-skat="sve">Sve</button>
        <button type="button" data-skat="filmovi">Filmovi</button>
        <button type="button" data-skat="serije">Serije</button>
        <button type="button" data-skat="igrice">Igrice</button>
    </div>
    <ul class="sacuvani-lista"></ul>`;
document.body.append(prozor);

const lista = prozor.querySelector(".sacuvani-lista");
const nazivKategorije = { filmovi: "Film", serije: "Serija", igrice: "Igrica" };
let filter = "sve";

const katalog = new Map();
let ucitavanje = null;

function dodajUKatalog(naslovi) {
    (naslovi || []).forEach(n => {
        const naziv = String(n.naziv || "").trim();
        const kat = String(n.kat || "").trim().toLowerCase();
        if (naziv && nazivKategorije[kat]) katalog.set(naziv, kat);
    });
}
if (typeof rezervniNaslovi !== "undefined") dodajUKatalog(rezervniNaslovi);

function ucitajKatalog() {
    if (typeof APPS_SCRIPT_URL === "undefined" || !APPS_SCRIPT_URL) return;
    ucitavanje ||= fetch(`${APPS_SCRIPT_URL}?t=${Date.now()}`,
            { cache: "no-store", signal: AbortSignal.timeout(15000) })
        .then(o => o.json())
        .then(p => { dodajUKatalog(p.items); prikaziListu(); })
        .catch(greska => {
            ucitavanje = null;
            console.warn("Google Sheets nije dostupan:", greska);
        });
}

function dugme(tekst, klasa, akcija) {
    const d = document.createElement("button");
    d.type = "button";
    d.className = klasa;
    d.textContent = tekst;
    d.addEventListener("click", akcija);
    return d;
}

function otvoriNaslov(naziv) {
    prozor.close();
    if (window.kdOtvoriNaslov) window.kdOtvoriNaslov(naziv);
    else location.href = `./index.html?naslov=${encodeURIComponent(naziv)}`;
}

function prikaziListu() {
    prozor.querySelectorAll("[data-skat]").forEach(b =>
        b.setAttribute("aria-pressed", String(b.dataset.skat === filter)));

    const stavke = (Auth.sacuvani ? Auth.sacuvani() : [])
        .filter(naziv => filter === "sve" || katalog.get(naziv) === filter)
        .map(naziv => {
            const li = document.createElement("li");
            const ime = dugme(naziv, "sacuvani-ime", () => otvoriNaslov(naziv));
            const vrsta = document.createElement("small");
            vrsta.textContent = nazivKategorije[katalog.get(naziv)] || "";
            ime.append(vrsta);
            li.append(ime, dugme("Ukloni", "sacuvani-ukloni", async () => {
                await Auth.prebaciSacuvan(naziv);
                prikaziListu();
                document.dispatchEvent(new Event("kd:sacuvano"));
            }));
            return li;
        });

    if (!stavke.length) {
        const prazno = document.createElement("li");
        prazno.className = "sacuvani-prazno";
        prazno.textContent = filter === "sve"
            ? "Još ništa nije sačuvano."
            : "Nema sačuvanih naslova u ovoj kategoriji.";
        stavke.push(prazno);
    }
    lista.replaceChildren(...stavke);
}

mesto.querySelector(".nav-bookmark").addEventListener("click", () => {
    filter = "sve";
    prikaziListu();
    prozor.showModal();
    ucitajKatalog();
});

prozor.addEventListener("click", e => {
    if (e.target === prozor || e.target.closest("[data-close]")) return prozor.close();
    const izbor = e.target.closest("[data-skat]");
    if (izbor) {
        filter = izbor.dataset.skat;
        prikaziListu();
    }
});

const meni = mesto.querySelector(".korisnik-meni");

function osvezi() {
    const ja = Auth.trenutni ? Auth.trenutni() : null;
    document.body.classList.toggle("ulogovan", !!ja);
    meni.open = false;
    if (!ja) return prozor.close();

    const slikaUrl = ja.avatar_url || ja.slika || "";
    mesto.querySelector("#navIme").textContent = ja.username || "Korisnik";
    const avatar = mesto.querySelector("[data-moj-avatar]");
    avatar.style.backgroundImage = slikaUrl ? `url("${slikaUrl}")` : "";
    avatar.textContent = slikaUrl ? "" : (ja.username || "?").charAt(0).toUpperCase();
}

mesto.querySelector("#odjava").addEventListener("click", async (e) => {
    e.preventDefault();
    await Auth.odjavi();
    location.href = "./index.html";
});

document.addEventListener("click", e => {
    if (!meni.contains(e.target)) meni.open = false;
});
document.addEventListener("keydown", e => {
    if (e.key === "Escape") meni.open = false;
});

window.addEventListener("kd:auth-change", osvezi);
window.addEventListener("storage", () => Auth.osvezi?.());

window.kdOsveziNavbar = osvezi;
osvezi();
Auth.spreman?.then(osvezi);
})();
