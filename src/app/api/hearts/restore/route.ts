import { restoreHearts } from "@/lib/xp";
import { withUser } from "@/lib/api-helpers";

export async function POST() {
  return withUser(async (user) => {
    await restoreHearts(user.id);
    return { ok: true, hearts: 5 };
  });
}
