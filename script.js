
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

// Add click events to pipeline cards
cards.forEach((card) => {
    card.style.cursor = "pointer";

    card.addEventListener("click", () => {
        const title = card.querySelector("h4")?.textContent || "Pipeline";
        const description = card.querySelector("p")?.textContent || "";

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

// Live Deployment Status Elements
const refreshButton = document.getElementById("refresh-status");
const statusText = document.getElementById("status-text");
const statusDot = document.getElementById("status-dot");
const statusMessage = document.getElementById("status-message");
const lastChecked = document.getElementById("last-checked");

// Function to check application status
async function checkDeploymentStatus() {

    // Check whether all required HTML elements exist
    if (!refreshButton || !statusText || !statusDot ||
        !statusMessage || !lastChecked) {
        console.error("Deployment status elements are missing!");
        return;
    }

    refreshButton.disabled = true;
    refreshButton.textContent = "Checking...";

    try {
        // Send request to the health endpoint
        const response = await fetch("/health");

        if (!response.ok) {
            throw new Error("Application is not responding");
        }

        const data = await response.json();

        // Display successful status
        statusText.textContent = data.status;
        statusDot.className = "status-dot online";
        statusMessage.textContent = data.message;

    } catch (error) {

        // Display failed status
        statusText.textContent = "Offline";
        statusDot.className = "status-dot offline";
        statusMessage.textContent =
            "Application is not responding.";

        console.error("Health check failed:", error);

    } finally {

        // Update last checked time
        lastChecked.textContent =
            "Last checked: " + new Date().toLocaleTimeString();

        refreshButton.disabled = false;
        refreshButton.textContent = "Refresh Status";
    }
}

// Manual refresh button
if (refreshButton) {
    refreshButton.addEventListener("click", checkDeploymentStatus);
}

// Check status automatically when page loads
checkDeploymentStatus();

// Automatically check every 10 seconds
setInterval(checkDeploymentStatus, 10000);
