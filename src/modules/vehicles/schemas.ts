import { z } from "zod";
import { VEHICLE_CATALOG } from "./catalog";

const validSlugs = VEHICLE_CATALOG.map((c) => c.slug) as [string, ...string[]];

// Matrículas angolanas típicas: ex. LD-45-89-AB ou LD-12-34-A
export const ANGOLA_PLATE_REGEX = /^[A-Z]{2}-\d{2}-\d{2}-[A-Z]{1,2}$/;

export const vehicleRegistrationSchema = z.object({
  categorySlug: z.enum(validSlugs),
  plateNumber: z
    .string()
    .transform((v) => v.trim().toUpperCase())
    .refine(
      (v) => ANGOLA_PLATE_REGEX.test(v),
      "Matrícula angolana inválida (ex.: LD-45-89-AB)"
    ),
  brand: z.string().min(2, "Indique a marca"),
  model: z.string().min(1, "Indique o modelo"),
  manufactureYear: z.coerce.number().int().min(1980).max(2027),
  maxWeightKg: z.coerce.number().positive("Capacidade deve ser positiva"),
  maxVolumeM3: z.coerce.number().positive().optional(),
  lengthM: z.coerce.number().positive().optional(),
  widthM: z.coerce.number().positive().optional(),
  heightM: z.coerce.number().positive().optional(),
  supportsMultiStop: z.boolean().default(true),
  operatingProvince: z.string().min(2).default("Luanda"),
});

export type VehicleRegistrationInput = z.infer<typeof vehicleRegistrationSchema>;
