const escapeXml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");

const toDataUrl = (svg: string) =>
  `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg.replace(/\s+/g, " ").trim())}`;

const getInitials = (label: string) =>
  label
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "SD";

export const createSeedIllustrationDataUrl = ({
  accent,
  badge,
  emoji,
  title,
}: {
  accent: string;
  badge: string;
  emoji: string;
  title: string;
}) =>
  toDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640" role="img" aria-label="${escapeXml(title)}">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fffdf8" />
          <stop offset="100%" stop-color="${escapeXml(accent)}22" />
        </linearGradient>
      </defs>
      <rect width="640" height="640" rx="36" fill="url(#bg)" />
      <circle cx="520" cy="120" r="96" fill="${escapeXml(accent)}20" />
      <circle cx="132" cy="522" r="120" fill="${escapeXml(accent)}18" />
      <rect x="56" y="56" width="200" height="44" rx="22" fill="#ffffff" stroke="${escapeXml(accent)}33" />
      <text x="156" y="84" text-anchor="middle" font-family="Arial, sans-serif" font-size="20" font-weight="700" fill="${escapeXml(accent)}">${escapeXml(badge)}</text>
      <text x="74" y="270" font-family="Arial, sans-serif" font-size="124">${escapeXml(emoji)}</text>
      <text x="56" y="404" font-family="Arial, sans-serif" font-size="44" font-weight="700" fill="#1f2937">${escapeXml(title)}</text>
      <rect x="56" y="444" width="528" height="10" rx="5" fill="${escapeXml(accent)}44" />
      <rect x="56" y="470" width="360" height="10" rx="5" fill="${escapeXml(accent)}22" />
    </svg>
  `);

export const createSeedLogoDataUrl = ({
  accent,
  label,
}: {
  accent: string;
  label: string;
}) => {
  const initials = getInitials(label);

  return toDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" role="img" aria-label="${escapeXml(label)}">
      <rect width="160" height="160" rx="42" fill="${escapeXml(accent)}" />
      <circle cx="122" cy="42" r="20" fill="#ffffff22" />
      <text x="80" y="96" text-anchor="middle" font-family="Arial, sans-serif" font-size="58" font-weight="700" fill="#ffffff">${escapeXml(initials)}</text>
    </svg>
  `);
};

export const createSeedAvatarDataUrl = ({
  accent,
  name,
}: {
  accent: string;
  name: string;
}) =>
  toDataUrl(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" role="img" aria-label="${escapeXml(name)}">
      <rect width="160" height="160" rx="80" fill="${escapeXml(accent)}" />
      <circle cx="80" cy="66" r="30" fill="#ffffff" fill-opacity="0.92" />
      <path d="M34 132c8-25 28-38 46-38s38 13 46 38" fill="#ffffff" fill-opacity="0.92" />
    </svg>
  `);
