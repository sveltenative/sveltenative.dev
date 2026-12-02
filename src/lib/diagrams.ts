const counter = { value: 0 };

function colorOf(root: HTMLElement, token: string): string {
  const probe = document.createElement("span");
  probe.style.color = `var(${token})`;
  root.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

export async function renderDiagrams(
  root: HTMLElement,
  scheme: "light" | "dark",
): Promise<void> {
  const figures = [
    ...root.querySelectorAll<HTMLElement>("figure[data-diagram]"),
  ];
  if (figures.length === 0) return;
  const { default: mermaid } = await import("mermaid");
  const background = colorOf(root, "--bg-2");
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: "strict",
    theme: "base",
    look: "classic",
    darkMode: scheme === "dark",
    fontFamily: '"Fira Sans", system-ui, sans-serif',
    flowchart: { useMaxWidth: false, curve: "basis" },
    themeVariables: {
      fontSize: "15px",
      background,
      mainBkg: colorOf(root, "--bg-1"),
      primaryColor: colorOf(root, "--bg-1"),
      primaryTextColor: colorOf(root, "--fg-1"),
      primaryBorderColor: colorOf(root, "--fg-4"),
      lineColor: colorOf(root, "--fg-3"),
      textColor: colorOf(root, "--fg-2"),
      edgeLabelBackground: background,
    },
  });
  const render = async (source: string): Promise<string> => {
    counter.value += 1;
    const { svg } = await mermaid.render(`diagram-${counter.value}`, source);
    return svg;
  };
  for (const figure of figures) {
    const source = figure.dataset.source ?? figure.textContent;
    figure.dataset.source = source;
    figure.innerHTML = await render(source);
    const width = figure.querySelector("svg")?.viewBox.baseVal.width ?? 0;
    if (
      width > figure.clientWidth * 1.4 &&
      /^\s*flowchart\s+LR\b/.test(source)
    ) {
      figure.innerHTML = await render(
        source.replace(/^(\s*flowchart\s+)LR\b/, "$1TD"),
      );
    }
  }
}
