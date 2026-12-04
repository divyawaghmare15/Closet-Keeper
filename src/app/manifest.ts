import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'ClosetKeeper',
    short_name: 'ClosetKeeper',
    description:
      'A calm digital wardrobe for morning outfit suggestions, closet inventory, and occasion-based matching.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f4f0fa',
    theme_color: '#7b6ab8',
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
