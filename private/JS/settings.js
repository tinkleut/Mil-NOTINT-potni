// FILE FOR MANAGING ADMIN DASHBOARD - COUNT USERS, DISPLAY EMPLOYEE LIST, AND DAILY ALLOWANCE RATES

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
}

function showAdminEmailMessage(text, type = "error") {
    const message = document.getElementById("alert");
    if (!message) return;

    message.textContent = text;
    message.className = `login-message ${type}`;
}

function showProjectsMessage(text, type = "error") {
    const message = document.getElementById("projects-message");
    if (!message) return;

    message.textContent = text;
    message.className = `form-message ${type}`;
}

function createProjectAction(action, label, projectId, className) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.textContent = label;
    button.dataset.projectAction = action;
    button.dataset.projectId = projectId;
    return button;
}

function renderProjectRow(project) {
    const row = document.createElement("tr");
    row.dataset.projectId = project.id;
    row.dataset.projectName = project.name;

    const nameCell = row.insertCell();
    nameCell.textContent = project.name;

    const actionCell = row.insertCell();
    actionCell.className = "action-column";
    actionCell.append(
        createProjectAction("delete", "Izbriši", project.id, "btn btn-secondary"),
        createProjectAction("edit", "Uredi", project.id, "btn btn-primary")
    );
    return row;
}

async function loadProjects() {
    try {
        const response = await fetch("/api/admin/projects");
        const projects = await response.json();

        if (!response.ok) {
            throw new Error(projects.message || "Projektov ni mogoče pridobiti.");
        }

        if (!Array.isArray(projects)) {
            throw new Error("Odgovor strežnika za projekte ni veljaven.");
        }

        const container = document.getElementById("projects-tbody");
        container.replaceChildren();
        if (projects.length === 0) {
            const row = container.insertRow();
            const cell = row.insertCell();
            cell.colSpan = 2;
            cell.textContent = "Ni dodanih projektov.";
            return;
        }

        for (const project of projects) {
            container.appendChild(renderProjectRow(project));
        }
    } catch (error) {
        console.error("Napaka pri pridobivanju projektov:", error);
        showProjectsMessage(error.message || "Projektov ni mogoče pridobiti.");
    }
}

function startProjectEdit(row) {
    if (row.querySelector("input")) return;

    const projectId = row.dataset.projectId;
    const input = document.createElement("input");
    input.type = "text";
    input.value = row.dataset.projectName;
    input.maxLength = 100;
    input.required = true;
    input.setAttribute("aria-label", "Ime projekta");
    row.cells[0].replaceChildren(input);

    row.cells[1].replaceChildren(
        createProjectAction("save", "Shrani", projectId, "btn btn-primary"),
        createProjectAction("cancel", "Prekliči", projectId, "btn btn-secondary"),
        createProjectAction("delete", "Izbriši", projectId, "btn btn-secondary")
    );
    input.focus();
    input.select();
}

async function updateProject(row, button) {
    const input = row.querySelector("input");
    const name = input.value.trim();
    if (!name) {
        showProjectsMessage("Ime projekta ne sme biti prazno.");
        input.focus();
        return;
    }

    button.disabled = true;
    try {
        const response = await fetch(`/api/admin/projects/${encodeURIComponent(row.dataset.projectId)}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name })
        });
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Projekt ni bil posodobljen.");
        }

        showProjectsMessage(data.message || "Projekt je bil uspešno posodobljen.", "success");
        await loadProjects();
    } catch (error) {
        console.error("Napaka pri posodabljanju projekta:", error);
        showProjectsMessage(error.message || "Projekt ni bil posodobljen.");
        button.disabled = false;
    }
}

async function addProject(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const input = document.getElementById("project-name");
    const button = form.querySelector("button[type='submit']");

    try {
        button.disabled = true;
        const response = await fetch("/api/admin/projects", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name: input.value.trim() })
        });
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Projekta ni mogoče dodati.");
        }

        form.reset();
        showProjectsMessage(data.message, "success");
        await loadProjects();
    } catch (error) {
        console.error("Napaka pri dodajanju projekta:", error);
        showProjectsMessage(error.message || "Projekta ni mogoče dodati.");
    } finally {
        button.disabled = false;
    }
}

async function deleteProject(projectId, button) {
    if (!window.confirm("Ali res želite izbrisati ta projekt?")) return;

    try {
        button.disabled = true;
        const response = await fetch(`/api/admin/projects/${encodeURIComponent(projectId)}`, {
            method: "DELETE"
        });
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Projekta ni mogoče izbrisati.");
        }

        showProjectsMessage(data.message, "success");
        await loadProjects();
    } catch (error) {
        console.error("Napaka pri brisanju projekta:", error);
        showProjectsMessage(error.message || "Projekta ni mogoče izbrisati.");
    } finally {
        button.disabled = false;
    }
}

async function loadAdminEmail() {
    const input = document.getElementById("admin-email");
    if (!input) return;

    try {
        const response = await fetch("/api/admin/admin-email");
        if (!response.ok) {
            throw new Error(`Napaka pri pridobivanju admin e-pošte: ${response.status}`);
        }

        const data = await response.json();
        input.value = data.adminEmail;
        if (!data.adminEmail) {
            showAdminEmailMessage("Admin e-pošta ni nastavljena v konfiguraciji .env.");
        }
    } catch (error) {
        console.error("Napaka pri pridobivanju admin e-pošte:", error);
        showAdminEmailMessage("Admin e-pošte ni mogoče pridobiti.");
    }
}

async function saveAdminEmail(event) {
    event.preventDefault();

    const input = document.getElementById("admin-email");
    const button = event.currentTarget.querySelector("button");

    try {
        button.disabled = true;
        const response = await fetch("/api/admin/admin-email", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ adminEmail: input.value.trim() })
        });
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "E-maila ni mogoče shraniti.");
        }

        showAdminEmailMessage("Admin e-mail je bil uspešno posodobljen.", "success");
    } catch (error) {
        console.error("Napaka pri shranjevanju admin e-pošte:", error);
        showAdminEmailMessage(error.message || "Admin e-maila ni mogoče shraniti.");
    } finally {
        button.disabled = false;
    }
}



// COUNT TOTAL USERS AND ADMINS FROM THE SERVER
async function countUsers() {
    try {
        // Fetch user count statistics from the server.
        const response = await fetch("/api/admin/count_users");

        // Check if the request was successful.
        if(!response.ok) {
            throw new Error(`Napaka na serverju: ${response.status}`);
        }

        // Parse response to get user count data.
        const data = await response.json();

        document.getElementById("users-total").textContent = data.total;
        
        document.getElementById("users-admins").textContent = data.admins;
        document.getElementById("users-zaposleni").textContent = data.zaposleni;

    } catch (error) {
        // Log error if user count retrieval fails.
        console.error("Napaka pri štetju uporabnikov:", error);
    }    
}

// LOAD ALL USERS AND DISPLAY THEM IN A TABLE WITH EDIT BUTTONS
async function getAllUsersInfo() {
    try {
        // Fetch all user information from the server.
        const response = await fetch("/api/admin/all_user_info");

        // Check if the request was successful.
        if (!response.ok) {
            throw new Error(`Napaka na serverju: ${response.status}`);
        }

        // Parse response to get array of users.
        const users = await response.json();

        // Get the table body container element where user rows will be inserted.
        const container = document.getElementById("users-tbody");

        if (!Array.isArray(users)) {
            throw new Error("Odgovor strežnika za uporabnike ni veljaven.");
        }

        if (users.length === 0) {
            container.innerHTML = '<tr><td colspan="7">Ni uporabnikov.</td></tr>';
            return;
        }

        container.innerHTML = users.map(user => `
            <tr>
                <td>${escapeHTML(user.ime)}</td>
                <td>${escapeHTML(user.priimek)}</td>
                <td>${escapeHTML(user.username)}</td>
                <td>${escapeHTML(user.prebivalisce)}</td>
                <td>${escapeHTML(user.delovno_mesto)}</td>
                <td>${escapeHTML(user.role)}</td>
                <td>
                    <button class="login-button edit-user-button" type="button" data-user-id="${escapeHTML(user.id)}">
                        Uredi
                    </button>
                </td>
            </tr>
        `).join("");

    } catch (error) {
        console.error("Napaka pri pridobivanju uporabnikov:", error);
        document.getElementById("users-tbody").innerHTML =
            '<tr><td colspan="7">Uporabnikov ni mogoče naložiti.</td></tr>';
    }
}

// LOAD ALL DAILY ALLOWANCE RATES AND DISPLAY THEM IN A TABLE WITH EDIT BUTTONS
async function getAllDnevniceInfo() {
    const container = document.getElementById("dnevnice-tbody");
    if (!container) return;

    try {
        const response = await fetch("/api/admin/all_dnevnice_info");
        const dnevnice = await response.json();
        if (!response.ok) {
            throw new Error(dnevnice.message || `Napaka na strežniku: ${response.status}`);
        }
        if (!Array.isArray(dnevnice)) {
            throw new Error("Odgovor strežnika za dnevnice ni veljaven.");
        }

        container.replaceChildren();
        if (dnevnice.length === 0) {
            const row = container.insertRow();
            const cell = row.insertCell();
            cell.colSpan = 6;
            cell.textContent = "Ni vnesenih dnevnic.";
            return;
        }

        const currencySymbols = {
            EUR: "€",
            USD: "$",
            GBP: "£",
            "€": "€",
            "$": "$",
            "£": "£"
        };

        for (const dnevnica of dnevnice) {
            const row = container.insertRow();
            [
                dnevnica.drzava,
                currencySymbols[dnevnica.valuta] || dnevnica.valuta,
                dnevnica.dnevnica6,
                dnevnica.dnevnica8,
                dnevnica.dnevnica14
            ].forEach(value => {
                row.insertCell().textContent = value ?? "";
            });

            const actionCell = row.insertCell();
            const button = document.createElement("button");
            button.type = "button";
            button.className = "login-button edit-dnevnica-button";
            button.dataset.dnevnicaId = dnevnica.id;
            button.textContent = "Uredi";
            actionCell.appendChild(button);
        }
    } catch (error) {
        console.error("Napaka pri pridobivanju dnevnic:", error);
        container.innerHTML = `<tr><td colspan="6">${escapeHTML(error.message || "Dnevnic ni mogoče naložiti.")}</td></tr>`;
    }
}

// NAVIGATE TO EDIT PAGE FOR SPECIFIC EMPLOYEE
async function urediZaposleni(userId) {
    // Redirect user to the employee edit page, passing the user ID as a query parameter.
    sessionStorage.setItem("changeReturnUrl", window.location.href);
    window.location.href = `/admin/users?id=${userId}`;
} 

// NAVIGATE TO EDIT PAGE FOR SPECIFIC DAILY ALLOWANCE RATE
async function urediDnevnico(dnevnicaId) {
    // Redirect user to the daily allowance edit page, passing the allowance ID as a query parameter.
    sessionStorage.setItem("changeReturnUrl", window.location.href);
    window.location.href = `/admin/dnevnice?id=${dnevnicaId}`;
} 

// INITIALIZE DASHBOARD DATA WHEN PAGE FINISHES LOADING
document.addEventListener("DOMContentLoaded", () => {
    loadAdminEmail();
    document.getElementById("admin-email-form").addEventListener("submit", saveAdminEmail);
    document.getElementById("project-form").addEventListener("submit", addProject);
    document.getElementById("projects-tbody").addEventListener("click", event => {
        const button = event.target.closest("button[data-project-action]");
        if (!button) return;

        const row = button.closest("tr");
        switch (button.dataset.projectAction) {
            case "edit":
                startProjectEdit(row);
                break;
            case "save":
                updateProject(row, button);
                break;
            case "cancel":
                row.replaceWith(renderProjectRow({
                    id: row.dataset.projectId,
                    name: row.dataset.projectName
                }));
                break;
            case "delete":
                deleteProject(button.dataset.projectId, button);
                break;
        }
    });
    document.getElementById("dnevnice-tbody").addEventListener("click", event => {
        const button = event.target.closest(".edit-dnevnica-button");
        if (button) urediDnevnico(button.dataset.dnevnicaId);
    });
    document.getElementById("users-tbody").addEventListener("click", event => {
        const button = event.target.closest(".edit-user-button");
        if (button) urediZaposleni(button.dataset.userId);
    });

    // Count and display total users and admin count.
    countUsers();
    
    // Load and display all employees in the users table.
    getAllUsersInfo();
    
    loadProjects();

    // Load and display all daily allowance rates in the dnevnice table.
    if (document.getElementById("dnevnice-tbody")) getAllDnevniceInfo();
});