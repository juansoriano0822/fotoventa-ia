export default function TerminosPage() {
  const envEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim();
  const supportEmail =
    envEmail && envEmail.toLowerCase() !== "soporte@fotoventa.com.ar"
      ? envEmail
      : "servimarketapp@gmail.com";

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-5 text-sm text-slate-700 leading-relaxed">
        <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900">
          Términos de Uso — FotoVenta IA
        </h1>

        <section className="space-y-1.5">
          <h2 className="font-bold text-slate-900">1. Servicio</h2>
          <p>
            FotoVenta IA ofrece herramientas web para mejorar fotografías de productos mediante
            inteligencia artificial y crear flyers publicitarios para comercios y emprendedores.
            Las imágenes generadas pertenecen al usuario y pueden usarse comercialmente en
            Mercado Libre, Instagram, WhatsApp y sitios propios.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-bold text-slate-900">2. Prueba gratuita y packs en ARS</h2>
          <p>
            Cada persona/dispositivo puede acceder a 1 foto de producto IA gratuita (sujeta a
            controles anti-abuso y cupo diario) y a 3 descargas gratuitas en el creador de
            flyers sin IA. Los packs pagos se abonan por única vez en pesos argentinos (ARS)
            mediante Mercado Pago Checkout Pro, sus créditos IA no vencen e incluyen acceso
            ilimitado al creador de flyers.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-bold text-slate-900">3. Uso responsable</h2>
          <p>
            El usuario declara tener derechos sobre las fotos que sube y se compromete a no
            subir contenido ilegal, violento o que infrinja derechos de terceros.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-bold text-slate-900">4. Contacto</h2>
          <p>
            Ante cualquier inconveniente técnico o de acreditación, escribinos a{" "}
            <a
              href={`mailto:${supportEmail}`}
              className="font-bold text-brand-600 hover:text-brand-700 underline underline-offset-2"
            >
              {supportEmail}
            </a>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
