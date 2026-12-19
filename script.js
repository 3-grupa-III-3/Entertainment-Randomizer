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

document.querySelectorAll(".strelica").forEach(function(dugme) {
    dugme.addEventListener("click", function() {
        kartice.scrollBy({ left: dugme.dataset.smer * kartice.clientWidth, behavior: "smooth" });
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
