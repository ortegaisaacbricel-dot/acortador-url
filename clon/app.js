const menuBtn = document.getElementById("menuBtn");
const sidebar = document.getElementById("sidebar");

if (menuBtn && sidebar) {
    menuBtn.addEventListener("click", () => {
        sidebar.classList.toggle("open");
    });
}

const shortenForm = document.getElementById("shortenForm");
const longUrlInput = document.getElementById("longUrl");
const resultBox = document.getElementById("resultBox");
const generatedUrl = document.getElementById("generatedUrl");
const recentLinks = document.getElementById("recentLinks");

if (shortenForm && longUrlInput && resultBox && generatedUrl && recentLinks) {
    shortenForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const raw = longUrlInput.value.trim();
        if (!raw) return;

        const slug = Math.random().toString(36).substring(2, 7);
        const shortLink = `https://corto.ly/${slug}`;
        generatedUrl.textContent = shortLink;
        resultBox.classList.add("show");

        const row = document.createElement("tr");
        row.innerHTML = `
      <td><strong>${shortLink}</strong></td>
      <td>${raw}</td>
      <td>0</td>
      <td><span class="badge badge-ok">Activo</span></td>
    `;
        recentLinks.prepend(row);
        shortenForm.reset();
    });
}

document.querySelectorAll(".copy-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
        const target = btn.getAttribute("data-copy") || generatedUrl?.textContent;
        if (target && navigator.clipboard) {
            navigator.clipboard.writeText(target);
        }
        const prev = btn.textContent;
        btn.textContent = "Copiado";
        setTimeout(() => {
            btn.textContent = prev;
        }, 1500);
    });
});

const searchLink = document.getElementById("searchLink");
const statusFilter = document.getElementById("statusFilter");
const linksBody = document.getElementById("linksBody");

if (searchLink && statusFilter && linksBody) {
    const filterLinks = () => {
        const q = searchLink.value.toLowerCase();
        const st = statusFilter.value;
        linksBody.querySelectorAll("tr").forEach((row) => {
            const text = row.textContent.toLowerCase();
            const rowStatus = row.getAttribute("data-status");
            const okText = text.includes(q);
            const okStatus = st === "todos" || rowStatus === st;
            row.style.display = okText && okStatus ? "" : "none";
        });
    };
    searchLink.addEventListener("input", filterLinks);
    statusFilter.addEventListener("change", filterLinks);
}

const periodBtns = document.querySelectorAll(".period-btn");
const periodLabel = document.getElementById("periodLabel");
const bars = document.querySelectorAll(".bar-rect");

if (periodBtns.length && periodLabel && bars.length) {
    const datasets = {
        "7d": { label: "Últimos 7 días · 1,240 clics", heights: [70, 110, 95, 130, 105, 80, 120] },
        "30d": { label: "Últimos 30 días · 4,890 clics", heights: [100, 135, 120, 145, 130, 115, 140] }
    };

    periodBtns.forEach((btn) => {
        btn.addEventListener("click", () => {
            const key = btn.getAttribute("data-period");
            const data = datasets[key];
            periodLabel.textContent = data.label;
            bars.forEach((bar, i) => {
                const h = data.heights[i];
                bar.setAttribute("height", h);
                bar.setAttribute("y", 160 - h);
            });
        });
    });
}