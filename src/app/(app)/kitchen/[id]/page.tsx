import { Suspense } from "react";
import { AiBadge, AiPhotoButton, PhotoPending } from "@/components/kitchen/ai-photo";
import { aiImagesAvailable } from "@/lib/recipe-image";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil, ChefHat, ExternalLink } from "lucide-react";
import { sourceLabel } from "@/lib/recipe-import";
import { getSquad, requireContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { signedUrl } from "@/lib/storage";
import { Page } from "@/components/ui/page";
import { HeroSkeleton } from "@/components/ui/skeleton";
import { Avatar } from "@/components/ui/avatar";
import { Card, SectionTitle } from "@/components/ui/card";
import { formatDateTimeNl } from "@/lib/dates";
import { FavoriteButton } from "../recipe-card";
import { RecipeReactions, DeleteRecipeButton } from "./recipe-detail-client";
import type { Recipe, PostReaction } from "@/lib/types";
import type { ReactionKey } from "@/lib/constants";

/** A recipe saved in the last few minutes may still be getting its AI photo. */
function justCreated(createdAt: string): boolean {
  return Date.now() - Date.parse(createdAt) < 3 * 60 * 1000;
}

async function Content({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await requireContext();
  const supabase = await createClient();
  const { data: recipeRow } = await supabase.from("recipes").select("*").eq("id", id).maybeSingle();
  if (!recipeRow) notFound();
  const recipe = recipeRow as Recipe;
  const [squad, image, { data: favRow }, { data: reactionRows }] = await Promise.all([
    getSquad(ctx.challenge.id),
    signedUrl("recipes", recipe.image_path),
    supabase.from("recipe_favorites").select("id").eq("recipe_id", id).eq("user_id", ctx.userId).maybeSingle(),
    supabase.from("recipe_reactions").select("user_id, reaction").eq("recipe_id", id),
  ]);
  const member = squad.find((m) => m.user_id === recipe.user_id)?.profile;
  const byCoach = Boolean((recipe as { by_coach?: boolean }).by_coach);
  const author = byCoach ? { display_name: "Baddy", avatar_path: null } : member;
  const authorAvatar = byCoach ? "/brand/baddy.jpg" : await signedUrl("avatars", member?.avatar_path);
  const reactions = (reactionRows ?? []) as Pick<PostReaction, "user_id" | "reaction">[];
  const counts: Partial<Record<ReactionKey, number>> = {};
  for (const r of reactions) counts[r.reaction] = (counts[r.reaction] ?? 0) + 1;
  const mine = reactions.find((r) => r.user_id === ctx.userId)?.reaction ?? null;
  const isOwner = recipe.user_id === ctx.userId;
  const ingredients = (recipe.ingredients ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
  // Any member may give a recipe without an own photo an AI photo.
  const canAi = aiImagesAvailable() && (!recipe.image_path || Boolean(recipe.image_ai));

  return (
    <div className="mx-auto w-full max-w-lg pb-6">
      <div data-hero className="relative z-[35] overflow-hidden rounded-b-[44px] bg-ink-2" style={{ height: `calc(var(--sat) + ${image ? 470 : 280}px)` }}>
        {image ? (
          <Image src={image} alt={recipe.title} fill priority sizes="(max-width: 512px) 100vw, 512px" className="object-cover" unoptimized />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <ChefHat className="h-12 w-12 text-paper/50" strokeWidth={1.2} aria-hidden />
            {canAi && justCreated(recipe.created_at) ? <PhotoPending /> : null}
          </div>
        )}
        <span className="hero-shade absolute inset-0" aria-hidden />
        <div className="absolute inset-x-5 flex items-center justify-between" style={{ top: "calc(var(--sat) + 14px)" }}>
          <Link href="/kitchen" className="frost flex h-11 w-11 items-center justify-center rounded-full text-paper" aria-label="Terug naar Kitchen">
            <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={1.6} />
          </Link>
          <div className="flex gap-2">
            {isOwner ? (
              <Link href={`/kitchen/${recipe.id}/edit`} className="frost flex h-11 w-11 items-center justify-center rounded-full text-paper" aria-label="Recept bewerken">
                <Pencil className="h-4 w-4" strokeWidth={1.6} />
              </Link>
            ) : null}
            <FavoriteButton recipeId={recipe.id} favorite={Boolean(favRow)} large />
          </div>
        </div>
        <div className="absolute inset-x-5 bottom-7">
          <div className="flex items-center gap-2">
            {recipe.category ? <p className="text-[13px] text-paper/90">{recipe.category}</p> : null}
            {image && recipe.image_ai ? <AiBadge /> : null}
          </div>
          <h1 className="mt-1 text-balance font-display text-[40px] leading-[1.02] text-paper">{recipe.title}</h1>
        </div>
      </div>

      <Page className="space-y-5 pt-4">
        <div className="flex items-center gap-3">
          <Avatar name={author?.display_name ?? "Lid"} src={authorAvatar} size="sm" />
          <div className="flex-1 text-sm">
            <p className="text-[14px] font-medium">{author?.display_name ?? "Lid"}</p>
            <p className="text-xs text-muted">{formatDateTimeNl(recipe.created_at, ctx.challenge.timezone)}</p>
          </div>
          {recipe.protein_grams != null ? (
            <span className="soft rounded-full px-3 py-1.5 text-xs font-medium">
              ±{recipe.protein_grams} g eiwit
            </span>
          ) : null}
        </div>

        {canAi ? <AiPhotoButton recipeId={recipe.id} hasAiPhoto={Boolean(image && recipe.image_ai)} /> : null}

        {recipe.description ? <p className="text-[15px] leading-relaxed text-text/90">{recipe.description}</p> : null}

        <RecipeReactions recipeId={recipe.id} state={{ counts, mine }} />

        {ingredients.length > 0 ? (
          <section>
            <SectionTitle>Ingrediënten</SectionTitle>
            <Card>
              <ul className="space-y-2">
                {ingredients.map((line, i) => (
                  <li key={i} className="flex gap-3 text-[15px]">
                    <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-ice" aria-hidden />
                    <span>{line.replace(/^[-*•]\s*/, "")}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </section>
        ) : null}

        {recipe.instructions ? (
          <section>
            <SectionTitle>Bereiding</SectionTitle>
            <Card>
              <p className="whitespace-pre-line text-[15px] leading-relaxed">{recipe.instructions}</p>
            </Card>
          </section>
        ) : null}

        {recipe.source_url ? (
          <a href={recipe.source_url} target="_blank" rel="noopener noreferrer nofollow" className="soft flex items-center gap-2 rounded-full px-4 py-2.5">
            <ExternalLink className="h-4 w-4 shrink-0 text-ink" strokeWidth={1.7} aria-hidden />
            <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink">Origineel op {sourceLabel(recipe.source_url)}</span>
          </a>
        ) : null}

        {isOwner ? <DeleteRecipeButton recipeId={recipe.id} /> : null}
      </Page>
    </div>
  );
}

export default function RecipePage({ params }: PageProps<"/kitchen/[id]">) {
  return (
    <Suspense fallback={<HeroSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}

export const metadata = { title: "Recept" };
