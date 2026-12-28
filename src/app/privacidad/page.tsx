export default function PrivacidadPage() {
  const envEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim();
  const supportEmail =
    envEmail && envEmail.toLowerCase() !== "soporte@fotoventa.com.ar"
      ? envEmail
      : "servimarketapp@gmail.com";

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 space-y-5 text-sm text-slate-700 leading-relaxed">
        <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-slate-900">
          Política de Privacidad — FotoVenta IA
        </h1>

        <section className="space-y-1.5">
          <h2 className="font-bold text-slate-900">1. Datos que recopilamos</h2>
          <p>
            FotoVenta IA funciona sin registro ni contraseñas. Solo almacenamos tu correo
            electrónico cuando activás tu prueba gratuita o comprás un pack en Mercado Pago, con
            el único fin de acreditar y sincronizar tus créditos entre celular y PC.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-bold text-slate-900">2. Protección anti-abuso</h2>
          <p>
            Para proteger la prueba gratuita de 1 foto IA, almacenamos únicamente hashes
            criptográficos irreversibles (HMAC-SHA256) de dirección IP, huella del navegador y
            correo normalizado, nunca la IP en texto plano.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-bold text-slate-900">3. Procesamiento de imágenes y pagos</h2>
          <p>
            Las imágenes enviadas al Estudio IA se procesan a través de la API de fal.ai para
            recortar el fondo e integrar el escenario elegido. El Creador de Flyers Sin IA
            procesa tus fotos 100% en tu navegador sin enviarlas a servidores externos. Los
            pagos son procesados directamente por Mercado Pago; FotoVenta IA nunca accede ni
            almacena datos de tarjetas.
          </p>
        </section>

        <section className="space-y-1.5">
          <h2 className="font-bold text-slate-900">4. Eliminación de datos</h2>
          <p>
            Podés solicitar la eliminación de tu email o historial escribiendo a{" "}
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
