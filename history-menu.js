const historyButton = document.getElementById("navHistory");
const historyModal = document.getElementById("historyModal");
const closeHistory = document.getElementById("closeHistory");
const historyList = document.getElementById("historyList");

historyButton.addEventListener("click", async function(event) {
    event.preventDefault();

    historyModal.hidden = false;

    await loadHistoryFiles();
});

closeHistory.addEventListener("click", function() {
    historyModal.hidden = true;
});

historyModal.addEventListener("click", function(event) {
    if (event.target === historyModal) {
        historyModal.hidden = true;
    }
});

document.addEventListener("keydown", function(event) {
    if (event.key === "Escape" && !historyModal.hidden) {
        historyModal.hidden = true;
    }
});


// CARGAR ARCHIVOS DESDE SUPABASE


async function loadHistoryFiles() {

    historyList.innerHTML = `
        <div class="history-empty">
            <h3>Consultando reportes...</h3>
        </div>
    `;

    try {

        const { data: years, error: yearError } =
            await supabaseClient.storage
                .from("excel-files")
                .list("", {
                    limit: 100
                });

        if (yearError) throw yearError;

        const yearFolders = years
            .filter(item => item.id === null && /^\d{4}$/.test(item.name))
            .sort((a, b) => b.name.localeCompare(a.name));

        if (yearFolders.length === 0) {
            showEmptyHistory();
            return;
        }

        historyList.innerHTML = "";

        for (const yearFolder of yearFolders) {

            const { data: months, error: monthError } =
                await supabaseClient.storage
                    .from("excel-files")
                    .list(yearFolder.name, {
                        limit: 100
                    });

            if (monthError) throw monthError;

            const yearTitle = document.createElement("h3");
            yearTitle.className = "history-year";
            yearTitle.textContent = yearFolder.name;

            historyList.appendChild(yearTitle);

            const monthFolders = months
                .filter(item => item.id === null && /^\d{2}$/.test(item.name))
                .sort((a, b) => b.name.localeCompare(a.name));

            for (const monthFolder of monthFolders) {

                const folderPath =
                    `${yearFolder.name}/${monthFolder.name}`;

                const { data: items, error: fileError } =
                    await supabaseClient.storage
                        .from("excel-files")
                        .list(folderPath, {
                            limit: 100
                        });

                if (fileError) throw fileError;

                // Recopilar archivos antiguos y archivos dentro
                // de las nuevas carpetas con identificador único.
                const validFiles = [];

                for (const item of items) {

                    // Archivos guardados directamente en el mes
                    if (item.name.toLowerCase().endsWith(".xlsx")) {

                        validFiles.push({
                            name: item.name,
                            path: `${folderPath}/${item.name}`
                        });

                    }

                    // Carpetas únicas creadas al subir cada Excel
                    else if (item.id === null) {

                        const uniqueFolderPath =
                            `${folderPath}/${item.name}`;

                        const { data: nestedFiles, error: nestedError } =
                            await supabaseClient.storage
                                .from("excel-files")
                                .list(uniqueFolderPath, {
                                    limit: 100
                                });

                        if (nestedError) throw nestedError;

                        nestedFiles.forEach(nestedFile => {

                            if (nestedFile.name.toLowerCase().endsWith(".xlsx")) {

                                validFiles.push({
                                    name: nestedFile.name,
                                    path: `${uniqueFolderPath}/${nestedFile.name}`
                                });

                            }

                        });

                    }

                }

                if (validFiles.length === 0) continue;

                const monthTitle = document.createElement("h4");
                monthTitle.className = "history-month";
                monthTitle.textContent =
                    `${getMonthName(monthFolder.name)} ${yearFolder.name}`;

                historyList.appendChild(monthTitle);

                validFiles.sort((a, b) =>
                    a.name.localeCompare(b.name)
                );

                validFiles.forEach(file => {

                    const filePath = file.path;

                    const row = document.createElement("div");
                    row.className = "history-file";

                    const fileInfo = document.createElement("div");
                    fileInfo.className = "history-file-info";

                    const icon = document.createElement("span");
                    icon.className = "history-file-icon";
                    icon.textContent = "▤";

                    const name = document.createElement("strong");
                    name.textContent = file.name;

                    fileInfo.append(icon, name);

                    const downloadButton = document.createElement("button");
                    downloadButton.className = "history-download";
                    downloadButton.textContent = "↓ Descargar";

                    downloadButton.addEventListener("click", async function() {

                        downloadButton.disabled = true;
                        downloadButton.textContent = "Descargando...";

                        try {

                            const { data, error } =
                                await supabaseClient.storage
                                    .from("excel-files")
                                    .download(filePath);

                            if (error) throw error;

                            const url = URL.createObjectURL(data);
                            const link = document.createElement("a");

                            link.href = url;
                            link.download = file.name;
                            link.click();

                            URL.revokeObjectURL(url);

                        } catch (error) {

                            console.error("Error descargando:", error);
                            alert("No se pudo descargar el archivo.");

                        } finally {

                            downloadButton.disabled = false;
                            downloadButton.textContent = "↓ Descargar";

                        }

                    });

                    row.append(fileInfo, downloadButton);
                    historyList.appendChild(row);

                });

            }

        }

        if (historyList.querySelectorAll(".history-file").length === 0) {
            showEmptyHistory();
        }

    } catch (error) {

        console.error("Error consultando historial:", error);

        historyList.innerHTML = `
            <div class="history-empty">
                <h3>No se pudo cargar el historial</h3>
                <p>Comprueba la conexión con Supabase y los permisos del bucket.</p>
            </div>
        `;

    }

}



// NOMBRE DEL MES

function getMonthName(month) {

    const months = [
        "Enero", "Febrero", "Marzo", "Abril",
        "Mayo", "Junio", "Julio", "Agosto",
        "Septiembre", "Octubre", "Noviembre", "Diciembre"
    ];

    return months[Number(month) - 1] || month;

}


// HISTORIAL VACÍO

function showEmptyHistory() {

    historyList.innerHTML = `
        <div class="history-empty">
            <div class="history-empty-icon">▤</div>
            <h3>Aún no hay reportes guardados</h3>
            <p>Cuando almacenes archivos Excel, aparecerán aquí.</p>
        </div>
    `;

}