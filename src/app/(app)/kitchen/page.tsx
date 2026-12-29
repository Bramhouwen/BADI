import { Suspense } from "react";
import { MissingPhotos } from "@/components/kitchen/ai-photo";
import { aiImagesAvailable } from "@/lib/recipe-image";
import Link from "next/link";
import { getSquad, requireContext } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { signedUrlMap } from "@/lib/storage";
import { PhotoHero } from "@/components/ui/photo-hero";
import { Page } from "@/components/ui/page";
import { AskBaddyLink, BADDY_AVATAR_SRC } from "@/components/coach/ask-baddy";
import { RECIPE_CATEGORIES, RECIPE_CATEGORY_LABELS, type RecipeCategory } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { ArrowRight, ChefHat, Heart, Link2 } from "lucide-react";
import { HeroSkeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { Fab } from "@/components/app/fab";
import { RealtimeRefresher } from "@/components/app/realtime-refresher";
import { RecipeCard } from "./recipe-card";
import type { Recipe } from "@/lib/types";

export const metadata = { title: "Kitchen" };

type Filter = "all" | "favorites" | RecipeCategory;

async function Content({ searchParams }: { searchParams: Promise<{ filter?: string | string[] }> }) {
  const sp = await searchParams;
  const raw = typeof sp.filter === "string" ? sp.filter : "all";
  const filter: Filter = raw === "favorites" || (RECIPE_CATEGORIES as readonly string[]).includes(raw) ? (raw as Filter) : "all";
  const ctx = await requireContext();
  const supabase = await createClient();
  const [squad, { data: recipeRows }, { data: favRows }] = await Promise.all([
    getSquad(ctx.challenge.id),
    supabase.from("recipes").select("*").eq("challenge_id", ctx.challenge.id).order("created_at", { ascending: false }),
    supabase.from("recipe_favorites").select("recipe_id").eq("user_id", ctx.userId),
  ]);
  const favorites = new Set((favRows ?? []).map((f) => f.recipe_id as string));
  const all = (recipeRows ?? []) as Recipe[];
  const recipes = filter === "favorites" ? all.filter((r) => favorites.has(r.id)) : filter === "all" ? all : all.filter((r) => r.category === filter);
  const [images, avatars] = await Promise.all([
    signedUrlMap("recipes", recipes.map((r) => r.image_path).filter((p): p is string => Boolean(p))),
    signedUrlMap("avatars", squad.map((m) => m.profile.avatar_path).filter((p): p is string => Boolean(p))),
  ]);
  const memberOf = (id: string) => squad.find((m) => m.user_id === id)?.profile;

  return (
    <Page>
      <RealtimeRefresher channel={`kitchen:${ctx.challenge.id}`} tables={["recipes"]} />
      <PhotoHero src="/photos/leven/kitchen.jpg" position="50% 60%" height={360} title="Kitchen" subtitle="Recepten van de squad." className="mb-5">
      <div className="space-y-2">
        <AskBaddyLink question="Maak een recept zonder toegevoegde suikers voor " label="Laat Baddy een recept maken" />
        <Link href="/kitchen/import" className="glass flex items-center gap-3 rounded-[18px] py-2 pl-2 pr-3.5 hover:bg-blush/40">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blush">
            <Link2 className="h-4 w-4 text-ink" strokeWidth={1.7} aria-hidden />
          </span>
          <span className="min-w-0 flex-1 text-[13.5px] font-medium text-text">Recept importeren van link of screenshot</span>
          <ArrowRight className="h-4 w-4 shrink-0 text-muted" strokeWidth={1.7} />
        </Link>
      </div>
      </PhotoHero>
      {aiImagesAvailable() ? <MissingPhotos count={all.filter((r) => !r.image_path).length} /> : null}
      <div className="no-scrollbar -mx-5 mb-4 flex gap-2 overflow-x-auto px-5 pb-1" role="tablist" aria-label="Filter">
        {(
          [
            ["all", "Alles"],
            ...RECIPE_CATEGORIES.map((c) => [c, RECIPE_CATEGORY_LABELS[c]] as const),
            ["favorites", "Favorieten"],
          ] as const
        ).map(([key, label]) => {
          const active = filter === key;
          return (
            <Link
              key={key}
              role="tab"
              aria-selected={active}
              href={key === "all" ? "/kitchen" : `/kitchen?filter=${key}`}
              className={cn(
                "shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-[13px] font-medium transition",
                active ? "espresso shadow-none" : "soft hover:bg-blush-2",
              )}
            >
              {label}
            </Link>
          );
        })}
      </div>

      {recipes.length === 0 ? (
        filter === "favorites" ? (
          <EmptyState icon={Heart} title="Nog geen favorieten" body="Tik op het hartje bij een recept om het hier te bewaren." />
        ) : filter !== "all" ? (
          <EmptyState icon={ChefHat} title={`Nog geen ${RECIPE_CATEGORY_LABELS[filter].toLowerCase()}`} body="Deel het eerste recept in deze categorie." />
        ) : (
          <EmptyState
            icon={ChefHat}
            title="De keuken is nog leeg"
            body="Deel het eerste recept. Een foto en een naam zijn genoeg."
            action={
              <Link href="/kitchen/new">
                <Button>Recept toevoegen</Button>
              </Link>
            }
          />
        )
      ) : (
        <ul className="grid grid-cols-2 gap-x-3 gap-y-5">
          {recipes.map((r) => {
            const author = memberOf(r.user_id);
            return (
              <li key={r.id}>
                <RecipeCard
                  recipe={{ id: r.id, title: r.title, category: r.category, image_ai: r.image_ai }}
                  imageUrl={r.image_path ? images.get(r.image_path) ?? null : null}
                  author={
                    r.by_coach
                      ? { name: "Baddy", avatar: BADDY_AVATAR_SRC }
                      : { name: author?.display_name ?? "Lid", avatar: author?.avatar_path ? avatars.get(author.avatar_path) ?? null : null }
                  }
                  favorite={favorites.has(r.id)}
                />
              </li>
            );
          })}
        </ul>
      )}
      <Fab href="/kitchen/new" label="Recept toevoegen" />
    </Page>
  );
}

export default function KitchenPage({ searchParams }: PageProps<"/kitchen">) {
  return (
    <Suspense fallback={<HeroSkeleton />}>
      <Content searchParams={searchParams} />
    </Suspense>
  );
}
