let poljeZaPretragu = document.getElementById("searchInput");

poljeZaPretragu.addEventListener("keydown", function(dogadjaj) {
    //console.log("radi");
    
    if (dogadjaj.key == "Enter") {
        
        let tekst = poljeZaPretragu.value.trim();
        
        if (tekst !== "") {
            alert("Tražiš pojmove za: " .concat(tekst)); 
          
            alert("Unesi nešto za pretragu!");
        }
    }
});