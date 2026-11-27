// Compatibility for saved outfits with owned pieces. No closet editing or creation UI.
const initialPhotos = Object.freeze({
  'c-p1': 'assets/closet/camisa-lino.jpg',
  'c-p2': 'assets/closet/jean-indigo.jpg',
  'c-p5': 'assets/closet/polo-marfil.jpg',
  'c-p7': 'assets/closet/zapatillas-urbanas.jpg',
  'c-p4': 'assets/closet/bolso-caramelo.jpg',
  'c-p11': 'assets/closet/mocasines-clasicos.jpg',
});
export function photoForPiece(piece) {
  return piece.photo || (piece.owned === true && Object.hasOwn(initialPhotos, piece.id) ? initialPhotos[piece.id] : undefined);
}
export function ownOutfitPreview(look, { esc, visual }) {
  return `<section class="piece-panel"><p class="eyebrow">MIS OUTFITS</p><h2 id="modal-title">Outfit guardado</h2><p class="quiet">Una combinación guardada con tus prendas propias.</p><div class="look-board">${look.items.map(p => `<div class="look-piece"><div>${visual(p)}</div><span>${esc(p.name)}</span></div>`).join('')}</div></section>`;
}
