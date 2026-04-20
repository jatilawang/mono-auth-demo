import type { Metadata } from "next";
import {
  architecturePrinciples,
  architectureSummary,
  namingConventions,
  nextAppBoundaries,
  serviceCatalog,
  teamBoundaries,
  workspaceLanes,
} from "@repo/architecture";

type SiteLink = {
  href: string;
  label: string;
  variant: "primary" | "secondary";
};

type SiteMetric = {
  label: string;
  value: string;
};

type SiteCard = {
  code?: string;
  description: string;
  meta?: string;
  title: string;
};

type SiteSection = {
  cards: SiteCard[];
  description: string;
  eyebrow: string;
  id: string;
  title: string;
};

export const siteConfig = {
  name: "docs",
  productName: "Architecture Portal",
  eyebrow: "Hybrid Monorepo + Microservice",
  title: architectureSummary.title,
  description: architectureSummary.description,
  links: <SiteLink[]>[
    {
      label: "Operating model",
      href: "/#operating-model",
      variant: "primary",
    },
    {
      label: "Next.js boundaries",
      href: "/#nextjs-boundaries",
      variant: "secondary",
    },
  ],
  metrics: <SiteMetric[]>architectureSummary.metrics.map((metric) => ({
    label: metric.label,
    value: metric.value,
  })),
  sections: <SiteSection[]>[
    {
      id: "operating-model",
      eyebrow: "Operating Model",
      title:
        "Monorepo dipakai untuk control plane, microservice dipakai saat isolation boundary memang dibutuhkan.",
      description:
        "Prinsip inti ini menjadi pagar keputusan supaya tim tidak perlu menebak kapan menambah package, kapan menambah service, dan kapan cukup merapikan boundary yang sudah ada.",
      cards: architecturePrinciples.map((principle) => ({
        title: principle.title,
        description: principle.description,
      })),
    },
    {
      id: "nextjs-boundaries",
      eyebrow: "Next.js Boundaries",
      title:
        "App Router dipakai sebagai shell tipis, sedangkan state dan UI diletakkan di feature slice yang punya owner jelas.",
      description:
        "Boundary ini mencegah `apps/web` berubah menjadi route-first sprawl dan menjaga integrasi auth tetap keluar dari layer experience.",
      cards: nextAppBoundaries.map((boundary) => ({
        title: boundary.name,
        code: boundary.path,
        description: boundary.rule,
        meta: `Owner: ${boundary.owner}`,
      })),
    },
    {
      id: "workspace-lanes",
      eyebrow: "Workspace Lanes",
      title:
        "Setiap lane punya admission rule, jadi repo tumbuh dengan boundary yang konsisten.",
      description:
        "Aturan penempatan dibuat eksplisit supaya file baru tidak bergantung pada ingatan reviewer tertentu atau interpretasi per tim.",
      cards: workspaceLanes.map((lane) => ({
        title: lane.name,
        description: lane.purpose,
        meta: `${lane.path} · Naming: ${lane.namingRule} · ${lane.admissionRule}`,
      })),
    },
    {
      id: "team-boundaries",
      eyebrow: "Team Boundaries",
      title:
        "Ownership dipisahkan berdasarkan capability, bukan berdasarkan siapa yang paling dulu menyentuh file.",
      description:
        "Mission, ownership, dan collaboration surface didokumentasikan di satu model supaya approval dan evolusi boundary lebih mudah direview.",
      cards: teamBoundaries.map((team) => ({
        title: team.name,
        description: team.mission,
        meta: `Owns: ${team.owns} · ${team.collaborationSurface}`,
      })),
    },
    {
      id: "naming-system",
      eyebrow: "Naming System",
      title:
        "Nama artefak harus memperjelas domain, bentuk deployability, dan alasan penempatannya.",
      description:
        "Naming convention yang stabil menurunkan beban baca di code search, CI, dan review lintas tim karena bentuk artefaknya sudah terlihat dari namanya.",
      cards: namingConventions.map((rule) => ({
        title: rule.scope,
        code: rule.pattern,
        description: rule.why,
        meta: `Contoh: ${rule.example}`,
      })),
    },
    {
      id: "service-catalog",
      eyebrow: "Service Catalog",
      title:
        "Capability diposisikan sesuai bentuknya sekarang, sekaligus jelas kapan harus diekstrak.",
      description:
        "Catalog ini membuat mode runtime, owner, interface, dan extraction trigger terbaca dari satu tempat alih-alih tersebar di README dan diskusi.",
      cards: serviceCatalog.map((service) => ({
        title: service.name,
        description: service.purpose,
        meta: `${service.mode} · Owner: ${service.owner} · Interface: ${service.interfaceModel} · ${service.extractionTrigger}`,
      })),
    },
  ],
} as const;

export const siteMetadata: Metadata = {
  title: `${siteConfig.productName} | Mono`,
  description: siteConfig.description,
};
