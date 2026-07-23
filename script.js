const data = {
  car:  { time: 25, cost: 7000,  co2: 0.16 },
  bus:  { time: 42, cost: 3550,  co2: 0.04 },
  bike: { time: 40, cost: 0,     co2: 0    },
  walk: { time: 120,cost: 0,     co2: 0    }
};
 
const form = document.getElementById('mobilityForm');
const results = document.getElementById('results');
const tableBody = document.getElementById('tableBody');
const recText = document.getElementById('recText');
 
let chart;
 
form.addEventListener('submit', function (e) {
  e.preventDefault();
 
  const distance = parseFloat(document.getElementById('distance').value);
  const transport = document.getElementById('transport').value;
  const timeOfDay = document.getElementById('timeOfDay').value;
 
  // Factor de pico
  const peakFactor = timeOfDay === 'peak' ? 1.2 : 1;
 
  const selected = data[transport];
  const time = selected.time * (distance / 10) * peakFactor;
  const cost = selected.cost * (distance / 10);
  const co2  = selected.co2 * distance * peakFactor;
 
  // Mejor alternativa
  let best = 'bike';
  if (distance < 3) best = 'walk';
  else if (distance > 20) best = 'bus';
 
  const bestData = data[best];
  const bestTime = bestData.time * (distance / 10) * peakFactor;
  const bestCost = bestData.cost * (distance / 10);
  const bestCo2  = bestData.co2 * distance * peakFactor;
 
  tableBody.innerHTML = `
    <tr><td>Tiempo</td><td>${time.toFixed(0)} min</td><td class="best">${bestTime.toFixed(0)} min (${best === 'bike' ? 'Bicicleta' : best === 'walk' ? 'Caminar' : best === 'bus' ? 'Bus' : 'Auto'})</td></tr>
    <tr><td>Costo</td><td>$${cost.toLocaleString()}</td><td class="best">$${bestCost.toLocaleString()}</td></tr>
    <tr><td>CO₂ emitido</td><td>${co2.toFixed(2)} kg</td><td class="best">${bestCo2.toFixed(2)} kg</td></tr>
  `;
 
  recText.innerHTML = distance < 5
    ? "Camina o ve en bicicleta. ¡Es lo más sostenible!"
    : distance < 15
    ? "¡La bicicleta es ideal para esta distancia!"
    : "Para trayectos largos, el bus es mucho más ecológico que el carro";
 
  // El contenedor debe estar visible ANTES de crear/medir el canvas,
  // si no, Chart.js lo inicializa con tamaño 0 y las barras quedan estáticas.
  results.style.display = 'block';
 
  const co2Values = [
    data.car.co2 * distance * peakFactor,
    data.bus.co2 * distance * peakFactor,
    data.bike.co2 * distance * peakFactor,
    data.walk.co2 * distance * peakFactor
  ];
 
  if (!chart) {
    // Primera vez: se crea la gráfica (animación de entrada de las barras).
    const ctx = document.getElementById('impactChart').getContext('2d');
    chart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ['Auto', 'Bus', 'Bicicleta', 'Caminar'],
        datasets: [{
          label: 'Emisiones CO₂ (kg)',
          data: co2Values,
          backgroundColor: ['#55606b', '#e8a324', '#1f9d63', '#0f8a7c'],
          borderRadius: 10,
          borderSkipped: false,
        }]
      },
      options: {
        responsive: true,
        animation: { duration: 700, easing: 'easeOutQuart' },
        plugins: {
          title: { display: true, text: 'Comparación de emisiones CO₂ por medio de transporte', font: { size: 16, family: 'IBM Plex Sans' } },
          legend: { display: false }
        },
        scales: { y: { beginAtZero: true, title: { display: true, text: 'kg de CO₂' } } }
      }
    });
  } else {
    // Siguientes cálculos: se actualizan los datos del mismo chart,
    // así Chart.js anima la transición (las barras se mueven) entre el valor anterior y el nuevo.
    chart.data.datasets[0].data = co2Values;
    chart.update();
  }
 
  results.scrollIntoView({ behavior: 'smooth' });
});
 
/* =========================================================
   CAPA DE INTERACCIÓN — controles visuales que alimentan
   los mismos <select> / <input> originales, sin tocar la
   lógica de cálculo de arriba.
   ========================================================= */
 
// --- Distancia: slider <-> input numérico sincronizados ---
const distanceInput = document.getElementById('distance');
const distanceRange = document.getElementById('distanceRange');
 
function updateRangeFill(range) {
  const min = Number(range.min), max = Number(range.max), val = Number(range.value);
  const pct = ((val - min) / (max - min)) * 100;
  range.style.setProperty('--fill', pct + '%');
}
 
distanceRange.addEventListener('input', () => {
  distanceInput.value = distanceRange.value;
  updateRangeFill(distanceRange);
});
 
distanceInput.addEventListener('input', () => {
  let v = Number(distanceInput.value);
  if (Number.isFinite(v)) {
    v = Math.min(100, Math.max(1, v));
    distanceRange.value = v;
    updateRangeFill(distanceRange);
  }
});
 
updateRangeFill(distanceRange);
 
// --- Selector de modo de transporte (tarjetas) ---
const transportSelect = document.getElementById('transport');
const modeButtons = document.querySelectorAll('.mode-btn');
const routeStops = document.querySelectorAll('.route-line .stop');
 
function setTransport(mode) {
  transportSelect.value = mode;
 
  modeButtons.forEach(btn => btn.classList.toggle('active', btn.dataset.mode === mode));
  routeStops.forEach(stop => stop.classList.toggle('active', stop.dataset.mode === mode));
}
 
modeButtons.forEach(btn => {
  btn.addEventListener('click', () => setTransport(btn.dataset.mode));
});
 
// --- Selector de hora del día (toggle) ---
const timeSelect = document.getElementById('timeOfDay');
const timeButtons = document.querySelectorAll('.time-btn');
 
function setTimeOfDay(value) {
  timeSelect.value = value;
  timeButtons.forEach(btn => btn.classList.toggle('active', btn.dataset.time === value));
}
 
timeButtons.forEach(btn => {
  btn.addEventListener('click', () => setTimeOfDay(btn.dataset.time));
});
 
// --- Estado inicial (coincide con las opciones por defecto del HTML) ---
setTransport(transportSelect.value);
setTimeOfDay(timeSelect.value);