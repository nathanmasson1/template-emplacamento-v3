export type AuthorProfile = {
  id?: string;
  name?: string;
  role?: string;
  avatar?: string;
  bio?: string;
  social?: Record<string, string>;
  website?: string;
  instagram?: string;
  facebook?: string;
  linkedin?: string;
  twitter?: string;
  youtube?: string;
  tiktok?: string;
};

const SOCIAL_LABELS: Record<string, string> = {
  website: 'Site',
  instagram: 'Instagram',
  facebook: 'Facebook',
  linkedin: 'LinkedIn',
  twitter: 'X / Twitter',
  youtube: 'YouTube',
  tiktok: 'TikTok',
};

export function normalizeAuthorRef(value: unknown) {
  return String(value || '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function getAuthorSlug(author: AuthorProfile) {
  return normalizeAuthorRef(author.id || author.name);
}

export function authorUrl(author: AuthorProfile) {
  const slug = getAuthorSlug(author);
  return slug ? `/autores/${encodeURIComponent(slug)}/` : '/blog/';
}

export function postMatchesAuthor(postAuthor: unknown, author: AuthorProfile) {
  const postRef = normalizeAuthorRef(postAuthor);
  if (!postRef) return false;

  return [author.id, author.name]
    .map(normalizeAuthorRef)
    .filter(Boolean)
    .includes(postRef);
}

export function findAuthorProfile(authors: AuthorProfile[], ref: unknown) {
  const normalizedRef = normalizeAuthorRef(ref);
  if (!normalizedRef) return null;

  return authors.find((author) =>
    [author.id, author.name]
      .map(normalizeAuthorRef)
      .filter(Boolean)
      .includes(normalizedRef)
  ) || null;
}

export function getAuthorSocialLinks(author: AuthorProfile) {
  return Object.entries(SOCIAL_LABELS)
    .map(([key, label]) => {
      const href = String(author.social?.[key] || author[key as keyof AuthorProfile] || '').trim();
      return href ? { key, label, href } : null;
    })
    .filter((item): item is { key: string; label: string; href: string } => Boolean(item));
}
