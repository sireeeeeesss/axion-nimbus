const desktopsContainer = document.getElementById("desktops");

function renderDesktop(desktop) {
  const card = document.createElement("article");
  card.className = "desktop-card";
  card.innerHTML = `
    <h3>${desktop.name}</h3>
    <p>${desktop.region} | ${desktop.profile}</p>
    <p>Status: ${desktop.status}</p>
    <button class="btn btn-primary">Launch Session</button>
  `;

  const button = card.querySelector("button");
  button?.addEventListener("click", async () => {
    const response = await fetch("/api/sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ desktopId: desktop.id })
    });

    if (!response.ok) {
      alert("Failed to create session.");
      return;
    }

    const session = await response.json();
    window.location.href = session.streamUrl || "/stream/simulated.html";
  });

  return card;
}

async function loadDesktops() {
  const response = await fetch("/api/desktops");
  const desktops = await response.json();
  desktopsContainer.innerHTML = "";

  if (!desktops.length) {
    desktopsContainer.innerHTML = "<p>No desktops yet. Initialize one first.</p>";
    return;
  }

  desktops.forEach((desktop) => {
    desktopsContainer.appendChild(renderDesktop(desktop));
  });
}

loadDesktops();
