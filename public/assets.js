// Offline bundles carry their own picture dictionary. The web version loads on demand.
export const offline=!!globalThis.pawArt
export const asset=name=>globalThis.pawArt?.[name] || './assets/'+name+'.webp'
