# `@repo/identity-auth`

Capability package untuk server-side authentication flow.

## Tanggung jawab

- Menyimpan config, OIDC flow, validasi token, dan session store.
- Menjadi boundary yang bisa dipakai BFF (`apps/web`) sekarang.
- Menjadi kandidat ekstraksi ketika identity flow perlu dipisah menjadi service mandiri.

## Bukan tanggung jawab package ini

- UI login atau komposisi halaman channel.
- Provisioning infrastructure identity provider.
- Policy lintas domain di luar identity/authentication.
