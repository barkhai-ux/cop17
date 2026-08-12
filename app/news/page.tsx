import type { Metadata } from "next";
import { PublicDashboard } from "../components/public-dashboard";

export const metadata: Metadata = {
  title: "News — UNCCD COP17 Ulaanbaatar 2026",
  description:
    "Mongolia at UNCCD COP17: the ger pavilion, and the programme of Deputy Prime Minister N.Nomtoibayar across the conference.",
};

/**
 * The same dashboard the programme uses, opened on the newsroom — so a link
 * to the news lands in the section, and the tabs move between the two
 * without a page load from then on.
 */
export default function Page() {
  return <PublicDashboard initialSection="news" />;
}
