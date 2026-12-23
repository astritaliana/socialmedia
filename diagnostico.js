/* Formulario del diagnóstico gratis: lo usan la portada y /diagnostico/.
   Envía la solicitud al CRM; de ahí sale el aviso para preparar el diagnóstico. */
(() => {
  const ENDPOINT = "https://api.twenty.com/webhooks/workflows/2c2d9c5f-1aa1-4dd1-8b5e-8c7713fddb37/01a2a250-7dda-7737-af6b-218d7f25bea2";
  const EMAIL = "socialmedia@astriddisanti.com";
  const TEXTOS = "2026-12"; // versión de los textos legales aceptados; cambiar si cambian

  document.querySelectorAll("form[data-diagnostico]").forEach((form) => {
    const boton = form.querySelector("button[type=submit]");
    const aviso = form.querySelector("[data-aviso]");
    const textoBoton = boton.textContent;
    const valor = (n) => (form.elements[n] ? form.elements[n].value.trim() : "");

    const error = (campo, texto) => {
      aviso.textContent = texto;
      aviso.hidden = false;
      campo.setAttribute("aria-invalid", "true");
      campo.focus();
    };

    form.addEventListener("input", (e) => {
      e.target.removeAttribute("aria-invalid");
      aviso.hidden = true;
    });

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (boton.disabled) return;
      const f = form.elements;
      if (valor("nombre").length < 2) return error(f.nombre, "Dinos tu nombre, por favor.");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valor("email"))) return error(f.email, "Revisa el correo: ahí te enviamos el diagnóstico.");
      if (valor("negocio").length < 2) return error(f.negocio, "Dinos cómo se llama tu negocio.");
      if (valor("ciudad").length < 2) return error(f.ciudad, "Dinos en qué ciudad o barrio está, para encontrarlo en Google.");

      const datos = {
        nombre: valor("nombre"), email: valor("email"), negocio: valor("negocio"), ciudad: valor("ciudad"),
        web: valor("web"), instagram: valor("instagram"), interes: valor("interes"),
        publicidad: f.publicidad.checked ? "si" : "no",
        apellido2: valor("ref_interna"), origen: form.dataset.diagnostico, textos: TEXTOS,
      };

      boton.disabled = true;
      boton.textContent = "Enviando…";
      const corte = new AbortController();
      const reloj = setTimeout(() => corte.abort(), 20000);
      try {
        const r = await fetch(ENDPOINT, {
          method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(datos), signal: corte.signal,
        });
        if (!r.ok) throw new Error(r.status);
        gracias(datos);
      } catch {
        fallo(datos);
      } finally {
        clearTimeout(reloj);
        boton.disabled = false;
        boton.textContent = textoBoton;
      }
    });

    function gracias(d) {
      const caja = document.createElement("div");
      caja.className = "gracias";
      caja.tabIndex = -1;
      caja.setAttribute("role", "status");
      const h = document.createElement("h3");
      h.textContent = `Recibido, ${d.nombre.split(" ")[0]}.`;
      const p1 = document.createElement("p");
      p1.textContent = `Nuestra IA va a mirar ${d.negocio} y te escribimos hoy a ${d.email}. Si es casi medianoche, puede llegarte de madrugada.`;
      const p2 = document.createElement("p");
      p2.textContent = `El correo sale de ${EMAIL}. Si mañana no lo tienes, mira en spam o escríbenos.`;
      caja.append(h, p1, p2);
      form.replaceWith(caja);
      caja.focus();
      caja.scrollIntoView({ block: "center" });
    }

    function fallo(d) {
      const texto = `Hola, soy ${d.nombre}, de ${d.negocio} (${d.ciudad}). Quiero el diagnóstico gratis. Web: ${d.web || "no tengo"}. Instagram: ${d.instagram || "no tengo"}. Me gustaría mejorar: ${d.interes}.`;
      const a = document.createElement("a");
      a.href = `mailto:${EMAIL}?subject=${encodeURIComponent("Diagnóstico gratis")}&body=${encodeURIComponent(texto)}`;
      a.textContent = "mándanoslo por correo con un clic";
      aviso.replaceChildren("No hemos podido confirmar el envío. Prueba otra vez o ", a, ".");
      aviso.hidden = false;
    }
  });
})();
