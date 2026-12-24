// Shared metadata contracts for static HTML, manifest and sitemap generation.
export interface Metadata { title?: string; description?: string }
export namespace MetadataRoute {
  export type Sitemap = { url: string; lastModified?: string | Date }[];
  export interface Manifest {
    name: string; short_name: string; description: string; lang: string; start_url: string; scope: string;
    display: string; background_color: string; theme_color: string;
    icons: {src:string; sizes:string; type:string; purpose?:string}[];
  }
  export interface Robots { rules: {userAgent:string; allow:string}; sitemap:string }
}
