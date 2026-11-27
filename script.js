// ============================================================
// DATOS DE EJEMPLO: reemplaza este arreglo por tus registros.
// Los montos se ingresan como números enteros en pesos chilenos.
// ============================================================
const records = [
  { client: "Minera Cordillera", company: "Empresa Norte", invoice: "F-1048", edp: "EDP-208", dueDate: "2026-09-18", amount: 760000, status: "Vencida", alert: "OC pendiente" },
  { client: "Servicios Andinos", company: "Empresa Sur", invoice: "F-1052", edp: "EDP-211", dueDate: "2026-10-29", amount: 850000, status: "Por vencer", alert: "HES pendiente" },
  { client: "Minera Cordillera", company: "Empresa Norte", invoice: "F-1060", edp: "EDP-219", dueDate: "2026-11-28", amount: 3580000, status: "Al día", alert: "NC pendiente" }
];

const statusOrder = ["Vencida", "Por vencer", "Al día", "Pagada", "Por emitir"];
const statusColors = ["#d96c89", "#edb84e", "#80aa5c", "#3e9a7c", "#aaa6ba"];
const $ = (id) => document.getElementById(id);
let activeAlert = "";

const money = value => new Intl.NumberFormat("es-CL", {
  style: "currency", currency: "CLP", maximumFractionDigits: 0
}).format(value);

const periodName = key => {
  const [year, month] = key.split("-");
  const names = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
  return `${names[Number(month) - 1]} ${year.slice(2)}`;
};

function populateFilters() {
  const clients = [...new Set(records.map(r => r.client))].sort();
  const companies = [...new Set(records.map(r => r.company))].sort();
  clients.forEach(v => $("clientFilter").add(new Option(v, v)));
  companies.forEach(v => $("companyFilter").add(new Option(v, v)));
}

function getFilteredRecords() {
  return records.filter(r => {
    const period = r.dueDate.slice(0, 7);
    return (!$("clientFilter").value || r.client === $("clientFilter").value)
      && (!$("companyFilter").value || r.company === $("companyFilter").value)
      && (!$("periodFilter").value || period === $("periodFilter").value)
      && (!$("statusFilter").value || r.status === $("statusFilter").value)
      && (!activeAlert || r.alert === activeAlert);
  });
}

function renderMetrics(data) {
  const outstanding = data.filter(r => !["Pagada", "Por emitir"].includes(r.status));
  const overdue = outstanding.filter(r => r.status === "Vencida");
  const dueSoon = outstanding.filter(r => r.status === "Por vencer");
  const pending = data.filter(r => r.alert);
  $("totalBalance").textContent = money(outstanding.reduce((s, r) => s + r.amount, 0));
  $("balanceDetail").textContent = `${outstanding.length} facturas con saldo`;
  $("overdueBalance").textContent = money(overdue.reduce((s, r) => s + r.amount, 0));
  $("overdueDetail").textContent = `${overdue.length} facturas vencidas`;
  $("dueBalance").textContent = money(dueSoon.reduce((s, r) => s + r.amount, 0));
  $("dueDetail").textContent = `${dueSoon.length} facturas por vencer`;
  $("pendingCount").textContent = pending.length;
}

let periodChart, statusChart;
function renderCharts(data) {
  const periods = [...new Set(data.map(r => r.dueDate.slice(0, 7)))].sort();
  const periodLabels = periods.map(periodName);
  const overdueValues = periods.map(p => data.filter(r => r.dueDate.startsWith(p) && r.status === "Vencida").reduce((s,r) => s+r.amount,0));
  const currentValues = periods.map(p => data.filter(r => r.dueDate.startsWith(p) && !["Vencida","Pagada","Por emitir"].includes(r.status)).reduce((s,r) => s+r.amount,0));

  if (periodChart) periodChart.destroy();
  periodChart = new Chart($("periodChart"), {
    type: "bar",
    data: { labels: periodLabels, datasets: [
      { label: "No vencido", data: currentValues, backgroundColor: "#755bd0", borderRadius: 6, barThickness: 19 },
      { label: "Vencido", data: overdueValues, backgroundColor: "#d96c89", borderRadius: 6, barThickness: 19 }
    ]},
    options: { indexAxis: "y", responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${money(ctx.raw)}` } } },
      scales: { x: { stacked: true, grid: { color: "#f0eff4" }, ticks: { callback: v => "$" + Number(v).toLocaleString("es-CL") } },
        y: { stacked: true, grid: { display: false } } }
    }
  });

  const counts = statusOrder.map(status => data.filter(r => r.status === status).length);
  if (statusChart) statusChart.destroy();
  statusChart = new Chart($("statusChart"), {
    type: "doughnut",
    data: { labels: statusOrder, datasets: [{ data: counts, backgroundColor: statusColors, borderWidth: 0, hoverOffset: 4 }] },
    options: { responsive: true, maintainAspectRatio: false, cutout: "72%", plugins: { legend: { display: false } } }
  });
  $("recordsCount").textContent = data.length;
  $("statusLegend").innerHTML = statusOrder.map((s,i) =>
    `<div class="status-row"><span class="status-label"><i class="status-swatch" style="background:${statusColors[i]}"></i>${s}</span><b>${counts[i]}</b></div>`
  ).join("");
}

function renderTable(data) {
  $("recordPill").textContent = `${data.length} registros`;
  if (!data.length) {
    $("recordsTable").innerHTML = `<tr><td colspan="5" class="empty-row">No hay registros que coincidan con los filtros.</td></tr>`;
    return;
  }
  $("recordsTable").innerHTML = data.map(r => {
    const statusClass = r.status.toLowerCase().replaceAll(" ", "-");
    const date = new Date(`${r.dueDate}T12:00:00`).toLocaleDateString("es-CL");
    return `<tr>
      <td><strong>${r.client}</strong><small>${r.company}</small></td>
      <td><strong>${r.invoice}</strong><small>${r.edp}</small></td>
      <td>${date}</td>
      <td><strong>${money(r.amount)}</strong></td>
      <td><span class="status-badge status-${statusClass}">${r.status}</span><span class="alert-text">${r.alert || "Sin alertas"}</span></td>
    </tr>`;
  }).join("");
}

function render() {
  const data = getFilteredRecords();
  renderMetrics(data);
  renderCharts(data);
  renderTable(data);
}

["clientFilter", "companyFilter", "periodFilter", "statusFilter"].forEach(id => {
  $(id).addEventListener("change", render);
});

$("clearFilters").addEventListener("click", () => {
  ["clientFilter", "companyFilter", "periodFilter", "statusFilter"].forEach(id => $(id).value = "");
  activeAlert = "";
  document.querySelectorAll(".chip").forEach(chip => chip.classList.toggle("selected", chip.dataset.alert === ""));
  render();
});

$("quickFilters").addEventListener("click", event => {
  const chip = event.target.closest(".chip");
  if (!chip) return;
  activeAlert = chip.dataset.alert;
  document.querySelectorAll(".chip").forEach(c => c.classList.toggle("selected", c === chip));
  render();
});

$("resetButton").addEventListener("click", () => {
  $("clearFilters").click();
});

$("year").textContent = new Date().getFullYear();
populateFilters();
render();
