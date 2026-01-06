import React, { useState, useEffect, useMemo } from 'react';
import * as d3 from 'd3';
import aiData from './data.json';

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function App() {
  const [monthIndex, setMonthIndex] = useState(0);
  const [geoData, setGeoData] = useState(null);
  const [nodes, setNodes] = useState([]); // This will store our "pushed apart" positions

  const width = 900;
  const height = 500;

  // Constants for Map
  const projection = useMemo(() => d3.geoMercator()
    .scale(140)
    .translate([width / 2.5, height / 1.4]), []);

  const pathGenerator = d3.geoPath().projection(projection);
  const radiusScale = d3.scaleSqrt().domain([0, 45]).range([0, 60]);

  // Color scale - unique color for every company
  const colorScale = d3.scaleOrdinal(d3.schemeTableau10);

  // 1. Fetch World Map
  useEffect(() => {
    d3.json("https://raw.githubusercontent.com/holtzy/D3-graph-gallery/master/DATA/world.geojson")
      .then(data => setGeoData(data));
  }, []);

  // 2. Physics Simulation: This prevents overlapping
  useEffect(() => {
    // Create "nodes" with initial X/Y based on projection
    const simulationData = aiData.map(d => {
      const [initialX, initialY] = projection(d.coords);
      return {
        ...d,
        x: initialX,
        y: initialY,
        targetX: initialX,
        targetY: initialY
      };
    });

    const simulation = d3.forceSimulation(simulationData)
      // Pull bubbles toward their real city coordinates
      .force("x", d3.forceX(d => d.targetX).strength(0.1))
      .force("y", d3.forceY(d => d.targetY).strength(0.1))
      // Push bubbles apart so they just touch
      // We use a fixed radius or a dynamic one based on current funding
      .force("collide", d3.forceCollide(d => {
        const totalSoFar = d.funding
          .filter(f => f.m <= monthIndex)
          .reduce((sum, f) => sum + f.amt, 0);
        return radiusScale(totalSoFar) + 2; // +2 for a tiny gap
      }))
      .stop();

    // Run the simulation manually to find stable positions
    for (let i = 0; i < 120; i++) simulation.tick();

    setNodes([...simulationData]);
  }, [monthIndex, projection]); // Re-run whenever month changes (because sizes change)

  return (
    <div style={{ padding: '20px', backgroundColor: '#0f172a', color: 'white', minHeight: '100vh', fontFamily: 'sans-serif' }}>
      <h1 style={{ textAlign: 'center' }}>AI Global Funding 2025</h1>

      <div style={{ maxWidth: '800px', margin: '0 auto 20px auto' }}>
        <input
          type="range" min="0" max="11" value={monthIndex}
          onChange={(e) => setMonthIndex(parseInt(e.target.value))}
          style={{ width: '100%', accentColor: '#00ffcc' }}
        />
        <h2 style={{ textAlign: 'center', color: '#00ffcc' }}>{months[monthIndex]} 2025</h2>
      </div>

      <svg width={width} height={height} style={{ background: '#1e293b', borderRadius: '15px', display: 'block', margin: '0 auto' }}>
        <g className="map-layer">
          {geoData && geoData.features.map((feature, i) => (
            <path
              key={`path-${i}`}
              d={pathGenerator(feature)}
              fill="#334155"
              stroke="#475569"
              strokeWidth="0.5"
            />
          ))}
        </g>

        <g className="bubble-layer">
          {nodes.map((d) => {
            const totalSoFar = d.funding
              .filter(f => f.m <= monthIndex)
              .reduce((sum, f) => sum + f.amt, 0);

            const r = radiusScale(totalSoFar);

            if (totalSoFar === 0) return null; // Don't show if no funding yet

            return (
              <g key={d.company} style={{ transition: 'all 0.5s ease-out' }}>
                <circle
                  cx={d.x}
                  cy={d.y}
                  r={r}
                  fill={colorScale(d.company)}
                  fillOpacity="0.7"
                  stroke="white"
                  strokeWidth="1"
                />
                {/* Name Label in Center */}
                {r > 15 && ( // Only show text if circle is big enough to fit it
                  <text
                    x={d.x}
                    y={d.y}
                    textAnchor="middle"
                    dy=".3em"
                    fontSize={Math.min(r / 3, 12)} // Responsive font size
                    fill="white"
                    fontWeight="bold"
                    style={{ pointerEvents: 'none', textShadow: '1px 1px 2px black' }}
                  >
                    {d.company}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
}

export default App;
