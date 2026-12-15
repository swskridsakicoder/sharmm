import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";

export async function requirePageUser(next = "/dashboard") {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}
