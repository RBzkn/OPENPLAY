const excelInput = document.getElementById("excelFile");
const excelInput2 = document.getElementById("excelFile2");

const periodModal = document.getElementById("periodModal");
const reportMonth = document.getElementById("reportMonth");
const reportYear = document.getElementById("reportYear");

const confirmPeriod = document.getElementById("confirmPeriod");
const cancelPeriod = document.getElementById("cancelPeriod");
const periodStatus = document.getElementById("periodStatus");

let selectedExcelFile = null;
let activeExcelInput = excelInput;

// Seleccionar archivo
function handleExcelSelection(event) {

    activeExcelInput = event.currentTarget;

    selectedExcelFile = event.target.files[0];

    if (!selectedExcelFile) return;

    const now = new Date();

    reportMonth.value = String(now.getMonth() + 1).padStart(2, "0");
    reportYear.value = now.getFullYear();

    periodStatus.textContent = "";

    periodModal.hidden = false;
}

// Primer Excel
excelInput.addEventListener("change", handleExcelSelection);

// Segundo Excel
if (excelInput2) {
    excelInput2.addEventListener("change", handleExcelSelection);
}


// Cancelar selección
cancelPeriod.addEventListener("click", function() {

    periodModal.hidden = true;
    selectedExcelFile = null;

    if (activeExcelInput) {
        activeExcelInput.value = "";
    }

});


// Confirmar y guardar
confirmPeriod.addEventListener("click", async function() {

    if (!selectedExcelFile) return;

    const month = reportMonth.value;
    const year = Number(reportYear.value);

    if (!Number.isInteger(year) || year < 2000 || year > 2100) {
        periodStatus.textContent = "Introduce un año válido.";
        return;
    }

    confirmPeriod.disabled = true;
    periodStatus.textContent = "Procesando archivo...";

    const reader = new FileReader();

    reader.onload = async function(e) {

        try {

            const data = new Uint8Array(e.target.result);

            const workbook = XLSX.read(data, {
                type: "array"
            });
const report = {
    month: month,
    year: year,
    periodName: new Date(year, Number(month) - 1, 1)
        .toLocaleDateString("es-CL", {
            month: "long",
            year: "numeric"
        }),
    weekly: null,
    days: []
};
console.log("PERÍODO DEL REPORTE:", report.periodName);

// Buscar exclusivamente la pestaña Base diaria
const baseSheetName = workbook.SheetNames.find(name =>
    name.trim().toUpperCase() === "BASE DIARIA"
);

if (!baseSheetName) {
    throw new Error('No se encontró la pestaña "Base diaria".');
}

const baseRows = XLSX.utils.sheet_to_json(
    workbook.Sheets[baseSheetName],
    {
        header: 1,
        defval: null
    }
);

// Los encabezados están en la fila 5 de Excel (índice 4)
const headers = baseRows[4].map(value =>
    String(value ?? "").trim().toUpperCase()
);

console.log("ENCABEZADOS BASE DIARIA:", headers);

// Convertir fechas a formato DD-MM-YYYY
function parseBaseDate(value) {

    if (value instanceof Date) {
        return [
            String(value.getDate()).padStart(2, "0"),
            String(value.getMonth() + 1).padStart(2, "0"),
            value.getFullYear()
        ].join("-");
    }

    // Fecha almacenada como número de Excel
    if (typeof value === "number") {
        const date = XLSX.SSF.parse_date_code(value);

        if (date) {
            return [
                String(date.d).padStart(2, "0"),
                String(date.m).padStart(2, "0"),
                date.y
            ].join("-");
        }
    }

    return String(value ?? "").trim();
}

// Convertir porcentajes como "48,8%" a número 48.8
function parseBasePercent(value) {

    if (typeof value === "number") {
        return value <= 1 ? value * 100 : value;
    }

    return Number(
        String(value ?? "")
            .replace("%", "")
            .replace(",", ".")
            .trim()
    );
}

// Agrupar los registros por fecha
const groupedDays = {};

baseRows.slice(5).forEach(row => {

    if (!row || !row[0] || !row[1]) return;

    const date = parseBaseDate(row[0]);
    const dimension = String(row[1]).trim();

    if (!groupedDays[date]) {
        groupedDays[date] = [];
    }

    groupedDays[date].push({

        dimension: dimension,

        participants: Number(row[2] ?? 0),

        redCount: Number(row[3] ?? 0),

        yellowCount: Number(row[4] ?? 0),

        greenCount: Number(row[5] ?? 0),

        total: Number(row[6] ?? 0),

        red: parseBasePercent(row[7]),

        green: parseBasePercent(row[8]),

        semaforo: row[9],

        action: row[10]

    });

});

// Construir los datos de cada día
Object.entries(groupedDays).forEach(([date, records]) => {

    const redCount = records.reduce(
        (sum, item) => sum + item.redCount, 0
    );

    const yellowCount = records.reduce(
        (sum, item) => sum + item.yellowCount, 0
    );

    const greenCount = records.reduce(
        (sum, item) => sum + item.greenCount, 0
    );

    const totalResponses = records.reduce(
        (sum, item) => sum + item.total, 0
    );

    const participants = records.length > 0
        ? records[0].participants
        : 0;
    // Contar exclusivamente los semáforos de las dimensiones del día
    const semaforoCounts = {
        ROJO: 0,
        AMARILLO: 0,
        VERDE: 0
    };

    records.forEach(item => {
        const color = String(item.semaforo ?? "").trim().toUpperCase();

        if (Object.prototype.hasOwnProperty.call(semaforoCounts, color)) {
            semaforoCounts[color]++;
        }
    });

    const totalSemaforos = Object.values(semaforoCounts)
        .reduce((sum, count) => sum + count, 0);
    report.days.push({

        name: date,

        participants: participants,

        totalResponses: totalResponses,

        average: participants > 0
            ? totalResponses / participants
            : 0,

red: totalSemaforos > 0
    ? semaforoCounts.ROJO / totalSemaforos * 100
    : 0,

yellow: totalSemaforos > 0
    ? semaforoCounts.AMARILLO / totalSemaforos * 100
    : 0,

green: totalSemaforos > 0
    ? semaforoCounts.VERDE / totalSemaforos * 100
    : 0,

        dimensions: records.map(item => ({

            name: item.dimension,

            red: item.red,

            green: item.green,

            yellow: 100 - item.red - item.green,

            redCount: item.redCount,

            yellowCount: item.yellowCount,

            greenCount: item.greenCount,

            total: item.total,

            semaforo: item.semaforo,

            action: item.action

        }))

    });

});

// Ordenar los días cronológicamente
function dateToSortableValue(dateString) {

    const [day, month, year] = dateString.split("-").map(Number);

    return year * 10000 + month * 100 + day;
}

report.days.sort((a, b) =>
    dateToSortableValue(a.name) - dateToSortableValue(b.name)
);

// Construir el resumen semanal acumulando los seis días
const weeklyRed = report.days.reduce(
    (sum, day) => sum + day.red * day.totalResponses / 100, 0
);

const weeklyYellow = report.days.reduce(
    (sum, day) => sum + day.yellow * day.totalResponses / 100, 0
);

const weeklyGreen = report.days.reduce(
    (sum, day) => sum + day.green * day.totalResponses / 100, 0
);

const weeklyResponses = report.days.reduce(
    (sum, day) => sum + day.totalResponses, 0
);

const weeklyParticipants = report.days.reduce(
    (sum, day) => sum + day.participants, 0
);

// Agrupar las mismas dimensiones de todos los días
const dimensionNames = [
    ...new Set(report.days.flatMap(day =>
        day.dimensions.map(dimension => dimension.name)
    ))
];

const weeklyDimensions = dimensionNames.map(name => {

    let redCount = 0;
    let yellowCount = 0;
    let greenCount = 0;
    let total = 0;

    report.days.forEach(day => {

        const dimension = day.dimensions.find(item =>
            item.name === name
        );

        if (!dimension) return;

        redCount += dimension.redCount;
        yellowCount += dimension.yellowCount;
        greenCount += dimension.greenCount;
        total += dimension.total;

    });

    return {

        name: name,

        red: total > 0 ? redCount / total * 100 : 0,

        yellow: total > 0 ? yellowCount / total * 100 : 0,

        green: total > 0 ? greenCount / total * 100 : 0,

        total: total

    };

});

report.weekly = {

    name: "Resumen semanal",

    participants: weeklyParticipants,

    totalResponses: weeklyResponses,

    average: weeklyParticipants > 0
        ? weeklyResponses / weeklyParticipants
        : 0,

    red: weeklyResponses > 0
        ? weeklyRed / weeklyResponses * 100
        : 0,

    yellow: weeklyResponses > 0
        ? weeklyYellow / weeklyResponses * 100
        : 0,

    green: weeklyResponses > 0
        ? weeklyGreen / weeklyResponses * 100
        : 0,

    dimensions: weeklyDimensions

};
const dashboardSheetName = workbook.SheetNames.find(name =>
    name.trim().toUpperCase() === "DASHBOARD"
);

if (!dashboardSheetName) {
    throw new Error('No se encontró la pestaña "Dashboard".');
}

const dashboardSheet = workbook.Sheets[dashboardSheetName];

// B7 es la celda superior izquierda del rango combinado B7:D9
const weeklyStatusCell = dashboardSheet["B7"];
report.weekly.status = String(
    weeklyStatusCell?.v ?? ""
).trim().toUpperCase();

console.log("SEMÁFORO SEMANAL DESDE DASHBOARD:", report.weekly.status);
const indicadoresSheetName = workbook.SheetNames.find(name =>
    name.trim().toUpperCase() === "INDICADORES"
);

if (!indicadoresSheetName) {
    throw new Error('No se encontró la pestaña "Indicadores".');
}

const indicadoresSheet = workbook.Sheets[indicadoresSheetName];
const weeklyColorCounts = {
    ROJO: 0,
    AMARILLO: 0,
    VERDE: 0
};

const weeklyStatusCells = [
    "I7", "I8", "I9", "I10", "I11", "I12"
];

weeklyStatusCells.forEach(cell => {
    report.redDays = weeklyColorCounts.ROJO;

console.log("DÍAS CON ALERTA ROJA:", report.redDays);

    const status = String(
        indicadoresSheet[cell]?.v ?? ""
    ).trim().toUpperCase();

    if (Object.prototype.hasOwnProperty.call(weeklyColorCounts, status)) {
        weeklyColorCounts[status]++;
    }

});

// Distribución semanal basada exclusivamente en los semáforos diarios
const totalWeeklySemaforos = Object.values(weeklyColorCounts)
    .reduce((sum, count) => sum + count, 0);

report.weekly.red = totalWeeklySemaforos > 0
    ? weeklyColorCounts.ROJO / totalWeeklySemaforos * 100
    : 0;

report.weekly.yellow = totalWeeklySemaforos > 0
    ? weeklyColorCounts.AMARILLO / totalWeeklySemaforos * 100
    : 0;

report.weekly.green = totalWeeklySemaforos > 0
    ? weeklyColorCounts.VERDE / totalWeeklySemaforos * 100
    : 0;

console.log("DISTRIBUCIÓN SEMANAL POR SEMÁFORO:", {
    colores: weeklyColorCounts,
    porcentajes: {
        rojo: report.weekly.red,
        amarillo: report.weekly.yellow,
        verde: report.weekly.green
    }
});

// Mostrar por separado la distribución de días por semáforo.
console.log("DISTRIBUCIÓN SEMANAL POR DÍAS:", {
    colores: weeklyColorCounts,
    totalDias: weeklyStatusCells.length
});



// Promedio semanal desde Indicadores!G13
const weeklyAverageCell = indicadoresSheet["G13"];
report.weekly.average = Number(weeklyAverageCell?.v ?? 0);

// Promedios diarios desde Indicadores!G7:G12
report.days.forEach((day, index) => {
    const cell = indicadoresSheet[`G${index + 7}`];

    day.average = Number(cell?.v ?? 0);

    console.log("PROMEDIO DIARIO:", {
        dia: day.name,
        celda: `Indicadores!G${index + 7}`,
        valor: day.average
    });
});

console.log("DÍAS CON ALERTA ROJA LEÍDOS DE EXCEL:", {
    celda: "Indicadores!G13",
    valor: report.weekly.redDays
});

report.weekly.status = String(
    weeklyStatusCell?.v ?? ""
).trim().toUpperCase();

console.log("ESTADO SEMANAL LEÍDO DE EXCEL:", {
    celda: "Dashboard!B7",
    formula: weeklyStatusCell?.f,
    resultado: report.weekly.status
});
const indicatorsSheetName = workbook.SheetNames.find(name =>
    name.trim().toUpperCase() === "INDICADORES"
);

if (!indicatorsSheetName) {
    throw new Error('No se encontró la pestaña "Indicadores".');
}

const indicatorsSheet = workbook.Sheets[indicatorsSheetName];
window.fintrazaIndicatorsSheet = indicatorsSheet;
const indicatorsData = XLSX.utils.sheet_to_json(
    indicatorsSheet,
    {
        header: 1,
        defval: null,
        range: "A1:J20"
    }
);

console.log("CONTENIDO DE INDICADORES:");
console.table(indicatorsData);

// Mostrar las celdas combinadas de forma legible
console.log(
    "RANGOS COMBINADOS:",
    indicatorsSheet["!merges"].map(range =>
        XLSX.utils.encode_range(range)
    )
);
console.log(
    "VALOR ESTADO SEMANAL:",
    Object.entries(indicatorsSheet)
        .filter(([cell, data]) =>
            !cell.startsWith("!") &&
            String(data.v).trim().toUpperCase() === "AMARILLO"
        )
);
console.log("ESTADO SEMANAL B7:D9:");

["B7", "C7", "D7", "B8", "C8", "D8", "B9", "C9", "D9"]
.forEach(cell => {
    console.log(cell, indicatorsSheet[cell]?.v);
});

console.log("CELDAS COMBINADAS:", indicatorsSheet["!merges"]);

// Leer las celdas I7 hasta I12
const indicatorCells = ["I7", "I8", "I9", "I10", "I11", "I12"];

report.redDays = indicatorCells.filter(cell => {

    const value = indicatorsSheet[cell]?.v;

    return String(value ?? "").trim().toUpperCase() === "ROJO";

}).length;

console.log("DÍAS CON ALERTA ROJA:", report.redDays);

console.log("BASE DIARIA LEÍDA:", baseRows);
console.log("REPORTE FINTRAZA PROCESADO:", report);

window.dispatchEvent(
    new CustomEvent("fintraza:report-ready", {
        detail: {
            report: report,
            source: activeExcelInput === excelInput ? "period1" : "period2"
        }
    })
);

            // Obtener la primera hoja
            const sheetName = workbook.SheetNames[0];
            console.log("HOJAS DEL EXCEL CORRECTO:", workbook.SheetNames);
            workbook.SheetNames.forEach((name, index) => {

    const sheet = workbook.Sheets[name];

    const rawData = XLSX.utils.sheet_to_json(sheet, {
        header: 1,
        defval: null
    });

    console.log(`PESTAÑA ${index}: ${name}`);
    console.log("FILAS:", rawData.length);
    console.table(rawData.slice(0, 30));

});
            console.log("PESTAÑAS DEL EXCEL:", workbook.SheetNames);
            const worksheet = workbook.Sheets[sheetName];

            // Convertir a datos JavaScript
const excelData = XLSX.utils.sheet_to_json(worksheet, {
    defval: null
});

// Leer todas las filas originales, sin interpretar encabezados
const rawExcelData = XLSX.utils.sheet_to_json(worksheet, {
    header: 1,
    defval: null
});




            console.log("Datos del Excel:", excelData);
            console.log("Cantidad de registros:", excelData.length);

            // Mantener el evento que utiliza el motor de estadísticas
// Eventos antiguos desactivados.
// Ahora utilizaremos exclusivamente fintraza:report-ready.
            // Convertir el archivo original a formato XLSX
            const xlsxArray = XLSX.write(workbook, {
                bookType: "xlsx",
                type: "array"
            });

            const excelBlob = new Blob([xlsxArray], {
                type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            });

            // Crear nombre único para evitar sobrescribir archivos
const uniqueId = crypto.randomUUID();

const storagePath =
    `${year}/${month}/${uniqueId}/${selectedExcelFile.name}`;

            // Subir a Supabase Storage
            const { data: uploadData, error: uploadError } =
                await supabaseClient.storage
                    .from("excel-files")
                    .upload(storagePath, excelBlob, {
                        contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                        upsert: false
                    });

            if (uploadError) {
                throw uploadError;
            }

            console.log("Archivo guardado:", uploadData);

            periodStatus.textContent = "¡Reporte guardado correctamente!";

setTimeout(() => {

    periodModal.hidden = true;

    if (activeExcelInput) {
        activeExcelInput.value = "";
    }

    selectedExcelFile = null;
    periodStatus.textContent = "";

}, 1500);

        } catch (error) {

            console.error("Error al procesar o guardar:", error);

            periodStatus.textContent =
                "Error al guardar. Revisa la consola.";

        } finally {

            confirmPeriod.disabled = false;

        }

    };

    reader.onerror = function() {
        periodStatus.textContent = "No se pudo leer el archivo.";
        confirmPeriod.disabled = false;
    };

    reader.readAsArrayBuffer(selectedExcelFile);

});


// Cerrar haciendo clic fuera
periodModal.addEventListener("click", function(event) {

    if (event.target === periodModal) {
        periodModal.hidden = true;
        selectedExcelFile = null;
        if (activeExcelInput) {
    if (activeExcelInput) {
    activeExcelInput.value = "";
}
}
    }

});
