# GitHub Bootstrap

Dokumen ini mencatat bootstrap repository GitHub dan boundary tim formal untuk org `jatilawang`.

## Target Repository

- Repository: `jatilawang/mono-auth-demo`
- Visibility default: `private`
- Default branch: `main`
- Source of truth ownership:
  - `.github/CODEOWNERS`
  - `docs/team-boundaries.md`
  - `docs/architecture/team-boundaries.md`

## Team Topologies Structure

Parent team dipakai untuk mengelompokkan topology. Ownership formal dan akses repo dipasang di child team.

| Parent team | Child team | Team topology | Recommended repo permission | Responsibility |
| --- | --- | --- | --- | --- |
| `stream-aligned` | `customer-experience` | Stream-aligned | `maintain` | Channel web buyer/seller journey, katalog, store-management app-local |
| `stream-aligned` | `merchant-operations` | Stream-aligned | `maintain` | Merchant onboarding policy, reviewer workflow, merchant ops service |
| `stream-aligned` | `checkout-orders` | Stream-aligned | `maintain` | Checkout flow, orchestration, order persistence |
| `complicated-subsystem` | `identity-platform` | Complicated-subsystem | `maintain` | OIDC, PKCE, callback, session lifecycle, Keycloak contract |
| `platform` | `platform-engineering` | Platform | `admin` | CI, Docker, workspace tooling, repo guardrails, CODEOWNERS |
| `enabling` | `trust-compliance` | Enabling | `push` | Security/privacy guidance, evidence, governance docs |
| `enabling` | `shared-ui` | Enabling | `push` | UI primitives dan docs shell tanpa domain logic |

## Boundary Rules

- Child team di atas adalah slug yang dipakai di `.github/CODEOWNERS`.
- Parent team dipakai untuk navigasi org dan menegaskan struktur Team Topologies, bukan approval gate utama.
- Bila muncul domain runtime baru dengan SLA dan release cadence berbeda, buat child team baru dan ubah `CODEOWNERS` serta dokumen boundary dalam PR yang sama.
- Enabling team tidak boleh mengambil ownership permanen atas domain stream-aligned.

## Bootstrap Commands

Command di bawah ini adalah bentuk yang dipakai saat bootstrap awal dengan `gh`.

```sh
gh api --method POST orgs/jatilawang/repos -f name='mono-auth-demo' -F private=true

gh api --method POST orgs/jatilawang/teams -f name='stream-aligned' -f privacy=closed
gh api --method POST orgs/jatilawang/teams -f name='complicated-subsystem' -f privacy=closed
gh api --method POST orgs/jatilawang/teams -f name='platform' -f privacy=closed
gh api --method POST orgs/jatilawang/teams -f name='enabling' -f privacy=closed
```

Child team dibuat dengan `parent_team_id` yang menunjuk parent topology masing-masing, lalu repo access dipasang dengan permission yang sesuai tabel di atas.

Script idempotent untuk bootstrap ini ada di `scripts/bootstrap-github-repo.sh`.

## Notes

- Pada kondisi saat ini, org `jatilawang` memakai plan Free dan repository `mono-auth-demo` dibuat `private`. GitHub menolak endpoint branch protection dan repository rulesets untuk kombinasi ini dengan `HTTP 403` dan pesan `Upgrade to GitHub Pro or make this repository public to enable this feature.`
- Artinya `CODEOWNERS` dan team topology sudah aktif untuk ownership dan auto-request review, tetapi approval gate formal dan required status checks belum bisa dipaksa di level branch selama repo tetap private di plan sekarang.
- Opsi untuk mengaktifkan enforcement:
  - upgrade org ke plan yang mendukung branch protection/rulesets untuk private repo
  - ubah visibility repo menjadi `public`, lalu apply protection/ruleset
- Status checks yang disiapkan untuk future enforcement:
  - `boundary-trail`
  - `approval-trail`
  - `quality`
  - `merchant-ops-service`
  - `checkout-worker-runtime`
  - `e2e-auth`
  - `dependency-scan`
  - `image-scan`
- `platform-engineering` menjadi owner repo settings agar golden path delivery tidak tersebar ke banyak tim.
