/** One pointer owns look; joystick and extra fingers never replace its anchor. */
export class TouchLook {
 private id:number|null=null;private x=0;private y=0;
 start(id:number,x:number,y:number){if(this.id!==null)return false;this.id=id;this.x=x;this.y=y;return true;}
 move(id:number,x:number,y:number){if(id!==this.id)return null;const dx=x-this.x,dy=y-this.y;this.x=x;this.y=y;if(Math.abs(dx)>120||Math.abs(dy)>120)return {dx:0,dy:0};return {dx:Math.max(-24,Math.min(24,dx)),dy:Math.max(-24,Math.min(24,dy))};}
 end(id?:number){if(id===undefined||id===this.id)this.id=null;}
}

export function canStartTouchLook(localX:number,width:number){return width>0&&localX>=width*.45&&localX<=width;}
