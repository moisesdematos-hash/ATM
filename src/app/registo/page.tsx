import { UberStyleSignup } from "@/components/uber-style-signup";

export default async function RegistoPage({
  searchParams,
}: {
  searchParams: Promise<{ perfil?: string }>;
}) {
  const params = await searchParams;
  const raw = params.perfil;
  const initialProfile =
    raw === "client" || raw === "cliente"
      ? "client"
      : raw === "transporter" || raw === "transportador"
        ? "transporter"
        : raw === "enterprise" || raw === "empresa"
          ? "enterprise"
          : "choose";

  return <UberStyleSignup initialProfile={initialProfile} />;
}
