// Runs on every page.

// Close the menu after choosing something on the same page.
const menu = document.getElementById("menu");
menu.addEventListener("click", (event) => {
  if (event.target.closest("a")) menu.hidePopover();
});

// Copy buttons on the agent guides. Without this file the text can still be selected by hand.
for (const button of document.querySelectorAll(".copy button")) {
  button.hidden = false;
  button.addEventListener("click", async () => {
    const box = button.nextElementSibling;
    try {
      await navigator.clipboard.writeText(box.textContent);
      button.textContent = "Copied";
    } catch {
      getSelection().selectAllChildren(box);
      button.textContent = "Selected, now press copy";
    }
    setTimeout(() => { button.textContent = "Copy"; }, 2000);
  });
}
