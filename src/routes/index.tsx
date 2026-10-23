import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  ssr: false,
  beforeLoad: () => {
    throw redirect({ to: "/dashboard" });
  },
  head: () => ({
    meta: [
      { title: "SmartBiz SA — Small business money tracker" },
      { name: "description", content: "Track sales, expenses and profit in Rand for your South African small business." },
      { property: "og:title", content: "SmartBiz SA" },
      { property: "og:description", content: "Sales, expenses and profit in Rand — built for SA small businesses." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});
