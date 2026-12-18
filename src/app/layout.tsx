import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "GEN-OMIC LAB ULTRA · Laboratorio de genética médica",
  description: "Simulador procedural de casos clínicos, pedigrí, biología molecular, diagnóstico y consejo genético para estudiantes de ciencias de la salud.",
};

export const viewport: Viewport = {
  themeColor: "#071016",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
