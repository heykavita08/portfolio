// The tools in the home page's "In the arsenal" section, by category. A tool's logo is
// src/assets/home/arsenal/<slug>.png; a tool with no logo file shows its first letter instead.
import type { ImageMetadata } from 'astro';

const files = import.meta.glob<{ default: ImageMetadata }>('../assets/home/arsenal/*.png', { eager: true });
const logo = (slug: string) => files[`../assets/home/arsenal/${slug}.png`]?.default;
const tool = (name: string, slug: string) => ({ name, logo: logo(slug) });

export const arsenal = [
  { title: 'AI Code & Design', tools: [tool('Cursor', 'cursor'), tool('Codex', 'codex'), tool('Claude Code', 'claude'), tool('Lovable', 'lovable'), tool('Framer', 'framer')] },
  { title: 'Prototyping', tools: [tool('ProtoPie', 'protopie'), tool('Figma Make', 'figma'), tool('Claude Code', 'claude')] },
  { title: 'Motion & Video', tools: [tool('Figma Motion', 'figma'), tool('Jitter', 'jitter'), tool('Lottie Creator', 'lottie'), tool('Remotion', 'remotion'), tool('HyperFrames', 'hyperframes')] },
];
