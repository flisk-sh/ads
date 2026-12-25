// The styles of every page. They travel inside the page, so a page is never shown without them.
export const CSS = `:root{color-scheme:light dark;--bg:#fff;--box:#f7f7f9;--line:#dfe1e6;--text:#1d2025;--soft:#565c66;--accent:#4f46e5;--good:#15803d;--bad:#b42318}
@media(prefers-color-scheme:dark){:root{--bg:#101114;--box:#191b20;--line:#2c2f37;--text:#eceef1;--soft:#a9afb9;--accent:#a5a0ff;--good:#4ade80;--bad:#ff9a8f}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:400 16px/1.55 "Flisk Sans",system-ui,-apple-system,"Segoe UI",sans-serif}
h1,h2{font-weight:450;letter-spacing:-.016em;line-height:1.2}h1{font-size:32px;margin:0 0 14px}h2{font-size:20px;margin:0 0 10px}a{color:var(--accent)}
header{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 24px;padding:16px 24px;border-bottom:1px solid var(--line)}
.logo{display:flex;align-items:center;gap:10px;color:inherit;text-decoration:none;font-size:20px}nav{display:flex;flex-wrap:wrap;align-items:center;gap:4px}nav a,nav .link{padding:7px 12px;border-radius:9px;color:var(--soft);text-decoration:none}nav a:hover,nav .link:hover{background:var(--box);color:var(--text)}nav [aria-current]{background:var(--box);color:var(--text);box-shadow:inset 0 0 0 1px var(--line)}
main{max-width:940px;margin:0 auto;padding:32px 24px 72px}.hero{display:grid;grid-template-columns:1fr 320px;gap:48px;align-items:center;margin:24px 0 40px}.hero h1{font-size:44px}.hero p{font-size:18px}
.steps{display:grid;grid-template-columns:repeat(4,1fr);gap:20px;padding:0;margin:0 0 32px;list-style-position:inside}.steps li{border-top:2px solid var(--accent);padding-top:12px}.steps p{margin:4px 0 0;color:var(--soft)}
.btn{display:inline-block;min-height:44px;padding:10px 20px;border:1px solid transparent;border-radius:10px;background:#4f46e5;color:#fff;font:inherit;text-decoration:none;cursor:pointer}.btn.plain{background:none;border-color:var(--line);color:var(--text)}
.link{padding:0;border:0;background:none;color:var(--accent);font:inherit;text-decoration:underline;cursor:pointer}
.box{margin:20px 0;padding:22px;border:1px solid var(--line);border-radius:14px;background:var(--box)}.box.quiet{background:none}.two{display:grid;grid-template-columns:1fr 320px;gap:32px}.two>*{min-width:0}
.box .two>div:first-child:has(.card){order:1}
.field{display:block;margin:0 0 16px}.field span{display:block;margin-bottom:4px}.field small,small{color:var(--soft)}
input:not([type=checkbox]),select,textarea{width:100%;min-height:44px;padding:9px 12px;border:1px solid var(--line);border-radius:9px;background:var(--bg);color:inherit;font:inherit}textarea{font:13px/1.5 ui-monospace,Menlo,monospace}
.check{display:block;margin:0 0 14px}.card{max-width:320px;overflow:hidden;border:1px solid var(--line);border-radius:12px;background:var(--bg)}.card img{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;background:var(--line)}.card>div{padding:12px 14px;overflow-wrap:anywhere}.card p{margin:4px 0}
.row{display:flex;flex-wrap:wrap;gap:4px 18px;align-items:center;margin:0 0 10px;padding:16px 18px;border:1px solid var(--line);border-radius:12px;color:inherit;text-decoration:none}.row:hover{border-color:var(--accent)}.row .state{margin-left:auto}
.state{display:inline-block;padding:3px 12px;border:1px solid currentColor;border-radius:99px;font-size:14px;letter-spacing:0;color:var(--soft)}.good{color:var(--good)}.bad{color:var(--bad)}
.count{display:inline-block;min-width:26px;margin-left:8px;padding:1px 8px;border-radius:99px;background:var(--line);font-size:14px;letter-spacing:0;text-align:center}.lead{margin:0 0 28px;color:var(--soft);font-size:18px}
.none{padding:36px 24px;border-style:dashed;text-align:center}.none b{font-size:18px;font-weight:500}.none p{margin:6px 0 0;color:var(--soft)}.none .card{margin:20px auto 0;text-align:left}
.note{padding:12px 16px;border:1px solid var(--good);border-radius:10px}.note.bad{border-color:var(--bad)}.looks{padding:0;list-style:none}.looks li{margin-top:12px}
table{width:100%;border-collapse:collapse;margin:0 0 24px}th,td{padding:9px 10px 9px 0;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}h2{margin-top:28px}.box h2{margin-top:0}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
@media(max-width:800px){.hero,.two{grid-template-columns:minmax(0,1fr)}.hero h1{font-size:34px}.steps{grid-template-columns:1fr 1fr}main{padding:24px 16px 56px}.box{padding:16px}.box .two>div:first-child:has(.card){order:0}}`;
