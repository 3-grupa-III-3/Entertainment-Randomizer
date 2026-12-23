(function () {
    // Google Apps Script Web App URL
    var SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwlNcWtQrYAU6WxC2XqXBWoqrQMt-w56yOy-Vtk3gCsRuhlaZHKCOUI8Q9PWF1PQ25zxA/exec";

    function initFeedback() {
        var forma = document.getElementById("anketaForma");
        var poruka = document.getElementById("anketaPoruka");
        var resetBtn = document.getElementById("resetAnketa");
        var preporukaInput = document.getElementById("preporukaVrednost");
        var preporukaDugmad = document.querySelectorAll(".fb-izbor");
        var cipovi = document.querySelectorAll(".fb-cip");
        var range = document.getElementById("kvalitetRange");
        var tekst = document.getElementById("kvalitetTekst");
        var brojevi = document.querySelectorAll(".fb-brojevi span");
        var grupeZvezdica = document.querySelectorAll(".fb-ocena-red .zvezdice, #komentarZvezdice");
        var komentarForma = document.getElementById("komentarForma");
        var komentarPoruka = document.getElementById("komentarPoruka");
        var utisciLista = document.getElementById("utisciLista");

        var sviKomentari = [];
        var prikazaniSvi = false;
        var prikaziSveBtn = document.getElementById("prikaziSveBtn");

        function obojZvezdice(grupa, val) {
            var n = parseInt(val, 10) || 0;
            grupa.dataset.vrednost = n;
            grupa.querySelectorAll("button").forEach(function (btn, i) {
                btn.classList.toggle("aktivna", i < n);
            });
        }

        grupeZvezdica.forEach(function (grupa) {
            grupa.innerHTML = "";
            var poc = parseInt(grupa.dataset.vrednost, 10) || 0;
            for (var i = 1; i <= 5; i++) {
                (function (v) {
                    var btn = document.createElement("button");
                    btn.type = "button";
                    btn.textContent = "★";
                    btn.addEventListener("click", function () { obojZvezdice(grupa, v); });
                    grupa.appendChild(btn);
                })(i);
            }
            obojZvezdice(grupa, poc);
        });

        preporukaDugmad.forEach(function (btn) {
            btn.addEventListener("click", function () {
                preporukaDugmad.forEach(function (b) { b.classList.remove("aktivan"); });
                btn.classList.add("aktivan");
                if (preporukaInput) preporukaInput.value = btn.dataset.preporuka || "";
            });
        });

        cipovi.forEach(function (cip) {
            cip.addEventListener("click", function () {
                var aktivno = cip.classList.toggle("aktivan");
                var cist = cip.textContent.replace(/^✓\s*/u, "").trim();
                cip.textContent = aktivno ? "✓ " + cist : cist;
            });
        });

        function osveziSkalu() {
            if (!range) return;
            var val = parseInt(range.value, 10);
            var min = parseInt(range.min, 10) || 1;
            var max = parseInt(range.max, 10) || 10;
            range.style.setProperty("--procenat", (((val - min) / (max - min)) * 100) + "%");
            if (tekst) tekst.textContent = val + "/10";
            brojevi.forEach(function (sp, idx) { sp.classList.toggle("aktivan", idx + 1 === val); });
        }

        if (range) {
            range.addEventListener("input", osveziSkalu);
            osveziSkalu();
        }

        if (forma && resetBtn) {
            forma.addEventListener("reset", function () {
                setTimeout(function () {
                    if (range) { range.value = range.defaultValue || "5"; osveziSkalu(); }
                    preporukaDugmad.forEach(function (b) { b.classList.remove("aktivan"); });
                    if (preporukaInput) preporukaInput.value = "";
                    cipovi.forEach(function (cip) {
                        var cist = cip.textContent.replace(/^✓\s*/u, "").trim();
                        cip.classList.remove("aktivan");
                        cip.textContent = cist;
                    });
                    document.querySelectorAll(".fb-ocena-red .zvezdice").forEach(function (g) {
                        obojZvezdice(g, 0);
                    });
                    if (poruka) { poruka.textContent = ""; poruka.classList.remove("greska"); }
                }, 0);
            });
        }

        function renderKomentare() {
            if (!utisciLista) return;
            if (!sviKomentari.length) {
                utisciLista.innerHTML = '<p class="fb-prazno" style="color: #a8979a; font-size: 0.85rem;">Još nema komentara. Budi prvi/prva!</p>';
                if (prikaziSveBtn) prikaziSveBtn.style.display = "none";
                return;
            }
            var lista = prikazaniSvi ? sviKomentari : sviKomentari.slice(0, 4);
            utisciLista.innerHTML = lista.map(function (k) {
                var ime = k.ime || k.autor || "?";
                var inicijal = ime.charAt(0).toUpperCase();
                var oc = Math.max(0, Math.min(5, parseInt(k.ocena, 10) || 5));
                var zvezde = "★".repeat(oc) + "☆".repeat(5 - oc);
                return `<article class="fb-utisak">
                    <div class="fb-avatar">${inicijal}</div>
                    <div>
                        <div class="fb-utisak-vrh">
                            <strong>${ime}</strong>
                            <span class="zvezda">${zvezde}</span>
                        </div>
                        <p>${k.tekst}</p>
                    </div>
                </article>`;
            }).join("");

            if (prikaziSveBtn) {
                prikaziSveBtn.style.display = sviKomentari.length > 4 ? "" : "none";
                prikaziSveBtn.textContent = prikazaniSvi
                    ? "Prikaži samo poslednje"
                    : "Prikaži svih " + sviKomentari.length + " komentara";
            }
        }

        prikaziSveBtn?.addEventListener("click", function () {
            prikazaniSvi = !prikazaniSvi;
            renderKomentare();
        });

        // Prikaz stvarnih podataka sa servera
        function osveziStatistiku(data) {
            if (!data) return;

            sviKomentari = Array.isArray(data.komentari) ? data.komentari : [];
            renderKomentare();

            var donut = document.querySelector(".fb-donut");
            if (donut) {
                var pDonut = Math.max(0, Math.min(100, Number(data.najdrazaProcenat) || 0));
                donut.style.setProperty("--procenat", pDonut + "%");
            }

            var statProsek = document.getElementById("statProsek");
            var statBrojOcena = document.getElementById("statBrojOcena");
            var statPreporuka = document.getElementById("statPreporuka");

            if (statProsek) statProsek.textContent = data.prosek ? Number(data.prosek).toFixed(1) : "—";
            if (statBrojOcena) statBrojOcena.textContent = (data.brojOcena || 0) + " ocena";
            if (statPreporuka) statPreporuka.textContent = (data.preporukaProcenat || 0) + "%";

            function postaviBar(idTraka, idTekst, procenat) {
                var p = Math.round(procenat || 0);
                var traka = document.getElementById(idTraka);
                var txt = document.getElementById(idTekst);
                if (traka) traka.style.width = p + "%";
                if (txt) txt.textContent = p + "%";
            }

            postaviBar("barDizajn", "barDizajnTekst", data.barDizajn);
            postaviBar("barBrzina", "barBrzinaTekst", data.barBrzina);
            postaviBar("barPreciznost", "barPreciznostTekst", data.barPreciznost);
            postaviBar("barMobilna", "barMobilnaTekst", data.barMobilna);

            var najdraza = document.getElementById("najdrazaFunkcija");
            if (najdraza && data.najdrazaFunkcija) najdraza.textContent = data.najdrazaFunkcija;
        }

        function ucitajPodatke() {
            if (!SCRIPT_URL) return;
            fetch(SCRIPT_URL)
                .then(function (res) { return res.json(); })
                .then(osveziStatistiku)
                .catch(function (err) { console.error("Greška pri učitavanju feedbacka:", err); });
        }

        // Slanje ankete
        if (forma) {
            forma.addEventListener("submit", function (e) {
                e.preventDefault();
                if (!SCRIPT_URL) {
                    poruka.textContent = "Backend URL još nije povezan.";
                    poruka.classList.add("greska");
                    return;
                }

                var ocene = {};
                document.querySelectorAll(".fb-ocena-red").forEach(function (red) {
                    ocene[red.dataset.kriterijum] = parseInt(red.querySelector(".zvezdice").dataset.vrednost, 10) || 0;
                });

                var funkcije = Array.from(forma.querySelectorAll('input[name="funkcije"]:checked')).map(function (el) { return el.value; });
                var nedostaje = Array.from(cipovi).filter(function (c) { return c.classList.contains("aktivan"); }).map(function (c) {
                    return c.textContent.replace(/^✓\s*/u, "").trim();
                });

                var payload = {
                    tip: "anketa",
                    ucestalost: (forma.querySelector('input[name="ucestalost"]:checked') || {}).value || "",
                    funkcije: funkcije.join(", "),
                    ocene: ocene,
                    unapredjenje: document.getElementById("unapredjenje").value,
                    preporuka: preporukaInput ? preporukaInput.value : "",
                    kvalitet: range ? range.value : "",
                    najvise: document.getElementById("najvise").value,
                    najmanje: document.getElementById("najmanje").value,
                    nedostaje: nedostaje.join(", "),
                    zelja: document.getElementById("zelja").value
                };

                poruka.textContent = "Slanje...";
                poruka.classList.remove("greska");

                fetch(SCRIPT_URL, {
                    method: "POST",
                    body: JSON.stringify(payload)
                })
                    .then(function () {
                        poruka.textContent = "Hvala! Tvoja anketa je poslata.";
                        forma.reset();
                        ucitajPodatke();
                    })
                    .catch(function () {
                        poruka.textContent = "Greška pri slanju. Pokušaj ponovo.";
                        poruka.classList.add("greska");
                    });
            });
        }

        // Slanje komentara
        if (komentarForma) {
            komentarForma.addEventListener("submit", function (e) {
                e.preventDefault();
                if (!SCRIPT_URL) {
                    komentarPoruka.textContent = "Backend URL još nije povezan.";
                    komentarPoruka.classList.add("greska");
                    return;
                }

                var imeInput = document.getElementById("komentarIme");
                var ulogovan = window.Auth && window.Auth.trenutni ? window.Auth.trenutni() : null;
                var imeVrednost = (imeInput && imeInput.value.trim()) || (ulogovan && ulogovan.username) || "";
                var ocenaVal = parseInt(document.getElementById("komentarZvezdice").dataset.vrednost, 10) || 5;
                var tekstVal = document.getElementById("komentarTekst").value.trim();

                var payload = {
                    tip: "komentar",
                    user_id: ulogovan ? ulogovan.id : null,
                    ime: imeVrednost,
                    ocena: ocenaVal,
                    tekst: tekstVal
                };

                komentarPoruka.textContent = "Objavljivanje...";
                komentarPoruka.classList.remove("greska");

                fetch(SCRIPT_URL, {
                    method: "POST",
                    body: JSON.stringify(payload)
                })
                    .then(function () {
                        if (ulogovan && window.KillDosadaCloud && window.KillDosadaCloud.dodajKomentar) {
                            return window.KillDosadaCloud.dodajKomentar({
                                autor: imeVrednost,
                                ocena: ocenaVal,
                                tekst: tekstVal
                            }).catch(function (err) {
                                console.error("Supabase komentar greška:", err);
                            });
                        }
                    })
                    .then(function () {
                        komentarPoruka.textContent = "Komentar je objavljen!";
                        komentarForma.reset();
                        obojZvezdice(document.getElementById("komentarZvezdice"), 5);
                        ucitajPodatke();
                    })
                    .catch(function () {
                        komentarPoruka.textContent = "Greška pri objavi.";
                        komentarPoruka.classList.add("greska");
                    });
            });
        }

        ucitajPodatke();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initFeedback);
    } else {
        initFeedback();
    }
})();
