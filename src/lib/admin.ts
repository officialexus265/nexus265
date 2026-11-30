import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * Returns a session only when its user still has the administrator role
 * in the database. The database check prevents a stale JWT role from
 * retaining administrative access after an account is demoted.
 */
export async function getAdminSession() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;

  if (!userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });

  return user?.role === "admin" ? session : null;
}
