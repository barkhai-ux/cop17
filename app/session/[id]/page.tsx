import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import { SessionView } from "@/app/components/session-view";

export async function generateMetadata(
  props: PageProps<"/session/[id]">,
): Promise<Metadata> {
  const { id } = await props.params;
  const event = await fetchQuery(api.public.getEvent, { eventId: id });
  return {
    title: event
      ? `${event.title} — COP17 Water Day`
      : "Session — COP17 Water Day",
    description: event?.aim ?? event?.description,
  };
}

export default async function Page(props: PageProps<"/session/[id]">) {
  const { id } = await props.params;
  const event = await fetchQuery(api.public.getEvent, { eventId: id });
  if (!event) notFound();

  return (
    <Suspense>
      <SessionView id={id} />
    </Suspense>
  );
}
