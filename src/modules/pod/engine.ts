import { z } from "zod";
import { geoPointSchema } from "@/modules/service-areas/schemas";

export const proofOfDeliverySchema = z
  .object({
    bookingStopId: z.string().min(1),
    receivedByName: z.string().min(2, "Indique o nome de quem recebeu"),
    otpVerified: z.boolean().default(false),
    hasSignature: z.boolean().default(false),
    photoCount: z.number().int().min(0).default(0),
    location: geoPointSchema,
    isPartial: z.boolean().default(false),
    notes: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.otpVerified && !data.hasSignature && data.photoCount === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["otpVerified"],
        message:
          "O comprovativo exige pelo menos uma evidência: OTP, assinatura digital ou fotografia.",
      });
    }
  });

export type ProofOfDeliveryInput = z.infer<typeof proofOfDeliverySchema>;

export interface ProofOfDeliveryRecord extends ProofOfDeliveryInput {
  id: string;
  capturedAt: string;
}

export function createProofOfDelivery(
  input: ProofOfDeliveryInput
): ProofOfDeliveryRecord {
  const validated = proofOfDeliverySchema.parse(input);
  return {
    ...validated,
    id: `pod-${validated.bookingStopId}-${Date.now()}`,
    capturedAt: new Date().toISOString(),
  };
}
