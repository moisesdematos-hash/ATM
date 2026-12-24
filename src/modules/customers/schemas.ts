import { z } from "zod";

export const ANGOLA_PROVINCES = [
  "Luanda",
  "Bengo",
  "Benguela",
  "Bié",
  "Cabinda",
  "Cuando",
  "Cubango",
  "Cuanza Norte",
  "Cuanza Sul",
  "Cunene",
  "Huambo",
  "Huíla",
  "Icolo e Bengo",
  "Lunda Norte",
  "Lunda Sul",
  "Malanje",
  "Moxico",
  "Moxico Leste",
  "Namibe",
  "Uíge",
  "Zaire",
] as const;

export const LUANDA_MUNICIPALITIES = [
  "Belas",
  "Cacuaco",
  "Cazenga",
  "Ícolo e Bengo",
  "Kilamba Kiaxi",
  "Luanda",
  "Quiçama",
  "Talatona",
  "Viana",
] as const;

export const customerProfileSchema = z
  .object({
    customerType: z.enum(["individual", "business"]),
    fullName: z.string().min(3, "Indique o nome completo"),
    phone: z
      .string()
      .regex(/^\+?244?\s?9\d{8}$/, "Indique um número móvel angolano válido (ex.: +244 923 000 000)"),
    companyName: z.string().optional(),
    nif: z.string().optional(),
    billingAddress: z.string().min(4, "Indique a morada de facturação").optional(),
    province: z.string().min(2).default("Luanda"),
    municipality: z.string().min(2).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.customerType === "business") {
      if (!data.companyName || data.companyName.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["companyName"],
          message: "Nome da empresa é obrigatório para clientes empresariais.",
        });
      }
      if (!data.nif || data.nif.trim().length < 9) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["nif"],
          message: "NIF válido é obrigatório para clientes empresariais.",
        });
      }
    }
  });

export type CustomerProfileInput = z.infer<typeof customerProfileSchema>;
