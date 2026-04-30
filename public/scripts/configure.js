const form = document.getElementById("wizard");
const result = document.getElementById("result");

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(form);
  const payload = Object.fromEntries(formData.entries());

  const response = await fetch("/api/desktops", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    result.textContent = "Desktop creation failed.";
    return;
  }

  const desktop = await response.json();
  result.textContent = `Desktop ready: ${desktop.name} (${desktop.id.slice(0, 8)})`;
});
