"use strict";

const floors = document.querySelector(".floors");
const buttons = [...floors.querySelectorAll("button")];
const rooms = [...document.querySelectorAll(".room")];
const count = document.querySelector("#count");

for (const button of buttons) {
  button.addEventListener("click", () => {
    const floor = button.textContent.trim();
    let visible = 0;
    for (const room of rooms) {
      room.hidden = floor !== "Todas" && room.dataset.floor !== floor;
      if (!room.hidden) visible++;
    }
    for (const choice of buttons) {
      choice.setAttribute("aria-pressed", String(choice === button));
    }
    count.textContent = visible === 1 ? "1 espacio" : visible + " espacios";
  });
}
floors.hidden = false;
