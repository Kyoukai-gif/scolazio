import { ensureHearts } from "@/lib/xp";
import { withUser } from "@/lib/api-helpers";

export async function GET() {
  return withUser(async (user) => {
    const hearts = await ensureHearts(user.id);
    return {
      name: user.name,
      hearts,
      xpTotal: user.xpTotal,
      streakCount: user.streakCount,
    };
  });
}
