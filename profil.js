(() => {
// ============================================================
// POMOĆNE FUNKCIJE
// ============================================================

const $ = s => document.querySelector(s);
const $$ = s => document.querySelectorAll(s);

// Pravi element; tekst ide kroz textContent (bez HTML injekcije)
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

// Bez prijave nema profila
if (!Auth.trenutni()) {
    location.replace("./index.html?login=1");
    return;
}

const mojId = Auth.trenutni().id;
const korisnik = (db, id) => db.korisnici.find(k => k.id === id);
const par = (a, b) => [a, b].sort().join("|");
const prijateljiSu = (db, a, b) => db.prijateljstva.some(p => p.join("|") === par(a, b));
const blokiran = (db, a, b) =>
    korisnik(db, a).blokirani.includes(b) || korisnik(db, b).blokirani.includes(a);

// Izmena mog naloga
const izmeniMene = f => Baza.izmeni(db => f(korisnik(db, mojId), db));

function status(k) {
    const min = Math.floor((Date.now() - k.vidjen) / 60000);
    if (min < 2) return "Na mreži";
    if (min < 60) return `Aktivan pre ${min} min`;
    if (min < 1440) return `Aktivan pre ${Math.floor(min / 60)} h`;
    return `Aktivan pre ${Math.floor(min / 1440)} d`;
}

function postaviAvatar(element, k) {
    element.style.backgroundImage = k.slika ? `url("${k.slika}")` : "";
    element.textContent = k.slika ? "" : k.username.charAt(0).toUpperCase();
}

// Smanjuje sliku da stane u memoriju pregledača
function smanjiSliku(fajl, najvise) {
    return new Promise((uspeh, greska) => {
        const url = URL.createObjectURL(fajl);
        const slika = new Image();
        slika.onload = () => {
            const odnos = Math.min(1, najvise / Math.max(slika.width, slika.height));
            const platno = el("canvas");
            platno.width = Math.round(slika.width * odnos);
            platno.height = Math.round(slika.height * odnos);
            platno.getContext("2d").drawImage(slika, 0, 0, platno.width, platno.height);
            URL.revokeObjectURL(url);
            uspeh(platno.toDataURL("image/jpeg", 0.85));
        };
        slika.onerror = () => {
            URL.revokeObjectURL(url);
            greska(new Error("Fajl nije ispravna slika."));
        };
        slika.src = url;
    });
}

// ============================================================
// PROFIL I NALOG
// ============================================================

function prikaziProfil() {
    const ja = Auth.trenutni();
    $("#username").textContent = ja.username;
    $("#navIme").textContent = ja.username;
    $("#email").textContent = ja.email;
    $$("[data-moj-avatar]").forEach(a => postaviAvatar(a, ja));
}

$("#nalogForma").ime.value = Auth.trenutni().ime;

$("#izmeniUsername").addEventListener("click", () => {
    const novo = prompt("Novo korisničko ime (najmanje 3 karaktera):", Auth.trenutni().username)?.trim();
    if (!novo) return;
    if (novo.length < 3) return alert("Korisničko ime mora imati najmanje 3 karaktera.");

    let zauzeto = false;
    izmeniMene((ja, db) => {
        zauzeto = db.korisnici.some(k => k.id !== mojId && k.username.toLowerCase() === novo.toLowerCase());
        if (!zauzeto) ja.username = novo;
    });
    if (zauzeto) return alert("Korisničko ime je zauzeto.");
    prikaziProfil();
});

$("#slikaProfila").addEventListener("change", async e => {
    const fajl = e.target.files[0];
    e.target.value = "";
    if (!fajl) return;
    try {
        const slika = await smanjiSliku(fajl, 256);
        izmeniMene(ja => ja.slika = slika);
        prikaziProfil();
    } catch (greska) {
        alert(greska.message);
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
    let hash = null;

    if (!ime) return javi("Unesite ime i prezime.", true);
    if (nova || f.potvrda.value) {
        const ja = Auth.trenutni();
        if (nova.length < 8) return javi("Lozinka mora imati najmanje 8 karaktera.", true);
        if (nova !== f.potvrda.value) return javi("Lozinke se ne poklapaju.", true);
        if (await Auth.hesiraj(f.stara.value, ja.so) !== ja.hash) return javi("Trenutna lozinka nije tačna.", true);
        hash = await Auth.hesiraj(nova, ja.so);
    }

    const sacuvano = izmeniMene(ja => {
        ja.ime = ime;
        if (hash) ja.hash = hash;
    });
    if (!sacuvano) return;
    f.stara.value = f.lozinka.value = f.potvrda.value = "";
    javi("Izmene su sačuvane.", false);
});

// ============================================================
// PREFERENCE I ŽANROVI
// ============================================================

const zanroviFilm = ["Akcija", "Avantura", "Animacija", "Biografski", "Drama", "Dokumentarni",
    "Fantazija", "Horor", "Istorijski", "Komedija", "Krimi", "Misterija", "Mjuzikl",
    "Naučna fantastika", "Porodični", "Ratni", "Romantika", "Sportski", "Triler", "Vestern"];

const zanroviIgre = ["Akcija", "Avantura", "RPG", "Strategija", "Simulacija", "Sport", "Trke",
    "Pucačina", "Horor", "Platformer", "Borilačke", "Logičke", "Otvoreni svet",
    "Preživljavanje", "Roguelike", "MMO", "Indie"];

function napraviZanrove(id, ime, lista) {
    lista.forEach(z => {
        const oznaka = el("label");
        const kvacica = el("input");
        kvacica.type = "checkbox";
        kvacica.name = ime;
        kvacica.value = z;
        oznaka.append(kvacica, el("span", "", z));
        $(id).append(oznaka);
    });
}

napraviZanrove("#zanroviFilm", "zanrFilm", zanroviFilm);
napraviZanrove("#zanroviIgre", "zanrIgra", zanroviIgre);

const prefForma = $("#prefForma");
const kljucPolja = p => p.name + (p.value !== "on" ? ":" + p.value : "");

const sacuvanePref = Auth.trenutni().preference;
if (sacuvanePref) {
    [...prefForma.elements].forEach(p => p.checked = !!sacuvanePref[kljucPolja(p)]);
}

function sacuvajPref() {
    const pref = Object.fromEntries([...prefForma.elements].map(p => [kljucPolja(p), p.checked]));
    izmeniMene(ja => ja.preference = pref);
}

prefForma.addEventListener("change", sacuvajPref);
$("#resetuj").addEventListener("click", () => {
    prefForma.reset();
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

let tab = "predlozeni";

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

// Poruke u razgovoru koje ja vidim (bez obrisanih)
function mojePoruke(db, id) {
    const od = korisnik(db, mojId).obrisano[id] || 0;
    return (db.poruke[par(mojId, id)] || []).filter(p => p.t > od);
}

function prikaziPrijatelje() {
    const db = Baza.ucitaj();
    const ja = korisnik(db, mojId);
    const trazi = $("#traziPrijatelje").value.trim().toLowerCase();
    const svi = db.korisnici.filter(k => k.id !== mojId && prijateljiSu(db, mojId, k.id));
    const lista = svi.filter(k => k.username.toLowerCase().includes(trazi));

    $("#listaPrijatelja").replaceChildren(...lista.map(k => {
        const li = red(k, status(k));
        const novih = mojePoruke(db, k.id)
            .filter(p => p.od === k.id && p.t > (ja.procitano[k.id] || 0)).length;
        if (novih && !ja.utisani.includes(k.id)) li.append(el("span", "neprocitano", novih));
        li.append(dugme("CHAT", "crveno", () => otvoriChat(k.id)));
        return li;
    }));

    if (!lista.length) {
        $("#listaPrijatelja").append(el("li", "",
            svi.length ? "Nema rezultata." : "Još nemate prijatelje. Dodajte ih preko dugmeta iznad."));
    }
}

function posaljiZahtev(id) {
    Baza.izmeni(db => {
        const postoji = db.zahtevi.some(z => par(z.od, z.za) === par(mojId, id));
        if (!postoji && !prijateljiSu(db, mojId, id) && !blokiran(db, mojId, id)) {
            db.zahtevi.push({ od: mojId, za: id, t: Date.now() });
        }
    });
    osveziSve();
}

function ukloniZahtev(od, za, prihvacen) {
    Baza.izmeni(db => {
        const i = db.zahtevi.findIndex(z => z.od === od && z.za === za);
        if (i < 0) return;
        db.zahtevi.splice(i, 1);
        if (prihvacen) db.prijateljstva.push([od, za].sort());
    });
    osveziSve();
}

function prikaziZahteve() {
    const db = Baza.ucitaj();
    const ja = korisnik(db, mojId);
    const trazi = $("#traziKorisnika").value.trim().toLowerCase();
    const primljeni = db.zahtevi.filter(z => z.za === mojId);
    let lista;

    if (tab === "predlozeni") {
        lista = db.korisnici.filter(k => k.id !== mojId &&
            !k.blokirani.includes(mojId) &&
            !prijateljiSu(db, mojId, k.id) &&
            !db.zahtevi.some(z => par(z.od, z.za) === par(mojId, k.id)));
    } else if (tab === "poslati") {
        lista = db.zahtevi.filter(z => z.od === mojId).map(z => korisnik(db, z.za));
    } else {
        lista = primljeni.map(z => korisnik(db, z.od));
    }

    lista = lista.filter(k =>
        k.username.toLowerCase().includes(trazi) || k.email.toLowerCase().includes(trazi));

    $("#naslovTaba").textContent = naslovi[tab];
    $("#brojPrimljenih").textContent = primljeni.length || "";
    $("#brojPrimljenih").hidden = !primljeni.length;

    $("#listaZahteva").replaceChildren(...lista.map(k => {
        const jeBlokiran = ja.blokirani.includes(k.id);
        const li = red(k, jeBlokiran ? "Blokiran" : status(k));

        if (jeBlokiran) {
            li.append(dugme("Odblokiraj", "", () => {
                izmeniMene(m => m.blokirani = m.blokirani.filter(id => id !== k.id));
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

let sagovornikId = null;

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

function prikaziChat() {
    const db = Baza.ucitaj();
    const ja = korisnik(db, mojId);
    const on = korisnik(db, sagovornikId);

    // Prijateljstvo je u međuvremenu prekinuto
    if (!on || !prijateljiSu(db, mojId, sagovornikId)) return $("#chatModal").close();

    const njegovoIme = ja.nadimci[on.id]?.tekst || on.username;
    const nadimakOdNjega = on.nadimci[mojId];
    const mojeIme = nadimakOdNjega?.vidi && nadimakOdNjega.tekst ? nadimakOdNjega.tekst : ja.username;

    $("#chatIme").textContent = njegovoIme;
    $("#chatStatus").textContent = status(on);
    postaviAvatar($("#chatAvatar"), on);
    $("#utisajTekst").textContent = ja.utisani.includes(on.id) ? "Uključi obaveštenja" : "Isključi obaveštenja";
    $("#prikaziNjemu").checked = !!ja.nadimci[on.id]?.vidi;

    const trazi = $("#traziPoruke").value.trim().toLowerCase();
    const poruke = mojePoruke(db, on.id);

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

    // Označi kao pročitano (upis samo ako ima novih)
    const poslednja = poruke.at(-1)?.t || 0;
    if (poslednja > (ja.procitano[on.id] || 0)) {
        izmeniMene(m => m.procitano[on.id] = poslednja);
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

function posalji(poruka) {
    Baza.izmeni(db => {
        if (!prijateljiSu(db, mojId, sagovornikId)) return;
        (db.poruke[par(mojId, sagovornikId)] ||= []).push({ od: mojId, t: Date.now(), ...poruka });
    });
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

    if (fajl.type.startsWith("image/")) {
        try {
            posalji({ tekst: fajl.name, slika: await smanjiSliku(fajl, 800) });
        } catch (greska) {
            $("#chatInfo").textContent = greska.message;
        }
        return;
    }

    if (fajl.size > 500 * 1024) {
        $("#chatInfo").textContent = "Fajl je veći od 500 KB.";
        return;
    }
    const citac = new FileReader();
    citac.onload = () => posalji({ tekst: fajl.name, fajl: citac.result });
    citac.readAsDataURL(fajl);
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

$("#prikaziNjemu").addEventListener("change", e => {
    izmeniMene(m => {
        m.nadimci[sagovornikId] = { tekst: "", ...m.nadimci[sagovornikId], vidi: e.target.checked };
    });
});

$("#chatMeniDugme").addEventListener("click", () => {
    const otvoren = $("#chatMeni").hidden;
    $("#chatMeni").hidden = !otvoren;
    $("#chatMeniDugme").setAttribute("aria-expanded", String(otvoren));
});

const akcije = {
    profil: () => {
        const on = korisnik(Baza.ucitaj(), sagovornikId);
        $("#chatInfo").textContent = `${on.username} · ${on.ime} · ${status(on)}`;
    },
    utisaj: () => {
        izmeniMene(m => {
            const utisan = m.utisani.includes(sagovornikId);
            m.utisani = utisan ? m.utisani.filter(id => id !== sagovornikId) : [...m.utisani, sagovornikId];
            $("#chatInfo").textContent = utisan ? "Obaveštenja uključena." : "Obaveštenja isključena.";
        });
        prikaziChat();
        prikaziPrijatelje();
    },
    pretraga: () => {
        $("#traziPoruke").hidden = false;
        $("#traziPoruke").focus();
    },
    nadimak: () => {
        const nadimak = prompt("Nadimak:", Auth.trenutni().nadimci[sagovornikId]?.tekst || "");
        if (nadimak === null) return;
        izmeniMene(m => {
            m.nadimci[sagovornikId] = { vidi: false, ...m.nadimci[sagovornikId], tekst: nadimak.trim() };
        });
        prikaziChat();
    },
    obrisi: () => {
        // Briše samo moj prikaz razgovora
        if (!confirm("Obrisati ceo razgovor?")) return;
        izmeniMene(m => m.obrisano[sagovornikId] = Date.now());
        prikaziChat();
    },
    blokiraj: () => {
        const on = korisnik(Baza.ucitaj(), sagovornikId);
        if (!confirm(`Blokirati korisnika ${on.username}?`)) return;
        izmeniMene((m, db) => {
            m.blokirani.push(on.id);
            db.prijateljstva = db.prijateljstva.filter(p => p.join("|") !== par(mojId, on.id));
        });
        $("#chatModal").close();
        osveziSve();
    }
};

$$("[data-akcija]").forEach(d => d.addEventListener("click", () => {
    zatvoriMeni();
    akcije[d.dataset.akcija]();
}));

// Zatvaranje popupova: dugme ili klik na pozadinu
$$("dialog").forEach(d => d.addEventListener("click", e => {
    const van = () => {
        const r = d.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    if (e.target.closest("[data-zatvori]") || (e.target === d && van())) d.close();
}));

// ============================================================
// OSVEŽAVANJE
// ============================================================

function osveziSve() {
    prikaziPrijatelje();
    prikaziZahteve();
    if ($("#chatModal").open) prikaziChat();
}

// Izmene iz drugog taba
window.addEventListener("storage", e => {
    if (e.key === Auth.SESIJA || e.key === null) return location.reload();
    if (e.key === Baza.KLJUC) {
        prikaziProfil();
        osveziSve();
    }
});

// "Na mreži" status
function javiSe() {
    izmeniMene(m => m.vidjen = Date.now());
    osveziSve();
}

prikaziProfil();
javiSe();
setInterval(javiSe, 30000);
})();
