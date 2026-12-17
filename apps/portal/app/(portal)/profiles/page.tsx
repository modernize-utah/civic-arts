import { redirect } from "next/navigation";
import { getAccess } from "@/lib/data/client";

export default async function MyProfileRedirect() {
  const access = await getAccess();
  redirect(access?.person_id ? `/profiles/${access.person_id}` : "/");
}
