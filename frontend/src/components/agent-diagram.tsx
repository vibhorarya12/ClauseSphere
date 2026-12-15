type AgentNode = {
  id: string;
  title: string;
  role: string;
  x: number;
  y: number;
};

const NODES: AgentNode[] = [
  {
    id: "document",
    title: "Document Understanding",
    role: "Structure and context",
    x: 17,
    y: 50,
  },
  {
    id: "payment",
    title: "Payment Analysis",
    role: "Terms, interest, credits",
    x: 50,
    y: 14,
  },
  {
    id: "liability",
    title: "Liability Analysis",
    role: "Limits and caps",
    x: 83,
    y: 50,
  },
  {
    id: "evidence",
    title: "Evidence Verification",
    role: "Checks every finding",
    x: 50,
    y: 86,
  },
];

export function AgentDiagram() {
  return (
    <div
      role="img"
      aria-label="Diagram: a supervisor agent in the centre coordinates four specialized agents for document understanding, payment analysis, liability analysis and evidence verification."
      className="relative mx-auto aspect-square w-full max-w-[680px] sm:aspect-[5/4]"
    >
      {/* Structural grid, faded toward the edges */}
      <div
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(var(--color-line-dark)_1px,transparent_1px),linear-gradient(90deg,var(--color-line-dark)_1px,transparent_1px)] bg-[size:44px_44px] opacity-40 [mask-image:radial-gradient(ellipse_at_center,black_35%,transparent_75%)]"
      />

      <svg
        aria-hidden
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
        fill="none"
      >
        {/* Cross-checking perimeter between specialists */}
        <path
          d="M50 14 L83 50 L50 86 L17 50 Z"
          stroke="var(--color-line-dark)"
          strokeWidth="1"
          strokeDasharray="2 5"
          vectorEffect="non-scaling-stroke"
        />
        {NODES.map((node) => (
          <g key={node.id}>
            <path
              d={`M50 50 L${node.x} ${node.y}`}
              stroke="var(--color-line-dark)"
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d={`M50 50 L${node.x} ${node.y}`}
              className="flow"
              stroke="var(--color-lime)"
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
            />
          </g>
        ))}
      </svg>

      {/* Supervisor: the coordinating layer */}
      <div className="absolute left-1/2 top-1/2 aspect-square w-[25%] -translate-x-1/2 -translate-y-1/2">
        <span
          aria-hidden
          className="ring absolute inset-0 rounded-full border border-lime/60"
        />
        <span
          aria-hidden
          className="ring absolute inset-0 rounded-full border border-lime/40 [animation-delay:1.6s]"
        />
        <div className="relative flex h-full w-full flex-col items-center justify-center rounded-full border border-lime bg-ink px-1 text-center">
          <p className="font-serif text-[0.8rem] font-medium leading-[1.05] tracking-[-0.01em] sm:text-[1.2rem]">
            Supervisor Agent
          </p>
          <p className="mt-1 hidden text-[0.66rem] leading-tight text-quiet-dark sm:block">
            Routes and assembles
          </p>
        </div>
      </div>

      {/* Specialized agents */}
      {NODES.map((node) => (
        <div
          key={node.id}
          style={{ left: `${node.x}%`, top: `${node.y}%` }}
          className="absolute w-[28%] -translate-x-1/2 -translate-y-1/2 border border-line-dark bg-ink px-2 py-2 text-center sm:px-3 sm:py-3"
        >
          <p className="text-[0.66rem] font-semibold leading-tight sm:text-[0.82rem]">
            {node.title}
          </p>
          <p className="mt-1 hidden text-[0.68rem] leading-tight text-quiet-dark sm:block">
            {node.role}
          </p>
        </div>
      ))}
    </div>
  );
}
