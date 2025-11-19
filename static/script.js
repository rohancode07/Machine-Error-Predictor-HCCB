// Standard sensor ranges
const ranges = {
  temp: [25,45],
  pressure:[2,3],
  flow:[140,180],
  vibration:[0,1],
  fillheight:[245,255],
  power:[2.8,3.8],
  co2:[380,430],
  humidity:[40,60]
};

let donutChart;
let barChart;

// Initialize donut + bar charts on page load
window.addEventListener('load', () => {

  // Donut chart
  const donutCtx = document.getElementById('donutChart').getContext('2d');
  donutChart = new Chart(donutCtx, {
    type: 'doughnut',
    data: {
      labels: ['Safe', 'Error'],
      datasets: [{
        data: [100, 0],
        backgroundColor: ['#29c37a','#e63946'],
        borderWidth: 0
      }]
    },
    options: {
      cutout: '70%',
      plugins: { legend: { display: false }, tooltip: { enabled: false } }
    }
  });

  // Center text
  setDonutCenter('0%');

  // Bar chart
  const barCtx = document.getElementById("barChart").getContext("2d");
  barChart = new Chart(barCtx, {
    type: "bar",
    data: {
      labels: Object.keys(ranges),
      datasets: [{
        label: "Sensor Values",
        data: Object.keys(ranges).map(_ => 0),
        backgroundColor: Object.keys(ranges).map(_ => "#29c37a")
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false }},
      scales: {
        y: { beginAtZero: true }
      }
    }
  });
});

// Set donut chart center text
function setDonutCenter(text){
  const center = document.getElementById('donutCenter');
  if(center) center.innerText = text;
}

// Predict button handler
async function onPredict(){
  const ids = ['temp','pressure','flow','vibration','fillheight','power','co2','humidity'];
  let allFilled = true;

  // Reset borders
  ids.forEach(id => document.getElementById(id).style.border="1px solid #ccc");

  // Check empty fields
  ids.forEach(id => {
    const input = document.getElementById(id);
    if(input.value === "" || input.value === null){
      input.style.border = "2px solid red";
      allFilled = false;
    }
  });

  if(!allFilled){
    alert("⚠ Please fill all sensor input fields before predicting.");
    return;
  }

  // Collect input values
  const inputValues = ids.map(id => Number(document.getElementById(id).value));
  const payload = {};
  ids.forEach((id,i) => payload[id] = inputValues[i]);

  try {
    const res = await fetch("/predict", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await res.json();

    if(data.error){
      alert("Server error: " + data.error);
      document.getElementById("errCode").innerText = "E000";
      document.getElementById("errDesc").innerText = "No fault detected - normal.";
      donutChart.data.datasets[0].data = [100, 0];
      donutChart.update();
      setDonutCenter("0%");
      return;
    }

    // Update donut
    const probPercent = Math.round((data.probability || 0) * 100);
    donutChart.data.datasets[0].data = [100 - probPercent, probPercent];
    donutChart.update();
    setDonutCenter(probPercent + "%");

    // Update error info
    document.getElementById("errCode").innerText = data.error_code || "E000";
    document.getElementById("errDesc").innerText = data.error_description || "No fault detected - normal.";

    // 🔥 Update BAR CHART with sensor values + highlight abnormal
    updateBarChart(payload);

  } catch(err){
    alert("Error communicating with server: " + err);
    document.getElementById("errCode").innerText = "E000";
    document.getElementById("errDesc").innerText = "No fault detected - normal.";
    donutChart.data.datasets[0].data = [100, 0];
    donutChart.update();
    setDonutCenter("0%");
  }
}

// ---------------------------------------------
// 🔥 BAR CHART UPDATE FUNCTION
// ---------------------------------------------
function updateBarChart(values){
  const labels = Object.keys(ranges);
  const bgColors = [];

  labels.forEach(key => {
    const v = values[key];
    const [min,max] = ranges[key];

    if(v < min || v > max){
      bgColors.push("#e63946");  // red → abnormal
    } else {
      bgColors.push("#29c37a");  // green → normal
    }
  });

  barChart.data.datasets[0].data = labels.map(key => values[key]);
  barChart.data.datasets[0].backgroundColor = bgColors;
  barChart.update();
}