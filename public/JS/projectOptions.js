let projectOptionsPromise;
let requestedProject = "";

window.setProjectSelection = async function (selectedProject) {
    const select = document.getElementById("vrsta_projekta");
    if (!select) return;

    if (typeof selectedProject === "string") {
        requestedProject = selectedProject;
    }

    try {
        projectOptionsPromise ||= fetch("/api/projects").then(async response => {
            const projects = await response.json();
            if (!response.ok) {
                throw new Error(projects.message || "Projektov ni mogoče naložiti.");
            }
            return projects;
        });

        const projects = await projectOptionsPromise;
        select.replaceChildren(new Option("-- Izberi vrsto projekta --", ""));

        projects.forEach(project => {
            select.add(new Option(project.name, project.name));
        });

        if (requestedProject && !projects.some(project => project.name === requestedProject)) {
            select.add(new Option(`${requestedProject} (arhiviran)`, requestedProject));
        }

        select.value = requestedProject;
    } catch (error) {
        console.error("Napaka pri nalaganju projektov:", error);
        select.replaceChildren(new Option("Projektov ni mogoče naložiti.", ""));
    }
};

document.addEventListener("DOMContentLoaded", () => {
    window.setProjectSelection();
});
