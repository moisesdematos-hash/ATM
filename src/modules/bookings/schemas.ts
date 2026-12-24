import { z } from "zod";
import { geoPointSchema } from "@/modules/service-areas/schemas";

export const createBookingSchema = z
  .object({
    vehicleCategorySlug: z.string().min(1),
    isScheduled: z.boolean().default(false),
    scheduledFor: z.string().datetime().optional(),
    pickupAddress: z.string().min(3, "Indique o endereço de recolha"),
    pickupLocation: geoPointSchema,
    pickupContactName: z.string().min(2),
    pickupContactPhone: z.string().regex(/^\+?244?\s?9\d{8}$/, "Contacto angolano inválido"),
    destinationAddress: z.string().min(3, "Indique o endereço de destino"),
    destinationLocation: geoPointSchema,
    cargoDescription: z.string().min(3, "Descreva a mercadoria ou equipamento"),
    cargoWeightKg: z.number().positive("Peso deve ser positivo"),
    urgency: z.enum(["normal", "express", "urgent"]).default("normal"),
  })
  .superRefine((data, ctx) => {
    if (data.isScheduled && !data.scheduledFor) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["scheduledFor"],
        message: "Indique a data e hora para pedidos agendados.",
      });
    }
  });

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
