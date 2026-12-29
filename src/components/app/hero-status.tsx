import Link from "next/link";
import { Bell } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { getContext } from "@/lib/data";
import { signedUrl } from "@/lib/storage";
import { createClient } from "@/lib/supabase/server";

/** Your photo at the left of a full-bleed opener; opens your profile. */
export async function HeroAvatar() {
  const ctx = await getContext();
  if (!ctx) return <span />;
  const src = await signedUrl("avatars", ctx.profile.avatar_path);
  return (
    <Link href="/profile" aria-label="Profiel" className="rounded-full">
      <Avatar name={ctx.profile.display_name} src={src} className="h-11 w-11 text-[13px] ring-paper/70" />
    </Link>
  );
}

/** Notifications at the right of a full-bleed opener. */
export async function HeroStatus() {
  const ctx = await getContext();
  if (!ctx) return <span />;
  const supabase = await createClient();
  const { count } = await supabase.from("notifications").select("id", { count: "exact", head: true }).eq("user_id", ctx.userId).is("read_at", null);
  const unread = count ?? 0;
  return (
    <Link href="/notifications" aria-label={unread > 0 ? `${unread} nieuwe meldingen` : "Meldingen"} className="frost relative flex h-11 w-11 items-center justify-center rounded-full text-paper">
      <Bell className="h-[18px] w-[18px]" strokeWidth={1.6} />
      {unread > 0 ? <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-[#c5b49d] ring-2 ring-[#443a35]/60" aria-hidden /> : null}
    </Link>
  );
}
