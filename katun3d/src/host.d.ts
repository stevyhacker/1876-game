declare const __KATUN_HOST__: 'offline' | 'web' | 'patch';

interface Window {
  patch?: EventTarget & {
    quality?: string;
    track?: (name: string, props: Record<string, boolean | number | string>) => void;
  };
  umami?: {
    track: (name: string, props: Record<string, boolean | number | string>) => Promise<unknown> | void;
  };
}
