import Link from "next/link";
import { PageError, recoveryAction, secondaryRecoveryAction } from "@/components/PageError";

export const metadata = { title: "Page introuvable | Expense Planner" };

export default function NotFound() {
  return (
    <PageError title="Page introuvable">
      <Link href="/" className={recoveryAction}>Mon budget</Link>
      <Link href="/noel" className={secondaryRecoveryAction}>Cadeaux de Noël</Link>
    </PageError>
  );
}
