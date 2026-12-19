const preview = document.querySelector("dialog");
if (preview.showModal) {
  for (const link of document.querySelectorAll(".preview")) {
    link.setAttribute("aria-haspopup", "dialog");
    link.addEventListener("click", event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const repo = link.closest("li").querySelector("h3 a");
      const image = preview.querySelector("img");
      image.alt = link.querySelector("img").alt;
      image.src = link.href;
      preview.querySelector("h2 span").textContent = repo.textContent;
      preview.querySelector("strong").hidden = !link.closest(".archive");
      preview.querySelector(".source").href = repo.href;
      preview.classList.toggle("strict", link.classList.contains("strict"));
      preview.showModal();
    });
  }
  preview.addEventListener("click", event => {
    if (event.target !== preview) return;
    const rect = preview.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) preview.close();
  });
}
