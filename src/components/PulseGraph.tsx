import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';

export interface Metric {
  topic: string;
  name?: string;
  strength: number;
  engagement: number;
}

interface PulseGraphProps {
  metrics: Metric[];
}

export const PulseGraph: React.FC<PulseGraphProps> = ({ metrics }) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current || !metrics || metrics.length === 0) return;

    // Sanitize metrics so topics and values are always valid
    const safeMetrics: Metric[] = metrics.map((d, i) => ({
      topic: d.topic || d.name || `Topic ${i + 1}`,
      name: d.name || d.topic || `Topic ${i + 1}`,
      strength: typeof d.strength === 'number' && !isNaN(d.strength) ? Math.min(Math.max(d.strength, 0), 100) : 50,
      engagement: typeof d.engagement === 'number' && !isNaN(d.engagement) ? Math.min(Math.max(d.engagement, 0), 100) : 50,
    }));

    const width = containerRef.current.clientWidth || 600;
    const height = 300;
    const margin = { top: 20, right: 30, bottom: 40, left: 40 };

    // Clear previous
    d3.select(containerRef.current).selectAll('*').remove();

    const svg = d3.select(containerRef.current)
      .append('svg')
      .attr('width', width)
      .attr('height', height)
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('style', 'max-width: 100%; height: auto; height: intrinsic;');

    const x = d3.scaleBand()
      .domain(safeMetrics.map(d => d.topic))
      .range([margin.left, width - margin.right])
      .padding(0.1);

    const y = d3.scaleLinear()
      .domain([0, 100])
      .nice()
      .range([height - margin.bottom, margin.top]);

    // Add Grid
    svg.append("g")
      .attr("class", "grid")
      .attr("transform", `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x).tickSize(-(height - margin.top - margin.bottom)).tickFormat(() => ""))
      .attr("stroke", "currentColor")
      .attr("stroke-opacity", 0.1);

    svg.append("g")
      .attr("class", "grid")
      .attr("transform", `translate(${margin.left},0)`)
      .call(d3.axisLeft(y).tickSize(-(width - margin.left - margin.right)).tickFormat(() => ""))
      .attr("stroke", "currentColor")
      .attr("stroke-opacity", 0.1);

    // Axes
    svg.append('g')
      .attr('transform', `translate(0,${height - margin.bottom})`)
      .call(d3.axisBottom(x))
      .selectAll("text")
      .attr("transform", "translate(-10,0)rotate(-25)")
      .style("text-anchor", "end")
      .attr("class", "text-xs font-mono text-dim");

    svg.append('g')
      .attr('transform', `translate(${margin.left},0)`)
      .call(d3.axisLeft(y))
      .attr("class", "text-xs font-mono text-dim");

    // Line generator for "pulse" effect
    const line = d3.line<Metric>()
      .x(d => (x(d.topic) ?? margin.left) + x.bandwidth() / 2)
      .y(d => y(d.strength))
      .curve(d3.curveMonotoneX);

    // Add gradient for line
    const defs = svg.append("defs");
    const gradient = defs.append("linearGradient")
      .attr("id", "pulse-gradient")
      .attr("x1", "0%")
      .attr("y1", "0%")
      .attr("x2", "100%")
      .attr("y2", "0%");
    gradient.append("stop").attr("offset", "0%").attr("stop-color", "#d97706"); // amber-600
    gradient.append("stop").attr("offset", "100%").attr("stop-color", "#0d9488"); // teal-600

    // Draw Line (Trend Strength)
    const path = svg.append('path')
      .datum(safeMetrics)
      .attr('fill', 'none')
      .attr('stroke', 'url(#pulse-gradient)')
      .attr('stroke-width', 3)
      .attr('d', line);

    try {
      const node = path.node();
      if (node) {
        const totalLength = node.getTotalLength();
        if (totalLength && !isNaN(totalLength)) {
          path
            .attr("stroke-dasharray", `${totalLength} ${totalLength}`)
            .attr("stroke-dashoffset", totalLength)
            .transition()
            .duration(2000)
            .ease(d3.easeCubicOut)
            .attr("stroke-dashoffset", 0);
        }
      }
    } catch {
      // Graceful fallback if getTotalLength is unavailable in environment
    }

    // Draw Bars (Engagement Probability)
    svg.append('g')
      .selectAll('rect')
      .data(safeMetrics)
      .join('rect')
      .attr('x', d => x(d.topic) ?? margin.left)
      .attr('width', x.bandwidth())
      .attr('y', height - margin.bottom)
      .attr('height', 0)
      .attr('fill', '#0d9488') // teal-600
      .attr('opacity', 0.2)
      .transition()
      .duration(1500)
      .delay((_, i) => i * 200)
      .attr('y', d => y(d.engagement))
      .attr('height', d => Math.max(0, height - margin.bottom - y(d.engagement)));

    // Data points for strength
    svg.append('g')
      .selectAll('circle')
      .data(safeMetrics)
      .join('circle')
      .attr('cx', d => (x(d.topic) ?? margin.left) + x.bandwidth() / 2)
      .attr('cy', d => y(d.strength))
      .attr('r', 0)
      .attr('fill', '#d97706') // amber-600
      .transition()
      .duration(1000)
      .delay(1000)
      .attr('r', 5);

    // Labels
    const legend = svg.append('g').attr('transform', `translate(${width - 150}, ${margin.top})`);
    
    legend.append('rect').attr('x', 0).attr('y', 0).attr('width', 10).attr('height', 10).attr('fill', '#d97706');
    legend.append('text').attr('x', 15).attr('y', 9).attr('class', 'text-[10px] font-mono fill-dim').text('Trend Strength');

    legend.append('rect').attr('x', 0).attr('y', 15).attr('width', 10).attr('height', 10).attr('fill', '#0d9488').attr('opacity', 0.5);
    legend.append('text').attr('x', 15).attr('y', 24).attr('class', 'text-[10px] font-mono fill-dim').text('Engagement Prob.');

  }, [metrics]);

  return (
    <div className="w-full bg-background border border-line rounded-lg p-4 mb-8">
      <h3 className="text-sm font-mono uppercase tracking-widest text-amber mb-4">Trend Pulse & Engagement</h3>
      <div ref={containerRef} className="w-full h-[300px]" />
    </div>
  );
};
