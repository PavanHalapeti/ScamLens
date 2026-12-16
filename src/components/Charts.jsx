import React, { useEffect, useRef } from 'react';
import {
  Chart,
  ArcElement,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Filler,
  DoughnutController,
  LineController,
} from 'chart.js';

Chart.register(
  ArcElement,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Filler,
  DoughnutController,
  LineController
);

export function DoughnutChart({ theme, height = 220, ariaLabel, labels, values, colors }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const isDark = theme === 'dark';

    const config = {
      type: 'doughnut',
      data: {
        labels,
        datasets: [
          {
            data: values,
            backgroundColor: colors,
            borderColor: isDark ? '#18181B' : '#ffffff',
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '68%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: isDark ? '#A1A1AA' : '#475569',
              boxWidth: 10,
              boxHeight: 10,
              padding: 14,
              font: { family: "'Inter', sans-serif", size: 12 },
            },
          },
        },
      },
    };

    const chart = new Chart(canvas, config);
    return () => chart.destroy();
  }, [theme, labels, values, colors]);

  return (
    <div style={{ height }} className="relative w-full">
      <canvas ref={canvasRef} aria-label={ariaLabel} role="img" />
    </div>
  );
}

export function LineChart({ theme, height = 220, ariaLabel, labels, values, datasetLabel }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const isDark = theme === 'dark';

    const config = {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: datasetLabel,
            data: values,
            borderColor: isDark ? '#8B5CF6' : '#7C3AED',
            backgroundColor: isDark ? 'rgba(139, 92, 246, 0.14)' : 'rgba(139, 92, 246, 0.10)',
            borderWidth: 2,
            fill: true,
            tension: 0.25,
            pointRadius: 3,
            pointHoverRadius: 5,
            pointBackgroundColor: isDark ? '#14B8A6' : '#0D9488',
            pointBorderColor: isDark ? '#8B5CF6' : '#7C3AED',
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            grid: { color: 'transparent' },
            ticks: {
              color: isDark ? '#A1A1AA' : '#64748b',
              font: { family: "'JetBrains Mono', monospace", size: 11 },
            },
          },
          y: {
            beginAtZero: true,
            max: 100,
            grid: { color: isDark ? '#27272A' : 'rgba(226, 232, 240, 0.7)' },
            ticks: {
              color: isDark ? '#A1A1AA' : '#64748b',
              font: { family: "'JetBrains Mono', monospace", size: 11 },
            },
          },
        },
        plugins: {
          legend: { display: false },
        },
      },
    };

    const chart = new Chart(canvas, config);
    return () => chart.destroy();
  }, [theme, labels, values, datasetLabel]);

  return (
    <div style={{ height }} className="relative w-full">
      <canvas ref={canvasRef} aria-label={ariaLabel} role="img" />
    </div>
  );
}
