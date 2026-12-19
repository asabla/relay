import { printFonts } from "./paper.js"
import type { Palette } from "./themes.js"

/** Expose theme colors to the explorer stylesheet. */
export function applyPalette(element: HTMLElement, color: Palette) {
  const entries = {
    "--relay-focus": color.accent,
    "--relay-warning": color.warning,
    "--relay-muted": color.muted,
    "--relay-text": color.text,
    "--relay-grid": color.grid,
    "--relay-trace": color.trace,
    "--relay-board": color.board,
    "--relay-header": color.header,
    "--relay-background": color.background,
    "--relay-shade": color.shade,
  }
  for (const [name, value] of Object.entries(entries)) {
    element.style.setProperty(name, value)
  }
}

const mapHeight = "var(--relay-map-height,min(65vh,720px))"

/** Explorer view layout: map stage, side inspector and map semantics. */
export const compactStyle = `
  [data-relay] [data-layers],[data-relay] [data-summary]{position:absolute;display:flex;align-items:center;gap:3px;padding:3px;border:1px solid var(--relay-grid);border-radius:6px;z-index:1;background:var(--relay-board);color:var(--relay-text);font:14px Arial,sans-serif}
  [data-relay] [data-layers]{top:12px;right:14px}
  [data-relay] [data-summary]{bottom:12px;left:50%;transform:translateX(-50%);max-width:max(280px,calc(100% - 420px));box-shadow:0 3px 12px #0001}
  [data-relay] [data-summary] span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin:0 10px}
  [data-relay] :is([data-layers],[data-summary],[data-evidence]) button{color:var(--relay-trace);font:600 13px Arial,sans-serif;padding:0 13px;height:32px;background:transparent;white-space:nowrap;border:0;border-radius:4px;cursor:pointer}
  [data-relay] :is([data-layers],[data-summary],[data-evidence]) button:hover{background:var(--relay-grid)}
  [data-relay] :is([data-layers],[data-summary],[data-evidence]) button:is([aria-pressed=true],[data-show-trace]){background:var(--relay-text);color:var(--relay-background)}
  [data-relay] :is([data-layers],[data-summary])[hidden]{display:none}
  [data-relay] [data-evidence] strong{font:700 23px monospace;color:var(--relay-trace)}
  [data-relay] [data-evidence] span{display:block;color:var(--relay-muted);font:13px monospace;margin:5px 0}
  [data-relay] [data-evidence] svg{width:100%;margin:8px 0;color:var(--relay-trace);background:var(--relay-board)}
  [data-relay] [data-evidence][data-warning] :is(strong,svg,span){color:var(--relay-warning)}
  [data-relay] [data-evidence] p:not(:empty){border-left:2px solid var(--relay-focus);padding-left:12px}
  [data-relay] [data-evidence] p:empty{display:none}
  [data-relay] [data-outside-trace]{opacity:.35}
  [data-relay][data-compact] [data-edge][data-in-trace]{fill:var(--relay-focus)}
  [data-relay][data-compact] [data-edge][data-in-trace] > path:nth-of-type(2){stroke:var(--relay-focus);stroke-width:4}
  [data-relay] [data-summary] button{flex:none;white-space:nowrap}
  [data-relay] [data-summary] button:last-child{font-size:20px;padding:0 10px}
  [data-relay] [data-summary] button[hidden]{display:none}
  [data-relay] [data-summary] button:nth-last-child(2){background:var(--relay-text);color:var(--relay-background)}
  [data-relay] [data-in-trace][data-bundle] > path:first-child,[data-relay] [data-delivery][visibility=visible]{stroke-width:3.5;stroke:var(--relay-focus)}
  [data-relay] [data-in-trace][data-bundle] > path:nth-child(2){opacity:.35}
  [data-relay][data-compact] [data-edge][data-over-limit] > path:nth-of-type(2){stroke:var(--relay-warning);stroke-width:3}
  [data-relay][data-compact] [data-edge][data-over-limit]{fill:var(--relay-warning)}
  @container relay (max-width:900px){
   [data-relay] [data-summary]{max-width:calc(100% - 20px);bottom:62px}
   [data-relay] [data-layers]{top:6px;right:6px}
  }

  [data-relay][data-compact]{display:grid;grid-template-columns:minmax(0,1fr);min-width:0}
  [data-relay][data-compact] [data-stage]{position:relative;min-width:0}
  [data-relay][data-compact] [data-viewport]{display:flex;position:relative;overflow:auto;height:${mapHeight};min-height:220px;overscroll-behavior:contain;cursor:grab;scrollbar-width:thin;box-sizing:border-box}
  [data-relay][data-compact] [data-viewport] > svg{flex:none;margin:auto}
  [data-relay][data-compact] [data-viewport]:focus-visible{outline-offset:-3px}
  @container relay (min-width:900px){
    [data-relay][data-compact]{grid-template-columns:minmax(0,1fr) clamp(248px,24%,320px)}
    [data-relay][data-compact] [data-inspector]{border-left:1px solid var(--relay-grid);border-top:0;height:${mapHeight};min-height:220px;overflow:auto}
    [data-relay][data-compact]:has(> [data-inspector][hidden]){grid-template-columns:minmax(0,1fr)}
  }
  [data-inspector][hidden]{display:none}
  [data-inspector]{box-sizing:border-box;background:var(--relay-header);color:var(--relay-text);border-top:1px solid var(--relay-grid);padding:12px 16px 18px;overflow-wrap:anywhere;font:14px/1.45 Arial,sans-serif;min-width:0}
  [data-inspector] [data-head]{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:32px}
  [data-inspector] [data-kind]{font:700 11px/1 monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--relay-muted);padding:5px 7px;border:1px solid var(--relay-grid)}
  [data-inspector] [data-kind=node]{color:var(--relay-trace);border-color:currentColor}
  [data-inspector] [data-kind=edge]{color:var(--relay-focus);border-color:currentColor;border-style:dashed}
  [data-inspector] [data-head] button{min-width:36px;min-height:36px;border:1px solid transparent;border-radius:3px;background:none;color:var(--relay-muted);font:22px/1 Arial,sans-serif;cursor:pointer}
  [data-inspector] [data-head] button:hover{color:var(--relay-text);border-color:var(--relay-grid)}
  [data-inspector] [data-name]{display:block;font:700 18px/1.3 Arial,sans-serif;margin:8px 0 2px}
  [data-inspector] [data-id]{font:12px monospace;color:var(--relay-muted)}
  [data-inspector] dl{display:grid;grid-template-columns:auto 1fr;gap:3px 12px;margin:10px 0 0;font-size:13px}
  [data-inspector] dt{color:var(--relay-muted)}
  [data-inspector] dd{margin:0}
  [data-inspector] [data-description]{margin:10px 0 0;line-height:1.5}
  [data-inspector] [data-readings]{margin:10px 0 0}
  [data-inspector] [data-readings]:empty{display:none}
  [data-inspector] [data-actions]{display:grid;gap:4px;margin:12px 0 0}
  [data-inspector] [data-open]{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:1px 10px;box-sizing:border-box;width:100%;min-height:44px;padding:7px 10px 7px 12px;text-align:left;border:1px solid var(--relay-trace);border-radius:4px;background:var(--relay-trace);color:var(--relay-board);font:700 13px/1.3 Arial,sans-serif;overflow-wrap:anywhere;cursor:pointer}
  [data-inspector] [data-open]:hover{box-shadow:0 0 0 2px var(--relay-focus)}
  [data-inspector] [data-action-label]{font:700 11px/1.3 monospace;letter-spacing:.08em;text-transform:uppercase}
  [data-inspector] [data-destination]{grid-column:1;font:700 15px/1.3 Arial,sans-serif}
  [data-inspector] [data-glyph]{display:flex;grid-column:2;grid-row:1 / span 2}
  [data-inspector] [data-glyph] circle{fill:var(--relay-board)}
  [data-inspector] [data-glyph] path{fill:none;stroke:var(--relay-trace);stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
  [data-inspector] [data-hint]{font-size:12px;color:var(--relay-muted)}
  [data-inspector] section{margin-top:16px}
  [data-inspector] h3{margin:0 0 6px;font:700 11px/1.4 monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--relay-muted)}
  [data-inspector] ul{list-style:none;margin:0;padding:0;display:grid;gap:4px}
  [data-inspector] [data-hints]{gap:8px;color:var(--relay-muted);font-size:13px;margin-top:10px}
  [data-inspector] [data-connection]{display:grid;gap:1px;box-sizing:border-box;width:100%;min-height:40px;padding:6px 9px;text-align:left;border:1px solid var(--relay-grid);border-left:3px solid var(--relay-trace);border-radius:3px;background:var(--relay-board);color:var(--relay-text);font:inherit;cursor:pointer}
  [data-inspector] [data-connection]:hover{border-color:var(--relay-trace)}
  [data-inspector] [data-primary]{font-weight:700}
  [data-inspector] [data-secondary]{font:12px/1.4 monospace;color:var(--relay-muted)}
  [data-inspector] [data-empty]{margin:0;color:var(--relay-muted);font-size:13px}
  [data-inspector] button:focus-visible{outline:3px solid var(--relay-focus);outline-offset:2px}
  [data-relay][data-compact] [data-node]{--relay-name-scale:min(var(--relay-label-boost,1),var(--relay-label-room,1));--relay-id-scale:calc(1 + (var(--relay-name-scale) - 1) * .6)}
  [data-relay][data-compact] [data-node] > text:nth-of-type(1){font-size:calc(16px * var(--relay-name-scale));transform:translateY(calc(12px * (var(--relay-name-scale) - 1)));stroke:var(--relay-background);stroke-width:.2em;stroke-linejoin:round;paint-order:stroke}
  [data-relay][data-compact] [data-node] > text:nth-of-type(2){font-size:calc(12px * var(--relay-id-scale));transform:translateY(calc(16px * (var(--relay-name-scale) - 1) + 9px * (var(--relay-id-scale) - 1)))}
  [data-relay][data-compact] [data-edge] > path:nth-of-type(2){stroke-width:calc(1.75px * var(--relay-line-boost,1))}
  [data-relay][data-compact] [data-edge] > path:nth-of-type(3){stroke:var(--relay-trace);stroke-width:calc(2.5px * (var(--relay-line-boost,1) - 1));stroke-linejoin:round}
  [data-relay][data-compact] [data-edge]:is([data-connected]:not([data-faded]),[data-dependency]) > path:nth-of-type(3){stroke:var(--relay-focus)}
  [data-relay][data-compact][data-detail-level=far] [data-edge]:is([data-connected]:not([data-faded]),[data-dependency],[data-related],[aria-pressed=true],[data-preview],:hover,:focus-visible) > path:nth-of-type(2){stroke-width:calc(1.5px + 1.75px * var(--relay-line-boost,1))}
  [data-relay][data-compact] [data-edge][data-flow=message] > path:nth-of-type(2){stroke-dasharray:calc(7px * var(--relay-line-boost,1)) calc(5px * var(--relay-line-boost,1))}
  [data-relay][data-compact][data-detail-level=far] [data-node]:not([data-state],[aria-pressed=true],[data-related],:focus-visible) > text:nth-of-type(2){opacity:0}
  [data-relay][data-compact][data-detail-level=far] [data-edge-label]:not([data-related],[data-faded],:hover,:has(tspan)){opacity:.55}
  [data-relay][data-compact][data-hovering] :is([data-node],[data-edge],[data-edge-label]):not([data-related]){opacity:.4}
  [data-relay][data-compact] [data-node][data-related] > [data-corners]{opacity:.9;stroke:var(--relay-focus);stroke-width:1.75}
  [data-relay][data-compact] [data-edge][data-related] > path:nth-of-type(2){stroke:var(--relay-focus);stroke-width:3}
  [data-relay][data-compact] [data-node]:is([data-preview],:focus-visible) > [data-corners]{opacity:1;stroke:var(--relay-focus);stroke-width:3}
  [data-relay][data-compact] [data-edge]:is([data-preview],:focus-visible) > path:nth-of-type(2){stroke:var(--relay-focus);stroke-width:4}
  [data-relay][data-compact] [role=button]:focus:not(:focus-visible){outline:none}
  [data-relay][data-compact] [role=button]:focus-visible{outline:3px solid var(--relay-focus);outline-offset:4px}
  [data-relay][data-compact] [data-open]{cursor:zoom-in}
  [data-relay][data-compact] [data-badge]{transform-box:fill-box;transform-origin:0 50%;transform:translateY(calc(-6px * (var(--relay-badge-boost,1) - 1))) scale(var(--relay-badge-boost,1))}
  [data-relay][data-compact] [data-viewport] > svg{overflow:visible}
  [data-relay][data-compact] [role=button]:is(:hover,:focus-visible,[aria-pressed=true]) [data-disc]{fill:var(--relay-trace);stroke:var(--relay-background);stroke-width:2}
  [data-relay][data-compact] [role=button]:is(:hover,:focus-visible,[aria-pressed=true]) [data-arrow]{stroke:var(--relay-board)}
  [data-relay] [data-faded]{opacity:.25}
  [data-relay] [data-faded]:is(:focus,:hover){opacity:1}
  @media (prefers-reduced-motion:no-preference){
    [data-relay][data-compact] :is([data-node],[data-edge],[data-edge-label]){transition:opacity .15s}
  }
`

/** Explorer chrome: header, toolbar, popovers, search results, view tree and minimap. */
export const workspaceStyle = `
  [data-relay-workspace]{container:relay/inline-size;background:var(--relay-background);color:var(--relay-text);font:14px/1.45 Arial,sans-serif}
  [data-relay-workspace] [data-header]{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px;padding:10px clamp(8px,1.4vw,24px);background:var(--relay-header);border-bottom:1px solid var(--relay-grid);position:relative;z-index:3}
  [data-relay-workspace] [data-relay-path]{display:flex;align-items:center;gap:4px;flex:1 1 16em;min-width:0;white-space:nowrap}
  [data-relay-workspace] [data-relay-path] > i{margin-right:6px}
  [data-relay-workspace] [data-crumb]{flex:0 1 auto;min-width:3ch;max-width:14em;min-height:32px;overflow:hidden;text-overflow:ellipsis;padding:4px;border:0;border-radius:3px;background:none;color:var(--relay-trace);font:600 13px Arial,sans-serif;cursor:pointer}
  [data-relay-workspace] [data-crumb]:hover{text-decoration:underline;text-underline-offset:3px}
  [data-relay-workspace] [data-separator]{color:var(--relay-muted);flex:none}
  [data-relay-workspace] [aria-current=page]{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;font:700 18px Arial,sans-serif}
  [data-relay-workspace] [data-toolbar]{display:flex;align-items:center;justify-content:flex-end;gap:4px;flex:0 1 auto;min-width:0;max-width:100%}
  [data-relay-workspace] [data-toolbar] :is(button,input){box-sizing:border-box;min-height:34px;max-width:100%;border:1px solid transparent;border-radius:4px;background:none;color:inherit;padding:5px 8px;font:600 13px Arial,sans-serif}
  [data-relay-workspace] [data-toolbar] button{display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;white-space:nowrap}
  [data-relay-workspace] [data-toolbar] button[hidden]{display:none}
  [data-relay-workspace] [data-toolbar] button:enabled:hover{background:var(--relay-board)}
  [data-relay-workspace] [data-toolbar] button:is([aria-expanded=true],[aria-pressed=true]){background:var(--relay-board);color:var(--relay-trace)}
  [data-relay-workspace] [data-toolbar] button svg{flex:none}
  [data-relay-workspace] [data-crumb]:focus-visible{outline-offset:0}
  [data-relay-workspace] [data-header] [data-theme]{color:var(--relay-muted)}
  [data-relay-workspace] [data-header] [data-theme]:hover{color:var(--relay-text)}
  [data-relay-workspace] [data-header] [data-help]{min-width:30px;padding-inline:4px;color:var(--relay-muted);font-size:15px}
  [data-relay-workspace] :disabled{opacity:.55;cursor:default}
  [data-relay-workspace] :focus-visible{outline:3px solid var(--relay-focus);outline-offset:2px}
  [data-relay-workspace] [data-search]{display:flex;flex:0 1 240px;min-width:120px}
  [data-relay-workspace] [data-field]{position:relative;display:flex;flex:1 1 auto;min-width:0}
  [data-relay-workspace] [data-header] [data-search] input{border-color:var(--relay-shade);background:var(--relay-board)}
  [data-relay-workspace] [data-search] input{width:100%;min-width:0;padding-left:32px;font-weight:400}
  [data-relay-workspace] [data-search] input::placeholder{color:inherit;opacity:.75}
  [data-relay-workspace] [data-field]::before,[data-relay-workspace] [data-field]::after{position:absolute;content:"";pointer-events:none}
  [data-relay-workspace] [data-field]::before{top:9px;left:11px;width:9px;height:9px;border:2px solid currentColor;border-radius:50%}
  [data-relay-workspace] [data-field]::after{top:22px;left:21px;width:7px;height:2px;background:currentColor;transform:rotate(45deg)}
  [data-relay-workspace] [role=listbox]{position:absolute;top:calc(100% + 4px);right:8px;width:min(460px,calc(100% - 16px));max-height:min(60dvh,440px);overflow:auto;box-sizing:border-box;padding:4px 0;background:var(--relay-board);border:1px solid var(--relay-shade);border-radius:4px;box-shadow:0 12px 30px #0006;z-index:10}
  [data-relay-workspace] [role=listbox]:is([hidden],:empty){display:none}
  [data-relay-workspace] [data-toolbar]:has([role=listbox]:not([hidden],:empty)) > [role=status]{position:absolute;width:1px;height:1px;padding:0;border:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
  [data-relay-workspace] [data-group-label]{padding:8px 10px 4px;font:700 11px monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--relay-muted)}
  [data-relay-workspace] [role=option]{display:grid;gap:1px;padding:6px 10px;cursor:pointer;overflow-wrap:anywhere}
  [data-relay-workspace] [role=option]:hover{background:var(--relay-header)}
  [data-relay-workspace] [role=option][aria-selected=true]{background:var(--relay-header);box-shadow:inset 3px 0 var(--relay-focus)}
  [data-relay-workspace] [data-option-title]{font-weight:700}
  [data-relay-workspace] [data-option-context]{font:12px/1.4 monospace;color:var(--relay-muted)}
  [data-relay-workspace] [data-option-note]{font-size:12px;color:var(--relay-muted)}
  [data-relay-workspace] [data-map-controls]{position:absolute;left:12px;bottom:12px;z-index:1;display:flex;align-items:center;gap:2px;padding:2px;border:1px solid var(--relay-grid);border-radius:6px;background:var(--relay-board);box-shadow:0 4px 14px #0003;opacity:.96}
  [data-relay-workspace] [data-map-controls] [data-zoom]{display:flex;align-items:center}
  [data-relay-workspace] [data-map-controls] [data-zoom]::after{content:"";width:1px;height:20px;margin:0 2px;background:var(--relay-grid)}
  [data-relay-workspace] [data-map-controls] button{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;width:32px;height:32px;padding:0;border:0;border-radius:4px;background:none;color:var(--relay-text);cursor:pointer}
  [data-relay-workspace] [data-map-controls] button[hidden]{display:none}
  [data-relay-workspace] [data-map-controls] button:enabled:hover{background:var(--relay-header);color:var(--relay-trace)}
  [data-relay-workspace] [data-map-controls] button:focus-visible{outline-offset:0}
  [data-relay-workspace] [data-zoom] output{min-width:5ch;text-align:center;font:12px monospace;color:var(--relay-muted)}
  [data-relay-workspace] [data-direction]{display:grid;gap:4px;margin:14px 0 0;white-space:nowrap;font:700 11px/1.4 monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--relay-muted)}
  [data-relay-workspace] [data-direction][hidden]{display:none}
  [data-relay-workspace] [data-direction] select{width:100%;min-width:0;min-height:32px;box-sizing:border-box;padding:4px 8px;border:1px solid var(--relay-shade);border-radius:4px;background:var(--relay-board);color:var(--relay-text);font:600 13px Arial,sans-serif;letter-spacing:0;text-transform:none;cursor:pointer}
  [data-relay-workspace] [data-menu]{position:relative}
  [data-relay-workspace] [data-menu] > button[aria-expanded]::after{content:"";display:inline-block;width:5px;height:5px;margin:0 2px 3px 0;border-right:1.5px solid;border-bottom:1.5px solid;transform:rotate(45deg)}
  [data-relay-workspace] [data-menu] > button[aria-expanded=true]::after{transform:rotate(225deg);margin-bottom:0}
  [data-relay-workspace] [data-menu] > button[data-help]::after{display:none}
  [data-relay-workspace] [data-popover]{position:absolute;right:0;top:calc(100% + 6px);display:grid;gap:14px;box-sizing:border-box;width:min(330px,92vw);max-height:min(70dvh,560px);overflow:auto;padding:12px 14px;background:var(--relay-board);border:1px solid var(--relay-shade);border-radius:4px;box-shadow:0 12px 30px #0006;z-index:10;white-space:normal}
  [data-relay-workspace] [data-popover][hidden]{display:none}
  [data-relay-workspace] [data-header] [data-popover] :is(button,input:not([type=checkbox])){border-color:var(--relay-shade);background:var(--relay-header)}
  [data-relay-workspace] [data-header] [data-popover] button:enabled:hover{border-color:var(--relay-trace);color:var(--relay-trace)}
  [data-relay-workspace] [data-popover] h3{margin:0 0 6px;font:700 11px monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--relay-muted)}
  [data-relay-workspace] [data-row]{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
  [data-relay-workspace] [data-row]:empty,[data-relay-workspace] section:has(> [data-row]:empty){display:none}
  [data-relay-workspace] [data-notes]:not([hidden]){display:flex;align-items:center;gap:6px;min-height:36px;white-space:nowrap;cursor:pointer;font:13px Arial,sans-serif}
  [data-relay-workspace] [data-header] [data-notes] input{width:16px;height:16px;min-height:0;margin:0;padding:0;accent-color:var(--relay-trace);cursor:pointer}
  [data-relay-workspace] [data-address]{flex-basis:100%;font-weight:400}
  [data-relay-workspace] [data-keys] dl{display:grid;grid-template-columns:auto 1fr;gap:6px 12px;margin:0;font-size:13px}
  [data-relay-workspace] [data-keys] dt{white-space:nowrap}
  [data-relay-workspace] [data-keys] dd{margin:0;color:var(--relay-muted)}
  [data-relay-workspace] kbd{display:inline-block;min-width:1.4em;padding:1px 5px;border:1px solid var(--relay-shade);border-bottom-width:2px;border-radius:3px;font:12px monospace;text-align:center}
  [data-relay-workspace] [data-toolbar] > [role=status]{position:absolute;top:calc(100% + 8px);left:12px;max-width:min(420px,calc(100% - 24px));box-sizing:border-box;padding:3px 8px;border:1px solid var(--relay-grid);border-radius:4px;background:var(--relay-board);opacity:.94;font:12px/1.4 monospace;color:var(--relay-muted);overflow-wrap:anywhere;pointer-events:none}
  [data-relay-workspace] [data-toolbar] > [role=status]:empty{display:none}
  [data-relay-workspace] [data-workspace-body]{display:grid;grid-template-columns:minmax(0,1fr)}
  [data-relay-workspace] [data-workspace-body]:has(> [data-views]:not([hidden])){grid-template-columns:minmax(180px,240px) minmax(0,1fr)}
  [data-relay-workspace] [data-views]{box-sizing:border-box;height:${mapHeight};min-height:220px;overflow:auto;padding:10px 8px;background:var(--relay-header);border-right:1px solid var(--relay-grid)}
  [data-relay-workspace] [data-views][hidden]{display:none}
  [data-relay-workspace] [data-toolbar] :is([data-views-toggle],[data-inspector-toggle]){border-color:var(--relay-shade)}
  [data-relay-workspace] [data-toolbar] :is([data-views-toggle],[data-inspector-toggle])[aria-expanded=true]{border-color:var(--relay-trace)}
  [data-relay-workspace] :is([data-views-toggle],[data-inspector-toggle])[aria-expanded=true] [data-panel]{fill:currentColor}
  [data-relay-workspace] [data-views-head]{display:flex;align-items:center;justify-content:space-between;gap:6px;margin:0 0 6px}
  [data-relay-workspace] [data-views] h2{margin:2px 6px;font:700 11px monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--relay-muted)}
  [data-relay-workspace] [data-views] ul{list-style:none;margin:0;padding:0}
  [data-relay-workspace] [data-views] ul[hidden]{display:none}
  [data-relay-workspace] [data-views] ul ul{margin-left:14px;padding-left:4px;border-left:1px solid var(--relay-grid)}
  [data-relay-workspace] [data-views] button{box-sizing:border-box;min-height:36px;border:0;background:none;color:var(--relay-text);cursor:pointer}
  [data-relay-workspace] [data-views] button:hover{background:var(--relay-board)}
  [data-relay-workspace] [data-views] [data-close]{min-width:36px;border-radius:3px;color:var(--relay-muted);font:22px/1 Arial,sans-serif}
  [data-relay-workspace] [data-views] [data-close]:hover{color:var(--relay-text)}
  [data-relay-workspace] [data-tree-row]{display:grid;grid-template-columns:28px minmax(0,1fr);align-items:start}
  [data-relay-workspace] [data-views] [data-fold]{display:grid;place-items:center;width:28px;padding:0;border-radius:3px;color:var(--relay-muted)}
  [data-relay-workspace] [data-fold]::before{content:"";width:6px;height:6px;margin-left:-3px;border-right:2px solid;border-bottom:2px solid;transform:rotate(-45deg)}
  [data-relay-workspace] [data-fold][aria-expanded=true]::before{margin:-4px 0 0;transform:rotate(45deg)}
  [data-relay-workspace] [data-views] [data-fold]:hover{color:var(--relay-trace)}
  [data-relay-workspace] [data-views] [data-entry]{grid-column:2;display:grid;width:100%;padding:5px 8px;text-align:left;border-left:3px solid transparent;border-radius:0 3px 3px 0;font:600 13px Arial,sans-serif;overflow-wrap:anywhere}
  [data-relay-workspace] [data-views] [data-entry][aria-current=true]{border-left-color:var(--relay-focus);background:var(--relay-board);color:var(--relay-trace)}
  [data-relay-workspace] [data-views] small{font:11px monospace;color:var(--relay-muted)}
  [data-relay-workspace] [data-minimap]{position:absolute;right:12px;bottom:12px;padding:0;line-height:0;border:1px solid var(--relay-shade);border-radius:3px;background:var(--relay-board);opacity:.94;cursor:pointer;z-index:1}
  [data-relay-workspace] [data-minimap][hidden]{display:none}
  [data-relay-workspace] [data-minimap] canvas{display:block}
  @container relay (max-width:720px){
    [data-relay-workspace] [data-workspace-body]:has(> [data-views]:not([hidden])){grid-template-columns:minmax(0,1fr)}
    [data-relay-workspace] [data-views]{height:auto;max-height:38vh;min-height:0;border-right:0;border-bottom:1px solid var(--relay-grid)}
    [data-relay-workspace] [data-header]{gap:2px 8px;padding-block:3px}
    [data-relay-workspace] [data-relay-path]{flex-basis:100%}
    [data-relay-workspace] [data-toolbar]{flex:1 1 100%;gap:2px}
    [data-relay-workspace] [data-search]{flex:1 1 auto;min-width:0}
    [data-relay-workspace] [data-field]::before{top:8px}
    [data-relay-workspace] [data-field]::after{top:21px}
    [data-relay-workspace] [role=listbox]{left:8px;width:auto}
    [data-relay-workspace] [data-toolbar] :is(button,input){min-height:32px;padding-block:3px}
    [data-relay-workspace] [data-toolbar] button{padding-inline:6px}
    [data-relay-workspace] [data-notes]:not([hidden]){min-height:32px}
    [data-relay-workspace] [data-menu]{position:static}
    [data-relay-workspace] [data-popover]{left:8px;right:8px;width:auto;top:calc(100% + 4px)}
    [data-relay-workspace] [data-zoom] output{display:none}
    [data-relay-workspace] [data-minimap] canvas{transform-origin:100% 100%;zoom:.7}
  }
  @container relay (max-width:520px){
    [data-relay-workspace] :is([data-views-toggle],[data-inspector-toggle],[data-theme],[data-tools]) > [data-label]{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
    [data-relay-workspace] [data-menu] > button[data-tools]::after{display:none}
    [data-relay-workspace] [data-map-controls]{left:8px;bottom:8px}
    [data-relay-workspace] [data-minimap]{right:8px;bottom:8px}
    [data-relay-workspace] [data-minimap] canvas{zoom:.55}
    [data-relay-workspace] [data-node]:not(:hover,:focus-visible,[aria-pressed=true]) [data-disc]{r:10px;stroke-opacity:.65}
  }
  @media (forced-colors:active){
    [data-relay-workspace] :focus-visible{outline:3px solid CanvasText}
    [data-relay-workspace] [role=option][aria-selected=true]{outline:2px solid Highlight}
  }

${printFonts}
  [data-relay-workspace] [data-header]{background:var(--relay-background);padding-inline:clamp(12px,2vw,36px);padding-block:14px}
  [data-relay-workspace] [data-relay-path]::before{content:"RELAY";order:1;font:italic 700 21px Inter,Arial,sans-serif;letter-spacing:-1px;margin-right:15px;padding-right:20px;border-right:1px solid var(--relay-grid)}
  [data-relay-workspace] [data-relay-path] > :not(i){order:2;font-family:Inter,Arial,sans-serif!important}
  [data-relay-workspace] [data-toolbar] button{font-family:Inter,Arial,sans-serif}
  [data-relay-workspace] [data-toolbar] [data-label]{font-size:14px}
  [data-relay-workspace] [data-toolbar][data-layered] :is([data-map-tab],[data-investigate],[data-review-toggle]){height:40px;padding-inline:14px;color:var(--relay-muted)}
  [data-relay-workspace] [data-toolbar][data-layered] :is([data-map-tab],[data-investigate])[aria-pressed=true]{color:var(--relay-text);background:transparent;border-radius:0;border-bottom:3px solid var(--relay-focus)}
  [data-relay-workspace] [data-toolbar][data-layered] [aria-pressed=true] svg{color:var(--relay-focus)}
  [data-relay-workspace] [data-toolbar][data-layered] [data-search]{max-width:145px}
  [data-relay-workspace] [data-toolbar][data-layered] :is([data-inspector-toggle],[data-tools],[data-theme]) [data-label]{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  [data-relay-workspace] [data-toolbar][data-layered] [data-menu]>button[data-tools]::after{display:none}
  [data-relay][data-layered] [data-stage]{padding-top:60px;padding-bottom:58px;background:var(--relay-background)}
  [data-relay-workspace] [data-relay][data-layered] [data-viewport]{height:max(240px,calc(var(--relay-map-height,65vh) - 118px))}
  [data-relay][data-layered] [data-layers]{top:16px;left:2.2%;right:auto}
  [data-relay][data-layered] [data-layers] button{font:700 14px Inter,Arial,sans-serif;padding-inline:18px;height:36px}
  [data-relay][data-layered] [data-layer-info]{position:absolute;top:30px;left:330px;font:14px 'DM Mono',monospace;letter-spacing:1.2px;text-transform:uppercase;overflow:hidden;max-width:42%;white-space:nowrap;text-overflow:ellipsis;color:var(--relay-muted)}
  [data-relay][data-layered] [data-layer-info][data-tracing]{color:var(--relay-focus)}
  [data-relay][data-layered] [data-map-controls]{left:auto;right:2%;box-shadow:none;background:var(--relay-background)}
  [data-relay][data-layered] [data-minimap]{bottom:65px}
  [data-relay][data-layered] [data-summary]:not([hidden])~[data-legend]{display:none}
  [data-relay][data-layered] [data-legend]{position:absolute;bottom:0;left:2.2%;display:flex;align-items:center;gap:28px;height:60px;font:14px Inter,Arial,sans-serif;color:var(--relay-muted)}
  [data-relay][data-layered] [data-legend] span{display:flex;align-items:center;gap:11px}
  [data-relay][data-layered] [data-legend] i{position:relative;width:45px;border-top:2px solid var(--relay-trace)}
  [data-relay][data-layered] [data-legend] i::after,[data-relay][data-layered] [data-legend] span:nth-child(2) i::before{content:"";position:absolute;top:-5px;right:-2px;border:4px solid transparent;border-left:9px solid var(--relay-trace);border-right:none}
  [data-relay][data-layered] [data-legend] span:nth-child(2) i::before{transform:rotate(180deg);left:-2px;right:auto}
  [data-relay][data-layered] [data-legend] span:last-child i{border-top-style:dashed}
  [data-relay-workspace] [data-relay][data-layered] :is([data-edge-label] text,[data-bundle] text){font-size:var(--relay-link-size,16px);font-family:Inter,Arial,sans-serif;opacity:1}
  [data-relay-workspace] [data-relay][data-layered] [data-edge-label] tspan{font-size:var(--relay-link-size,16px);font-weight:400;font-family:'DM Mono',monospace}
  [data-relay-workspace] [data-relay][data-layered][data-layer=metrics] [data-edge-label] tspan{fill:var(--relay-trace)}
  [data-relay-workspace] [data-relay][data-layered][data-layer=metrics] [data-edge-label][data-hot] tspan{fill:var(--relay-warning);font-weight:700}
  [data-relay][data-layered] [data-delivery][data-branch-hover],[data-relay][data-layered] [data-bundle]:has([data-branch-hover]) path:first-child{visibility:visible;stroke:var(--relay-focus);stroke-width:3}
  [data-relay][data-layered] [data-note-marker]{pointer-events:none}
  [data-relay-workspace] [data-relay][data-layered][data-layer=notes] [data-edge-label][data-marked] tspan{font-size:16px}
  [data-relay][data-layered] [data-node] > text:first-of-type{font-family:Inter,Arial,sans-serif;font-size:calc(20px * var(--relay-name-scale))}
  [data-relay][data-layered] [data-node] > text:nth-of-type(2){font-family:'DM Mono',monospace;font-size:14px}
  [data-relay][data-layered] [data-edge][data-in-trace] > path:nth-of-type(2){stroke:var(--relay-focus);stroke-width:4}
  [data-relay][data-layered] [data-outside-trace]{opacity:.48}
  [data-relay-workspace] [data-head] [data-show-trace]:not([hidden]){font:700 14px Inter,Arial,sans-serif;padding:9px 16px;border:1px solid var(--relay-shade);color:var(--relay-text)}
  [data-relay-workspace] [data-head] [data-show-trace][aria-pressed=true]{color:var(--relay-focus);border-color:currentColor}
  [data-relay] [data-evidence]>div{min-width:0;margin:0 0 16px}
  [data-relay] [data-evidence] [data-warning] :is(strong,svg,span){color:var(--relay-warning)}
  [data-relay] [data-evidence] [data-duration]{display:grid;grid-template-columns:1fr auto;gap:8px 18px;font:15px Inter,Arial,sans-serif;margin:16px 0}
  [data-relay] [data-duration] div{height:8px;background:var(--relay-grid);grid-column:1/-1}
  [data-relay] [data-duration] div::before{content:"";display:block;width:var(--duration);height:100%;background:var(--relay-trace)}
  [data-relay] [data-duration][data-current] div::before{background:var(--relay-focus)}
  [data-relay] [data-evidence] [data-axis]{display:flex;justify-content:space-between;color:var(--relay-muted);font:15px 'DM Mono',monospace}
  @container relay (min-width:900px){
   [data-relay][data-layered]:has(> [data-investigation]:not([hidden])){grid-template-columns:minmax(0,1fr)}
   [data-relay][data-layered]:has(> [data-investigation]:not([hidden])) [data-stage]{padding-bottom:0}
   [data-relay][data-layered]:has(> [data-investigation]:not([hidden])) [data-viewport]{height:max(370px,calc(var(--relay-map-height,65vh) - 364px))}
   [data-relay][data-layered]:has(> [data-investigation]:not([hidden])) [data-legend]{display:none}
   [data-relay][data-layered]:has(> [data-investigation]:not([hidden])) [data-map-controls]{top:18px;bottom:auto}
   [data-relay][data-layered] [data-inspector][data-investigation]:not([hidden]){display:grid;grid-template-columns:1fr auto auto;gap:0 24px;height:auto;min-height:0;padding:12px 2.2% 16px;border-left:0;border-top:1px solid var(--relay-grid);align-items:center}
   [data-investigation] [data-head]{grid-column:3;grid-row:1;gap:16px}
   [data-investigation] [data-name]{grid-column:1;grid-row:1;margin:0;font:700 21px Inter,Arial,sans-serif;letter-spacing:-.4px}
   [data-investigation] [data-kind]{display:none}
   [data-relay-workspace] [data-investigation] [data-direction]{grid-column:2;grid-row:1;display:flex;align-items:center;gap:10px;margin:0}
   [data-investigation] [data-body]{grid-column:1/-1;min-width:0}
   [data-investigation] [data-body] > :is(dl,code,[data-list]){display:none}
   [data-investigation] [data-body] details{margin-top:12px;cursor:pointer;color:var(--relay-muted)}
   [data-investigation] [data-body] details[open]{cursor:auto}
   [data-investigation] [data-body] summary{font:14px Inter,Arial,sans-serif;cursor:pointer}
   [data-investigation] [data-evidence]{display:grid;grid-template-columns:37% 33% 30%;border-top:1px solid var(--relay-grid);padding-top:16px;margin-top:12px}
   [data-investigation] [data-evidence]>div{padding-inline:28px;border-right:1px solid var(--relay-grid);margin:0}
   [data-investigation] [data-evidence]>div:first-child{padding-left:0}
   [data-investigation] [data-evidence]>div:last-child{padding-right:0;border:0}
   [data-investigation] [data-evidence] h3{font:14px 'DM Mono',monospace;letter-spacing:1.2px;margin-bottom:12px}
   [data-investigation] [data-evidence] p{font:16px/1.5 Inter,Arial,sans-serif}
   [data-relay] [data-investigation] [data-evidence] svg{height:65px;display:block;background:transparent}
   [data-relay] [data-investigation] [data-evidence] strong{font:700 27px Inter,Arial,sans-serif}
   [data-relay] [data-investigation] [data-evidence] span{display:inline;margin-left:12px;font:14px 'DM Mono',monospace}
  }
  @container relay (max-width:899px){
    [data-relay][data-layered] [data-legend],[data-relay][data-layered] [data-layer-info]{display:none}
    [data-relay-workspace] [data-relay-path]::before{display:none}
    [data-relay-workspace] [data-toolbar] :is([data-review-toggle],[data-investigate],[data-map-tab]) [data-label]{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}
    [data-relay-workspace] [data-toolbar][data-layered] :is([data-review-toggle],[data-investigate],[data-map-tab]){padding-inline:6px}
  }
  [data-print-review]{color-scheme:light;width:min(100vw,1700px);max-width:100vw;max-height:100dvh;height:100dvh;padding:0;border:0;background:#e4e6de;color:#172e35;font:15px Inter,Arial,sans-serif;box-sizing:border-box}
  [data-print-review][open]{display:grid;grid-template-columns:minmax(0,1fr) 336px}
  [data-print-review] [data-proof]{padding:32px;display:flex;flex-direction:column;justify-content:space-between;gap:22px;font:14px 'DM Mono',monospace;letter-spacing:1px;text-transform:uppercase;color:#455f62;min-width:0}
  [data-print-review] [data-paper] svg{text-transform:none;letter-spacing:normal;display:block;width:100%;height:auto;box-shadow:0 4px 20px #0001}
  [data-proof-title],[data-settings]>div:first-child,[data-checks]>div{display:flex;align-items:center;justify-content:space-between;gap:10px}
  [data-print-review] [data-settings]{background:#f7f5eb;border-left:1px solid #c5c9bd;padding:28px;display:flex;flex-direction:column;gap:22px}
  [data-settings] :is(h2,h3,p){margin:0}
  [data-settings] p{font:14px/1.55 Inter,Arial,sans-serif;color:#4e6467}
  [data-settings] label{font-weight:bold;font-size:14px}
  [data-settings] :is(select,button){border:1px solid #aeb8af;background:transparent;border-radius:4px;box-sizing:border-box;padding:11px;font:inherit;color:inherit;cursor:pointer}
  [data-settings] select{width:100%;font-weight:400;margin-top:10px}
  [data-settings] [data-close-review]{border:none;font-size:24px;padding:4px 10px}
  [data-settings] h3{font:14px 'DM Mono',monospace;letter-spacing:1px;text-transform:uppercase;border-top:1px solid #c5c9bd;padding-top:24px}
  [data-settings] [data-checks]{display:grid;gap:14px;font-size:14px}
  [data-checks] b{margin-left:auto;font:14px 'DM Mono',monospace}
  [data-checks] section{padding:14px;background:#e5eee3;border-left:3px solid #32715f}
  [data-checks] section p{margin-top:6px;color:#172e35}
  [data-checks] span{color:#20725f;font-weight:700}
  [data-checks] [data-pass=false]{color:#a23909;border-color:currentColor}
  [data-checks] section[data-pass=false]{background:#f9e6d9}
  [data-settings] button:enabled:hover{box-shadow:0 0 0 2px #32715f}
  [data-settings] button:disabled{opacity:.5;cursor:default}
  [data-settings] [data-report]{border:none;color:#24565a;padding:4px 0}
  [data-settings] > p{margin-top:auto}
  [data-settings] [data-save-print]{background:#172e35;color:#fff;font-weight:bold}
  @media(max-width:850px){[data-print-review][open]{display:block}[data-print-review] [data-proof]{padding:12px}}
`
