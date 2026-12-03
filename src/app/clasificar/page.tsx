import { ScreenHeader } from "@/components/screen-header";
import { sortByUsage } from "@/lib/category-usage";
import { active, getCategories, getRecentTransactions, getToClassify } from "@/lib/data";
import { todayIn } from "@/lib/dates";
import { ClassifyList } from "./classify-list";

/**
 * Transferencias a personas ("Enviaste $15.000 a Juan Pérez") que no se
 * reconocieron: ya cuentan en el saldo, falta decir qué fueron. Un toque en la
 * categoría y queda aprendido para la próxima transferencia a esa persona.
 */
export default async function ClassifyPage() {
  const today = todayIn();
  const [items, categories, recent] = await Promise.all([getToClassify(today), getCategories(), getRecentTransactions()]);
  // Las más usadas primero: casi siempre la respuesta está en la primera fila.
  const byUsage = sortByUsage(active(categories), recent);
  const options = {
    expense: byUsage.filter((c) => c.type === "expense"),
    income: byUsage.filter((c) => c.type === "income"),
  };

  return (
    <main className="mx-auto max-w-lg space-y-4 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
      <ScreenHeader title="Por clasificar" back="/" />
      <ClassifyList items={items} options={options} today={today} />
    </main>
  );
}
