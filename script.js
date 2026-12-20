let poljeZaPretragu = document.getElementById("searchInput");

// kartice: tabovi, zanr, sortiranje i pretraga
let kartice = document.getElementById("kartice");
let zanr = document.getElementById("zanr");
let sortiranje = document.getElementById("sortiranje");
let kategorija = "filmovi";

function prikaziKartice() {
    let tekst = poljeZaPretragu.value.trim().toLowerCase();

    // kad se trazi, pretrazuju se sve kategorije
    let lista = naslovi.filter(function(n) {
        if (tekst) return n.naziv.toLowerCase().includes(tekst);
        return n.kat === kategorija && (!zanr.value || n.zanr === zanr.value);
    });

    lista.sort(function(a, b) {
        if (sortiranje.value === "naziv") return a.naziv.localeCompare(b.naziv);
        return b[sortiranje.value] - a[sortiranje.value];
    });

    kartice.innerHTML = lista.map(function(n) {
        let zvezdice = "★".repeat(Math.round(n.ocena / 2));
        return `<article class="kartica">
            <div class="poster"><img src="./img/posters/${n.slika}" alt="" onerror="this.remove()"></div>
            <span class="znacka">${n.kat.toUpperCase()}</span>
            <h3 title="${n.naziv}">${n.naziv}</h3>
            <small>${n.godina} · ${n.zanr}</small>
            <p>${n.opis}</p>
            <div class="ocena"><span>${zvezdice}</span> ${n.ocena.toFixed(1)}</div>
        </article>`;
    }).join("") || "<p>Nema rezultata.</p>";

    kartice.scrollLeft = 0;
}

function popuniZanrove() {
    let zanrovi = new Set(naslovi.filter(function(n) { return n.kat === kategorija; }).map(function(n) { return n.zanr; }));
    zanr.innerHTML = '<option value="">Žanrovi</option>';
    zanrovi.forEach(function(z) { zanr.add(new Option(z, z)); });
}

document.querySelectorAll("[data-kat]").forEach(function(tab) {
    tab.addEventListener("click", function() {
        kategorija = tab.dataset.kat;
        document.querySelectorAll("[data-kat]").forEach(function(t) { t.classList.toggle("aktivan", t === tab); });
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
    if (dogadjaj.key === "Enter") document.getElementById("preporuke").scrollIntoView({ behavior: "smooth" });
});

popuniZanrove();
prikaziKartice();

function napraviKarticuReda(n) {
    const zvezdice = "★".repeat(Math.round(n.ocena / 2));
    return `<article class="kartica">
        <div class="poster"><img src="./img/posters/${n.slika}" alt="${n.naziv}" onerror="this.remove()"></div>
        <span class="znacka">${n.kat.toUpperCase()}</span>
        <h3 title="${n.naziv}">${n.naziv}</h3>
        <small>${n.godina} · ${n.zanr}</small>
        <p>${n.opis}</p>
        <div class="ocena"><span>${zvezdice}</span> ${n.ocena.toFixed(1)}</div>
    </article>`;
}

function prikaziRedove() {
    const serije = naslovi.filter((n) => n.kat === "serije").sort((a, b) => b.ocena - a.ocena);
    const igrice = naslovi.filter((n) => n.kat === "igrice").sort((a, b) => b.ocena - a.ocena);
    const najnovije = [...naslovi].sort((a, b) => b.godina - a.godina);

    document.getElementById("redSerije").innerHTML = serije.map(napraviKarticuReda).join("");
    document.getElementById("redIgrice").innerHTML = igrice.map(napraviKarticuReda).join("");
    document.getElementById("redNajnovije").innerHTML = najnovije.map(napraviKarticuReda).join("");
}

document.querySelectorAll("[data-skok-kat]").forEach((btn) => {
    btn.addEventListener("click", () => {
        const tab = document.querySelector(`[data-kat="${btn.dataset.skokKat}"]`);
        if (tab) tab.click();
        document.getElementById("preporuke").scrollIntoView({ behavior: "smooth" });
    });
});

document.querySelector("[data-sort-najnovije]")?.addEventListener("click", () => {
    sortiranje.value = "godina";
    prikaziKartice();
    document.getElementById("preporuke").scrollIntoView({ behavior: "smooth" });
});

document.querySelectorAll(".strelica").forEach((dugme) => {
    dugme.addEventListener("click", (e) => {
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

prikaziRedove();

// popupovi
let dijalozi = document.querySelectorAll("dialog");

document.querySelectorAll("[data-open]").forEach(function(el) {
    el.addEventListener("click", function(dogadjaj) {
        dogadjaj.preventDefault();
        dijalozi.forEach(function(d) { d.close(); });
        document.getElementById(el.dataset.open).showModal();
    });
});

// zatvaranje: X, klik na pozadinu ili Esc; kad se zatvori, forma se cisti
dijalozi.forEach(function(d) {
    d.addEventListener("click", function(dogadjaj) {
        if (dogadjaj.target === d || dogadjaj.target.hasAttribute("data-close")) d.close();
    });
    d.addEventListener("close", function() {
        let forma = d.querySelector("form");
        forma.reset();
        forma.lozinka.type = "password";
    });
});

// prikazi/sakrij lozinku
document.querySelectorAll(".prikazi").forEach(function(kvacica) {
    kvacica.addEventListener("change", function() {
        kvacica.form.lozinka.type = kvacica.checked ? "text" : "password";
    });
});

// ulogovan/neulogovan (za sad samo preko localStorage)
function osveziNavigaciju() {
    document.body.classList.toggle("ulogovan", localStorage.getItem("ulogovan") === "1");
}
osveziNavigaciju();

document.querySelectorAll("form").forEach(function(forma) {
    forma.addEventListener("submit", function(dogadjaj) {
        dogadjaj.preventDefault();
        localStorage.setItem("ulogovan", "1");
        forma.closest("dialog").close();
        osveziNavigaciju();
    });
});

// odjava
document.querySelector("[data-logout]").addEventListener("click", function(dogadjaj) {
    dogadjaj.preventDefault();
    localStorage.removeItem("ulogovan");
    osveziNavigaciju();
});



document.getElementById("newsletterForma")?.addEventListener("submit", (e) => {
    e.preventDefault();
    document.getElementById("newsletterPoruka").textContent = "Prijavljeni ste na newsletter.";
    e.target.reset();
});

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

const detaljiModal = document.getElementById("detaljiModal");
const detaljiMedia = document.getElementById("detaljiMedia");
const detaljiSacuvaj = document.getElementById("detaljiSacuvaj");
let aktuelniDetaljiNaziv = "";

function ucitajSacuvane() {
    try { return JSON.parse(localStorage.getItem("sacuvaniNaslovi") || "[]"); }
    catch { return []; }
}

function sacuvajListu(lista) {
    localStorage.setItem("sacuvaniNaslovi", JSON.stringify(lista));
}

function napraviMediaHTML(item) {
    if (item.trejler && item.trejler.includes("youtube.com/embed")) {
        return `<iframe src="${item.trejler}" allowfullscreen allow="autoplay; encrypted-media"></iframe>`;
    }
    if (item.trejler) {
        return `<video src="${item.trejler}" controls autoplay playsinline poster="./img/posters/${item.slika}"></video>`;
    }
    return `<img src="./img/posters/${item.slika}" alt="${item.naziv}" onerror="this.remove()">`;
}

function otvoriDetaljniPrikaz(naziv) {
    const item = naslovi.find((n) => n.naziv === naziv);
    if (!item || !detaljiModal) return;

    aktuelniDetaljiNaziv = item.naziv;
    detaljiMedia.innerHTML = napraviMediaHTML(item);

    document.getElementById("detaljiNaslov").innerHTML = `${item.naziv} <span>(${item.godina})</span>`;

    const trajanje = item.trajanje || (item.kat === "filmovi" ? "2h 15m" : item.kat === "serije" ? "45–60m po epizodi" : "40–80h gameplay");
    document.getElementById("detaljiTrajanje").textContent = trajanje;
    document.getElementById("detaljiTrajanjeRed").style.display = trajanje ? "" : "none";

    const platforme = item.platforma || (item.kat === "igrice" ? "PC | PS5 | Xbox Series X/S" : "Streaming / Bioskop");
    document.getElementById("detaljiPlatforma").textContent = platforme;

    document.getElementById("detaljiZanr").textContent = item.zanr;
    document.getElementById("detaljiOcena").textContent = `${item.ocena.toFixed(1)} / 10`;
    document.getElementById("detaljiOpis").textContent = item.opis;

    const tagovi = [item.zanr, item.kat === "igrice" ? "Action / RPG" : "Preporučeno", `Ocena: ${item.ocena.toFixed(1)} ★`];
    document.getElementById("detaljiTagovi").innerHTML = tagovi
        .map((t, i) => `<span class="detalji-tag ${i === tagovi.length - 1 ? "ocena-tag" : ""}">${t}</span>`)
        .join("");

    const krediti = [];
    if (item.studio) krediti.push(`Razvojni tim / Studio: ${item.studio}`);
    if (item.izdavac) krediti.push(`Izdavač: ${item.izdavac}`);
    document.getElementById("detaljiKrediti").innerHTML = krediti.join("<br>");

    const sacuvano = ucitajSacuvane().includes(item.naziv);
    detaljiSacuvaj?.classList.toggle("aktivan", sacuvano);

    detaljiModal.showModal();
}

detaljiSacuvaj?.addEventListener("click", () => {
    if (!aktuelniDetaljiNaziv) return;
    const lista = ucitajSacuvane();
    const idx = lista.indexOf(aktuelniDetaljiNaziv);
    if (idx >= 0) lista.splice(idx, 1);
    else lista.push(aktuelniDetaljiNaziv);
    sacuvajListu(lista);
    detaljiSacuvaj.classList.toggle("aktivan", lista.includes(aktuelniDetaljiNaziv));
});

document.addEventListener("click", (e) => {
    const kartica = e.target.closest(".kartica");
    if (!kartica) return;
    const naziv = kartica.querySelector("h3")?.textContent?.trim();
    if (naziv) otvoriDetaljniPrikaz(naziv);
});

detaljiModal?.addEventListener("close", () => {
    detaljiMedia.innerHTML = "";
    aktuelniDetaljiNaziv = "";
});

function uYouTubeEmbed(url) {
    if (!url) return "";
    if (url.includes("/embed/")) return url;
    const match = url.match(/(?:v=|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    return match ? `https://www.youtube-nocookie.com/embed/${match[1]}?rel=0` : "";
}

function napraviMediaHTML(item) {
    const embed = uYouTubeEmbed(item.trejler);
    if (embed) {
        return `<iframe src="${embed}" title="${item.naziv} trejler" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>`;
    }
    return `<img src="./img/posters/${item.slika}" alt="${item.naziv}" onerror="this.remove()">`;
}
