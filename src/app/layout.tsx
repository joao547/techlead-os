import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TechLead OS",
  description: "Gestão de pessoas, indisponibilidades e atividades",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
