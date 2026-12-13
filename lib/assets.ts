import { basePath } from "./site.ts";

export function asset(path: string): string {
  return `${basePath}/${path.replace(/^\/+/, "")}`;
}

function art(name: string) {
  return asset(`/media/art/${name}.webp`);
}

export const ART = {
  mimi: {
    idle: art("mimi-idle"),
    cheer: art("mimi-cheer"),
  },
  monsters: {
    fuzz: art("monster-fuzz"),
    jelly: art("monster-jelly"),
    sock: art("monster-sock"),
    shroom: art("monster-shroom"),
    cloud: art("monster-cloud"),
    king: art("monster-king"),
  },
  home: art("home-scene"),
  map: art("world-map"),
  bg: {
    sprout: art("bg-sprout"),
    orchard: art("bg-orchard"),
    toyland: art("bg-toyland"),
    village: art("bg-village"),
    sky: art("bg-sky"),
  },
} as const;
