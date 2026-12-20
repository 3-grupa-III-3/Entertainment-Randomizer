// Ocene: filmovi i serije IMDb (od 10), igre OpenCritic (od 100, ovde podeljeno sa 10).
// Stanje: decembar 2026. Slike ubaci u ./img/posters/ pod ovim imenima.
const naslovi = [
    // filmovi
    { kat: "filmovi", naziv: "The Shawshank Redemption", godina: 1994, zanr: "Drama", ocena: 9.3, slika: "shawshank.jpg", trajanje: "2h 22m", platforma: "Streaming / Bioskop", trejler: "https://www.youtube.com/embed/PLl99DlL6b4", opis: "Bankar osuđen za ubistvo godinama u zatvoru čuva nadu." }, //
    { kat: "filmovi", naziv: "The Godfather", godina: 1972, zanr: "Krimi", ocena: 9.2, slika: "godfather.jpg", trajanje: "2h 55m", platforma: "Streaming / Bioskop", trejler: "https://www.youtube.com/embed/AWj8yr3wAX0", opis: "Uspon Majkla Korleonea na čelo mafijaške porodice." }, //
    { kat: "filmovi", naziv: "The Dark Knight", godina: 2008, zanr: "Akcija", ocena: 9.1, slika: "dark-knight.jpg", trajanje: "2h 32m", platforma: "Streaming / Bioskop", trejler: "https://www.youtube.com/embed/EXeTwQWrcwY", opis: "Betmen protiv Džokera, koji gura Gotam u haos." }, //
    { kat: "filmovi", naziv: "Inception", godina: 2010, zanr: "Naučna fantastika", ocena: 8.8, slika: "inception.jpg", trajanje: "2h 28m", platforma: "Streaming / Bioskop", trejler: "https://www.youtube.com/embed/YoHD9XEInc0", opis: "Tim lopova ulazi u tuđe snove da usadi ideju." }, //
    { kat: "filmovi", naziv: "Interstellar", godina: 2014, zanr: "Naučna fantastika", ocena: 8.7, slika: "interstellar.jpg", trajanje: "2h 49m", platforma: "Streaming / Bioskop", trejler: "", opis: "Put kroz crvotočinu u potrazi za novim domom za ljude." },
    { kat: "filmovi", naziv: "The Godfather Part II", godina: 1974, zanr: "Krimi", ocena: 9.0, slika: "godfather-2.jpg", trajanje: "3h 22m", platforma: "Streaming / Bioskop", trejler: "", opis: "Mladost Vita Korleonea i Majklova vladavina porodicom." },
    { kat: "filmovi", naziv: "Goodfellas", godina: 1990, zanr: "Krimi", ocena: 8.7, slika: "goodfellas.jpg", trajanje: "2h 26m", platforma: "Streaming / Bioskop", trejler: "", opis: "Uspon i pad Henrija Hila u mafiji." },

    // serije
    { kat: "serije", naziv: "Breaking Bad", godina: 2008, zanr: "Krimi", ocena: 9.5, slika: "breaking-bad.jpg", trajanje: "45–58m po epizodi", platforma: "Streaming", trejler: "", opis: "Profesor hemije postaje proizvođač metamfetamina." },
    { kat: "serije", naziv: "Game of Thrones", godina: 2011, zanr: "Fantazija", ocena: 9.2, slika: "game-of-thrones.jpg", trajanje: "50–80m po epizodi", platforma: "Streaming", trejler: "", opis: "Velike kuće Vesterosa bore se za Gvozdeni presto." },
    { kat: "serije", naziv: "Better Call Saul", godina: 2015, zanr: "Krimi", ocena: 9.0, slika: "better-call-saul.jpg", trajanje: "45–60m po epizodi", platforma: "Streaming", trejler: "", opis: "Kako je Džimi Mekgil postao advokat Sol Gudman." },
    { kat: "serije", naziv: "Arcane", godina: 2021, zanr: "Animacija", ocena: 9.0, slika: "arcane.jpg", trajanje: "40–44m po epizodi", platforma: "Streaming", trejler: "", opis: "Dve sestre na suprotnim stranama sukoba dva grada." },
    { kat: "serije", naziv: "Severance", godina: 2022, zanr: "Naučna fantastika", ocena: 8.7, slika: "severance.jpg", trajanje: "40–57m po epizodi", platforma: "Streaming", trejler: "", opis: "Zaposlenima su hirurški razdvojena sećanja na posao i privatni život." },
    { kat: "serije", naziv: "Planet Earth II", godina: 2016, zanr: "Dokumentarni", ocena: 9.4, slika: "planet-earth-2.jpg", trajanje: "50m po epizodi", platforma: "Streaming", trejler: "", opis: "Dejvid Atenboro o životinjama na pet kontinenata." },
    { kat: "serije", naziv: "The Sopranos", godina: 1999, zanr: "Krimi", ocena: 9.2, slika: "sopranos.jpg", trajanje: "45–60m po epizodi", platforma: "Streaming", trejler: "", opis: "Mafijaški šef Toni Soprano ide na psihoterapiju." },

    // igrice
    { kat: "igrice", naziv: "Baldur's Gate 3", godina: 2023, zanr: "RPG", ocena: 9.6, slika: "baldurs-gate-3.jpg", trajanje: "75–150h gameplay", platforma: "PC, PS5, Xbox Series X/S", trejler: "", opis: "Potezni RPG u svetu Dungeons & Dragons." },
    { kat: "igrice", naziv: "Red Dead Redemption 2", godina: 2018, zanr: "Avantura", ocena: 9.5, slika: "rdr2.jpg", trajanje: "50–100h gameplay", platforma: "PC, PS4, Xbox One", trejler: "", opis: "Artur Morgan i poslednji dani odmetničke bande." },
    { kat: "igrice", naziv: "Elden Ring", godina: 2022, zanr: "RPG", ocena: 9.5, slika: "elden-ring.jpg", trajanje: "60–120h gameplay", platforma: "PC, PS5, PS4, Xbox Series X/S, Xbox One", trejler: "", opis: "Težak akcioni RPG u ogromnom otvorenom svetu." },
    { kat: "igrice", naziv: "God of War", godina: 2018, zanr: "Akcija", ocena: 9.4, slika: "god-of-war.jpg", trajanje: "20–35h gameplay", platforma: "PC, PS4, PS5", trejler: "", opis: "Kratos i sin Atrej putuju kroz nordijske svetove." },
    { kat: "igrice", naziv: "The Witcher 3: Wild Hunt", godina: 2015, zanr: "RPG", ocena: 9.3, slika: "witcher-3.jpg", trajanje: "50–120h gameplay", platforma: "PC, PS5, PS4, Xbox, Switch", trejler: "", opis: "Geralt traga za Ciri u svetu punom čudovišta." },
    { kat: "igrice", naziv: "Persona 5 Royal", godina: 2019, zanr: "RPG", ocena: 9.4, slika: "persona-5-royal.jpg", trajanje: "100–140h gameplay", platforma: "PC, PS5, PS4, Xbox, Switch", trejler: "", opis: "Tokijski srednjoškolci noću kradu iskvarene želje odraslih." },
    { kat: "igrice", naziv: "Hades", godina: 2020, zanr: "Akcija", ocena: 9.4, slika: "hades.jpg", trajanje: "20–40h gameplay", platforma: "PC, PS5, PS4, Xbox, Switch", trejler: "", opis: "Hadov sin Zagrej pokušava da pobegne iz podzemlja." }
]