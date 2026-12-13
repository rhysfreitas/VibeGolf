// The room column and the reactions row (stage 3, part B): the course round's (src/course/online.js) and the online
// mini games' (src/minigames/online-ui.js). #roomCol and #roomRx are the ids both use.
export const ROOM_CSS = `
#roomCol{position:fixed;z-index:6;left:max(12px,env(safe-area-inset-left,0px));top:calc(env(safe-area-inset-top,0px) + 76px);width:200px;display:flex;flex-direction:column;gap:4px;pointer-events:auto}
#roomCol[hidden],#roomRx[hidden]{display:none}
.rc-row{position:relative;display:flex;align-items:center;gap:7px;padding:3px 8px 3px 4px;border-radius:9px;background:rgba(14,26,32,.82);border:1.5px solid rgba(214,228,232,.14);color:#f2efe6}
.rc-row.up{border-color:var(--pc);background:rgba(14,26,32,.9);box-shadow:0 0 0 1px var(--pc) inset}
.rc-row.off{opacity:.62}.rc-row.gone{opacity:.45}
.rc-av{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;flex:none;color:#101c22;font:700 12px/1 "Saira Semi Condensed",sans-serif}
.rc-who{min-width:0;flex:1;display:flex;flex-direction:column}
.rc-who b{font:600 13px/1.1 "Saira Semi Condensed",sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rc-who small{font:500 11px/1.15 "Saira Semi Condensed",sans-serif;color:#a9bcc2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rc-row.up small{color:#f2efe6}
#roomCol.compact .rc-row{padding:2px 8px 2px 3px}#roomCol.compact .rc-av{width:20px;height:20px;font-size:11px}
#roomCol.compact .rc-who{flex-direction:row;gap:6px;align-items:baseline}#roomCol.compact .rc-who b{font-size:12px}
.rc-bub{position:absolute;left:calc(100% + 8px);top:50%;transform:translateY(-50%);background:#f2efe6;color:#101c22;font:600 13px/1 "Saira Semi Condensed",sans-serif;padding:6px 10px;border-radius:10px;white-space:nowrap;box-shadow:0 2px 10px rgba(0,0,0,.35);animation:rcpop .25s ease-out}
.rc-bub:before{content:"";position:absolute;left:-6px;top:50%;transform:translateY(-50%);border:6px solid transparent;border-left:0;border-right-color:#f2efe6}
@keyframes rcpop{from{transform:translateY(-50%) scale(.6);opacity:0}to{transform:translateY(-50%) scale(1);opacity:1}}
.rc-host{display:flex;gap:4px;flex:none}
.rc-host button,.rc-back,.rc-rxbtn{appearance:none;cursor:pointer;border:1px solid rgba(214,228,232,.3);background:rgba(255,255,255,.06);color:#f2efe6;border-radius:7px;padding:4px 6px;font:600 10.5px/1 "Saira Semi Condensed",sans-serif;letter-spacing:.04em;text-transform:uppercase;white-space:nowrap}
.rc-back{padding:7px 9px;font-size:11.5px;background:#f5c542;color:#2a2206;border-color:#f5c542}
.rc-rxbtn{align-self:flex-start;font-size:16px;padding:3px 9px;text-transform:none}
.rc-rxbtn[aria-pressed="true"]{background:#f2efe6;color:#101c22}
#roomRx{position:fixed;z-index:7;left:50%;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 12px);display:flex;gap:5px;flex-wrap:nowrap;max-width:calc(100vw - 24px);overflow-x:auto;scrollbar-width:none}
#roomRx button{appearance:none;cursor:pointer;font:600 13px/1 "Saira Semi Condensed",sans-serif;letter-spacing:.02em;padding:7px 11px;border-radius:999px;background:rgba(14,26,32,.88);border:1px solid rgba(214,228,232,.28);color:#f2efe6;white-space:nowrap;flex:none}
#roomRx button.sent{background:#f5c542;color:#2a2206;border-color:#f5c542}
@media (max-width:700px){#roomCol{width:176px}#roomRx button{padding:6px 9px;font-size:12px}}
`;
