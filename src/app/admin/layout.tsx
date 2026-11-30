import type { Metadata } from "next";
import Image from "next/image";
import AdminLayoutShell from "@/components/admin/AdminLayoutShell";

export const metadata: Metadata = {
  title: "Executive Enclave Portal | HOROLOGE ROYALE",
  description: "Secure management console for luxury timepiece inventory, orders, and concierge requests.",
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="admin-panel relative min-h-screen h-screen flex flex-col md:flex-row w-full max-w-full min-w-0 overflow-hidden bg-[#EFE6DC] text-[#2C241E] font-sans antialiased selection:bg-[#DFD2C2] selection:text-[#2C241E]">
      {/* Background Editorial Canvas Texture & Atmospheric Staging */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <Image
          src="/assets/admin-canvas-bg.jpg"
          alt="Warm sand linen background texture"
          fill
          priority
          className="object-cover object-bottom opacity-35"
        />
        {/* Soft Ambient Radial Blur Lights */}
        <div className="absolute top-0 right-1/4 w-[600px] h-[400px] rounded-full bg-[#FFF7EE]/70 blur-3xl" />
        <div className="absolute bottom-0 left-10 w-[500px] h-[500px] rounded-full bg-[#E5D5C5]/60 blur-3xl" />
      </div>

      <AdminLayoutShell>{children}</AdminLayoutShell>
    </div>
  );
}
