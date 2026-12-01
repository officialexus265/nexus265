import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/admin";

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getAdminSession();
  if (!session) redirect("/login");

  return <>{children}</>;
}
