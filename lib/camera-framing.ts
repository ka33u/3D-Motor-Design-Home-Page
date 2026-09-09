import { Box3, OrthographicCamera, Vector3 } from 'three';

export interface FrameInsets { top:number; right:number; bottom:number; left:number }

/** Fit the complete model in the unobstructed canvas area at overview zoom.
 * Preserve camera.zoom so users can still zoom in to inspect individual parts.
 */
export function frameWorkshop(camera:OrthographicCamera,bounds:Box3,width:number,height:number,insets:FrameInsets){
  camera.updateMatrixWorld(true);
  const projected=new Box3();
  for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
    projected.expandByPoint(new Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse));
  }
  const usableWidth=Math.max(1,width-insets.left-insets.right);
  const usableHeight=Math.max(1,height-insets.top-insets.bottom);
  const unitsPerPixel=Math.max((projected.max.x-projected.min.x)/usableWidth,(projected.max.y-projected.min.y)/usableHeight)*1.035;
  const center=projected.getCenter(new Vector3());
  const centerX=insets.left+usableWidth/2,centerY=insets.top+usableHeight/2;
  camera.left=center.x-centerX*unitsPerPixel;
  camera.right=camera.left+width*unitsPerPixel;
  camera.top=center.y+centerY*unitsPerPixel;
  camera.bottom=camera.top-height*unitsPerPixel;
  camera.updateProjectionMatrix();
}
