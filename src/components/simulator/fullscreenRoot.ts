/** Fullscreen the shared game root, never only the nested canvas/solo viewport. */
export function fullscreenRoot(container:HTMLElement){return container.closest<HTMLElement>('[data-game-root]')||container;}
