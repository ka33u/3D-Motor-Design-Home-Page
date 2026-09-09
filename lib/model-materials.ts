import type { Material, Mesh } from 'three';

/** Give a mesh independent highlight materials without changing its draw mode.
 * GLTF primitives with a single material have no geometry groups. Turning that
 * material into an array makes Three.js skip both drawing and ray intersections.
 */
export function cloneMeshMaterials(mesh: Mesh): Material[] {
  if (Array.isArray(mesh.material)) {
    mesh.material = mesh.material.map(material => material.clone());
    return mesh.material;
  }
  mesh.material = mesh.material.clone();
  return [mesh.material];
}
