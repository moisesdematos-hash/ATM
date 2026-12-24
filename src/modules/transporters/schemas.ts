import { z } from "zod";

export const TRANSPORTER_TYPES = [
  "independent",
  "company",
  "equipment_operator",
] as const;

export type TransporterType = (typeof TRANSPORTER_TYPES)[number];

export const TRANSPORTER_TYPE_LABELS: Record<TransporterType, string> = {
  independent: "Transportador Independente",
  company: "Empresa de Transporte",
  equipment_operator: "Operador de Equipamento Especializado",
};

export const REQUIRED_DOCUMENTS = [
  {
    code: "identity_doc",
    label: "BI ou Passaporte",
    requiredFor: ["independent", "company", "equipment_operator"] as const,
  },
  {
    code: "driving_license",
    label: "Carta de Condução Profissional",
    requiredFor: ["independent", "equipment_operator"] as const,
  },
  {
    code: "vehicle_registration",
    label: "Livrete / Título de Registo de Propriedade",
    requiredFor: ["independent", "company", "equipment_operator"] as const,
  },
  {
    code: "insurance",
    label: "Seguro Obrigatório Válido",
    requiredFor: ["independent", "company", "equipment_operator"] as const,
  },
  {
    code: "technical_inspection",
    label: "Inspecção Técnica Periódica",
    requiredFor: ["independent", "company", "equipment_operator"] as const,
  },
  {
    code: "commercial_license",
    label: "Certidão Comercial / Alvará",
    requiredFor: ["company"] as const,
  },
] as const;

export const transporterProfileSchema = z
  .object({
    transporterType: z.enum(TRANSPORTER_TYPES),
    fullName: z.string().min(3, "Indique o nome completo"),
    phone: z
      .string()
      .regex(/^\+?244?\s?9\d{8}$/, "Número angolano inválido (ex.: +244 923 000 000)"),
    companyName: z.string().optional(),
    nif: z.string().min(9, "NIF deve ter pelo menos 9 caracteres").optional(),
    licenseNumber: z.string().min(4, "Número de licença inválido").optional(),
    supportsMultiStop: z.boolean().default(true),
  })
  .superRefine((data, ctx) => {
    if (data.transporterType === "company" && (!data.companyName || data.companyName.trim().length < 2)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["companyName"],
        message: "Nome da empresa é obrigatório para frotas empresariais.",
      });
    }
  });

export type TransporterProfileInput = z.infer<typeof transporterProfileSchema>;

export function getRequiredDocumentsForType(type: TransporterType) {
  return REQUIRED_DOCUMENTS.filter((doc) =>
    (doc.requiredFor as readonly string[]).includes(type)
  );
}
