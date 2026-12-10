
// Welcome message when the webpage loads
window.addEventListener("load", () => {
    console.log("DevOps Dashboard Loaded Successfully!");
});

// Interactive pipeline cards
const cards = document.querySelectorAll(".pipeline-card");

// Create notification message
const notification = document.createElement("div");

notification.style.position = "fixed";
notification.style.bottom = "25px";
notification.style.right = "25px";
notification.style.background = "#1e3a5f";
notification.style.color = "white";
notification.style.padding = "18px 24px";
notification.style.borderRadius = "10px";
notification.style.border = "1px solid #38bdf8";
notification.style.boxShadow = "0 5px 25px #0008";
notification.style.zIndex = "999";
notification.style.display = "none";
notification.style.maxWidth = "300px";

document.body.appendChild(notification);

cards.forEach((card) => {
    card.style.cursor = "pointer";

    card.addEventListener("click", () => {
        const title = card.querySelector("h4").textContent;
        const description = card.querySelector("p").textContent;

        notification.innerHTML =
            `<strong>${title}</strong><br><br>${description}`;

        notification.style.display = "block";

        clearTimeout(window.notificationTimer);

        window.notificationTimer = setTimeout(() => {
            notification.style.display = "none";
        }, 3000);
    });
});

// Console message
console.log("Interactive DevOps Dashboard is ready!");
