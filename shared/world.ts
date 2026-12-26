// World constants shared by the game and the offline tools.
export const ORIGIN = { lat: 36.1482, lon: -86.8028 } as const; // Kirkland Hall centroid from OSM
export const UTM_16N = "+proj=utm +zone=16 +datum=WGS84 +units=m +no_defs";
export const CHUNK_SIZE = 128; // meters
export const TERRAIN_SPACING = 2; // meters, 65x65 vertices per chunk
export const PLAYER_SPAWN = { x: -75.5, z: -43.6, yaw: 0 } as const; // on the lawn by Alumni Hall, where the player starts
export const SPAWN = { x: 0, z: -30 } as const; // clear ground south of Kirkland Hall, facing north
export const CITY_CHUNKS = 28; // the open city: this many chunks from the origin each way, the box map-context.json covers
export const CITY_SPACING = 16; // meters between its ground heights
