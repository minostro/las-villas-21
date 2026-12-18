"use strict";

const floors = document.querySelector(".floors");
const buttons = [...floors.querySelectorAll("button")];
const sections = [...document.querySelectorAll(".floor-section")];
const count = document.querySelector("#count");

// Only redirect known room bookmarks or a legacy camera URL.
const roomId = location.hash.slice(1);
const legacy = new URLSearchParams(location.search);
if (visitCatalog.rooms.some(r=>r.id===roomId) ||
    ["vista","mesa","base","modelo","foto","seccion","madera","tabica"].some(key=>legacy.has(key))) {
  const target = new URL(VillaNav.roomURL(roomId));
  target.search = location.search;
  location.replace(target.href);
}

function filterFloors(button) {
  const targets = button.getAttribute("aria-controls").split(" ");
  let visible = 0;
  for (const section of sections) {
    section.hidden = !targets.includes(section.id);
    if (!section.hidden) visible += section.querySelectorAll(".room").length;
  }
  for (const choice of buttons) choice.setAttribute("aria-pressed", String(choice === button));
  count.textContent = visible === 1 ? "1 espacio" : visible + " espacios";
}
function restoreFilter() {
  filterFloors(buttons.find(b=>b.getAttribute("aria-controls")===location.hash.slice(1)) ?? buttons[0]);
}
for (const button of buttons) {
  button.addEventListener("click", () => {
    const hash = button===buttons[0] ? "#estancias" : "#"+button.getAttribute("aria-controls");
    if (hash!==location.hash) history.pushState(null,"",hash);
    filterFloors(button);
  });
}
window.addEventListener("hashchange",restoreFilter);
restoreFilter();
floors.hidden = false;

// Load a visit photo only on request. Its full frame opens in the room viewer.
for (const card of document.querySelectorAll(".room")) {
  const room = visitCatalog.rooms.find(r => r.id === card.dataset.room);
  const inventory = document.createElement("a");
  inventory.className = "inventory-link";
  inventory.href = VillaNav.furnitureURL(room.id);
  inventory.textContent = "Muebles";
  inventory.setAttribute("aria-label","Muebles de " + room.name);
  card.append(inventory);
  const photo = room.angles.find(a => a.visitCover);
  if (!photo) continue;
  const link = card.querySelector(".room-link");
  const img = link.querySelector("img");
  const caption = link.querySelector("figcaption");
  const proposal = {src:img.src, alt:img.alt, label:caption.textContent, href:link.href};
  const url = new URL(link.href);
  url.searchParams.set("foto", photo.image.split("/").pop().replace(/\.[^.]+$/, ""));
  const control = document.createElement("button");
  control.className = "compare-visit";
  control.type = "button";
  function display(visit) {
    img.src = visit ? photo.image : proposal.src;
    img.alt = visit ? photo.name : proposal.alt;
    img.classList.toggle("visit-cover", visit);
    caption.textContent = visit ? "Visita · 10 dic 2026" : proposal.label;
    link.href = visit ? url.href : proposal.href;
    control.textContent = visit ? "Ver propuesta" : "Ver foto";
    control.setAttribute("aria-label", control.textContent + " · " + room.name);
  }
  let showingPhoto = false;
  control.onclick = () => { showingPhoto = !showingPhoto; display(showingPhoto); };
  display(false);
  card.prepend(control);
}
