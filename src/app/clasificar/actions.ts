"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { classifyTransaction } from "@/lib/classify";

const Input = z.object({ id: z.uuid(), categoryId: z.uuid() });

/**
 * Pone la categoría a una transferencia por clasificar y aprende la persona:
 * la próxima transferencia a ella se clasifica sola.
 */
export async function classify(id: string, categoryId: string): Promise<{ error?: string }> {
  const { supabase, userId } = await requireUser();
  const input = Input.safeParse({ id, categoryId });
  if (!input.success) return { error: "Datos no válidos." };

  const result = await classifyTransaction(supabase, userId, input.data.id, input.data.categoryId);
  if (!result.error) {
    revalidatePath("/");
    revalidatePath("/movimientos");
    revalidatePath("/clasificar");
  }
  return result;
}
