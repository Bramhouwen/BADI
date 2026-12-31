import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { FILM } from "./wrapped-film";

/** True once Baddy posted the film in this squad's chat. */
export async function filmSent(supabase: SupabaseClient, challengeId: string): Promise<boolean> {
  const { data } = await supabase.from("squad_messages").select("id").eq("challenge_id", challengeId).eq("is_coach", true).eq("body", FILM.chat).limit(1);
  return (data ?? []).length > 0;
}
