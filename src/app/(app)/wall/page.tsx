import { Suspense } from "react";
import Link from "next/link";
import { requireContext } from "@/lib/data";
import { PhotoHero } from "@/components/ui/photo-hero";
import { Page } from "@/components/ui/page";
import { HeroSkeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { Fab } from "@/components/app/fab";
import { Camera } from "lucide-react";
import { RealtimeRefresher } from "@/components/app/realtime-refresher";
import { PostCard } from "./post-card";
import { loadPosts } from "./wall-data";
import { PostedToast } from "./posted-toast";

export const metadata = { title: "The Wall" };

async function Content() {
  const ctx = await requireContext();
  const posts = await loadPosts(ctx, { limit: 60 });
  return (
    <Page>
      <RealtimeRefresher channel={`wall:${ctx.challenge.id}`} tables={["wall_posts", "post_reactions"]} />
      <PostedToast />
      <PhotoHero src="/photos/leven/wall.jpg" position="50% 60%" height={320} title="The Wall" subtitle="Alleen zichtbaar voor de squad." back="/squad" className="mb-5" />
      {posts.length === 0 ? (
        <EmptyState
          icon={Camera}
          title="Nog geen momenten"
          body="Plaats een foto, een bijschrift is optioneel."
          action={
            <Link href="/wall/new">
              <Button>Eerste foto plaatsen</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {posts.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
        </div>
      )}
      <Fab href="/wall/new" label="Foto plaatsen" />
    </Page>
  );
}

export default function WallPage() {
  return (
    <Suspense fallback={<HeroSkeleton />}>
      <Content />
    </Suspense>
  );
}
