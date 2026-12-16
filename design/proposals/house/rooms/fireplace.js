// Centimetres. Keep the object valid JSON for living-room/panorama/scene.py.
// Only tvBay is measured (owner, 16 Dec 2026). The rest describes the proposal.
window.salonFireplace = {
  "tvBay": {"width": 212, "height": 152},
  "centreY": 33,
  "mantel": {"width": 172, "depth": 44.8, "top": 116},
  "hearth": {"width": 163, "depth": 48, "top": 8.6},
  "screen": {"width": 117.5, "height": 68.7, "centreZ": 159.8},
  "bookcase": {"centreY": 168, "width": 91, "depth": 35, "height": 76}
};

{
  const {width, height} = window.salonFireplace.tvBay;
  const metres = cm => (cm/100).toFixed(2).replace(".", ",") + " m";
  window.salonFireplace.bayText = metres(width) + " de ancho y " + metres(height) + " de alto";
}
