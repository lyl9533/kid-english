// Pages serves the static build from a project subdirectory.
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export const staticSite = process.env.NEXT_PUBLIC_STATIC_SITE === "true";
