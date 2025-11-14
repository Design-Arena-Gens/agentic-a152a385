"use client";

import { useMemo, useState } from "react";
import { analyzeScript } from "../lib/analyzer";
import type { AnalysisResult } from "../lib/types";

const SAMPLE = `INT. COFFEE SHOP - MORNING

A cozy, sunlit cafe. Barista STEVIE (30s) polishes cups. 

JUNE (28), focused, types rapidly on a laptop.

A bell RINGS. 

MARCO (30s), slightly out of breath, enters.

MARCO
JUNE!

People glance. June looks up, surprised.

CUT TO:

EXT. CITY STREET - DUSK

Cars rush by. Neon signs flicker. 

JUNE and MARCO argue at the curb, tension rising.

SMASH CUT TO:

INT. APARTMENT - NIGHT

Quiet. A single lamp. 

JUNE stares at a photo, tears forming.`;

function download(filename: string, data: object) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function copy(text: string) {
  navigator.clipboard.writeText(text).catch(() => {});
}

export default function Page() {
  const [script, setScript] = useState(SAMPLE);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);

  const elementCount = result?.elements.length ?? 0;

  const run = async () => {
    setLoading(true);
    try {
      const res = analyzeScript(script);
      setResult(res);
    } finally {
      setLoading(false);
    }
  };

  const prompts = useMemo(() => {
    if (!result) return [] as { id: string; start: string; end: string }[];
    return result.elements.map(el => ({
      id: el.id,
      start: [
        el.startFrame.summary,
        "| keywords:",
        [...el.startFrame.keywords, ...el.consistency.style, ...el.consistency.palette, `ar ${el.consistency.aspectRatio}`].join(", "),
        ...(Object.entries(el.consistency.characterProfiles).length
          ? ["| identities:", Object.entries(el.consistency.characterProfiles).map(([n, v]) => `${n}: ${v.join(", ")}`).join("; ")]
          : []),
      ].join(" \n"),
      end: [
        el.endFrame.summary,
        "| keywords:",
        [...el.endFrame.keywords, ...el.consistency.style, ...el.consistency.palette, `ar ${el.consistency.aspectRatio}`].join(", "),
        ...(Object.entries(el.consistency.characterProfiles).length
          ? ["| identities:", Object.entries(el.consistency.characterProfiles).map(([n, v]) => `${n}: ${v.join(", ")}`).join("; ")]
          : []),
      ].join(" \n"),
    }));
  }, [result]);

  return (
    <div className="container">
      <div className="header">
        <div>
          <div className="brand">Storyboard Visual Prompt Generator</div>
          <div className="muted">Step 1: Paste script ? Step 2: Generate start/end frame prompts</div>
        </div>
        <div className="toolbar">
          <button onClick={() => setScript(SAMPLE)}>Load sample</button>
          <button onClick={() => setScript("")}>Clear</button>
        </div>
      </div>

      <div className="grid">
        <div className="card">
          <h2>Script input</h2>
          <textarea
            value={script}
            onChange={(e) => setScript(e.target.value)}
            placeholder="Paste screenplay/script text including scene headings, actions, dialogue..."
          />
          <div className="toolbar" style={{ marginTop: 8 }}>
            <button onClick={run} disabled={loading || !script.trim()}>{loading ? "Analyzing..." : "Analyze Script"}</button>
            {result && (
              <>
                <button onClick={() => download("storyboard.json", result)}>Download JSON</button>
                <button onClick={() => copy(JSON.stringify(result, null, 2))}>Copy JSON</button>
              </>
            )}
          </div>
        </div>

        <div className="card">
          <h2>Overview</h2>
          {!result ? (
            <div className="muted">No analysis yet. Run the analyzer to see visual elements.</div>
          ) : (
            <div className="kv">
              <div>Elements</div><div>{elementCount}</div>
              <div>Aspect ratio</div><div>{result.aspectRatio}</div>
              <div>Style</div><div>{result.projectStyle.join(", ")}</div>
              <div>Palette</div><div>{result.colorPalette.join(", ")}</div>
              <div>Summary</div><div>{result.summary}</div>
            </div>
          )}
        </div>
      </div>

      {result && (
        <div className="card" style={{ marginTop: 16 }}>
          <h2>Generated visual elements</h2>
          <div className="list">
            {result.elements.map((el) => (
              <div key={el.id} className="item">
                <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
                  <div style={{ fontWeight: 700 }}>{el.label}</div>
                  <div className="badge">{el.sceneTitle}</div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 8 }}>
                  <div>
                    <div style={{ fontWeight: 600, marginBottom: 6 }}>Start frame</div>
                    <pre>{prompts.find(p => p.id === el.id)?.start}</pre>
                    <div className="toolbar" style={{ marginTop: 6 }}>
                      <button onClick={() => copy(prompts.find(p => p.id === el.id)!.start)}>Copy start</button>
                    </div>
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, marginBottom: 6 }}>End frame</div>
                    <pre>{prompts.find(p => p.id === el.id)?.end}</pre>
                    <div className="toolbar" style={{ marginTop: 6 }}>
                      <button onClick={() => copy(prompts.find(p => p.id === el.id)!.end)}>Copy end</button>
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: 8 }} className="kv">
                  <div>Consistency</div>
                  <div>
                    {[...el.consistency.style, ...el.consistency.palette, `ar ${el.consistency.aspectRatio}`].join(", ")}
                  </div>
                  {Object.keys(el.consistency.characterProfiles).length > 0 && (
                    <>
                      <div>Identities</div>
                      <div>
                        {Object.entries(el.consistency.characterProfiles).map(([name, profile]) => (
                          <div key={name}><strong>{name}</strong>: {profile.join(", ")}</div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <footer>
        Built for AI image prompt generation from scripts. Paste your scene text and generate consistent start/end frames.
      </footer>
    </div>
  );
}
