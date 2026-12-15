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
