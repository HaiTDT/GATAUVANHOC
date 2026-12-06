"use client";

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export default function SubmissionTrendChart({
  trend
}: {
  trend: Array<{ date: string; submissions: number }>;
}) {
  const chartData = {
    labels: trend.map((d) => {
      const date = new Date(d.date);
      return `${date.getDate()}/${date.getMonth() + 1}`;
    }),
    datasets: [
      {
        label: "Số lượng bài nộp",
        data: trend.map((d) => d.submissions),
        borderColor: "#2D5F52",
        backgroundColor: "rgba(45, 95, 82, 0.10)",
        fill: true,
        tension: 0.4,
        pointRadius: 4,
        pointBackgroundColor: "#2D5F52",
        borderWidth: 3
      }
    ]
  };

  return (
    <Line
      data={chartData}
      options={{
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: "#1e293b",
            padding: 12,
            cornerRadius: 8
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { font: { size: 10 }, color: "#64748b" }
          },
          y: {
            grid: { color: "rgba(0,0,0,0.05)" },
            ticks: {
              font: { size: 10 },
              color: "#64748b",
              stepSize: 1
            }
          }
        }
      }}
    />
  );
}
