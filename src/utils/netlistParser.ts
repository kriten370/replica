import { YosysJsonRoot, SchematicNode, SchematicEdge } from "../types/netlist";

export interface GraphNodeLayout extends SchematicNode {
  width: number;
  height: number;
  x: number;
  y: number;
}

export interface GraphEdgeLayout extends SchematicEdge {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  bit?: number;
}

export function parseYosysJsonToGraph(jsonRoot: YosysJsonRoot, topModuleName: string) {
  const mod = jsonRoot.modules[topModuleName];
  if (!mod) {
    const keys = Object.keys(jsonRoot.modules);
    if (keys.length === 0) {
      throw new Error("No modules found in Yosys JSON netlist.");
    }
    topModuleName = keys[0];
  }
  const targetMod = jsonRoot.modules[topModuleName];

  const nodes: GraphNodeLayout[] = [];
  const edges: GraphEdgeLayout[] = [];
  const bitSourceMap = new Map<number, { nodeId: string; pinName: string }>();

  // 1. Primary Input Ports (Leftmost column: X = 50)
  let yIn = 50;
  for (const [portName, portInfo] of Object.entries(targetMod.ports)) {
    if (portInfo.direction === "input") {
      const nodeId = `in_${portName}`;
      const height = Math.max(48, portInfo.bits.length * 16 + 24);
      nodes.push({
        id: nodeId,
        type: "inputPort",
        label: portName,
        inputs: [],
        outputs: portInfo.bits.map(String),
        x: 50,
        y: yIn,
        width: 140,
        height: height,
      });
      portInfo.bits.forEach((b) => bitSourceMap.set(b, { nodeId, pinName: portName }));
      yIn += height + 30;
    }
  }

  // 2. Logic Cells and Registers
  // Separate combinational gates from sequential flip-flops into two columns
  const cellEntries = Object.entries(targetMod.cells);
  const combCells: [string, any][] = [];
  const seqCells: [string, any][] = [];

  for (const entry of cellEntries) {
    const rawType = entry[1].type.replace(/^\$/, "").toLowerCase();
    if (rawType.includes("dff") || rawType.includes("ff") || rawType.includes("reg")) {
      seqCells.push(entry);
    } else {
      combCells.push(entry);
    }
  }

  // Column 1: Combinational Gates (X = 350)
  let yComb = 50;
  for (const [cellName, cell] of combCells) {
    const rawType = cell.type.replace(/^\$/, "");
    const cleanLabel = `${cellName}\n[${rawType}]`;
    const inputBits: string[] = [];
    const outputBits: string[] = [];

    for (const [pin, bits] of Object.entries(cell.connections)) {
      if (pin.match(/^(Y|Q|OUT)$/i)) {
        outputBits.push(...(bits as number[]).map(String));
        (bits as number[]).forEach((b) => bitSourceMap.set(b, { nodeId: cellName, pinName: pin }));
      } else {
        inputBits.push(...(bits as number[]).map(String));
      }
    }

    const height = Math.max(64, Math.max(inputBits.length, outputBits.length) * 18 + 36);
    nodes.push({
      id: cellName,
      type: rawType,
      label: cleanLabel,
      inputs: inputBits,
      outputs: outputBits,
      x: 350,
      y: yComb,
      width: 170,
      height: height,
    });
    yComb += height + 30;
  }

  // Column 2: Sequential Cells / Flip-Flops (X = 660)
  let ySeq = 50;
  for (const [cellName, cell] of seqCells) {
    const rawType = cell.type.replace(/^\$/, "");
    const cleanLabel = `${cellName}\n[${rawType}]`;
    const inputBits: string[] = [];
    const outputBits: string[] = [];

    for (const [pin, bits] of Object.entries(cell.connections)) {
      if (pin.match(/^(Y|Q|OUT)$/i)) {
        outputBits.push(...(bits as number[]).map(String));
        (bits as number[]).forEach((b) => bitSourceMap.set(b, { nodeId: cellName, pinName: pin }));
      } else {
        inputBits.push(...(bits as number[]).map(String));
      }
    }

    const height = Math.max(72, Math.max(inputBits.length, outputBits.length) * 18 + 36);
    nodes.push({
      id: cellName,
      type: rawType,
      label: cleanLabel,
      inputs: inputBits,
      outputs: outputBits,
      x: 660,
      y: ySeq,
      width: 170,
      height: height,
    });
    ySeq += height + 30;
  }

  // 3. Primary Output Ports (Rightmost column: X = 980)
  let yOut = 50;
  for (const [portName, portInfo] of Object.entries(targetMod.ports)) {
    if (portInfo.direction === "output") {
      const nodeId = `out_${portName}`;
      const height = Math.max(48, portInfo.bits.length * 16 + 24);
      nodes.push({
        id: nodeId,
        type: "outputPort",
        label: portName,
        inputs: portInfo.bits.map(String),
        outputs: [],
        x: 980,
        y: yOut,
        width: 140,
        height: height,
      });
      yOut += height + 30;
    }
  }

  // Node lookup map for coordinates
  const nodeMap = new Map<string, GraphNodeLayout>();
  nodes.forEach((n) => nodeMap.set(n.id, n));

  // 4. Construct Precise Edges with Pin Coordinates
  let edgeId = 0;
  for (const targetNode of nodes) {
    targetNode.inputs.forEach((bitStr, inIdx) => {
      const b = parseInt(bitStr, 10);
      const srcInfo = bitSourceMap.get(b);
      if (srcInfo && srcInfo.nodeId !== targetNode.id) {
        const srcNode = nodeMap.get(srcInfo.nodeId);
        if (srcNode) {
          const x1 = srcNode.x + srcNode.width;
          const y1 = srcNode.y + srcNode.height / 2;
          const x2 = targetNode.x;
          const y2 = targetNode.y + 24 + inIdx * 18;

          edges.push({
            id: `e_${edgeId++}`,
            source: srcNode.id,
            target: targetNode.id,
            label: `net_${b}`,
            bit: b,
            x1,
            y1,
            x2,
            y2,
          });
        }
      }
    });
  }

  return { nodes, edges };
}
