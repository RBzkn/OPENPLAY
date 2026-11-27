
function updateRiskIndicator(data) {

    const circle = document.getElementById("riskCircle");
    const statusElement = document.getElementById("riskStatus");

    if (!circle) {
        console.error("No se encontró riskCircle.");
        return;
    }

    const red = Number(data.red);
    const yellow = Number(data.yellow);
    const green = Number(data.green);

    if (![red, yellow, green].every(Number.isFinite)) {
        console.error("Porcentajes no válidos:", data);
        return;
    }

    const total = red + yellow + green;

    if (total <= 0) {
        console.error("Distribución vacía.");
        return;
    }

    // Mantener la distribución original del círculo.
    const redEnd = (red / total) * 100;
    const yellowEnd = ((red + yellow) / total) * 100;

    circle.style.background = `
        conic-gradient(
            from -90deg,
            #ef4444 0% ${redEnd}%,
            #facc15 ${redEnd}% ${yellowEnd}%,
            #22c55e ${yellowEnd}% 100%
        )
    `;

    // Actualizar porcentajes de la leyenda.
    const greenLabel = document.getElementById("riskGreenPercent");
    const yellowLabel = document.getElementById("riskYellowPercent");
    const redLabel = document.getElementById("riskRedPercent");

    if (greenLabel) {
        greenLabel.textContent = green.toFixed(1) + "%";
    }

    if (yellowLabel) {
        yellowLabel.textContent = yellow.toFixed(1) + "%";
    }

    if (redLabel) {
        redLabel.textContent = red.toFixed(1) + "%";
    }

    // Obtener el estado de alerta.
    let status = String(data.status ?? "").trim().toUpperCase();

    // Si el Excel no entrega el estado, calcularlo usando el porcentaje desfavorable.
    if (!["ROJO", "AMARILLO", "VERDE"].includes(status)) {

        let unfavorable = Number(data.average);

        if (Number.isFinite(unfavorable)) {

            // El promedio viene como decimal desde Excel: 0.3821 = 38.21%.
            if (unfavorable <= 1) {
                unfavorable *= 100;
            }

            if (unfavorable >= 40) {
                status = "ROJO";
            } else if (unfavorable >= 30) {
                status = "AMARILLO";
            } else {
                status = "VERDE";
            }
        }
    }

    // Mostrar el estado en el centro del círculo.
    if (statusElement && ["ROJO", "AMARILLO", "VERDE"].includes(status)) {

        const alertStyles = {
            ROJO: {
                text: "ALERTA ROJA",
                color: "#b91c1c",
                background: "#fee2e2"
            },
            AMARILLO: {
                text: "ALERTA AMARILLA",
                color: "#a16207",
                background: "#fef3c7"
            },
            VERDE: {
                text: "ALERTA VERDE",
                color: "#32865d",
                background: "#eaf5ef"
            }
        };

        const selected = alertStyles[status];

        statusElement.textContent = selected.text;
        statusElement.style.color = selected.color;
        statusElement.style.background = selected.background;
        statusElement.style.padding = "4px 8px";
        statusElement.style.borderRadius = "5px";
        statusElement.style.fontWeight = "700";
        statusElement.style.fontSize = "12px";
    }

    console.log("INDICADOR ACTUALIZADO:", {
        periodo: data.name,
        distribucion: {
            rojo: red.toFixed(1) + "%",
            amarillo: yellow.toFixed(1) + "%",
            verde: green.toFixed(1) + "%"
        },
        estadoAlerta: status
    });
}


// ======================================
// RECIBIR CAMBIO DE PERÍODO
// ======================================

window.addEventListener("fintraza:selection-changed", function(event) {

    console.log("RISK INDICATOR: DATOS RECIBIDOS");

    updateRiskIndicator(event.detail);

});
