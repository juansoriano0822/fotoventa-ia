import { Mail, MessageCircle, RefreshCw } from "lucide-react";
import Link from "next/link";

export default function ContactoPage() {
  const envEmail = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim();
  const supportEmail =
    envEmail && envEmail.toLowerCase() !== "soporte@fotoventa.com.ar"
      ? envEmail
      : "servimarketapp@gmail.com";
  const supportWhatsapp = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP || "";

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-6">
      <div>
        <h1 className="font-display font-extrabold text-3xl text-slate-900">
          Contacto y Soporte
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          ¿Tenés dudas sobre tus créditos, un pago en Mercado Pago o cómo mejorar las fotos de
          tu tienda? Escribinos y te ayudamos rápido.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
          <div className="w-10 h-10 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center">
            <Mail className="w-5 h-5" />
          </div>
          <h2 className="font-display font-bold text-base text-slate-900">
            Correo de soporte
          </h2>
          <p className="text-xs text-slate-600">
            Si escribís por un pago, incluí el email con el que compraste y el número de
            operación de Mercado Pago.
          </p>
          <a
            href={`mailto:${supportEmail}`}
            className="inline-block text-sm font-bold text-brand-600 hover:text-brand-700 pt-1"
          >
            {supportEmail}
          </a>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
          <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <MessageCircle className="w-5 h-5" />
          </div>
          <h2 className="font-display font-bold text-base text-slate-900">
            Recuperación rápida entre dispositivos
          </h2>
          <p className="text-xs text-slate-600">
            Si compraste en la PC y querés usar tus fotos en el celular (o viceversa), usá el
            botón «Ya compré / Recuperar» arriba en el menú con tu email.
          </p>
          {supportWhatsapp ? (
            <p className="text-sm font-bold text-emerald-700 pt-1">
              WhatsApp: {supportWhatsapp}
            </p>
          ) : (
            <Link
              href="/precios"
              className="inline-flex items-center gap-1 text-sm font-bold text-emerald-700 pt-1"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Ir a Packs y Recuperación
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
