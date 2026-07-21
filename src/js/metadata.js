const METADATA_FILES = [
  "wedding.json","manifest.json","design-tokens.json","assets-manifest.json",
  "component-registry.json","routes.json","project-status.json",
  "animation-registry.json","hotspots.json","theme.json","settings.json"
];
export async function loadMetadata(basePath="src/data/"){
  const entries=await Promise.all(METADATA_FILES.map(async file=>{
    const response=await fetch(`${basePath}${file}`,{cache:"no-cache"});
    if(!response.ok) throw new Error(`Metadata load failed: ${file} (${response.status})`);
    return [file.replace(/\.json$/,""),await response.json()];
  }));
  return Object.fromEntries(entries);
}
export {METADATA_FILES};
