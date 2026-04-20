export type ArchitecturePrinciple = {
  description: string;
  title: string;
};

export type WorkspaceLane = {
  admissionRule: string;
  name: string;
  namingRule: string;
  path: string;
  purpose: string;
};

export type TeamBoundary = {
  collaborationSurface: string;
  mission: string;
  name: string;
  owns: string;
};

export type NextAppBoundary = {
  name: string;
  owner: string;
  path: string;
  rule: string;
};

export type NamingConvention = {
  example: string;
  pattern: string;
  scope: string;
  why: string;
};

export type ServiceCatalogEntry = {
  extractionTrigger: string;
  interfaceModel: string;
  mode: string;
  name: string;
  owner: string;
  purpose: string;
};

export const architecturePrinciples: ArchitecturePrinciple[] = [
  {
    title: "Monorepo for shared governance",
    description:
      "Semua app, package, contract, dan infrastructure hidup dalam satu workspace supaya perubahan lintas capability tetap atomik dan mudah diaudit.",
  },
  {
    title: "Microservice only for real boundaries",
    description:
      "Service dipisah ketika ada kebutuhan deployment, scaling, security domain, atau SLA yang berbeda. Bukan karena sekadar ingin banyak repo atau banyak container.",
  },
  {
    title: "Thin channels, strong capabilities",
    description:
      "Folder `apps/*` hanya mengomposisi journey channel. Logic domain dipusatkan di capability package atau service boundary agar tidak menyebar ke route.",
  },
  {
    title: "Contracts before extraction",
    description:
      "Sebelum capability dipindah ke service mandiri, contract, env naming, ownership, dan observability harus sudah stabil di monorepo.",
  },
];

export const workspaceLanes: WorkspaceLane[] = [
  {
    name: "Apps",
    path: "apps/*",
    purpose: "Deployable channel apps atau BFF yang berorientasi user journey.",
    namingRule: "<domain>-<channel> atau <channel> bila domain tunggal.",
    admissionRule:
      "Route tetap tipis, jangan simpan domain logic berat atau persistence concern di sini.",
  },
  {
    name: "Packages",
    path: "packages/*",
    purpose:
      "Library reusable, contract, config preset, dan capability yang masih embedded di monorepo.",
    namingRule: "@repo/<domain>-<artifact>.",
    admissionRule:
      "Masuk ke package bila dipakai lebih dari satu module atau sengaja disiapkan untuk extraction path.",
  },
  {
    name: "Services",
    path: "services/*",
    purpose:
      "Deployable microservice dengan owner, contract, build, dan operability yang jelas.",
    namingRule: "<domain>-svc.",
    admissionRule:
      "Buat service baru hanya saat ada alasan operasional nyata: isolasi blast radius, scale, security, atau release cadence.",
  },
  {
    name: "Infra",
    path: "infra/*",
    purpose:
      "Provisioning dan bootstrap platform dependency lintas app/service.",
    namingRule: "<platform> atau <domain>-<platform>.",
    admissionRule:
      "Tidak boleh berisi logic produk. Infra hanya menyediakan runtime capability.",
  },
  {
    name: "Docs",
    path: "docs/*",
    purpose:
      "ADR, governance evidence, standard, dan playbook yang menjelaskan kenapa boundary dibuat.",
    namingRule: "kebab-case markdown file.",
    admissionRule:
      "Setiap keputusan lintas team atau lintas service harus punya dokumentasi operasional yang bisa direview.",
  },
];

export const teamBoundaries: TeamBoundary[] = [
  {
    name: "Customer Experience",
    mission: "Mengelola channel, page composition, dan user journey.",
    owns: "`apps/web` dan integrasi UI ke capability package.",
    collaborationSurface:
      "Mengonsumsi contract dari Identity & Access tanpa menyalin logic auth ke route/page.",
  },
  {
    name: "Merchant Operations",
    mission:
      "Memiliki fixed catalog kategori merchant, workflow usulan kategori, dan review onboarding merchant.",
    owns:
      "`packages/merchant-ops`, `packages/merchant-ops-contract`, `services/merchant-ops-svc`, dan route BFF merchant di `apps/web/src/app/api/merchant-*/**`.",
    collaborationSurface:
      "Menyediakan contract backend untuk Customer Experience tanpa memindahkan interaction logic ke package domain.",
  },
  {
    name: "Identity & Access",
    mission:
      "Memiliki autentikasi, session policy, OIDC integration, dan jalur ekstraksi identity service.",
    owns: "`packages/identity-auth` dan kandidat `services/identity-svc` di fase berikutnya.",
    collaborationSurface:
      "Menyediakan capability server-side yang stabil untuk channel app dan policy team.",
  },
  {
    name: "Platform Engineering",
    mission:
      "Menjaga monorepo ergonomics, CI/CD, templates, dan bootstrap environment.",
    owns: "`packages/architecture`, workspace tooling, Docker/Compose, dan `apps/docs`.",
    collaborationSurface:
      "Memberi guardrail lintas team tanpa mengambil ownership domain produk.",
  },
  {
    name: "Trust & Compliance",
    mission:
      "Mengawal kontrol keamanan, privacy evidence, retention, dan approval trail.",
    owns: "`docs/compliance/*` dan review untuk perubahan auth/infra yang governed.",
    collaborationSurface:
      "Mereview evidence dan control impact, bukan mengimplementasikan logic aplikasi.",
  },
];

export const nextAppBoundaries: NextAppBoundary[] = [
  {
    name: "Route entrypoints",
    path: "apps/web/src/app/**",
    owner: "Customer Experience",
    rule:
      "Hanya untuk layout, page, metadata, dan route handler. Route harus tipis dan mengomposisi feature atau capability yang sudah punya owner jelas.",
  },
  {
    name: "Feature slices",
    path: "apps/web/src/features/**",
    owner: "Customer Experience",
    rule:
      "UI, client state, dan helper berada di boundary feature bernama seperti `storefront`, `catalog`, `cart`, `home`, `merchant-onboarding`, `experience-ui`, `merchant-operations-console`, `orders`, dan `observability`.",
  },
  {
    name: "Merchant capability",
    path: "packages/merchant-ops/**",
    owner: "Merchant Operations",
    rule:
      "Fixed catalog kategori merchant dan helper domain yang tetap embedded berada di package ini; contract lintas runtime berada di `packages/merchant-ops-contract`, sedangkan runtime operasional berada di `services/merchant-ops-svc`.",
  },
  {
    name: "App config",
    path: "apps/web/src/config/**",
    owner: "Customer Experience",
    rule:
      "Menyimpan metadata, navigation model, dan constant yang aman untuk app composition tanpa mencampur domain internals.",
  },
  {
    name: "Identity capability",
    path: "packages/identity-auth/**",
    owner: "Identity & Access",
    rule:
      "OIDC, PKCE, token verification, dan session lifecycle tidak tinggal di feature Next.js; app hanya mengonsumsi contract-nya.",
  },
  {
    name: "Shared presentation",
    path: "packages/ui/**",
    owner: "Shared UI / Docs Shell",
    rule:
      "Hanya untuk presentation primitive yang benar-benar reusable lintas app. Tidak boleh memuat auth, infra, atau app-local state.",
  },
];

export const namingConventions: NamingConvention[] = [
  {
    scope: "App",
    pattern: "<domain>-<channel>",
    example: "identity-web, docs-portal",
    why: "Membedakan domain dari channel sehingga roadmap multi-channel tidak rancu.",
  },
  {
    scope: "Service",
    pattern: "<domain>-svc",
    example: "identity-svc",
    why: "Mudah dibedakan dari app dan package saat dipakai di CI, observability, dan deployment manifest.",
  },
  {
    scope: "Workspace package",
    pattern: "@repo/<domain>-<artifact>",
    example: "@repo/identity-auth, @repo/merchant-ops, @repo/architecture",
    why: "Nama package langsung menunjukkan bounded context dan bentuk artefaknya.",
  },
  {
    scope: "Feature folder",
    pattern: "kebab-case noun",
    example: "home, access-audit, account-settings",
    why: "Konsisten untuk folder route dan feature slice tanpa camelCase drift.",
  },
  {
    scope: "Environment variable",
    pattern: "<CONTEXT>_<PURPOSE>",
    example: "KEYCLOAK_PUBLIC_URL, AUTH_SESSION_MAX_AGE_SECONDS",
    why: "Konfigurasi mudah di-scan, dibatasi konteksnya, dan aman untuk governance review.",
  },
  {
    scope: "Domain event / topic",
    pattern: "<domain>.<aggregate>.<event>",
    example: "identity.session.created",
    why: "Siap dipakai jika capability dipromosikan ke async integration antar service.",
  },
];

export const serviceCatalog: ServiceCatalogEntry[] = [
  {
    name: "web",
    owner: "Customer Experience",
    mode: "Channel app / BFF",
    purpose:
      "Entry point user dan komposisi flow. Hanya menyimpan orchestration untuk experience layer.",
    interfaceModel: "HTTP page routes + route handlers",
    extractionTrigger:
      "Tetap di `apps/web` selama behavior-nya murni channel-specific dan tidak butuh release cadence terpisah.",
  },
  {
    name: "identity-auth",
    owner: "Identity & Access",
    mode: "Embedded capability package",
    purpose:
      "Menyatukan config auth, OIDC verification, dan session handling di boundary yang bisa diekstrak.",
    interfaceModel: "Workspace package consumed by BFF",
    extractionTrigger:
      "Naik menjadi `services/identity-svc` ketika ada kebutuhan operasional nyata seperti consumer runtime tambahan, kebutuhan scale, atau secret/isolation boundary mandiri.",
  },
  {
    name: "merchant-ops",
    owner: "Merchant Operations",
    mode: "Internal microservice + contract package",
    purpose:
      "Menjalankan onboarding merchant, katalog kategori, review usulan kategori, dan boundary backend merchant ops melalui service terpisah dengan contract workspace yang stabil.",
    interfaceModel:
      "HTTP service consumed by thin Next.js BFF routes + workspace contract package",
    extractionTrigger:
      "Sudah diekstrak ke `services/merchant-ops-svc`; langkah berikutnya adalah memperkuat observability, data isolation, dan operability boundary.",
  },
  {
    name: "order-management",
    owner: "Customer Experience",
    mode: "Embedded capability package",
    purpose:
      "Menyimpan persistence order, payment authorization, dan inventory reservation berbasis Postgres yang dipakai checkout flow.",
    interfaceModel: "Workspace package consumed by web app and workflow activities",
    extractionTrigger:
      "Tetap embedded untuk saat ini; naik menjadi service mandiri saat ada runtime consumer ketiga atau order lifecycle membutuhkan release cadence/SLA yang terpisah.",
  },
  {
    name: "checkout-orchestration",
    owner: "Customer Experience",
    mode: "Embedded capability package",
    purpose:
      "Menjalankan saga checkout berbasis Temporal untuk reserve inventory, authorize payment, create order, dan compensation path.",
    interfaceModel: "Workspace package consumed by Next.js route and Temporal worker",
    extractionTrigger:
      "Dipromosikan ke service terpisah saat orchestration worker butuh scale, deploy cadence, atau operability boundary sendiri.",
  },
  {
    name: "docs",
    owner: "Platform Engineering",
    mode: "Internal enablement app",
    purpose:
      "Portal arsitektur dan governance yang menarik data dari source of truth package.",
    interfaceModel: "Static or server-rendered documentation app",
    extractionTrigger:
      "Tetap app terpisah; tidak perlu dipecah menjadi service kecuali menjadi platform knowledge product mandiri.",
  },
  {
    name: "keycloak",
    owner: "Identity & Access",
    mode: "External platform dependency",
    purpose:
      "Identity provider yang saat ini dibootstrap lewat infra monorepo, tetapi bukan domain logic bisnis internal.",
    interfaceModel: "OIDC/OAuth provider",
    extractionTrigger:
      "Dikelola sebagai platform service; jangan dicampur dengan code capability aplikasi internal.",
  },
  {
    name: "temporal",
    owner: "Platform Engineering",
    mode: "External platform dependency",
    purpose:
      "Workflow engine untuk saga orchestration dan durable execution ketika transaksi lintas capability membutuhkan retry, timeout, atau compensation.",
    interfaceModel: "Temporal gRPC endpoint + Web UI",
    extractionTrigger:
      "Tetap sebagai platform dependency; workflow dan worker domain baru dibuat saat saga lintas boundary benar-benar dibutuhkan.",
  },
];

export const architectureSummary = {
  title: "Hybrid Monorepo + Microservice Operating Model",
  description:
    "Monorepo dipakai sebagai control plane untuk code, contract, governance, dan developer experience. Microservice dipakai selektif saat capability membutuhkan isolasi operasional yang nyata.",
  metrics: [
    {
      label: "Architecture principles",
      value: String(architecturePrinciples.length),
    },
    { label: "Workspace lanes", value: String(workspaceLanes.length) },
    { label: "Team boundaries", value: String(teamBoundaries.length) },
    { label: "Naming rules", value: String(namingConventions.length) },
  ],
} as const;
