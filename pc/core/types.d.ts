declare const __DIORAMA__: boolean;
declare const __JUNAK_HOSTED__: boolean;
declare const __DEMO__: boolean;
declare const __GAME__: 'odbrana' | 'katun' | 'junak';
declare const __BUILD__: string;

type PCBoot = {
  mirror: Record<string, string>;
  connected: boolean;
  cloud: boolean;
  workshop: boolean;
  store: boolean;
  recovery?: string;
};
type ChartFile = { id: string; map: unknown };
interface Window {
  highlands?: {
    boot(): PCBoot;
    put(key: string, value: string): void;
    setWindow(action: 'toggle' | 'full' | 'window' | 'quit' | 'reload' | 'store' | 'browse' | 'terms'): void;
    unlock(key: string): void;
    notice(callback: (info: string) => void): void;
    library(): Promise<ChartFile[]>;
    importChart(): Promise<string | null>;
    exportChart(contents: string): Promise<boolean>;
    shareChart(
      map: string,
      thumbnail: string,
      publishedId?: string,
    ): Promise<{ id: string; agreement: boolean; pending?: boolean }>;
  };
}
declare const __PHONE3D__: boolean;
