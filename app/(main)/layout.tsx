import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI Chat Assistant",
  description: "Internal AI assistant with tool calling support",
};

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="min-h-screen bg-background text-foreground">{children}</div>;
}
