export const BRAND_ICON_BY_NAME: Record<string, string> = {
  claude: 'brand:claude',
  aws: 'brand:aws',
  netflix: 'brand:netflix',
  deepseek: 'brand:deepseek',
  chatgpt: 'brand:openai',
  github: 'brand:github',
  vercel: 'brand:vercel',
  figma: 'brand:figma',
  spotify: 'brand:spotify',
  youtube: 'brand:youtube',
  'youtube premium': 'brand:youtube',
  icloud: 'brand:apple',
  'google one': 'brand:google',
  notion: 'brand:notion',
  adobe: 'brand:adobe',
};

export function brandIconForName(name?: string | null): string | undefined {
  if (!name || typeof name !== 'string') return undefined;
  return BRAND_ICON_BY_NAME[name.trim().toLowerCase()];
}
