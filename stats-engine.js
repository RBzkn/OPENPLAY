console.log("FINTRAZA: STATS-ENGINE CARGADO");
let periodChartInstance = null;
const periodSelect = document.getElementById("periodSelect");

// Datos generales del reporte
window.fintrazaReportData = null;


// ======================================
// RECIBIR EL REPORTE PROCESADO
// ======================================
window.addEventListener("fintraza:report-ready", function(event) {

    console.log("MOTOR FINTRAZA: REPORTE RECIBIDO");

    const report = event.detail.report;
    const source = event.detail.source;

    if (!report || !report.weekly || !Array.isArray(report.days)) {
        console.error("El reporte recibido no tiene una estructura válida.");
        return;
    }

    // Guardar el reporte correspondiente
  if (source === "period1") {

    window.fintrazaReport1 = report;

    if (periodSelect) {
        periodSelect.querySelector('option[value="period1"]').textContent =
            "Período 1 · " + report.periodName;
    }

} else if (source === "period2") {

    window.fintrazaReport2 = report;

    if (periodSelect) {
        periodSelect.querySelector('option[value="period2"]').textContent =
            "Período 2 · " + report.periodName;
    }

}

    console.log("Período recibido:", source);
    console.log("Días disponibles:", report.days.length);

let activePeriod = periodSelect?.value || "period1";

// Si es la primera carga, mostrar el período recién recibido
if (
    (source === "period1" && !window.fintrazaReport2) ||
    (source === "period2" && !window.fintrazaReport1)
) {
    activePeriod = source;
}

// Si el usuario está en comparativa, conservar esa selección
if (activePeriod === "comparison") {
    console.log("Se conservó la vista comparativa.");
    return;
}

// Obtener el reporte que corresponde al período activo
const activeReport = activePeriod === "period2"
    ? window.fintrazaReport2
    : window.fintrazaReport1;

if (!activeReport) return;

window.fintrazaReportData = activeReport;

if (periodSelect) {
    periodSelect.value = activePeriod;
}

const redDaysElement = document.getElementById("statRedDays");

if (redDaysElement) {
    redDaysElement.textContent = activeReport.redDays;
}

populateDaySelector(activeReport);
updatePeriodView("weekly");
});


// ======================================
// PREPARAR SELECTOR DE PERÍODOS
// ======================================


// Preparar selector de días
function populateDaySelector(report) {
    populateDaysForPeriod(report);
}

function populateDaysForPeriod(report) {

    const selector = document.getElementById("daySelect");

    if (!selector) {
        console.error("No existe el selector daySelect.");
        return;
    }

    selector.innerHTML = "";

    // Resumen semanal
    const weeklyOption = document.createElement("option");

    weeklyOption.value = "weekly";
    weeklyOption.textContent = "Resumen semanal";

    selector.appendChild(weeklyOption);

    // Agregar días disponibles
    report.days.forEach(day => {

        const option = document.createElement("option");

        option.value = day.name;
        option.textContent = day.name;

        selector.appendChild(option);

    });

    selector.value = "weekly";
    selector.disabled = false;

}

// Cambiar entre resumen semanal y días
function handleDayChange(event) {

    const selectedDay = event.target.value;

    console.log("DÍA SELECCIONADO:", selectedDay);

    updatePeriodView(selectedDay);
}

// Cambiar entre períodos
function handlePeriodChange(event) {

    const selection = event.target.value;

    const daySelector = document.getElementById("daySelect");

if (selection === "comparison") {

    if (daySelector) {
        daySelector.disabled = true;
    }

    const report1 = window.fintrazaReport1;
    const report2 = window.fintrazaReport2;

    if (!report1 || !report2) {
        console.warn("Se necesitan ambos períodos para comparar.");
        return;
    }

    console.log("INICIANDO COMPARATIVA");
    console.log("PERÍODO 1:", report1);
    console.log("PERÍODO 2:", report2);

    updateComparisonView(report1, report2);

    return;
}

    if (daySelector) {
        daySelector.disabled = false;
    }

    let report = null;

    if (selection === "period1") {
        report = window.fintrazaReport1;
    }

    if (selection === "period2") {
        report = window.fintrazaReport2;
    }

    if (!report) {
        console.warn("El reporte seleccionado todavía no está cargado.");
        return;
    }

    window.fintrazaReportData = report;

    populateDaysForPeriod(report);

    const redDaysElement = document.getElementById("statRedDays");

    if (redDaysElement) {
        redDaysElement.textContent = report.redDays;
    }

    updatePeriodView("weekly");

}

// Registrar eventos
const daySelect = document.getElementById("daySelect");

if (periodSelect) {
    periodSelect.addEventListener("change", handlePeriodChange);
}

if (daySelect) {
    daySelect.addEventListener("change", handleDayChange);
}
function populateDaysForPeriod(report) {

    const selector = document.getElementById("daySelect");

    if (!selector) return;

    // Eliminar opciones anteriores
    selector.innerHTML = "";

    // Resumen semanal
    const weeklyOption = document.createElement("option");

    weeklyOption.value = "weekly";
    weeklyOption.textContent = "Resumen semanal";

    selector.appendChild(weeklyOption);

    // Agregar días
    report.days.forEach(day => {

        const option = document.createElement("option");

        option.value = day.name;
        option.textContent = day.name;

        selector.appendChild(option);

    });

    selector.value = "weekly";
const daySelector = document.getElementById("daySelect");

if (daySelector) {

    daySelector.removeEventListener("change", handleDayChange);
    daySelector.addEventListener("change", handleDayChange);

}
}


// ======================================
// ACTUALIZAR VISTA COMPLETA DEL PERÍODO
// ======================================
function updateComparisonView(report1, report2) {

    const weekly1 = report1.weekly;
    const weekly2 = report2.weekly;

    if (!weekly1 || !weekly2) {
        console.error("No se encontraron los resúmenes semanales.");
        return;
    }

    // RESPUESTAS DESFAVORABLES
    const averageElement = document.getElementById("statAverage");
    const averageComparison = document.getElementById("statAverageComparison");

    if (averageElement) {
        averageElement.textContent =
            (Number(weekly1.average) * 100).toFixed(1) + "%";
    }

    if (averageComparison) {
        averageComparison.textContent =
            "Período 2: " +
            (Number(weekly2.average) * 100).toFixed(1) + "%";
    }

    // DÍAS CON ALERTA ROJA
    const redDaysElement = document.getElementById("statRedDays");
    const redDaysComparison = document.getElementById("statRedDaysComparison");

if (redDaysElement) {
    const totalRedDays =
        Number(report1.redDays) + Number(report2.redDays);

    redDaysElement.textContent = totalRedDays;
}

if (redDaysComparison) {
    redDaysComparison.textContent =
        "Período 1: " + report1.redDays +
        " | Período 2: " + report2.redDays;
}

    // ESTADO DE ALERTA
    updateDominantColorCard(weekly1);
    renderComparisonChart(report1, report2);

    const colorComparison = document.getElementById("statDominantColorComparison");

  if (colorComparison) {

    const colors = {
        ROJO: Number(weekly2.red) || 0,
        AMARILLO: Number(weekly2.yellow) || 0,
        VERDE: Number(weekly2.green) || 0
    };

    const maximum = Math.max(...Object.values(colors));

    const predominant = maximum > 0
        ? Object.keys(colors)
            .filter(color => colors[color] === maximum)
            .join(" / ")
        : "Sin información";

    colorComparison.textContent =
        "Período 2: " + predominant;
}

    // DIMENSIÓN MÁS DESFAVORABLE
    updateWorstDimensionCard("weekly", weekly1, report1.days);

    const dimensionComparison = document.getElementById("statWorstDimensionDetail");

    if (dimensionComparison) {
        dimensionComparison.textContent =
            dimensionComparison.textContent +
            " | Período 2: " +
            getWorstDimensionName(weekly2);
    }

    console.log("COMPARATIVA ACTUALIZADA");
}


// Obtener dimensión más desfavorable
function getWorstDimensionName(weeklyData) {

    if (!Array.isArray(weeklyData.dimensions) ||
        weeklyData.dimensions.length === 0) {
        return "Sin datos";
    }

    const dimensions = weeklyData.dimensions;

    const maximum = Math.max(
        ...dimensions.map(dimension => Number(dimension.red) || 0)
    );

    const winners = dimensions.filter(dimension =>
        Math.abs((Number(dimension.red) || 0) - maximum) < 0.0001
    );

    return winners
        .map(dimension => dimension.name)
        .join(" / ") +
        " (" + maximum.toFixed(1) + "%)";
}
function updateDominantColorCard(data) {

    const colorElement = document.getElementById("statDominantColor");
    const cardElement = colorElement?.closest(".metric-card");
    const iconElement = document.getElementById("dominantColorIcon");

    if (!colorElement || !cardElement) {
        console.error("No se encontraron los elementos de color predominante.");
        return;
    }

    const colors = {
        ROJO: Number(data.red) || 0,
        AMARILLO: Number(data.yellow) || 0,
        VERDE: Number(data.green) || 0
    };

    const maximum = Math.max(...Object.values(colors));

    if (maximum === 0) {
        colorElement.textContent = "Sin información";
        return;
    }

    const predominant = Object.keys(colors)
        .filter(color => colors[color] === maximum);

    const color = predominant[0];

    const styles = {
        ROJO: {
            background: "#fef2f2",
            border: "#ef4444",
            text: "#b91c1c"
        },
        AMARILLO: {
            background: "#fefce8",
            border: "#eab308",
            text: "#a16207"
        },
        VERDE: {
            background: "#f0fdf4",
            border: "#22c55e",
            text: "#15803d"
        }
    };

    colorElement.textContent = predominant.join(" / ");

    cardElement.style.backgroundColor = styles[color].background;
    cardElement.style.borderColor = styles[color].border;

    colorElement.style.color = styles[color].text;

    if (iconElement) {
        iconElement.style.backgroundColor = styles[color].background;
        iconElement.style.color = styles[color].text;
    }
}


// ======================================
// ACTUALIZAR TARJETA DE DIMENSIÓN MÁS DESFAVORABLE
// ======================================
function updateWorstDimensionCard(period, selectedData, days = []) {

    const titleElement = document.getElementById("statWorstDimension");
    const detailElement = document.getElementById("statWorstDimensionDetail");

    if (!titleElement || !detailElement) {
        console.error("No se encontraron los elementos de dimensión desfavorable.");
        return;
    }

    const dimensions = selectedData.dimensions;

    if (!Array.isArray(dimensions) || dimensions.length === 0) {
        titleElement.textContent = "Sin información";
        detailElement.textContent = "";
        return;
    }

    // VISTA DIARIA
    if (period !== "weekly") {

        const maximum = Math.max(
            ...dimensions.map(item => Number(item.red) || 0)
        );

        const winners = dimensions.filter(item =>
            Math.abs((Number(item.red) || 0) - maximum) < 0.0001
        );

        titleElement.textContent = winners
            .map(item => item.name)
            .join(" / ");

        detailElement.textContent =
            maximum.toFixed(1) + "% desfavorable";

        return;
    }

    // VISTA SEMANAL: contar qué dimensión fue la más desfavorable
    // en cada día.
    const dimensionCounts = {};

    days.forEach(day => {

        if (!Array.isArray(day.dimensions) || day.dimensions.length === 0) {
            return;
        }

        const maximum = Math.max(
            ...day.dimensions.map(item => Number(item.red) || 0)
        );

        day.dimensions.forEach(item => {

            if (Math.abs((Number(item.red) || 0) - maximum) < 0.0001) {
                dimensionCounts[item.name] =
                    (dimensionCounts[item.name] || 0) + 1;
            }

        });

    });

    const counts = Object.values(dimensionCounts);

    if (counts.length === 0) {
        titleElement.textContent = "Sin información";
        detailElement.textContent = "";
        return;
    }

    const maximumDays = Math.max(...counts);

    const winners = Object.keys(dimensionCounts).filter(name =>
        dimensionCounts[name] === maximumDays
    );

    titleElement.textContent = winners.join(" / ");

    detailElement.textContent =
        maximumDays + " de " + days.length + " días";
}
function renderHorizontalChart(data) {

    const canvas = document.getElementById("periodChart");

    if (!canvas) {
        console.error("No existe el canvas periodChart.");
        return;
    }

    const dimensions = data.dimensions;

    if (!Array.isArray(dimensions) || dimensions.length === 0) {
        console.error("No hay dimensiones para mostrar:", dimensions);
        return;
    }

    const labels = dimensions.map(item => item.name);

    const values = dimensions.map(item => Number(item.red) || 0);

    if (periodChartInstance) {
        periodChartInstance.destroy();
    }

    periodChartInstance = new Chart(canvas, {
        type: "bar",

        data: {
            labels: labels,
            datasets: [{
                label: "Porcentaje rojo",
                data: values,
                backgroundColor: "#ef4444",
                borderRadius: 6,
                barThickness: 18
            }]
        },

        options: {
            indexAxis: "y",
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    display: false
                },

                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.parsed.x.toFixed(1) + "%";
                        }
                    }
                }
            },

            scales: {
                x: {
                    beginAtZero: true,
                    min: 0,
                    max: 100,
                    ticks: {
                        callback: function(value) {
                            return value + "%";
                        }
                    }
                },

                y: {
                    grid: {
                        display: false
                    }
                }
            }
        }
    });
}
function updatePeriodView(period) {

    const report = window.fintrazaReportData;
    console.log("UPDATE PERIOD VIEW RECIBIÓ:", period);
console.log("REPORTE ACTIVO:", report);

    if (!report) return;

    let selectedData;

    if (period === "weekly") {
        console.log("¿SE ESTÁ SOLICITANDO SEMANAL?:", period === "weekly");

        selectedData = report.weekly;

    } else {

        selectedData = report.days.find(day =>
            day.name === period
        );

    }

    if (!selectedData) {
        console.error("No se encontraron datos para:", period);
        return;
    }

    console.log("PERÍODO SELECCIONADO:", selectedData);
    console.log("COMPROBACIÓN DEL DÍA:", {
    nombre: selectedData.name,
    promedio: selectedData.average,
    estado: selectedData.status,
    rojo: selectedData.red,
    amarillo: selectedData.yellow,
    verde: selectedData.green,
    dimensiones: selectedData.dimensions
});
    console.log("DIMENSIONES RECIBIDAS:", selectedData.dimensions);
console.log("TIPO DE DIMENSIONS:", Array.isArray(selectedData.dimensions));
    console.log("DISTRIBUCIÓN QUE SE ENVIARÁ AL CÍRCULO:", {
    periodo: selectedData.name,
    rojo: selectedData.red,
    amarillo: selectedData.yellow,
    verde: selectedData.green
});

    // Actualizar gráfico
    renderHorizontalChart(selectedData);
    updateDominantColorCard(selectedData);
updateWorstDimensionCard(period, selectedData, report.days);
const averageElement = document.getElementById("statAverage");

if (averageElement) {
    const average = period === "weekly"
        ? window.fintrazaReportData.weekly.average
        : selectedData.average;

    averageElement.textContent = (Number(average) * 100).toFixed(1) + "%";
}

    // Comunicar el período seleccionado a otros módulos
    window.dispatchEvent(
        new CustomEvent("fintraza:selection-changed", {
            detail: selectedData
        })
    );

}


// ======================================
// GRÁFICO HORIZONTAL POR DIMENSIÓN
// ======================================
function renderComparisonChart(report1, report2) {

    const canvas = document.getElementById("periodChart");

    if (!canvas) {
        console.error("No existe el canvas periodChart.");
        return;
    }

    const weekly1 = report1.weekly;
    const weekly2 = report2.weekly;

    // Obtener distribución real de semáforos de cada Excel.
    const colors1 = [
        Number(weekly1.red) || 0,
        Number(weekly1.yellow) || 0,
        Number(weekly1.green) || 0
    ];

    const colors2 = [
        Number(weekly2.red) || 0,
        Number(weekly2.yellow) || 0,
        Number(weekly2.green) || 0
    ];

    if (periodChartInstance) {
        periodChartInstance.destroy();
    }

    periodChartInstance = new Chart(canvas, {

        type: "bar",

        data: {
            labels: ["Período 1", "Período 2"],

            datasets: [
                {
                    label: "ROJO",
                    data: [colors1[0], colors2[0]],
                    backgroundColor: "#ef4444",
                    borderRadius: 5
                },
                {
                    label: "AMARILLO",
                    data: [colors1[1], colors2[1]],
                    backgroundColor: "#facc15",
                    borderRadius: 5
                },
                {
                    label: "VERDE",
                    data: [colors1[2], colors2[2]],
                    backgroundColor: "#22c55e",
                    borderRadius: 5
                }
            ]
        },

        options: {
            indexAxis: "y",
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    display: true,
                    position: "top"
                },

                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.dataset.label + ": " +
                                context.parsed.x.toFixed(1) + "%";
                        }
                    }
                }
            },

            scales: {
                x: {
                    beginAtZero: true,
                    min: 0,
                    max: 100,

                    ticks: {
                        callback: function(value) {
                            return value + "%";
                        }
                    }
                },

                y: {
                    grid: {
                        display: false
                    }
                }
            }
        }
    });

    console.log("COMPARATIVA DE SEMÁFOROS:", {
        periodo1: {
            rojo: colors1[0],
            amarillo: colors1[1],
            verde: colors1[2]
        },
        periodo2: {
            rojo: colors2[0],
            amarillo: colors2[1],
            verde: colors2[2]
        }
    });
}