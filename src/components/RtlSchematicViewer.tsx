import React, { useState, useMemo, useEffect } from "react";
import { YosysJsonRoot } from "../types/netlist";
import { parseYosysJsonToGraph, GraphNodeLayout, GraphEdgeLayout } from "../utils/netlistParser";
import { runBrowserSynthesis } from "../utils/browserEdaEngine";
import { ZoomIn, ZoomOut, RefreshCw, Cpu, GitFork, Zap } from "lucide-react";

interface RtlSchematicViewerProps {
  verilogCode?: string;
  netlist?: YosysJsonRoot | null;
}

export const RtlSchematicViewer: React.FC<RtlSchematicViewerProps> = ({ verilogCode, netlist }) => {
  const [selectedNode, setSelectedNode] = useState<GraphNodeLayout | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<GraphEdgeLayout | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [serverNetlist, setServerNetlist] = useState<YosysJsonRoot | null>(null);

  useEffect(() => {
    let cancelled = false;
    const fetchNetlist = async () => {
      try {
        const res = await fetch("/schematic/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ verilog_code: verilogCode }),
        });
        if (res.ok) {
          const data = await res.json();
          if (!cancelled && data && data.modules) {
            setServerNetlist(data);
          }
        }
      } catch {
        // Standalone browser fallback
      }
    };
    fetchNetlist();
    return () => {
      cancelled = true;
    };
  }, [verilogCode]);

  // Compute netlist from Verilog if not directly provided
  const activeNetlist = useMemo(() => {
    if (netlist && Object.keys(netlist.modules).length > 0) {
      return netlist;
    }
    if (serverNetlist && Object.keys(serverNetlist.modules).length > 0) {
      return serverNetlist;
    }
    const res = runBrowserSynthesis(
      verilogCode ||
        "module top(input clk, input btnC, input [3:0] sw, output [3:0] led); reg [27:0] counter; always @(posedge clk) counter <= counter + 1; assign led = sw ^ counter[27:24]; endmodule"
    );
    return res.netlistJson;
  }, [netlist, serverNetlist, verilogCode]);

  const topModule = Object.keys(activeNetlist.modules)[0] || "top";
  const graph = useMemo(() => parseYosysJsonToGraph(activeNetlist, topModule), [activeNetlist, topModule]);

  // Calculate canvas dimensions
  const maxX = Math.max(...graph.nodes.map((n) => n.x + n.width), 1180) + 80;
  const maxY = Math.max(...graph.nodes.map((n) => n.y + n.height), 650) + 80;

  return (
    <div
      className="grid grid-cols-1 lg:grid-cols-4 gap-2.5 p-2.5 h-full overflow-hidden select-none text-[12px]"
      style={{
        backgroundColor: "var(--bg-app)",
        color: "var(--text-main)",
      }}
    >
      {/* Schematic Canvas Area */}
      <div
        className="lg:col-span-3 flex flex-col gap-2 h-full overflow-hidden rounded-[2px] border p-2 relative"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-main)",
        }}
      >
        {/* Canvas Toolbar */}
        <div
          className="flex items-center justify-between border-b pb-2"
          style={{ borderColor: "var(--border-main)" }}
        >
          <div className="flex items-center gap-2">
            <GitFork className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h2 className="text-[12px] font-bold text-[var(--text-main)]">
              RTL Elaborated Gate Schematic <span className="text-[11px] font-mono text-blue-600 dark:text-blue-400">({topModule})</span>
            </h2>
            <span className="text-[11px] font-mono text-[var(--text-secondary)] ml-2">
              {graph.nodes.length} Primitive Cells • {graph.edges.length} Routed Nets
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.1).toFixed(1))))}
              className="p-1 rounded-[2px] border hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] transition-colors"
              style={{ borderColor: "var(--border-main)" }}
              title="Zoom Out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span
              className="text-[11px] font-mono text-[var(--text-secondary)] min-w-[44px] text-center px-1.5 py-0.5 rounded-[2px] border"
              style={{ borderColor: "var(--border-main)", backgroundColor: "var(--bg-header)" }}
            >
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.1).toFixed(1))))}
              className="p-1 rounded-[2px] border hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] transition-colors"
              style={{ borderColor: "var(--border-main)" }}
              title="Zoom In"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                setZoom(1);
                setSelectedNode(null);
                setSelectedEdge(null);
              }}
              className="p-1 rounded-[2px] border hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] transition-colors"
              style={{ borderColor: "var(--border-main)" }}
              title="Reset View"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Scrollable Diagram Canvas */}
        <div
          className="flex-1 overflow-auto relative p-3 rounded-[2px] border select-none"
          style={{
            borderColor: "var(--border-main)",
            backgroundColor: "var(--bg-canvas, #ffffff)",
          }}
        >
          <div
            className="relative transition-transform duration-100 origin-top-left"
            style={{
              width: `${maxX}px`,
              height: `${maxY}px`,
              transform: `scale(${zoom})`,
            }}
          >
            {/* SVG Edges Layer */}
            <svg
              className="absolute inset-0 pointer-events-none"
              style={{ width: `${maxX}px`, height: `${maxY}px` }}
            >
              <defs>
                <marker
                  id="arrow-default"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 9 5 L 0 9 z" fill="#0284c7" />
                </marker>
                <marker
                  id="arrow-highlight"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 9 5 L 0 9 z" fill="#2563eb" />
                </marker>
              </defs>

              {graph.edges.map((edge) => {
                const isConnected =
                  hoveredNodeId === edge.source ||
                  hoveredNodeId === edge.target ||
                  selectedNode?.id === edge.source ||
                  selectedNode?.id === edge.target;

                const isEdgeSelected =
                  selectedEdge?.source === edge.source &&
                  selectedEdge?.target === edge.target &&
                  selectedEdge?.id === edge.id;

                const strokeColor = isEdgeSelected
                  ? "#2563eb"
                  : isConnected
                  ? "#0284c7"
                  : "#94a3b8";

                const strokeWidth = isEdgeSelected ? 2.5 : isConnected ? 2 : 1.2;

                const midX = (edge.x1 + edge.x2) / 2;
                const points = `${edge.x1},${edge.y1} ${midX},${edge.y1} ${midX},${edge.y2} ${edge.x2},${edge.y2}`;

                return (
                  <g key={edge.id} className="cursor-pointer pointer-events-auto">
                    <polyline
                      points={points}
                      fill="none"
                      stroke="transparent"
                      strokeWidth="12"
                      onClick={() => {
                        setSelectedEdge(edge);
                        setSelectedNode(null);
                      }}
                    />
                    <polyline
                      points={points}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={strokeWidth}
                      markerEnd={isEdgeSelected || isConnected ? "url(#arrow-highlight)" : "url(#arrow-default)"}
                      className="transition-colors duration-150"
                    />
                  </g>
                );
              })}
            </svg>

            {/* Nodes Layer */}
            {graph.nodes.map((node) => {
              const isSelected = selectedNode?.id === node.id;
              const isHovered = hoveredNodeId === node.id;

              return (
                <div
                  key={node.id}
                  onClick={() => {
                    setSelectedNode(node);
                    setSelectedEdge(null);
                  }}
                  onMouseEnter={() => setHoveredNodeId(node.id)}
                  onMouseLeave={() => setHoveredNodeId(null)}
                  className={`absolute flex flex-col justify-between p-2 rounded-[2px] border cursor-pointer transition-all duration-150 ${
                    isSelected
                      ? "ring-2 ring-blue-500 shadow-md border-blue-600 bg-blue-50/90 dark:bg-blue-950/90"
                      : isHovered
                      ? "border-blue-400 bg-[var(--bg-hover)] shadow-sm"
                      : "border-[var(--border-main)] bg-[var(--bg-surface)] hover:border-slate-400"
                  }`}
                  style={{
                    left: `${node.x}px`,
                    top: `${node.y}px`,
                    width: `${node.width}px`,
                    height: `${node.height}px`,
                  }}
                >
                  <div className="flex items-center justify-between border-b pb-1" style={{ borderColor: "var(--border-main)" }}>
                    <span className="font-bold text-[11px] truncate text-[var(--text-main)]" title={node.label}>
                      {node.label}
                    </span>
                    <span className="text-[10px] font-mono px-1 py-0.2 rounded-[2px] bg-[var(--bg-header)] text-[var(--text-secondary)] border" style={{ borderColor: "var(--border-main)" }}>
                      {node.type}
                    </span>
                  </div>

                  <div className="flex justify-between items-center text-[10px] font-mono text-[var(--text-secondary)] pt-1">
                    <div className="flex flex-col gap-0.5">
                      {node.inputs.map((pinBit) => (
                        <span key={pinBit} className="truncate max-w-[50px]" title={`Bit ${pinBit}`}>
                          ◀ {pinBit}
                        </span>
                      ))}
                    </div>
                    <div className="flex flex-col gap-0.5 text-right">
                      {node.outputs.map((pinBit) => (
                        <span key={pinBit} className="truncate max-w-[50px] text-blue-600 dark:text-blue-400" title={`Bit ${pinBit}`}>
                          {pinBit} ▶
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right Column: Node & Edge Inspector */}
      <div
        className="flex flex-col gap-2 h-full overflow-hidden rounded-[2px] border p-2.5"
        style={{
          backgroundColor: "var(--bg-surface)",
          borderColor: "var(--border-main)",
        }}
      >
        <div className="flex items-center gap-2 border-b pb-2" style={{ borderColor: "var(--border-main)" }}>
          <Cpu className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          <h3 className="text-[12px] font-bold text-[var(--text-main)]">Primitive Properties</h3>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 text-[11px]">
          {selectedNode ? (
            <div className="space-y-2 font-mono">
              <div className="p-2 rounded-[2px] border bg-[var(--bg-header)]" style={{ borderColor: "var(--border-main)" }}>
                <span className="text-[10px] text-[var(--text-muted)] block">Instance Label:</span>
                <span className="font-bold text-blue-600 dark:text-blue-400 text-[12px]">{selectedNode.label}</span>
              </div>

              <div className="p-2 rounded-[2px] border" style={{ borderColor: "var(--border-main)" }}>
                <span className="text-[10px] text-[var(--text-muted)] block">Primitive Cell Type:</span>
                <span className="font-bold text-[var(--text-main)]">{selectedNode.type}</span>
              </div>

              <div className="p-2 rounded-[2px] border space-y-1" style={{ borderColor: "var(--border-main)" }}>
                <span className="text-[10px] text-[var(--text-muted)] block font-bold">Input Bits:</span>
                {selectedNode.inputs.map((pinBit) => (
                  <div key={pinBit} className="flex justify-between text-[10.5px]">
                    <span className="text-[var(--text-secondary)]">Pin:</span>
                    <span className="text-[var(--text-main)]">Bit #{pinBit}</span>
                  </div>
                ))}
              </div>

              <div className="p-2 rounded-[2px] border space-y-1" style={{ borderColor: "var(--border-main)" }}>
                <span className="text-[10px] text-[var(--text-muted)] block font-bold">Output Bits:</span>
                {selectedNode.outputs.map((pinBit) => (
                  <div key={pinBit} className="flex justify-between text-[10.5px]">
                    <span className="text-blue-600 dark:text-blue-400">Pin:</span>
                    <span className="text-[var(--text-main)]">Bit #{pinBit}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : selectedEdge ? (
            <div className="space-y-2 font-mono">
              <div className="p-2 rounded-[2px] border bg-[var(--bg-header)]" style={{ borderColor: "var(--border-main)" }}>
                <span className="text-[10px] text-[var(--text-muted)] block">Net Identifier:</span>
                <span className="font-bold text-blue-600 dark:text-blue-400 text-[12px]">Net #{edgeId(selectedEdge)}</span>
              </div>
              <div className="p-2 rounded-[2px] border" style={{ borderColor: "var(--border-main)" }}>
                <span className="text-[10px] text-[var(--text-muted)] block">Source Cell:</span>
                <span className="text-[var(--text-main)]">{selectedEdge.source}</span>
              </div>
              <div className="p-2 rounded-[2px] border" style={{ borderColor: "var(--border-main)" }}>
                <span className="text-[10px] text-[var(--text-muted)] block">Target Cell:</span>
                <span className="text-[var(--text-main)]">{selectedEdge.target}</span>
              </div>
            </div>
          ) : (
            <div className="text-[var(--text-secondary)] text-center py-8 space-y-2">
              <Zap className="w-6 h-6 text-[var(--text-muted)] mx-auto opacity-50" />
              <p>Click on any gate, flip-flop, LUT, or net in the schematic to view its connectivity and netlist properties.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

function edgeId(edge: GraphEdgeLayout): string {
  return edge.bit !== undefined ? String(edge.bit) : edge.id;
}
