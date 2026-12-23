// ============================================================
// NALOZI I PODACI (čuva se u localStorage ovog pregledača)
// Koriste ga i index.html i profil.html
// ============================================================

const Baza = (() => {
    const KLJUC = "kdBaza";
    const prazna = () => ({ korisnici: [], prijateljstva: [], zahtevi: [], poruke: {} });

    function ucitaj() {
        try { return { ...prazna(), ...JSON.parse(localStorage.getItem(KLJUC)) }; }
        catch { return prazna(); }
    }

    // Uvek učita svežu bazu, izmeni je i sačuva. Vraća false ako nema mesta.
    function izmeni(funkcija) {
        const db = ucitaj();
        funkcija(db);
        try {
            localStorage.setItem(KLJUC, JSON.stringify(db));
            return true;
        } catch {
            alert("Memorija pregledača je puna. Izmena nije sačuvana.");
            return false;
        }
    }

    return { KLJUC, ucitaj, izmeni };
})();

const Auth = (() => {
    const SESIJA = "kdSesija";

    const hex = bajtovi => [...new Uint8Array(bajtovi)]
        .map(b => b.toString(16).padStart(2, "0")).join("");

    // Lozinka se nikad ne čuva kao tekst
    async function hesiraj(lozinka, so) {
        const enc = new TextEncoder();
        const kljuc = await crypto.subtle.importKey("raw", enc.encode(lozinka), "PBKDF2", false, ["deriveBits"]);
        return hex(await crypto.subtle.deriveBits(
            { name: "PBKDF2", hash: "SHA-256", salt: enc.encode(so), iterations: 100000 }, kljuc, 256
        ));
    }

    const noviId = () => hex(crypto.getRandomValues(new Uint8Array(8)));
    const isto = (a, b) => a.toLowerCase() === b.toLowerCase();

    function trenutni() {
        const id = localStorage.getItem(SESIJA);
        return Baza.ucitaj().korisnici.find(k => k.id === id) || null;
    }

    function postaviSesiju(id) {
        localStorage.setItem(SESIJA, id);
        localStorage.setItem("ulogovan", "1");
    }

    function odjavi() {
        localStorage.removeItem(SESIJA);
        localStorage.removeItem("ulogovan");
    }

    // Vraća tekst greške ili "" ako je uspelo
    async function registruj({ username, ime, email, lozinka }) {
        username = username.trim();
        ime = ime.trim();
        email = email.trim();

        if (username.length < 3) return "Korisničko ime mora imati najmanje 3 karaktera.";
        if (!ime) return "Unesite ime i prezime.";
        if (lozinka.length < 8) return "Lozinka mora imati najmanje 8 karaktera.";

        const so = noviId();
        const hash = await hesiraj(lozinka, so);
        const id = noviId();
        let greska = "";

        const sacuvano = Baza.izmeni(db => {
            if (db.korisnici.some(k => isto(k.username, username))) greska = "Korisničko ime je zauzeto.";
            else if (db.korisnici.some(k => isto(k.email, email))) greska = "Nalog sa ovim emailom već postoji.";
            else db.korisnici.push({
                id, username, ime, email, so, hash, slika: "", preference: null, vidjen: Date.now(),
                blokirani: [], utisani: [], nadimci: {}, obrisano: {}, procitano: {}, sacuvano: []
            });
        });

        if (greska) return greska;
        if (!sacuvano) return "Nalog nije sačuvan.";
        postaviSesiju(id);
        return "";
    }

    async function prijavi(email, lozinka) {
        const korisnik = Baza.ucitaj().korisnici.find(k => isto(k.email, email.trim()));
        if (!korisnik || await hesiraj(lozinka, korisnik.so) !== korisnik.hash) {
            return "Pogrešan email ili lozinka.";
        }
        postaviSesiju(korisnik.id);
        return "";
    }

    // Omiljeni naslovi pripadaju nalogu; neprijavljen nema nijedan
    const sacuvani = () => trenutni()?.sacuvano || [];

    // Dodaje ili uklanja naslov. Bez prijave ne radi ništa.
    function prebaciSacuvan(naziv) {
        const ja = trenutni();
        if (!ja) return false;
        Baza.izmeni(db => {
            const k = db.korisnici.find(x => x.id === ja.id);
            const lista = k.sacuvano || [];
            k.sacuvano = lista.includes(naziv) ? lista.filter(x => x !== naziv) : [...lista, naziv];
        });
        return true;
    }

    // Stara "lažna" prijava bez naloga se poništava
    if (!trenutni()) odjavi();

    return { SESIJA, trenutni, registruj, prijavi, odjavi, hesiraj, sacuvani, prebaciSacuvan };
})();
