/**
 * Trees, tall shrubs and palms, as the rest of the app uses them. How one comes about: grow.ts and special.ts make a skeleton
 * from what species.ts says, wood.ts and tree.ts dress it on three levels of detail, bake.ts paints it onto a card for the
 * distance. pictures.ts holds the leaves and barks, material.ts the light.
 */
export { foliage, foliageDepth } from './trees/material'
/** Decode the leaf pictures. Wait for this before asking for a tree, a plant or a lawn. */
export { loadLeaves as loadTrees } from './trees/pictures'
export { TREES_BUILT, VARIANTS, tree, treeTint, type Tree } from './trees/tree'
