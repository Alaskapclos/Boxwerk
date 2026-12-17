# SPDX-License-Identifier: AGPL-3.0-only
"""Build a static Boxwerk site. Keep operator.json outside the source tree."""
from pathlib import Path
import html,json,shutil,sys,zipfile
root=Path(__file__).resolve().parent
site=root/'dist'
packages=root/'node_modules'
def pack(output,files):
    with zipfile.ZipFile(output,'w',zipfile.ZIP_DEFLATED) as z:
        for path in sorted(files,key=lambda f:f.relative_to(root).as_posix()):
            if path.is_symlink() or not path.is_file():raise ValueError(path)
            z.writestr(zipfile.ZipInfo(path.relative_to(root).as_posix()),path.read_bytes(),compress_type=zipfile.ZIP_DEFLATED)
def legal_pages(site,page):
    """Reuse the complete, escaped no-script text for standalone documents."""
    for slug,title in [('impressum','Impressum'),('datenschutz','Datenschutz')]:
        start=page.index('<article id="'+slug+'">')
        article=page[start:page.index('</article>',start)+10]
        (site/(slug+'.html')).write_text(f"""<!doctype html>
<html lang="de"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>{title} · Boxwerk Free</title>
<style>
body{{margin:0 auto;padding:1.2rem;max-width:44rem;font:1rem/1.6 system-ui,sans-serif;color:#213d37;overflow-wrap:anywhere}}
nav{{display:flex;flex-wrap:wrap;gap:.6rem 1.3rem;border-bottom:1px solid #bfd1c9;padding-bottom:1rem}}
a{{color:#125346;text-underline-offset:.2em}}address{{font-style:normal;padding:1rem;background:#edf5ee;border-radius:.6rem}}
h1,h2{{line-height:1.25;color:#153f38}}h2{{margin:1.6rem 0 .4rem;font-size:1.2rem}}
:focus-visible{{outline:3px solid #a34a00;outline-offset:3px}}
</style></head><body>
<nav aria-label="Boxwerk"><a href="./">← Boxwerk Free</a><a href="./impressum.html">Impressum</a><a href="./datenschutz.html">Datenschutz</a></nav>
<main>{article}</main></body></html>""",encoding="utf-8")

def main():
    if site.exists() and any(site.iterdir()):raise SystemExit('Use an empty dist directory.')
    info=dict(name='Demo',street='Musterstraße 1',town='Musterstadt',email='demo@example.invalid')
    if len(sys.argv)>1:info=json.loads(Path(sys.argv[1]).read_text())
    manifest=json.loads((root/'manifest.json').read_text())
    inputs=[root/f for f in manifest]
    runtime=site/'static/runtime'
    runtime.mkdir(parents=True,exist_ok=True)
    pack(site/'source.zip',inputs+[root/'manifest.json'])
    pack(runtime/'model.zip',[f for f in inputs if f.parent==root/'boxwerk_free'])
    web=root/'boxwerk_free/web'
    for f in inputs:
        if web not in f.parents:continue
        rel=f.relative_to(web)
        if rel.as_posix()=='index.html':
            page=f.read_text()
            for k in ('name','street','town','email'):
                page=page.replace('{{'+k+'}}',html.escape(info[k],quote=True))
            (site/'index.html').write_text(page)
            legal_pages(site,page)
        else:
            dest=site/'static'/rel
            dest.parent.mkdir(parents=True,exist_ok=True)
            shutil.copyfile(f,dest)
    for name in ('pyodide.js','pyodide.asm.js','pyodide.asm.wasm','python_stdlib.zip','pyodide-lock.json'):
        shutil.copyfile(packages/'pyodide'/name,runtime/name)
    cad=packages/'@kreijstal/openscad-wasm'
    for name in ('openscad.js','openscad.wasm','BUILDINFO.txt','README.md'):
        shutil.copyfile(cad/name,runtime/name)
    for name in ('build','LICENSES'):shutil.copytree(cad/name,runtime/name)
if __name__=='__main__':main()
