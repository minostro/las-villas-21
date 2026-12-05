"use strict";

const floors = document.querySelector(".floors");
const buttons = [...floors.querySelectorAll("button")];
const sections = [...document.querySelectorAll(".floor-section")];
const count = document.querySelector("#count");

for (const button of buttons) {
  button.addEventListener("click", () => {
    const targets = button.getAttribute("aria-controls").split(" ");
    let visible = 0;
    for (const section of sections) {
      section.hidden = !targets.includes(section.id);
      if (!section.hidden) visible += section.querySelectorAll(".room").length;
    }
    for (const choice of buttons) {
      choice.setAttribute("aria-pressed", String(choice === button));
    }
    count.textContent = visible === 1 ? "1 espacio" : visible + " espacios";
  });
}
floors.hidden = false;
