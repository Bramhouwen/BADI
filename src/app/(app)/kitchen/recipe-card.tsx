"use client";

import Link from "next/link";
import { AiBadge } from "@/components/kitchen/ai-photo";
import Image from "next/image";
import { useOptimistic, useTransition } from "react";
import { Heart, ChefHat } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { Avatar } from "@/components/ui/avatar";
import { toggleFavorite } from "@/app/actions/recipes";
import { cn, firstName } from "@/lib/utils";

export function FavoriteButton({ recipeId, favorite, className, large }: { recipeId: string; favorite: boolean; className?: string; large?: boolean }) {
  const [pending, start] = useTransition();
  const reduce = useReducedMotion();
  const [opt, setOpt] = useOptimistic(favorite, (_prev: boolean, next: boolean) => next);
  return (
    <motion.button
      type="button"
      aria-pressed={opt}
      aria-label={opt ? "Verwijder uit favorieten" : "Bewaar als favoriet"}
      disabled={pending}
      whileTap={reduce ? undefined : { scale: 0.85 }}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        start(async () => {
          setOpt(!opt);
          await toggleFavorite(recipeId, !opt);
        });
      }}
      className={cn(
        "flex items-center justify-center rounded-full transition",
        large ? "frost h-11 w-11 text-paper" : "frost-light h-10 w-10 text-ink",
        className,
      )}
    >
      <motion.span animate={opt && !reduce ? { scale: [1, 1.3, 1] } : { scale: 1 }} transition={{ duration: 0.3 }}>
        <Heart strokeWidth={1.6} className={cn(large ? "h-5 w-5" : "h-4.5 w-4.5", opt && (large ? "fill-paper text-paper" : "fill-ink text-ink"))} />
      </motion.span>
    </motion.button>
  );
}

export function RecipeCard({
  recipe,
  imageUrl,
  author,
  favorite,
}: {
  recipe: { id: string; title: string; category: string | null; image_ai?: boolean };
  imageUrl: string | null;
  author: { name: string; avatar: string | null };
  favorite: boolean;
}) {
  return (
    <Link href={`/kitchen/${recipe.id}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[24px] bg-blush">
        {imageUrl ? (
          <Image src={imageUrl} alt={recipe.title} fill sizes="(max-width: 512px) 50vw, 240px" className="object-cover transition-transform duration-300 group-hover:scale-[1.03]" unoptimized />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#efe9df] to-[#e4ddcc]">
            <ChefHat className="h-10 w-10 text-ink/45" strokeWidth={1.3} aria-hidden />
          </div>
        )}
        {recipe.category ? (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-paper/85 px-2.5 py-1 text-[12px] font-medium text-ink backdrop-blur">{recipe.category}</span>
        ) : null}
        {imageUrl && recipe.image_ai ? <AiBadge className="absolute bottom-2.5 left-2.5" /> : null}
        <FavoriteButton recipeId={recipe.id} favorite={favorite} className="absolute right-2.5 top-2.5" />
      </div>
      <p className="mt-2 line-clamp-2 px-0.5 font-display text-[20px] leading-[1.1] text-ink">{recipe.title}</p>
      <div className="mt-1 flex items-center gap-1.5 px-0.5">
        <Avatar name={author.name} src={author.avatar} size="xs" className="h-5 w-5 text-[12px] ring-0" />
        <span className="text-[12px] text-muted">{firstName(author.name)}</span>
      </div>
    </Link>
  );
}
